import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import tileAlbedoUrl from "../assets/textures/bathroom-relief-tile-albedo.png";
import tileHeightUrl from "../assets/textures/bathroom-relief-tile-height.png";
import tileNormalUrl from "../assets/textures/bathroom-relief-tile-normal.png";
import tileRoughnessUrl from "../assets/textures/bathroom-relief-tile-roughness.png";
import tileAoUrl from "../assets/textures/bathroom-relief-tile-ao.png";
import counterWallStoneAlbedoUrl from "../assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png";
import counterWallStoneHeightUrl from "../assets/textures/bathroom-counter-wall-breccia-dark-v2-height.png";
import counterWallOakAlbedoUrl from "../assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png";
import counterWallOakHeightUrl from "../assets/textures/bathroom-counter-wall-dark-oak-v2-height.png";
import referenceWallAlbedoUrl from "../assets/textures/bathroom-reference-warm-mineral-wall-v3-albedo.png";
import referenceWallHeightUrl from "../assets/textures/bathroom-reference-warm-mineral-wall-v3-height.png";
import referenceFloorAlbedoUrl from "../assets/textures/bathroom-reference-warm-mineral-floor-v3-albedo.png";
import referenceFloorHeightUrl from "../assets/textures/bathroom-reference-warm-mineral-floor-v3-height.png";
import {
  makeBrushedMetalTexture,
  makeLimestoneTexture,
  makePlasterTexture,
} from "./textures.js";

const IN = 1 / 12;
const CM_IN = 1 / 2.54;
const TILE_WIDTH_IN = 33 * CM_IN;
const TILE_HEIGHT_IN = 100 * CM_IN;
const TILE_GROUT_IN = 0.2 * CM_IN;
const TILE_BACKING_IN = 0.8 * CM_IN;
const TILE_RELIEF_IN = 0.4 * CM_IN;
const TILE_GPU_RELIEF_IN = 0.2 * CM_IN;
const TILE_FINISH_BUILDUP_FT = (TILE_BACKING_IN + TILE_RELIEF_IN + TILE_GPU_RELIEF_IN) * IN;
const SHOWER_WAINSCOT_HEIGHT_IN = 36;
const SHOWER_FINISH_DEPTH_IN = 0.5;
const SHOWER_CREAM_TILE_WIDTH_IN = 4;
const SHOWER_CREAM_TILE_HEIGHT_IN = 12;
const SHOWER_CREAM_TILE_DEPTH_IN = 0.375;
const SHOWER_CREAM_TILE_JOINT_IN = 0.125;
const SHOWER_CREAM_GROUT_DEPTH_IN = 0.125;

export const BATHROOM_DIMENSIONS_IN = Object.freeze({
  mainRoom: Object.freeze([129, 65]),
  southeastExtension: Object.freeze([36, 19]),
  ceilingHeight: 96,
  wallThickness: 4.5,
  shower: Object.freeze({ x: 0, z: 0, width: 40, depth: 65 }),
  showerPocketPartition: Object.freeze({
    x: 35.5,
    z: 0,
    width: 4.5,
    length: 32.5,
    height: 96,
    pocketWidth: 3,
  }),
  showerPocketDoor: Object.freeze({
    x: 37.75,
    width: 32,
    height: 82.5,
    bottom: 0.5,
    edgeTop: 74,
    crownHeight: 83,
    shoulderRadius: 9,
    thickness: 0.375,
    closedCenterZ: 48.75,
    openCenterZ: 16.5,
    travel: 32.25,
  }),
  showerDoorway: Object.freeze({
    bayZ: 32.5,
    bayWidth: 32.5,
    z: 32.5,
    width: 32.5,
    innerWidth: 27.5,
    innerShoulderHeight: 74,
    innerCrownHeight: 83,
    innerShoulderRadius: 9,
    outerCrownHeight: 85.5,
    moldingWidth: 2.5,
    moldingDepth: 0.875,
  }),
  window: Object.freeze({ x: 40, width: 24, height: 96 }),
  glassBlocks: Object.freeze({ columns: 4, rows: 16, pitch: 6, face: 5.75, joint: 0.25, depth: 3.25 }),
  vanity: Object.freeze({ x: 88, width: 41, depth: 17, counterHeight: 36 }),
  vanityCounter: Object.freeze({ x: 40, width: 89, depth: 18, thickness: 8 }),
  vanityWall: Object.freeze({ column: [64, 88], mirror: [88, 129], backsplashHeight: 8 }),
  sink: Object.freeze({ centerX: 108.5, centerZ: 11, width: 18, depth: 12 }),
  entryOpening: Object.freeze({ x: 50, width: 32, height: 84 }),
  toilet: Object.freeze({ centerX: 111, centerZ: 73 }),
});

const X0 = -BATHROOM_DIMENSIONS_IN.mainRoom[0] * IN * 0.5;
const NORTH_Z = -BATHROOM_DIMENSIONS_IN.mainRoom[1] * IN * 0.5;

function worldX(inches) {
  return X0 + inches * IN;
}

function worldZ(inches) {
  return NORTH_Z + inches * IN;
}

function remapBathroomCounterStoneUv(geometry, originInches) {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  const atlasWidth = BATHROOM_DIMENSIONS_IN.vanityCounter.width;
  for (let index = 0; index < positions.count; index += 1) {
    const xInches = originInches.x + positions.getX(index) / IN;
    const yInches = originInches.y + positions.getY(index) / IN;
    const zInches = originInches.z + positions.getZ(index) / IN;
    const normalX = Math.abs(normals.getX(index));
    const normalY = Math.abs(normals.getY(index));
    const normalZ = Math.abs(normals.getZ(index));
    if (normalZ >= normalX && normalZ >= normalY) {
      uv.setXY(index, (xInches - BATHROOM_DIMENSIONS_IN.vanityCounter.x) / atlasWidth, 0.04 + yInches / atlasWidth);
    } else if (normalX >= normalY) {
      uv.setXY(index, zInches / atlasWidth, 0.04 + yInches / atlasWidth);
    } else {
      const runU = Math.abs(normals.getZ(index)) > Math.abs(normals.getX(index))
        ? (xInches - BATHROOM_DIMENSIONS_IN.vanityCounter.x) / atlasWidth
        : zInches / atlasWidth;
      const pocketDrySkinStartX = BATHROOM_DIMENSIONS_IN.showerPocketPartition.x
        + BATHROOM_DIMENSIONS_IN.showerPocketPartition.width
        - 0.75;
      uv.setXY(index, runU, 0.54 + Math.max(0, Math.min(0.875, xInches - pocketDrySkinStartX)) / atlasWidth);
    }
  }
  uv.needsUpdate = true;
  geometry.userData.stoneUv = {
    worldScaled: true,
    inchesPerUv: atlasWidth,
    sharedCounterStoneAtlas: true,
  };
  return geometry;
}

function remapShowerCounterStoneUv(geometry, originInches) {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  const atlasWidth = BATHROOM_DIMENSIONS_IN.vanityCounter.width;
  for (let index = 0; index < positions.count; index += 1) {
    const xInches = originInches.x + positions.getX(index) / IN;
    const yInches = originInches.y + positions.getY(index) / IN;
    const zInches = originInches.z + positions.getZ(index) / IN;
    const normalX = Math.abs(normals.getX(index));
    const normalY = Math.abs(normals.getY(index));
    const normalZ = Math.abs(normals.getZ(index));
    if (normalY >= normalX && normalY >= normalZ) {
      const along = normalZ >= normalX ? xInches : zInches;
      uv.setXY(index, along / atlasWidth, 0.54 + yInches / atlasWidth);
    } else {
      const along = normalZ >= normalX ? xInches : zInches;
      uv.setXY(index, along / atlasWidth, 0.04 + yInches / atlasWidth);
    }
  }
  uv.needsUpdate = true;
  geometry.userData.stoneUv = {
    worldScaled: true,
    inchesPerUv: atlasWidth,
    sharedCounterStoneAtlas: true,
    showerWetWainscot: true,
  };
  return geometry;
}

function remapShowerEndWallNicheStoneUv(geometry, originInches) {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  const atlasWidth = BATHROOM_DIMENSIONS_IN.vanityCounter.width;
  for (let index = 0; index < positions.count; index += 1) {
    const xInches = originInches.x + positions.getX(index) / IN;
    const yInches = originInches.y + positions.getY(index) / IN;
    const zInches = originInches.z + positions.getZ(index) / IN;
    const normalX = Math.abs(normals.getX(index));
    const normalY = Math.abs(normals.getY(index));
    const normalZ = Math.abs(normals.getZ(index));
    if (normalZ >= normalX && normalZ >= normalY) {
      uv.setXY(index, (xInches - 1.5) / atlasWidth, 0.04 + yInches / atlasWidth);
    } else if (normalX >= normalY) {
      uv.setXY(index, zInches / atlasWidth, 0.04 + yInches / atlasWidth);
    } else {
      uv.setXY(index, (xInches - 1.5) / atlasWidth, 0.54 + zInches / atlasWidth);
    }
  }
  uv.needsUpdate = true;
  geometry.userData.stoneUv = {
    worldScaled: true,
    inchesPerUv: atlasWidth,
    sharedCounterStoneAtlas: true,
    endWallNicheOrBench: true,
  };
  return geometry;
}

function box(size, material, position, {
  name = "",
  radius = 0,
  segments = 3,
  castShadow = true,
  receiveShadow = true,
} = {}) {
  const geometry = radius > 0
    ? new RoundedBoxGeometry(size[0], size[1], size[2], segments, radius)
    : new THREE.BoxGeometry(size[0], size[1], size[2]);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function cylinder(radius, height, material, position, {
  name = "",
  radialSegments = 40,
  rotation = [0, 0, 0],
  castShadow = true,
} = {}) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, radialSegments),
    material,
  );
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function taperedCylinderBetween(start, end, radiusBottom, radiusTop, material, name) {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 14, 1, false),
    material,
  );
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize(),
  );
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeLeafTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.shadowColor = "rgba(255, 255, 255, 0.9)";
  context.shadowBlur = 3;
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.moveTo(9, 64);
  context.bezierCurveTo(57, 6, 192, 7, 247, 64);
  context.bezierCurveTo(193, 121, 57, 121, 9, 64);
  context.closePath();
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "rgba(100, 100, 100, 0.45)";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(18, 64);
  context.lineTo(233, 64);
  context.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  return texture;
}

function makeBarkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  context.fillStyle = "#695344";
  context.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 3917;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let x = -8; x < canvas.width + 8; x += 4 + random() * 7) {
    context.beginPath();
    context.strokeStyle = random() > 0.5
      ? "rgba(42, 25, 19, " + (0.12 + random() * 0.25) + ")"
      : "rgba(183, 145, 109, " + (0.08 + random() * 0.18) + ")";
    context.lineWidth = 0.7 + random() * 2.2;
    context.moveTo(x, -8);
    for (let y = 0; y <= canvas.height + 16; y += 24) {
      context.lineTo(x + Math.sin(y * 0.038 + x) * (2 + random() * 3), y);
    }
    context.stroke();
  }
  for (let mark = 0; mark < 85; mark += 1) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    context.strokeStyle = "rgba(37, 23, 18, " + (0.08 + random() * 0.16) + ")";
    context.lineWidth = 0.6 + random();
    context.beginPath();
    context.moveTo(x - 2 - random() * 6, y);
    context.quadraticCurveTo(x, y + 2 + random() * 4, x + 3 + random() * 7, y);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.3, 3.6);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  return texture;
}

function makeGardenBackdropTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const context = canvas.getContext("2d");
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#adc2c4");
  sky.addColorStop(0.56, "#c9d1c3");
  sky.addColorStop(1, "#7d8f72");
  context.fillStyle = sky;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const haze = [
    [55, 410, 160, "rgba(52, 83, 58, .25)"],
    [190, 360, 210, "rgba(66, 96, 65, .28)"],
    [385, 390, 185, "rgba(45, 76, 54, .23)"],
    [480, 465, 150, "rgba(75, 105, 72, .32)"],
  ];
  haze.forEach(([x, y, radius, color]) => {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(54, 80, 57, 0)");
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  });
  context.save();
  context.filter = "blur(7px)";
  context.strokeStyle = "rgba(54, 70, 49, 0.22)";
  context.lineCap = "round";
  for (const [x, width, lean] of [[76, 18, -24], [242, 24, 18], [408, 14, -11]]) {
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x, 780);
    context.quadraticCurveTo(x + lean * 0.35, 470, x + lean, 175);
    context.stroke();
  }
  for (const [x, y, radius] of [[75, 260, 120], [210, 230, 150], [390, 290, 145], [485, 210, 105]]) {
    const canopy = context.createRadialGradient(x, y, 0, x, y, radius);
    canopy.addColorStop(0, "rgba(55, 82, 57, 0.2)");
    canopy.addColorStop(1, "rgba(55, 82, 57, 0)");
    context.fillStyle = canopy;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  context.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  return texture;
}

function makeMaterials(renderer) {
  const plasterMap = makePlasterTexture(768);
  plasterMap.repeat.set(3, 2);
  plasterMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const limestoneMap = makeLimestoneTexture(1024);
  limestoneMap.repeat.set(2.4, 1.6);
  limestoneMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const brushedMap = makeBrushedMetalTexture(512);
  brushedMap.repeat.set(1, 4);
  brushedMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const leafMap = makeLeafTexture();
  leafMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const gardenBackdropMap = makeGardenBackdropTexture();
  gardenBackdropMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const barkMap = makeBarkTexture();
  barkMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const barkBumpMap = barkMap.clone();
  barkBumpMap.colorSpace = THREE.NoColorSpace;
  barkBumpMap.needsUpdate = true;
  const configureReferenceSurfaceTexture = (
    url,
    name,
    { srgb = false, repeat = [1, 1], physicalSurface },
  ) => {
    const texture = new THREE.TextureLoader().load(url);
    texture.name = name;
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.userData = {
      asset: url,
      sourcePixels: [1254, 1254],
      physicalSurface,
      subtleRepeat: true,
    };
    return texture;
  };
  const referenceWallAlbedoMap = configureReferenceSurfaceTexture(
    referenceWallAlbedoUrl,
    "Bathroom reference warm mineral wall v3 albedo",
    { srgb: true, repeat: [2.15, 1.6], physicalSurface: "architectural plaster walls and ceiling only" },
  );
  const referenceWallHeightMap = configureReferenceSurfaceTexture(
    referenceWallHeightUrl,
    "Bathroom reference warm mineral wall v3 height",
    { repeat: [2.15, 1.6], physicalSurface: "architectural plaster walls and ceiling only" },
  );
  const referenceFloorAlbedoMap = configureReferenceSurfaceTexture(
    referenceFloorAlbedoUrl,
    "Bathroom reference warm mineral floor v3 albedo",
    { srgb: true, repeat: [2.4, 1.55], physicalSurface: "main dry floor only" },
  );
  const referenceFloorHeightMap = configureReferenceSurfaceTexture(
    referenceFloorHeightUrl,
    "Bathroom reference warm mineral floor v3 height",
    { repeat: [2.4, 1.55], physicalSurface: "main dry floor only" },
  );
  const configureCounterTexture = (url, name, srgb = false) => {
    const texture = new THREE.TextureLoader().load(url);
    texture.name = name;
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.userData = {
      asset: url,
      sourcePixels: [1254, 1254],
      finish: "deep brown-black and warm-gray reference breccia v2",
      generatedFromLatestCounterWallReference: true,
      nonRepeatingSlab: true,
    };
    return texture;
  };
  const counterWallStoneAlbedoMap = configureCounterTexture(
    counterWallStoneAlbedoUrl,
    "Counter wall dark reference breccia v2 albedo",
    true,
  );
  const counterWallStoneHeightMap = configureCounterTexture(
    counterWallStoneHeightUrl,
    "Counter wall dark reference breccia v2 height",
  );
  const configureOakTexture = (url, name, srgb = false, sourcePixels = [1024, 1536]) => {
    const texture = new THREE.TextureLoader().load(url);
    texture.name = name;
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.userData = {
      asset: url,
      sourcePixels,
      finish: "dark warm oak v2 from counter-wall reference",
      generatedFromLatestCounterWallReference: true,
    };
    return texture;
  };
  const counterWallOakAlbedoMap = configureOakTexture(
    counterWallOakAlbedoUrl,
    "Counter wall dark vertical-grain oak v2 albedo",
    true,
  );
  const counterWallOakHeightMap = configureOakTexture(
    counterWallOakHeightUrl,
    "Counter wall dark vertical-grain oak v2 height",
  );

  const configureTileTexture = (url, name, srgb = false) => {
    const texture = new THREE.TextureLoader().load(url);
    texture.name = name;
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.userData = {
      asset: url,
      sourcePixels: [1181, 393],
      croppedPixels: [1181, 390],
      verticalPixels: [390, 1181],
      physicalSizeCm: [33, 100],
      sourceRotationDegrees: 90,
      nonRepeatingPerModule: true,
    };
    return texture;
  };
  const tileAlbedoMap = configureTileTexture(tileAlbedoUrl, "Exact supplied 33x100cm relief tile albedo", true);
  const tileHeightMap = configureTileTexture(tileHeightUrl, "Derived 33x100cm relief tile height");
  const tileNormalMap = configureTileTexture(tileNormalUrl, "Derived 33x100cm relief tile normal");
  const tileRoughnessMap = configureTileTexture(tileRoughnessUrl, "Derived 33x100cm relief tile roughness");
  const tileAoMap = configureTileTexture(tileAoUrl, "Derived 33x100cm relief tile ambient occlusion");

  const showerCreamTileColors = [0xb7a274, 0xb9a477, 0xb5a070, 0xbaa77a];
  const showerCreamTiles = showerCreamTileColors.map((color, index) => (
    new THREE.MeshPhysicalMaterial({
      name: `Warm cream vertical shower tile ${index + 1}`,
      color,
      roughness: 0.43 + index * 0.006,
      metalness: 0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.48,
    })
  ));
  showerCreamTiles.forEach((material, index) => {
    material.userData = {
      referenceRichCream: true,
      paletteHex: `#${showerCreamTileColors[index].toString(16).padStart(6, "0")}`,
      orientation: "vertical 4 by 12 inch shower tile",
      finish: "rich honey-ivory satin glaze",
    };
  });


  return {
    plaster: new THREE.MeshStandardMaterial({
      color: 0xeee9df,
      map: plasterMap,
      roughness: 0.94,
      metalness: 0,
    }),
    architecturalWall: new THREE.MeshStandardMaterial({
      name: "Bathroom reference warm mineral architectural wall v3",
      color: 0xead9c8,
      map: referenceWallAlbedoMap,
      bumpMap: referenceWallHeightMap,
      bumpScale: 0.008,
      roughness: 0.86,
      metalness: 0,
      envMapIntensity: 0.26,
    }),
    wallTile: new THREE.MeshPhysicalMaterial({
      name: "Supplied vertical limestone relief tile PBR",
      color: 0xffffff,
      map: tileAlbedoMap,
      displacementMap: tileHeightMap,
      displacementScale: TILE_GPU_RELIEF_IN * IN,
      displacementBias: 0,
      normalMap: tileNormalMap,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughness: 0.82,
      roughnessMap: tileRoughnessMap,
      aoMap: tileAoMap,
      aoMapIntensity: 0.72,
      metalness: 0,
      clearcoat: 0.025,
      clearcoatRoughness: 0.78,
      envMapIntensity: 0.72,
    }),
    wallTileEdge: new THREE.MeshStandardMaterial({
      name: "Relief tile cut edge",
      color: 0xb9b1a6,
      roughness: 0.86,
      metalness: 0,
    }),
    wallTileGrout: new THREE.MeshStandardMaterial({
      name: "Recessed warm-grey tile grout",
      color: 0xa9a398,
      roughness: 1,
      metalness: 0,
    }),
    showerCreamTiles,
    showerCreamTileEdge: new THREE.MeshStandardMaterial({
      name: "Warm cream shower tile body and cut edge",
      color: 0xa99362,
      roughness: 0.52,
      metalness: 0,
    }),
    showerCreamGrout: new THREE.MeshStandardMaterial({
      name: "Recessed warm cream shower grout",
      color: 0x927d59,
      roughness: 0.95,
      metalness: 0,
    }),
    floor: new THREE.MeshStandardMaterial({
      name: "Bathroom reference warm mineral seamless floor v3",
      color: 0xd4c2ae,
      map: referenceFloorAlbedoMap,
      bumpMap: referenceFloorHeightMap,
      bumpScale: 0.01,
      roughness: 0.68,
      metalness: 0,
      envMapIntensity: 0.34,
    }),
    wetStone: new THREE.MeshPhysicalMaterial({
      color: 0xc5c0b6,
      map: limestoneMap.clone(),
      roughness: 0.48,
      metalness: 0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.52,
    }),
    showerFloorWet: new THREE.MeshPhysicalMaterial({
      color: 0xd5cfc3,
      map: limestoneMap.clone(),
      roughness: 0.58,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.62,
    }),
    counterWallOak: new THREE.MeshStandardMaterial({
      name: "Counter wall dark vertical-grain reference oak v2",
      color: 0xc7b19b,
      map: counterWallOakAlbedoMap,
      bumpMap: counterWallOakHeightMap,
      bumpScale: 0.006,
      roughness: 0.64,
      metalness: 0,
    }),
    counterWallOakCarcass: new THREE.MeshStandardMaterial({
      name: "Counter wall dark oak v2 shaded carcass",
      color: 0x8d7562,
      map: counterWallOakAlbedoMap,
      bumpMap: counterWallOakHeightMap,
      bumpScale: 0.005,
      roughness: 0.72,
      metalness: 0,
    }),
    counter: new THREE.MeshStandardMaterial({
      name: "Counter wall dark brown-black reference breccia v2",
      color: 0xe0d6cb,
      map: counterWallStoneAlbedoMap,
      bumpMap: counterWallStoneHeightMap,
      bumpScale: 0.014,
      roughness: 0.43,
      metalness: 0,
      envMapIntensity: 0.28,
    }),
    glassBlock: new THREE.MeshPhysicalMaterial({
      name: "Clear thick glass block shell",
      color: 0xe8f4f0,
      roughness: 0.075,
      metalness: 0,
      transmission: 0.9,
      thickness: 0.31,
      ior: 1.49,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 0.34,
      clearcoatRoughness: 0.08,
    }),
    glassBlockRim: new THREE.MeshPhysicalMaterial({
      name: "Raised clear glass-block perimeter rim",
      color: 0xf1faf7,
      roughness: 0.045,
      metalness: 0,
      transmission: 0.84,
      thickness: 0.38,
      ior: 1.5,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 0.5,
      clearcoatRoughness: 0.055,
    }),
    glassBlockJoint: new THREE.MeshStandardMaterial({
      name: "Glass-block charcoal joint",
      color: 0x2b302f,
      roughness: 0.88,
      metalness: 0,
    }),
    vanityLed: new THREE.MeshStandardMaterial({
      name: "Warm concealed mirror edge LED",
      color: 0xffd29a,
      emissive: 0xffa84a,
      emissiveIntensity: 1.35,
      roughness: 0.28,
      metalness: 0,
      toneMapped: false,
    }),
    porcelain: new THREE.MeshPhysicalMaterial({
      color: 0xf4f2eb,
      roughness: 0.16,
      clearcoat: 0.48,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.15,
    }),
    sinkShadow: new THREE.MeshStandardMaterial({
      color: 0x6f756f,
      roughness: 0.42,
      metalness: 0,
    }),
    black: new THREE.MeshStandardMaterial({
      color: 0x111515,
      roughness: 0.31,
      metalness: 0.68,
    }),
    metal: new THREE.MeshStandardMaterial({
      color: 0xa8aaa7,
      map: brushedMap,
      roughness: 0.28,
      metalness: 0.88,
    }),
    warmMetal: new THREE.MeshStandardMaterial({
      color: 0x9f8b70,
      map: brushedMap,
      roughness: 0.3,
      metalness: 0.86,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xe8f0ed,
      roughness: 0.045,
      metalness: 0,
      transmission: 0.96,
      thickness: 0.018,
      ior: 1.5,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    showerGlass: new THREE.MeshStandardMaterial({
      color: 0xf5fbfa,
      roughness: 0.06,
      metalness: 0,
      transparent: true,
      opacity: 0.008,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0xa8c8c7,
      roughness: 0.04,
      transmission: 0.38,
      transparent: true,
      opacity: 0.72,
      clearcoat: 0.7,
      clearcoatRoughness: 0.08,
      depthWrite: true,
      side: THREE.DoubleSide,
    }),
    mirror: new THREE.MeshPhysicalMaterial({
      color: 0x766f68,
      roughness: 0.13,
      metalness: 0.58,
      envMapIntensity: 0.46,
    }),
    drain: new THREE.MeshStandardMaterial({
      color: 0x424746,
      roughness: 0.28,
      metalness: 0.9,
    }),
    sky: new THREE.MeshBasicMaterial({ map: gardenBackdropMap, color: 0xd6ded5, side: THREE.DoubleSide }),
    foliage: [0x314f35, 0x4f7048, 0x70825a, 0x243e2d].map((color) => {
      const material = new THREE.MeshStandardMaterial({
        color,
        map: leafMap,
        alphaTest: 0.14,
        side: THREE.DoubleSide,
        roughness: 0.88,
        metalness: 0,
      });
      material.alphaToCoverage = true;
      return material;
    }),
    trunk: new THREE.MeshStandardMaterial({
      color: 0x7a6655,
      map: barkMap,
      bumpMap: barkBumpMap,
      bumpScale: 0.035,
      roughness: 0.98,
      metalness: 0,
    }),
    soil: new THREE.MeshStandardMaterial({ color: 0x3d392f, roughness: 1 }),
  };
}

function makeRoomFloor(root, materials) {
  const [roomWidth, roomDepth] = BATHROOM_DIMENSIONS_IN.mainRoom;
  const [extensionWidth, extensionDepth] = BATHROOM_DIMENSIONS_IN.southeastExtension;
  const extensionStartX = roomWidth - extensionWidth;
  const overallDepth = roomDepth + extensionDepth;
  const shape = new THREE.Shape();
  shape.moveTo(worldX(0), worldZ(0));
  shape.lineTo(worldX(roomWidth), worldZ(0));
  shape.lineTo(worldX(roomWidth), worldZ(overallDepth));
  shape.lineTo(worldX(extensionStartX), worldZ(overallDepth));
  shape.lineTo(worldX(extensionStartX), worldZ(roomDepth));
  shape.lineTo(worldX(0), worldZ(roomDepth));
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(Math.PI / 2);
  const floor = new THREE.Mesh(geometry, materials.floor);
  floor.name = "Bathroom continuous floor";
  floor.position.y = 0.018;
  floor.receiveShadow = true;
  floor.userData.dimensionsInches = {
    mainRoom: [...BATHROOM_DIMENSIONS_IN.mainRoom],
    southeastExtension: [...BATHROOM_DIMENSIONS_IN.southeastExtension],
    overallEnvelope: [roomWidth, overallDepth],
  };
  floor.userData.referenceFinish = {
    seamless: true,
    albedoAsset: "assets/textures/bathroom-reference-warm-mineral-floor-v3-albedo.png",
    heightAsset: "assets/textures/bathroom-reference-warm-mineral-floor-v3-height.png",
  };
  root.add(floor);

  const underlay = box(
    [roomWidth * IN, 0.09, roomDepth * IN],
    materials.floor,
    [0, -0.045, 0],
    { name: "Bathroom main floor bed", castShadow: false },
  );
  const extensionUnderlay = box(
    [extensionWidth * IN, 0.09, extensionDepth * IN],
    materials.floor,
    [worldX(extensionStartX + extensionWidth * 0.5), -0.045, worldZ(roomDepth + extensionDepth * 0.5)],
    { name: "Bathroom southeast floor bed", castShadow: false },
  );
  root.add(underlay, extensionUnderlay);

  const groutMaterial = new THREE.LineBasicMaterial({
    color: 0xb8b1a5,
    transparent: true,
    opacity: 0.62,
  });
  const grout = new THREE.Group();
  grout.name = "Bathroom floor joint layout";
  grout.visible = false;
  grout.userData = {
    referenceSeamlessFloor: true,
    visibleJointCount: 0,
    disabledForReference: true,
  };
  const windowEndX = BATHROOM_DIMENSIONS_IN.window.x + BATHROOM_DIMENSIONS_IN.window.width;
  for (const xIn of [
    BATHROOM_DIMENSIONS_IN.shower.width,
    windowEndX,
    BATHROOM_DIMENSIONS_IN.vanityWall.column[1],
    extensionStartX,
  ]) {
    const maxZ = xIn >= extensionStartX ? overallDepth : roomDepth;
    const points = [
      new THREE.Vector3(worldX(xIn), 0.024, worldZ(0)),
      new THREE.Vector3(worldX(xIn), 0.024, worldZ(maxZ)),
    ];
    grout.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), groutMaterial));
  }
  for (const zIn of [BATHROOM_DIMENSIONS_IN.showerPocketPartition.length, roomDepth]) {
    const minX = zIn < BATHROOM_DIMENSIONS_IN.shower.depth
      ? BATHROOM_DIMENSIONS_IN.shower.width
      : 0;
    const points = [
      new THREE.Vector3(worldX(minX), 0.024, worldZ(zIn)),
      new THREE.Vector3(worldX(roomWidth), 0.024, worldZ(zIn)),
    ];
    grout.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), groutMaterial));
  }
  root.add(grout);
}

