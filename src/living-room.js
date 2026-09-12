import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  hollowHalfCylinderGeometry,
  beveledDisplayShelfGeometry,
  fourSidedChamferedSlabGeometry,
} from "./bookcase-geometry.js";
import patagoniaLouvreAlbedoUrl from "../assets/textures/living-room-fireplace-patagonia-louvre-77x128in-albedo.jpg";
import kitchenGreyWalnutUrl from "../assets/textures/walnut-wall-cabinet-light.png";
import eastBurlShelfAlbedoUrl from "../assets/textures/living-room-east-burl-shelf-albedo.png";
import wallLimewashAlbedoUrl from "../assets/textures/living-room-wall-limewash-albedo-v3.png";
import ceilingLimewashAlbedoUrl from "../assets/textures/living-room-ceiling-limewash-albedo-v2.png";
import fireplaceBrassPatinaAlbedoUrl from "../assets/textures/living-room-fireplace-brass-patina-albedo-v4.png";
import fireplaceBrassPatinaRoughnessUrl from "../assets/textures/living-room-fireplace-brass-patina-roughness-v4.png";
import fireplaceBrassPatinaMetalnessUrl from "../assets/textures/living-room-fireplace-brass-patina-metalness-v4.png";

const PATAGONIA_LOUVRE_ASSET = "assets/textures/living-room-fireplace-patagonia-louvre-77x128in-albedo.jpg";
const PATAGONIA_LOUVRE_PIXELS = Object.freeze([2464, 4096]);
const KITCHEN_GREY_WALNUT_ASSET = "assets/textures/walnut-wall-cabinet-light.png";
const KITCHEN_GREY_WALNUT_PIXELS = Object.freeze([1254, 1254]);
const EAST_BURL_SHELF_ALBEDO_ASSET = "assets/textures/living-room-east-burl-shelf-albedo.png";
const EAST_BURL_SHELF_ALBEDO_PIXELS = Object.freeze([1254, 1254]);
const EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES = Object.freeze([48, 48]);
const LIMEWASH_STROKE_SOURCE_ASSET = "assets/textures/living-room-limewash-stroke-mask-v2.png";
const WALL_LIMEWASH_ALBEDO_ASSET = "assets/textures/living-room-wall-limewash-albedo-v3.png";
const WALL_LIMEWASH_ALBEDO_PIXELS = Object.freeze([1254, 1254]);
const WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES = Object.freeze([48, 48]);
const LIMEWASH_SOURCE_PANEL_INCHES = Object.freeze([24, 24]);
const LIMEWASH_BROAD_GESTURE_SCALE_INCHES = Object.freeze([12, 28]);
const WALL_LIMEWASH_TARGET_AVERAGE_SRGB = "#968b7e";
const CEILING_LIMEWASH_ALBEDO_ASSET = "assets/textures/living-room-ceiling-limewash-albedo-v2.png";
const CEILING_LIMEWASH_ALBEDO_PIXELS = Object.freeze([1254, 1254]);
const CEILING_LIMEWASH_TARGET_AVERAGE_SRGB = "#bcb3a6";
const FIREPLACE_BRASS_PATINA_ALBEDO_ASSET = "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png";
const FIREPLACE_BRASS_PATINA_ROUGHNESS_ASSET = "assets/textures/living-room-fireplace-brass-patina-roughness-v4.png";
const FIREPLACE_BRASS_PATINA_METALNESS_ASSET = "assets/textures/living-room-fireplace-brass-patina-metalness-v4.png";
const FIREPLACE_BRASS_PATINA_REFERENCE_ASSET = "assets/textures/living-room-fireplace-brass-patina-reference-v2.png";
const FIREPLACE_BRASS_PATINA_ALBEDO_PIXELS = Object.freeze([1774, 887]);
const FIREPLACE_BRASS_PATINA_AUXILIARY_PIXELS = Object.freeze([1774, 887]);
const FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES = Object.freeze([154, 78]);
const BOOKCASE_VENEER_UV_SAMPLE_INCHES = Object.freeze([48, 48]);
const BOOKCASE_UV_VARIANTS = new WeakMap();

export const LIVING_ROOM_BOOKCASE_FINISH_OPTIONS = Object.freeze([
  Object.freeze({
    id: "burl-open",
    label: "Burl · Open Wall",
    shelves: "burl",
    columns: "burl",
    cabinet: "burl",
    backing: "none",
    description: "Burl shelves, alternating columns, and lower cabinets with the limewashed wall exposed",
  }),
  Object.freeze({
    id: "grey-brass",
    label: "Grey Wood · Brass",
    shelves: "grey-wood",
    columns: "grey-wood",
    cabinet: "grey-wood",
    backing: "brass",
    description: "Kitchen-matched grey wood millwork in front of continuous patinated-brass backs",
  }),
  Object.freeze({
    id: "brass-burl-open",
    label: "Brass Shelves · Burl",
    shelves: "brass",
    columns: "burl",
    cabinet: "burl",
    backing: "none",
    description: "Patinated-brass shelves with burl alternating columns and lower cabinets against the exposed wall",
  }),
]);

// Short alias retained for UI and inspection code that does not need the room prefix.
export const BOOKCASE_FINISH_OPTIONS = LIVING_ROOM_BOOKCASE_FINISH_OPTIONS;

const BOOKCASE_FINISH_OPTION_BY_ID = new Map(
  LIVING_ROOM_BOOKCASE_FINISH_OPTIONS.map((option) => [option.id, option]),
);

// Feet reconciled from the supplied first-floor plan, exact field measurements,
// and all six photographs. X joins window/opening; Z joins fireplace/doors.
export const LIVING_ROOM_DIMENSIONS = Object.freeze({
  eastWest: 18,
  northSouth: 20,
  eaveHeight: 155 / 12,
  ridgeHeight: 198.5 / 12,
  flatCeilingWidth: 5.5,
  ceilingSlope: 12 / 24,
  wallThickness: 0.22,
  archedWindow: Object.freeze({
    width: 136.8 / 12,
    sill: 36 / 12,
    lowerTransom: 108 / 12,
    spring: 144 / 12,
    rise: 45 / 12,
  }),
  openPassage: Object.freeze({ width: 15.5, height: 8.35, center: -1 }),
  frenchDoors: Object.freeze({
    width: 10,
    leafHeight: 8,
    transomHeight: 2,
    height: 10,
  }),
  fireplaceWall: Object.freeze({
    columnWidth: 77 / 12,
    columnDepth: 24 / 12,
    columnTopBack: (167 - 12) / 12,
    columnTopFront: 167 / 12,
    patagoniaSlab: Object.freeze({
      width: 77 / 12,
      height: 128 / 12,
      thickness: 2 / 12,
      top: 167 / 12,
      brassSidePanelThickness: 0.25 / 12,
      brassStoneReturnReveal: 0.25 / 12,
    }),
    linearFirebox: Object.freeze({
      width: 60 / 12,
      height: 18 / 12,
      bottom: 12 / 12,
      hearthWidth: 68 / 12,
      hearthDepth: 15.5 / 12,
    }),
    lowerBrassWrap: Object.freeze({
      height: 39 / 12,
      thickness: 0.25 / 12,
      hearthNotchWidth: 68 / 12,
      hearthNotchHeight: 1.5 / 12,
    }),
    // The 2.16-inch side frames expand each carcass to the full 69.5-inch bay.
    bookcaseBayWidth: 69.5 / 12,
    bookcaseFrameWidth: 2.16 / 12,
    bookcaseWidth: (69.5 - 2.16) / 12,
    bookcaseCenter: (77 / 2 + 69.5 / 2) / 12,
    // Retained as a legacy audit datum; both sculptural units now meet the ceiling.
    bookcaseTop: 122.856 / 12,
    nicheDepth: 24 / 12,
    shelfDepth: 14 / 12,
    cabinetDepth: 24 / 12,
    counterDepth: 26 / 12,
  }),
  loftRail: Object.freeze({ bottom: 10.55, top: 13.58 }),
});

function ceilingHeightAt(offset, dimensions = LIVING_ROOM_DIMENSIONS, inset = 0) {
  const halfSpan = dimensions.northSouth / 2;
  const flatHalf = dimensions.flatCeilingWidth / 2;
  const runFromEave = Math.max(0, halfSpan - Math.max(Math.abs(offset), flatHalf));
  return dimensions.eaveHeight + runFromEave * dimensions.ceilingSlope - inset;
}

function ceilingProfileBetween(left, right, dimensions = LIVING_ROOM_DIMENSIONS, inset = 0) {
  const flatHalf = dimensions.flatCeilingWidth / 2;
  const offsets = [left, -flatHalf, flatHalf, right]
    .filter((value) => value >= left && value <= right)
    .sort((a, b) => a - b)
    .filter((value, index, values) => index === 0 || Math.abs(value - values[index - 1]) > 0.001);
  return offsets.map((offset) => [offset, ceilingHeightAt(offset, dimensions, inset)]);
}

function box(parent, name, size, position, material, options = {}) {
  const geometry = new THREE.BoxGeometry(...size);
  geometry.name = `${name} geometry`;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  if (options.rotation) mesh.rotation.set(...options.rotation);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  if (options.planCutaway) mesh.userData.planCutaway = true;
  parent.add(mesh);
  return mesh;
}

function roundedBox(parent, name, size, position, material, options = {}) {
  const smallestSide = Math.min(...size);
  const radius = Math.min(options.radius ?? 0.02, smallestSide * 0.49);
  const geometry = new RoundedBoxGeometry(...size, options.segments ?? 5, radius);
  geometry.name = `${name} geometry`;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  if (options.rotation) mesh.rotation.set(...options.rotation);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  mesh.userData.dimensionsInches = size.map((value) => value * 12);
  mesh.userData.edgeRadiusInches = radius * 12;
  if (options.planCutaway) mesh.userData.planCutaway = true;
  parent.add(mesh);
  return mesh;
}

function slopedChase(parent, name, width, depth, topBack, topFront, material, { openFront = false } = {}) {
  const half = width / 2;
  const positions = new Float32Array([
    -half, 0, 0, half, 0, 0, -half, topBack, 0, half, topBack, 0,
    -half, 0, depth, half, 0, depth, -half, topFront, depth, half, topFront, depth,
  ]);
  const indices = [
    0, 1, 5, 0, 5, 4,
    0, 2, 3, 0, 3, 1,
    ...(openFront ? [] : [4, 5, 7, 4, 7, 6]),
    0, 4, 6, 0, 6, 2,
    1, 3, 7, 1, 7, 5,
    2, 6, 7, 2, 7, 3,
  ];
  const indexedGeometry = new THREE.BufferGeometry();
  indexedGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  indexedGeometry.setIndex(indices);
  const geometry = indexedGeometry.toNonIndexed();
  geometry.computeVertexNormals();
  indexedGeometry.dispose();
  geometry.name = `${name} geometry`;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function slopedPatinaFace(parent, name, x, direction, depth, topBack, topFront, material, { uOffset = 0, vOffset = 0 } = {}) {
  const positions = new Float32Array([
    x, 0, 0,
    x, 0, depth,
    x, topBack, 0,
    x, topFront, depth,
  ]);
  const physicalWidth = FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES[0] / 12;
  const physicalHeight = FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES[1] / 12;
  const uBack = uOffset;
  const uFront = uOffset + depth / physicalWidth;
  const uvs = new Float32Array([
    uBack, vOffset,
    uFront, vOffset,
    uBack, vOffset + topBack / physicalHeight,
    uFront, vOffset + topFront / physicalHeight,
  ]);
  const indices = direction < 0
    ? [0, 1, 3, 0, 3, 2]
    : [0, 3, 1, 0, 2, 3];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.name = `${name} geometry`;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  mesh.userData = {
    referencePatinaFace: true,
    physicalUvScaleInches: [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES],
    uvOffset: [uOffset, vOffset],
    noAddedThickness: true,
    overlaysSolidBrassPanel: true,
  };
  parent.add(mesh);
  return mesh;
}

function shapeMesh(parent, name, shape, material, depth = 0) {
  const geometry = new THREE.ShapeGeometry(shape, 48);
  geometry.name = `${name} geometry`;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.z = depth;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function applyWorldRegisteredLimewashUvs(root, limewashMaterial) {
  const sampleWidthFeet = WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES[0] / 12;
  const sampleHeightFeet = WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES[1] / 12;
  const worldPosition = new THREE.Vector3();
  const worldNormal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  let mappedMeshCount = 0;
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (!object.isMesh || object.material !== limewashMaterial) return;
    const geometry = object.geometry;
    if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    let uv = geometry.getAttribute("uv");
    if (!uv || uv.count !== position.count) {
      uv = new THREE.Float32BufferAttribute(position.count * 2, 2);
      geometry.setAttribute("uv", uv);
    }
    normalMatrix.getNormalMatrix(object.matrixWorld);
    const uvBounds = { minU: Infinity, maxU: -Infinity, minV: Infinity, maxV: -Infinity };
    for (let vertex = 0; vertex < position.count; vertex += 1) {
      worldPosition.fromBufferAttribute(position, vertex).applyMatrix4(object.matrixWorld);
      worldNormal.fromBufferAttribute(normal, vertex).applyNormalMatrix(normalMatrix).normalize();
      const absoluteX = Math.abs(worldNormal.x);
      const absoluteY = Math.abs(worldNormal.y);
      const absoluteZ = Math.abs(worldNormal.z);
      let u;
      let v;
      if (absoluteY >= absoluteX && absoluteY >= absoluteZ) {
        u = worldPosition.x / sampleWidthFeet;
        v = worldPosition.z / sampleHeightFeet;
      } else if (absoluteX >= absoluteZ) {
        u = worldPosition.z / sampleWidthFeet;
        v = worldPosition.y / sampleHeightFeet;
      } else {
        u = worldPosition.x / sampleWidthFeet;
        v = worldPosition.y / sampleHeightFeet;
      }
      uv.setXY(vertex, u, v);
      uvBounds.minU = Math.min(uvBounds.minU, u);
      uvBounds.maxU = Math.max(uvBounds.maxU, u);
      uvBounds.minV = Math.min(uvBounds.minV, v);
      uvBounds.maxV = Math.max(uvBounds.maxV, v);
    }
    uv.needsUpdate = true;
    Object.assign(object.userData, {
      limewashFinish: true,
      worldRegisteredUvs: true,
      physicalTextureSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
      limewashTextureAsset: WALL_LIMEWASH_ALBEDO_ASSET,
      limewashUvBounds: uvBounds,
    });
    mappedMeshCount += 1;
  });
  limewashMaterial.userData.worldMappedMeshCount = mappedMeshCount;
  return mappedMeshCount;
}

function applySurfaceRegisteredCeilingLimewashUvs(root, ceilingLimewashMaterial) {
  const sampleWidthFeet = WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES[0] / 12;
  const sampleHeightFeet = WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES[1] / 12;
  const flatHalf = LIVING_ROOM_DIMENSIONS.flatCeilingWidth / 2;
  const slopeLengthPerRun = Math.hypot(1, LIVING_ROOM_DIMENSIONS.ceilingSlope);
  const worldPosition = new THREE.Vector3();
  let mappedMeshCount = 0;
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (!object.isMesh || object.material !== ceilingLimewashMaterial) return;
    const geometry = object.geometry;
    const position = geometry.getAttribute("position");
    let uv = geometry.getAttribute("uv");
    if (!uv || uv.count !== position.count) {
      uv = new THREE.Float32BufferAttribute(position.count * 2, 2);
      geometry.setAttribute("uv", uv);
    }
    const uvBounds = { minU: Infinity, maxU: -Infinity, minV: Infinity, maxV: -Infinity };
    for (let vertex = 0; vertex < position.count; vertex += 1) {
      worldPosition.fromBufferAttribute(position, vertex).applyMatrix4(object.matrixWorld);
      let signedSurfaceDistance;
      if (object.name === "North sloped ceiling plane") {
        signedSurfaceDistance = -flatHalf
          + (worldPosition.z + flatHalf) * slopeLengthPerRun;
      } else if (object.name === "South sloped ceiling plane") {
        signedSurfaceDistance = flatHalf
          + (worldPosition.z - flatHalf) * slopeLengthPerRun;
      } else {
        const absoluteZ = Math.abs(worldPosition.z);
        const ceilingSurfaceDistance = absoluteZ <= flatHalf
          ? absoluteZ
          : flatHalf + (absoluteZ - flatHalf) * slopeLengthPerRun;
        signedSurfaceDistance = worldPosition.z < 0
          ? -ceilingSurfaceDistance
          : ceilingSurfaceDistance;
      }
      const u = worldPosition.x / sampleWidthFeet;
      const v = signedSurfaceDistance / sampleHeightFeet;
      uv.setXY(vertex, u, v);
      uvBounds.minU = Math.min(uvBounds.minU, u);
      uvBounds.maxU = Math.max(uvBounds.maxU, u);
      uvBounds.minV = Math.min(uvBounds.minV, v);
      uvBounds.maxV = Math.max(uvBounds.maxV, v);
    }
    uv.needsUpdate = true;
    Object.assign(object.userData, {
      limewashFinish: true,
      ceilingLimewash: true,
      surfaceDistanceRegisteredUvs: true,
      developedVaultUvs: true,
      continuousAcrossVaultBreaks: true,
      physicalTextureSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
      limewashTextureAsset: CEILING_LIMEWASH_ALBEDO_ASSET,
      limewashUvBounds: uvBounds,
    });
    mappedMeshCount += 1;
  });
  ceilingLimewashMaterial.userData.surfaceMappedMeshCount = mappedMeshCount;
  return mappedMeshCount;
}

function normalizeShapeUvs(geometry) {
  geometry.computeBoundingBox();
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const bounds = geometry.boundingBox;
  const spanX = Math.max(bounds.max.x - bounds.min.x, 0.0001);
  const spanY = Math.max(bounds.max.y - bounds.min.y, 0.0001);
  for (let index = 0; index < position.count; index += 1) {
    uv.setXY(
      index,
      (position.getX(index) - bounds.min.x) / spanX,
      (position.getY(index) - bounds.min.y) / spanY,
    );
  }
  uv.needsUpdate = true;
}

const FIRE_FLAME_ATLAS_CELLS = 8;

function flameCardGeometry(width, height, atlasCell, mirror = false) {
  const geometry = new THREE.PlaneGeometry(width, height);
  const uv = geometry.getAttribute("uv");
  const cellMin = atlasCell / FIRE_FLAME_ATLAS_CELLS;
  const cellMax = (atlasCell + 1) / FIRE_FLAME_ATLAS_CELLS;
  for (let index = 0; index < uv.count; index += 1) {
    const sourceU = uv.getX(index);
    const nextU = mirror ? 1 - sourceU : sourceU;
    uv.setX(index, THREE.MathUtils.lerp(cellMin, cellMax, nextU));
  }
  uv.needsUpdate = true;
  geometry.name = "Soft irregular fireplace flame card geometry";
  return geometry;
}

function cylinder(parent, name, radius, length, position, material, rotation = [0, 0, 0]) {
  const geometry = new THREE.CylinderGeometry(radius * 0.88, radius, length, 9, 1, false);
  geometry.name = `${name} geometry`;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function archShape(width, sill, spring, rise) {
  const path = new THREE.Shape();
  path.moveTo(-width / 2, sill);
  path.lineTo(width / 2, sill);
  path.lineTo(width / 2, spring);
  path.absellipse(0, spring, width / 2, rise, 0, Math.PI, false, 0);
  path.lineTo(-width / 2, sill);
  path.closePath();
  return path;
}

function archHeadBand(width, spring, rise, thickness) {
  const half = width / 2;
  const band = new THREE.Shape();
  band.moveTo(-half - thickness / 2, spring);
  band.absellipse(0, spring, half + thickness / 2, rise + thickness / 2, Math.PI, 0, true);
  band.lineTo(half - thickness / 2, spring);
  band.absellipse(0, spring, half - thickness / 2, rise - thickness / 2, 0, Math.PI, false);
  band.closePath();
  return band;
}

function beam2d(parent, name, start, end, thickness, depth, material, z = 0) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  return box(
    parent,
    name,
    [Math.hypot(dx, dy), thickness, depth],
    [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, z],
    material,
    { rotation: [0, 0, Math.atan2(dy, dx)] },
  );
}

