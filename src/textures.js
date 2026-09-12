import * as THREE from "three";

const TAU = Math.PI * 2;

function mulberry32(seed) {
  return function random() {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(size = 1024) {
  const element = document.createElement("canvas");
  element.width = size;
  element.height = size;
  return element;
}

function finishTexture(source, { repeat = [1, 1], srgb = true } = {}) {
  const texture = new THREE.CanvasTexture(source);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function addFineNoise(ctx, size, random, amount, palette) {
  const image = ctx.getImageData(0, 0, size, size);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    if (random() > amount) continue;
    const color = palette[Math.floor(random() * palette.length)];
    data[i] = Math.max(0, Math.min(255, data[i] + color[0]));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + color[1]));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + color[2]));
  }
  ctx.putImageData(image, 0, 0);
}

export function makeSmokedOakTexture(size = 1024) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(8417);

  const background = ctx.createLinearGradient(0, 0, size, 0);
  background.addColorStop(0, "#41383e");
  background.addColorStop(0.25, "#55474e");
  background.addColorStop(0.58, "#382f35");
  background.addColorStop(1, "#65545c");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 3 + Math.floor(random() * 9)) {
    const width = 0.35 + random() * 2.1;
    const alpha = 0.025 + random() * 0.12;
    ctx.strokeStyle = random() > 0.42
      ? `rgba(171, 151, 158, ${alpha})`
      : `rgba(27, 22, 27, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, -10);
    for (let y = 0; y <= size + 20; y += 32) {
      const bend = Math.sin(y * 0.013 + x * 0.05) * (2 + random() * 4);
      ctx.lineTo(x + bend, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 36; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const radiusX = 4 + random() * 15;
    const radiusY = 15 + random() * 48;
    ctx.strokeStyle = `rgba(37, 28, 34, ${0.04 + random() * 0.1})`;
    ctx.lineWidth = 0.7 + random() * 2;
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, random() * 0.25, 0, TAU);
    ctx.stroke();
  }

  addFineNoise(ctx, size, random, 0.06, [
    [-6, -5, -5],
    [5, 4, 3],
    [-3, -2, -1],
  ]);
  return finishTexture(source);
}

export function makeIslandWalnutTexture(size = 1024) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(9151);

  const background = ctx.createLinearGradient(0, 0, size, 0);
  background.addColorStop(0, "#282329");
  background.addColorStop(0.26, "#3b3038");
  background.addColorStop(0.6, "#211d22");
  background.addColorStop(1, "#4a3d45");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 3 + Math.floor(random() * 8)) {
    const width = 0.4 + random() * 2;
    const alpha = 0.035 + random() * 0.13;
    ctx.strokeStyle = random() > 0.44
      ? `rgba(122, 105, 113, ${alpha})`
      : `rgba(16, 13, 17, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, -10);
    for (let y = 0; y <= size + 20; y += 30) {
      const bend = Math.sin(y * 0.014 + x * 0.045) * (1.8 + random() * 3.8);
      ctx.lineTo(x + bend, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 28; i += 1) {
    const x = random() * size;
    const y = random() * size;
    ctx.strokeStyle = `rgba(17, 13, 17, ${0.05 + random() * 0.1})`;
    ctx.lineWidth = 0.7 + random() * 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + random() * 13, 16 + random() * 42, random() * 0.22, 0, TAU);
    ctx.stroke();
  }

  addFineNoise(ctx, size, random, 0.055, [
    [-5, -4, -3],
    [4, 5, 6],
    [-2, -2, -1],
  ]);
  return finishTexture(source);
}

export function makeOakBumpTexture(size = 512) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(389);
  ctx.fillStyle = "#7f7f7f";
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2 + Math.floor(random() * 6)) {
    const value = Math.floor(94 + random() * 74);
    ctx.strokeStyle = `rgb(${value},${value},${value})`;
    ctx.lineWidth = 0.5 + random() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= size; y += 24) {
      ctx.lineTo(x + Math.sin(y * 0.025 + x) * (1 + random() * 2), y);
    }
    ctx.stroke();
  }
  return finishTexture(source, { srgb: false });
}