function makeWallSegment(material, {
  x1,
  x2,
  z1,
  z2,
  height = BATHROOM_DIMENSIONS_IN.ceilingHeight,
  bottom = 0,
  name,
}) {
  const dx = (x2 - x1) * IN;
  const dz = (z2 - z1) * IN;
  const thickness = BATHROOM_DIMENSIONS_IN.wallThickness * IN;
  const length = Math.hypot(dx, dz);
  const wall = box(
    [length, height * IN, thickness],
    material,
    [
      (worldX(x1) + worldX(x2)) * 0.5,
      (bottom + height * 0.5) * IN,
      (worldZ(z1) + worldZ(z2)) * 0.5,
    ],
    { name, radius: 0.008 },
  );
  wall.rotation.y = -Math.atan2(dz, dx);
  wall.userData = {
    endpointsInches: [[x1, z1], [x2, z2]],
    heightInches: height,
    bottomInches: bottom,
    thicknessInches: BATHROOM_DIMENSIONS_IN.wallThickness,
  };
  return wall;
}

function makeRoomShell(root, materials) {
  const shell = new THREE.Group();
  shell.name = "Bathroom room shell";
  const [roomWidth, roomDepth] = BATHROOM_DIMENSIONS_IN.mainRoom;
  const [extensionWidth, extensionDepth] = BATHROOM_DIMENSIONS_IN.southeastExtension;
  const extensionStartX = roomWidth - extensionWidth;
  const overallDepth = roomDepth + extensionDepth;
  const entryStartX = BATHROOM_DIMENSIONS_IN.entryOpening.x;
  const entryEndX = entryStartX + BATHROOM_DIMENSIONS_IN.entryOpening.width;
  shell.userData.dimensionsInches = {
    mainRoom: [...BATHROOM_DIMENSIONS_IN.mainRoom],
    southeastExtension: [...BATHROOM_DIMENSIONS_IN.southeastExtension],
    overallEnvelope: [roomWidth, overallDepth],
    ceilingHeight: BATHROOM_DIMENSIONS_IN.ceilingHeight,
    wallThickness: 4.5,
  };
  shell.userData.referenceFinish = {
    architecturalWallOnly: true,
    albedoAsset: "assets/textures/bathroom-reference-warm-mineral-wall-v3-albedo.png",
    heightAsset: "assets/textures/bathroom-reference-warm-mineral-wall-v3-height.png",
    showerMaterialsUnchanged: true,
  };

  const t = BATHROOM_DIMENSIONS_IN.wallThickness * 0.5;
  const walls = [
    { x1: BATHROOM_DIMENSIONS_IN.window.x + BATHROOM_DIMENSIONS_IN.window.width, x2: roomWidth, z1: -t, z2: -t, name: "Bathroom north wall at vanity" },
    { x1: -t, x2: -t, z1: 0, z2: roomDepth, name: "Bathroom west wall" },
    { x1: roomWidth + t, x2: roomWidth + t, z1: 0, z2: overallDepth, name: "Bathroom east wall" },
    { x1: entryEndX, x2: extensionStartX, z1: roomDepth + t, z2: roomDepth + t, name: "Bathroom south wall east of entry" },
    { x1: extensionStartX - t, x2: extensionStartX - t, z1: roomDepth, z2: overallDepth, name: "Bathroom southeast recess return" },
    { x1: extensionStartX, x2: roomWidth, z1: overallDepth + t, z2: overallDepth + t, name: "Bathroom southeast recess wall" },
  ];
  walls.forEach((definition) => shell.add(makeWallSegment(materials.architecturalWall, definition)));

  const makeNicheNotchedEndWall = ({
    name,
    wallStartX,
    wallEndX,
    z,
    openingStartX,
    openingEndX,
    openingBottom,
    openingTop,
  }) => {
    const group = new THREE.Group();
    group.name = name;
    const segments = [
      { x1: wallStartX, x2: openingStartX, bottom: 0, height: BATHROOM_DIMENSIONS_IN.ceilingHeight, label: "left" },
      { x1: openingEndX, x2: wallEndX, bottom: 0, height: BATHROOM_DIMENSIONS_IN.ceilingHeight, label: "right" },
      { x1: openingStartX, x2: openingEndX, bottom: 0, height: openingBottom, label: "below niche" },
      {
        x1: openingStartX,
        x2: openingEndX,
        bottom: openingTop,
        height: BATHROOM_DIMENSIONS_IN.ceilingHeight - openingTop,
        label: "above niche",
      },
    ].filter((segment) => segment.x2 > segment.x1 && segment.height > 0);
    segments.forEach((segment) => {
      group.add(makeWallSegment(materials.architecturalWall, {
        x1: segment.x1,
        x2: segment.x2,
        z1: z,
        z2: z,
        bottom: segment.bottom,
        height: segment.height,
        name: `${name} — ${segment.label}`,
      }));
    });
    group.userData = {
      endpointsInches: [[wallStartX, z], [wallEndX, z]],
      nicheOpeningInches: {
        x: [openingStartX, openingEndX],
        y: [openingBottom, openingTop],
      },
      physicallyNotchedForRecessedNiche: true,
      segmentCount: segments.length,
      heightInches: BATHROOM_DIMENSIONS_IN.ceilingHeight,
      thicknessInches: BATHROOM_DIMENSIONS_IN.wallThickness,
    };
    shell.add(group);
  };
  makeNicheNotchedEndWall({
    name: "Bathroom north wall at shower",
    wallStartX: 0,
    wallEndX: BATHROOM_DIMENSIONS_IN.shower.width,
    z: -t,
    openingStartX: 9.5,
    openingEndX: 25.5,
    openingBottom: 43,
    openingTop: 67,
  });
  makeNicheNotchedEndWall({
    name: "Bathroom south wall west of entry",
    wallStartX: 0,
    wallEndX: entryStartX,
    z: roomDepth + t,
    openingStartX: 12,
    openingEndX: 28,
    openingBottom: 43,
    openingTop: 67,
  });

  const lintel = makeWallSegment(materials.architecturalWall, {
    x1: entryStartX,
    x2: entryEndX,
    z1: roomDepth + t,
    z2: roomDepth + t,
    height: BATHROOM_DIMENSIONS_IN.ceilingHeight - BATHROOM_DIMENSIONS_IN.entryOpening.height,
    bottom: BATHROOM_DIMENSIONS_IN.entryOpening.height,
    name: "Bathroom entry lintel",
  });
  lintel.userData.planCutaway = true;
  shell.add(lintel);

  const ceilingY = BATHROOM_DIMENSIONS_IN.ceilingHeight * IN + 0.06;
  const ceilingMain = box(
    [roomWidth * IN, 0.12, roomDepth * IN],
    materials.architecturalWall,
    [0, ceilingY, 0],
    { name: "Bathroom main ceiling", castShadow: false },
  );
  const ceilingExtension = box(
    [extensionWidth * IN, 0.12, extensionDepth * IN],
    materials.architecturalWall,
    [worldX(extensionStartX + extensionWidth * 0.5), ceilingY, worldZ(roomDepth + extensionDepth * 0.5)],
    { name: "Bathroom southeast ceiling", castShadow: false },
  );
  ceilingMain.userData.planCutaway = true;
  ceilingExtension.userData.planCutaway = true;
  shell.add(ceilingMain, ceilingExtension);
  root.add(shell);
  return shell;
}

function makeMainRoomMarbleBaseMolding(root, materials) {
  const molding = new THREE.Group();
  molding.name = "Bathroom main-room marble base molding";
  const projection = 0.625;
  const height = 4.5;
  const tileFinishBuildUp = TILE_FINISH_BUILDUP_FT / IN;
  const profilePoints = [
    [0, 0],
    [projection, 0],
    [projection, 3.375],
    [0.55, 3.75],
    [0.35, 4.2],
    [0, height],
  ];
  const makeProfile = () => {
    const shape = new THREE.Shape();
    shape.moveTo(profilePoints[0][0] * IN, profilePoints[0][1] * IN);
    profilePoints.slice(1).forEach(([x, y]) => shape.lineTo(x * IN, y * IN));
    shape.closePath();
    return shape;
  };
  const [roomWidth, roomDepth] = BATHROOM_DIMENSIONS_IN.mainRoom;
  const [extensionWidth, extensionDepth] = BATHROOM_DIMENSIONS_IN.southeastExtension;
  const extensionStartX = roomWidth - extensionWidth;
  const overallDepth = roomDepth + extensionDepth;
  const entryStartX = BATHROOM_DIMENSIONS_IN.entryOpening.x;
  const entryEndX = entryStartX + BATHROOM_DIMENSIONS_IN.entryOpening.width;
  const casingDryFaceX = BATHROOM_DIMENSIONS_IN.shower.width
    + BATHROOM_DIMENSIONS_IN.showerDoorway.moldingDepth;
  const runs = [
    { id: "south-west", name: "Main-room marble base — south-west", axis: "x", start: casingDryFaceX, end: entryStartX, wall: roomDepth, finishOffset: -tileFinishBuildUp },
    { id: "south-east", name: "Main-room marble base — south-east", axis: "x", start: entryEndX, end: extensionStartX, wall: roomDepth, finishOffset: -tileFinishBuildUp },
    { id: "toilet-pocket-west", name: "Main-room marble base — toilet-pocket west return", axis: "z-positive", start: roomDepth, end: overallDepth, wall: extensionStartX, finishOffset: tileFinishBuildUp },
    { id: "toilet-pocket-south", name: "Main-room marble base — toilet-pocket south", axis: "x", start: extensionStartX, end: roomWidth, wall: overallDepth, finishOffset: -tileFinishBuildUp },
    { id: "east", name: "Main-room marble base — east wall", axis: "z-negative-x", start: 18, end: overallDepth, wall: roomWidth, finishOffset: 0 },
  ];
  runs.forEach((run) => {
    const finishedWall = run.wall + run.finishOffset;
    const geometry = new THREE.ExtrudeGeometry(makeProfile(), {
      depth: (run.end - run.start) * IN,
      bevelEnabled: false,
      curveSegments: 1,
      steps: 1,
    });
    let origin;
    let position;
    if (run.axis === "x") {
      geometry.rotateY(Math.PI / 2);
      origin = { x: run.start, y: 0, z: finishedWall };
      position = [worldX(run.start), 0, worldZ(finishedWall)];
    } else if (run.axis === "z-positive") {
      origin = { x: finishedWall, y: 0, z: run.start };
      position = [worldX(finishedWall), 0, worldZ(run.start)];
    } else {
      geometry.rotateY(Math.PI);
      origin = { x: finishedWall, y: 0, z: run.end };
      position = [worldX(finishedWall), 0, worldZ(run.end)];
    }
    remapBathroomCounterStoneUv(geometry, origin);
    const mesh = new THREE.Mesh(geometry, materials.counter);
    mesh.name = run.name;
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      baseMoldingRun: true,
      runId: run.id,
      heightInches: height,
      projectionInches: projection,
      finishedWallOffsetInches: run.finishOffset,
      profilePointsInches: profilePoints.map((point) => [...point]),
      sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
      worldScaledUv: true,
    };
    molding.add(mesh);
  });
  molding.userData = {
    heightInches: height,
    projectionInches: projection,
    profileType: "stepped and chamfered marble skirting",
    profilePointsInches: profilePoints.map((point) => [...point]),
    runCount: runs.length,
    approvedRuns: runs.map(({ id, axis, start, end, wall, finishOffset }) => ({
      id,
      axis,
      start,
      end,
      substrateWall: wall,
      finishedWall: wall + finishOffset,
      finishOffset,
    })),
    reliefTileFinishBuildUpInches: tileFinishBuildUp,
    usesCounterMarble: true,
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
    worldScaledUv: true,
    noEntryThreshold: true,
    noShowerThreshold: true,
    excludesWetShower: true,
    excludesCounterWall: true,
  };
  root.add(molding);
  return molding;
}

function tileGridCuts(startInches, endInches, moduleInches, originInches = startInches) {
  const cuts = [];
  let cursor = startInches;
  let guard = 0;
  while (cursor < endInches - 1e-5 && guard < 256) {
    const moduleIndex = Math.floor((cursor - originInches + 1e-5) / moduleInches);
    const moduleStart = originInches + moduleIndex * moduleInches;
    const moduleEnd = moduleStart + moduleInches;
    const cutEnd = Math.min(endInches, moduleEnd);
    cuts.push({
      start: cursor,
      end: cutEnd,
      moduleIndex,
      uvStart: THREE.MathUtils.clamp((cursor - moduleStart) / moduleInches, 0, 1),
      uvEnd: THREE.MathUtils.clamp((cutEnd - moduleStart) / moduleInches, 0, 1),
    });
    cursor = cutEnd;
    guard += 1;
  }
  return cuts;
}

function makeDryWallTileSystem(root, materials) {
  const system = new THREE.Group();
  system.name = "Bathroom dry-wall tile system";
  const [roomWidth, roomDepth] = BATHROOM_DIMENSIONS_IN.mainRoom;
  const [extensionWidth, extensionDepth] = BATHROOM_DIMENSIONS_IN.southeastExtension;
  const showerWidth = BATHROOM_DIMENSIONS_IN.shower.width;
  const windowStartX = BATHROOM_DIMENSIONS_IN.window.x;
  const windowEndX = windowStartX + BATHROOM_DIMENSIONS_IN.window.width;
  const entryStartX = BATHROOM_DIMENSIONS_IN.entryOpening.x;
  const entryEndX = entryStartX + BATHROOM_DIMENSIONS_IN.entryOpening.width;
  const extensionStartX = roomWidth - extensionWidth;
  const overallDepth = roomDepth + extensionDepth;
  system.userData = {
    finishName: "Bathroom vertical relief wall tile",
    tileSizeCm: { width: 33, height: 100 },
    tileSizeInches: { width: TILE_WIDTH_IN, height: TILE_HEIGHT_IN },
    groutWidthCm: 0.2,
    backingDepthCm: 0.8,
    modeledReliefCm: 0.4,
    gpuReliefCm: 0.2,
    finishedBuildUpInches: TILE_FINISH_BUILDUP_FT * 12,
    orientation: "vertical",
    sourceRotationDegrees: 90,
    modeledRelief: true,
    showerExcluded: true,
    sourceAsset: "100295096_001.png",
    albedoAsset: "assets/textures/bathroom-relief-tile-albedo.png",
    pbrAssets: [
      "assets/textures/bathroom-relief-tile-height.png",
      "assets/textures/bathroom-relief-tile-normal.png",
      "assets/textures/bathroom-relief-tile-roughness.png",
      "assets/textures/bathroom-relief-tile-ao.png",
    ],
    coverageAreaSquareInches: 7680,
    excludedRegionsInches: [
      { wall: "north", x: [0, showerWidth], reason: "shower wet return" },
      { wall: "west", z: [0, roomDepth], reason: "full shower wet wall" },
      { wall: "south", x: [0, showerWidth], reason: "shower wet return" },
      { wall: "north", x: [windowStartX, windowEndX], reason: "floor-to-ceiling window opening" },
      { wall: "north", x: [windowEndX, roomWidth], reason: "reference counter-wall wood, mirror, and stone assembly" },
      { wall: "east", z: [0, overallDepth], reason: "plain plaster right wall; relief finish removed" },
      { wall: "south", x: [entryStartX, entryEndX], y: [0, 84], reason: "entry opening" },
    ],
  };

  const fields = [
    {
      id: "south-west",
      label: "South dry-wall tile field after shower return",
      axis: "x",
      start: showerWidth,
      end: entryStartX,
      constant: roomDepth,
      yStart: 0,
      yEnd: 96,
      layoutOrigin: showerWidth,
      normal: [0, 0, -1],
      rotationY: Math.PI,
      coverageInches: { wall: "south", x: [showerWidth, entryStartX], y: [0, 96] },
    },
    {
      id: "south-east",
      label: "South wall east of entry tile field",
      axis: "x",
      start: entryEndX,
      end: extensionStartX,
      constant: roomDepth,
      yStart: 0,
      yEnd: 96,
      layoutOrigin: 0,
      normal: [0, 0, -1],
      rotationY: Math.PI,
      coverageInches: { wall: "south", x: [entryEndX, extensionStartX], y: [0, 96] },
    },
    {
      id: "entry-lintel",
      label: "Entry lintel tile field",
      axis: "x",
      start: entryStartX,
      end: entryEndX,
      constant: roomDepth,
      yStart: 84,
      yEnd: 96,
      layoutOrigin: 0,
      normal: [0, 0, -1],
      rotationY: Math.PI,
      coverageInches: { wall: "south lintel", x: [entryStartX, entryEndX], y: [84, 96] },
    },
    {
      id: "southeast-return",
      label: "Southeast recess return tile field",
      axis: "z",
      start: roomDepth,
      end: overallDepth,
      constant: extensionStartX,
      yStart: 0,
      yEnd: 96,
      layoutOrigin: roomDepth,
      normal: [1, 0, 0],
      rotationY: Math.PI / 2,
      coverageInches: { wall: "southeast return", z: [roomDepth, overallDepth], y: [0, 96] },
    },
    {
      id: "southeast-south",
      label: "Southeast south wall tile field",
      axis: "x",
      start: extensionStartX,
      end: roomWidth,
      constant: overallDepth,
      yStart: 0,
      yEnd: 96,
      layoutOrigin: extensionStartX,
      normal: [0, 0, -1],
      rotationY: Math.PI,
      coverageInches: { wall: "southeast south", x: [extensionStartX, roomWidth], y: [0, 96] },
    },
  ];

  const reliefGeometryCache = new Map();
  const makeReliefGeometry = (cutWidthInches, cutHeightInches, uvBounds) => {
    const cacheKey = [
      cutWidthInches,
      cutHeightInches,
      uvBounds.u0,
      uvBounds.u1,
      uvBounds.v0,
      uvBounds.v1,
    ].map((value) => value.toFixed(5)).join(":");
    if (reliefGeometryCache.has(cacheKey)) return reliefGeometryCache.get(cacheKey);

    const widthRatio = cutWidthInches / TILE_WIDTH_IN;
    const heightRatio = cutHeightInches / TILE_HEIGHT_IN;
    const geometry = new THREE.PlaneGeometry(
      Math.max(0.01, cutWidthInches * IN - TILE_GROUT_IN * IN),
      Math.max(0.01, cutHeightInches * IN - TILE_GROUT_IN * IN),
      Math.max(4, Math.ceil(32 * widthRatio)),
      Math.max(6, Math.ceil(96 * heightRatio)),
    );
    const positions = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    let minRelief = Infinity;
    let maxRelief = -Infinity;
    for (let vertex = 0; vertex < positions.count; vertex += 1) {
      const localU = uv.getX(vertex);
      const localV = uv.getY(vertex);
      const sourceU = THREE.MathUtils.lerp(uvBounds.u0, uvBounds.u1, localU);
      const sourceV = THREE.MathUtils.lerp(uvBounds.v0, uvBounds.v1, localV);
      const phase = sourceU * 7.15
        + Math.sin(sourceV * Math.PI * 5.2) * 0.075
        + Math.sin(sourceV * Math.PI * 17.0 + sourceU * 4.0) * 0.028;
      const fraction = phase - Math.floor(phase);
      const terrace = Math.pow(1 - fraction, 0.82);
      const fineStone = Math.sin(sourceV * Math.PI * 31 + sourceU * 19) * 0.035;
      const relief = TILE_RELIEF_IN * IN * THREE.MathUtils.clamp(
        0.12 + terrace * 0.84 + fineStone,
        0.04,
        1,
      );
      positions.setZ(vertex, relief);
      uv.setXY(
        vertex,
        THREE.MathUtils.lerp(uvBounds.u0, uvBounds.u1, localU),
        THREE.MathUtils.lerp(uvBounds.v0, uvBounds.v1, localV),
      );
      minRelief = Math.min(minRelief, relief);
      maxRelief = Math.max(maxRelief, relief);
    }
    geometry.setAttribute(
      "uv1",
      new THREE.BufferAttribute(new Float32Array(uv.array), 2),
    );
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    geometry.userData = {
      uvBounds,
      physicalCutInches: [cutWidthInches, cutHeightInches],
      actualCpuReliefDepthInches: (maxRelief - minRelief) * 12,
      subdivided: true,
    };
    reliefGeometryCache.set(cacheKey, geometry);
    return geometry;
  };

  let moduleCounter = 0;
  let namedFullX = false;
  let namedFullZ = false;
  fields.forEach((fieldDefinition) => {
    const field = new THREE.Group();
    field.name = "Bathroom tile field — " + fieldDefinition.id;
    field.userData = {
      fieldId: fieldDefinition.id,
      coverageInches: fieldDefinition.coverageInches,
      axis: fieldDefinition.axis,
      layoutOriginInches: fieldDefinition.layoutOrigin,
      excludesShower: true,
      planCutaway: fieldDefinition.id === "entry-lintel",
    };
    if (fieldDefinition.id === "entry-lintel") field.userData.planCutaway = true;

    const fieldCenter = (fieldDefinition.start + fieldDefinition.end) * 0.5;
    const fieldLength = (fieldDefinition.end - fieldDefinition.start) * IN;
    const fieldHeight = (fieldDefinition.yEnd - fieldDefinition.yStart) * IN;
    const groutBacking = box(
      [fieldLength, fieldHeight, 0.008],
      materials.wallTileGrout,
      [0, 0, 0.004],
      { name: fieldDefinition.label + " recessed grout backing", castShadow: false },
    );
    groutBacking.rotation.y = 0;
    if (fieldDefinition.axis === "x") {
      field.position.set(
        worldX(fieldCenter),
        (fieldDefinition.yStart + fieldDefinition.yEnd) * 0.5 * IN,
        worldZ(fieldDefinition.constant),
      );
    } else {
      field.position.set(
        worldX(fieldDefinition.constant),
        (fieldDefinition.yStart + fieldDefinition.yEnd) * 0.5 * IN,
        worldZ(fieldCenter),
      );
    }
    field.position.x += fieldDefinition.normal[0] * 0.004;
    field.position.z += fieldDefinition.normal[2] * 0.004;
    field.rotation.y = fieldDefinition.rotationY;
    field.add(groutBacking);

    const horizontalCuts = tileGridCuts(
      fieldDefinition.start,
      fieldDefinition.end,
      TILE_WIDTH_IN,
      fieldDefinition.layoutOrigin,
    );
    const verticalCuts = tileGridCuts(
      fieldDefinition.yStart,
      fieldDefinition.yEnd,
      TILE_HEIGHT_IN,
      0,
    );
    horizontalCuts.forEach((horizontalCut) => {
      verticalCuts.forEach((verticalCut) => {
        const cutWidthInches = horizontalCut.end - horizontalCut.start;
        const cutHeightInches = verticalCut.end - verticalCut.start;
        const displayWidth = Math.max(0.01, cutWidthInches * IN - TILE_GROUT_IN * IN);
        const displayHeight = Math.max(0.01, cutHeightInches * IN - TILE_GROUT_IN * IN);
        const alongCenter = (horizontalCut.start + horizontalCut.end) * 0.5 - fieldCenter;
        const verticalCenter = (
          verticalCut.start + verticalCut.end
        ) * 0.5 - (fieldDefinition.yStart + fieldDefinition.yEnd) * 0.5;
        const module = new THREE.Group();
        module.position.set(
          fieldDefinition.axis === "x" ? alongCenter * IN : -alongCenter * IN,
          verticalCenter * IN,
          0.007,
        );
        moduleCounter += 1;
        const isFullWidth = Math.abs(cutWidthInches - TILE_WIDTH_IN) < 0.01;
        const isFullHeight = Math.abs(cutHeightInches - TILE_HEIGHT_IN) < 0.01;
        const isFull = isFullWidth && isFullHeight;
        if (isFull && fieldDefinition.axis === "x" && !namedFullX) {
          module.name = "Bathroom full 33 by 100 cm relief tile X-tangent";
          namedFullX = true;
        } else if (isFull && fieldDefinition.axis === "z" && !namedFullZ) {
          module.name = "Bathroom full 33 by 100 cm relief tile Z-tangent";
          namedFullZ = true;
        } else {
          module.name = "Bathroom vertical relief tile module " + moduleCounter;
        }
        module.userData = {
          moduleSizeCm: [33, 100],
          moduleSizeInches: [TILE_WIDTH_IN, TILE_HEIGHT_IN],
          cutSizeInches: [cutWidthInches, cutHeightInches],
          orientation: "vertical",
          fullModule: isFull,
          fieldId: fieldDefinition.id,
          uvCrop: {
            u0: horizontalCut.uvStart,
            u1: horizontalCut.uvEnd,
            v0: verticalCut.uvStart,
            v1: verticalCut.uvEnd,
          },
        };

        const backing = box(
          [displayWidth, displayHeight, TILE_BACKING_IN * IN],
          materials.wallTileEdge,
          [0, 0, TILE_BACKING_IN * IN * 0.5],
          {
            name: "Closed limestone tile backing",
            radius: Math.min(0.005, displayWidth * 0.025, displayHeight * 0.025),
            segments: 2,
          },
        );
        backing.userData.dimensionsInches = [
          cutWidthInches,
          cutHeightInches,
          TILE_BACKING_IN,
        ];
        const reliefGeometry = makeReliefGeometry(
          cutWidthInches,
          cutHeightInches,
          module.userData.uvCrop,
        );
        const relief = new THREE.Mesh(reliefGeometry, materials.wallTile);
        relief.name = "Bathroom tile physically displaced relief surface";
        relief.position.z = TILE_BACKING_IN * IN + 0.001;
        relief.castShadow = true;
        relief.receiveShadow = true;
        relief.userData = {
          actualCpuReliefDepthInches: reliefGeometry.userData.actualCpuReliefDepthInches,
          gpuReliefDepthInches: TILE_GPU_RELIEF_IN,
          sourceAsset: "100295096_001.png",
          verticalTexture: true,
          physicalCutInches: [cutWidthInches, cutHeightInches],
        };
        module.add(backing, relief);
        field.add(module);
      });
    });
    field.userData.moduleCount = horizontalCuts.length * verticalCuts.length;
    system.add(field);
  });

  system.userData.moduleCount = moduleCounter;
  system.userData.fieldCount = fields.length;
  system.userData.fullTileGeometryNames = [
    "Bathroom full 33 by 100 cm relief tile X-tangent",
    "Bathroom full 33 by 100 cm relief tile Z-tangent",
  ];
  root.add(system);
  return system;
}