function seededRandom(seedValue) {
  let seed = seedValue >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvasTexture(name, width, height, paint, { repeat = [1, 1], color = true } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  paint(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = name;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 8;
  return texture;
}

function carpetTextures() {
  const random = seededRandom(9127);
  const paint = (context, width, height, bump = false) => {
    context.fillStyle = bump ? "#808080" : "#afa58f";
    context.fillRect(0, 0, width, height);
    for (let index = 0; index < 5600; index += 1) {
      const neutral = bump ? 105 + Math.floor(random() * 48) : 146 + Math.floor(random() * 43);
      context.fillStyle = bump
        ? `rgba(${neutral},${neutral},${neutral},.24)`
        : `rgba(${neutral + 10},${neutral + 4},${neutral - 8},.2)`;
      const x = random() * width;
      const y = random() * height;
      context.fillRect(x, y, 0.45 + random() * 0.8, 0.45 + random() * 1.25);
    }
    for (let stripe = 0; stripe < 20; stripe += 1) {
      context.fillStyle = bump ? "rgba(70,70,70,.035)" : "rgba(90,75,55,.022)";
      context.fillRect(0, random() * height, width, 0.6 + random() * 1.5);
    }
  };
  const map = canvasTexture("Living room heathered carpet color", 256, 256, (context, width, height) => paint(context, width, height), { repeat: [14, 11] });
  const bumpRandom = seededRandom(3301);
  const bump = canvasTexture("Living room carpet fiber bump", 256, 256, (context, width, height) => {
    context.fillStyle = "#7f7f7f";
    context.fillRect(0, 0, width, height);
    for (let index = 0; index < 7600; index += 1) {
      const value = 85 + Math.floor(bumpRandom() * 78);
      context.fillStyle = `rgba(${value},${value},${value},.32)`;
      context.fillRect(bumpRandom() * width, bumpRandom() * height, 0.4 + bumpRandom(), 0.5 + bumpRandom());
    }
  }, { repeat: [14, 11], color: false });
  return { map, bump };
}

function loadKitchenGreyWalnutTexture() {
  const texture = new THREE.TextureLoader().load(kitchenGreyWalnutUrl, (loadedTexture) => {
    const image = loadedTexture.image;
    texture.userData.loaded = true;
    texture.userData.decodedPixels = [image.naturalWidth || image.width, image.naturalHeight || image.height];
  });
  texture.name = "Reference light grey-brown walnut albedo";
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.userData = {
    asset: KITCHEN_GREY_WALNUT_ASSET,
    masterPixels: [...KITCHEN_GREY_WALNUT_PIXELS],
    sourceRoom: "kitchen",
    finish: "reference light grey-brown walnut",
    loaded: false,
  };
  return texture;
}

function loadEastBurlShelfTexture() {
  const texture = new THREE.TextureLoader().load(eastBurlShelfAlbedoUrl, (loadedTexture) => {
    const image = loadedTexture.image;
    texture.userData.loaded = true;
    texture.userData.decodedPixels = [image.naturalWidth || image.width, image.naturalHeight || image.height];
  });
  texture.name = "East midpoint-tone seamless burl feature-millwork veneer albedo";
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  texture.rotation = 0;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.userData = {
    asset: EAST_BURL_SHELF_ALBEDO_ASSET,
    masterPixels: [...EAST_BURL_SHELF_ALBEDO_PIXELS],
    physicalSampleInches: [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES],
    seamlessTile: true,
    shelfScaleVeneerField: true,
    shelfAndSegmentScaleVeneerField: true,
    shelfSegmentAndBaseScaleVeneerField: true,
    sharedAcrossEastShelvesSegmentsAndLowerCabinetry: true,
    colorBlend: "50% warm reference burl and 50% existing cool grey-brown walnut",
    averageSrgb: "#766051",
    generatedFromUserReference: true,
    loaded: false,
  };
  return texture;
}

function loadWallLimewashTexture() {
  const texture = new THREE.TextureLoader().load(wallLimewashAlbedoUrl, (loadedTexture) => {
    const image = loadedTexture.image;
    texture.userData.loaded = true;
    texture.userData.decodedPixels = [image.naturalWidth || image.width, image.naturalHeight || image.height];
  });
  texture.name = "Reference-stroke warm-greige limewash wall albedo";
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  texture.rotation = 0;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.userData = {
    asset: WALL_LIMEWASH_ALBEDO_ASSET,
    masterPixels: [...WALL_LIMEWASH_ALBEDO_PIXELS],
    physicalSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
    sourcePanelInches: [...LIMEWASH_SOURCE_PANEL_INCHES],
    targetAverageSrgb: WALL_LIMEWASH_TARGET_AVERAGE_SRGB,
    measuredAverageSrgb: "#968b7e",
    generatedFromUserStrokeReference: true,
    referenceUsedForStrokePatternOnly: true,
    broadFeatheredOverlappingBrushPasses: true,
    sourceStrokeAsset: LIMEWASH_STROKE_SOURCE_ASSET,
    largerSmudgierStrokeField: true,
    broadGestureScaleInches: [...LIMEWASH_BROAD_GESTURE_SCALE_INCHES],
    highFrequencyGrainSuppressed: true,
    softeningRadiusPixels: 12,
    physicalPatternScaleMultiplier: 2,
    seamlessTile: true,
    worldRegisteredUvs: true,
    loaded: false,
  };
  return texture;
}

function loadCeilingLimewashTexture() {
  const texture = new THREE.TextureLoader().load(ceilingLimewashAlbedoUrl, (loadedTexture) => {
    const image = loadedTexture.image;
    texture.userData.loaded = true;
    texture.userData.decodedPixels = [image.naturalWidth || image.width, image.naturalHeight || image.height];
  });
  texture.name = "Reference-stroke light-warm limewash ceiling albedo";
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  texture.rotation = 0;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.userData = {
    asset: CEILING_LIMEWASH_ALBEDO_ASSET,
    masterPixels: [...CEILING_LIMEWASH_ALBEDO_PIXELS],
    physicalSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
    sourcePanelInches: [...LIMEWASH_SOURCE_PANEL_INCHES],
    targetAverageSrgb: CEILING_LIMEWASH_TARGET_AVERAGE_SRGB,
    measuredAverageSrgb: "#bcb3a6",
    generatedFromUserStrokeReference: true,
    derivedFromSharedLimewashStrokeField: WALL_LIMEWASH_ALBEDO_ASSET,
    referenceUsedForStrokePatternOnly: true,
    broadFeatheredOverlappingBrushPasses: true,
    sourceStrokeAsset: LIMEWASH_STROKE_SOURCE_ASSET,
    largerSmudgierStrokeField: true,
    broadGestureScaleInches: [...LIMEWASH_BROAD_GESTURE_SCALE_INCHES],
    highFrequencyGrainSuppressed: true,
    softeningRadiusPixels: 12,
    physicalPatternScaleMultiplier: 2,
    seamlessTile: true,
    surfaceDistanceRegisteredUvs: true,
    loaded: false,
  };
  return texture;
}

function stoneTexture() {
  const random = seededRandom(2261);
  return canvasTexture("Warm travertine mottling", 256, 256, (context, width, height) => {
    context.fillStyle = "#c3b399";
    context.fillRect(0, 0, width, height);
    for (let index = 0; index < 1300; index += 1) {
      const value = 135 + Math.floor(random() * 72);
      context.fillStyle = `rgba(${value + 18},${value + 8},${value - 4},${0.018 + random() * 0.045})`;
      const radius = 0.5 + random() * 3.2;
      context.beginPath();
      context.ellipse(random() * width, random() * height, radius * 2.4, radius, random() * Math.PI, 0, Math.PI * 2);
      context.fill();
    }
  }, { repeat: [2.4, 2.4] });
}

function voidTexture() {
  return canvasTexture("Dim bounced light beyond open passage", 64, 256, (context, width, height) => {
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#37312b");
    gradient.addColorStop(0.58, "#423a32");
    gradient.addColorStop(1, "#685746");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  });
}

function fireGlowTexture() {
  const texture = canvasTexture("Soft linear fireplace flame glow", 512, 256, (context, width, height) => {
    context.clearRect(0, 0, width, height);
    const wash = context.createRadialGradient(width * 0.5, height * 0.72, 0, width * 0.5, height * 0.72, width * 0.5);
    wash.addColorStop(0, "rgba(255,208,104,.82)");
    wash.addColorStop(0.18, "rgba(255,112,24,.68)");
    wash.addColorStop(0.52, "rgba(205,43,5,.24)");
    wash.addColorStop(1, "rgba(90,10,0,0)");
    context.fillStyle = wash;
    context.fillRect(0, 0, width, height);
    [0.12, 0.28, 0.45, 0.62, 0.79, 0.92].forEach((position, index) => {
      const glow = context.createRadialGradient(width * position, height * 0.72, 0, width * position, height * 0.72, height * (0.23 + index % 2 * 0.035));
      glow.addColorStop(0, "rgba(255,236,152,.64)");
      glow.addColorStop(0.3, "rgba(255,116,26,.36)");
      glow.addColorStop(1, "rgba(183,30,0,0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
    });
  });
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function loadFireplaceBrassPatinaTextures() {
  const load = (url, name, asset, pixels, role, colorSpace) => {
    const texture = new THREE.TextureLoader().load(url, (loadedTexture) => {
      const image = loadedTexture.image;
      texture.userData.loaded = true;
      texture.userData.decodedPixels = [image.naturalWidth || image.width, image.naturalHeight || image.height];
    });
    texture.name = name;
    texture.colorSpace = colorSpace;
    texture.wrapS = THREE.MirroredRepeatWrapping;
    texture.wrapT = THREE.MirroredRepeatWrapping;
    texture.repeat.set(1, 1);
    texture.offset.set(0, 0);
    texture.rotation = 0;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    texture.userData = {
      asset,
      masterPixels: [...pixels],
      physicalSampleInches: [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES],
      generatedSourceAsset: role === "albedo"
        ? FIREPLACE_BRASS_PATINA_REFERENCE_ASSET
        : FIREPLACE_BRASS_PATINA_ALBEDO_ASSET,
      userReference: "broad softly clouded low-contrast architectural brass fireplace",
      role,
      physicallyScaledAcrossFrontAndSides: true,
      alignedWithCurrentAlbedo: true,
      lowContrastLargeScaleVariation: true,
      loaded: false,
    };
    return texture;
  };
  return {
    albedo: load(
      fireplaceBrassPatinaAlbedoUrl,
      "Large-scale softly clouded fireplace brass albedo",
      FIREPLACE_BRASS_PATINA_ALBEDO_ASSET,
      FIREPLACE_BRASS_PATINA_ALBEDO_PIXELS,
      "albedo",
      THREE.SRGBColorSpace,
    ),
    roughness: load(
      fireplaceBrassPatinaRoughnessUrl,
      "Large-scale albedo-derived brass roughness",
      FIREPLACE_BRASS_PATINA_ROUGHNESS_ASSET,
      FIREPLACE_BRASS_PATINA_AUXILIARY_PIXELS,
      "roughness",
      THREE.NoColorSpace,
    ),
    metalness: load(
      fireplaceBrassPatinaMetalnessUrl,
      "Large-scale albedo-derived brass metalness",
      FIREPLACE_BRASS_PATINA_METALNESS_ASSET,
      FIREPLACE_BRASS_PATINA_AUXILIARY_PIXELS,
      "metalness",
      THREE.NoColorSpace,
    ),
  };
}

function fireFlameAtlasTexture(coreOnly = false) {
  const texture = canvasTexture(coreOnly ? "Eight-cell pale fireplace core atlas" : "Eight-cell irregular photographic flame atlas", 2048, 512, (context, width, height) => {
    context.clearRect(0, 0, width, height);
    const cellWidth = width / FIRE_FLAME_ATLAS_CELLS;
    for (let cell = 0; cell < FIRE_FLAME_ATLAS_CELLS; cell += 1) {
      const random = seededRandom((coreOnly ? 9127 : 7321) + cell * 977);
      const left = cell * cellWidth;
      const center = left + cellWidth / 2;
      const bottom = height * (0.91 + random() * 0.025);
      const tip = height * (0.055 + random() * 0.08);
      const tipX = center + (random() - 0.5) * cellWidth * 0.72;
      const leftBase = center - cellWidth * (0.24 + random() * 0.055);
      const rightBase = center + cellWidth * (0.22 + random() * 0.06);
      const flame = new Path2D();
      flame.moveTo(leftBase, bottom);
      flame.bezierCurveTo(
        center - cellWidth * (0.36 + random() * 0.08),
        height * (0.7 + random() * 0.08),
        tipX - cellWidth * (0.16 + random() * 0.08),
        height * (0.27 + random() * 0.1),
        tipX,
        tip,
      );
      flame.bezierCurveTo(
        tipX + cellWidth * (0.11 + random() * 0.08),
        height * (0.29 + random() * 0.08),
        center + cellWidth * (0.32 + random() * 0.08),
        height * (0.66 + random() * 0.1),
        rightBase,
        bottom,
      );
      flame.bezierCurveTo(center + cellWidth * 0.13, height * 0.86, center - cellWidth * 0.12, height * 0.87, leftBase, bottom);
      flame.closePath();

      const flameGradient = context.createLinearGradient(0, bottom, 0, tip);
      flameGradient.addColorStop(0, "rgba(105,137,255,.42)");
      flameGradient.addColorStop(0.07, "rgba(255,240,204,.8)");
      flameGradient.addColorStop(0.24, "rgba(255,195,92,.86)");
      flameGradient.addColorStop(0.52, "rgba(255,102,24,.74)");
      flameGradient.addColorStop(0.78, "rgba(210,38,5,.4)");
      flameGradient.addColorStop(1, "rgba(129,9,0,0)");
      if (!coreOnly) {
        context.save();
        context.shadowColor = "rgba(255,73,10,.24)";
        context.shadowBlur = 16;
        context.fillStyle = flameGradient;
        context.fill(flame);
        if (cell === 2 || cell === 6) {
          const fork = new Path2D();
          const forkDirection = cell === 2 ? -1 : 1;
          fork.moveTo(center - cellWidth * 0.04, height * 0.72);
          fork.bezierCurveTo(
            center + forkDirection * cellWidth * 0.06,
            height * 0.55,
            center + forkDirection * cellWidth * 0.27,
            height * 0.36,
            center + forkDirection * cellWidth * 0.31,
            height * 0.2,
          );
          fork.bezierCurveTo(
            center + forkDirection * cellWidth * 0.18,
            height * 0.36,
            center + forkDirection * cellWidth * 0.08,
            height * 0.59,
            center + cellWidth * 0.05,
            height * 0.76,
          );
          fork.closePath();
          context.globalAlpha = 0.62;
          context.fill(fork);
        }
        context.restore();
      }

      if (coreOnly) {
        const core = new Path2D();
        const coreBottom = bottom - height * 0.015;
        const coreTip = height * (0.42 + random() * 0.13);
        const coreLean = (random() - 0.5) * cellWidth * 0.2;
        core.moveTo(center - cellWidth * (0.09 + random() * 0.035), coreBottom);
        core.bezierCurveTo(center - cellWidth * 0.18, height * 0.76, center - cellWidth * 0.04, height * 0.58, center + coreLean, coreTip);
        core.bezierCurveTo(center + cellWidth * 0.12, height * 0.59, center + cellWidth * 0.18, height * 0.78, center + cellWidth * 0.11, coreBottom);
        core.closePath();
        const coreGradient = context.createLinearGradient(0, coreBottom, 0, coreTip);
        coreGradient.addColorStop(0, "rgba(176,204,255,.62)");
        coreGradient.addColorStop(0.16, "rgba(255,253,229,.9)");
        coreGradient.addColorStop(0.55, "rgba(255,218,130,.68)");
        coreGradient.addColorStop(1, "rgba(255,128,32,0)");
        context.fillStyle = coreGradient;
        context.fill(core);
      }

      context.save();
      context.globalCompositeOperation = "destination-out";
      context.globalAlpha = 0.22;
      for (let wisp = 0; wisp < 3; wisp += 1) {
        context.beginPath();
        context.lineWidth = 5 + random() * 8;
        context.lineCap = "round";
        context.moveTo(center + (random() - 0.5) * cellWidth * 0.18, bottom - height * (0.08 + random() * 0.13));
        context.bezierCurveTo(
          center + (random() - 0.5) * cellWidth * 0.34,
          height * (0.62 - random() * 0.12),
          center + (random() - 0.5) * cellWidth * 0.3,
          height * (0.43 - random() * 0.1),
          tipX + (random() - 0.5) * cellWidth * 0.12,
          height * (0.26 + random() * 0.13),
        );
        context.stroke();
      }
      context.restore();
    }
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.userData = {
    deterministicSeed: coreOnly ? 9127 : 7321,
    atlasCells: FIRE_FLAME_ATLAS_CELLS,
    pixels: [2048, 512],
    fullEdgeFade: true,
    atlasRole: coreOnly ? "selective pale cores" : "irregular outer flames",
    colorRamp: coreOnly ? "blue-white-pale-gold" : "blue-gold-amber-red",
  };
  return texture;
}

function loadPatagoniaLouvreTexture() {
  const texture = new THREE.TextureLoader().load(patagoniaLouvreAlbedoUrl, (loadedTexture) => {
    const image = loadedTexture.image;
    texture.userData.loaded = true;
    texture.userData.decodedPixels = [image.naturalWidth || image.width, image.naturalHeight || image.height];
  });
  texture.name = "Patagonia Louvre 77-by-128-inch single-slab albedo";
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  texture.rotation = 0;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.userData = {
    asset: PATAGONIA_LOUVRE_ASSET,
    masterPixels: [...PATAGONIA_LOUVRE_PIXELS],
    physicalSizeInches: [77, 128],
    nonRepeatingSlab: true,
    loaded: false,
  };
  return texture;
}

function materials() {
  const carpet = carpetTextures();
  const kitchenGreyWalnut = loadKitchenGreyWalnutTexture();
  const eastBurlShelfAlbedo = loadEastBurlShelfTexture();
  const wallLimewashAlbedo = loadWallLimewashTexture();
  const ceilingLimewashAlbedo = loadCeilingLimewashTexture();
  const travertine = stoneTexture();
  const patagoniaLouvre = loadPatagoniaLouvreTexture();
  const fireplaceBrass = loadFireplaceBrassPatinaTextures();
  const fireplaceGlow = fireGlowTexture();
  const flameAtlas = fireFlameAtlasTexture(false);
  const flameCoreAtlas = fireFlameAtlasTexture(true);
  const lightKitchenWalnut = new THREE.MeshPhysicalMaterial({
    name: "Kitchen-matched light grey-brown walnut built-ins",
    color: 0xb3b6b8,
    map: kitchenGreyWalnut,
    roughness: 0.61,
    metalness: 0,
    clearcoat: 0.018,
    clearcoatRoughness: 0.82,
    envMapIntensity: 0.47,
    userData: { textureAsset: KITCHEN_GREY_WALNUT_ASSET, finish: "reference light grey-brown walnut from kitchen" },
  });
  const horizontalWalnutMap = loadKitchenGreyWalnutTexture();
  horizontalWalnutMap.name = "Selected light grey-brown walnut horizontal-grain albedo";
  horizontalWalnutMap.center.set(0.5, 0.5);
  horizontalWalnutMap.rotation = Math.PI / 2;
  horizontalWalnutMap.needsUpdate = true;
  horizontalWalnutMap.userData = {
    ...kitchenGreyWalnut.userData,
    derivedFrom: kitchenGreyWalnut.name,
    grainDirection: "horizontal",
    loaded: false,
  };
  const horizontalLightWalnut = lightKitchenWalnut.clone();
  horizontalLightWalnut.name = "Selected light grey-brown walnut horizontal-grain millwork";
  horizontalLightWalnut.map = horizontalWalnutMap;
  horizontalLightWalnut.userData = {
    ...lightKitchenWalnut.userData,
    derivedFrom: lightKitchenWalnut.name,
    grainDirection: "horizontal",
  };
  const smoothCounterEdgeWalnut = horizontalLightWalnut.clone();
  smoothCounterEdgeWalnut.name = "Smooth same-family selected-walnut exposed edge";
  smoothCounterEdgeWalnut.map = null;
  smoothCounterEdgeWalnut.color.setHex(0x736d69);
  smoothCounterEdgeWalnut.roughness = 0.56;
  smoothCounterEdgeWalnut.envMapIntensity = 0.65;
  smoothCounterEdgeWalnut.needsUpdate = true;
  smoothCounterEdgeWalnut.userData = {
    ...horizontalLightWalnut.userData,
    sourceMaterial: horizontalLightWalnut.name,
    sameSelectedWoodFamily: true,
    untexturedNarrowEdge: true,
    displayCompensatedColor: "#736d69",
    displayCompensatedRoughness: 0.56,
    displayCompensatedEnvMapIntensity: 0.65,
    emissiveIncluded: false,
    visibleCounterFasciaAndChamfer: true,
    alsoUsedForShelfFrontRoundOver: true,
    sharedAcrossCounterAndShelfExposedEdges: true,
    sourceTextureAverageSrgb: "#7e736f",
    sourceColorMultiplier: "#b3b6b8",
    finishCorrectionOnly: true,
  };
  const eastBurlShelf = new THREE.MeshPhysicalMaterial({
    name: "East midpoint-tone burl veneer sculptural bookcase",
    color: 0xffffff,
    map: eastBurlShelfAlbedo,
    roughness: 0.61,
    metalness: 0,
    clearcoat: 0.018,
    clearcoatRoughness: 0.82,
    envMapIntensity: 0.47,
    userData: {
      textureAsset: EAST_BURL_SHELF_ALBEDO_ASSET,
      finish: "restrained satin burl veneer midway between the reference and selected light walnut",
      generatedFromUserReference: true,
      colorBlend: "50% warm reference burl and 50% existing cool grey-brown walnut",
      averageSrgb: "#766051",
      displayColorMultiplier: "#ffffff",
      displayTargetAverageSrgb: "#766051",
      onlyEastFeatureMillwork: true,
      eastShelvesSegmentsAndLowerCabinetOnly: true,
      eastShelfBoardCount: 6,
      eastColumnSegmentCount: 6,
      eastLowerCabinetMeshCount: 11,
      eastTotalBurlMeshCount: 23,
      seamlessPhysicalScaleMapping: true,
    },
  });
  const referencePatinatedFireplaceBrass = new THREE.MeshPhysicalMaterial({
    name: "Large-scale softly varied patinated brass fireplace cladding",
    color: 0xb9bec6,
    map: fireplaceBrass.albedo,
    roughnessMap: fireplaceBrass.roughness,
    metalnessMap: fireplaceBrass.metalness,
    metalness: 1,
    roughness: 0.92,
    clearcoat: 0.018,
    clearcoatRoughness: 0.72,
    envMapIntensity: 1.35,
    emissive: 0x171412,
    emissiveIntensity: 0.028,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    userData: {
      finish: "broad softly clouded low-contrast architectural brass patina",
      generatedFromUserReference: true,
      sourceAsset: FIREPLACE_BRASS_PATINA_REFERENCE_ASSET,
      textureAssets: {
        albedo: FIREPLACE_BRASS_PATINA_ALBEDO_ASSET,
        roughness: FIREPLACE_BRASS_PATINA_ROUGHNESS_ASSET,
        metalness: FIREPLACE_BRASS_PATINA_METALNESS_ASSET,
      },
      continuousAcrossLowerWrapAndColumnSides: true,
      patinaCharacter: "broad neutral smoke-bronze fields with restrained antique-gold warmth and soft mineral transitions",
      patternScaleMultiplier: 2.25,
      physicalSampleScaleMultiplier: 2,
      albedoLocalContrastReductionPercent: 55,
      albedoNeutralizerHex: "#b9bec6",
      smootherColorVariation: true,
      largerFainterPatinaFields: true,
      auxiliaryMapsDerivedFromCurrentAlbedo: true,
      auxiliaryMapsLargeScaleAndLowContrast: true,
    },
  });
  const bookcaseBrassUvRepeat = [
    BOOKCASE_VENEER_UV_SAMPLE_INCHES[0] / FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES[0],
    BOOKCASE_VENEER_UV_SAMPLE_INCHES[1] / FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES[1],
  ];
  const bookcaseBrassTexture = (source, role) => {
    const texture = source.clone();
    texture.name = `Bookcase shelf ${role} derived from ${source.name}`;
    texture.repeat.set(...bookcaseBrassUvRepeat);
    texture.needsUpdate = true;
    texture.userData = {
      ...source.userData,
      derivedFrom: source.name,
      finishRole: `bookcase shelf brass ${role}`,
      uvBasisInches: [...BOOKCASE_VENEER_UV_SAMPLE_INCHES],
      physicalTextureSampleInches: [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES],
      textureRepeatForPhysicalScale: [...bookcaseBrassUvRepeat],
    };
    return texture;
  };
  const bookcaseShelfBrassMaps = {
    map: bookcaseBrassTexture(referencePatinatedFireplaceBrass.map, "albedo"),
    roughnessMap: bookcaseBrassTexture(referencePatinatedFireplaceBrass.roughnessMap, "roughness"),
    metalnessMap: bookcaseBrassTexture(referencePatinatedFireplaceBrass.metalnessMap, "metalness"),
  };
  const bookcaseShelfBrass = referencePatinatedFireplaceBrass.clone();
  bookcaseShelfBrass.name = "Bookcase shelf softly patinated brass";
  bookcaseShelfBrass.map = bookcaseShelfBrassMaps.map;
  bookcaseShelfBrass.roughnessMap = bookcaseShelfBrassMaps.roughnessMap;
  bookcaseShelfBrass.metalnessMap = bookcaseShelfBrassMaps.metalnessMap;
  bookcaseShelfBrass.userData = {
    ...referencePatinatedFireplaceBrass.userData,
    finish: "fireplace-matched softly patinated brass for display shelves",
    derivedFromMaterial: referencePatinatedFireplaceBrass.name,
    textureMappingIndependentFromFireplace: true,
    physicalTextureSampleInches: [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES],
    textureRepeatForFortyEightInchUvBasis: [...bookcaseBrassUvRepeat],
  };
  bookcaseShelfBrass.needsUpdate = true;
  const rubbedFireplaceBrassEdge = new THREE.MeshPhysicalMaterial({
    name: "Reference-matched rubbed brass fireplace edges",
    color: 0x6b5e52,
    metalness: 0.78,
    roughness: 0.47,
    clearcoat: 0.02,
    clearcoatRoughness: 0.68,
    envMapIntensity: 1.16,
    emissive: 0x141210,
    emissiveIntensity: 0.014,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    userData: {
      finish: "rubbed edge from the same broad softly clouded brass family",
      matchedPatinaMaterialName: referencePatinatedFireplaceBrass.name,
      generatedFromUserReference: true,
    },
  });
  const wallLimewash = new THREE.MeshStandardMaterial({
    name: "Warm greige hand-brushed limewash walls",
    color: 0xffffff,
    map: wallLimewashAlbedo,
    roughness: 0.97,
    metalness: 0,
    side: THREE.DoubleSide,
    userData: {
      finish: "matte mineral limewash with broad feathered overlapping brush strokes",
      textureAsset: WALL_LIMEWASH_ALBEDO_ASSET,
      texturePixels: [...WALL_LIMEWASH_ALBEDO_PIXELS],
      physicalTextureSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
      sourcePanelInches: [...LIMEWASH_SOURCE_PANEL_INCHES],
      legacySolidColorHex: WALL_LIMEWASH_TARGET_AVERAGE_SRGB,
      targetAverageSrgb: WALL_LIMEWASH_TARGET_AVERAGE_SRGB,
      bakedAlbedoPreservesLegacyWallColor: true,
      materialTintHex: "#ffffff",
      generatedFromUserStrokeReference: true,
      referenceUsedForStrokePatternOnly: true,
      broadFeatheredOverlappingBrushPasses: true,
      largerSmudgierStrokeField: true,
      broadGestureScaleInches: [...LIMEWASH_BROAD_GESTURE_SCALE_INCHES],
      highFrequencyGrainSuppressed: true,
      physicalPatternScaleMultiplier: 2,
      worldRegisteredUvs: true,
      ceilingUsesSeparateColorMatchedLimewashMaterial: true,
    },
  });
  const ceilingLimewash = new THREE.MeshStandardMaterial({
    name: "Light warm hand-brushed limewash ceiling",
    color: 0xffffff,
    map: ceilingLimewashAlbedo,
    roughness: 0.97,
    metalness: 0,
    side: THREE.DoubleSide,
    userData: {
      finish: "matte mineral limewash sharing the wall brush-stroke field",
      textureAsset: CEILING_LIMEWASH_ALBEDO_ASSET,
      texturePixels: [...CEILING_LIMEWASH_ALBEDO_PIXELS],
      physicalTextureSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
      sourcePanelInches: [...LIMEWASH_SOURCE_PANEL_INCHES],
      legacySolidColorHex: CEILING_LIMEWASH_TARGET_AVERAGE_SRGB,
      targetAverageSrgb: CEILING_LIMEWASH_TARGET_AVERAGE_SRGB,
      bakedAlbedoPreservesLegacyCeilingColor: true,
      materialTintHex: "#ffffff",
      generatedFromUserStrokeReference: true,
      sameStrokeFieldAsWalls: true,
      broadFeatheredOverlappingBrushPasses: true,
      largerSmudgierStrokeField: true,
      broadGestureScaleInches: [...LIMEWASH_BROAD_GESTURE_SCALE_INCHES],
      highFrequencyGrainSuppressed: true,
      physicalPatternScaleMultiplier: 2,
      surfaceDistanceRegisteredUvs: true,
      continuousAcrossSlopesAndFlatCenter: true,
    },
  });
  return {
    plaster: wallLimewash,
    ceiling: ceilingLimewash,
    trim: new THREE.MeshPhysicalMaterial({ name: "Painted ivory trim", color: 0xfffaf1, roughness: 0.57, clearcoat: 0.05 }),
    builtIn: lightKitchenWalnut,
    builtInHorizontal: horizontalLightWalnut,
    counterEdgeWalnut: smoothCounterEdgeWalnut,
    millworkEdgeWalnut: smoothCounterEdgeWalnut,
    shelfBack: lightKitchenWalnut,
    eastBurlShelf,
    bookcaseBurl: eastBurlShelf,
    bookcaseShelfBrass,
    carpet: new THREE.MeshStandardMaterial({ name: "Heathered wool carpet", color: 0xffffff, map: carpet.map, bumpMap: carpet.bump, bumpScale: 0.012, roughness: 1 }),
    stone: new THREE.MeshStandardMaterial({ name: "Warm beige travertine", color: 0xffffff, map: travertine, bumpMap: travertine, bumpScale: 0.018, roughness: 0.78 }),
    dark: new THREE.MeshStandardMaterial({ name: "Brushed nickel fixed hardware", color: 0x85827b, roughness: 0.28, metalness: 0.75 }),
    cabinetHardware: new THREE.MeshStandardMaterial({ name: "Aged bronze cabinet hardware", color: 0x70543a, roughness: 0.32, metalness: 0.7 }),
    westBookcaseHardware: new THREE.MeshStandardMaterial({
      name: "Legible satin bronze west-bookcase hardware",
      color: 0x966f46,
      roughness: 0.24,
      metalness: 0.8,
      envMapIntensity: 1.25,
      userData: { sameBronzeFamily: true, legibilityIncreasePercent: 25 },
    }),
    millworkShadow: new THREE.MeshStandardMaterial({
      name: "Smooth warm-walnut recessed support shadow",
      color: 0x5a554f,
      roughness: 0.94,
      metalness: 0,
      userData: { untexturedToPreventCompressedGrainArtifacts: true, sameWarmWalnutFamily: true },
    }),
    firebox: new THREE.MeshStandardMaterial({ name: "Dark firebox interior", color: 0x0b0a09, roughness: 0.92 }),
    fireBed: new THREE.MeshStandardMaterial({ name: "Granular charcoal fireplace burner bed", color: 0x120d0a, roughness: 0.98, metalness: 0 }),
    fire: new THREE.MeshStandardMaterial({ name: "Hot irregular fireplace ember", color: 0x5a1405, emissive: 0xff5318, emissiveIntensity: 1.35, roughness: 0.9 }),
    fireEmberWarm: new THREE.MeshStandardMaterial({ name: "Warm irregular fireplace ember", color: 0x2d0d05, emissive: 0xd92d08, emissiveIntensity: 0.68, roughness: 0.94 }),
    fireLog: new THREE.MeshStandardMaterial({ name: "Rounded charred fireplace log", color: 0x160c08, emissive: 0x3a0e06, emissiveIntensity: 0.1, roughness: 1 }),
    fireFlameRear: new THREE.MeshBasicMaterial({ name: "Dim rear fireplace flame wisp", color: 0xffb078, map: flameAtlas, transparent: true, opacity: 0.34, blending: THREE.NormalBlending, depthWrite: false, depthTest: true, alphaTest: 0.012, side: THREE.DoubleSide, toneMapped: true }),
    fireFlameOuter: new THREE.MeshBasicMaterial({ name: "Soft photographic fireplace flame card", color: 0xffffff, map: flameAtlas, transparent: true, opacity: 0.58, blending: THREE.NormalBlending, depthWrite: false, depthTest: true, alphaTest: 0.015, side: THREE.DoubleSide, toneMapped: true }),
    fireFlameInner: new THREE.MeshBasicMaterial({ name: "Restrained additive fireplace flame core", color: 0xffe5bd, map: flameCoreAtlas, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, alphaTest: 0.01, side: THREE.DoubleSide, toneMapped: true }),
    fireGlow: new THREE.MeshBasicMaterial({ name: "Localized soft linear-fire glow", color: 0xff9a52, map: fireplaceGlow, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: true }),
    lowerPatinatedBrass: referencePatinatedFireplaceBrass,
    lowerPatinatedBrassEdge: rubbedFireplaceBrassEdge,
    fireplacePatinatedBrass: referencePatinatedFireplaceBrass,
    patagoniaLouvre: new THREE.MeshPhysicalMaterial({
      name: "Subtly translucent polished Patagonia Louvre marble slab face",
      color: 0xffffff,
      map: patagoniaLouvre,
      metalness: 0,
      roughness: 0.3,
      clearcoat: 0.42,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.72,
      transmission: 0.1,
      thickness: 2 / 12,
      ior: 1.5,
      attenuationColor: new THREE.Color(0xffe6cf),
      attenuationDistance: 0.5,
    }),
    patagoniaLouvreEdge: new THREE.MeshPhysicalMaterial({
      name: "Two-inch Patagonia Louvre marble slab edge",
      color: 0x8c837a,
      metalness: 0,
      roughness: 0.34,
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
    }),
    columnBrass: rubbedFireplaceBrassEdge,
    columnBrassPatina: referencePatinatedFireplaceBrass,
    glass: new THREE.MeshPhysicalMaterial({ name: "Night reflective glazing", color: 0x465052, roughness: 0.16, transparent: true, opacity: 0.36, transmission: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.18, depthWrite: false, side: THREE.DoubleSide }),
    outside: new THREE.MeshBasicMaterial({ name: "Exterior field beyond glazing", color: 0x0b0e0f, side: THREE.DoubleSide }),
    void: new THREE.MeshBasicMaterial({ name: "Unbuilt space beyond passage", color: 0xffffff, map: voidTexture(), side: THREE.DoubleSide }),
    light: new THREE.MeshStandardMaterial({ name: "Warm recessed light lens", color: 0xffe1ba, emissive: 0xffd3a3, emissiveIntensity: 4.5, side: THREE.DoubleSide }),
    planFloor: new THREE.MeshBasicMaterial({ name: "Plan cutaway floor", color: 0xb7ad9e, depthTest: false, depthWrite: false }),
    planWall: new THREE.MeshBasicMaterial({ name: "Plan cut wall poche", color: 0x4c4640, depthTest: false, depthWrite: false }),
    planGlass: new THREE.MeshBasicMaterial({ name: "Plan glazing marker", color: 0x526d70, depthTest: false, depthWrite: false }),
    planFeature: new THREE.MeshBasicMaterial({ name: "Plan fixed architecture", color: 0x8a6849, depthTest: false, depthWrite: false }),
    accent: new THREE.MeshBasicMaterial({ name: "Plan relationship accent", color: 0x653f25, transparent: true, opacity: 0.96, depthTest: false, depthWrite: false }),
  };
}

function buildShell(root, mat) {
  const d = LIVING_ROOM_DIMENSIONS;
  const hx = d.eastWest / 2;
  const hz = d.northSouth / 2;
  const t = d.wallThickness;
  const shell = new THREE.Group();
  shell.name = "Four-sided living room enclosure";
  root.add(shell);

  box(shell, "Living room carpet floor", [d.eastWest + 0.7, 0.18, d.northSouth + 0.7], [0, -0.09, 0], mat.carpet, { castShadow: false });
  box(shell, "North fireplace wall", [d.eastWest, d.eaveHeight, t], [0, d.eaveHeight / 2, -hz - t / 2], mat.plaster);

  // The window is a real aperture through the gable wall, not glazing layered
  // over an opaque box. Local X maps to room Z after the group rotation.
  const westElevation = new THREE.Shape();
  westElevation.moveTo(-hz, 0);
  westElevation.lineTo(hz, 0);
  westElevation.lineTo(hz, d.eaveHeight);
  westElevation.lineTo(d.flatCeilingWidth / 2, d.ridgeHeight);
  westElevation.lineTo(-d.flatCeilingWidth / 2, d.ridgeHeight);
  westElevation.lineTo(-hz, d.eaveHeight);
  westElevation.closePath();
  const windowHole = new THREE.Path();
  const halfWindow = d.archedWindow.width / 2;
  windowHole.moveTo(-halfWindow, d.archedWindow.sill);
  windowHole.lineTo(-halfWindow, d.archedWindow.spring);
  windowHole.absellipse(0, d.archedWindow.spring, halfWindow, d.archedWindow.rise, Math.PI, 0, true);
  windowHole.lineTo(halfWindow, d.archedWindow.sill);
  windowHole.closePath();
  westElevation.holes.push(windowHole);
  const westGeometry = new THREE.ExtrudeGeometry(westElevation, { depth: t, bevelEnabled: false, curveSegments: 64 });
  westGeometry.translate(0, 0, -t / 2);
  westGeometry.name = "West gable wall with arched aperture geometry";
  const westWall = new THREE.Mesh(westGeometry, mat.plaster);
  westWall.name = "West arched-window gable wall with true opening";
  westWall.position.x = -hx;
  westWall.rotation.y = Math.PI / 2;
  westWall.castShadow = true;
  westWall.receiveShadow = true;
  shell.add(westWall);

  const doorSide = (d.eastWest - d.frenchDoors.width) / 2;
  for (const side of [-1, 1]) box(shell, `${side < 0 ? "West" : "East"} south-wall return`, [doorSide, d.eaveHeight, t], [side * (d.frenchDoors.width / 2 + doorSide / 2), d.eaveHeight / 2, hz + t / 2], mat.plaster);
  const openNorth = d.openPassage.center - d.openPassage.width / 2;
  const openSouth = d.openPassage.center + d.openPassage.width / 2;
  const northPier = openNorth + hz;
  const southPier = hz - openSouth;
  const loftWidth = 6.4;
  const loftCenter = -2;
  const loftLeft = loftCenter - loftWidth / 2;
  const loftRight = loftCenter + loftWidth / 2;
  const loftBottom = d.loftRail.bottom - 0.2;
  box(shell, "North east-wall pier", [t, d.eaveHeight, northPier], [hx + t / 2, d.eaveHeight / 2, (-hz + openNorth) / 2], mat.plaster);
  box(shell, "South east-wall pier", [t, d.eaveHeight, southPier], [hx + t / 2, d.eaveHeight / 2, (openSouth + hz) / 2], mat.plaster);
  box(shell, "South lintel above French doors", [d.frenchDoors.width, d.eaveHeight - d.frenchDoors.height, t], [0, d.frenchDoors.height + (d.eaveHeight - d.frenchDoors.height) / 2, hz + t / 2], mat.plaster);
  box(shell, "East wall band between passage and loft", [t, loftBottom - d.openPassage.height, d.openPassage.width], [hx + t / 2, (loftBottom + d.openPassage.height) / 2, d.openPassage.center], mat.plaster);
  const upperReturnHeight = d.eaveHeight - loftBottom;
  const upperNorthReturn = loftLeft - openNorth;
  const upperSouthReturn = openSouth - loftRight;
  box(shell, "North return beside upper loft aperture", [t, upperReturnHeight, upperNorthReturn], [hx + t / 2, loftBottom + upperReturnHeight / 2, (openNorth + loftLeft) / 2], mat.plaster);
  box(shell, "South return beside upper loft aperture", [t, upperReturnHeight, upperSouthReturn], [hx + t / 2, loftBottom + upperReturnHeight / 2, (loftRight + openSouth) / 2], mat.plaster);

  const gable = new THREE.Shape();
  gable.moveTo(-hz, 0);
  gable.lineTo(hz, 0);
  gable.lineTo(d.flatCeilingWidth / 2, d.ridgeHeight - d.eaveHeight);
  gable.lineTo(-d.flatCeilingWidth / 2, d.ridgeHeight - d.eaveHeight);
  gable.closePath();
  const loftHole = new THREE.Path();
  loftHole.moveTo(loftLeft, 0.015);
  ceilingProfileBetween(loftLeft, loftRight, d, 0.22).forEach(([offset, height]) => {
    loftHole.lineTo(offset, height - d.eaveHeight);
  });
  loftHole.lineTo(loftRight, 0.015);
  loftHole.closePath();
  gable.holes.push(loftHole);
  const eastEnd = new THREE.Group();
  eastEnd.name = "East upper truncated gable";
  eastEnd.position.set(hx + t / 2, d.eaveHeight, 0);
  eastEnd.rotation.y = -Math.PI / 2;
  eastEnd.userData.planCutaway = true;
  shapeMesh(eastEnd, "East gable with flat ceiling crown", gable, mat.plaster);
  shell.add(eastEnd);

  const baseH = 0.4;
  box(shell, "North wall baseboard", [d.eastWest, baseH, 0.1], [0, baseH / 2, -hz + 0.06], mat.trim, { planCutaway: true });
  box(shell, "West wall baseboard", [0.1, baseH, d.northSouth], [-hx + 0.18, baseH / 2, 0], mat.trim, { planCutaway: true });
  for (const side of [-1, 1]) box(shell, `${side < 0 ? "West" : "East"} south-return baseboard`, [doorSide, baseH, 0.1], [side * (d.frenchDoors.width / 2 + doorSide / 2), baseH / 2, hz - 0.06], mat.trim, { planCutaway: true });
  box(shell, "North east-return baseboard", [0.1, baseH, northPier], [hx - 0.06, baseH / 2, (-hz + openNorth) / 2], mat.trim, { planCutaway: true });
  box(shell, "South east-return baseboard", [0.1, baseH, southPier], [hx - 0.06, baseH / 2, (openSouth + hz) / 2], mat.trim, { planCutaway: true });
  return shell;
}

function buildCeiling(root, mat) {
  const d = LIVING_ROOM_DIMENSIONS;
  const hz = d.northSouth / 2;
  const flatHalf = d.flatCeilingWidth / 2;
  const slopeRun = hz - flatHalf;
  const rise = d.ridgeHeight - d.eaveHeight;
  const slope = Math.hypot(slopeRun, rise);
  const angle = Math.atan2(slopeRun, rise);
  const slopeAngleDegrees = THREE.MathUtils.radToDeg(Math.atan(d.ceilingSlope));
  const group = new THREE.Group();
  group.name = "Truncated vaulted ceiling and recessed lights";
  group.userData.ceilingProfile = "flat-center truncated vault";
  group.userData.flatCenterWidthFeet = d.flatCeilingWidth;
  group.userData.slopeRisePerRun = d.ceilingSlope;
  group.userData.slopeAngleDegrees = slopeAngleDegrees;
  group.userData.planCutaway = true;
  root.add(group);

  for (const [side, rotation] of [[-1, angle], [1, -angle]]) {
    const geometry = new THREE.PlaneGeometry(d.eastWest + 0.18, slope + 0.045);
    geometry.name = `${side < 0 ? "North" : "South"} sloped ceiling geometry`;
    const plane = new THREE.Mesh(geometry, mat.ceiling);
    plane.name = `${side < 0 ? "North" : "South"} sloped ceiling plane`;
    plane.position.set(0, (d.eaveHeight + d.ridgeHeight) / 2, side * (flatHalf + slopeRun / 2));
    plane.rotation.x = rotation;
    plane.receiveShadow = true;
    group.add(plane);
  }
  const flatGeometry = new THREE.PlaneGeometry(d.eastWest + 0.18, d.flatCeilingWidth + 0.08);
  flatGeometry.name = "Horizontal center ceiling geometry";
  const flat = new THREE.Mesh(flatGeometry, mat.ceiling);
  flat.name = "Horizontal flat section at center of vault";
  flat.position.set(0, d.ridgeHeight - 0.018, 0);
  flat.rotation.x = -Math.PI / 2;
  flat.receiveShadow = true;
  group.add(flat);
  for (const side of [-1, 1]) {
    box(group, `${side < 0 ? "North" : "South"} flat-ceiling transition feather`, [d.eastWest + 0.1, 0.045, 0.09], [0, d.ridgeHeight - 0.035, side * flatHalf], mat.ceiling, { castShadow: false });
  }
  let number = 0;
  for (const z of [-4.85, 4.85]) {
    const y = ceilingHeightAt(z, d, 0.06);
    const rotation = z < 0 ? angle : -angle;
    for (const x of [-5.2, 0, 5.2]) {
      number += 1;
      const ringGeometry = new THREE.CircleGeometry(0.21, 32);
      ringGeometry.name = `Recessed light ${number} trim ring geometry`;
      const ring = new THREE.Mesh(ringGeometry, mat.trim);
      ring.name = `Recessed ceiling light ${number} trim ring`;
      ring.position.set(x, y - 0.018, z);
      ring.rotation.x = rotation;
      ring.castShadow = false;
      group.add(ring);
      const geometry = new THREE.CircleGeometry(0.145, 32);
      geometry.name = `Recessed light ${number} lens geometry`;
      const lens = new THREE.Mesh(geometry, mat.light);
      lens.name = `Recessed ceiling light ${number}`;
      lens.position.set(x, y - 0.035, z);
      lens.rotation.x = rotation;
      lens.castShadow = false;
      group.add(lens);
      const light = new THREE.SpotLight(0xffd3a3, 45, 18, 0.61, 0.68, 2);
      light.name = `Recessed ceiling illumination ${number}`;
      light.position.set(x, y - 0.16, z);
      light.target.position.set(x, 0.2, z * 0.62);
      light.castShadow = false;
      light.userData.daylightIntensity = 45;
      light.userData.eveningIntensity = 125;
      light.userData.planHidden = true;
      group.add(light, light.target);
    }
  }
  return group;
}

function buildArchedWindow(root, mat) {
  const d = LIVING_ROOM_DIMENSIONS;
  const w = d.archedWindow;
  const group = new THREE.Group();
  group.name = "Arched window assembly — west wall";
  group.position.set(-d.eastWest / 2 + 0.025, 0, 0);
  group.rotation.y = Math.PI / 2;
  group.userData = {
    wall: "west",
    faces: "east",
    opposite: "openPassage",
    photoDerived: true,
    planCutaway: true,
    widthInches: w.width * 12,
    sillHeightInches: w.sill * 12,
    lowerTransomHeightInches: w.lowerTransom * 12,
    archSpringHeightInches: w.spring * 12,
    archRiseInches: w.rise * 12,
    apexHeightInches: (w.spring + w.rise) * 12,
    finishedCasingWidthInches: (w.width + 0.68) * 12,
    finishedCasingBottomHeightInches: (w.sill - 0.04 - 0.38 / 2) * 12,
    finishedCasingApexHeightInches: (w.spring + w.rise + 0.04 + 0.42 / 2) * 12,
    verticalBays: 4,
  };
  root.add(group);

  const shape = archShape(w.width, w.sill, w.spring, w.rise);
  shapeMesh(group, "Arched window exterior light field", shape, mat.outside, -0.42);
  shapeMesh(group, "Arched window glazing", shape, mat.glass, -0.025);
  const half = w.width / 2;
  box(group, "Arched window north reveal", [0.36, w.spring - w.sill + 0.22, 0.54], [-half, (w.spring + w.sill) / 2, -0.08], mat.trim);
  box(group, "Arched window south reveal", [0.36, w.spring - w.sill + 0.22, 0.54], [half, (w.spring + w.sill) / 2, -0.08], mat.trim);
  box(group, "Arched window interior north casing", [0.42, w.spring - w.sill + 0.38, 0.2], [-half - 0.13, (w.spring + w.sill) / 2, 0.12], mat.trim);
  box(group, "Arched window interior south casing", [0.42, w.spring - w.sill + 0.38, 0.2], [half + 0.13, (w.spring + w.sill) / 2, 0.12], mat.trim);
  box(group, "Arched window sill", [w.width + 0.68, 0.38, 0.56], [0, w.sill - 0.04, 0.09], mat.trim);
  shapeMesh(group, "Continuous arched window head casing", archHeadBand(w.width + 0.26, w.spring, w.rise + 0.04, 0.42), mat.trim, 0.115);
  for (const side of [-1, 1]) box(group, `${side < 0 ? "North" : "South"} arched-casing spring transition`, [0.44, 0.38, 0.24], [side * (half + 0.13), w.spring + 0.015, 0.115], mat.trim);
  const transomHeight = 0.58;
  box(group, "Arched window lower-to-clerestory transom", [w.width, transomHeight, 0.3], [0, w.lowerTransom, 0.1], mat.trim);
  [-w.width / 4, 0, w.width / 4].forEach((x, index) => {
    const lowerHeight = w.lowerTransom - w.sill;
    box(group, `Arched window lower mullion ${index + 1}`, [0.38, lowerHeight, 0.3], [x, w.sill + lowerHeight / 2, 0.1], mat.trim);
    const archTop = w.spring + w.rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2));
    const upperHeight = archTop - w.lowerTransom;
    box(group, `Arched window upper aligned mullion ${index + 1}`, [0.38, upperHeight, 0.3], [x, w.lowerTransom + upperHeight / 2, 0.1], mat.trim);
  });
  const light = new THREE.RectAreaLight(0xd9ddd7, 1.65, w.width, 9.5);
  light.name = "Arched window daylight wash";
  light.position.set(0, 7.1, 0.6);
  light.lookAt(0, 6, 8);
  light.userData.daylightIntensity = 1.65;
  light.userData.eveningIntensity = 0.08;
  light.userData.planHidden = true;
  group.add(light);
  return group;
}

function addReferenceBookcasePull(parent, mat, {
  name,
  x,
  y,
  front,
  orientation,
}) {
  const inch = 1 / 12;
  const barWidth = orientation === "vertical" ? 0.225 : 5.5;
  const barHeight = orientation === "vertical" ? 5.75 : 0.225;
  const barDepth = 0.22;
  const standOffDepth = 0.34;
  const totalProjection = 0.56;
  const barCenterZ = front + (totalProjection - barDepth / 2) * inch;
  const bar = roundedBox(
    parent,
    name,
    [barWidth * inch, barHeight * inch, barDepth * inch],
    [x, y, barCenterZ],
    mat.westBookcaseHardware,
    { radius: 0.07 * inch, segments: 4, castShadow: false },
  );
  bar.userData.orientation = orientation;
  bar.userData.projectionInches = totalProjection;
  const offsets = orientation === "vertical" ? [[0, -1.72], [0, 1.72]] : [[-1.78, 0], [1.78, 0]];
  offsets.forEach(([offsetX, offsetY], index) => {
    roundedBox(
      parent,
      `${name} standoff ${index + 1}`,
      [0.2 * inch, 0.2 * inch, standOffDepth * inch],
      [x + offsetX * inch, y + offsetY * inch, front + standOffDepth * inch / 2],
      mat.westBookcaseHardware,
      { radius: 0.05 * inch, segments: 3, castShadow: false },
    );
  });
  return bar;
}

function referenceBookcase(parent, mat, x, side) {
  const dimensions = LIVING_ROOM_DIMENSIONS.fireplaceWall;
  const inch = 1 / 12;
  const isWest = side === "West";
  const group = new THREE.Group();
  group.name = `${side} built-in bookcase`;
  group.position.x = x;
  parent.add(group);

  const bayWidthInches = dimensions.bookcaseBayWidth * 12;
  const cabinetWidthInches = dimensions.bookcaseWidth * 12;
  const cabinetDepthInches = dimensions.cabinetDepth * 12;
  const counterDepthInches = dimensions.counterDepth * 12;
  const counterTopInches = 32.4;
  const counterHeightInches = 1.375;
  const counterUndersideInches = counterTopInches - counterHeightInches;
  const counterFasciaHeightInches = 0.3;
  const counterChamferInsetInches = 3;
  const shelfThicknessInches = 2.5;
  const shelfDepthInches = 14;
  const shelfBackInches = 0;
  const shelfFasciaHeightInches = 0.3;
  const shelfFrontInsetInches = 3;
  const shelfSideInsetInches = 3;
  const shelfBackInsetInches = 3;
  const shelfChamferDropInches = shelfThicknessInches - shelfFasciaHeightInches;
  const shelfCount = 6;
  const bookcaseWallZ = -LIVING_ROOM_DIMENSIONS.northSouth / 2 + 0.02;
  const ceilingBackInches = ceilingHeightAt(bookcaseWallZ, LIVING_ROOM_DIMENSIONS) * 12;
  const ceilingSlopeRisePerRun = LIVING_ROOM_DIMENSIONS.ceilingSlope;
  const shelfClearGapInches = (
    ceilingBackInches - counterTopInches - shelfCount * shelfThicknessInches
  ) / (shelfCount + 1);
  const shelfPitchInches = shelfClearGapInches + shelfThicknessInches;
  const shelfCentersInches = Array.from({ length: shelfCount }, (_, index) => (
    counterTopInches + shelfClearGapInches + shelfThicknessInches / 2 + index * shelfPitchInches
  ));
  const shelfWidthsInches = shelfCentersInches.map(() => bayWidthInches);
  const shelfOffsetsInches = shelfCentersInches.map(() => 0);
  const columnBottomInches = 32.4;
  const columnDiameterInches = 17;
  const columnRadiusInches = columnDiameterInches / 2;
  const twoColumnFlatRegionWidthInches = (bayWidthInches - 2 * columnDiameterInches) / 3;
  const twoColumnCenterOffsetInches = twoColumnFlatRegionWidthInches / 2 + columnRadiusInches;
  const singleOccupiedTierWideClearRegionInches = bayWidthInches
    - columnDiameterInches
    - twoColumnFlatRegionWidthInches;
  const columnCentersInches = [-twoColumnCenterOffsetInches, twoColumnCenterOffsetInches];
  const flatRegionWidthsInches = [
    twoColumnFlatRegionWidthInches,
    twoColumnFlatRegionWidthInches,
    twoColumnFlatRegionWidthInches,
  ];
  const columnWallThicknessInches = 0.625;
  const columnBackInches = 0;
  const columnProjectionInches = columnRadiusInches;
  const alternatingColumnSegments = shelfCentersInches.map((shelfCenterInches, index) => {
    const lowerShelfTopInches = index === 0
      ? counterTopInches
      : shelfCentersInches[index - 1] + shelfThicknessInches / 2;
    const upperShelfLowUndersideInches = shelfCenterInches - shelfThicknessInches / 2;
    const upperShelfRearUndersideInches = upperShelfLowUndersideInches
      + shelfChamferDropInches;
    const eastStationIndex = index % 2;
    const stationIndex = isWest ? 1 - eastStationIndex : eastStationIndex;
    return {
      tier: index + 1,
      stationIndex,
      side: stationIndex === 0 ? "left" : "right",
      centerXInches: columnCentersInches[stationIndex],
      bottomInches: lowerShelfTopInches,
      topLowInches: upperShelfLowUndersideInches,
      topRearInches: upperShelfRearUndersideInches,
      clearHeightInches: upperShelfLowUndersideInches - lowerShelfTopInches,
      maximumRearHeightInches: upperShelfRearUndersideInches - lowerShelfTopInches,
    };
  });
  const columnTopsInches = alternatingColumnSegments.map(({ topRearInches }) => topRearInches);
  const topOpenTierBottomInches = shelfCentersInches.at(-1) + shelfThicknessInches / 2;
  const shelfAssemblyTopInches = topOpenTierBottomInches;
  const backPanelBottomInches = counterTopInches;
  const backPanelTopInches = ceilingBackInches;
  const backPanelHeightInches = backPanelTopInches - backPanelBottomInches;
  const backPanelThicknessInches = 0.125;
  const backPanelFrontDatumInches = -0.06;
  const backPanelBackDatumInches = backPanelFrontDatumInches - backPanelThicknessInches;
  const backPanelMaterial = mat.fireplacePatinatedBrass;
  const backPanelTextureAsset = FIREPLACE_BRASS_PATINA_ALBEDO_ASSET;
  const backPanelPhysicalSampleInches = FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES;
  const carcassBottomInches = 3;
  const carcassTopInches = counterUndersideInches;
  const faceBottomInches = 3.75;
  const faceOuterMarginInches = 0.25;
  const faceRevealInches = 0.125;
  const faceTopInches = carcassTopInches - faceRevealInches;
  const drawerWidthInches = 22.5;
  const doorWidthInches = (
    cabinetWidthInches
    - faceOuterMarginInches * 2
    - faceRevealInches * 2
    - drawerWidthInches
  ) / 2;
  const baseVerticalMaterial = mat.bookcaseBurl;
  const baseHorizontalMaterial = mat.bookcaseBurl;
  const burlBaseMeshCount = 11;
  const burlTotalMeshCount = shelfCount + alternatingColumnSegments.length + burlBaseMeshCount;
  const registerBookcaseBoxUvVariants = (mesh) => {
    const position = mesh.geometry.getAttribute("position");
    const normal = mesh.geometry.getAttribute("normal");
    const activeUv = mesh.geometry.getAttribute("uv");
    const greyWoodUv = activeUv.clone();
    const burlUv = activeUv.clone();
    const sampleWidth = EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES[0] * inch;
    const sampleHeight = EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES[1] * inch;
    const registrationOriginX = -bayWidthInches * inch / 2;
    for (let vertex = 0; vertex < position.count; vertex += 1) {
      const x = mesh.position.x + position.getX(vertex);
      const y = mesh.position.y + position.getY(vertex);
      const z = mesh.position.z + position.getZ(vertex);
      const normalX = Math.abs(normal.getX(vertex));
      const normalY = Math.abs(normal.getY(vertex));
      if (normalX > 0.5) {
        burlUv.setXY(vertex, z / sampleWidth, y / sampleHeight);
      } else if (normalY > 0.5) {
        burlUv.setXY(vertex, (x - registrationOriginX) / sampleWidth, z / sampleHeight);
      } else {
        burlUv.setXY(vertex, (x - registrationOriginX) / sampleWidth, y / sampleHeight);
      }
    }
    const uvVariants = {
      greyWood: greyWoodUv,
      burl: burlUv,
    };
    BOOKCASE_UV_VARIANTS.set(mesh, uvVariants);
    mesh.bookcaseUvVariants = uvVariants;
    activeUv.copy(burlUv);
    activeUv.needsUpdate = true;
    Object.assign(mesh.userData, {
      bookcaseUvVariantsAvailable: ["grey-wood", "burl"],
      bookcaseUvVariant: "burl",
      burlVeneer: true,
      textureAsset: EAST_BURL_SHELF_ALBEDO_ASSET,
      physicalTextureSampleInches: [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES],
      physicallyScaledUvs: true,
      groupRegisteredFrontVeneer: true,
      materialName: mat.bookcaseBurl.name,
    });
    return mesh;
  };
  const tagBookcaseFinishMesh = (mesh, role) => {
    Object.assign(mesh.userData, {
      bookcaseFinishManaged: true,
      bookcaseFinishRole: role,
      bookcaseSide: side,
    });
    return mesh;
  };
  const preserveSharedBookcaseUvVariants = (mesh) => {
    const uv = mesh.geometry.getAttribute("uv");
    const sharedUv = uv.clone();
    const uvVariants = {
      greyWood: sharedUv.clone(),
      burl: sharedUv,
    };
    BOOKCASE_UV_VARIANTS.set(mesh, uvVariants);
    mesh.bookcaseUvVariants = uvVariants;
    Object.assign(mesh.userData, {
      bookcaseUvVariantsAvailable: ["grey-wood", "burl"],
      bookcaseUvVariant: "burl",
    });
  };

  group.userData = {
    side,
    style: "reference-inspired open sculptural walnut wall unit",
    referenceStyle: true,
    westReferenceStyle: isWest,
    eastReferenceStyle: !isWest,
    bayWidthFeet: dimensions.bookcaseBayWidth,
    bayWidthInches,
    widthFeet: dimensions.bookcaseWidth,
    cabinetFootprintWidthInches: cabinetWidthInches,
    topHeightFeet: (isWest ? backPanelTopInches : shelfAssemblyTopInches) / 12,
    overallMaxTopInches: isWest ? backPanelTopInches : shelfAssemblyTopInches,
    architecturalTopDatumInches: backPanelTopInches,
    ceilingBackInches,
    ceilingSlopeRisePerRun,
    nicheDepthFeet: dimensions.nicheDepth,
    shelfDepthFeet: dimensions.shelfDepth,
    cabinetDepthFeet: dimensions.cabinetDepth,
    cabinetDepthInches,
    counterDepthFeet: dimensions.counterDepth,
    counterDepthInches,
    finish: isWest
      ? "reference light grey-brown kitchen walnut"
      : "midpoint burl veneer feature millwork with exposed painted back",
    textureAsset: isWest ? KITCHEN_GREY_WALNUT_ASSET : EAST_BURL_SHELF_ALBEDO_ASSET,
    plasterBackExposed: !isWest,
    paintedWallBackExposed: !isWest,
    limewashWallBackExposed: !isWest,
    rightBackingRemoved: !isWest,
    upperBackIncluded: isWest,
    backPanelIncluded: isWest,
    backPanelContinuousSinglePanel: isWest,
    backPanelSeamCount: isWest ? 0 : null,
    backPanelWidthInches: isWest ? bayWidthInches : null,
    backPanelBottomInches: isWest ? backPanelBottomInches : null,
    backPanelTopInches: isWest ? backPanelTopInches : null,
    backPanelHeightInches: isWest ? backPanelHeightInches : null,
    backPanelThicknessInches: isWest ? backPanelThicknessInches : null,
    backPanelFrontDatumInches: isWest ? backPanelFrontDatumInches : null,
    backPanelBackDatumInches: isWest ? backPanelBackDatumInches : null,
    backPanelMaterialName: isWest ? backPanelMaterial.name : null,
    backPanelTextureAsset,
    backPanelPhysicalSampleInches: isWest ? [...backPanelPhysicalSampleInches] : null,
    brassBackIncluded: isWest,
    brassBackContinuousSinglePanel: isWest,
    brassBackSeamCount: isWest ? 0 : null,
    brassBackWidthInches: isWest ? bayWidthInches : null,
    brassBackBottomInches: isWest ? backPanelBottomInches : null,
    brassBackTopInches: isWest ? backPanelTopInches : null,
    brassBackHeightInches: isWest ? backPanelHeightInches : null,
    brassBackThicknessInches: isWest ? backPanelThicknessInches : null,
    brassBackFrontDatumInches: isWest ? backPanelFrontDatumInches : null,
    brassBackBackDatumInches: isWest ? backPanelBackDatumInches : null,
    brassBackMaterialName: isWest ? backPanelMaterial.name : null,
    brassBackMatchesFireplace: isWest,
    brassBackTextureAsset: isWest ? backPanelTextureAsset : null,
    brassBackPhysicalSampleInches: isWest ? [...backPanelPhysicalSampleInches] : null,
    woodBackIncluded: false,
    woodBackContinuousSinglePanel: false,
    woodBackSeamCount: null,
    woodBackWidthInches: null,
    woodBackBottomInches: null,
    woodBackTopInches: null,
    woodBackHeightInches: null,
    woodBackThicknessInches: null,
    woodBackFrontDatumInches: null,
    woodBackBackDatumInches: null,
    woodBackMaterialName: null,
    woodBackUsesExactSelectedWalnut: false,
    woodBackUsesDedicatedBurlVeneer: false,
    woodBackTextureAsset: null,
    burlBackIncluded: false,
    burlBackContinuousSinglePanel: false,
    burlBackNonRepeating: false,
    burlBackColorBlend: null,
    burlBackAverageSrgb: null,
    burlBackDisplayColorMultiplier: null,
    burlBackDisplayTargetAverageSrgb: null,
    legacyCrownIncluded: false,
    legacyReturnsIncluded: false,
    legacyCenterDividerIncluded: false,
    shelfBoardCount: shelfCentersInches.length,
    shelfPlankCount: shelfCentersInches.length,
    openShelfRows: shelfCentersInches.length + 1,
    displayTierCount: shelfCentersInches.length + 1,
    shelfCentersInches: [...shelfCentersInches],
    shelfWidthsInches: [...shelfWidthsInches],
    shelfOffsetsInches: [...shelfOffsetsInches],
    shelfThicknessInches,
    shelfDepthInches,
    shelfBackInches,
    shelfFrontInches: shelfBackInches + shelfDepthInches,
    shelfFasciaHeightInches,
    shelfFrontInsetInches,
    shelfSideInsetInches,
    shelfBackInsetInches,
    shelfClearGapInches,
    shelfPitchInches,
    shelfMaterialName: isWest ? mat.builtInHorizontal.name : mat.eastBurlShelf.name,
    shelvesUseSelectedLightWalnut: isWest,
    shelvesUseBurlVeneer: !isWest,
    burlShelfCount: isWest ? 0 : shelfCount,
    burlColumnSegmentCount: isWest ? 0 : alternatingColumnSegments.length,
    columnsUseBurlVeneer: !isWest,
    columnMaterialName: isWest ? mat.builtIn.name : mat.eastBurlShelf.name,
    baseUsesBurlVeneer: !isWest,
    lowerCabinetUsesBurlVeneer: !isWest,
    burlBaseMeshCount: isWest ? 0 : burlBaseMeshCount,
    burlLowerCabinetMeshCount: isWest ? 0 : burlBaseMeshCount,
    burlTotalMeshCount: isWest ? 0 : burlTotalMeshCount,
    baseVerticalMaterialName: baseVerticalMaterial.name,
    baseHorizontalMaterialName: baseHorizontalMaterial.name,
    basePlinthUsesSelectedLightWalnut: isWest,
    baseDoorsUseSelectedLightWalnut: isWest,
    baseDrawersUseSelectedLightWalnut: isWest,
    burlShelfTextureAsset: isWest ? null : EAST_BURL_SHELF_ALBEDO_ASSET,
    burlShelfPhysicalSampleInches: isWest ? null : [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES],
    burlShelfColorBlend: isWest ? null : "50% warm reference burl and 50% existing cool grey-brown walnut",
    shelfProfile: "thin upper lip with a dramatic inward diagonal underside on all four edges",
    shelfAllFourEdgesChamfered: true,
    shelfFullTopFootprintTouchesBoundaries: true,
    shelfTouchesWestWall: isWest,
    shelfTouchesEastWall: !isWest,
    shelfTouchesFireplaceBrassBoundary: true,
    dSectionFinCount: 0,
    halfRoundColumnCount: alternatingColumnSegments.length,
    hollowHalfCylinderCount: alternatingColumnSegments.length,
    columnStationCount: columnCentersInches.length,
    continuousHalfCylinderCount: 0,
    alternatingHalfCylinderSegmentCount: alternatingColumnSegments.length,
    alternatingSegmentedColumns: true,
    mirroredAlternationAcrossFireplace: true,
    alternatingSegmentSidesByTier: alternatingColumnSegments.map(({ side: segmentSide }) => segmentSide),
    alternatingColumnSegments: alternatingColumnSegments.map((segment) => ({ ...segment })),
    alternatingSegmentTopProfile: "piecewise rear three-inch rise fitted to each shelf's chamfered underside",
    alternatingSegmentTopRearRiseInches: shelfChamferDropInches,
    alternatingSegmentTopRearRunInches: shelfBackInsetInches,
    alternatingSegmentTopRimIncluded: false,
    alternatingSegmentVerticalUvOriginInches: columnBottomInches,
    topTierSegmentCount: 0,
    topTierEmptyOfColumnSegments: true,
    topOpenTierBottomInches,
    topOpenTierTopInches: ceilingBackInches,
    singleCenteredColumn: false,
    pairedColumns: false,
    pairedColumnStations: true,
    columnOpenSideFacesRoom: true,
    columnEqualTopHeights: false,
    alternatingSegmentsEqualHeights: true,
    columnCentersInches: [...columnCentersInches],
    columnCenterOffsetInches: twoColumnCenterOffsetInches,
    equalFlatRegionWidthInches: twoColumnFlatRegionWidthInches,
    flatRegionWidthsInches,
    stationGridFlatRegionWidthsInches: [...flatRegionWidthsInches],
    equalStationGridFlatRegions: true,
    equalLeftCenterRightFlatRegions: false,
    equalLeftRightFlatRegions: false,
    singleOccupiedTierWideClearRegionInches,
    clearRunsByTierInches: alternatingColumnSegments.map(({ stationIndex, tier }) => ({
      tier,
      left: stationIndex === 0
        ? twoColumnFlatRegionWidthInches
        : singleOccupiedTierWideClearRegionInches,
      right: stationIndex === 0
        ? singleOccupiedTierWideClearRegionInches
        : twoColumnFlatRegionWidthInches,
    })),
    columnTopsInches: [...columnTopsInches],
    columnTopBackInches: null,
    columnTopFrontInches: null,
    columnTopFollowsCeiling: false,
    columnTopSlopeRisePerRun: 0,
    columnBottomInches,
    columnDiameterInches,
    columnRadiusInches,
    columnWallThicknessInches,
    columnClearOpeningWidthInches: columnDiameterInches - 2 * columnWallThicknessInches,
    columnBackInches,
    columnProjectionInches,
    columnFrontInches: columnBackInches + columnProjectionInches,
    columnFlatDiameterFaceAgainstPlaster: false,
    columnConvexFaceTowardRoom: false,
    columnConcaveInteriorTowardRoom: true,
    columnSolidFillIncluded: false,
    columnLongSlabBodyIncluded: false,
    columnSweptNoseIncluded: false,
    columnTopCap: "rimless piecewise-profiled cuts fitted to shelf undersides",
    columnBottomCapIncluded: false,
    columnBottomCapOmittedToAvoidCounterTopCoplanarity: false,
    columnSegmentBottomCapsOmittedAtCounterAndShelfSupports: true,
    columnArcSegments: 96,
    columnUsesExactSelectedWalnutMaterial: isWest,
    baseDoorCount: 2,
    baseDrawerCount: 4,
    baseFrontRevealInches: 0.125,
    baseFrontTopInches: faceTopInches,
    baseOuterDoorWidthInches: doorWidthInches,
    baseCenteredDrawerWidthInches: drawerWidthInches,
    baseFrontGeometry: "flat flush slabs with continuous physical shadow gaps",
    plinthHeightInches: 3,
    plinthFrontSetbackInches: 2.75,
    plinthReturnedWood: true,
    plinthEndsClosed: true,
    counterVisibleThicknessInches: counterHeightInches,
    counterCustomChamferedSlab: true,
    counterCrispTopPlane: true,
    counterVerticalFasciaHeightInches: shelfFasciaHeightInches,
    counterFrontChamferInsetInches: shelfFrontInsetInches,
    counterBackChamferInsetInches: shelfBackInsetInches,
    counterEndChamferInsetInches: shelfSideInsetInches,
    counterAllFourEdgesChamfered: true,
    counterBottomFootprintInches: [
      bayWidthInches - shelfSideInsetInches * 2,
      counterDepthInches - shelfFrontInsetInches - shelfBackInsetInches,
    ],
    counterTopRearTightToWall: true,
    counterUndersideRearInsetInches: shelfBackInsetInches,
    counterMappedFaceGroups: ["top", "four perimeter fascias", "four underside chamfers", "underside"],
    counterMaterialName: baseHorizontalMaterial.name,
    counterSingleSelectedWalnutMaterial: isWest,
    counterUsesBurlVeneer: !isWest,
    counterRoundedBoxIncluded: false,
    counterSupportRailIncluded: false,
    counterRevealBackingIncluded: false,
    counterUndersideMaskIncluded: false,
    upperFrontShadowBandIncluded: false,
    counterPrimaryShadowSource: "four physical inward underside chamfers",
    hardwareLegibilityIncreasePercent: 25,
    westHardwareLegibilityIncreasePercent: isWest ? 25 : null,
    eastHardwareLegibilityIncreasePercent: isWest ? null : 25,
    counterOuterDatumsPreserved: true,
  };

  {
  const backPanel = box(
    group,
    `${side} full-bay patinated-brass shelf back`,
    [
      bayWidthInches * inch,
      backPanelHeightInches * inch,
      backPanelThicknessInches * inch,
    ],
    [
      0,
      (backPanelBottomInches + backPanelTopInches) * inch / 2,
      (backPanelFrontDatumInches - backPanelThicknessInches / 2) * inch,
    ],
    backPanelMaterial,
    { castShadow: false },
  );
  const backPanelPosition = backPanel.geometry.getAttribute("position");
  const backPanelNormal = backPanel.geometry.getAttribute("normal");
  const backPanelUv = backPanel.geometry.getAttribute("uv");
  const backSampleWidth = backPanelPhysicalSampleInches[0] * inch;
  const backSampleHeight = backPanelPhysicalSampleInches[1] * inch;
  for (let vertex = 0; vertex < backPanelPosition.count; vertex += 1) {
    const localX = backPanelPosition.getX(vertex);
    const localY = backPanelPosition.getY(vertex);
    const localZ = backPanelPosition.getZ(vertex);
    const normalX = Math.abs(backPanelNormal.getX(vertex));
    const normalY = Math.abs(backPanelNormal.getY(vertex));
    if (normalX > 0.5) {
      backPanelUv.setXY(
        vertex,
        (localZ + backPanelThicknessInches * inch / 2) / backSampleWidth,
        (localY + backPanelHeightInches * inch / 2) / backSampleHeight,
      );
    } else if (normalY > 0.5) {
      backPanelUv.setXY(
        vertex,
        (localX + bayWidthInches * inch / 2) / backSampleWidth,
        (localZ + backPanelThicknessInches * inch / 2) / backSampleHeight,
      );
    } else {
      backPanelUv.setXY(
        vertex,
        (localX + bayWidthInches * inch / 2) / backSampleWidth,
        (localY + backPanelHeightInches * inch / 2) / backSampleHeight,
      );
    }
  }
  backPanelUv.needsUpdate = true;
  backPanel.userData = {
    continuousFullBayBacking: true,
    solidBrassSheet: true,
    singleWoodPanel: false,
    seamCount: 0,
    widthInches: bayWidthInches,
    bottomInches: backPanelBottomInches,
    topInches: backPanelTopInches,
    heightInches: backPanelHeightInches,
    thicknessInches: backPanelThicknessInches,
    frontDatumInches: backPanelFrontDatumInches,
    backDatumInches: backPanelBackDatumInches,
    behindShelvesAndColumns: true,
    materialSharedWithFireplace: true,
    exactSelectedWoodMaterial: false,
    dedicatedBurlVeneer: false,
    nonRepeatingFullPanelUv: false,
    materialName: backPanelMaterial.name,
    textureAsset: backPanelTextureAsset,
    physicalTextureSampleInches: [...backPanelPhysicalSampleInches],
    physicalScaleUvs: true,
  };
  backPanel.visible = false;
  tagBookcaseFinishMesh(backPanel, "backing");
  }

  const plinthHeightInches = 3;
  const plinthSetbackInches = 2.75;
  const plinthWidthInches = cabinetWidthInches - 3;
  const plinthFrontInches = cabinetDepthInches - plinthSetbackInches;
  const plinthBoardThicknessInches = 0.75;
  const plinthFront = box(
    group,
    `${side} recessed plinth`,
    [plinthWidthInches * inch, plinthHeightInches * inch, plinthBoardThicknessInches * inch],
    [0, plinthHeightInches * inch / 2, (plinthFrontInches - plinthBoardThicknessInches / 2) * inch],
    baseHorizontalMaterial,
  );
  Object.assign(plinthFront.userData, {
    frontSetbackInches: plinthSetbackInches,
    frontDatumInches: plinthFrontInches,
    returnedWoodAssembly: true,
    closedEnds: true,
    burlVeneer: !isWest,
    materialName: baseHorizontalMaterial.name,
  });
  registerBookcaseBoxUvVariants(plinthFront);
  tagBookcaseFinishMesh(plinthFront, "cabinet-horizontal");
  [-1, 1].forEach((direction, index) => {
    const plinthReturn = box(
      group,
      `${side} recessed plinth ${index === 0 ? "left" : "right"} return`,
      [plinthBoardThicknessInches * inch, plinthHeightInches * inch, (plinthFrontInches - plinthBoardThicknessInches) * inch],
      [
        direction * (plinthWidthInches / 2 - plinthBoardThicknessInches / 2) * inch,
        plinthHeightInches * inch / 2,
        (plinthFrontInches - plinthBoardThicknessInches) * inch / 2,
      ],
      baseVerticalMaterial,
    );
    plinthReturn.userData = {
      returnedEnd: true,
      side: index === 0 ? "left" : "right",
      frontSetbackInches: plinthSetbackInches,
      burlVeneer: !isWest,
      materialName: baseVerticalMaterial.name,
    };
    registerBookcaseBoxUvVariants(plinthReturn);
    tagBookcaseFinishMesh(plinthReturn, "cabinet-vertical");
  });

  const cabinetCarcass = box(
    group,
    `${side} reference-style base cabinet carcass`,
    [cabinetWidthInches * inch, (carcassTopInches - carcassBottomInches) * inch, cabinetDepthInches * inch],
    [0, (carcassTopInches + carcassBottomInches) * inch / 2, cabinetDepthInches * inch / 2],
    baseVerticalMaterial,
  );
  cabinetCarcass.userData.footprintInches = [cabinetWidthInches, cabinetDepthInches];
  cabinetCarcass.userData.burlVeneer = !isWest;
  cabinetCarcass.userData.materialName = baseVerticalMaterial.name;
  registerBookcaseBoxUvVariants(cabinetCarcass);
  tagBookcaseFinishMesh(cabinetCarcass, "cabinet-vertical");

  const counterGeometry = fourSidedChamferedSlabGeometry({
    width: bayWidthInches * inch,
    depth: counterDepthInches * inch,
    height: counterHeightInches * inch,
    fasciaHeight: counterFasciaHeightInches * inch,
    inset: counterChamferInsetInches * inch,
    back: 0,
  });
  counterGeometry.name = `${side} projecting counter ledge four-edge chamfered geometry`;
  const counter = new THREE.Mesh(counterGeometry, baseHorizontalMaterial);
  counter.name = `${side} projecting counter ledge`;
  counter.position.set(0, counterUndersideInches * inch, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  group.add(counter);
  counter.userData.outerDatumsInches = {
    width: bayWidthInches,
    depth: counterDepthInches,
    top: counterTopInches,
  };
  counter.userData.customChamfer = {
    fasciaHeightInches: counterFasciaHeightInches,
    frontInsetInches: counterChamferInsetInches,
    backInsetInches: counterChamferInsetInches,
    leftInsetInches: counterChamferInsetInches,
    rightInsetInches: counterChamferInsetInches,
    allFourEdgesChamfered: true,
    bottomFrontDatumInches: counterDepthInches - counterChamferInsetInches,
    bottomBackDatumInches: counterChamferInsetInches,
    topRearDatumInches: 0,
  };
  counter.userData.burlVeneer = !isWest;
  counter.userData.materialName = baseHorizontalMaterial.name;
  counter.userData.textureAsset = isWest ? KITCHEN_GREY_WALNUT_ASSET : EAST_BURL_SHELF_ALBEDO_ASSET;
  counter.userData.physicalTextureSampleInches = isWest
    ? null
    : [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES];
  counter.userData.physicallyScaledUvs = true;
  preserveSharedBookcaseUvVariants(counter);
  tagBookcaseFinishMesh(counter, "cabinet-horizontal");

  const faceHeightInches = faceTopInches - faceBottomInches;
  const faceThicknessInches = 0.75;
  const faceCenterZ = (cabinetDepthInches + faceThicknessInches / 2) * inch;
  const faceFront = (cabinetDepthInches + faceThicknessInches) * inch;
  const doorCenterY = (faceBottomInches + faceTopInches) * inch / 2;
  const doorCentersInches = [
    -cabinetWidthInches / 2 + faceOuterMarginInches + doorWidthInches / 2,
    cabinetWidthInches / 2 - faceOuterMarginInches - doorWidthInches / 2,
  ];
  doorCentersInches.forEach((doorCenterInches, index) => {
    const door = box(
      group,
      `${side} outer slab door ${index + 1}`,
      [doorWidthInches * inch, faceHeightInches * inch, faceThicknessInches * inch],
      [doorCenterInches * inch, doorCenterY, faceCenterZ],
      baseVerticalMaterial,
    );
    door.userData.frontDatumInches = cabinetDepthInches + faceThicknessInches;
    door.userData.faceRevealInches = faceRevealInches;
    door.userData.burlVeneer = !isWest;
    door.userData.materialName = baseVerticalMaterial.name;
    registerBookcaseBoxUvVariants(door);
    tagBookcaseFinishMesh(door, "cabinet-vertical");
    const pullXInches = index === 0
      ? doorCenterInches + doorWidthInches / 2 - 0.9
      : doorCenterInches - doorWidthInches / 2 + 0.9;
    addReferenceBookcasePull(group, mat, {
      name: `${side} outer slab door ${index + 1} pull`,
      x: pullXInches * inch,
      y: doorCenterY,
      front: faceFront,
      orientation: "vertical",
    });
  });

  const drawerHeightInches = (faceHeightInches - faceRevealInches * 3) / 4;
  const drawerCentersInches = Array.from({ length: 4 }, (_, index) => (
    faceBottomInches
    + index * (drawerHeightInches + faceRevealInches)
    + drawerHeightInches / 2
  ));
  const drawerPullHeightsInches = drawerCentersInches.map((center) => (
    center + drawerHeightInches / 2 - 0.65
  ));
  Object.assign(group.userData, {
    baseFaceBottomInches: faceBottomInches,
    baseFrontHeightInches: faceHeightInches,
    baseFrontTopInches: faceTopInches,
    baseFaceThicknessInches: faceThicknessInches,
    baseFaceFrontDatumInches: cabinetDepthInches + faceThicknessInches,
    baseDoorCentersInches: [...doorCentersInches],
    baseDoorCenterHeightInches: doorCenterY / inch,
    baseDrawerFaceHeightInches: drawerHeightInches,
    baseDrawerCentersInches: [...drawerCentersInches],
    baseDrawerPullHeightsInches: [...drawerPullHeightsInches],
  });
  for (let index = 0; index < 4; index += 1) {
    const drawerCenterYInches = drawerCentersInches[index];
    const drawerBottomInches = drawerCenterYInches - drawerHeightInches / 2;
    const drawer = box(
      group,
      `${side} centered drawer ${index + 1}`,
      [drawerWidthInches * inch, drawerHeightInches * inch, faceThicknessInches * inch],
      [0, drawerCenterYInches * inch, faceCenterZ],
      baseHorizontalMaterial,
    );
    drawer.userData.frontDatumInches = cabinetDepthInches + faceThicknessInches;
    drawer.userData.faceRevealInches = faceRevealInches;
    drawer.userData.burlVeneer = !isWest;
    drawer.userData.materialName = baseHorizontalMaterial.name;
    registerBookcaseBoxUvVariants(drawer);
    tagBookcaseFinishMesh(drawer, "cabinet-horizontal");
    addReferenceBookcasePull(group, mat, {
      name: `${side} centered drawer ${index + 1} pull`,
      x: 0,
      y: drawerPullHeightsInches[index] * inch,
      front: faceFront,
      orientation: "horizontal",
    });
  }

  shelfCentersInches.forEach((shelfCenterInches, index) => {
    const geometry = beveledDisplayShelfGeometry({
      width: shelfWidthsInches[index] * inch,
      thickness: shelfThicknessInches * inch,
      depth: shelfDepthInches * inch,
      back: shelfBackInches * inch,
      fasciaHeight: shelfFasciaHeightInches * inch,
      frontInset: shelfFrontInsetInches * inch,
    });
    geometry.translate(0, -shelfThicknessInches * inch / 2, 0);
    geometry.name = `${side} full-bay beveled shelf ${index + 1} geometry`;
    const shelfMaterial = mat.bookcaseBurl;
    const shelf = new THREE.Mesh(geometry, shelfMaterial);
    shelf.name = `${side} full-bay beveled shelf ${index + 1}`;
    shelf.position.set(
      shelfOffsetsInches[index] * inch,
      shelfCenterInches * inch,
      0,
    );
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);
    Object.assign(shelf.userData, {
      plankIndex: index + 1,
      centerHeightInches: shelfCenterInches,
      widthInches: shelfWidthsInches[index],
      horizontalOffsetInches: shelfOffsetsInches[index],
      thicknessInches: shelfThicknessInches,
      depthInches: shelfDepthInches,
      backDatumInches: shelfBackInches,
      frontDatumInches: shelfBackInches + shelfDepthInches,
      grainDirection: "figured burl",
      materialName: shelfMaterial.name,
      selectedLightWalnut: false,
      burlVeneer: true,
      burlTextureAsset: EAST_BURL_SHELF_ALBEDO_ASSET,
      burlPhysicalSampleInches: [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES],
      burlColorBlend: "50% warm reference burl and 50% existing cool grey-brown walnut",
      faceAwareMappedUv: true,
      shelf: true,
      fasciaHeightInches: shelfFasciaHeightInches,
      frontInsetInches: shelfFrontInsetInches,
      backInsetInches: shelfBackInsetInches,
      leftInsetInches: shelfSideInsetInches,
      rightInsetInches: shelfSideInsetInches,
      diagonalUnderside: true,
      allFourEdgesChamfered: true,
      fullTopFootprint: true,
      touchesWestWall: isWest,
      touchesEastWall: !isWest,
      touchesFireplaceBrassBoundary: true,
    });
    tagBookcaseFinishMesh(shelf, "shelf");
  });

  const addHalfCylinder = ({
    name,
    columnCenterInches,
    bottomInches,
    topAtBackInches,
    topAtFrontInches: explicitTopAtFrontInches,
    topSlope,
    topProfile,
    includeTopRim = true,
    verticalUvOriginInches = bottomInches,
    continuous,
    tier = null,
    stationSide = null,
  }) => {
    const topAtFrontInches = explicitTopAtFrontInches
      ?? (topAtBackInches + columnProjectionInches * topSlope);
    const geometry = hollowHalfCylinderGeometry({
      bottom: bottomInches * inch,
      topAtBack: topAtBackInches * inch,
      topSlope,
      topProfile,
      includeTopRim,
      verticalUvOrigin: verticalUvOriginInches * inch,
      back: columnBackInches * inch,
      radius: columnRadiusInches * inch,
      wallThickness: columnWallThicknessInches * inch,
      arcSegments: 96,
    });
    geometry.name = `${name} geometry`;
    const columnMaterial = mat.bookcaseBurl;
    const column = new THREE.Mesh(geometry, columnMaterial);
    column.name = name;
    column.position.x = columnCenterInches * inch;
    column.castShadow = true;
    column.receiveShadow = true;
    column.userData = {
      section: "hollow semicircular shell",
      hollowHalfCylinder: true,
      openingFacesRoom: true,
      concaveInterior: true,
      wallThicknessInches: columnWallThicknessInches,
      clearOpeningWidthInches: columnDiameterInches - 2 * columnWallThicknessInches,
      continuous,
      segmented: !continuous,
      tier,
      stationSide,
      alternatesByTier: !continuous,
      centerXInches: columnCenterInches,
      diameterInches: columnDiameterInches,
      radiusInches: columnRadiusInches,
      projectionInches: columnProjectionInches,
      bottomInches,
      topInches: topAtFrontInches,
      heightInches: topAtBackInches - bottomInches,
      topBackInches: topAtBackInches,
      topFrontInches: topAtFrontInches,
      topFollowsCeiling: continuous,
      topFollowsShelfUnderside: Boolean(topProfile),
      topSlopeRisePerRun: topSlope,
      topRimIncluded: includeTopRim,
      verticalUvOriginInches,
      backDatumInches: columnBackInches,
      frontDatumInches: columnBackInches + columnProjectionInches,
      filledDiameterFace: false,
      longSlabBody: false,
      sweptBackNose: false,
      cap: continuous
        ? "open semicircular rim cut to the ceiling plane"
        : "rimless profiled cut fitted to the four-edge-chamfered shelf underside",
      bottomCapIncluded: false,
      bottomCapOmittedAtCounterOrShelf: true,
      verticalGrain: false,
      figuredBurlGrain: true,
      exactSelectedWoodMaterial: false,
      burlVeneer: true,
      burlTextureAsset: EAST_BURL_SHELF_ALBEDO_ASSET,
      burlPhysicalSampleInches: [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES],
      burlColorBlend: "50% warm reference burl and 50% existing cool grey-brown walnut",
      materialName: columnMaterial.name,
      arcSegments: 96,
    };
    tagBookcaseFinishMesh(column, "column");
    group.add(column);
    return column;
  };

  alternatingColumnSegments.forEach((segment) => {
    const topProfile = (localZ) => {
      const distanceFromBackInches = (localZ - columnBackInches * inch) / inch;
      const rearChamferRiseInches = shelfChamferDropInches * Math.max(
        0,
        1 - distanceFromBackInches / shelfBackInsetInches,
      );
      return (segment.topLowInches + rearChamferRiseInches) * inch;
    };
    addHalfCylinder({
      name: `${side} ${segment.side} open concave half-cylinder segment tier ${segment.tier}`,
      columnCenterInches: segment.centerXInches,
      bottomInches: segment.bottomInches,
      topAtBackInches: segment.topRearInches,
      topAtFrontInches: segment.topLowInches,
      topSlope: 0,
      topProfile,
      includeTopRim: false,
      verticalUvOriginInches: columnBottomInches,
      continuous: false,
      tier: segment.tier,
      stationSide: segment.side,
    });
  });

  return group;
}

function bookcase(parent, mat, x, side) {
  return referenceBookcase(parent, mat, x, side);
}
function bookcaseFinishForRole(option, role) {
  if (role === "shelf") return option.shelves;
  if (role === "column") return option.columns;
  if (role === "cabinet-horizontal" || role === "cabinet-vertical") return option.cabinet;
  return null;
}

function applyBookcaseUvVariant(mesh, finish) {
  const variants = BOOKCASE_UV_VARIANTS.get(mesh) ?? mesh.bookcaseUvVariants;
  if (!variants) return;
  const variantName = finish === "grey-wood" ? "greyWood" : "burl";
  const nextUv = variants[variantName];
  const activeUv = mesh.geometry.getAttribute("uv");
  if (!nextUv || !activeUv || activeUv.count !== nextUv.count) return;
  activeUv.copy(nextUv);
  activeUv.needsUpdate = true;
  mesh.userData.bookcaseUvVariant = finish === "grey-wood" ? "grey-wood" : "burl";
}

function bookcaseFinishTextureAsset(finish) {
  if (finish === "burl") return EAST_BURL_SHELF_ALBEDO_ASSET;
  if (finish === "grey-wood") return KITCHEN_GREY_WALNUT_ASSET;
  if (finish === "brass") return FIREPLACE_BRASS_PATINA_ALBEDO_ASSET;
  return null;
}

function updateBookcaseMeshFinishMetadata(mesh, finish, optionId) {
  const isBurl = finish === "burl";
  const isGreyWood = finish === "grey-wood";
  const isBrass = finish === "brass";
  const isHorizontal = mesh.userData.bookcaseFinishRole === "shelf"
    || mesh.userData.bookcaseFinishRole === "cabinet-horizontal";
  Object.assign(mesh.userData, {
    activeBookcaseFinish: finish,
    activeBookcaseFinishOption: optionId,
    materialName: mesh.material.name,
    textureAsset: bookcaseFinishTextureAsset(finish),
    selectedLightWalnut: isGreyWood,
    exactSelectedWoodMaterial: isGreyWood,
    burlVeneer: isBurl,
    patinatedBrass: isBrass,
    grainDirection: isBurl
      ? "figured burl"
      : (isGreyWood ? (isHorizontal ? "horizontal walnut" : "vertical walnut") : "patinated metal"),
    verticalGrain: isGreyWood && !isHorizontal,
    figuredBurlGrain: isBurl,
    burlTextureAsset: isBurl ? EAST_BURL_SHELF_ALBEDO_ASSET : null,
    burlPhysicalSampleInches: isBurl ? [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES] : null,
    burlColorBlend: isBurl ? "50% warm reference burl and 50% existing cool grey-brown walnut" : null,
    physicalTextureSampleInches: isBurl
      ? [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES]
      : (isBrass ? [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES] : null),
  });
}

export function setLivingRoomBookcaseFinish(room, optionId) {
  if (!room?.root || !room?.materials) {
    throw new TypeError("A built living-room model is required to set the bookcase finish.");
  }
  const option = BOOKCASE_FINISH_OPTION_BY_ID.get(optionId);
  if (!option) {
    throw new RangeError("Unknown living-room bookcase finish option: " + optionId);
  }
  const groups = [
    room.bookcases?.west ?? room.fireplace?.getObjectByName("West built-in bookcase"),
    room.bookcases?.east ?? room.fireplace?.getObjectByName("East built-in bookcase"),
  ];
  if (groups.some((group) => !group?.isGroup)) {
    throw new Error("Both living-room bookcase groups must exist before applying a finish option.");
  }

  const backingVisible = option.backing === "brass";
  groups.forEach((group) => {
    const side = group.userData.side;
    let backing = null;
    const roleCounts = {
      shelf: 0,
      column: 0,
      "cabinet-horizontal": 0,
      "cabinet-vertical": 0,
      backing: 0,
    };
    group.traverse((object) => {
      if (!object.isMesh || !object.userData.bookcaseFinishManaged) return;
      const role = object.userData.bookcaseFinishRole;
      roleCounts[role] += 1;
      if (role === "backing") {
        backing = object;
        object.material = room.materials.fireplacePatinatedBrass;
        object.visible = backingVisible;
        Object.assign(object.userData, {
          activeBookcaseFinish: backingVisible ? "brass" : "none",
          activeBookcaseFinishOption: option.id,
          backingVisible,
          materialName: object.material.name,
        });
        return;
      }

      const finish = bookcaseFinishForRole(option, role);
      if (finish === "burl") {
        object.material = room.materials.bookcaseBurl;
      } else if (finish === "grey-wood") {
        object.material = role === "shelf" || role === "cabinet-horizontal"
          ? room.materials.builtInHorizontal
          : room.materials.builtIn;
      } else if (finish === "brass" && role === "shelf") {
        object.material = room.materials.bookcaseShelfBrass;
      } else {
        throw new Error("Unsupported " + finish + " finish for bookcase role " + role + ".");
      }
      applyBookcaseUvVariant(object, finish);
      updateBookcaseMeshFinishMetadata(object, finish, option.id);
    });

    if (!backing || Object.values(roleCounts).some((count) => count === 0)) {
      throw new Error(side + " bookcase is missing one or more finish-managed mesh roles.");
    }

    const burlShelfCount = option.shelves === "burl" ? roleCounts.shelf : 0;
    const burlColumnSegmentCount = option.columns === "burl" ? roleCounts.column : 0;
    const burlBaseMeshCount = option.cabinet === "burl"
      ? roleCounts["cabinet-horizontal"] + roleCounts["cabinet-vertical"]
      : 0;
    const shelfMaterial = option.shelves === "brass"
      ? room.materials.bookcaseShelfBrass
      : (option.shelves === "grey-wood" ? room.materials.builtInHorizontal : room.materials.bookcaseBurl);
    const columnMaterial = option.columns === "grey-wood"
      ? room.materials.builtIn
      : room.materials.bookcaseBurl;
    const baseVerticalMaterial = option.cabinet === "grey-wood"
      ? room.materials.builtIn
      : room.materials.bookcaseBurl;
    const baseHorizontalMaterial = option.cabinet === "grey-wood"
      ? room.materials.builtInHorizontal
      : room.materials.bookcaseBurl;
    Object.assign(group.userData, {
      activeBookcaseFinishOption: option.id,
      finishOptionId: option.id,
      finishOptionLabel: option.label,
      finish: option.description,
      selectableFinishOptionCount: LIVING_ROOM_BOOKCASE_FINISH_OPTIONS.length,
      shelfFinish: option.shelves,
      columnFinish: option.columns,
      cabinetFinish: option.cabinet,
      backingFinish: option.backing,
      backingRemoved: !backingVisible,
      plasterBackExposed: !backingVisible,
      paintedWallBackExposed: !backingVisible,
      limewashWallBackExposed: !backingVisible,
      rightBackingRemoved: side === "East" && !backingVisible,
      upperBackIncluded: backingVisible,
      backPanelIncluded: backingVisible,
      backPanelMeshAvailable: true,

      backPanelContinuousSinglePanel: backingVisible,
      backPanelSeamCount: backingVisible ? 0 : null,
      backPanelWidthInches: backingVisible ? backing.userData.widthInches : null,
      backPanelBottomInches: backingVisible ? backing.userData.bottomInches : null,
      backPanelTopInches: backingVisible ? backing.userData.topInches : null,
      backPanelHeightInches: backingVisible ? backing.userData.heightInches : null,
      backPanelThicknessInches: backingVisible ? backing.userData.thicknessInches : null,
      backPanelFrontDatumInches: backingVisible ? backing.userData.frontDatumInches : null,
      backPanelBackDatumInches: backingVisible ? backing.userData.backDatumInches : null,
      backPanelPhysicalSampleInches: backingVisible
        ? [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES]
        : null,
      backPanelMaterialName: backingVisible ? backing.material.name : null,
      backPanelTextureAsset: backingVisible ? FIREPLACE_BRASS_PATINA_ALBEDO_ASSET : null,
      brassBackIncluded: backingVisible,
      brassBackContinuousSinglePanel: backingVisible,

      brassBackSeamCount: backingVisible ? 0 : null,
      brassBackWidthInches: backingVisible ? backing.userData.widthInches : null,
      brassBackBottomInches: backingVisible ? backing.userData.bottomInches : null,
      brassBackTopInches: backingVisible ? backing.userData.topInches : null,
      brassBackHeightInches: backingVisible ? backing.userData.heightInches : null,
      brassBackThicknessInches: backingVisible ? backing.userData.thicknessInches : null,
      brassBackFrontDatumInches: backingVisible ? backing.userData.frontDatumInches : null,
      brassBackBackDatumInches: backingVisible ? backing.userData.backDatumInches : null,
      brassBackPhysicalSampleInches: backingVisible
        ? [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES]
        : null,
      brassBackMaterialName: backingVisible ? backing.material.name : null,
      brassBackMatchesFireplace: backingVisible,
      brassBackTextureAsset: backingVisible ? FIREPLACE_BRASS_PATINA_ALBEDO_ASSET : null,
      shelfMaterialName: shelfMaterial.name,
      columnMaterialName: columnMaterial.name,
      baseVerticalMaterialName: baseVerticalMaterial.name,
      baseHorizontalMaterialName: baseHorizontalMaterial.name,
      counterMaterialName: baseHorizontalMaterial.name,
      shelvesUseSelectedLightWalnut: option.shelves === "grey-wood",
      shelvesUseBurlVeneer: option.shelves === "burl",
      shelvesUsePatinatedBrass: option.shelves === "brass",

      burlShelfTextureAsset: option.shelves === "burl" ? EAST_BURL_SHELF_ALBEDO_ASSET : null,
      burlShelfPhysicalSampleInches: option.shelves === "burl"
        ? [...EAST_BURL_SHELF_PHYSICAL_SAMPLE_INCHES]
        : null,
      burlShelfColorBlend: option.shelves === "burl"
        ? "50% warm reference burl and 50% existing cool grey-brown walnut"
        : null,
      columnsUseBurlVeneer: option.columns === "burl",
      columnUsesExactSelectedWalnutMaterial: option.columns === "grey-wood",
      baseUsesBurlVeneer: option.cabinet === "burl",
      lowerCabinetUsesBurlVeneer: option.cabinet === "burl",
      basePlinthUsesSelectedLightWalnut: option.cabinet === "grey-wood",
      baseDoorsUseSelectedLightWalnut: option.cabinet === "grey-wood",
      baseDrawersUseSelectedLightWalnut: option.cabinet === "grey-wood",
      counterSingleSelectedWalnutMaterial: option.cabinet === "grey-wood",
      counterUsesBurlVeneer: option.cabinet === "burl",
      burlShelfCount,
      burlColumnSegmentCount,
      burlBaseMeshCount,
      burlLowerCabinetMeshCount: burlBaseMeshCount,
      burlTotalMeshCount: burlShelfCount + burlColumnSegmentCount + burlBaseMeshCount,
      activeFinishRoleCounts: { ...roleCounts },
      textureAsset: option.shelves === option.columns && option.columns === option.cabinet
        ? bookcaseFinishTextureAsset(option.shelves)
        : null,
      textureAssets: [...new Set([
        bookcaseFinishTextureAsset(option.shelves),
        bookcaseFinishTextureAsset(option.columns),
        bookcaseFinishTextureAsset(option.cabinet),
        backingVisible ? FIREPLACE_BRASS_PATINA_ALBEDO_ASSET : null,
      ].filter(Boolean))],
      overallMaxTopInches: backingVisible
        ? group.userData.architecturalTopDatumInches
        : group.userData.topOpenTierBottomInches,
      topHeightFeet: (backingVisible
        ? group.userData.architecturalTopDatumInches
        : group.userData.topOpenTierBottomInches) / 12,
    });
  });

  room.bookcaseFinishOptions = LIVING_ROOM_BOOKCASE_FINISH_OPTIONS;
  room.bookcaseFinishOption = option.id;
  if (room.bookcases) room.bookcases.currentOption = option.id;
  room.bookcaseFinishState = {
    id: option.id,
    option,
    backingVisible,
    groupCount: groups.length,
  };
  Object.assign(room.root.userData, {
    bookcaseFinishOption: option.id,
    bookcaseFinishOptionLabel: option.label,
    bookcaseFinishOptionIds: LIVING_ROOM_BOOKCASE_FINISH_OPTIONS.map(({ id }) => id),
    bookcaseFinishRuntimeSwitching: true,
  });
  return option.id;
}

function buildFireplace(root, mat) {
  const d = LIVING_ROOM_DIMENSIONS;
  const f = d.fireplaceWall;
  const measuredDepthInches = f.columnDepth * 12;
  const measuredTopFallInches = (f.columnTopFront - f.columnTopBack) * 12;
  const measuredSlopeRisePerRun = measuredTopFallInches / measuredDepthInches;
  const lowerWrapAreaSquareInches = f.columnWidth * 12 * f.lowerBrassWrap.height * 12
    - f.linearFirebox.width * 12 * f.linearFirebox.height * 12
    - f.lowerBrassWrap.hearthNotchWidth * 12 * f.lowerBrassWrap.hearthNotchHeight * 12;
  const group = new THREE.Group();
  group.name = "Fireplace and chimney breast — north wall";
  group.position.set(0, 0, -d.northSouth / 2 + 0.02);
  group.userData = {
    wall: "north",
    faces: "south",
    opposite: "frenchDoors",
    centeredOnWall: true,
    photoDerived: true,
    planCutaway: true,
    measuredWidthInches: f.columnWidth * 12,
    measuredFrontHeightInches: f.columnTopFront * 12,
    measuredBackHeightInches: f.columnTopBack * 12,
    measuredDepthInches,
    measuredTopFallInches,
    measuredSlopeRisePerRun,
    measuredSlopeAngleDegrees: THREE.MathUtils.radToDeg(Math.atan(measuredSlopeRisePerRun)),
    linearFireboxWidthInches: f.linearFirebox.width * 12,
    linearFireboxHeightInches: f.linearFirebox.height * 12,
    linearFireboxBottomInches: f.linearFirebox.bottom * 12,
    linearFireboxTopInches: (f.linearFirebox.bottom + f.linearFirebox.height) * 12,
    linearFireboxAspectRatio: f.linearFirebox.width / f.linearFirebox.height,
    televisionIncluded: false,
    decorativeMantelIncluded: false,
    legacyAppliedSurroundIncluded: false,
    hearthIncluded: true,
    fireboxUserDirected: true,
    patagoniaSlabIncluded: true,
    patagoniaSlabDimensionsInches: {
      width: f.patagoniaSlab.width * 12,
      height: f.patagoniaSlab.height * 12,
      thickness: f.patagoniaSlab.thickness * 12,
    },
    patagoniaSlabTopInches: f.patagoniaSlab.top * 12,
    patagoniaSlabBottomInches: (f.patagoniaSlab.top - f.patagoniaSlab.height) * 12,
    patagoniaSlabAsset: PATAGONIA_LOUVRE_ASSET,
    patagoniaSlabTransmission: mat.patagoniaLouvre.transmission,
    brassSidePanelsIncluded: true,
    brassSidePanelCount: 2,
    brassSidePanelThicknessInches: f.patagoniaSlab.brassSidePanelThickness * 12,
    brassCladdingHeightProfileInches: { back: f.columnTopBack * 12, front: f.columnTopFront * 12 },
    brassStoneReturnDepthInches: f.patagoniaSlab.thickness * 12,
    brassStoneReturnRevealInches: f.patagoniaSlab.brassStoneReturnReveal * 12,
    lowerMatchedBrassWrapIncluded: true,
    lowerPatinatedBrassWrapIncluded: true,
    lowerMatchedBrassWrapDimensionsInches: { width: 77, height: 39, thickness: 0.25 },
    lowerPatinatedBrassWrapDimensionsInches: { width: 77, height: 39, thickness: 0.25 },
    lowerMatchedBrassWrapAreaSquareInches: lowerWrapAreaSquareInches,
    lowerPatinatedBrassWrapAreaSquareInches: lowerWrapAreaSquareInches,
    brassFinishSharedAcrossColumn: true,
    brassFinishMatchedAcrossColumn: true,
    brassReferenceDrivenPatina: true,
    brassPatinaAlbedoAsset: FIREPLACE_BRASS_PATINA_ALBEDO_ASSET,
    brassPatinaRoughnessAsset: FIREPLACE_BRASS_PATINA_ROUGHNESS_ASSET,
    brassPatinaMetalnessAsset: FIREPLACE_BRASS_PATINA_METALNESS_ASSET,
    brassPatinaTexturePixels: [...FIREPLACE_BRASS_PATINA_ALBEDO_PIXELS],
    brassPatinaAuxiliaryTexturePixels: [...FIREPLACE_BRASS_PATINA_AUXILIARY_PIXELS],
    brassPatinaPhysicalSampleInches: [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES],
    lowerBrassLowContrastPatina: true,
    sharedBrassMaterialName: mat.columnBrassPatina.name,
    activeFireIncluded: true,
    activeFlameTongueCount: 11,
    activeFlameCoreCount: 5,
    activeFlameCardCount: 23,
    activeRearFlameWispCount: 7,
    activeFlameDepthLayersInches: [23.05, 23.18, 23.42],
    activeEmberChipCount: 46,
    activeRoundedLogCount: 6,
    fireboxRecessDepthInches: 2.25,
  };
  root.add(group);
  const chaseDepth = f.columnDepth;
  const linear = f.linearFirebox;
  const chimney = slopedChase(group, "Measured 77-inch centered fireplace chimney breast", f.columnWidth, chaseDepth, f.columnTopBack, f.columnTopFront, mat.plaster, { openFront: true });
  chimney.userData.frontOpeningInches = { left: -30, right: 30, bottom: 12, top: 30 };
  const chaseFrontShape = new THREE.Shape();
  chaseFrontShape.moveTo(-f.columnWidth / 2, 0);
  chaseFrontShape.lineTo(f.columnWidth / 2, 0);
  chaseFrontShape.lineTo(f.columnWidth / 2, f.columnTopFront);
  chaseFrontShape.lineTo(-f.columnWidth / 2, f.columnTopFront);
  chaseFrontShape.closePath();
  const chaseFireboxHole = new THREE.Path();
  chaseFireboxHole.moveTo(-linear.width / 2, linear.bottom);
  chaseFireboxHole.lineTo(-linear.width / 2, linear.bottom + linear.height);
  chaseFireboxHole.lineTo(linear.width / 2, linear.bottom + linear.height);
  chaseFireboxHole.lineTo(linear.width / 2, linear.bottom);
  chaseFireboxHole.closePath();
  chaseFrontShape.holes.push(chaseFireboxHole);
  const perforatedFront = shapeMesh(group, "Chimney plaster front with true linear-firebox opening", chaseFrontShape, mat.plaster, chaseDepth);
  perforatedFront.castShadow = true;
  perforatedFront.userData = {
    trueOpening: true,
    openingInches: { left: -30, right: 30, bottom: 12, top: 30 },
    preservesUpperStoneBacker: true,
  };
  const slabSchedule = f.patagoniaSlab;
  [-1, 1].forEach((direction) => {
    const side = direction < 0 ? "West" : "East";
    const panel = slopedChase(
      group,
      `${side} continuous full-height brass fireplace-column side panel`,
      slabSchedule.brassSidePanelThickness,
      chaseDepth,
      f.columnTopBack,
      f.columnTopFront,
      mat.columnBrass,
    );
    panel.position.x = direction * (f.columnWidth / 2 - slabSchedule.brassSidePanelThickness / 2);
    panel.userData = {
      side: side.toLowerCase(),
      solidPanel: true,
      continuous: true,
      seamless: true,
      seamCount: 0,
      nestedInsideMeasuredColumnEnvelope: true,
      thicknessInches: slabSchedule.brassSidePanelThickness * 12,
      depthInches: chaseDepth * 12,
      heightProfileInches: { back: f.columnTopBack * 12, front: f.columnTopFront * 12 },
      continuesAcrossStoneReturn: true,
    };
    const patinaFace = slopedPatinaFace(
      group,
      `${side} full-height reference-patina brass fireplace-column face`,
      direction * f.columnWidth / 2,
      direction,
      chaseDepth,
      f.columnTopBack,
      f.columnTopFront,
      mat.columnBrassPatina,
      direction < 0
        ? { uOffset: 0.08, vOffset: 0.17 }
        : { uOffset: 0.56, vOffset: 0.61 },
    );
    patinaFace.userData.side = side.toLowerCase();
    patinaFace.userData.heightProfileInches = { back: f.columnTopBack * 12, front: f.columnTopFront * 12 };
    patinaFace.userData.depthInches = chaseDepth * 12;
    patinaFace.userData.sourceTextureAsset = FIREPLACE_BRASS_PATINA_ALBEDO_ASSET;
  });
  const slabGeometry = new THREE.BoxGeometry(slabSchedule.width, slabSchedule.height, slabSchedule.thickness);
  slabGeometry.name = "Ceiling-down Patagonia Louvre marble slab geometry";
  const slabEdge = mat.patagoniaLouvreEdge;
  const slab = new THREE.Mesh(
    slabGeometry,
    [mat.columnBrass, mat.columnBrass, slabEdge, slabEdge, mat.patagoniaLouvre, slabEdge],
  );
  slab.name = "Ceiling-down 77-by-128-by-2-inch Patagonia Louvre marble slab";
  slab.position.set(
    0,
    slabSchedule.top - slabSchedule.height / 2,
    chaseDepth + slabSchedule.thickness / 2,
  );
  slab.castShadow = true;
  slab.receiveShadow = true;
  slab.userData = {
    stone: "Patagonia Louvre marble",
    dimensionsInches: { width: 77, height: 128, thickness: 2 },
    boundsInches: {
      left: -38.5,
      right: 38.5,
      bottom: 39,
      top: 167,
      back: 24,
      front: 26,
    },
    ceilingDatum: "167-inch measured front top",
    singleSlab: true,
    seamCount: 0,
    nonTileable: true,
    textureAsset: PATAGONIA_LOUVRE_ASSET,
    texturePixels: [...PATAGONIA_LOUVRE_PIXELS],
    frontMaterialIndex: 4,
    brassSideMaterialIndices: [0, 1],
    brassSidePanelThicknessInches: slabSchedule.brassSidePanelThickness * 12,
    marbleTransmission: mat.patagoniaLouvre.transmission,
    uvOrientation: "left-to-right / floor-to-ceiling",
  };
  group.add(slab);
  [-1, 1].forEach((direction) => {
    const side = direction < 0 ? "West" : "East";
    const returnReveal = box(
      group,
      `${side} thin brass reveal beside Patagonia stone`,
      [slabSchedule.brassStoneReturnReveal, slabSchedule.height, slabSchedule.thickness],
      [
        direction * (slabSchedule.width / 2 + slabSchedule.brassStoneReturnReveal / 2),
        slabSchedule.top - slabSchedule.height / 2,
        chaseDepth + slabSchedule.thickness / 2,
      ],
      mat.columnBrass,
    );
    returnReveal.userData = {
      side: side.toLowerCase(),
      solidBrass: true,
      visibleFrontReveal: true,
      widthInches: slabSchedule.brassStoneReturnReveal * 12,
      heightInches: slabSchedule.height * 12,
      depthInches: slabSchedule.thickness * 12,
      clearsBookcaseCounters: true,
    };
  });
  const lowerWrap = f.lowerBrassWrap;
  const wrapHalfWidth = f.columnWidth / 2;
  const hearthNotchHalf = lowerWrap.hearthNotchWidth / 2;
  const lowerWrapShape = new THREE.Shape();
  lowerWrapShape.moveTo(-wrapHalfWidth, 0);
  lowerWrapShape.lineTo(-hearthNotchHalf, 0);
  lowerWrapShape.lineTo(-hearthNotchHalf, lowerWrap.hearthNotchHeight);
  lowerWrapShape.lineTo(hearthNotchHalf, lowerWrap.hearthNotchHeight);
  lowerWrapShape.lineTo(hearthNotchHalf, 0);
  lowerWrapShape.lineTo(wrapHalfWidth, 0);
  lowerWrapShape.lineTo(wrapHalfWidth, lowerWrap.height);
  lowerWrapShape.lineTo(-wrapHalfWidth, lowerWrap.height);
  lowerWrapShape.closePath();
  const fireboxHole = new THREE.Path();
  fireboxHole.moveTo(-linear.width / 2, linear.bottom);
  fireboxHole.lineTo(-linear.width / 2, linear.bottom + linear.height);
  fireboxHole.lineTo(linear.width / 2, linear.bottom + linear.height);
  fireboxHole.lineTo(linear.width / 2, linear.bottom);
  fireboxHole.closePath();
  lowerWrapShape.holes.push(fireboxHole);
  const lowerWrapUvGenerator = {
    generateTopUV: (geometry, vertices, indexA, indexB, indexC) => [indexA, indexB, indexC].map((index) => new THREE.Vector2(
      (vertices[index * 3] + wrapHalfWidth) / (FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES[0] / 12),
      vertices[index * 3 + 1] / (FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES[1] / 12),
    )),
    generateSideWallUV: (geometry, vertices, indexA, indexB, indexC, indexD) => [indexA, indexB, indexC, indexD].map((index) => new THREE.Vector2(
      (vertices[index * 3] + wrapHalfWidth) / f.columnWidth,
      vertices[index * 3 + 2] / lowerWrap.thickness,
    )),
  };
  const lowerWrapGeometry = new THREE.ExtrudeGeometry(lowerWrapShape, {
    depth: lowerWrap.thickness,
    steps: 1,
    curveSegments: 1,
    bevelEnabled: false,
    UVGenerator: lowerWrapUvGenerator,
  });
  lowerWrapGeometry.name = "Single-piece lower patinated-brass fireplace wrap geometry";
  const lowerWrapMesh = new THREE.Mesh(lowerWrapGeometry, [mat.lowerPatinatedBrass, mat.columnBrass]);
  lowerWrapMesh.name = "Single-piece lower patinated-brass fireplace wrap";
  lowerWrapMesh.position.z = chaseDepth;
  lowerWrapMesh.castShadow = true;
  lowerWrapMesh.receiveShadow = true;
  lowerWrapMesh.userData = {
    singleSheet: true,
    seamCount: 0,
    normalizedSingleSampleUv: false,
    physicalScaleUvs: true,
    frontUvRange: { u: [0, 0.5], v: [0, 0.5] },
    boundsInches: { left: -38.5, right: 38.5, bottom: 0, top: 39, back: 24, front: 24.25 },
    fireboxCutoutInches: { left: -30, right: 30, bottom: 12, top: 30 },
    hearthNotchInches: { left: -34, right: 34, bottom: 0, top: 1.5 },
    netFaceAreaSquareInches: lowerWrapAreaSquareInches,
    meetsPatagoniaAtInches: 39,
    finish: "broad softly clouded low-contrast brass patina",
    matchesColumnSideCladding: true,
    referenceDrivenDarkPatina: false,
    largerFainterPatinaFields: true,
    faceMaterialName: mat.lowerPatinatedBrass.name,
    sharedMaterialName: mat.columnBrassPatina.name,
    textureAsset: FIREPLACE_BRASS_PATINA_ALBEDO_ASSET,
    texturePixels: [...FIREPLACE_BRASS_PATINA_ALBEDO_PIXELS],
    auxiliaryTexturePixels: [...FIREPLACE_BRASS_PATINA_AUXILIARY_PIXELS],
    physicalTextureSampleInches: [...FIREPLACE_BRASS_PATINA_PHYSICAL_SAMPLE_INCHES],
  };
  group.add(lowerWrapMesh);

  const fireboxCenter = linear.bottom + linear.height / 2;
  const fireGroup = new THREE.Group();
  fireGroup.name = "Active linear fireplace fire";
  fireGroup.userData = {
    active: true,
    flameTongueCount: 11,
    flameCoreCount: 5,
    flameCardCount: 23,
    rearFlameWispCount: 7,
    flameDepthLayersInches: [23.05, 23.18, 23.42],
    emberChipCount: 46,
    roundedLogCount: 6,
    trueRecessDepthInches: 2.25,
    deterministicFlameAtlas: true,
    animatedFlicker: true,
    apertureBoundsInches: { left: -30, right: 30, bottom: 12, top: 30, back: 22, front: 24.25 },
  };
  group.add(fireGroup);
  const fireboxBackZ = 22 / 12;
  const fireboxLinerFrontZ = 24.2 / 12;
  box(fireGroup, "Wide linear firebox opening", [linear.width, linear.height, 0.02 / 12], [0, fireboxCenter, fireboxBackZ], mat.firebox, { castShadow: false });
  const linerDepth = fireboxLinerFrontZ - fireboxBackZ;
  [-1, 1].forEach((direction) => box(
    fireGroup,
    `${direction < 0 ? "West" : "East"} recessed firebox side liner`,
    [0.14 / 12, linear.height, linerDepth],
    [direction * (linear.width / 2 - 0.07 / 12), fireboxCenter, fireboxBackZ + linerDepth / 2],
    mat.firebox,
    { castShadow: false },
  ));
  [linear.bottom + 0.07 / 12, linear.bottom + linear.height - 0.07 / 12].forEach((y, index) => box(
    fireGroup,
    `${index === 0 ? "Bottom" : "Top"} recessed firebox liner`,
    [linear.width, 0.14 / 12, linerDepth],
    [0, y, fireboxBackZ + linerDepth / 2],
    mat.firebox,
    { castShadow: false },
  ));
  box(
    fireGroup,
    "Linear fireplace granular charcoal ember bed",
    [52 / 12, 0.68 / 12, 0.44 / 12],
    [0, 12.55 / 12, 22.7 / 12],
    mat.fireBed,
    { castShadow: false },
  );
  const logSchedule = [
    [-21.8, 8.8, 0.62, 13.35, 22.82, -0.28, 0.1],
    [-15.2, 7.6, 0.68, 13.92, 23.08, 0.21, -0.09],
    [-4.4, 9.2, 0.66, 13.42, 22.68, -0.19, 0.08],
    [3.8, 8.1, 0.72, 14.05, 23.12, 0.3, -0.1],
    [15.4, 9.4, 0.7, 13.46, 22.75, -0.24, 0.09],
    [22.1, 7.4, 0.6, 13.98, 23.14, 0.22, -0.08],
  ];
  logSchedule.forEach(([x, length, radius, y, z, angle, depthTilt], index) => cylinder(
    fireGroup,
    `Linear fireplace charred log ${index + 1}`,
    radius / 12,
    length / 12,
    [x / 12, y / 12, z / 12],
    mat.fireLog,
    [depthTilt, 0, Math.PI / 2 + angle],
  ));
  const emberRandom = seededRandom(8113);
  const hotEmberSchedule = [
    [-21.2, 14.05, 23.18],
    [-16.4, 14.52, 23.2],
    [-5.8, 14.12, 23.1],
    [-2.1, 13.98, 23.24],
    [3.2, 14.64, 23.26],
    [7.1, 14.05, 23.16],
    [14.1, 14.18, 23.12],
    [18.4, 13.98, 23.2],
    [21.4, 14.5, 23.28],
    [24.3, 14.12, 23.18],
  ];
  for (let index = 0; index < 46; index += 1) {
    const hotSpot = hotEmberSchedule[index];
    const chip = box(
      fireGroup,
      `Linear fireplace ember chip ${index + 1}`,
      [(0.28 + emberRandom() * 0.78) / 12, (0.14 + emberRandom() * 0.32) / 12, (0.08 + emberRandom() * 0.14) / 12],
      hotSpot
        ? [hotSpot[0] / 12, hotSpot[1] / 12, hotSpot[2] / 12]
        : [(-25.4 + emberRandom() * 50.8) / 12, (12.92 + emberRandom() * 0.9) / 12, (22.72 + emberRandom() * 0.5) / 12],
      hotSpot || index % 5 === 0 ? mat.fire : mat.fireEmberWarm,
      { rotation: [(emberRandom() - 0.5) * 0.3, (emberRandom() - 0.5) * 0.28, (emberRandom() - 0.5) * 0.7], castShadow: false },
    );
    chip.renderOrder = 2;
  }
  [
    [-16.5, 19, 7.4, 17.2, 22.42, -0.035],
    [0, 22, 8.4, 17.7, 22.5, 0.018],
    [16.5, 19, 7.2, 17.1, 22.46, 0.04],
  ].forEach(([x, width, height, y, z, rotation], index) => {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(width / 12, height / 12), mat.fireGlow);
    glow.name = `Linear fireplace localized glow ${index + 1}`;
    glow.position.set(x / 12, y / 12, z / 12);
    glow.rotation.z = rotation;
    glow.castShadow = false;
    glow.receiveShadow = false;
    glow.renderOrder = 2;
    glow.userData.planHidden = true;
    fireGroup.add(glow);
  });
  const rearWispSchedule = [
    [-18.9, 2.4, 3.2, 13.1, 7, -13, -8],
    [-14.1, 1.8, 2.4, 13.55, 3, 11, 7],
    [-5.1, 2.8, 3.8, 12.9, 5, -15, -9],
    [5.4, 2.1, 2.7, 13.62, 1, 12, 8],
    [11.2, 2.9, 4.1, 12.85, 6, -14, -7],
    [16.1, 1.7, 2.5, 13.48, 0, 10, 6],
    [22.3, 2.5, 3.5, 13.05, 4, -12, -8],
  ];
  rearWispSchedule.forEach(([xInches, widthInches, heightInches, baseInches, atlasCell, yawDegrees, tiltDegrees], index) => {
    const rear = new THREE.Mesh(
      flameCardGeometry(widthInches / 12, heightInches / 12, atlasCell, index % 2 === 0),
      mat.fireFlameRear,
    );
    rear.name = `Linear fireplace rear flame wisp ${index + 1}`;
    rear.position.set(xInches / 12, (baseInches + heightInches / 2) / 12, (22.46 + index % 2 * 0.16) / 12);
    rear.rotation.y = THREE.MathUtils.degToRad(yawDegrees);
    rear.rotation.z = THREE.MathUtils.degToRad(tiltDegrees);
    rear.castShadow = false;
    rear.receiveShadow = false;
    rear.renderOrder = 3;
    rear.userData = {
      flameCard: true,
      rearWisp: true,
      layer: 0,
      atlasCell,
      baseY: rear.position.y,
      baseRotationZ: rear.rotation.z,
      cardHeight: heightInches / 12,
      flickerPhase: 4.3 + index * 0.83,
      flickerAmplitude: 0.045 + index % 3 * 0.012,
    };
    fireGroup.add(rear);
  });
  const flameSchedule = [
    [-24.8, 3.8, 4.4, 13.1, 0, 0, -14, -7],
    [-21.7, 5.6, 8.8, 12.75, 1, 1, 12, 8],
    [-16, 3.2, 5.3, 13.65, 2, 2, -9, -10],
    [-11.4, 6.4, 9.5, 12.9, 3, 0, 16, 6],
    [-8, 3.6, 4.8, 13.85, 4, 2, -12, -7],
    [-1.9, 6.8, 10.3, 12.75, 5, 1, 8, 5],
    [1.4, 2.8, 4.2, 13.9, 6, 2, -18, -9],
    [8.4, 5.8, 8.7, 12.95, 7, 0, 14, 7],
    [13.4, 3.4, 5, 13.75, 2, 2, -10, -6],
    [19, 6, 9.2, 12.8, 4, 1, 16, 8],
    [24.1, 3.6, 5.8, 13.4, 6, 0, -14, -8],
  ];
  const flameLayerDepths = [23.05, 23.18, 23.42];
  flameSchedule.forEach(([xInches, widthInches, heightInches, baseInches, atlasCell, layer, yawDegrees, tiltDegrees], index) => {
    const outer = new THREE.Mesh(
      flameCardGeometry(widthInches / 12, heightInches / 12, atlasCell, index % 2 === 1),
      mat.fireFlameOuter,
    );
    outer.name = `Linear fireplace outer flame tongue ${index + 1}`;
    outer.position.set(xInches / 12, (baseInches + heightInches / 2) / 12, flameLayerDepths[layer] / 12);
    outer.rotation.y = THREE.MathUtils.degToRad(yawDegrees);
    outer.rotation.z = THREE.MathUtils.degToRad(tiltDegrees);
    outer.castShadow = false;
    outer.receiveShadow = false;
    outer.renderOrder = 3 + layer;
    outer.userData = {
      flameCard: true,
      layer,
      atlasCell,
      baseY: outer.position.y,
      baseRotationZ: outer.rotation.z,
      cardHeight: heightInches / 12,
      flickerPhase: index * 0.77,
      flickerAmplitude: 0.035 + index % 4 * 0.012,
    };
    fireGroup.add(outer);
    if (index % 2 === 0) return;
    const coreHeight = heightInches * (0.5 + index % 3 * 0.045);
    const inner = new THREE.Mesh(
      flameCardGeometry(widthInches * 0.48 / 12, coreHeight / 12, (atlasCell + 2) % FIRE_FLAME_ATLAS_CELLS, index % 4 === 1),
      mat.fireFlameInner,
    );
    inner.name = `Linear fireplace golden flame core ${index + 1}`;
    inner.position.set(xInches / 12, (baseInches + 0.18 + coreHeight / 2) / 12, (flameLayerDepths[layer] + 0.12) / 12);
    inner.rotation.y = THREE.MathUtils.degToRad(-yawDegrees * 0.65);
    inner.rotation.z = THREE.MathUtils.degToRad(tiltDegrees * 0.55);
    inner.castShadow = false;
    inner.receiveShadow = false;
    inner.renderOrder = 6 + layer;
    inner.userData = {
      flameCard: true,
      goldenCore: true,
      layer,
      atlasCell: (atlasCell + 2) % FIRE_FLAME_ATLAS_CELLS,
      baseY: inner.position.y,
      baseRotationZ: inner.rotation.z,
      cardHeight: coreHeight / 12,
      flickerPhase: index * 0.91 + 0.5,
      flickerAmplitude: 0.025 + index % 3 * 0.01,
    };
    fireGroup.add(inner);
  });
  const firelight = new THREE.RectAreaLight(0xff9850, 1.35, 44 / 12, 6 / 12);
  firelight.name = "Linear fireplace warm firelight";
  firelight.position.set(0, 18.3 / 12, 23.45 / 12);
  firelight.rotation.y = Math.PI;
  firelight.castShadow = false;
  firelight.userData.daylightIntensity = 1.35;
  firelight.userData.eveningIntensity = 4.2;
  firelight.userData.planHidden = true;
  fireGroup.add(firelight);
  const hearthHeight = 1.5 / 12;
  box(group, "Fireplace thin raised hearth", [linear.hearthWidth, hearthHeight, linear.hearthDepth], [0, hearthHeight / 2, chaseDepth + linear.hearthDepth / 2], mat.stone);
  bookcase(group, mat, -f.bookcaseCenter, "West");
  bookcase(group, mat, f.bookcaseCenter, "East");
  return group;
}

function buildFrenchDoors(root, mat) {
  const d = LIVING_ROOM_DIMENSIONS;
  const width = d.frenchDoors.width;
  const height = d.frenchDoors.height;
  const lower = d.frenchDoors.leafHeight;
  const transom = d.frenchDoors.transomHeight;
  const casingWidth = 0.42;
  const headHeight = casingWidth;
  const transomRailHeight = 0.32;
  const leafCount = 4;
  const slatCount = 34;
  const group = new THREE.Group();
  group.name = "French door assembly — south wall";
  group.position.set(0, 0, d.northSouth / 2 - 0.025);
  group.rotation.y = Math.PI;
  group.userData = {
    wall: "south",
    faces: "north",
    opposite: "fireplace",
    lowerLights: leafCount,
    leafCount,
    louverCount: leafCount * slatCount,
    leafHeightInches: lower * 12,
    transomHeightInches: transom * 12,
    openingWidthInches: width * 12,
    openingHeightInches: height * 12,
    finishedCasingWidthInches: (width + casingWidth) * 12,
    finishedCasingHeightInches: (height + headHeight) * 12,
    hasContinuousTransom: true,
    photoDerived: true,
    planCutaway: true,
  };
  root.add(group);
  box(group, "French door exterior light field", [width - 0.14, height - 0.14, 0.04], [0, height / 2, -0.12], mat.outside, { castShadow: false });
  const thresholdHeight = 1 / 12;
  const finishedHeight = height + headHeight;
  box(group, "French door threshold", [width + casingWidth, thresholdHeight, 0.38], [0, thresholdHeight / 2, 0.1], mat.trim);
  box(group, "French door west jamb", [casingWidth, finishedHeight, 0.32], [-width / 2, finishedHeight / 2, 0.1], mat.trim);
  box(group, "French door east jamb", [casingWidth, finishedHeight, 0.32], [width / 2, finishedHeight / 2, 0.1], mat.trim);
  box(group, "French door head casing", [width + casingWidth, headHeight, 0.32], [0, height + headHeight / 2, 0.1], mat.trim);
  box(group, "French door transom rail", [width, transomRailHeight, 0.32], [0, lower, 0.1], mat.trim);
  const panel = width / leafCount;
  const slatGeometry = new THREE.BoxGeometry(panel - 0.4, 0.125, 0.13);
  slatGeometry.name = "French door angled shutter slat geometry";
  const louvers = new THREE.InstancedMesh(slatGeometry, mat.trim, slatCount * 4);
  louvers.name = "Four French door shutter panels with 136 angled louvers";
  louvers.castShadow = false;
  louvers.receiveShadow = false;
  const slatQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0, 0));
  const slatMatrix = new THREE.Matrix4();
  const slatScale = new THREE.Vector3(1, 1, 1);
  for (let index = 0; index < leafCount; index += 1) {
    const x = -width / 2 + panel * (index + 0.5);
    box(group, `French door lower glazed light ${index + 1}`, [panel - 0.2, lower - 0.34, 0.06], [x, lower / 2, -0.01], mat.glass, { castShadow: false });
    if (index) box(group, `French door vertical mullion ${index}`, [0.22, lower, 0.3], [-width / 2 + panel * index, lower / 2, 0.1], mat.trim);
    box(group, `French door panel ${index + 1} bottom rail`, [panel - 0.22, 0.28, 0.28], [x, 0.26, 0.12], mat.trim);
    box(group, `French door panel ${index + 1} top rail`, [panel - 0.22, 0.28, 0.28], [x, lower - 0.14, 0.12], mat.trim);
    for (const edge of [-1, 1]) box(group, `French door panel ${index + 1} ${edge < 0 ? "left" : "right"} shutter stile`, [0.18, lower - 0.56, 0.28], [x + edge * (panel / 2 - 0.16), lower / 2, 0.13], mat.trim);
    for (let slat = 0; slat < slatCount; slat += 1) {
      const y = 0.62 + slat / (slatCount - 1) * (lower - 1.24);
      slatMatrix.compose(new THREE.Vector3(x, y, 0.15), slatQuaternion, slatScale);
      louvers.setMatrixAt(index * slatCount + slat, slatMatrix);
    }
  }
  louvers.instanceMatrix.needsUpdate = true;
  group.add(louvers);
  box(group, "French door continuous transom glass", [width - 0.18, transom - 0.18, 0.06], [0, lower + transom / 2, -0.01], mat.glass, { castShadow: false });
  box(group, "French door left handle", [0.08, 0.62, 0.08], [-0.22, 3.42, 0.27], mat.dark, { castShadow: false });
  box(group, "French door right handle", [0.08, 0.62, 0.08], [0.22, 3.42, 0.27], mat.dark, { castShadow: false });
  const light = new THREE.RectAreaLight(0xe3e1da, 0.95, width, lower);
  light.name = "French door daylight wash";
  light.position.set(0, 4.5, 0.45);
  light.lookAt(0, 4.2, 8);
  light.userData.daylightIntensity = 0.95;
  light.userData.eveningIntensity = 0.06;
  light.userData.planHidden = true;
  group.add(light);
  return group;
}

function buildOpenPassage(root, mat) {
  const d = LIVING_ROOM_DIMENSIONS;
  const p = d.openPassage;
  const group = new THREE.Group();
  group.name = "Open passage — east wall";
  group.position.set(d.eastWest / 2 - 0.018, 0, 0);
  group.rotation.y = -Math.PI / 2;
  group.userData = { wall: "east", faces: "west", opposite: "archedWindow", openingOnly: true, modeledBeyondOpening: false, photoDerived: true, openingCenter: p.center, planCutaway: true };
  root.add(group);
  box(group, "Shadow field beyond open east passage", [p.width + 0.34, p.height + 0.26, 0.05], [p.center, p.height / 2, -2.05], mat.void, { castShadow: false, receiveShadow: false });
  box(group, "North drywall reveal inside east passage", [0.28, p.height, 1.3], [p.center - p.width / 2, p.height / 2, -0.54], mat.plaster);
  box(group, "South drywall reveal inside east passage", [0.28, p.height, 1.3], [p.center + p.width / 2, p.height / 2, -0.54], mat.plaster);
  box(group, "Drywall soffit reveal inside east passage", [p.width + 0.25, 0.28, 1.3], [p.center, p.height, -0.54], mat.plaster);

  const loft = new THREE.Group();
  loft.name = "Upper loft rail above east passage";
  loft.userData.planCutaway = true;
  group.add(loft);
  const width = 6.4;
  const center = -2;
  const bottom = d.loftRail.bottom;
  const top = d.loftRail.top;
  const left = center - width / 2;
  const right = center + width / 2;
  const loftVoid = new THREE.Shape();
  loftVoid.moveTo(left, bottom - 0.08);
  loftVoid.lineTo(right, bottom - 0.08);
  ceilingProfileBetween(left, right, d, 0.2).reverse().forEach(([offset, height]) => {
    loftVoid.lineTo(offset, height);
  });
  loftVoid.closePath();
  shapeMesh(loft, "Truncated-vault dark loft void above east passage", loftVoid, mat.void, -0.28).castShadow = false;
  box(loft, "Upper loft floor edge", [width + 0.15, 0.24, 0.62], [center, bottom, 0.08], mat.trim);
  box(loft, "Upper loft handrail", [width + 0.12, 0.16, 0.28], [center, top, 0.12], mat.trim);
  box(loft, "Upper loft bottom rail", [width + 0.12, 0.14, 0.26], [center, bottom + 0.22, 0.12], mat.trim);
  for (let index = 0; index <= 14; index += 1) {
    box(loft, `Upper loft baluster ${index + 1}`, [0.095, top - bottom - 0.12, 0.095], [center - width / 2 + index / 14 * width, (bottom + top) / 2 + 0.04, 0.14], mat.trim, { castShadow: false });
  }
  const portalWash = new THREE.RectAreaLight(0xffd5a8, 0.82, p.width - 0.8, p.height - 0.6);
  portalWash.name = "Soft bounced light from unbuilt space";
  portalWash.position.set(p.center, p.height / 2, -1.72);
  portalWash.lookAt(p.center, p.height / 2, 2);
  portalWash.userData.daylightIntensity = 1.15;
  portalWash.userData.eveningIntensity = 0.82;
  portalWash.userData.planHidden = true;
  group.add(portalWash);
  return group;
}

function planProof(root, mat) {
  const d = LIVING_ROOM_DIMENSIONS;
  const hx = d.eastWest / 2;
  const hz = d.northSouth / 2;
  const cutHeight = 0.075;
  const group = new THREE.Group();
  group.name = "Plan-only opposing-wall relationship proof";
  group.userData.planOnly = true;
  group.visible = false;
  root.add(group);
  box(group, "Plan cutaway floor field", [d.eastWest, 0.05, d.northSouth], [0, 0.03, 0], mat.planFloor, { castShadow: false, receiveShadow: false });
  box(group, "Plan north wall poche", [d.eastWest, cutHeight, 0.24], [0, 0.085, -hz], mat.planWall, { castShadow: false, receiveShadow: false });
  const southReturn = (d.eastWest - d.frenchDoors.width) / 2;
  for (const side of [-1, 1]) box(group, `${side < 0 ? "West" : "East"} plan south-wall return`, [southReturn, cutHeight, 0.24], [side * (d.frenchDoors.width / 2 + southReturn / 2), 0.085, hz], mat.planWall, { castShadow: false, receiveShadow: false });
  const windowReturn = (d.northSouth - d.archedWindow.width) / 2;
  for (const side of [-1, 1]) box(group, `${side < 0 ? "North" : "South"} plan west-wall return`, [0.24, cutHeight, windowReturn], [-hx, 0.085, side * (d.archedWindow.width / 2 + windowReturn / 2)], mat.planWall, { castShadow: false, receiveShadow: false });
  const openNorth = d.openPassage.center - d.openPassage.width / 2;
  const openSouth = d.openPassage.center + d.openPassage.width / 2;
  box(group, "Plan north east-wall return", [0.24, cutHeight, openNorth + hz], [hx, 0.085, (-hz + openNorth) / 2], mat.planWall, { castShadow: false, receiveShadow: false });
  box(group, "Plan south east-wall return", [0.24, cutHeight, hz - openSouth], [hx, 0.085, (openSouth + hz) / 2], mat.planWall, { castShadow: false, receiveShadow: false });
  box(group, "Plan arched-window marker", [0.17, 0.09, d.archedWindow.width], [-hx, 0.14, 0], mat.planGlass, { castShadow: false, receiveShadow: false });
  box(group, "Plan French-door marker", [d.frenchDoors.width, 0.09, 0.17], [0, 0.14, hz], mat.planGlass, { castShadow: false, receiveShadow: false });
  box(group, "Plan open-passage marker", [0.17, 0.09, d.openPassage.width], [hx, 0.14, d.openPassage.center], mat.planFeature, { castShadow: false, receiveShadow: false });
  const fireplaceWall = d.fireplaceWall;
  box(group, "Plan 77-inch fireplace-column footprint", [fireplaceWall.columnWidth, 0.09, fireplaceWall.columnDepth], [0, 0.14, -hz + fireplaceWall.columnDepth / 2], mat.planFeature, { castShadow: false, receiveShadow: false });
  for (const side of [-1, 1]) {
    box(group, `${side < 0 ? "West" : "East"} plan projecting base-cabinet footprint`, [fireplaceWall.bookcaseBayWidth, 0.09, fireplaceWall.counterDepth], [side * fireplaceWall.bookcaseCenter, 0.14, -hz + fireplaceWall.counterDepth / 2], mat.planFeature, { castShadow: false, receiveShadow: false });
  }
  box(group, "Plan axis from arched window to open passage", [d.eastWest - 3, 0.04, 0.075], [0, 0.19, d.openPassage.center / 2], mat.accent, { castShadow: false, receiveShadow: false });
  box(group, "Plan axis from fireplace to French doors", [0.075, 0.04, d.northSouth - 3], [0, 0.2, 0], mat.accent, { castShadow: false, receiveShadow: false });
  group.traverse((object) => { if (object.isMesh) object.renderOrder = 20; });
  return group;
}

function lighting(root) {
  const group = new THREE.Group();
  group.name = "Living room architectural lighting";
  root.add(group);
  const hemi = new THREE.HemisphereLight(0xe2d7c7, 0x62513f, 0.68);
  hemi.name = "Living room warm ambient light";
  hemi.userData.daylightIntensity = 0.68;
  hemi.userData.eveningIntensity = 0.38;
  group.add(hemi);
  const sun = new THREE.DirectionalLight(0xffead0, 0.72);
  sun.name = "Soft daylight through west window";
  sun.position.set(-8.5, 18.5, 1.6);
  sun.target.position.set(2.8, 2.8, -0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -4;
  sun.shadow.camera.far = 34;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.userData.daylightIntensity = 0.72;
  sun.userData.eveningIntensity = 0;
  sun.userData.planHidden = true;
  group.add(sun, sun.target);
  const fill = new THREE.PointLight(0xf2d7b5, 20, 24, 2);
  fill.name = "Living room central fill";
  fill.position.set(1.5, 8.2, 1.2);
  fill.userData.daylightIntensity = 20;
  fill.userData.eveningIntensity = 25;
  group.add(fill);
  return group;
}

export function setLivingRoomAtmosphere(room, evening, scene) {
  room.root.traverse((object) => {
    if (!object.isLight) return;
    const next = evening ? object.userData.eveningIntensity : object.userData.daylightIntensity;
    if (next !== undefined) object.intensity = next;
  });
  room.materials.fire.emissiveIntensity = evening ? 2.2 : 1.35;
  room.materials.fireEmberWarm.emissiveIntensity = evening ? 1.15 : 0.68;
  room.materials.fireLog.emissiveIntensity = evening ? 0.18 : 0.1;
  room.materials.fireFlameRear.opacity = evening ? 0.46 : 0.34;
  room.materials.fireFlameOuter.opacity = evening ? 0.72 : 0.58;
  room.materials.fireFlameInner.opacity = evening ? 0.18 : 0.12;
  room.materials.fireGlow.opacity = evening ? 0.16 : 0.09;
  room.materials.light.emissiveIntensity = evening ? 5.4 : 3.6;
  room.materials.outside.color.set(evening ? 0x0b0e0f : 0x718387);
  room.materials.glass.color.set(evening ? 0x465052 : 0x718487);
  room.materials.glass.opacity = evening ? 0.36 : 0.4;
  room.materials.void.color.set(0xffffff);
  scene.background.set(evening ? 0x151311 : 0x777974);
  if (scene.fog) {
    scene.fog.color.set(evening ? 0x3b352f : 0x817d75);
    scene.fog.density = evening ? 0.0034 : 0.0023;
  }
  room.root.userData.atmosphere = evening ? "evening" : "daylight";
}

export function buildLivingRoom(scene) {
  const root = new THREE.Group();
  root.name = "Photo-derived living room shell";
  root.userData = {
    scaleStatus: "floor-plan anchored with measured fireplace wall",
    sourcePhotographs: 6,
    looseFurnitureIncluded: false,
    architectureOnly: true,
    dimensionsFeet: { ...LIVING_ROOM_DIMENSIONS },
    layout: {
      archedWindow: { wall: "west", opposite: "openPassage" },
      openPassage: { wall: "east", opposite: "archedWindow" },
      fireplace: { wall: "north", opposite: "frenchDoors" },
      frenchDoors: { wall: "south", opposite: "fireplace" },
      oppositePairs: [["archedWindow", "openPassage"], ["fireplace", "frenchDoors"]],
      ceilingRidgeAxis: "west-east",
      ceilingProfile: "truncated vault with horizontal center",
      flatCeilingWidthFeet: LIVING_ROOM_DIMENSIONS.flatCeilingWidth,
      ceilingSlopeRisePerRun: LIVING_ROOM_DIMENSIONS.ceilingSlope,
      ceilingSlopeAngleDegrees: THREE.MathUtils.radToDeg(Math.atan(LIVING_ROOM_DIMENSIONS.ceilingSlope)),
      modeledBeyondOpenPassage: false,
      kitchenBuilt: false,
    },
  };
  scene.add(root);
  const mat = materials();
  const room = {
    root,
    materials: mat,
    dimensions: LIVING_ROOM_DIMENSIONS,
    shell: buildShell(root, mat),
    ceiling: buildCeiling(root, mat),
    window: buildArchedWindow(root, mat),
    fireplace: buildFireplace(root, mat),
    frenchDoors: buildFrenchDoors(root, mat),
    openPassage: buildOpenPassage(root, mat),
    planProof: planProof(root, mat),
    lights: lighting(root),
  };
  room.bookcases = {
    west: room.fireplace.getObjectByName("West built-in bookcase"),
    east: room.fireplace.getObjectByName("East built-in bookcase"),
    currentOption: null,
  };
  room.bookcaseFinishOptions = LIVING_ROOM_BOOKCASE_FINISH_OPTIONS;
  setLivingRoomBookcaseFinish(room, "burl-open");
  const wallLimewashMappedMeshCount = applyWorldRegisteredLimewashUvs(root, mat.plaster);
  const ceilingLimewashMappedMeshCount = applySurfaceRegisteredCeilingLimewashUvs(root, mat.ceiling);
  const limewashMappedMeshCount = wallLimewashMappedMeshCount + ceilingLimewashMappedMeshCount;
  Object.assign(room.ceiling.userData, {
    limewashFinish: true,
    limewashMappedMeshCount: ceilingLimewashMappedMeshCount,
    physicalTextureSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
    developedVaultUvs: true,
    continuousAcrossSlopesAndFlatCenter: true,
    targetAverageSrgb: CEILING_LIMEWASH_TARGET_AVERAGE_SRGB,
  });
  room.limewash = {
    material: mat.plaster,
    albedo: mat.plaster.map,
    wallMaterial: mat.plaster,
    wallAlbedo: mat.plaster.map,
    ceilingMaterial: mat.ceiling,
    ceilingAlbedo: mat.ceiling.map,
    mappedMeshCount: limewashMappedMeshCount,
    wallMappedMeshCount: wallLimewashMappedMeshCount,
    ceilingMappedMeshCount: ceilingLimewashMappedMeshCount,
    physicalSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
    targetAverageSrgb: WALL_LIMEWASH_TARGET_AVERAGE_SRGB,
    wallTargetAverageSrgb: WALL_LIMEWASH_TARGET_AVERAGE_SRGB,
    ceilingTargetAverageSrgb: CEILING_LIMEWASH_TARGET_AVERAGE_SRGB,
    ceilingIncluded: true,
    sameStrokeFieldAcrossWallsAndCeiling: true,
    largerSmudgierStrokeField: true,
    broadGestureScaleInches: [...LIMEWASH_BROAD_GESTURE_SCALE_INCHES],
    sourceStrokeAsset: LIMEWASH_STROKE_SOURCE_ASSET,
    sourcePanelInches: [...LIMEWASH_SOURCE_PANEL_INCHES],
    physicalPatternScaleMultiplier: 2,
  };
  Object.assign(root.userData, {
    wallFinish: "reference-stroke warm greige mineral limewash",
    ceilingFinish: "reference-stroke light warm mineral limewash",
    limewashMappedMeshCount,
    wallLimewashMappedMeshCount,
    ceilingLimewashMappedMeshCount,
    limewashPhysicalSampleInches: [...WALL_LIMEWASH_PHYSICAL_SAMPLE_INCHES],
    limewashTargetAverageSrgb: WALL_LIMEWASH_TARGET_AVERAGE_SRGB,
    ceilingLimewashTargetAverageSrgb: CEILING_LIMEWASH_TARGET_AVERAGE_SRGB,
    limewashCeilingIncluded: true,
    sameLimewashStrokeFieldAcrossWallsAndCeiling: true,
    largerSmudgierLimewashStrokeField: true,
    limewashBroadGestureScaleInches: [...LIMEWASH_BROAD_GESTURE_SCALE_INCHES],
    limewashSourcePanelInches: [...LIMEWASH_SOURCE_PANEL_INCHES],
    limewashPhysicalPatternScaleMultiplier: 2,
  });
  return room;
}
