#!/usr/bin/env python3
"""Build subtle matte-ceramic PBR maps for a Shibori tile family.

The source artwork is preserved as the albedo.  Height and normal maps retain a
very small amount of the painted-band relief plus the handmade ceramic grain;
they intentionally avoid interpreting the darker glaze as deep geometry.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


TARGET_SIZE = (512, 1024)
TILE_COUNT = 8
FAMILY_PREFIXES = {
    "earth": "shibori-ceramic-tile",
    "silver": "shibori-silver-tile",
}


def srgb_to_linear(rgb: np.ndarray) -> np.ndarray:
    return np.where(
        rgb <= 0.04045,
        rgb / 12.92,
        ((rgb + 0.055) / 1.055) ** 2.4,
    )


def gaussian(values: np.ndarray, radius: float) -> np.ndarray:
    # Pillow's GaussianBlur does not support I;16 consistently, so blur an
    # 8-bit working copy.  The source maps are photographic and the lost bits
    # are well below the deliberately subtle relief amplitude.
    image = Image.fromarray(
        np.clip(values * 255.0, 0, 255).astype(np.uint8),
    ).filter(ImageFilter.GaussianBlur(radius=radius))
    return np.asarray(image, dtype=np.float32) / 255.0


def save_u16(path: Path, values: np.ndarray) -> None:
    data = np.round(np.clip(values, 0.0, 1.0) * 65535.0).astype(np.uint16)
    Image.fromarray(data).save(path, optimize=True)


def save_u8(path: Path, values: np.ndarray, mode: str) -> None:
    data = np.round(np.clip(values, 0.0, 1.0) * 255.0).astype(np.uint8)
    image = Image.fromarray(data)
    if image.mode != mode:
        raise ValueError(f"Expected {mode} data, got {image.mode}")
    image.save(path, optimize=True)


def build_maps(source: Path) -> dict[str, Path]:
    with Image.open(source) as opened:
        albedo = opened.convert("RGB").resize(TARGET_SIZE, Image.Resampling.LANCZOS)

    stem = source.name.removesuffix("-source.png")
    outputs = {
        key: source.with_name(f"{stem}-{key}.png")
        for key in ("albedo", "height", "normal", "roughness", "ao")
    }
    albedo.save(outputs["albedo"], optimize=True)

    rgb = np.asarray(albedo, dtype=np.float32) / 255.0
    linear = srgb_to_linear(rgb)
    luminance = (
        0.2126 * linear[..., 0]
        + 0.7152 * linear[..., 1]
        + 0.0722 * linear[..., 2]
    )

    medium_blur = gaussian(luminance, 8.0)
    micro_blur = gaussian(luminance, 1.35)
    medium_detail = np.tanh((luminance - medium_blur) / 0.055)
    micro_detail = np.tanh((luminance - micro_blur) / 0.018)

    # The broad term keeps the glaze bands present but only within a few
    # percent of the encoded range; the high-frequency terms supply the clay
    # grain.  This intentionally stays near middle gray for shallow relief.
    height = (
        0.5
        + 0.020 * (luminance - float(np.mean(luminance)))
        + 0.018 * medium_detail
        + 0.012 * micro_detail
    )
    height = np.clip(height, 0.44, 0.56)
    save_u16(outputs["height"], height)

    # OpenGL tangent-space convention (+Y / green points up in UV space).
    dy, dx = np.gradient(height)
    normal_strength = 4.0
    nx = -dx * normal_strength
    ny = dy * normal_strength
    nz = np.ones_like(height)
    length = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal = np.stack((nx / length, ny / length, nz / length), axis=-1)
    normal = normal * 0.5 + 0.5
    save_u8(outputs["normal"], normal, "RGB")

    local_contrast = np.clip(np.abs(luminance - micro_blur) / 0.045, 0.0, 1.0)
    darker_glaze = np.clip(0.55 - luminance, 0.0, 0.55) / 0.55
    roughness = np.clip(0.82 + 0.045 * local_contrast + 0.018 * darker_glaze, 0.80, 0.90)
    save_u8(outputs["roughness"], roughness, "L")

    height_blur = gaussian(height, 2.0)
    shallow_cavities = np.clip((height_blur - height) / 0.025, 0.0, 1.0)
    ao = np.clip(0.985 - 0.045 * shallow_cavities, 0.93, 0.99)
    save_u8(outputs["ao"], ao, "L")

    return outputs


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--family",
        choices=tuple(FAMILY_PREFIXES),
        default="earth",
        help="Tile color family to process (default: earth)",
    )
    parser.add_argument(
        "--texture-dir",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "assets" / "textures",
        help="Directory containing the selected family's XX-source.png files",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    prefix = FAMILY_PREFIXES[args.family]
    for index in range(1, TILE_COUNT + 1):
        source = args.texture_dir / f"{prefix}-{index:02d}-source.png"
        if not source.is_file():
            raise FileNotFoundError(source)
        outputs = build_maps(source)
        print(f"{source.name}: " + ", ".join(path.name for path in outputs.values()))


if __name__ == "__main__":
    main()