function makeWindow(root, materials) {
  const group = new THREE.Group();
  group.name = "Bathroom floor-to-ceiling glass-block window";
  const windowSpec = BATHROOM_DIMENSIONS_IN.window;
  const blockSpec = BATHROOM_DIMENSIONS_IN.glassBlocks;
  const system = new THREE.Group();
  system.name = "Bathroom clear glass-block window system";
  const blockDepth = blockSpec.depth * IN;
  const blockCenterZ = worldZ(0) - 1.65 * IN;
  const openingCenterX = worldX(windowSpec.x + windowSpec.width * 0.5);

  const jointField = new THREE.Group();
  jointField.name = "Glass-block dark joint backing";
  const jointDepth = blockSpec.depth * IN;
  const jointCenterZ = blockCenterZ;
  for (let column = 0; column <= blockSpec.columns; column += 1) {
    const xInches = windowSpec.x + column * blockSpec.pitch;
    jointField.add(box(
      [blockSpec.joint * IN, windowSpec.height * IN, jointDepth],
      materials.glassBlockJoint,
      [worldX(xInches), windowSpec.height * 0.5 * IN, jointCenterZ],
      { name: `Glass-block vertical joint ${column + 1}`, radius: 0.025 * IN, castShadow: false },
    ));
  }
  for (let row = 0; row <= blockSpec.rows; row += 1) {
    const yInches = row * blockSpec.pitch;
    jointField.add(box(
      [windowSpec.width * IN, blockSpec.joint * IN, jointDepth],
      materials.glassBlockJoint,
      [openingCenterX, yInches * IN, jointCenterZ],
      { name: `Glass-block horizontal joint ${row + 1}`, radius: 0.025 * IN, castShadow: false },
    ));
  }
  jointField.add(
    box(
      [windowSpec.width * IN, 0.5 * IN, jointDepth],
      materials.glassBlockJoint,
      [openingCenterX, 0.25 * IN, jointCenterZ],
      { name: "Glass-block bottom perimeter bed", castShadow: false },
    ),
    box(
      [windowSpec.width * IN, 0.5 * IN, jointDepth],
      materials.glassBlockJoint,
      [openingCenterX, (windowSpec.height - 0.25) * IN, jointCenterZ],
      { name: "Glass-block top perimeter bed", castShadow: false },
    ),
  );
  system.add(jointField);

  const makeRoundedRingGeometry = () => {
    const outerWidth = (blockSpec.face - 0.3) * IN;
    const outerHeight = (blockSpec.face - 0.3) * IN;
    const outerRadius = blockSpec.face * 0.08 * IN;
    const innerWidth = (blockSpec.face - 1.8) * IN;
    const innerHeight = (blockSpec.face - 1.8) * IN;
    const innerRadius = blockSpec.face * 0.0414 * IN;
    const outerHalfX = outerWidth * 0.5;
    const outerHalfY = outerHeight * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-outerHalfX + outerRadius, -outerHalfY);
    shape.lineTo(outerHalfX - outerRadius, -outerHalfY);
    shape.quadraticCurveTo(outerHalfX, -outerHalfY, outerHalfX, -outerHalfY + outerRadius);
    shape.lineTo(outerHalfX, outerHalfY - outerRadius);
    shape.quadraticCurveTo(outerHalfX, outerHalfY, outerHalfX - outerRadius, outerHalfY);
    shape.lineTo(-outerHalfX + outerRadius, outerHalfY);
    shape.quadraticCurveTo(-outerHalfX, outerHalfY, -outerHalfX, outerHalfY - outerRadius);
    shape.lineTo(-outerHalfX, -outerHalfY + outerRadius);
    shape.quadraticCurveTo(-outerHalfX, -outerHalfY, -outerHalfX + outerRadius, -outerHalfY);
    const innerHalfX = innerWidth * 0.5;
    const innerHalfY = innerHeight * 0.5;
    const hole = new THREE.Path();
    hole.moveTo(-innerHalfX, -innerHalfY + innerRadius);
    hole.lineTo(-innerHalfX, innerHalfY - innerRadius);
    hole.quadraticCurveTo(-innerHalfX, innerHalfY, -innerHalfX + innerRadius, innerHalfY);
    hole.lineTo(innerHalfX - innerRadius, innerHalfY);
    hole.quadraticCurveTo(innerHalfX, innerHalfY, innerHalfX, innerHalfY - innerRadius);
    hole.lineTo(innerHalfX, -innerHalfY + innerRadius);
    hole.quadraticCurveTo(innerHalfX, -innerHalfY, innerHalfX - innerRadius, -innerHalfY);
    hole.lineTo(-innerHalfX + innerRadius, -innerHalfY);
    hole.quadraticCurveTo(-innerHalfX, -innerHalfY, -innerHalfX, -innerHalfY + innerRadius);
    shape.holes.push(hole);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16 * IN,
      bevelEnabled: false,
      curveSegments: 16,
    });
    geometry.computeVertexNormals();
    return geometry;
  };
  const rimGeometry = makeRoundedRingGeometry();
  const makeWavyCenterGeometry = (phase) => {
    const insetSize = blockSpec.face - 1.85;
    const geometry = new THREE.PlaneGeometry(insetSize * IN, insetSize * IN, 12, 12);
    const positions = geometry.attributes.position;
    for (let index = 0; index < positions.count; index += 1) {
      const x = positions.getX(index) / (insetSize * IN);
      const y = positions.getY(index) / (insetSize * IN);
      const ripple = Math.sin((x * 3.4 + y * 2.1 + phase) * Math.PI) * 0.052
        + Math.sin((x * 7.2 - y * 5.7 + phase * 1.7) * Math.PI) * 0.023;
      positions.setZ(index, ripple * IN);
    }
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.userData = { wavyReliefInches: 0.15, subdivisions: [12, 12] };
    return geometry;
  };
  const wavyGeometries = Array.from({ length: 8 }, (_, index) => (
    makeWavyCenterGeometry(index * 0.173)
  ));

  let blockCount = 0;
  let insetCount = 0;
  for (let row = 0; row < blockSpec.rows; row += 1) {
    for (let column = 0; column < blockSpec.columns; column += 1) {
      const block = new THREE.Group();
      block.name = `Clear glass block ${row + 1}.${column + 1}`;
      block.position.set(
        worldX(windowSpec.x + (column + 0.5) * blockSpec.pitch),
        ((row + 0.5) * blockSpec.pitch) * IN,
        blockCenterZ,
      );
      block.userData = { row, column, modulePitchInches: blockSpec.pitch };
      const shell = new THREE.Mesh(
        new RoundedBoxGeometry(
          blockSpec.face * IN,
          blockSpec.face * IN,
          blockDepth,
          5,
          0.42 * IN,
        ),
        materials.glassBlock,
      );
      shell.name = row === 0 && column === 0
        ? "Bathroom representative clear glass block"
        : `Clear glass-block shell ${row + 1}.${column + 1}`;
      shell.renderOrder = 2;
      shell.userData = {
        part: "glass-block-shell",
        row,
        column,
        dimensionsInches: [blockSpec.face, blockSpec.face, blockSpec.depth],
        transparent: true,
      };
      const rim = new THREE.Mesh(rimGeometry, materials.glassBlockRim);
      rim.name = row === 0 && column === 0
        ? "Bathroom representative raised glass-block rim"
        : `Raised glass-block rim ${row + 1}.${column + 1}`;
      rim.position.z = 1.475 * IN;
      rim.renderOrder = 3;
      rim.userData = { part: "raised-rim", row, column, widthInches: blockSpec.face - 0.3 };
      const inset = new THREE.Mesh(
        wavyGeometries[(row * 3 + column * 5) % wavyGeometries.length],
        materials.glassBlockRim,
      );
      inset.name = row === 0 && column === 0
        ? "Bathroom representative wavy glass-block center"
        : `Wavy glass-block center ${row + 1}.${column + 1}`;
      inset.position.z = 1.38 * IN;
      inset.renderOrder = 4;
      inset.userData = {
        part: "wavy-center",
        row,
        column,
        wavy: true,
        insetSizeInches: [blockSpec.face - 1.85, blockSpec.face - 1.85],
      };
      block.add(shell, rim, inset);
      system.add(block);
      blockCount += 1;
      insetCount += 1;
    }
  }
  system.userData = {
    columns: blockSpec.columns,
    rows: blockSpec.rows,
    blockCount,
    insetCount,
    blockSizeInches: [blockSpec.face, blockSpec.face, blockSpec.depth],
    blockFaceSizeInches: blockSpec.face,
    modulePitchInches: blockSpec.pitch,
    jointWidthInches: blockSpec.joint,
    depthInches: blockSpec.depth,
    nominalEnvelopeInches: { x: [windowSpec.x, windowSpec.x + windowSpec.width], y: [0, windowSpec.height] },
    yEnvelopeInches: [0, 96],
    planBoundsInches: { x: [windowSpec.x, windowSpec.x + windowSpec.width], z: [-3.275, -0.015] },
    openingInches: { x: [windowSpec.x, windowSpec.x + windowSpec.width], y: [0, windowSpec.height] },
    clearGlassBlocks: true,
    wavyOpticalCenters: true,
  };
  group.add(system);
  group.userData.dimensionsInches = {
    width: windowSpec.width,
    height: windowSpec.height,
    sillHeight: 0,
    blockGrid: [blockSpec.columns, blockSpec.rows],
  };
  group.userData.planPositionInches = {
    startX: windowSpec.x,
    endX: windowSpec.x + windowSpec.width,
    wall: "north",
  };
  group.userData.replacesClearSheetGlazing = true;
  root.add(group);
  return group;
}