export function makeDarkMarbleTexture(size = 1536) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(1729);

  const base = ctx.createLinearGradient(0, 0, size, size);
  base.addColorStop(0, "#17191c");
  base.addColorStop(0.24, "#252126");
  base.addColorStop(0.55, "#15181b");
  base.addColorStop(0.77, "#2c2226");
  base.addColorStop(1, "#101316");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 120; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const radius = 90 + random() * 430;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
    const tint = random();
    if (tint < 0.42) {
      cloud.addColorStop(0, `rgba(108, 57, 62, ${0.02 + random() * 0.065})`);
    } else if (tint < 0.75) {
      cloud.addColorStop(0, `rgba(125, 94, 70, ${0.015 + random() * 0.045})`);
    } else {
      cloud.addColorStop(0, `rgba(100, 105, 113, ${0.015 + random() * 0.04})`);
    }
    cloud.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  ctx.restore();

  const drawVein = (index, bold = false) => {
    const x0 = -size * 0.2 + random() * size * 0.75;
    const y0 = random() * size * 1.15;
    const drift = size * (0.42 + random() * 0.45);
    const amplitude = 40 + random() * 170;
    const rotation = -0.8 + random() * 0.45;

    ctx.save();
    ctx.translate(size * 0.5, size * 0.5);
    ctx.rotate(rotation);
    ctx.translate(-size * 0.5, -size * 0.5);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let step = 1; step <= 14; step += 1) {
      const t = step / 14;
      const x = x0 + drift * t + Math.sin(t * 12 + index) * amplitude * 0.16;
      const y = y0 + Math.sin(t * 7.5 + index * 0.9) * amplitude + t * drift * 0.3;
      ctx.lineTo(x, y);
    }
    const warm = index % 4 !== 0;
    ctx.strokeStyle = warm
      ? `rgba(139, 65, 56, ${bold ? 0.52 : 0.23})`
      : `rgba(196, 185, 166, ${bold ? 0.39 : 0.18})`;
    ctx.lineWidth = bold ? 3.2 + random() * 5.2 : 0.55 + random() * 2.05;
    ctx.shadowColor = warm ? "rgba(97, 42, 47, .55)" : "rgba(213, 204, 187, .35)";
    ctx.shadowBlur = bold ? 5 : 2;
    ctx.stroke();

    if (bold && random() > 0.36) {
      ctx.translate(3 + random() * 10, -2 + random() * 5);
      ctx.strokeStyle = `rgba(228, 205, 177, ${0.16 + random() * 0.18})`;
      ctx.lineWidth = 0.7 + random() * 1.6;
      ctx.shadowBlur = 0;
      ctx.stroke();
    }
    ctx.restore();
  };

  for (let i = 0; i < 112; i += 1) drawVein(i, i % 7 === 0);

  for (let i = 0; i < 750; i += 1) {
    const alpha = 0.03 + random() * 0.1;
    ctx.fillStyle = random() > 0.55
      ? `rgba(230, 217, 194, ${alpha})`
      : `rgba(133, 75, 67, ${alpha})`;
    const r = 0.2 + random() * 1.2;
    ctx.fillRect(random() * size, random() * size, r, r);
  }

  return finishTexture(source);
}

export function makeMarbleBumpTexture(size = 768) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(1731);
  ctx.fillStyle = "#7d7d7d";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 80; i += 1) {
    const startX = random() * size;
    const startY = random() * size;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    for (let j = 1; j < 9; j += 1) {
      ctx.lineTo(
        startX + j * (26 + random() * 28),
        startY + Math.sin(j * 0.9 + i) * (15 + random() * 45),
      );
    }
    const value = Math.floor(104 + random() * 55);
    ctx.strokeStyle = `rgba(${value},${value},${value},${0.15 + random() * 0.34})`;
    ctx.lineWidth = 0.5 + random() * 2;
    ctx.stroke();
  }
  return finishTexture(source, { srgb: false });
}