function makeExteriorGarden(root, materials) {
  const garden = new THREE.Group();
  garden.name = "Bathroom exterior greenery";
  garden.position.z = worldZ(0) - 1.1;
  const windowCenterX = worldX(
    BATHROOM_DIMENSIONS_IN.window.x + BATHROOM_DIMENSIONS_IN.window.width * 0.5,
  );
  const backdrop = box(
    [4.4, 8.3, 0.05],
    materials.sky,
    [windowCenterX, 4.0, -1.8],
    { name: "Soft garden backdrop beyond bathroom window", castShadow: false, receiveShadow: false },
  );
  garden.add(backdrop);
  garden.add(box(
    [4.2, 0.18, 2.3],
    materials.soil,
    [windowCenterX, 0.07, -0.78],
    { name: "Exterior garden soil bed", radius: 0.04, castShadow: false },
  ));

  const random = (() => {
    let seed = 8251;
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  })();
  const tree = new THREE.Group();
  tree.name = "Bathroom exterior tree";
  const trunkBase = new THREE.Vector3(windowCenterX - 0.06, 0.14, -0.7);
  const trunkTop = new THREE.Vector3(windowCenterX + 0.12, 6.25, -0.66);
  tree.add(taperedCylinderBetween(
    trunkBase,
    trunkTop,
    0.15,
    0.055,
    materials.trunk,
    "Exterior tree tapered main trunk",
  ));
  const branches = [
    [new THREE.Vector3(windowCenterX, 2.7, -0.69), new THREE.Vector3(windowCenterX - 1.15, 4.15, -0.48), 0.082, 0.025],
    [new THREE.Vector3(windowCenterX + 0.03, 3.3, -0.68), new THREE.Vector3(windowCenterX + 1.22, 4.65, -0.51), 0.078, 0.024],
    [new THREE.Vector3(windowCenterX + 0.06, 3.75, -0.67), new THREE.Vector3(windowCenterX - 0.72, 5.58, -0.43), 0.068, 0.02],
    [new THREE.Vector3(windowCenterX + 0.08, 4.1, -0.67), new THREE.Vector3(windowCenterX + 0.78, 6.1, -0.45), 0.062, 0.018],
    [new THREE.Vector3(windowCenterX + 0.1, 4.8, -0.66), new THREE.Vector3(windowCenterX - 0.2, 7.35, -0.5), 0.056, 0.016],
    [new THREE.Vector3(windowCenterX - 1.15, 4.15, -0.48), new THREE.Vector3(windowCenterX - 1.52, 5.15, -0.16), 0.034, 0.012],
    [new THREE.Vector3(windowCenterX + 1.22, 4.65, -0.51), new THREE.Vector3(windowCenterX + 1.48, 5.55, -0.82), 0.032, 0.011],
    [new THREE.Vector3(windowCenterX - 0.72, 5.58, -0.43), new THREE.Vector3(windowCenterX - 1.08, 6.75, -0.88), 0.028, 0.01],
    [new THREE.Vector3(windowCenterX + 0.78, 6.1, -0.45), new THREE.Vector3(windowCenterX + 1.12, 7.15, -0.12), 0.026, 0.009],
  ];
  branches.forEach(([branchStart, branchEnd, baseRadius, tipRadius], index) => {
    tree.add(taperedCylinderBetween(
      branchStart,
      branchEnd,
      baseRadius,
      tipRadius,
      materials.trunk,
      `Exterior tree branch ${index + 1}`,
    ));
  });

  const crownCenters = [
    [-1.05, 5.15, -0.12], [-0.76, 6.22, -0.54], [-0.25, 7.35, -0.18],
    [0.36, 6.86, -0.68], [0.88, 6.28, -0.16], [1.08, 5.38, -0.58],
    [-0.62, 4.72, -0.72], [0.25, 5.28, -0.12], [0.76, 4.72, -0.5],
    [-0.88, 3.95, -0.25], [0.03, 4.14, -0.64], [0.92, 4.02, -0.18],
  ].map(([x, y, z]) => new THREE.Vector3(windowCenterX + x, y, z));
  const leafGeometry = new THREE.PlaneGeometry(0.34, 0.17, 4, 1);
  const leafPositions = leafGeometry.attributes.position;
  for (let vertex = 0; vertex < leafPositions.count; vertex += 1) {
    const leafX = leafPositions.getX(vertex);
    const normalizedX = leafX / 0.17;
    leafPositions.setZ(vertex, 0.026 * (1 - normalizedX * normalizedX));
  }
  leafGeometry.computeVertexNormals();
  const euler = new THREE.Euler();
  const quaternion = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  materials.foliage.forEach((material, layer) => {
    const count = 72;
    const leaves = new THREE.InstancedMesh(leafGeometry, material, count);
    leaves.name = `Exterior tree individual leaf layer ${layer + 1}`;
    leaves.castShadow = true;
    leaves.receiveShadow = true;
    for (let index = 0; index < count; index += 1) {
      const center = crownCenters[(index * 3 + layer * 5) % crownCenters.length];
      const position = new THREE.Vector3(
        center.x + (random() - 0.5) * (center.y < 2 ? 1.3 : 1.05),
        center.y + (random() - 0.5) * (center.y < 2 ? 0.62 : 0.92),
        center.z + (random() - 0.5) * 0.74 - layer * 0.055,
      );
      euler.set(
        (random() - 0.5) * 0.9,
        random() * Math.PI * 2,
        (random() - 0.5) * 1.35,
      );
      quaternion.setFromEuler(euler);
      const size = 0.62 + random() * 0.82;
      scale.set(size, size * (0.82 + random() * 0.36), size);
      matrix.compose(position, quaternion, scale);
      leaves.setMatrixAt(index, matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
    tree.add(leaves);
  });
  const shrubGeometry = new THREE.IcosahedronGeometry(0.115, 1).toNonIndexed();
  const shrubPositions = shrubGeometry.attributes.position;
  for (let vertex = 0; vertex < shrubPositions.count; vertex += 1) {
    const x = shrubPositions.getX(vertex);
    const y = shrubPositions.getY(vertex);
    const z = shrubPositions.getZ(vertex);
    const variation = 0.78 + ((vertex * 37) % 17) / 35;
    shrubPositions.setXYZ(vertex, x * variation, y * variation, z * variation);
  }
  shrubGeometry.computeVertexNormals();
  materials.foliage.slice(0, 3).forEach((material, layer) => {
    const shrubMaterial = material.clone();
    shrubMaterial.map = null;
    shrubMaterial.alphaTest = 0;
    const count = 40;
    const shrubs = new THREE.InstancedMesh(shrubGeometry, shrubMaterial, count);
    shrubs.name = `Exterior garden shrub volume layer ${layer + 1}`;
    for (let index = 0; index < count; index += 1) {
      const position = new THREE.Vector3(
        windowCenterX - 2.2 + random() * 4.4,
        0.28 + random() * 1.15,
        -0.45 - random() * 0.52,
      );
      euler.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
      quaternion.setFromEuler(euler);
      scale.set(0.62 + random() * 0.92, 0.72 + random() * 1.15, 0.62 + random() * 0.94);
      matrix.compose(position, quaternion, scale);
      shrubs.setMatrixAt(index, matrix);
    }
    shrubs.instanceMatrix.needsUpdate = true;
    shrubs.castShadow = true;
    shrubs.receiveShadow = true;
    tree.add(shrubs);
  });
  tree.userData = {
    seeded: true,
    trunkAndBranches: true,
    leafCards: 288,
    position: "north of bathroom window plane",
  };
  garden.add(tree);
  garden.userData.position = "outside north wall behind full-height window";
  garden.userData.visibleThroughWindow = true;
  garden.userData.seed = 8251;
  garden.userData.planCutaway = true;
  root.add(garden);
  return garden;
}


function makeShowerWetWallFinishSystem(shower, materials) {
  const system = new THREE.Group();
  system.name = "Bathroom two-zone shower wet-wall finish system";
  const finishDepth = SHOWER_FINISH_DEPTH_IN * IN;
  const groutDepth = SHOWER_CREAM_GROUT_DEPTH_IN * IN;
  const tileDepth = SHOWER_CREAM_TILE_DEPTH_IN * IN;
  const linerDepth = 0.15 * IN;
  const faceOffset = 0.0012;
  const showerSpec = BATHROOM_DIMENSIONS_IN.shower;
  const pocketSpec = BATHROOM_DIMENSIONS_IN.showerPocketPartition;
  const pocketFinishFaceXInches = pocketSpec.x - SHOWER_FINISH_DEPTH_IN - faceOffset / IN;
  const fields = [
    {
      id: "west",
      name: "Two-zone wet finish field — full west shower wall",
      axis: "z",
      start: 0,
      end: showerSpec.depth,
      constant: 0,
      normal: new THREE.Vector3(1, 0, 0),
      rotationY: Math.PI / 2,
      coverageInches: { wall: "west", z: [0, showerSpec.depth], y: [0, 96] },
    },
    {
      id: "north",
      name: "Two-zone wet finish field — north shower return",
      axis: "x",
      start: 0,
      end: pocketFinishFaceXInches,
      constant: 0,
      normal: new THREE.Vector3(0, 0, 1),
      rotationY: 0,
      coverageInches: { wall: "north", x: [0, pocketFinishFaceXInches], y: [0, 96] },
    },
    {
      id: "south",
      name: "Two-zone wet finish field — south shower return",
      axis: "x",
      start: 0,
      end: showerSpec.width,
      constant: showerSpec.depth,
      normal: new THREE.Vector3(0, 0, -1),
      rotationY: Math.PI,
      coverageInches: { wall: "south", x: [0, showerSpec.width], y: [0, 96] },
    },
    {
      id: "pocket",
      name: "Two-zone wet finish field — pocket partition wet face",
      axis: "z",
      start: 0,
      end: pocketSpec.length,
      constant: pocketSpec.x,
      normal: new THREE.Vector3(-1, 0, 0),
      rotationY: -Math.PI / 2,
      linerDepth: 0,
      coverageInches: { wall: "pocket-wet-face", z: [0, pocketSpec.length], y: [0, 96] },
    },
  ];
  let tileCount = 0;
  let installedModuleCount = 0;
  let boundaryClippedModuleCount = 0;
  let nominalGridCellCount = 0;
  let representativeNamed = false;
  fields.forEach((definition) => {
    const field = new THREE.Group();
    field.name = definition.name;
    const fieldCenter = (definition.start + definition.end) * 0.5;
    const fieldWidthInches = definition.end - definition.start;
    const activeLinerDepth = definition.linerDepth ?? linerDepth;
    const wallPosition = (alongCenter, yCenter) => (
      definition.axis === "x"
        ? new THREE.Vector3(worldX(alongCenter), yCenter * IN, worldZ(definition.constant))
        : new THREE.Vector3(worldX(definition.constant), yCenter * IN, worldZ(alongCenter))
    );

    const wainscotGeometry = new THREE.BoxGeometry(
      fieldWidthInches * IN,
      SHOWER_WAINSCOT_HEIGHT_IN * IN,
      finishDepth,
    );
    wainscotGeometry.rotateY(definition.rotationY);
    remapShowerCounterStoneUv(wainscotGeometry, {
      x: definition.axis === "x" ? fieldCenter : definition.constant,
      y: SHOWER_WAINSCOT_HEIGHT_IN * 0.5,
      z: definition.axis === "x" ? definition.constant : fieldCenter,
    });
    const wainscot = new THREE.Mesh(wainscotGeometry, materials.counter);
    wainscot.name = `Counter-marble shower wet-wall wainscot — ${definition.id}`;
    wainscot.position.copy(
      wallPosition(fieldCenter, SHOWER_WAINSCOT_HEIGHT_IN * 0.5).addScaledVector(
        definition.normal,
        activeLinerDepth + finishDepth * 0.5 + faceOffset,
      ),
    );
    wainscot.castShadow = true;
    wainscot.receiveShadow = true;
    wainscot.userData = {
      wetWallWainscot: true,
      fieldId: definition.id,
      lowerCoverageInches: { ...definition.coverageInches, y: [0, SHOWER_WAINSCOT_HEIGHT_IN] },
      physicalDepthInches: SHOWER_FINISH_DEPTH_IN,
      finishBreakYInches: SHOWER_WAINSCOT_HEIGHT_IN,
      sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
      worldScaledUv: true,
      flatContinuousSlab: true,
      panelJoints: false,
    };
    field.add(wainscot);

    const tileField = new THREE.Group();
    tileField.name = `Cream vertical shower tile field — ${definition.id}`;
    const groutGeometry = new THREE.BoxGeometry(
      fieldWidthInches * IN,
      (BATHROOM_DIMENSIONS_IN.ceilingHeight - SHOWER_WAINSCOT_HEIGHT_IN) * IN,
      groutDepth,
    );
    groutGeometry.rotateY(definition.rotationY);
    const groutBacking = new THREE.Mesh(groutGeometry, materials.showerCreamGrout);
    groutBacking.name = `Recessed cream shower grout backing — ${definition.id}`;
    groutBacking.position.copy(
      wallPosition(
        fieldCenter,
        (SHOWER_WAINSCOT_HEIGHT_IN + BATHROOM_DIMENSIONS_IN.ceilingHeight) * 0.5,
      ).addScaledVector(definition.normal, activeLinerDepth + groutDepth * 0.5 + faceOffset),
    );
    groutBacking.castShadow = false;
    groutBacking.receiveShadow = true;
    tileField.add(groutBacking);

    const fieldNicheAperture = definition.id === "north"
      ? { start: 9.5, end: 25.5, bottom: 43, top: 67 }
      : (definition.id === "south"
        ? { start: 12, end: 28, bottom: 43, top: 67 }
        : null);
    if (fieldNicheAperture) {
      groutBacking.visible = false;
      tileField.userData.groutBackingReplacedByApertureAwarePieces = true;
      const groutBands = [
        {
          alongStart: definition.start,
          alongEnd: definition.end,
          yStart: SHOWER_WAINSCOT_HEIGHT_IN,
          yEnd: fieldNicheAperture.bottom,
          id: "below niche",
        },
        {
          alongStart: definition.start,
          alongEnd: definition.end,
          yStart: fieldNicheAperture.top,
          yEnd: BATHROOM_DIMENSIONS_IN.ceilingHeight,
          id: "above niche",
        },
        {
          alongStart: definition.start,
          alongEnd: fieldNicheAperture.start,
          yStart: fieldNicheAperture.bottom,
          yEnd: fieldNicheAperture.top,
          id: "left of niche",
        },
        {
          alongStart: fieldNicheAperture.end,
          alongEnd: definition.end,
          yStart: fieldNicheAperture.bottom,
          yEnd: fieldNicheAperture.top,
          id: "right of niche",
        },
      ].filter((band) => band.alongEnd > band.alongStart && band.yEnd > band.yStart);
      groutBands.forEach((band) => {
        const bandGeometry = new THREE.BoxGeometry(
          (band.alongEnd - band.alongStart) * IN,
          (band.yEnd - band.yStart) * IN,
          groutDepth,
        );
        bandGeometry.rotateY(definition.rotationY);
        const bandMesh = new THREE.Mesh(bandGeometry, materials.showerCreamGrout);
        bandMesh.name = `Aperture-aware cream grout — ${definition.id} — ${band.id}`;
        bandMesh.position.copy(
          wallPosition(
            (band.alongStart + band.alongEnd) * 0.5,
            (band.yStart + band.yEnd) * 0.5,
          ).addScaledVector(definition.normal, activeLinerDepth + groutDepth * 0.5 + faceOffset),
        );
        bandMesh.receiveShadow = true;
        bandMesh.userData = {
          nicheApertureGrout: true,
          fieldId: definition.id,
          bandId: band.id,
          alongBoundsInches: [band.alongStart, band.alongEnd],
          elevationBoundsInches: [band.yStart, band.yEnd],
        };
        tileField.add(bandMesh);
      });
    }

    const horizontalFullModuleCount = Math.max(
      0,
      Math.floor(fieldWidthInches / SHOWER_CREAM_TILE_WIDTH_IN) - 1,
    );
    const horizontalEndCut = (
      fieldWidthInches - horizontalFullModuleCount * SHOWER_CREAM_TILE_WIDTH_IN
    ) * 0.5;
    const horizontalGridOrigin = definition.start + horizontalEndCut;
    const horizontalCuts = tileGridCuts(
      definition.start,
      definition.end,
      SHOWER_CREAM_TILE_WIDTH_IN,
      horizontalGridOrigin,
    );
    const verticalCuts = tileGridCuts(
      SHOWER_WAINSCOT_HEIGHT_IN,
      BATHROOM_DIMENSIONS_IN.ceilingHeight,
      SHOWER_CREAM_TILE_HEIGHT_IN,
      SHOWER_WAINSCOT_HEIGHT_IN,
    );
    let fieldInstalledModuleCount = 0;
    let fieldPhysicalPieceCount = 0;
    let fieldBoundaryClippedModuleCount = 0;
    const tilePiecesOutsideAperture = (horizontalCut, verticalCut) => {
      if (!fieldNicheAperture) {
        return [{
          start: horizontalCut.start,
          end: horizontalCut.end,
          bottom: verticalCut.start,
          top: verticalCut.end,
          role: "whole",
        }];
      }
      const intersectionStart = Math.max(horizontalCut.start, fieldNicheAperture.start);
      const intersectionEnd = Math.min(horizontalCut.end, fieldNicheAperture.end);
      const intersectionBottom = Math.max(verticalCut.start, fieldNicheAperture.bottom);
      const intersectionTop = Math.min(verticalCut.end, fieldNicheAperture.top);
      if (intersectionEnd <= intersectionStart || intersectionTop <= intersectionBottom) {
        return [{
          start: horizontalCut.start,
          end: horizontalCut.end,
          bottom: verticalCut.start,
          top: verticalCut.end,
          role: "whole",
        }];
      }
      return [
        {
          start: horizontalCut.start,
          end: horizontalCut.end,
          bottom: verticalCut.start,
          top: intersectionBottom,
          role: "below niche",
        },
        {
          start: horizontalCut.start,
          end: horizontalCut.end,
          bottom: intersectionTop,
          top: verticalCut.end,
          role: "above niche",
        },
        {
          start: horizontalCut.start,
          end: intersectionStart,
          bottom: intersectionBottom,
          top: intersectionTop,
          role: "left of niche",
        },
        {
          start: intersectionEnd,
          end: horizontalCut.end,
          bottom: intersectionBottom,
          top: intersectionTop,
          role: "right of niche",
        },
      ].filter((piece) => piece.end - piece.start > 0.001 && piece.top - piece.bottom > 0.001);
    };
    horizontalCuts.forEach((horizontalCut, columnIndex) => {
      verticalCuts.forEach((verticalCut, courseIndex) => {
        const pieces = tilePiecesOutsideAperture(horizontalCut, verticalCut);
        if (pieces.length === 0) return;
        fieldInstalledModuleCount += 1;
        const boundaryClipped = pieces.length !== 1 || pieces[0].role !== "whole";
        if (boundaryClipped) fieldBoundaryClippedModuleCount += 1;
        pieces.forEach((piece, pieceIndex) => {
          const cutWidth = piece.end - piece.start;
          const cutHeight = piece.top - piece.bottom;
          const visibleWidth = Math.max(0.05, cutWidth - SHOWER_CREAM_TILE_JOINT_IN);
          const visibleHeight = Math.max(0.05, cutHeight - SHOWER_CREAM_TILE_JOINT_IN);
          const alongCenter = (piece.start + piece.end) * 0.5;
          const yCenter = (piece.bottom + piece.top) * 0.5;
          const tileGeometry = new RoundedBoxGeometry(
            visibleWidth * IN,
            visibleHeight * IN,
            tileDepth,
            2,
            Math.min(0.02 * IN, tileDepth * 0.12),
          );
          tileGeometry.rotateY(definition.rotationY);
          const tile = new THREE.Mesh(
            tileGeometry,
            materials.showerCreamTiles[(columnIndex * 3 + courseIndex) % materials.showerCreamTiles.length],
          );
          const isRepresentative = !representativeNamed
            && piece.role === "whole"
            && Math.abs(cutWidth - SHOWER_CREAM_TILE_WIDTH_IN) < 0.001
            && Math.abs(cutHeight - SHOWER_CREAM_TILE_HEIGHT_IN) < 0.001;
          tile.name = isRepresentative
            ? "Bathroom representative cream 4 by 12 inch shower tile"
            : `Cream shower tile — ${definition.id} — ${columnIndex + 1}.${courseIndex + 1}.${pieceIndex + 1}`;
          if (isRepresentative) representativeNamed = true;
          tile.position.copy(
            wallPosition(alongCenter, yCenter).addScaledVector(
              definition.normal,
              activeLinerDepth + groutDepth + tileDepth * 0.5 + faceOffset,
            ),
          );
          tile.castShadow = true;
          tile.receiveShadow = true;
          tile.userData = {
            creamVerticalShowerTile: true,
            creamVerticalShowerTilePiece: true,
            fieldId: definition.id,
            columnIndex,
            courseIndex,
            pieceIndex,
            pieceRole: piece.role,
            nominalModuleInches: [SHOWER_CREAM_TILE_WIDTH_IN, SHOWER_CREAM_TILE_HEIGHT_IN],
            nominalCellBoundsInches: {
              along: [horizontalCut.start, horizontalCut.end],
              y: [verticalCut.start, verticalCut.end],
            },
            physicalPieceBoundsInches: {
              along: [piece.start, piece.end],
              y: [piece.bottom, piece.top],
            },
            cutSizeInches: [cutWidth, cutHeight],
            visibleSizeInches: [visibleWidth, visibleHeight],
            physicalDepthInches: SHOWER_CREAM_TILE_DEPTH_IN,
            jointWidthInches: SHOWER_CREAM_TILE_JOINT_IN,
            orientation: "vertical",
            upperFinish: true,
            boundaryClippedForNiche: boundaryClipped,
            neverCoversNicheOpening: true,
          };
          tileField.add(tile);
          fieldPhysicalPieceCount += 1;
          tileCount += 1;
        });
      });
    });
    tileField.userData = {
      fieldId: definition.id,
      upperCoverageInches: { ...definition.coverageInches, y: [SHOWER_WAINSCOT_HEIGHT_IN, 96] },
      moduleInches: [SHOWER_CREAM_TILE_WIDTH_IN, SHOWER_CREAM_TILE_HEIGHT_IN, SHOWER_CREAM_TILE_DEPTH_IN],
      jointWidthInches: SHOWER_CREAM_TILE_JOINT_IN,
      columnWidthsInches: horizontalCuts.map((cut) => cut.end - cut.start),
      centeredGridOriginInches: horizontalGridOrigin,
      balancedEndCuts: true,
      courseHeightsInches: verticalCuts.map((cut) => cut.end - cut.start),
      nominalGridCellCount: horizontalCuts.length * verticalCuts.length,
      installedModuleCount: fieldInstalledModuleCount,
      tileCount: fieldPhysicalPieceCount,
      physicalTilePieceCount: fieldPhysicalPieceCount,
      boundaryClippedModuleCount: fieldBoundaryClippedModuleCount,
      orientation: "vertical",
      nicheApertureInches: fieldNicheAperture,
      tilesPhysicallyClippedAroundNiche: Boolean(fieldNicheAperture),
      maximumNicheRevealInches: SHOWER_CREAM_TILE_JOINT_IN * 0.5,
    };
    field.add(tileField);
    field.userData = {
      fieldId: definition.id,
      coverageInches: definition.coverageInches,
      finishBreakYInches: SHOWER_WAINSCOT_HEIGHT_IN,
      lowerCoverageInches: { ...definition.coverageInches, y: [0, SHOWER_WAINSCOT_HEIGHT_IN] },
      upperCoverageInches: { ...definition.coverageInches, y: [SHOWER_WAINSCOT_HEIGHT_IN, 96] },
      wainscotCount: 1,
      nominalGridCellCount: horizontalCuts.length * verticalCuts.length,
      installedModuleCount: fieldInstalledModuleCount,
      tileCount: fieldPhysicalPieceCount,
      physicalTilePieceCount: fieldPhysicalPieceCount,
      boundaryClippedModuleCount: fieldBoundaryClippedModuleCount,
      tileModuleInches: [SHOWER_CREAM_TILE_WIDTH_IN, SHOWER_CREAM_TILE_HEIGHT_IN],
      upperTileOrientation: "vertical",
      nicheApertureInches: fieldNicheAperture,
    };
    nominalGridCellCount += horizontalCuts.length * verticalCuts.length;
    installedModuleCount += fieldInstalledModuleCount;
    boundaryClippedModuleCount += fieldBoundaryClippedModuleCount;
    system.add(field);
  });
  const totalRunInches = fields.reduce((sum, field) => sum + field.end - field.start, 0);
  system.userData = {
    finishName: "Dark breccia wainscot with warm cream vertical shower tile",
    fieldCount: fields.length,
    fieldIds: fields.map((field) => field.id),
    finishBreakYInches: SHOWER_WAINSCOT_HEIGHT_IN,
    wainscotCount: fields.length,
    wainscotPhysicalDepthInches: SHOWER_FINISH_DEPTH_IN,
    wainscotSourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
    wainscotWorldScaledUv: true,
    creamTileModuleInches: [SHOWER_CREAM_TILE_WIDTH_IN, SHOWER_CREAM_TILE_HEIGHT_IN, SHOWER_CREAM_TILE_DEPTH_IN],
    creamTileJointInches: SHOWER_CREAM_TILE_JOINT_IN,
    creamTileCount: tileCount,
    physicalCreamTilePieceCount: tileCount,
    nominalCreamTileGridCellCount: nominalGridCellCount,
    installedCreamTileModuleCount: installedModuleCount,
    nicheBoundaryClippedModuleCount: boundaryClippedModuleCount,
    creamTileOrientation: "vertical",
    referenceRichCream: true,
    creamPaletteHex: ["#b7a274", "#b9a477", "#b5a070", "#baa77a"],
    creamGroutHex: "#927d59",
    nicheAperturesInches: {
      north: { x: [9.5, 25.5], y: [43, 67] },
      south: { x: [12, 28], y: [43, 67] },
    },
    nicheAperturesUsePhysicalTileClipping: true,
    upperCourseDatumsInches: [36, 48, 60, 72, 84, 96],
    lowerMarbleAreaSquareInches: totalRunInches * SHOWER_WAINSCOT_HEIGHT_IN,
    upperCreamTileAreaSquareInches: totalRunInches * (96 - SHOWER_WAINSCOT_HEIGHT_IN),
    totalWetWallAreaSquareInches: totalRunInches * 96,
    flatWainscotNoPanelJoints: true,
    oldFourFootStonePanelsRemoved: true,
    dippedCeramicTilesRemoved: true,
  };
  shower.add(system);
  return system;
}

function makeSteppedCoveSquaredArchGeometry(doorway) {
  const profilePointsInches = [
    [0, 0],
    [0, 0.18],
    [0.22, 0.18],
    [0.22, 0.32],
    [0.55, 0.32],
    [0.72, 0.48],
    [0.9, 0.58],
    [1.08, 0.48],
    [1.25, 0.38],
    [1.42, 0.36],
    [1.59, 0.4],
    [1.76, 0.5],
    [1.92, 0.64],
    [2.08, 0.64],
    [2.08, 0.78],
    [2.28, 0.78],
    [2.28, 0.875],
    [2.5, 0.875],
    [2.5, 0],
  ];
  const arcSegments = 24;
  const southShoulderCenter = doorway.startZ + doorway.outerRadius;
  const northShoulderCenter = doorway.endZ - doorway.outerRadius;
  const makeContour = (inset) => {
    const radius = doorway.outerRadius - inset;
    const startZ = doorway.startZ + inset;
    const endZ = doorway.endZ - inset;
    const crownY = doorway.outerShoulderY + radius;
    const contour = [
      [startZ, 0],
      [startZ, doorway.outerShoulderY],
    ];
    for (let segment = 1; segment <= arcSegments; segment += 1) {
      const angle = Math.PI - (Math.PI * 0.5 * segment) / arcSegments;
      contour.push([
        southShoulderCenter + Math.cos(angle) * radius,
        doorway.outerShoulderY + Math.sin(angle) * radius,
      ]);
    }
    contour.push([northShoulderCenter, crownY]);
    for (let segment = 1; segment <= arcSegments; segment += 1) {
      const angle = Math.PI * 0.5 - (Math.PI * 0.5 * segment) / arcSegments;
      contour.push([
        northShoulderCenter + Math.cos(angle) * radius,
        doorway.outerShoulderY + Math.sin(angle) * radius,
      ]);
    }
    contour.push([endZ, 0]);
    return contour;
  };

  const positions = [];
  const uvs = [];
  const indices = [];
  const addVertex = (projection, zInches, yInches) => {
      positions.push(projection * IN, yInches * IN, zInches * IN);
      uvs.push(zInches / BATHROOM_DIMENSIONS_IN.vanityCounter.width, 0.04 + yInches / BATHROOM_DIMENSIONS_IN.vanityCounter.width);
  };
  for (let profileIndex = 0; profileIndex < profilePointsInches.length; profileIndex += 1) {
    const nextProfile = (profileIndex + 1) % profilePointsInches.length;
    const [insetA, projectionA] = profilePointsInches[profileIndex];
    const [insetB, projectionB] = profilePointsInches[nextProfile];
    const contourA = makeContour(insetA);
    const contourB = makeContour(insetB);
    const contourPointCount = contourA.length;
    const baseIndex = positions.length / 3;
    contourA.forEach(([zInches, yInches]) => addVertex(projectionA, zInches, yInches));
    contourB.forEach(([zInches, yInches]) => addVertex(projectionB, zInches, yInches));
    for (let contourIndex = 0; contourIndex < contourPointCount - 1; contourIndex += 1) {
      const a = baseIndex + contourIndex;
      const b = baseIndex + contourPointCount + contourIndex;
      const c = baseIndex + contourPointCount + contourIndex + 1;
      const d = baseIndex + contourIndex + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const capProfile = profilePointsInches.map(([inset, projection]) => (
    new THREE.Vector2(projection, inset)
  ));
  const capTriangles = THREE.ShapeUtils.triangulateShape(capProfile, []);
  const southCapBase = positions.length / 3;
  profilePointsInches.forEach(([inset, projection]) => {
    addVertex(projection, doorway.startZ + inset, 0);
  });
  const northCapBase = positions.length / 3;
  profilePointsInches.forEach(([inset, projection]) => {
    addVertex(projection, doorway.endZ - inset, 0);
  });
  capTriangles.forEach(([a, b, c]) => {
    indices.push(southCapBase + a, southCapBase + c, southCapBase + b);
    indices.push(northCapBase + a, northCapBase + b, northCapBase + c);
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.userData = {
    profilePointsInches: profilePointsInches.map((point) => [...point]),
    customProfiledBufferGeometry: true,
    trueCove: true,
    raisedInnerBead: true,
    steppedReturns: true,
    hardProfileCreases: true,
    explicitInnerAndOuterReturns: true,
    watertightSweep: true,
    pathArcSegments: arcSegments,
    stoneUv: {
      worldScaled: true,
      inchesPerUv: BATHROOM_DIMENSIONS_IN.vanityCounter.width,
      sharedCounterStoneAtlas: true,
    },
  };
  return geometry;
}

function makeShower(root, materials) {
  const shower = new THREE.Group();
  shower.name = "Bathroom curbless shower";
  const showerSpec = BATHROOM_DIMENSIONS_IN.shower;
  const centerX = (worldX(showerSpec.x) + worldX(showerSpec.x + showerSpec.width)) * 0.5;
  const centerZ = (worldZ(showerSpec.z) + worldZ(showerSpec.z + showerSpec.depth)) * 0.5;
  const width = showerSpec.width * IN;
  const depth = showerSpec.depth * IN;
  const showerHeight = BATHROOM_DIMENSIONS_IN.ceilingHeight * IN;
  const stoneLinerDepth = 0.15 * IN;
  const northLinerWidth = BATHROOM_DIMENSIONS_IN.showerPocketPartition.x * IN;
  shower.add(
    box(
      [stoneLinerDepth, showerHeight, depth],
      materials.showerCreamGrout,
      [worldX(showerSpec.x) + stoneLinerDepth * 0.5, showerHeight * 0.5, centerZ],
      { name: "Shower west waterproof stone liner", castShadow: false },
    ),
  );
  const makeApertureAwareEndWallLiner = ({ id, wallZ, wallWidth, apertureStart, apertureEnd }) => {
    const group = new THREE.Group();
    group.name = `Shower ${id} waterproof liner with niche aperture`;
    const bands = [
      { x0: 0, x1: wallWidth, y0: 0, y1: 43, label: "below niche" },
      { x0: 0, x1: wallWidth, y0: 67, y1: 96, label: "above niche" },
      { x0: 0, x1: apertureStart, y0: 43, y1: 67, label: "left of niche" },
      { x0: apertureEnd, x1: wallWidth, y0: 43, y1: 67, label: "right of niche" },
    ].filter((band) => band.x1 > band.x0 && band.y1 > band.y0);
    bands.forEach((band) => {
      const segment = box(
        [(band.x1 - band.x0) * IN, (band.y1 - band.y0) * IN, stoneLinerDepth],
        materials.showerCreamGrout,
        [
          worldX((band.x0 + band.x1) * 0.5),
          (band.y0 + band.y1) * 0.5 * IN,
          worldZ(wallZ) + (id === "north" ? 1 : -1) * stoneLinerDepth * 0.5,
        ],
        { name: `Shower ${id} waterproof liner — ${band.label}`, castShadow: false },
      );
      segment.userData = {
        nicheApertureLiner: true,
        fieldId: id,
        planBoundsInches: { x: [band.x0, band.x1], z: [wallZ, wallZ] },
        elevationBoundsInches: { y: [band.y0, band.y1] },
      };
      group.add(segment);
    });
    group.userData = {
      nicheApertureInches: { x: [apertureStart, apertureEnd], y: [43, 67] },
      physicallyNotchedForNiche: true,
      segmentCount: bands.length,
    };
    shower.add(group);
    return group;
  };
  makeApertureAwareEndWallLiner({
    id: "north",
    wallZ: showerSpec.z,
    wallWidth: BATHROOM_DIMENSIONS_IN.showerPocketPartition.x,
    apertureStart: 9.5,
    apertureEnd: 25.5,
  });
  makeApertureAwareEndWallLiner({
    id: "south",
    wallZ: showerSpec.z + showerSpec.depth,
    wallWidth: showerSpec.width,
    apertureStart: 12,
    apertureEnd: 28,
  });
  const wetWallFinishes = makeShowerWetWallFinishSystem(shower, materials);

  const showerInteriorFeatures = new THREE.Group();
  showerInteriorFeatures.name = "Bathroom shower marble niches and solid prism bench";
  const nicheSpecs = [
    {
      id: "north",
      wall: "north non-fixture wall",
      centerX: 17.5,
      wallZ: 0,
      boundsX: [9.5, 25.5],
      normalZ: 1,
    },
    {
      id: "south",
      wall: "south doorway-side fixture wall",
      centerX: 20,
      wallZ: showerSpec.depth,
      boundsX: [12, 28],
      normalZ: -1,
    },
  ];
  const nicheBottom = 43;
  const nicheTop = 67;
  const nicheWidth = 16;
  const nicheHeight = nicheTop - nicheBottom;
  const nicheRecess = 3.5;
  const nicheFrame = 1;
  const nicheShelfY = 55;
  const makeNiche = (spec) => {
    const niche = new THREE.Group();
    niche.name = `Recessed counter-marble shower niche — ${spec.id}`;
    const insideWidth = nicheWidth - nicheFrame * 2;
    const backZ = spec.wallZ - spec.normalZ * nicheRecess;
    const faceZ = spec.wallZ + spec.normalZ * 0.66;
    const depthCenterZ = (backZ + faceZ) * 0.5;
    const depth = Math.abs(faceZ - backZ);
    const backGeometry = new THREE.BoxGeometry(
      insideWidth * IN,
      (nicheHeight - nicheFrame * 2) * IN,
      0.5 * IN,
    );
    remapShowerEndWallNicheStoneUv(backGeometry, {
      x: spec.centerX,
      y: (nicheBottom + nicheTop) * 0.5,
      z: backZ,
    });
    const back = new THREE.Mesh(backGeometry, materials.counter);
    back.name = `Counter-marble shower niche back — ${spec.id}`;
    back.position.set(
      worldX(spec.centerX),
      (nicheBottom + nicheTop) * 0.5 * IN,
      worldZ(backZ),
    );
    back.castShadow = true;
    back.receiveShadow = true;
    niche.add(back);
    const addLiner = (name, size, position) => {
      const geometry = new THREE.BoxGeometry(...size.map((value) => value * IN));
      remapShowerEndWallNicheStoneUv(geometry, { x: position[0], y: position[1], z: position[2] });
      const mesh = new THREE.Mesh(geometry, materials.counter);
      mesh.name = `${name} — ${spec.id}`;
      mesh.position.set(worldX(position[0]), position[1] * IN, worldZ(position[2]));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      niche.add(mesh);
      return mesh;
    };
    addLiner(
      "Counter-marble shower niche left return",
      [nicheFrame, nicheHeight, depth],
      [spec.boundsX[0] + nicheFrame * 0.5, (nicheBottom + nicheTop) * 0.5, depthCenterZ],
    );
    addLiner(
      "Counter-marble shower niche right return",
      [nicheFrame, nicheHeight, depth],
      [spec.boundsX[1] - nicheFrame * 0.5, (nicheBottom + nicheTop) * 0.5, depthCenterZ],
    );
    addLiner(
      "Counter-marble shower niche bottom return",
      [insideWidth, nicheFrame, depth],
      [spec.centerX, nicheBottom + nicheFrame * 0.5, depthCenterZ],
    );
    addLiner(
      "Counter-marble shower niche top return",
      [insideWidth, nicheFrame, depth],
      [spec.centerX, nicheTop - nicheFrame * 0.5, depthCenterZ],
    );
    const shelf = addLiner(
      "Counter-marble shower niche shelf",
      [insideWidth, 0.75, depth],
      [spec.centerX, nicheShelfY, depthCenterZ],
    );
    shelf.userData.nicheShelf = true;
    niche.userData = {
      nicheId: spec.id,
      wall: spec.wall,
      outerBoundsInches: { x: spec.boundsX, y: [nicheBottom, nicheTop] },
      dimensionsInches: [nicheWidth, nicheHeight, nicheRecess],
      centerInches: [spec.centerX, (nicheBottom + nicheTop) * 0.5, spec.wallZ],
      recessDepthInches: nicheRecess,
      frameWidthInches: nicheFrame,
      shelfYInches: nicheShelfY,
      compartmentCount: 2,
      counterMarbleLined: true,
      physicallyRecessed: true,
      sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
      worldScaledUv: true,
    };
    showerInteriorFeatures.add(niche);
  };
  nicheSpecs.forEach(makeNiche);

  const benchCenterXInches = 17.5;
  const benchGeometry = new THREE.BoxGeometry(22 * IN, 17 * IN, 15 * IN);
  remapShowerEndWallNicheStoneUv(benchGeometry, { x: benchCenterXInches, y: 8.5, z: 8.15 });
  const bench = new THREE.Mesh(benchGeometry, materials.counter);
  bench.name = "Solid counter-marble elongated rectangular-prism shower bench";
  bench.position.set(worldX(benchCenterXInches), 8.5 * IN, worldZ(8.15));
  bench.castShadow = true;
  bench.receiveShadow = true;
  bench.userData = {
    dimensionsInches: [22, 17, 15],
    planBoundsInches: { x: [6.5, 28.5], z: [0.65, 15.65] },
    elevationBoundsInches: { y: [0, 17] },
    wall: "north non-fixture wall",
    geometryType: "solid rectangular prism",
    elongatedCube: true,
    pedestalOrBenchShape: false,
    solidMarble: true,
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
    worldScaledUv: true,
  };
  showerInteriorFeatures.add(bench);
  showerInteriorFeatures.userData = {
    nicheCount: 2,
    nicheIds: ["north", "south"],
    nicheDimensionsInches: [16, 24, 3.5],
    nicheShelfYInches: 55,
    benchDimensionsInches: [22, 17, 15],
    benchWall: "north non-fixture wall",
    fixtureWall: "south doorway-side wall",
    usesCounterMarble: true,
  };
  shower.add(showerInteriorFeatures);

  const showerFloor = box(
    [width, 0.003, depth],
    materials.showerFloorWet,
    [centerX, 0.0165, centerZ],
    { name: "Curbless shower floor", radius: 0.002, castShadow: false },
  );
  showerFloor.userData.dimensionsInches = [showerSpec.width, showerSpec.depth];
  showerFloor.userData.riseInches = 0;
  showerFloor.userData.isCurbless = true;
  shower.add(showerFloor);
  const slopeGeometry = new THREE.PlaneGeometry(width, depth, 1, 12);
  slopeGeometry.rotateX(-Math.PI / 2);
  const slopePositions = slopeGeometry.attributes.position;
  const drainStationZInches = 20;
  for (let index = 0; index < slopePositions.count; index += 1) {
    const localZ = slopePositions.getZ(index);
    const northToSouth = THREE.MathUtils.clamp(localZ / depth + 0.5, 0, 1);
    const drainFall = Math.abs(northToSouth - drainStationZInches / showerSpec.depth);
    slopePositions.setY(index, 0.0195 + drainFall * 0.008);
  }
  slopeGeometry.computeVertexNormals();
  const slopedSurface = new THREE.Mesh(slopeGeometry, materials.showerFloorWet);
  slopedSurface.name = "Subtly sloped continuous shower wet surface";
  slopedSurface.position.set(centerX, 0, centerZ);
  slopedSurface.receiveShadow = true;
  shower.add(slopedSurface);

  const drainZ = worldZ(drainStationZInches);
  const drainBody = box(
    [18 * IN, 0.008, 0.68 * IN],
    materials.drain,
    [centerX, 0.0185, drainZ],
    { name: "Shower recessed linear drain body", radius: 0.006, castShadow: false },
  );
  shower.add(drainBody);
  drainBody.userData = {
    stationZInches: drainStationZInches,
    clearOfNorthBench: true,
  };
  shower.add(
    box([17.8 * IN, 0.004, 0.024], materials.metal, [centerX, 0.022, drainZ - 0.027], { name: "Shower linear drain north trim", radius: 0.002, castShadow: false }),
    box([17.8 * IN, 0.004, 0.024], materials.metal, [centerX, 0.022, drainZ + 0.027], { name: "Shower linear drain south trim", radius: 0.002, castShadow: false }),
    box([0.024, 0.004, 0.62 * IN], materials.metal, [centerX - 8.83 * IN, 0.022, drainZ], { name: "Shower linear drain west trim", radius: 0.002, castShadow: false }),
    box([0.024, 0.004, 0.62 * IN], materials.metal, [centerX + 8.83 * IN, 0.022, drainZ], { name: "Shower linear drain east trim", radius: 0.002, castShadow: false }),
  );

  const pocketSpec = BATHROOM_DIMENSIONS_IN.showerPocketPartition;
  const doorSpec = BATHROOM_DIMENSIONS_IN.showerPocketDoor;
  const doorwaySpec = BATHROOM_DIMENSIONS_IN.showerDoorway;
  const outerShoulderRadius = doorwaySpec.innerShoulderRadius + doorwaySpec.moldingWidth;
  const southShoulderCenter = outerShoulderRadius;
  const northShoulderCenter = doorwaySpec.width - outerShoulderRadius;
  const doorway = Object.freeze({
    bayStartZ: doorwaySpec.bayZ,
    bayEndZ: doorwaySpec.bayZ + doorwaySpec.bayWidth,
    bayWidth: doorwaySpec.bayWidth,
    startZ: doorwaySpec.z,
    endZ: doorwaySpec.z + doorwaySpec.width,
    width: doorwaySpec.width,
    centerZ: doorwaySpec.z + doorwaySpec.width * 0.5,
    bayCenterZ: doorwaySpec.bayZ + doorwaySpec.bayWidth * 0.5,
    bayMargin: (doorwaySpec.bayWidth - doorwaySpec.width) * 0.5,
    outerCrownY: doorwaySpec.outerCrownHeight,
    outerShoulderY: doorwaySpec.innerShoulderHeight,
    outerRadius: outerShoulderRadius,
    innerStartZ: doorwaySpec.z + doorwaySpec.moldingWidth,
    innerEndZ: doorwaySpec.z + doorwaySpec.width - doorwaySpec.moldingWidth,
    innerCrownY: doorwaySpec.innerCrownHeight,
    innerShoulderY: doorwaySpec.innerShoulderHeight,
    innerRadius: doorwaySpec.innerShoulderRadius,
    moldingWidth: doorwaySpec.moldingWidth,
    moldingDepth: doorwaySpec.moldingDepth,
    southShoulderCenter,
    northShoulderCenter,
  });
  const moldingGeometry = makeSteppedCoveSquaredArchGeometry(doorway);
  const doorwayMolding = new THREE.Mesh(moldingGeometry, materials.counter);
  doorwayMolding.name = "Counter-marble squared-arch shower doorway molding";
  const showerFrontX = showerSpec.x + showerSpec.width;
  const pocketDrySkinStartX = pocketSpec.x + pocketSpec.width - 0.75;
  const pocketWetSkinEndX = pocketSpec.x + 0.75;
  doorwayMolding.position.set(worldX(showerFrontX), 0, NORTH_Z);
  doorwayMolding.castShadow = true;
  doorwayMolding.receiveShadow = true;
  doorwayMolding.userData = {
    finish: "deep brown-black and warm-gray reference breccia v2",
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
    planBoundsInches: { x: [showerFrontX, showerFrontX + doorway.moldingDepth], z: [doorway.startZ, doorway.endZ] },
    centeredWithinRegionInches: [doorway.bayStartZ, doorway.bayEndZ],
    centerZInches: doorway.centerZ,
    equalBayMarginsInches: doorway.bayMargin,
    elevationBoundsInches: { y: [0, doorway.outerCrownY] },
    outerProfile: {
      widthInches: doorway.width,
      edgeTopInches: doorway.outerShoulderY,
      crownTopInches: doorway.outerCrownY,
      shoulderRadiusInches: doorway.outerRadius,
    },
    innerClearOpening: {
      widthInches: doorwaySpec.innerWidth,
      boundsZInches: [doorway.innerStartZ, doorway.innerEndZ],
      edgeTopInches: doorway.innerShoulderY,
      crownTopInches: doorway.innerCrownY,
      shoulderRadiusInches: doorway.innerRadius,
    },
    moldingWidthInches: doorway.moldingWidth,
    moldingDepthInches: doorway.moldingDepth,
    profileType: "ornate stepped and coved architrave",
    profilePointsInches: moldingGeometry.userData.profilePointsInches,
    profileStepCount: 3,
    coveCount: 1,
    raisedInnerBead: true,
    trueCove: true,
    customProfiledBufferGeometry: true,
    artifactFreeApertureEdge: true,
    profiled: true,
    physicallyProfiled: true,
    noSill: true,
    drySideOnly: true,
    physicallyModeled: true,
    worldScaledUv: true,
  };
  shower.add(doorwayMolding);

  // Separate wet- and dry-side shells preserve the full-height pocket cavity;
  // a solid arched infill would stop the shaped leaf from retracting.
  const substrateInnerNorthU = doorway.bayEndZ - doorway.innerStartZ;
  const substrateInnerSouthU = doorway.bayEndZ - doorway.innerEndZ;
  const substrateNorthShoulderU = substrateInnerNorthU - doorway.innerRadius;
  const substrateSouthShoulderU = substrateInnerSouthU + doorway.innerRadius;
  const doorwaySubstrateShape = new THREE.Shape();
  doorwaySubstrateShape.moveTo(0, 0);
  doorwaySubstrateShape.lineTo(0, pocketSpec.height * IN);
  doorwaySubstrateShape.lineTo(doorway.bayWidth * IN, pocketSpec.height * IN);
  doorwaySubstrateShape.lineTo(doorway.bayWidth * IN, 0);
  doorwaySubstrateShape.lineTo(substrateInnerNorthU * IN, 0);
  doorwaySubstrateShape.lineTo(
    substrateInnerNorthU * IN,
    doorway.innerShoulderY * IN,
  );
  doorwaySubstrateShape.absarc(
    substrateNorthShoulderU * IN,
    doorway.innerShoulderY * IN,
    doorway.innerRadius * IN,
    0,
    Math.PI / 2,
    false,
  );
  doorwaySubstrateShape.lineTo(substrateSouthShoulderU * IN, doorway.innerCrownY * IN);
  doorwaySubstrateShape.absarc(
    substrateSouthShoulderU * IN,
    doorway.innerShoulderY * IN,
    doorway.innerRadius * IN,
    Math.PI / 2,
    Math.PI,
    false,
  );
  doorwaySubstrateShape.lineTo(substrateInnerSouthU * IN, 0);
  doorwaySubstrateShape.closePath();
  const dryDoorwaySubstrateShape = new THREE.Shape();
  dryDoorwaySubstrateShape.moveTo(0, 0);
  dryDoorwaySubstrateShape.lineTo(0, pocketSpec.height * IN);
  dryDoorwaySubstrateShape.lineTo(doorway.bayWidth * IN, pocketSpec.height * IN);
  dryDoorwaySubstrateShape.lineTo(doorway.bayWidth * IN, SHOWER_WAINSCOT_HEIGHT_IN * IN);
  dryDoorwaySubstrateShape.lineTo(
    (doorway.bayEndZ - doorway.startZ) * IN,
    SHOWER_WAINSCOT_HEIGHT_IN * IN,
  );
  dryDoorwaySubstrateShape.lineTo((doorway.bayEndZ - doorway.startZ) * IN, 0);
  dryDoorwaySubstrateShape.lineTo(substrateInnerNorthU * IN, 0);
  dryDoorwaySubstrateShape.lineTo(
    substrateInnerNorthU * IN,
    doorway.innerShoulderY * IN,
  );
  dryDoorwaySubstrateShape.absarc(
    substrateNorthShoulderU * IN,
    doorway.innerShoulderY * IN,
    doorway.innerRadius * IN,
    0,
    Math.PI / 2,
    false,
  );
  dryDoorwaySubstrateShape.lineTo(substrateSouthShoulderU * IN, doorway.innerCrownY * IN);
  dryDoorwaySubstrateShape.absarc(
    substrateSouthShoulderU * IN,
    doorway.innerShoulderY * IN,
    doorway.innerRadius * IN,
    Math.PI / 2,
    Math.PI,
    false,
  );
  dryDoorwaySubstrateShape.lineTo(substrateInnerSouthU * IN, 0);
  dryDoorwaySubstrateShape.closePath();
  const makeDoorwaySubstrateSkin = (
    name,
    material,
    startXInches,
    substrateShape = doorwaySubstrateShape,
  ) => {
    const geometry = new THREE.ExtrudeGeometry(substrateShape, {
      depth: 0.75 * IN,
      bevelEnabled: false,
      curveSegments: 28,
    });
    geometry.rotateY(Math.PI / 2);
    const skin = new THREE.Mesh(geometry, material);
    skin.name = name;
    skin.position.set(worldX(startXInches), 0, worldZ(doorway.bayEndZ));
    skin.castShadow = true;
    skin.receiveShadow = true;
    skin.userData = {
      thicknessInches: 0.75,
      planBoundsInches: {
        x: [startXInches, startXInches + 0.75],
        z: [doorway.bayStartZ, doorway.bayEndZ],
      },
      elevationBoundsInches: { y: [0, pocketSpec.height] },
      innerClearOpening: doorwayMolding.userData.innerClearOpening,
      squaredArchSubstrate: true,
    };
    return skin;
  };
  const doorwaySubstrate = new THREE.Group();
  doorwaySubstrate.name = "Bathroom squared-arch shower doorway separated substrate skins";
  const wetDoorwaySkin = makeDoorwaySubstrateSkin(
    "Squared-arch shower doorway wet-side substrate skin",
    materials.showerCreamGrout,
    pocketSpec.x,
  );
  wetDoorwaySkin.userData.twoZoneFinishBacking = true;
  doorwaySubstrate.add(
    wetDoorwaySkin,
    makeDoorwaySubstrateSkin(
      "Squared-arch shower doorway dry-side substrate skin",
      materials.plaster,
      pocketDrySkinStartX,
      dryDoorwaySubstrateShape,
    ),
  );
  const dryDoorwaySkin = doorwaySubstrate.getObjectByName(
    "Squared-arch shower doorway dry-side substrate skin",
  );
  dryDoorwaySkin.userData.lowerPocketSideNotchInches = {
    x: [pocketDrySkinStartX, showerFrontX],
    y: [0, SHOWER_WAINSCOT_HEIGHT_IN],
    z: [doorway.bayStartZ, doorway.startZ],
  };
  dryDoorwaySkin.userData.notchedForMarbleWainscotExtension = doorway.startZ > doorway.bayStartZ;
  dryDoorwaySkin.userData.wainscotAbutsCasingAtPocketMouth = doorway.startZ === doorway.bayStartZ;
  doorwaySubstrate.userData = {
    planBoundsInches: { x: [pocketSpec.x, showerFrontX], z: [doorway.bayStartZ, doorway.bayEndZ] },
    clearPocketCavityInches: [pocketWetSkinEndX, pocketDrySkinStartX],
    cavityWidthInches: 3,
    separatedSkins: true,
    solidCore: false,
    openingProfile: "flat-crowned squared arch",
    frontHalfRegionInches: [doorway.bayStartZ, doorway.bayEndZ],
    framedDoorwayBoundsZInches: [doorway.startZ, doorway.endZ],
    equalSideMarginsInches: doorway.bayMargin,
    centeredDoorway: true,
    noSill: true,
    drySkinNotchedForMarbleWainscotExtension: doorway.startZ > doorway.bayStartZ,
    wainscotAbutsCasingAtPocketMouth: doorway.startZ === doorway.bayStartZ,
  };
  shower.add(doorwaySubstrate);

  const doorwayWetFinish = new THREE.Group();
  doorwayWetFinish.name = "Two-zone wet finish — squared-arch doorway fascia";
  const doorwayWetFaceX = pocketSpec.x - SHOWER_FINISH_DEPTH_IN - 0.0012 / IN;
  const makeDoorwayFasciaShape = (includeLowerBand) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, includeLowerBand ? 0 : SHOWER_WAINSCOT_HEIGHT_IN * IN);
    shape.lineTo(0, pocketSpec.height * IN);
    shape.lineTo(doorway.bayWidth * IN, pocketSpec.height * IN);
    shape.lineTo(doorway.bayWidth * IN, includeLowerBand ? 0 : SHOWER_WAINSCOT_HEIGHT_IN * IN);
    if (includeLowerBand) {
      shape.lineTo((doorway.bayEndZ - doorway.innerEndZ) * IN, 0);
    } else {
      shape.lineTo((doorway.bayEndZ - doorway.innerEndZ) * IN, SHOWER_WAINSCOT_HEIGHT_IN * IN);
    }
    shape.lineTo(
      (doorway.bayEndZ - doorway.innerEndZ) * IN,
      doorway.innerShoulderY * IN,
    );
    shape.absarc(
      (doorway.bayEndZ - doorway.northShoulderCenter) * IN,
      doorway.innerShoulderY * IN,
      doorway.innerRadius * IN,
      0,
      Math.PI / 2,
      false,
    );
    shape.lineTo(
      (doorway.bayEndZ - doorway.southShoulderCenter) * IN,
      doorway.innerCrownY * IN,
    );
    shape.absarc(
      (doorway.bayEndZ - doorway.southShoulderCenter) * IN,
      doorway.innerShoulderY * IN,
      doorway.innerRadius * IN,
      Math.PI / 2,
      Math.PI,
      false,
    );
    shape.lineTo(
      (doorway.bayEndZ - doorway.innerStartZ) * IN,
      includeLowerBand ? 0 : SHOWER_WAINSCOT_HEIGHT_IN * IN,
    );
    shape.closePath();
    return shape;
  };
  const fasciaGroutGeometry = new THREE.ExtrudeGeometry(
    makeDoorwayFasciaShape(false),
    {
      depth: SHOWER_CREAM_GROUT_DEPTH_IN * IN,
      bevelEnabled: false,
      curveSegments: 28,
    },
  );
  fasciaGroutGeometry.rotateY(Math.PI / 2);
  const fasciaGrout = new THREE.Mesh(fasciaGroutGeometry, materials.showerCreamGrout);
  fasciaGrout.name = "Recessed cream shower grout backing — doorway fascia";
  fasciaGrout.position.set(
    worldX(pocketSpec.x - SHOWER_CREAM_GROUT_DEPTH_IN - 0.0012 / IN),
    0,
    worldZ(doorway.bayEndZ),
  );
  fasciaGrout.castShadow = false;
  fasciaGrout.receiveShadow = true;
  fasciaGrout.userData = {
    doorwayFasciaGroutBacking: true,
    elevationBoundsInches: { y: [SHOWER_WAINSCOT_HEIGHT_IN, pocketSpec.height] },
    clippedAroundClearSquaredArch: true,
  };
  doorwayWetFinish.add(fasciaGrout);
  const makeDoorwayFasciaMarble = (startZ, endZ, id) => {
    const length = endZ - startZ;
    const geometry = new THREE.BoxGeometry(
      SHOWER_FINISH_DEPTH_IN * IN,
      SHOWER_WAINSCOT_HEIGHT_IN * IN,
      length * IN,
    );
    remapShowerCounterStoneUv(geometry, {
      x: doorwayWetFaceX + SHOWER_FINISH_DEPTH_IN * 0.5,
      y: SHOWER_WAINSCOT_HEIGHT_IN * 0.5,
      z: (startZ + endZ) * 0.5,
    });
    const slab = new THREE.Mesh(geometry, materials.counter);
    slab.name = `Counter-marble shower wet doorway fascia — ${id}`;
    slab.position.set(
      worldX(doorwayWetFaceX + SHOWER_FINISH_DEPTH_IN * 0.5),
      SHOWER_WAINSCOT_HEIGHT_IN * 0.5 * IN,
      worldZ((startZ + endZ) * 0.5),
    );
    slab.castShadow = true;
    slab.receiveShadow = true;
    slab.userData = {
      wetDoorwayFasciaWainscot: true,
      segmentId: id,
      planBoundsInches: { x: [doorwayWetFaceX, pocketSpec.x], z: [startZ, endZ] },
      elevationBoundsInches: { y: [0, SHOWER_WAINSCOT_HEIGHT_IN] },
      sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
      worldScaledUv: true,
      flatContinuousSlab: true,
    };
    return slab;
  };
  doorwayWetFinish.add(
    makeDoorwayFasciaMarble(doorway.bayStartZ, doorway.innerStartZ, "pocket-side jamb"),
    makeDoorwayFasciaMarble(doorway.innerEndZ, doorway.bayEndZ, "closure-side jamb"),
  );
  const makeApertureReturn = (startX, endX, zInches, id) => {
    const depthX = endX - startX;
    const lowerGeometry = new THREE.BoxGeometry(
      depthX * IN,
      SHOWER_WAINSCOT_HEIGHT_IN * IN,
      SHOWER_FINISH_DEPTH_IN * IN,
    );
    remapShowerCounterStoneUv(lowerGeometry, {
      x: (startX + endX) * 0.5,
      y: SHOWER_WAINSCOT_HEIGHT_IN * 0.5,
      z: zInches,
    });
    const lower = new THREE.Mesh(lowerGeometry, materials.counter);
    lower.name = `Counter-marble shower doorway aperture return — ${id}`;
    lower.position.set(
      worldX((startX + endX) * 0.5),
      SHOWER_WAINSCOT_HEIGHT_IN * 0.5 * IN,
      worldZ(zInches),
    );
    lower.castShadow = true;
    lower.receiveShadow = true;
    lower.userData = {
      doorwayApertureReturn: true,
      finishZone: "lower marble",
      segmentId: id,
      elevationBoundsInches: { y: [0, SHOWER_WAINSCOT_HEIGHT_IN] },
      preservesPocketCavity: true,
    };
    const upper = box(
      [
        depthX * IN,
        (doorway.innerShoulderY - SHOWER_WAINSCOT_HEIGHT_IN) * IN,
        SHOWER_CREAM_TILE_DEPTH_IN * IN,
      ],
      materials.showerCreamTileEdge,
      [
        worldX((startX + endX) * 0.5),
        (SHOWER_WAINSCOT_HEIGHT_IN + doorway.innerShoulderY) * 0.5 * IN,
        worldZ(zInches),
      ],
      { name: `Cream shower tile doorway aperture return — ${id}`, radius: 0.006 * IN },
    );
    upper.userData = {
      doorwayApertureReturn: true,
      finishZone: "upper cream tile edge",
      segmentId: id,
      elevationBoundsInches: { y: [SHOWER_WAINSCOT_HEIGHT_IN, doorway.innerShoulderY] },
      preservesPocketCavity: true,
    };
    return [lower, upper];
  };
  doorwayWetFinish.add(
    ...makeApertureReturn(pocketSpec.x, pocketWetSkinEndX, doorway.innerStartZ, "pocket-side straight jamb"),
    ...makeApertureReturn(pocketSpec.x, pocketWetSkinEndX, doorway.innerEndZ, "closure-side straight jamb"),
  );

  const archReturnPath = [];
  archReturnPath.push([doorway.innerStartZ, doorway.innerShoulderY]);
  for (let index = 1; index <= 18; index += 1) {
    const angle = (index / 18) * Math.PI * 0.5;
    archReturnPath.push([
      doorway.southShoulderCenter - Math.cos(angle) * doorway.innerRadius,
      doorway.innerShoulderY + Math.sin(angle) * doorway.innerRadius,
    ]);
  }
  archReturnPath.push([doorway.northShoulderCenter, doorway.innerCrownY]);
  for (let index = 1; index <= 18; index += 1) {
    const angle = (index / 18) * Math.PI * 0.5;
    archReturnPath.push([
      doorway.northShoulderCenter + Math.sin(angle) * doorway.innerRadius,
      doorway.innerShoulderY + Math.cos(angle) * doorway.innerRadius,
    ]);
  }
  const archReturnPositions = [];
  const archReturnIndices = [];
  archReturnPath.forEach(([zInches, yInches]) => {
    archReturnPositions.push(
      worldX(pocketSpec.x), yInches * IN, worldZ(zInches),
      worldX(pocketWetSkinEndX), yInches * IN, worldZ(zInches),
    );
  });
  for (let index = 0; index < archReturnPath.length - 1; index += 1) {
    const a = index * 2;
    const b = a + 1;
    const c = a + 3;
    const d = a + 2;
    archReturnIndices.push(a, b, c, a, c, d, a, c, b, a, d, c);
  }
  const archReturnGeometry = new THREE.BufferGeometry();
  archReturnGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(archReturnPositions, 3),
  );
  archReturnGeometry.setIndex(archReturnIndices);
  archReturnGeometry.computeVertexNormals();
  const archReturn = new THREE.Mesh(archReturnGeometry, materials.showerCreamTileEdge);
  archReturn.name = "Cream shower tile doorway aperture return — curved shoulders and crown";
  archReturn.castShadow = true;
  archReturn.receiveShadow = true;
  archReturn.userData = {
    doorwayApertureReturn: true,
    finishZone: "upper cream tile edge",
    segmentId: "curved shoulders and crown",
    elevationBoundsInches: { y: [doorway.innerShoulderY, doorway.innerCrownY] },
    followsSquaredArchProfile: true,
    preservesPocketCavity: true,
  };
  doorwayWetFinish.add(archReturn);

  const doorwayOpeningBoundsAtY = (yInches, revealInches) => {
    const revealRadius = doorway.innerRadius + revealInches;
    const rise = yInches - doorway.innerShoulderY;
    if (rise >= revealRadius) return null;
    if (rise <= 0) {
      return [
        doorway.innerStartZ - revealInches,
        doorway.innerEndZ + revealInches,
      ];
    }
    const horizontal = Math.sqrt(Math.max(0, revealRadius ** 2 - rise ** 2));
    return [
      doorway.southShoulderCenter - horizontal,
      doorway.northShoulderCenter + horizontal,
    ];
  };
  const makeClippedDoorwayTileGeometry = ({
    zStart,
    zEnd,
    yStart,
    yEnd,
    side,
  }) => {
    const halfJoint = SHOWER_CREAM_TILE_JOINT_IN * 0.5;
    const visibleZStart = zStart + halfJoint;
    const visibleZEnd = zEnd - halfJoint;
    const visibleYStart = yStart + halfJoint;
    const visibleYEnd = yEnd - halfJoint;
    const subdivisionCount = Math.max(2, Math.ceil((visibleYEnd - visibleYStart) * 2));
    const sections = [];
    for (let index = 0; index <= subdivisionCount; index += 1) {
      const y = visibleYStart
        + ((visibleYEnd - visibleYStart) * index) / subdivisionCount;
      const openingBounds = doorwayOpeningBoundsAtY(y, halfJoint);
      let low = visibleZStart;
      let high = visibleZEnd;
      if (openingBounds) {
        if (side === "left") high = Math.min(high, openingBounds[0]);
        else low = Math.max(low, openingBounds[1]);
      }
      if (high < low) {
        const collapse = side === "left" ? low : high;
        low = collapse;
        high = collapse;
      }
      sections.push({ y, low, high });
    }
    if (!sections.some(({ low, high }) => high - low > 1e-4)) return null;

    const positions = [];
    const addTriangle = (one, two, three) => {
      const ab = [two[0] - one[0], two[1] - one[1], two[2] - one[2]];
      const ac = [three[0] - one[0], three[1] - one[1], three[2] - one[2]];
      const cross = [
        ab[1] * ac[2] - ab[2] * ac[1],
        ab[2] * ac[0] - ab[0] * ac[2],
        ab[0] * ac[1] - ab[1] * ac[0],
      ];
      if (cross[0] ** 2 + cross[1] ** 2 + cross[2] ** 2 < 1e-14) return;
      positions.push(...one, ...two, ...three);
    };
    const point = (depthInches, yInches, zInches) => [
      depthInches * IN,
      yInches * IN,
      zInches * IN,
    ];
    const depth = SHOWER_CREAM_TILE_DEPTH_IN;
    for (let index = 0; index < sections.length - 1; index += 1) {
      const lower = sections[index];
      const upper = sections[index + 1];
      if (
        lower.high - lower.low <= 1e-4
        && upper.high - upper.low <= 1e-4
      ) continue;
      const frontLowerLow = point(0, lower.y, lower.low);
      const frontLowerHigh = point(0, lower.y, lower.high);
      const frontUpperLow = point(0, upper.y, upper.low);
      const frontUpperHigh = point(0, upper.y, upper.high);
      const backLowerLow = point(depth, lower.y, lower.low);
      const backLowerHigh = point(depth, lower.y, lower.high);
      const backUpperLow = point(depth, upper.y, upper.low);
      const backUpperHigh = point(depth, upper.y, upper.high);
      addTriangle(frontLowerLow, frontLowerHigh, frontUpperHigh);
      addTriangle(frontLowerLow, frontUpperHigh, frontUpperLow);
      addTriangle(backLowerLow, backUpperHigh, backLowerHigh);
      addTriangle(backLowerLow, backUpperLow, backUpperHigh);
      addTriangle(frontLowerLow, frontUpperLow, backUpperLow);
      addTriangle(frontLowerLow, backUpperLow, backLowerLow);
      addTriangle(frontLowerHigh, backLowerHigh, backUpperHigh);
      addTriangle(frontLowerHigh, backUpperHigh, frontUpperHigh);
    }
    const nonEmptySections = sections.filter(({ low, high }) => high - low > 1e-4);
    const bottom = nonEmptySections[0];
    const top = nonEmptySections[nonEmptySections.length - 1];
    addTriangle(
      point(0, bottom.y, bottom.low),
      point(depth, bottom.y, bottom.low),
      point(depth, bottom.y, bottom.high),
    );
    addTriangle(
      point(0, bottom.y, bottom.low),
      point(depth, bottom.y, bottom.high),
      point(0, bottom.y, bottom.high),
    );
    addTriangle(
      point(0, top.y, top.low),
      point(0, top.y, top.high),
      point(depth, top.y, top.high),
    );
    addTriangle(
      point(0, top.y, top.low),
      point(depth, top.y, top.high),
      point(depth, top.y, top.low),
    );
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.userData = {
      boundaryClipped: true,
      physicalClip: true,
      neverBridgesOpening: true,
      clipSubdivisionInches: 0.5,
    };
    return geometry;
  };
  const fasciaHorizontalCuts = tileGridCuts(
    doorway.bayStartZ,
    doorway.bayEndZ,
    SHOWER_CREAM_TILE_WIDTH_IN,
    doorway.bayStartZ + 1.5,
  );
  const fasciaVerticalCuts = tileGridCuts(
    SHOWER_WAINSCOT_HEIGHT_IN,
    BATHROOM_DIMENSIONS_IN.ceilingHeight,
    SHOWER_CREAM_TILE_HEIGHT_IN,
    SHOWER_WAINSCOT_HEIGHT_IN,
  );
  let fasciaTileCount = 0;
  let fasciaBoundaryTileCount = 0;
  fasciaHorizontalCuts.forEach((horizontalCut, columnIndex) => {
    fasciaVerticalCuts.forEach((verticalCut, courseIndex) => {
      const cutWidth = horizontalCut.end - horizontalCut.start;
      const cutHeight = verticalCut.end - verticalCut.start;
      const side = (horizontalCut.start + horizontalCut.end) * 0.5 <= doorway.centerZ
        ? "left"
        : "right";
      const tileGeometry = makeClippedDoorwayTileGeometry({
        zStart: horizontalCut.start,
        zEnd: horizontalCut.end,
        yStart: verticalCut.start,
        yEnd: verticalCut.end,
        side,
      });
      if (!tileGeometry) return;
      const tile = new THREE.Mesh(
        tileGeometry,
        materials.showerCreamTiles[(columnIndex + courseIndex) % materials.showerCreamTiles.length],
      );
      tile.name = `Cream shower tile — doorway fascia — ${columnIndex + 1}.${courseIndex + 1}`;
      tile.position.set(
        worldX(doorwayWetFaceX),
        0,
        NORTH_Z,
      );
      tile.castShadow = true;
      tile.receiveShadow = true;
      tile.userData = {
        creamVerticalShowerTile: true,
        doorwayFascia: true,
        columnIndex,
        courseIndex,
        nominalModuleInches: [SHOWER_CREAM_TILE_WIDTH_IN, SHOWER_CREAM_TILE_HEIGHT_IN],
        cutSizeInches: [cutWidth, cutHeight],
        jointWidthInches: SHOWER_CREAM_TILE_JOINT_IN,
        orientation: "vertical",
        boundaryClipped: true,
        physicalClip: true,
        neverBridgesOpening: true,
      };
      doorwayWetFinish.add(tile);
      fasciaTileCount += 1;
      const bounds = tileGeometry.boundingBox;
      const visibleWidth = (bounds.max.z - bounds.min.z) / IN;
      const visibleHeight = (bounds.max.y - bounds.min.y) / IN;
      if (
        visibleWidth < cutWidth - SHOWER_CREAM_TILE_JOINT_IN - 0.01
        || visibleHeight < cutHeight - SHOWER_CREAM_TILE_JOINT_IN - 0.01
      ) fasciaBoundaryTileCount += 1;
    });
  });
  doorwayWetFinish.userData = {
    fieldId: "doorway-fascia",
    finishBreakYInches: SHOWER_WAINSCOT_HEIGHT_IN,
    wetFaceXInches: doorwayWetFaceX,
    marbleSegmentCount: 2,
    creamTileCount: fasciaTileCount,
    groutBackingCount: 1,
    apertureReturnCount: 5,
    tileModuleInches: [SHOWER_CREAM_TILE_WIDTH_IN, SHOWER_CREAM_TILE_HEIGHT_IN, SHOWER_CREAM_TILE_DEPTH_IN],
    clippedAroundClearSquaredArch: true,
    boundaryClippedTileCount: fasciaBoundaryTileCount,
    physicalBoundaryClipping: true,
    rawSubstrateVisibleAtAperture: false,
    preservesPocketCavity: true,
  };
  shower.add(doorwayWetFinish);

  const pocketWall = new THREE.Group();
  pocketWall.name = "Bathroom shower rear-half opaque pocket partition";
  const pocketWestX = worldX(pocketSpec.x);
  const pocketEastX = worldX(pocketSpec.x + pocketSpec.width);
  const pocketCenterZ = (worldZ(pocketSpec.z) + worldZ(pocketSpec.z + pocketSpec.length)) * 0.5;
  const pocketLength = pocketSpec.length * IN;
  const pocketSkinThickness = 0.75 * IN;
  const pocketHeight = pocketSpec.height * IN;
  const wetSkin = box(
    [pocketSkinThickness, pocketHeight, pocketLength],
    materials.wetStone,
    [pocketWestX + pocketSkinThickness * 0.5, pocketHeight * 0.5, pocketCenterZ],
    { name: "Shower pocket partition wet-side opaque skin", radius: 0.006 },
  );
  const drySkin = box(
    [pocketSkinThickness, (pocketSpec.height - 36) * IN, pocketLength],
    materials.plaster,
    [pocketEastX - pocketSkinThickness * 0.5, (36 + (pocketSpec.height - 36) * 0.5) * IN, pocketCenterZ],
    { name: "Shower pocket partition dry-side opaque skin", radius: 0.006 },
  );
  drySkin.userData = {
    planBoundsInches: { x: [pocketDrySkinStartX, showerFrontX], z: [0, pocketSpec.length] },
    elevationBoundsInches: { y: [36, pocketSpec.height] },
    upperFinish: "plaster above counter-height marble wainscot",
  };
  const pocketWainscotLength = doorway.startZ;
  const pocketWainscotCenterZ = pocketWainscotLength * 0.5;
  const wainscotGeometry = new THREE.BoxGeometry(
    pocketSkinThickness,
    36 * IN,
    pocketWainscotLength * IN,
  );
  remapBathroomCounterStoneUv(wainscotGeometry, {
    x: pocketDrySkinStartX + 0.375,
    y: 18,
    z: pocketWainscotCenterZ,
  });
  const pocketWainscot = new THREE.Mesh(wainscotGeometry, materials.counter);
  pocketWainscot.name = "Counter-marble shower pocket-wall dry-side wainscot";
  pocketWainscot.position.set(
    pocketEastX - pocketSkinThickness * 0.5,
    18 * IN,
    worldZ(pocketWainscotCenterZ),
  );
  pocketWainscot.castShadow = true;
  pocketWainscot.receiveShadow = true;
  pocketWainscot.userData = {
    dimensionsInches: [0.75, 36, pocketWainscotLength],
    planBoundsInches: { x: [pocketDrySkinStartX, showerFrontX], z: [0, pocketWainscotLength] },
    elevationBoundsInches: { y: [0, 36] },
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
    finish: "deep brown-black and warm-gray reference breccia v2",
    counterTopAligned: true,
    drySideOnly: true,
    physicallyModeled: true,
    worldScaledUv: true,
    reachesDoorwayMolding: true,
    meetsDoorwayMoldingAtZInches: doorway.startZ,
    doorwayJambExtensionInches: doorway.startZ - pocketSpec.length,
    exactPocketMouthButtJoint: doorway.startZ === pocketSpec.length,
  };
  const pocketHeadBottomInches = 84.25;
  const pocketHeadBottom = pocketHeadBottomInches * IN;
  const pocketHead = box(
    [pocketSpec.width * IN, pocketHeight - pocketHeadBottom, pocketLength],
    materials.plaster,
    [
      (pocketWestX + pocketEastX) * 0.5,
      pocketHeadBottom + (pocketHeight - pocketHeadBottom) * 0.5,
      pocketCenterZ,
    ],
    { name: "Shower opaque pocket partition head", radius: 0.004 },
  );
  pocketWall.add(
    wetSkin,
    drySkin,
    pocketWainscot,
    pocketHead,
  );
  pocketWall.userData = {
    planBoundsInches: { x: [pocketSpec.x, showerFrontX], z: [0, pocketSpec.length] },
    dimensionsInches: [pocketSpec.width, pocketSpec.length, pocketSpec.height],
    closesRearHalfOfShower: true,
    fullHeight: true,
    opaque: true,
    pocketWidthInches: pocketSpec.pocketWidth,
    cavityBoundsXInches: [pocketWetSkinEndX, pocketDrySkinStartX],
    cavityClearHeightInches: pocketHeadBottomInches,
    continuousPocketPathZInches: [0, pocketSpec.length],
    acceptsSquaredArchSlidingLeaf: true,
    counterSupportFaceXInches: showerFrontX,
    dryFaceFinishBreakInches: 36,
    dryFaceLowerFinish: "counter marble",
    dryFaceUpperFinish: "plaster",
    pocketMouthMetalRevealRemoved: true,
    concealedMouthReturns: true,
  };
  shower.add(pocketWall);

  const slidingDoor = new THREE.Group();
  slidingDoor.name = "Bathroom pocket sliding shower door";
  slidingDoor.position.set(worldX(doorSpec.x), 0, worldZ(doorSpec.closedCenterZ));
  const doorWidth = doorSpec.width * IN;
  const doorThickness = doorSpec.thickness * IN;
  const doorBottom = doorSpec.bottom * IN;
  const doorHalfWidth = doorWidth * 0.5;
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-doorHalfWidth, doorBottom);
  glassShape.lineTo(doorHalfWidth, doorBottom);
  glassShape.lineTo(doorHalfWidth, doorSpec.edgeTop * IN);
  glassShape.lineTo((doorway.innerEndZ - doorSpec.closedCenterZ) * IN, doorSpec.edgeTop * IN);
  glassShape.absarc(
    (doorway.endZ - doorway.southShoulderCenter - doorSpec.closedCenterZ) * IN,
    doorSpec.edgeTop * IN,
    doorSpec.shoulderRadius * IN,
    0,
    Math.PI / 2,
    false,
  );
  glassShape.lineTo(
    (doorway.endZ - doorway.northShoulderCenter - doorSpec.closedCenterZ) * IN,
    doorSpec.crownHeight * IN,
  );
  glassShape.absarc(
    (doorway.endZ - doorway.northShoulderCenter - doorSpec.closedCenterZ) * IN,
    doorSpec.edgeTop * IN,
    doorSpec.shoulderRadius * IN,
    Math.PI / 2,
    Math.PI,
    false,
  );
  glassShape.lineTo((doorway.innerStartZ - doorSpec.closedCenterZ) * IN, doorSpec.edgeTop * IN);
  glassShape.lineTo(-doorHalfWidth, doorSpec.edgeTop * IN);
  glassShape.closePath();
  const glassGeometry = new THREE.ExtrudeGeometry(glassShape, {
    depth: doorThickness,
    bevelEnabled: false,
    curveSegments: 28,
  });
  glassGeometry.rotateY(-Math.PI / 2);
  glassGeometry.translate(doorThickness * 0.5, 0, 0);
  const glassLeaf = new THREE.Mesh(glassGeometry, materials.glass);
  glassLeaf.name = "Pocket sliding squared-arch shower glass leaf";
  glassLeaf.castShadow = false;
  glassLeaf.receiveShadow = false;
  glassLeaf.renderOrder = 2;
  glassLeaf.userData = {
    dimensionsInches: [doorSpec.thickness, doorSpec.height, doorSpec.width],
    elevationBoundsInches: { y: [doorSpec.bottom, doorSpec.crownHeight] },
    edgeTopInches: doorSpec.edgeTop,
    crownTopInches: doorSpec.crownHeight,
    shoulderRadiusInches: doorSpec.shoulderRadius,
    clearOpeningBoundsZInches: [doorway.innerStartZ, doorway.innerEndZ],
    centeredOpeningCenterZInches: doorway.centerZ,
    silhouette: "flat-crowned squared arch",
    physicallyShapedGlass: true,
    singleLeaf: true,
    frameless: true,
    hinged: false,
    transparent: true,
  };
  const leadingEdgeHeight = (doorSpec.edgeTop - doorSpec.bottom) * IN;
  const leadingEdgeCenterY = (doorSpec.edgeTop + doorSpec.bottom) * 0.5 * IN;
  const concealedHangers = [doorway.centerZ - 2, doorway.centerZ + 2].map((closedZInches, index) => {
    const hanger = box(
      [0.18 * IN, 0.24 * IN, 0.32 * IN],
      materials.warmMetal,
      [-0.16 * IN, (doorway.outerCrownY + 0.15) * IN, (closedZInches - doorSpec.closedCenterZ) * IN],
      { name: `Concealed pocket shower door hanger ${index + 1}`, radius: 0.002 },
    );
    hanger.userData = {
      dimensionsInches: [0.18, 0.24, 0.32],
      closedCenterZInches: closedZInches,
      concealedAboveCrown: true,
      recessedBehindDoorwayHead: true,
      movesWithLeaf: true,
    };
    hanger.visible = false;
    return hanger;
  });
  slidingDoor.add(
    glassLeaf,
    ...concealedHangers,
    box(
      [0.5 * IN, leadingEdgeHeight, 0.5 * IN],
      materials.warmMetal,
      [0, leadingEdgeCenterY, doorWidth * 0.5 - 0.25 * IN],
      { name: "Pocket shower door leading edge", radius: 0.002 },
    ),
    box(
      [0.5 * IN, 18 * IN, 0.75 * IN],
      materials.warmMetal,
      [0, 48 * IN, doorWidth * 0.5 - 1.25 * IN],
      { name: "Pocket shower door flush leading-edge pull", radius: 0.003 },
    ),
  );
  slidingDoor.userData = {
    dimensionsInches: [doorSpec.thickness, doorSpec.height, doorSpec.width],
    closedBoundsZInches: [doorSpec.closedCenterZ - doorSpec.width * 0.5, doorSpec.closedCenterZ + doorSpec.width * 0.5],
    openBoundsZInches: [doorSpec.openCenterZ - doorSpec.width * 0.5, doorSpec.openCenterZ + doorSpec.width * 0.5],
    activeBoundsZInches: [doorSpec.closedCenterZ - doorSpec.width * 0.5, doorSpec.closedCenterZ + doorSpec.width * 0.5],
    closedCenterZInches: doorSpec.closedCenterZ,
    openCenterZInches: doorSpec.openCenterZ,
    travelInches: doorSpec.travel,
    travelAxis: "negative Z",
    receivingHalf: `rear opaque pocket wall at z=0..${pocketSpec.length}`,
    openingHalf: `front ${doorway.bayWidth}-inch region at z=${doorway.bayStartZ}..${doorway.bayEndZ}`,
    framedDoorwayBoundsZInches: [doorway.startZ, doorway.endZ],
    centeredWithinRegionInches: [doorway.bayStartZ, doorway.bayEndZ],
    silhouette: "flat-crowned squared arch",
    crownTopInches: doorSpec.crownHeight,
    shoulderRadiusInches: doorSpec.shoulderRadius,
    edgeTopInches: doorSpec.edgeTop,
    clearOpeningBoundsZInches: [doorway.innerStartZ, doorway.innerEndZ],
    hangerCount: concealedHangers.length,
    concealedHeadTrack: true,
    pocketsIntoContinuousCavity: true,
    concealedFloorGuide: true,
    singleLeaf: true,
    hinged: false,
    open: false,
    pocketWall: pocketWall.name,
  };
  shower.add(slidingDoor);
  const closureJambDepthInches = 0.25;
  const headTrackLengthInches = showerSpec.depth - closureJambDepthInches;
  const concealedHeadTrack = box(
    [0.18 * IN, 0.3 * IN, headTrackLengthInches * IN],
    materials.warmMetal,
    [worldX(doorSpec.x - 0.16), (doorway.outerCrownY + 0.35) * IN, worldZ(headTrackLengthInches * 0.5)],
    { name: "Recessed pocket shower door head track", radius: 0.003 },
  );
  concealedHeadTrack.visible = false;
  concealedHeadTrack.userData = {
    concealedAboveDoorwayCrown: true,
    nonVisibleHardware: true,
  };
  shower.add(
    concealedHeadTrack,
    box(
      [0.75 * IN, doorway.innerShoulderY * IN, closureJambDepthInches * IN],
      materials.warmMetal,
      [
        worldX(doorSpec.x),
        doorway.innerShoulderY * 0.5 * IN,
        worldZ(showerSpec.depth - closureJambDepthInches * 0.5),
      ],
      { name: "Pocket shower door south closure jamb", radius: 0.003 },
    ),
  );

  const fixtures = new THREE.Group();
  fixtures.name = "Bathroom shower fixture set";
  const fixtureCenterXInches = 9.5;
  const rainHeadCenterXInches = 20;
  const fixtureX = worldX(fixtureCenterXInches);
  const rainHeadX = worldX(rainHeadCenterXInches);
  const fixtureZ = worldZ(showerSpec.depth) - 0.055;
  const fixtureMaterial = materials.black;
  fixtures.add(
    cylinder(0.17, 0.055, fixtureMaterial, [fixtureX, 3.32, fixtureZ - 0.02], { name: "Shower control escutcheon", rotation: [Math.PI / 2, 0, 0] }),
    cylinder(0.092, 0.105, fixtureMaterial, [fixtureX, 3.32, fixtureZ - 0.085], { name: "Shower thermostatic control", rotation: [Math.PI / 2, 0, 0] }),
    cylinder(0.026, 0.3, fixtureMaterial, [fixtureX + 0.13, 3.32, fixtureZ - 0.15], { name: "Shower control lever", rotation: [0, 0, Math.PI / 2], radialSegments: 18 }),
    cylinder(0.031, 3.9, fixtureMaterial, [fixtureX, 5.5, fixtureZ - 0.08], { name: "Shower vertical riser", radialSegments: 22 }),
    cylinder(0.045, 0.12, fixtureMaterial, [fixtureX, 4.32, fixtureZ - 0.03], { name: "Lower shower riser wall stay", rotation: [Math.PI / 2, 0, 0], radialSegments: 18 }),
    cylinder(0.045, 0.12, fixtureMaterial, [fixtureX, 6.85, fixtureZ - 0.03], { name: "Upper shower riser wall stay", rotation: [Math.PI / 2, 0, 0], radialSegments: 18 }),
    cylinder(0.032, (rainHeadCenterXInches - fixtureCenterXInches) * IN, fixtureMaterial, [(fixtureX + rainHeadX) * 0.5, 7.48, fixtureZ - 0.08], { name: "Shower head lateral centering arm", rotation: [0, 0, Math.PI / 2], radialSegments: 22 }),
    cylinder(0.032, 0.73, fixtureMaterial, [rainHeadX, 7.48, fixtureZ - 0.42], { name: "Shower head inward arm", rotation: [Math.PI / 2, 0, 0], radialSegments: 22 }),
    cylinder(0.032, 0.28, fixtureMaterial, [rainHeadX, 7.32, fixtureZ - 0.78], { name: "Shower head downstem", radialSegments: 22 }),
    cylinder(0.31, 0.055, fixtureMaterial, [rainHeadX, 7.16, fixtureZ - 0.78], { name: "Downward rain shower head", radialSegments: 48 }),
  );
  const nozzleOffsets = [
    [0, 0], [-0.13, 0], [0.13, 0], [0, -0.13], [0, 0.13],
    [-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11],
    [-0.21, 0], [0.21, 0], [0, -0.21], [0, 0.21],
  ];
  nozzleOffsets.forEach(([xOffset, zOffset], index) => {
    fixtures.add(cylinder(
      0.011,
      0.018,
      materials.drain,
      [rainHeadX + xOffset, 7.122, fixtureZ - 0.78 + zOffset],
      { name: `Rain shower rubber nozzle ${index + 1}`, radialSegments: 12, castShadow: false },
    ));
  });
  const wandX = fixtureX - 0.18;
  fixtures.add(
    cylinder(0.043, 0.68, materials.black, [wandX, 4.45, fixtureZ - 0.12], { name: "Hand shower wand", radialSegments: 22 }),
    cylinder(0.085, 0.13, materials.black, [wandX, 4.83, fixtureZ - 0.12], { name: "Hand shower spray head", radialSegments: 28 }),
    cylinder(0.08, 0.085, materials.black, [wandX, 4.08, fixtureZ - 0.05], { name: "Hand shower wall outlet", rotation: [Math.PI / 2, 0, 0], radialSegments: 22 }),
  );
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fixtureX + 0.06, 4.08, fixtureZ - 0.12),
    new THREE.Vector3(fixtureX + 0.28, 3.3, fixtureZ - 0.3),
    new THREE.Vector3(wandX, 3.52, fixtureZ - 0.25),
    new THREE.Vector3(wandX, 4.42, fixtureZ - 0.12),
  ]);
  const hose = new THREE.Mesh(
    new THREE.TubeGeometry(hoseCurve, 32, 0.018, 8, false),
    materials.black,
  );
  hose.name = "Flexible hand shower hose";
  hose.castShadow = true;
  fixtures.add(hose);
  fixtures.userData = {
    finish: "matte black",
    controlHeightInches: 39.84,
    rainHeadHeightInches: 85.6,
    wall: "south doorway-side fixture wall",
    wallStationZInches: showerSpec.depth,
    centeredXInches: fixtureCenterXInches,
    riserAndControlXInches: fixtureCenterXInches,
    rainHeadCenterXInches,
    movedToDoorSide: true,
    clearsSouthNiche: true,
    fixtureRailBesideNiche: true,
    rainHeadCenteredOverShower: true,
  };
  shower.add(fixtures);
  shower.userData.dimensionsInches = [showerSpec.width, showerSpec.depth];
  shower.userData.flatShower = true;
  shower.userData.hasBathtub = false;
  shower.userData.fullWestWall = true;
  shower.userData.wetWallReturnsInches = {
    north: BATHROOM_DIMENSIONS_IN.showerPocketPartition.x,
    south: showerSpec.width,
  };
  shower.userData.rearOpaquePartitionLengthInches = pocketSpec.length;
  shower.userData.frontSlidingDoorRegionInches = doorway.bayWidth;
  shower.userData.frontSlidingDoorOpeningInches = doorway.width;
  shower.userData.doorwayCenteredInFrontRegion = true;
  shower.userData.doorwayCenterZInches = doorway.centerZ;
  shower.userData.doorwayEqualSideMarginsInches = doorway.bayMargin;
  shower.userData.pocketSlidingDoor = slidingDoor.name;
  shower.userData.slidingDoorOpen = false;
  shower.userData.squaredArchDoorway = doorwayMolding.name;
  shower.userData.doorwaySubstrate = doorwaySubstrate.name;
  shower.userData.doorwayProfile = "flat crown with quarter-round shoulders and a stepped, coved, raised-bead architrave";
  shower.userData.doorwayInnerOpeningInches = [doorwaySpec.innerWidth, doorway.innerCrownY];
  shower.userData.doorwayMoldingUsesCounterMarble = true;
  shower.userData.doorwayHasNoSill = true;
  shower.userData.showerDoorIsSingleSlidingLeaf = true;
  shower.userData.showerDoorHasHinges = false;
  shower.userData.showerDoorClosureJambDepthInches = closureJambDepthInches;
  shower.userData.showerDoorLeafAndTrimTouchClosureJambWithoutOverlap = true;
  shower.userData.counterSupportedByOpaquePartition = true;
  shower.userData.fixtureSet = "overhead rain head, thermostatic control, and hand shower";
  shower.userData.wetWallFinishSystem = wetWallFinishes.name;
  shower.userData.wetWallFinishBreakYInches = SHOWER_WAINSCOT_HEIGHT_IN;
  shower.userData.wetWallWainscotCount = wetWallFinishes.userData.wainscotCount;
  shower.userData.creamVerticalTileCount = wetWallFinishes.userData.creamTileCount;
  shower.userData.doorwayWetFinish = doorwayWetFinish.name;
  shower.userData.doorwayWetFinishBreakYInches = SHOWER_WAINSCOT_HEIGHT_IN;
  shower.userData.doorwayWetCreamTileCount = doorwayWetFinish.userData.creamTileCount;
  shower.userData.interiorFeatureGroup = showerInteriorFeatures.name;
  shower.userData.recessedMarbleNicheCount = 2;
  shower.userData.recessedMarbleNicheWalls = ["north non-fixture wall", "south doorway-side fixture wall"];
  shower.userData.showerBench = bench.name;
  shower.userData.showerBenchWall = "north non-fixture wall";
  shower.userData.showerBenchIsSolidRectangularPrism = true;
  shower.userData.showerFixtureWall = "south doorway-side fixture wall";
  shower.userData.showerFixturesAreOnDoorSide = true;
  shower.userData.showerTilesUseRichCreamReferencePalette = true;
  root.add(shower);
  return shower;
}

function makeVanity(root, materials) {
  const vanity = new THREE.Group();
  vanity.name = "Bathroom reference counter-wall assembly";
  const vanitySpec = BATHROOM_DIMENSIONS_IN.vanity;
  const counterSpec = BATHROOM_DIMENSIONS_IN.vanityCounter;
  const vanityWallSpec = BATHROOM_DIMENSIONS_IN.vanityWall;
  const sinkSpec = BATHROOM_DIMENSIONS_IN.sink;
  const north = worldZ(0);
  const startX = worldX(vanitySpec.x);
  const endX = worldX(vanitySpec.x + vanitySpec.width);
  const width = endX - startX;
  const centerX = (startX + endX) * 0.5;
  const depth = vanitySpec.depth * IN;
  const centerZ = north + depth * 0.5;
  const counterStartX = worldX(counterSpec.x);
  const counterEndX = worldX(counterSpec.x + counterSpec.width);
  const counterWidth = counterEndX - counterStartX;
  const counterCenterX = (counterStartX + counterEndX) * 0.5;
  const counterDepth = counterSpec.depth * IN;
  const counterCenterZ = north + counterDepth * 0.5;
  const counterHeight = vanitySpec.counterHeight * IN;
  const counterThickness = counterSpec.thickness * IN;
  const sinkCenterX = worldX(sinkSpec.centerX);
  const sinkCenterZ = worldZ(sinkSpec.centerZ);
  const sinkRadiusX = sinkSpec.width * IN * 0.5;
  const sinkRadiusZ = sinkSpec.depth * IN * 0.5;
  const stoneAtlasWidthInches = counterSpec.width;
  const stoneFrontV0 = 0.04;
  const stoneTopV0 = 0.54;
  const stoneSideU0 = 0.79;
  const remapStoneGeometryUv = (geometry, originInches) => {
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const uv = geometry.attributes.uv;
    for (let index = 0; index < positions.count; index += 1) {
      const xInches = originInches.x + positions.getX(index) / IN;
      const yInches = originInches.y + positions.getY(index) / IN;
      const zInches = originInches.z + positions.getZ(index) / IN;
      const normalX = Math.abs(normals.getX(index));
      const normalY = Math.abs(normals.getY(index));
      const normalZ = Math.abs(normals.getZ(index));
      if (normalZ >= normalX && normalZ >= normalY) {
        uv.setXY(
          index,
          (xInches - counterSpec.x) / stoneAtlasWidthInches,
          stoneFrontV0 + yInches / stoneAtlasWidthInches,
        );
      } else if (normalY >= normalX) {
        uv.setXY(
          index,
          (xInches - counterSpec.x) / stoneAtlasWidthInches,
          stoneTopV0 + zInches / stoneAtlasWidthInches,
        );
      } else {
        uv.setXY(
          index,
          stoneSideU0 + zInches / stoneAtlasWidthInches,
          stoneFrontV0 + yInches / stoneAtlasWidthInches,
        );
      }
    }
    uv.needsUpdate = true;
    geometry.userData.stoneUv = {
      worldScaled: true,
      inchesPerUv: stoneAtlasWidthInches,
      frontV0: stoneFrontV0,
      topV0: stoneTopV0,
      sideU0: stoneSideU0,
    };
    return geometry;
  };

  const columnStartInches = vanityWallSpec.column[0];
  const columnEndInches = vanityWallSpec.column[1];
  const columnWidthInches = columnEndInches - columnStartInches;
  const columnCenterInches = (columnStartInches + columnEndInches) * 0.5;
  const wallColumn = box(
    [columnWidthInches * IN, BATHROOM_DIMENSIONS_IN.ceilingHeight * IN, 0.75 * IN],
    materials.counterWallOak,
    [
      worldX(columnCenterInches),
      BATHROOM_DIMENSIONS_IN.ceilingHeight * 0.5 * IN,
      north + 0.375 * IN,
    ],
    { name: "Counter wall dark-oak column", radius: 0.012, castShadow: false },
  );
  wallColumn.userData = {
    dimensionsInches: [columnWidthInches, BATHROOM_DIMENSIONS_IN.ceilingHeight, 0.75],
    planBoundsInches: { x: [columnStartInches, columnEndInches], z: [0, 0.75] },
    elevationBoundsInches: { y: [0, BATHROOM_DIMENSIONS_IN.ceilingHeight] },
    grainDirection: "vertical",
    sourceAsset: "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png",
  };
  vanity.add(wallColumn);

  const mirrorInsetInches = 0.5;
  const mirrorStartInches = vanityWallSpec.mirror[0] + mirrorInsetInches;
  const mirrorEndInches = vanityWallSpec.mirror[1] - mirrorInsetInches;
  const mirrorCenterInches = (mirrorStartInches + mirrorEndInches) * 0.5;
  const mirrorWidthInches = mirrorEndInches - mirrorStartInches;
  const mirrorHeightInches = BATHROOM_DIMENSIONS_IN.ceilingHeight - vanitySpec.counterHeight;
  const mirrorCenterYInches = vanitySpec.counterHeight + mirrorHeightInches * 0.5;
  const mirrorWidth = mirrorWidthInches * IN;
  const mirrorHeight = mirrorHeightInches * IN;
  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(mirrorWidth, mirrorHeight),
    materials.mirror,
  );
  mirror.name = "Counter wall full-height mirror";
  mirror.position.set(worldX(mirrorCenterInches), mirrorCenterYInches * IN, north + 0.78 * IN);
  mirror.renderOrder = 2;
  mirror.userData = {
    dimensionsInches: [mirrorWidthInches, mirrorHeightInches],
    planBoundsInches: { x: [mirrorStartInches, mirrorEndInches], z: [0.78, 0.78] },
    elevationBoundsInches: { y: [vanitySpec.counterHeight, BATHROOM_DIMENSIONS_IN.ceilingHeight] },
    wallParallel: true,
    yawDegrees: 0,
    extendsBehindStoneUpstand: true,
    visibleImmediatelyRightOfQuarterRound: true,
  };
  vanity.add(mirror);

  const ledHeight = mirrorHeight;
  const ledY = mirrorCenterYInches * IN;
  const ledZ = north + 0.88 * IN;
  const leftLed = box(
    [0.3 * IN, ledHeight, 0.14 * IN],
    materials.vanityLed,
    [worldX(vanityWallSpec.mirror[0] + 0.25), ledY, ledZ],
    { name: "Counter wall mirror left LED", radius: 0.018 * IN, castShadow: false },
  );
  const rightLed = box(
    [0.3 * IN, ledHeight, 0.14 * IN],
    materials.vanityLed,
    [worldX(vanityWallSpec.mirror[1] - 0.25), ledY, ledZ],
    { name: "Counter wall mirror right LED", radius: 0.018 * IN, castShadow: false },
  );
  [leftLed, rightLed].forEach((led, index) => {
    led.userData = {
      side: index === 0 ? "left" : "right",
      dimensionsInches: [0.3, mirrorHeightInches, 0.14],
      warmEmissive: true,
      mirrorEdgeAligned: true,
      elevationBoundsInches: [vanitySpec.counterHeight, BATHROOM_DIMENSIONS_IN.ceilingHeight],
    };
  });
  vanity.add(leftLed, rightLed);

  const counterShape = new THREE.Shape();
  counterShape.moveTo(-counterWidth * 0.5, -counterDepth * 0.5);
  counterShape.lineTo(counterWidth * 0.5 + 0.25 * IN, -counterDepth * 0.5);
  counterShape.lineTo(counterWidth * 0.5 + 0.25 * IN, counterDepth * 0.5);
  counterShape.lineTo(-counterWidth * 0.5, counterDepth * 0.5);
  counterShape.closePath();
  const sinkCutout = new THREE.Path();
  sinkCutout.absellipse(
    sinkCenterX - counterCenterX,
    sinkCenterZ - counterCenterZ,
    sinkRadiusX,
    sinkRadiusZ,
    0,
    Math.PI * 2,
    true,
  );
  counterShape.holes.push(sinkCutout);
  const counterGeometry = new THREE.ExtrudeGeometry(counterShape, {
    depth: counterThickness,
    bevelEnabled: false,
    curveSegments: 64,
  });
  counterGeometry.rotateX(Math.PI / 2);
  remapStoneGeometryUv(counterGeometry, {
    x: counterSpec.x + counterSpec.width * 0.5,
    y: vanitySpec.counterHeight,
    z: counterSpec.depth * 0.5,
  });
  const counter = new THREE.Mesh(counterGeometry, materials.counter);
  counter.position.set(counterCenterX, counterHeight, counterCenterZ);
  counter.name = "Bathroom vanity countertop";
  counter.castShadow = true;
  counter.userData = {
    dimensionsInches: [counterSpec.width, counterSpec.depth, counterSpec.thickness],
    planBoundsInches: {
      startX: counterSpec.x,
      endX: counterSpec.x + counterSpec.width,
      northZ: 0,
      southZ: counterSpec.depth,
    },
    elevationBoundsInches: { y: [28, 36] },
    spansWindowInches: [
      BATHROOM_DIMENSIONS_IN.window.x,
      BATHROOM_DIMENSIONS_IN.window.x + BATHROOM_DIMENSIONS_IN.window.width,
    ],
    rightEdgeAlignedWithVanityBase: true,
    sinkOffsetFromCounterCenterInches: sinkSpec.centerX - (counterSpec.x + counterSpec.width * 0.5),
    supportedByPartition: "Bathroom shower rear-half opaque pocket partition",
    supportFaceXInches: BATHROOM_DIMENSIONS_IN.shower.width,
    finish: "deep brown-black and warm-gray reference breccia v2",
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
    referenceLayout: "continuous stone bar across glass blocks, wood column, and mirror zone",
    visibleEastEndInches: counterSpec.x + counterSpec.width,
    embeddedEastEndInches: 0.25,
    eastEndCapVisible: false,
    worldScaledUv: true,
  };
  vanity.add(counter);

  const backsplashStartInches = vanityWallSpec.column[0];
  const backsplashEndInches = vanityWallSpec.mirror[1] - 9;
  const backsplashRadiusInches = 4;
  const backsplashArcCenterXInches = backsplashEndInches - backsplashRadiusInches;
  const backsplashShape = new THREE.Shape();
  backsplashShape.moveTo(backsplashStartInches * IN, 36 * IN);
  backsplashShape.lineTo(backsplashEndInches * IN, 36 * IN);
  backsplashShape.lineTo(backsplashEndInches * IN, 40 * IN);
  backsplashShape.absarc(
    backsplashArcCenterXInches * IN,
    40 * IN,
    backsplashRadiusInches * IN,
    0,
    Math.PI / 2,
    false,
  );
  backsplashShape.lineTo(backsplashStartInches * IN, 44 * IN);
  backsplashShape.closePath();
  const backsplashGeometry = new THREE.ExtrudeGeometry(backsplashShape, {
    depth: 1.25 * IN,
    bevelEnabled: false,
    curveSegments: 40,
  });
  remapStoneGeometryUv(backsplashGeometry, {
    x: 0,
    y: 0,
    z: 0,
  });
  const backsplash = new THREE.Mesh(backsplashGeometry, materials.counter);
  backsplash.name = "Counter wall stone backsplash";
  backsplash.position.set(X0, 0, north);
  backsplash.castShadow = true;
  backsplash.receiveShadow = true;
  backsplash.userData = {
    dimensionsInches: [backsplashEndInches - backsplashStartInches, 8, 1.25],
    planBoundsInches: { x: [backsplashStartInches, backsplashEndInches], z: [0, 1.25] },
    elevationBoundsInches: { y: [36, 44] },
    curvedEnd: true,
    curvedEndCenterInches: [backsplashArcCenterXInches, 40],
    curvedEndRadiusInches: backsplashRadiusInches,
    profile: "rectangle with top-right quarter-round elevation corner",
    quarterRound: {
      corner: "top-right",
      centerInches: [backsplashArcCenterXInches, 40],
      radiusInches: backsplashRadiusInches,
      arcStartDegrees: 0,
      arcEndDegrees: 90,
    },
    extrusionDepthInches: 1.25,
    physicallyModeled: true,
    worldScaledUv: true,
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
  };
  const stonePier = box(
    [columnWidthInches * IN, 28 * IN, 18 * IN],
    materials.counter,
    [worldX(columnCenterInches), 14 * IN, worldZ(9)],
    { name: "Counter wall stone pier" },
  );
  remapStoneGeometryUv(stonePier.geometry, {
    x: columnCenterInches,
    y: 14,
    z: 9,
  });
  stonePier.userData = {
    dimensionsInches: [columnWidthInches, 28, 18],
    planBoundsInches: { x: [columnStartInches, columnEndInches], z: [0, 18] },
    elevationBoundsInches: { y: [0, 28] },
    alignedWithWoodColumn: true,
    continuousWithCounterFrontAtYInches: 28,
    worldScaledUv: true,
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
  };
  vanity.add(stonePier, backsplash);

  const counterSupportStartX = worldX(counterSpec.x - 0.5);
  const counterSupportEndX = worldX(BATHROOM_DIMENSIONS_IN.window.x + BATHROOM_DIMENSIONS_IN.window.width + 6);
  const counterSupportLength = counterSupportEndX - counterSupportStartX;
  [4, 14].forEach((supportZ, index) => {
    vanity.add(box(
      [counterSupportLength, 1 * IN, 0.75 * IN],
      materials.black,
      [
        (counterSupportStartX + counterSupportEndX) * 0.5,
        28.25 * IN,
        worldZ(supportZ),
      ],
      { name: `Vanity counter concealed pocket-wall support ${index + 1}`, radius: 0.004 },
    ));
  });

  const cabinetBottom = 0;
  const cabinetTopCapThickness = 0.5 * IN;
  const cabinetTop = 28 * IN - cabinetTopCapThickness;
  const cabinetHeight = cabinetTop - cabinetBottom;
  const carcassWidth = width - 0.12;
  const carcassDepth = depth - 0.12;
  const carcassShape = new THREE.Shape();
  carcassShape.moveTo(-carcassWidth * 0.5, -carcassDepth * 0.5);
  carcassShape.lineTo(carcassWidth * 0.5, -carcassDepth * 0.5);
  carcassShape.lineTo(carcassWidth * 0.5, carcassDepth * 0.5);
  carcassShape.lineTo(-carcassWidth * 0.5, carcassDepth * 0.5);
  carcassShape.closePath();
  const plumbingVoid = new THREE.Path();
  plumbingVoid.absellipse(
    sinkCenterX - centerX,
    sinkCenterZ - centerZ,
    3 * IN,
    3 * IN,
    0,
    Math.PI * 2,
    true,
  );
  carcassShape.holes.push(plumbingVoid);
  const carcassGeometry = new THREE.ExtrudeGeometry(carcassShape, {
    depth: cabinetHeight,
    bevelEnabled: false,
    curveSegments: 48,
  });
  carcassGeometry.rotateX(Math.PI / 2);
  const carcass = new THREE.Mesh(carcassGeometry, materials.counterWallOakCarcass);
  carcass.position.set(centerX, cabinetBottom + cabinetHeight, centerZ);
  carcass.name = "Floor-standing dark-oak vanity carcass";
  carcass.castShadow = true;
  carcass.receiveShadow = true;
  carcass.userData = {
    dimensionsInches: [vanitySpec.width, vanitySpec.depth, 27.5],
    planBoundsInches: {
      x: [vanitySpec.x, vanitySpec.x + vanitySpec.width],
      z: [0, vanitySpec.depth],
    },
    elevationBoundsInches: { y: [0, 27.5] },
    floorStanding: true,
    sourceAsset: "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png",
  };
  vanity.add(carcass);
  const cabinetTopCap = box(
    [width, cabinetTopCapThickness, depth],
    materials.counterWallOakCarcass,
    [centerX, cabinetTop + cabinetTopCapThickness * 0.5, centerZ],
    { name: "Dark-oak vanity top cap", radius: 0.012 },
  );
  cabinetTopCap.userData = {
    dimensionsInches: [vanitySpec.width, vanitySpec.depth, 0.5],
    coveredByStoneCounter: true,
    grainDirection: "vertical",
    sourceAsset: "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png",
  };
  const remapOakFrontUv = (geometry, absoluteCenterXInches, baseYInches) => {
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const uv = geometry.attributes.uv;
    for (let index = 0; index < positions.count; index += 1) {
      const xInches = positions.getX(index) * 12 + absoluteCenterXInches;
      const yInches = positions.getY(index) * 12 + baseYInches;
      const normalZ = Math.abs(normals.getZ(index));
      if (normalZ > 0.8) {
        uv.setXY(
          index,
          (xInches - vanitySpec.x) / vanitySpec.width,
          yInches / BATHROOM_DIMENSIONS_IN.ceilingHeight,
        );
      }
    }
    uv.needsUpdate = true;
    geometry.userData.oakUv = {
      sharedAcrossCabinetFronts: true,
      horizontalEnvelopeInches: [vanitySpec.x, vanitySpec.x + vanitySpec.width],
      verticalEnvelopeInches: [0, BATHROOM_DIMENSIONS_IN.ceilingHeight],
      grainDirection: "vertical",
    };
  };
  vanity.add(cabinetTopCap);
  const frontZ = north + depth + 0.012;
  const frontWidth = width * 0.5;
  for (let column = 0; column < 2; column += 1) {
    const x = startX + frontWidth * (column + 0.5);
    const front = box(
      [frontWidth - 0.035, cabinetHeight - 0.04, 0.055],
      materials.counterWallOakCarcass,
      [x, cabinetBottom + cabinetHeight * 0.5, frontZ],
      { name: "Dark-oak handleless vanity front", radius: 0.035 },
    );
    remapOakFrontUv(front.geometry, (x - X0) / IN, cabinetBottom + cabinetHeight * 0.5);
    front.userData = {
      column,
      grainDirection: "vertical",
      nominalWidthInches: vanitySpec.width * 0.5,
      floorRevealInches: 0.24,
      sharedContinuousVeneerAcrossFronts: true,
      sourceAsset: "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png",
    };
    vanity.add(front);
  }

  const sinkAssembly = new THREE.Group();
  sinkAssembly.name = "Bathroom realistic sink and wall-faucet assembly";
  const opening = new THREE.Mesh(
    new THREE.RingGeometry(sinkRadiusX * 0.97, sinkRadiusX * 0.985, 96),
    materials.sinkShadow,
  );
  opening.name = "Centered vanity sink";
  opening.position.set(sinkCenterX, counterHeight - 0.004, sinkCenterZ);
  opening.rotation.x = -Math.PI / 2;
  opening.scale.set(1, sinkRadiusZ / sinkRadiusX, 1);
  opening.receiveShadow = true;
  opening.userData = {
    dimensionsInches: {
      width: sinkSpec.width,
      depth: sinkSpec.depth,
      centeredOnBase: true,
      offsetFromCounterCenterInches: sinkSpec.centerX - (counterSpec.x + counterSpec.width * 0.5),
    },
    centerInches: [sinkSpec.centerX, sinkSpec.centerZ],
  };
  sinkAssembly.add(opening);
  const porcelainRim = new THREE.Mesh(
    new THREE.RingGeometry(sinkRadiusX * 0.91, sinkRadiusX * 0.985, 96),
    materials.porcelain,
  );
  porcelainRim.name = "Undermount porcelain sink rim";
  porcelainRim.position.set(sinkCenterX, counterHeight - 0.008, sinkCenterZ);
  porcelainRim.rotation.x = -Math.PI / 2;
  porcelainRim.scale.set(1, sinkRadiusZ / sinkRadiusX, 1);
  porcelainRim.receiveShadow = true;
  sinkAssembly.add(porcelainRim);
  const basinMaterial = materials.porcelain.clone();
  basinMaterial.color.set(0xe6e2d8);
  basinMaterial.side = THREE.BackSide;
  const basin = new THREE.Mesh(
    new THREE.SphereGeometry(
      sinkRadiusX * 0.91,
      96,
      40,
      0,
      Math.PI * 2,
      Math.PI / 2,
      Math.PI / 2,
    ),
    basinMaterial,
  );
  basin.name = "Vanity sink sculpted recessed bowl";
  basin.position.set(sinkCenterX, counterHeight - 0.012, sinkCenterZ);
  basin.scale.set(1, 0.42, sinkRadiusZ / sinkRadiusX);
  basin.castShadow = true;
  basin.receiveShadow = true;
  sinkAssembly.add(basin);
  const basinBottomY = counterHeight - 0.012 - sinkRadiusX * 0.91 * 0.42;
  sinkAssembly.add(
    cylinder(
      0.102,
      0.014,
      materials.metal,
      [sinkCenterX, basinBottomY + 0.01, sinkCenterZ],
      { name: "Vanity sink flush drain flange", radialSegments: 48 },
    ),
    cylinder(
      0.063,
      0.017,
      materials.drain,
      [sinkCenterX, basinBottomY + 0.018, sinkCenterZ],
      { name: "Vanity sink drain strainer", radialSegments: 40 },
    ),
  );

  const faucet = new THREE.Group();
  faucet.name = "Wall-mounted vanity faucet assembly";
  const faucetFaceZ = north + 1.55 * IN;
  for (const [offsetX, label] of [[-5.5, "left control"], [5.5, "right control"]]) {
    faucet.add(
      cylinder(
        1.15 * IN,
        0.52 * IN,
        materials.warmMetal,
        [worldX(sinkSpec.centerX + offsetX), 41 * IN, faucetFaceZ],
        { name: `Wall-mounted vanity faucet ${label} escutcheon`, rotation: [Math.PI / 2, 0, 0], radialSegments: 40 },
      ),
      cylinder(
        0.42 * IN,
        1.0 * IN,
        materials.warmMetal,
        [worldX(sinkSpec.centerX + offsetX), 41 * IN, north + 2.12 * IN],
        { name: `Wall-mounted vanity faucet ${label} handle`, rotation: [Math.PI / 2, 0, 0], radialSegments: 32 },
      ),
    );
  }
  faucet.add(
    cylinder(
      0.72 * IN,
      0.52 * IN,
      materials.warmMetal,
      [sinkCenterX, 41.5 * IN, faucetFaceZ],
      { name: "Wall-mounted vanity faucet spout escutcheon", rotation: [Math.PI / 2, 0, 0], radialSegments: 40 },
    ),
    cylinder(
      0.34 * IN,
      5.75 * IN,
      materials.warmMetal,
      [sinkCenterX, 41.5 * IN, worldZ(4.375)],
      { name: "Wall-mounted vanity faucet horizontal spout", rotation: [Math.PI / 2, 0, 0], radialSegments: 28 },
    ),
    cylinder(
      0.34 * IN,
      2.0 * IN,
      materials.warmMetal,
      [sinkCenterX, 40.5 * IN, worldZ(7.25)],
      { name: "Wall-mounted vanity faucet outlet", radialSegments: 28 },
    ),
    cylinder(
      0.42 * IN,
      0.18 * IN,
      materials.drain,
      [sinkCenterX, 39.48 * IN, worldZ(7.25)],
      { name: "Wall-mounted vanity faucet aerator", radialSegments: 28 },
    ),
  );
  faucet.userData = {
    centerXInches: sinkSpec.centerX,
    wallMounted: true,
    outletInches: [sinkSpec.centerX, 39.48, 7.25],
    referenceStyle: "three-piece wall faucet centered on mirror zone",
  };
  sinkAssembly.add(faucet);
  sinkAssembly.userData = {
    dimensionsInches: { width: sinkSpec.width, depth: sinkSpec.depth },
    centerInches: [sinkSpec.centerX, sinkSpec.centerZ],
    type: "undermount porcelain basin with wall-mounted three-piece faucet",
  };
  vanity.add(sinkAssembly);

  vanity.userData = {
    dimensionsInches: {
      base: [vanitySpec.width, vanitySpec.depth, 28],
      counter: [counterSpec.width, counterSpec.depth, counterSpec.thickness],
      counterHeight: vanitySpec.counterHeight,
      stonePier: [columnWidthInches, counterSpec.depth, 28],
      backsplash: [backsplashEndInches - backsplashStartInches, 1.25, 8],
      mirror: [mirrorWidthInches, mirrorHeightInches],
    },
    baseFloorStanding: true,
    curvedBacksplashEnd: {
      profile: "top-right quarter round",
      centerInches: [backsplashArcCenterXInches, 40],
      radiusInches: backsplashRadiusInches,
      endXInches: backsplashEndInches,
    },
    eastWallStoneRemoved: true,
    counterSpansFullWindow: true,
    counterRightAlignedWithBase: true,
    counterMountedToOpaquePocketWall: true,
    sinkCenteredOnBaseAndMirror: true,
    sharedCenterlineXInches: sinkSpec.centerX,
    segmentStationsInches: [
      BATHROOM_DIMENSIONS_IN.shower.width,
      BATHROOM_DIMENSIONS_IN.window.x + BATHROOM_DIMENSIONS_IN.window.width,
      vanityWallSpec.column[1],
      BATHROOM_DIMENSIONS_IN.mainRoom[0],
    ],
    drawerFrontCount: 2,
    cabinetGrainDirection: "vertical parallel to wall column",
    mirrorExtendsBehindUpstand: true,
    referenceComposition: "glass blocks, dark-oak column, quarter-round dimensional stone upstand, stone T, floor-standing dark-oak base",
  };
  root.add(vanity);
  return vanity;
}