export function makeOnyxTexture(size = 1024) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(702);
  const background = ctx.createLinearGradient(0, 0, size, size * 0.7);
  background.addColorStop(0, "#49372d");
  background.addColorStop(0.18, "#80634c");
  background.addColorStop(0.43, "#5d4334");
  background.addColorStop(0.67, "#967358");
  background.addColorStop(1, "#422f29");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 70; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const radius = 40 + random() * 240;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(235, 185, 123, ${0.025 + random() * 0.14})`);
    glow.addColorStop(1, "rgba(50,28,23,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (let i = 0; i < 44; i += 1) {
    const startY = random() * size;
    ctx.beginPath();
    ctx.moveTo(-20, startY);
    for (let x = 0; x <= size + 20; x += 50) {
      ctx.lineTo(x, startY + Math.sin(x * 0.015 + i) * (12 + random() * 34));
    }
    ctx.strokeStyle = random() > 0.45
      ? `rgba(229, 190, 146, ${0.08 + random() * 0.2})`
      : `rgba(47, 30, 27, ${0.15 + random() * 0.28})`;
    ctx.lineWidth = 0.8 + random() * 6;
    ctx.stroke();
  }

  addFineNoise(ctx, size, random, 0.045, [
    [5, 3, 1],
    [-5, -4, -3],
  ]);
  return finishTexture(source);
}

export function makeLimestoneTexture(size = 1024) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(4034);
  ctx.fillStyle = "#d8d0c2";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 150; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const radius = 16 + random() * 160;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
    const dark = random() > 0.56;
    cloud.addColorStop(0, dark
      ? `rgba(115,105,94,${0.012 + random() * 0.055})`
      : `rgba(255,250,239,${0.025 + random() * 0.08})`);
    cloud.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (let i = 0; i < 2200; i += 1) {
    const value = random() > 0.47 ? 80 : 255;
    ctx.fillStyle = `rgba(${value},${value - (value < 100 ? 4 : 8)},${value - 15},${0.012 + random() * 0.045})`;
    const r = 0.2 + random() * 1.5;
    ctx.beginPath();
    ctx.arc(random() * size, random() * size, r, 0, TAU);
    ctx.fill();
  }
  return finishTexture(source);
}

export function makePlasterTexture(size = 512) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(99);
  ctx.fillStyle = "#e7e2d9";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i += 1) {
    const value = 210 + Math.floor(random() * 35);
    ctx.fillStyle = `rgba(${value},${value - 2},${value - 5},${0.025 + random() * 0.04})`;
    const radius = 0.2 + random() * 1.8;
    ctx.beginPath();
    ctx.arc(random() * size, random() * size, radius, 0, TAU);
    ctx.fill();
  }
  return finishTexture(source);
}

export function makeBrushedMetalTexture(size = 512) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(121);
  const gradient = ctx.createLinearGradient(0, 0, size, 0);
  gradient.addColorStop(0, "#8d8d8b");
  gradient.addColorStop(0.22, "#d2d1cc");
  gradient.addColorStop(0.48, "#939493");
  gradient.addColorStop(0.75, "#e1dfd9");
  gradient.addColorStop(1, "#858583");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 1 + Math.floor(random() * 4)) {
    ctx.fillStyle = `rgba(255,255,255,${0.02 + random() * 0.08})`;
    ctx.fillRect(x, 0, 0.4 + random() * 0.7, size);
  }
  return finishTexture(source);
}

export function makePatinatedBrassTexture(size = 1024) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(4519);

  const base = ctx.createLinearGradient(0, 0, size, size * 0.25);
  base.addColorStop(0, "#71583d");
  base.addColorStop(0.28, "#4f4033");
  base.addColorStop(0.58, "#846443");
  base.addColorStop(0.82, "#3f352d");
  base.addColorStop(1, "#765b3e");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const radius = 32 + random() * 185;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
    const dark = random() > 0.38;
    cloud.addColorStop(0, dark
      ? "rgba(24,25,22," + (0.08 + random() * 0.22) + ")"
      : "rgba(171,126,72," + (0.06 + random() * 0.15) + ")");
    cloud.addColorStop(0.55, dark
      ? "rgba(52,43,34," + (0.035 + random() * 0.09) + ")"
      : "rgba(126,91,55," + (0.025 + random() * 0.07) + ")");
    cloud.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (let x = 0; x < size; x += 2 + Math.floor(random() * 6)) {
    ctx.fillStyle = random() > 0.5
      ? "rgba(225,179,107," + (0.008 + random() * 0.025) + ")"
      : "rgba(20,18,17," + (0.008 + random() * 0.028) + ")";
    ctx.fillRect(x, 0, 0.4 + random() * 1.2, size);
  }

  addFineNoise(ctx, size, random, 0.075, [
    [-10, -9, -7],
    [8, 5, 2],
    [-4, 1, 0],
  ]);
  // The patina is intentionally non-periodic. Repeating it at 1.2 introduced a
  // hard wrap line across wide brass fronts that could read as a vertical door
  // division. A single full-face sample keeps the mottling continuous.
  return finishTexture(source);
}

export function makeLeatherTexture(size = 512) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(606);
  ctx.fillStyle = "#6f5040";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3600; i += 1) {
    const light = random() > 0.5;
    ctx.fillStyle = light
      ? `rgba(220,177,138,${0.012 + random() * 0.04})`
      : `rgba(25,15,12,${0.012 + random() * 0.045})`;
    const radius = 0.15 + random() * 1.2;
    ctx.beginPath();
    ctx.arc(random() * size, random() * size, radius, 0, TAU);
    ctx.fill();
  }
  return finishTexture(source);
}

export function makeDisplayTexture({
  top = "MIELE",
  middle = "19:42",
  bottom = "CONVECTION",
  width = 512,
  height = 180,
} = {}) {
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  const ctx = source.getContext("2d");
  ctx.fillStyle = "#060707";
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, width * 0.45);
  glow.addColorStop(0, "rgba(185,206,192,.09)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(208,220,212,.62)";
  ctx.font = "500 20px Arial";
  ctx.letterSpacing = "7px";
  ctx.fillText(top, width * 0.5, 34);

  ctx.fillStyle = "#d8e3da";
  ctx.shadowColor = "rgba(214,235,220,.5)";
  ctx.shadowBlur = 8;
  ctx.font = "300 58px Arial";
  ctx.fillText(middle, width * 0.5, 104);

  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(208,220,212,.48)";
  ctx.font = "400 14px Arial";
  ctx.fillText(bottom, width * 0.5, 143);
  return finishTexture(source);
}

export function makeArtTexture(size = 768) {
  const source = canvas(size);
  const ctx = source.getContext("2d");
  const random = mulberry32(2026);
  ctx.fillStyle = "#c9bdac";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(59,48,42,.72)";
  ctx.lineCap = "round";
  for (let i = 0; i < 22; i += 1) {
    ctx.lineWidth = 2 + random() * 14;
    ctx.beginPath();
    const x = size * (0.1 + random() * 0.8);
    const y = size * (0.1 + random() * 0.8);
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      random() * size,
      random() * size,
      random() * size,
      random() * size,
      size * (0.1 + random() * 0.8),
      size * (0.1 + random() * 0.8),
    );
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(135,84,58,.42)";
  ctx.beginPath();
  ctx.ellipse(size * 0.66, size * 0.41, size * 0.2, size * 0.12, -0.45, 0, TAU);
  ctx.fill();
  return finishTexture(source);
}