function makeToilet(root, materials) {
  const toilet = new THREE.Group();
  toilet.name = "Bathroom toilet";
  const toiletPorcelain = materials.porcelain.clone();
  toiletPorcelain.color.set(0xe8e5dc);
  toiletPorcelain.roughness = 0.22;
  toiletPorcelain.clearcoat = 0.36;
  const x = worldX(BATHROOM_DIMENSIONS_IN.toilet.centerX);
  const z = worldZ(BATHROOM_DIMENSIONS_IN.toilet.centerZ);
  const contactMaterial = materials.sinkShadow.clone();
  contactMaterial.transparent = true;
  contactMaterial.opacity = 0.16;
  contactMaterial.depthWrite = false;
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), contactMaterial);
  contactShadow.name = "Toilet floor contact shadow";
  contactShadow.position.set(x, 0.026, z + 0.13);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.scale.y = 1.28;
  toilet.add(contactShadow);

  const pedestalProfile = [
    [0.33, 0], [0.4, 0.08], [0.44, 0.3], [0.45, 0.56],
    [0.51, 0.84], [0.59, 1.04], [0.57, 1.13],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const pedestal = new THREE.Mesh(
    new THREE.LatheGeometry(pedestalProfile, 48),
    toiletPorcelain,
  );
  pedestal.name = "Sculpted toilet pedestal";
  pedestal.position.set(x, 0.03, z - 0.02);
  pedestal.scale.z = 1.55;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  toilet.add(pedestal);

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 72, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    toiletPorcelain,
  );
  shell.name = "Sculpted toilet bowl shell";
  shell.position.set(x, 1.43, z - 0.38);
  shell.scale.set(1, 0.9, 1.72);
  shell.castShadow = true;
  shell.receiveShadow = true;
  toilet.add(shell);
  const bowlInteriorMaterial = toiletPorcelain.clone();
  bowlInteriorMaterial.color.set(0xe9e7e0);
  bowlInteriorMaterial.side = THREE.BackSide;
  const bowlInterior = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 72, 28, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    bowlInteriorMaterial,
  );
  bowlInterior.name = "Toilet bowl porcelain interior";
  bowlInterior.position.set(x, 1.415, z - 0.4);
  bowlInterior.scale.set(1, 0.48, 1.66);
  bowlInterior.receiveShadow = true;
  toilet.add(bowlInterior);

  const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 22, 72), toiletPorcelain);
  bowlRim.name = "Toilet bowl rolled rim";
  bowlRim.position.set(x, 1.45, z - 0.38);
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.scale.y = 1.85;
  bowlRim.castShadow = true;
  toilet.add(bowlRim);
  const seatMaterial = toiletPorcelain.clone();
  seatMaterial.color.set(0xeeeae1);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.032, 18, 72), seatMaterial);
  seat.name = "Toilet separate seat ring";
  seat.position.set(x, 1.485, z - 0.38);
  seat.rotation.x = Math.PI / 2;
  seat.scale.y = 1.85;
  seat.castShadow = true;
  toilet.add(seat);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.36, 64), materials.water);
  water.name = "Toilet bowl water";
  water.position.set(x, 1.225, z - 0.48);
  water.rotation.x = -Math.PI / 2;
  water.scale.set(1, 1.62, 1);
  water.renderOrder = 3;
  toilet.add(water);

  const cisternZ = worldZ(BATHROOM_DIMENSIONS_IN.mainRoom[1] + BATHROOM_DIMENSIONS_IN.southeastExtension[1] - 1.12);
  const cistern = box(
    [1.3, 1.58, 0.52],
    toiletPorcelain,
    [x, 1.24, cisternZ],
    { name: "Toilet porcelain cistern", radius: 0.11, segments: 6 },
  );
  const cisternLid = box(
    [1.36, 0.08, 0.53],
    toiletPorcelain,
    [x, 2.06, cisternZ - 0.005],
    { name: "Toilet separate cistern lid", radius: 0.035, segments: 4 },
  );
  const flushButton = cylinder(
    0.105,
    0.035,
    materials.metal,
    [x + 0.24, 2.115, cisternZ - 0.02],
    { name: "Toilet cistern flush button", radialSegments: 32 },
  );
  toilet.add(cistern, cisternLid, flushButton);

  const raisedLid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.045, 72), seatMaterial);
  raisedLid.name = "Toilet raised lid";
  raisedLid.position.set(x, 2.25, z + 0.36);
  raisedLid.rotation.x = Math.PI / 2;
  raisedLid.scale.set(1, 1, 1.4);
  raisedLid.castShadow = true;
  toilet.add(raisedLid);
  for (const xOffset of [-0.34, 0.34]) {
    toilet.add(cylinder(
      0.055,
      0.16,
      materials.metal,
      [x + xOffset, 1.49, z + 0.37],
      { name: "Toilet seat hinge", rotation: [0, 0, Math.PI / 2], radialSegments: 22 },
    ));
  }
  toilet.add(
    cylinder(0.026, 0.46, materials.metal, [x + 0.72, 0.55, z + 0.34], { name: "Toilet vertical water supply pipe", radialSegments: 16 }),
    cylinder(0.026, 0.74, materials.metal, [x + 1.09, 0.78, z + 0.34], { name: "Toilet wall-connected supply pipe", rotation: [0, 0, Math.PI / 2], radialSegments: 16 }),
    cylinder(0.065, 0.12, materials.metal, [x + 1.46, 0.78, z + 0.34], { name: "Toilet supply shutoff", rotation: [0, 0, Math.PI / 2], radialSegments: 20 }),
  );
  toilet.userData.dimensionsInches = {
    width: 20,
    depth: 29,
    center: [BATHROOM_DIMENSIONS_IN.toilet.centerX, BATHROOM_DIMENSIONS_IN.toilet.centerZ],
  };
  toilet.userData.orientation = "faces north into main bathroom";
  toilet.userData.details = ["sculpted pedestal", "seat", "raised lid", "water", "cistern lid", "flush button"];
  root.add(toilet);
  return toilet;
}

function makeLighting(root) {
  const hemisphere = new THREE.HemisphereLight(0xdce9e6, 0x6b5f54, 1.5);
  hemisphere.name = "Bathroom ambient light";
  hemisphere.userData.daylightIntensity = 1.5;
  hemisphere.userData.eveningIntensity = 0.52;
  root.add(hemisphere);

  const daylight = new THREE.DirectionalLight(0xfff4df, 4.2);
  daylight.name = "Bathroom window daylight";
  daylight.position.set(-4.0, 9.4, -7.2);
  daylight.target.position.set(0.7, 2.0, 0.5);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(2048, 2048);
  daylight.shadow.camera.left = -10;
  daylight.shadow.camera.right = 10;
  daylight.shadow.camera.top = 10;
  daylight.shadow.camera.bottom = -10;
  daylight.shadow.bias = -0.00025;
  daylight.userData.daylightIntensity = 4.2;
  daylight.userData.eveningIntensity = 0.18;
  root.add(daylight, daylight.target);

  const ceilingLights = [];
  for (const [xIn, zIn] of [[46, 28.5], [86, 28.5], [115, 59]]) {
    const spot = new THREE.SpotLight(0xffe8c7, 28, 13, Math.PI * 0.28, 0.52, 1.35);
    spot.name = "Bathroom ceiling downlight";
    spot.position.set(
      worldX(xIn),
      (BATHROOM_DIMENSIONS_IN.ceilingHeight - 3.4) * IN,
      worldZ(zIn),
    );
    spot.target.position.set(worldX(xIn), 0, worldZ(zIn));
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.userData.daylightIntensity = 10;
    spot.userData.eveningIntensity = 30;
    root.add(spot, spot.target);
    ceilingLights.push(spot);
  }
  const toiletFill = new THREE.SpotLight(0xffeee0, 7.5, 8, Math.PI * 0.34, 0.72, 1.15);
  toiletFill.name = "Bathroom toilet soft fill";
  toiletFill.position.set(worldX(123), 5.4, worldZ(57));
  toiletFill.target.position.set(
    worldX(BATHROOM_DIMENSIONS_IN.toilet.centerX),
    1.1,
    worldZ(BATHROOM_DIMENSIONS_IN.toilet.centerZ + 2),
  );
  toiletFill.userData.daylightIntensity = 7.5;
  toiletFill.userData.eveningIntensity = 12;
  root.add(toiletFill, toiletFill.target);
  return { hemisphere, daylight, ceilingLights, toiletFill };
}

export function buildBathroom(scene, renderer) {
  const root = new THREE.Group();
  root.name = "Bathroom reconstruction";
  const [roomWidth, roomDepth] = BATHROOM_DIMENSIONS_IN.mainRoom;
  const [, extensionDepth] = BATHROOM_DIMENSIONS_IN.southeastExtension;
  const windowSpec = BATHROOM_DIMENSIONS_IN.window;
  const blockSpec = BATHROOM_DIMENSIONS_IN.glassBlocks;
  const vanitySpec = BATHROOM_DIMENSIONS_IN.vanity;
  const counterSpec = BATHROOM_DIMENSIONS_IN.vanityCounter;
  const doorwaySpec = BATHROOM_DIMENSIONS_IN.showerDoorway;
  const pocketSpec = BATHROOM_DIMENSIONS_IN.showerPocketPartition;
  const doorSpec = BATHROOM_DIMENSIONS_IN.showerPocketDoor;
  root.userData.dimensionsInches = {
    mainRoom: [...BATHROOM_DIMENSIONS_IN.mainRoom],
    southeastExtension: [...BATHROOM_DIMENSIONS_IN.southeastExtension],
    overallEnvelope: [roomWidth, roomDepth + extensionDepth],
    ceilingHeight: BATHROOM_DIMENSIONS_IN.ceilingHeight,
    wallThickness: 4.5,
    shower: [BATHROOM_DIMENSIONS_IN.shower.width, BATHROOM_DIMENSIONS_IN.shower.depth],
    window: {
      width: windowSpec.width,
      height: windowSpec.height,
      sillHeight: 0,
      glassBlockGrid: [blockSpec.columns, blockSpec.rows],
    },
    glassBlock: [blockSpec.face, blockSpec.face, blockSpec.depth],
    vanity: [vanitySpec.width, vanitySpec.depth, 28],
    vanityCounter: [counterSpec.width, counterSpec.depth, counterSpec.thickness],
    vanityStonePier: [24, counterSpec.depth, 28],
    vanityStoneBacksplash: [56, 1.25, 8],
    showerPocketPartition: [pocketSpec.width, pocketSpec.length, pocketSpec.height],
    showerPocketDoor: [doorSpec.thickness, doorSpec.height, doorSpec.width],
    showerDoorwayMolding: [doorwaySpec.moldingDepth, doorwaySpec.width, doorwaySpec.outerCrownHeight],
    showerDoorwayRegion: [doorwaySpec.bayZ, doorwaySpec.bayZ + doorwaySpec.bayWidth],
    showerFrontMarbleWainscot: [0.75, doorwaySpec.z, 36],
    mainRoomBaseMolding: [0.625, 4.5],
    showerWetWallWainscot: [0.5, 36],
    showerCreamTile: [4, 12, 0.375],
    showerRecessedNiche: [16, 24, 3.5],
    showerSolidPrismBench: [22, 17, 15],
    entryOpening: {
      x: BATHROOM_DIMENSIONS_IN.entryOpening.x,
      width: BATHROOM_DIMENSIONS_IN.entryOpening.width,
      height: BATHROOM_DIMENSIONS_IN.entryOpening.height,
      doorInstalled: false,
    },
  };
  root.userData.planAssumptions = {
    sourceScaleInchesPerPixel: null,
    dimensionsAreProvisional: false,
    measuredEnvelopeApplied: true,
    suppliedMeasurementsInches: {
      ceilingHeight: 96,
      showerLongWall: BATHROOM_DIMENSIONS_IN.shower.depth,
      showerWidth: BATHROOM_DIMENSIONS_IN.shower.width,
      windowWidth: 24,
      wallAfterWindow: 65,
    },
    relationshipsPreserved: true,
  };
  root.userData.showerFinish = {
    system: "two-zone wet-wall finish",
    finishBreakYInches: SHOWER_WAINSCOT_HEIGHT_IN,
    lowerFinish: "flat continuous counter-breccia marble wainscot",
    upperFinish: "warm cream vertical rectangular tile",
    wainscotDepthInches: SHOWER_FINISH_DEPTH_IN,
    creamTileModuleInches: [
      SHOWER_CREAM_TILE_WIDTH_IN,
      SHOWER_CREAM_TILE_HEIGHT_IN,
      SHOWER_CREAM_TILE_DEPTH_IN,
    ],
    creamTileJointInches: SHOWER_CREAM_TILE_JOINT_IN,
    primaryWetFieldCount: 4,
    primaryWainscotCount: 4,
    primaryCreamTileCount: 232,
    nominalCreamTileGridCellCount: 230,
    installedCreamTileModuleCount: 224,
    nicheBoundaryClippedModuleCount: 24,
    richCreamReferencePaletteHex: ["#b7a274", "#b9a477", "#b5a070", "#baa77a"],
    richCreamGroutHex: "#927d59",
    doorwayFasciaIncluded: true,
    sourceAsset: "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
  };
  root.userData.relationships = {
    windowImmediatelyAdjacentToShower: true,
    windowUsesClearWavyGlassBlocks: true,
    countertopSpansFullWindow: true,
    countertopOffsetLeftFromVanityInches: 48,
    vanityBaseFloorStanding: true,
    curvedDimensionalMarbleUpstandEndsAtXInches: 120,
    marbleUpstandProfile: "top-right 4-inch quarter round",
    mirrorExtendsBehindMarbleUpstand: true,
    vanityCabinetGrainParallelToWall: true,
    dryFloorIsSeamlessWarmMineral: true,
    architecturalWallsUseWarmMineralFinish: true,
    eastWallUsesPlainPlasterAboveMarbleBase: true,
    countertopRightAlignedWithVanityBase: true,
    countertopMountedToOpaqueShowerPartition: true,
    sinkCenteredOnVanityBase: true,
    sinkMirrorAndVanityCenterlineXInches: BATHROOM_DIMENSIONS_IN.sink.centerX,
    counterWallSegmentStationsInches: [40, 64, 88, 129],
    measuredNorthWallRunInches: [40, 24, 65],
    mainRoomDepthInches: 65,
    toiletPocketAddsDepthInches: 19,
    overallPlanDepthInches: 84,
    entryOpeningHasNoDoor: true,
    showerIsCurbless: true,
    showerRearHalfIsOpaquePocketWall: true,
    showerFrontHalfHasPocketSlidingGlassDoor: true,
    showerDoorSlidesIntoRearOpaqueHalf: true,
    showerDoorHasFlatCrownedSquaredArch: true,
    showerDoorwayCenteredInFrontHalf: true,
    showerDoorwayCenterZInches: doorwaySpec.bayZ + doorwaySpec.bayWidth * 0.5,
    showerDoorwayEqualSideMarginsInches: (doorwaySpec.bayWidth - doorwaySpec.width) * 0.5,
    showerDoorwayMoldingUsesCounterMarble: true,
    showerDoorwayMoldingIsPhysicallyProfiled: true,
    showerClosedHalfMarbleToCounterTop: true,
    showerFrontMarbleWainscotHeightInches: 36,
    showerFrontMarbleWainscotReachesDoorwayMolding: true,
    mainRoomHasMarbleBaseMolding: true,
    mainRoomMarbleBaseHeightInches: 4.5,
    showerDoorHasNoHinges: true,
    showerDoorHasNoCenterMullion: true,
    showerDoorwayHasNoThreshold: true,
    showerUsesFullWestWall: true,
    showerNorthReturnStopsAtPocketPartition: true,
    showerUsesFlatContinuousMarbleWainscot: true,
    showerUsesVerticalCreamRectangularTileAboveWainscot: true,
    showerTileUsesRichHoneyCreamPalette: true,
    showerHasPairedOpposingRecessedMarbleNiches: true,
    showerNichesHavePhysicalWallTileAndLinerApertures: true,
    showerFixturesAreOnDoorSideSouthWall: true,
    showerBenchIsOnOpposingNonFixtureNorthWall: true,
    showerBenchIsSolidElongatedRectangularPrism: true,
    oldFourFootShowerStonePanelsRemoved: true,
    dippedCeramicTilesRemoved: true,
    containsBathtub: false,
  };
  const materials = makeMaterials(renderer);
  makeRoomFloor(root, materials);
  const shell = makeRoomShell(root, materials);
  const wallTiles = makeDryWallTileSystem(root, materials);
  const baseMolding = makeMainRoomMarbleBaseMolding(root, materials);
  const window = makeWindow(root, materials);
  const greenery = makeExteriorGarden(root, materials);
  const shower = makeShower(root, materials);
  const vanity = makeVanity(root, materials);
  const toilet = makeToilet(root, materials);
  toilet.position.z -= TILE_FINISH_BUILDUP_FT + 0.01;
  toilet.userData.tileFinishClearanceInches = (TILE_FINISH_BUILDUP_FT + 0.01) * 12;
  const lights = makeLighting(root);
  scene.add(root);
  return {
    root,
    materials,
    shell,
    wallTiles,
    baseMolding,
    window,
    greenery,
    shower,
    vanity,
    toilet,
    lights,
  };
}

export function setBathroomShowerDoorOpen(bathroom, requestedOpen) {
  if (typeof requestedOpen !== "boolean") {
    throw new TypeError("Bathroom shower door state must be a boolean.");
  }
  const door = bathroom?.root?.getObjectByName("Bathroom pocket sliding shower door");
  if (!door) throw new Error("Bathroom pocket sliding shower door is not available.");
  const centerZInches = requestedOpen
    ? door.userData.openCenterZInches
    : door.userData.closedCenterZInches;
  door.position.z = worldZ(centerZInches);
  door.userData.open = requestedOpen;
  door.userData.activeBoundsZInches = requestedOpen
    ? [...door.userData.openBoundsZInches]
    : [...door.userData.closedBoundsZInches];
  bathroom.shower.userData.slidingDoorOpen = requestedOpen;
  return {
    open: requestedOpen,
    centerZInches,
    travelInches: door.userData.travelInches,
  };
}

export function setBathroomAtmosphere(bathroom, evening, scene) {
  bathroom.root.traverse((object) => {
    if (!object.isLight) return;
    const next = evening
      ? object.userData.eveningIntensity
      : object.userData.daylightIntensity;
    if (next !== undefined) object.intensity = next;
  });
  scene.background.set(evening ? 0x1c2422 : 0xaeb9b2);
  scene.fog.color.set(evening ? 0x1c2422 : 0xc8cec7);
}
