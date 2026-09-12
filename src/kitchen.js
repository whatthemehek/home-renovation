import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import wallCabinetWalnutUrl from "../assets/textures/walnut-wall-cabinet-light.png";
import islandFlutingWalnutUrl from "../assets/textures/walnut-island-fluting-dark.png";
import brecciaImperialeAlbedoUrl from "../assets/textures/breccia-imperiale-master-albedo.png";
import brecciaImperialeNormalUrl from "../assets/textures/breccia-imperiale-master-normal.png";
import brecciaImperialeRoughnessUrl from "../assets/textures/breccia-imperiale-master-roughness.png";
import brecciaImperialeAoUrl from "../assets/textures/breccia-imperiale-master-ao.png";
import {
  makeArtTexture,
  makeBrushedMetalTexture,
  makeDisplayTexture,
  makeLeatherTexture,
  makeLimestoneTexture,
  makeOnyxTexture,
  makePatinatedBrassTexture,
  makePlasterTexture,
} from "./textures.js";

const TAU = Math.PI * 2;

// Master plan datums. The finished oven-wall face—not its carcass or a
// projecting handle—is the origin for the 50-inch walking path.
const OVERALL_BACK_DATUM_Z = -10.025;
const OVEN_WALL_DEPTH = 28 / 12;
const OVEN_WALL_FINISHED_FACE_Z = OVERALL_BACK_DATUM_Z + OVEN_WALL_DEPTH;
const OVEN_WALL_FACE_THICKNESS = 0.1;
const OVEN_WALL_FACE_CENTER_Z = OVEN_WALL_FINISHED_FACE_Z - OVEN_WALL_FACE_THICKNESS * 0.5;
const OVEN_WALL_DEPTH_CENTER_Z = OVERALL_BACK_DATUM_Z + OVEN_WALL_DEPTH * 0.5;
// Keep the structural carcass behind the two-inch sculpted facade profile.
// The remaining eighth-inch air gap prevents the 1.5-inch recessed fields
// and their back edges from colliding with the cabinet bodies.
const OVEN_WALL_CARCASS_FACE_CLEARANCE = 0.925 / 12;
const OVEN_WALL_CARCASS_DEPTH = (
  OVEN_WALL_DEPTH - OVEN_WALL_FACE_THICKNESS - OVEN_WALL_CARCASS_FACE_CLEARANCE
);
const OVEN_WALL_CARCASS_CENTER_Z = (
  OVERALL_BACK_DATUM_Z + OVEN_WALL_CARCASS_DEPTH * 0.5
);
const WALL_CEILING_UNDERSIDE_Y = 106 / 12;
const WALL_TOP_FRAME_HEIGHT = 6 / 12;
const OVEN_FEATURE_COUNTER_TOP_Y = 36 / 12;
const OVEN_FEATURE_COUNTER_TO_FRAME_Y = 64 / 12;
const COOK_WALL_CABINET_DEPTH = 28 / 12;
const WALL_SIDE_FRAME_WIDTH = 2 / 12;
const CABINET_FLOOR_DATUM_Y = 0.035;
// The full island rib is 1.68 inches wide. On a two-inch pilaster that leaves
// only a 0.16-inch reveal at either edge, which disappears at elevation scale.
// Keep the same raised-rib language and projection, but scale the rib to leave
// a deliberate 0.50-inch recessed walnut reveal on both sides. The wider
// shadow channels keep the narrow pilaster legible at full-room scale.
const WALL_SIDE_FRAME_RIB_WIDTH = 1 / 12;
const WALL_SIDE_FRAME_EDGE_REVEAL_WIDTH = 0.12 / 12;
// Translate each complete facade two inches away from the shared inside corner.
// The inner pilasters move with their walls, so their outer edges terminate on
// the original X=8.45 corner and the 28-inch oven-face Z plane with their full faces exposed.
const OVEN_WALL_RUN_SHIFT_X = -2 / 12;
const COOK_WALL_RUN_SHIFT_Z = 2 / 12;
const WALL_SIDE_FRAME_BOTTOM_Y = 0;
const WALL_TOP_FRAME_BOTTOM_Y = WALL_CEILING_UNDERSIDE_Y - WALL_TOP_FRAME_HEIGHT;
const WALL_CABINET_FINISHED_BOTTOM_Y = CABINET_FLOOR_DATUM_Y;
const WALL_CABINET_FINISHED_HEIGHT = (
  WALL_TOP_FRAME_BOTTOM_Y - WALL_CABINET_FINISHED_BOTTOM_Y
);
const WALL_CABINET_FINISHED_CENTER_Y = (
  WALL_TOP_FRAME_BOTTOM_Y + WALL_CABINET_FINISHED_BOTTOM_Y
) * 0.5;

// One physical Breccia Imperiale master slab. All three tops use unique,
// non-overlapping cuts from this image at the same quarry scale. Pixel rectangles
// use a top-left image origin; texture offsets are converted to WebGL's lower-left UV origin.
const BRECCIA_MASTER_PIXELS = Object.freeze([1672, 941]);
const BRECCIA_MASTER_ASSET = "assets/textures/breccia-imperiale-master-albedo.png";
const BRECCIA_CUTS = Object.freeze({
  island: Object.freeze({
    id: "breccia-island-130x60",
    pixelRect: Object.freeze([37, 37, 1208, 557]),
    physicalSizeInches: Object.freeze([130, 60]),
  }),
  cook: Object.freeze({
    id: "breccia-cook-152.64x28.32",
    pixelRect: Object.freeze([232, 641, 1418, 263]),
    physicalSizeInches: Object.freeze([152.64, 28.32]),
  }),
  ovenFeature: Object.freeze({
    id: "breccia-oven-feature-66x28.96",
    pixelRect: Object.freeze([1260, 20, 269, 613]),
    physicalSizeInches: Object.freeze([66, 28.96]),
  }),
});

function roundedBox(
  size,
  material,
  position = [0, 0, 0],
  {
    radius = 0.025,
    segments = 3,
    rotation = [0, 0, 0],
    castShadow = true,
    receiveShadow = true,
    name = "",
  } = {},
) {
  const safeRadius = Math.min(radius, Math.min(...size) * 0.22);
  const geometry = safeRadius > 0
    ? new RoundedBoxGeometry(size[0], size[1], size[2], segments, safeRadius)
    : new THREE.BoxGeometry(size[0], size[1], size[2]);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.name = name;
  return mesh;
}

function cylinder(
  radius,
  height,
  material,
  position,
  {
    radialSegments = 24,
    rotation = [0, 0, 0],
    castShadow = true,
    receiveShadow = true,
  } = {},
) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, radialSegments),
    material,
  );
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function plane(size, material, position, rotation = [0, 0, 0]) {
  const geometry = new THREE.PlaneGeometry(size[0], size[1]);
  if (geometry.attributes.uv && !geometry.attributes.uv1) {
    geometry.setAttribute("uv1", geometry.attributes.uv.clone());
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.receiveShadow = true;
  return mesh;
}

function setTextureScale(texture, x, y) {
  texture.repeat.set(x, y);
  texture.needsUpdate = true;
  return texture;
}

function loadReferenceWoodTexture(
  url,
  name,
  {
    repeat = [1, 1],
    wrapping = THREE.RepeatWrapping,
  } = {},
) {
  const texture = new THREE.TextureLoader().load(url);
  texture.name = name;
  texture.wrapS = wrapping;
  texture.wrapT = wrapping;
  texture.repeat.set(...repeat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  return texture;
}

function loadStoneMasterTexture(url, name, { srgb = false } = {}) {
  let texture;
  texture = new THREE.TextureLoader().load(url, () => {
    texture.userData.loaded = true;
    for (const cutClone of texture.userData.cutClones) cutClone.needsUpdate = true;
  });
  texture.name = name;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.userData.masterAsset = url;
  texture.userData.masterPixels = [...BRECCIA_MASTER_PIXELS];
  texture.userData.cutClones = [];
  texture.userData.loaded = false;
  return texture;
}

function makeStoneCutTexture(master, cut, channel) {
  const [masterWidth, masterHeight] = BRECCIA_MASTER_PIXELS;
  const [x, y, width, height] = cut.pixelRect;
  // Texture.clone() marks an unloaded clone for upload immediately. Build a
  // transform-only view over the shared Source so no empty-image warnings occur.
  const texture = new THREE.Texture();
  texture.source = master.source;
  texture.flipY = master.flipY;
  texture.format = master.format;
  texture.type = master.type;
  texture.colorSpace = master.colorSpace;
  texture.minFilter = master.minFilter;
  texture.magFilter = master.magFilter;
  texture.anisotropy = master.anisotropy;
  texture.generateMipmaps = master.generateMipmaps;
  texture.name = `Breccia Imperiale ${cut.id} ${channel}`;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.offset.set(x / masterWidth, 1 - (y + height) / masterHeight);
  texture.repeat.set(width / masterWidth, height / masterHeight);
  texture.center.set(0, 0);
  texture.rotation = 0;
  texture.userData = {
    masterAsset: master.userData.masterAsset,
    masterPixels: [...BRECCIA_MASTER_PIXELS],
    stoneCutId: cut.id,
    pixelRect: [...cut.pixelRect],
    normalizedRectTopLeft: [
      x / masterWidth,
      y / masterHeight,
      width / masterWidth,
      height / masterHeight,
    ],
    textureTransform: [
      x / masterWidth,
      1 - (y + height) / masterHeight,
      width / masterWidth,
      height / masterHeight,
    ],
    physicalSizeInches: [...cut.physicalSizeInches],
    channel,
    nonTileable: true,
  };
  master.userData.cutClones.push(texture);
  if (master.userData.loaded && master.image?.complete) texture.needsUpdate = true;
  return texture;
}

function makeStoneCutMaterial(cut, masters) {
  const map = makeStoneCutTexture(masters.albedo, cut, "albedo");
  const normalMap = makeStoneCutTexture(masters.normal, cut, "normal");
  const roughnessMap = makeStoneCutTexture(masters.roughness, cut, "roughness");
  const aoMap = makeStoneCutTexture(masters.ao, cut, "ao");
  aoMap.channel = 1;
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x8c837d,
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap,
    roughness: 0.92,
    aoMap,
    aoMapIntensity: 0.72,
    metalness: 0,
    clearcoat: 0.42,
    clearcoatRoughness: 0.27,
    envMapIntensity: 1.08,
  });
  material.name = `Breccia Imperiale surface — ${cut.id}`;
  material.userData = {
    stoneCutId: cut.id,
    masterAsset: BRECCIA_MASTER_ASSET,
    masterPixels: [...BRECCIA_MASTER_PIXELS],
    pixelRect: [...cut.pixelRect],
    physicalSizeInches: [...cut.physicalSizeInches],
    nonTileable: true,
    pbrChannels: ["albedo", "normal", "roughness", "ao"],
  };
  return material;
}

function remapPlaneUvLongAxisToV(geometry) {
  const uv = geometry.attributes.uv;
  if (!uv) return;
  for (let index = 0; index < uv.count; index += 1) {
    const originalU = uv.getX(index);
    const originalV = uv.getY(index);
    uv.setXY(index, originalV, originalU);
  }
  uv.needsUpdate = true;
  geometry.setAttribute("uv1", uv.clone());
}

function materialSet() {
  const smokedOakMap = loadReferenceWoodTexture(
    wallCabinetWalnutUrl,
    "Reference light grey-brown walnut albedo",
  );
  const smokedOakLongMap = loadReferenceWoodTexture(
    wallCabinetWalnutUrl,
    "Reference light grey-brown walnut albedo — fine long-run scale",
    {
      repeat: [3, 1],
      wrapping: THREE.MirroredRepeatWrapping,
    },
  );
  const islandWalnutMap = loadReferenceWoodTexture(
    islandFlutingWalnutUrl,
    "Reference dark graphite walnut albedo",
  );
  const islandWalnutLongMap = loadReferenceWoodTexture(
    islandFlutingWalnutUrl,
    "Reference dark graphite walnut albedo — fine rail scale",
    {
      repeat: [3, 1],
      wrapping: THREE.MirroredRepeatWrapping,
    },
  );
  const islandWalnutBackingMap = loadReferenceWoodTexture(
    islandFlutingWalnutUrl,
    "Reference dark graphite walnut albedo — fine recessed scale",
    {
      repeat: [3, 1],
      wrapping: THREE.MirroredRepeatWrapping,
    },
  );
  const brecciaMasters = {
    albedo: loadStoneMasterTexture(
      brecciaImperialeAlbedoUrl,
      "Breccia Imperiale single master slab albedo",
      { srgb: true },
    ),
    normal: loadStoneMasterTexture(
      brecciaImperialeNormalUrl,
      "Breccia Imperiale registered master normal",
    ),
    roughness: loadStoneMasterTexture(
      brecciaImperialeRoughnessUrl,
      "Breccia Imperiale registered master roughness",
    ),
    ao: loadStoneMasterTexture(
      brecciaImperialeAoUrl,
      "Breccia Imperiale registered master ambient occlusion",
    ),
  };
  const islandBrecciaMaterial = makeStoneCutMaterial(BRECCIA_CUTS.island, brecciaMasters);
  const cookBrecciaMaterial = makeStoneCutMaterial(BRECCIA_CUTS.cook, brecciaMasters);
  const ovenFeatureBrecciaMaterial = makeStoneCutMaterial(
    BRECCIA_CUTS.ovenFeature,
    brecciaMasters,
  );
  const onyxMap = makeOnyxTexture();
  const limestoneMap = makeLimestoneTexture();
  const plasterMap = makePlasterTexture();
  const steelMap = makeBrushedMetalTexture();
  const patinatedBrassMap = makePatinatedBrassTexture();
  const leatherMap = makeLeatherTexture();

  const materials = {
    plaster: new THREE.MeshStandardMaterial({
      color: 0xf1eee8,
      map: setTextureScale(plasterMap, 5, 4),
      roughness: 0.88,
      metalness: 0,
    }),
    ceiling: new THREE.MeshStandardMaterial({
      color: 0xf1eadf,
      map: plasterMap.clone(),
      bumpMap: plasterMap.clone(),
      bumpScale: 0.012,
      roughness: 0.95,
      metalness: 0,
    }),
    limestone: new THREE.MeshStandardMaterial({
      color: 0xeee7db,
      map: setTextureScale(limestoneMap, 1.2, 1.2),
      bumpMap: limestoneMap,
      bumpScale: 0.018,
      roughness: 0.68,
      metalness: 0,
    }),
    grout: new THREE.MeshStandardMaterial({
      color: 0xbab0a1,
      roughness: 0.95,
      metalness: 0,
    }),
    smokedOak: new THREE.MeshPhysicalMaterial({
      color: 0xb3b6b8,
      map: smokedOakMap,
      roughness: 0.61,
      metalness: 0,
      clearcoat: 0.018,
      clearcoatRoughness: 0.82,
      envMapIntensity: 0.47,
    }),
    smokedOakLong: new THREE.MeshPhysicalMaterial({
      color: 0xb3b6b8,
      map: smokedOakLongMap,
      roughness: 0.61,
      metalness: 0,
      clearcoat: 0.018,
      clearcoatRoughness: 0.82,
      envMapIntensity: 0.47,
    }),
    smokedOakDark: new THREE.MeshPhysicalMaterial({
      color: 0x929497,
      map: smokedOakMap,
      roughness: 0.64,
      metalness: 0,
      clearcoat: 0.01,
      clearcoatRoughness: 0.82,
      envMapIntensity: 0.4,
    }),
    darkWallWalnut: new THREE.MeshPhysicalMaterial({
      color: 0xa79b91,
      map: islandWalnutLongMap,
      roughness: 0.66,
      metalness: 0,
      clearcoat: 0.018,
      clearcoatRoughness: 0.84,
      envMapIntensity: 0.42,
    }),
    flutedWood: new THREE.MeshPhysicalMaterial({
      color: 0xb3b6b8,
      map: smokedOakMap,
      roughness: 0.6,
      metalness: 0,
      clearcoat: 0.02,
      clearcoatRoughness: 0.8,
      envMapIntensity: 0.5,
    }),
    islandWalnut: new THREE.MeshPhysicalMaterial({
      color: 0xa9a4aa,
      map: islandWalnutLongMap,
      roughness: 0.66,
      metalness: 0,
      clearcoat: 0.018,
      clearcoatRoughness: 0.84,
      envMapIntensity: 0.4,
    }),
    islandFluteBacking: new THREE.MeshPhysicalMaterial({
      color: 0x777379,
      map: islandWalnutBackingMap,
      roughness: 0.78,
      metalness: 0,
      clearcoat: 0.008,
      clearcoatRoughness: 0.9,
      envMapIntensity: 0.3,
    }),
    islandFluteRib: new THREE.MeshPhysicalMaterial({
      color: 0xb3adb4,
      map: islandWalnutMap,
      roughness: 0.63,
      metalness: 0,
      clearcoat: 0.02,
      clearcoatRoughness: 0.82,
      envMapIntensity: 0.46,
    }),
    islandFluteGroove: new THREE.MeshStandardMaterial({
      color: 0x343136,
      map: islandWalnutMap,
      roughness: 0.84,
      metalness: 0,
    }),
    marble: cookBrecciaMaterial,
    marbleEdge: new THREE.MeshPhysicalMaterial({
      color: 0x262322,
      roughness: 0.19,
      metalness: 0,
      clearcoat: 0.88,
      clearcoatRoughness: 0.15,
      envMapIntensity: 1.32,
    }),
    marbleSurface: islandBrecciaMaterial,
    ovenFeatureMarble: ovenFeatureBrecciaMaterial,
    onyx: new THREE.MeshPhysicalMaterial({
      color: 0xc1a58e,
      map: onyxMap,
      emissiveMap: onyxMap,
      emissive: 0x472514,
      emissiveIntensity: 0.12,
      roughness: 0.33,
      metalness: 0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.85,
    }),
    onyxSoft: new THREE.MeshPhysicalMaterial({
      color: 0xa78065,
      map: onyxMap,
      emissiveMap: onyxMap,
      emissive: 0x5f2d13,
      emissiveIntensity: 0.22,
      roughness: 0.4,
      metalness: 0,
      clearcoat: 0.24,
    }),
    blackGlass: new THREE.MeshPhysicalMaterial({
      color: 0x030405,
      roughness: 0.14,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.15,
    }),
    ovenSteel: new THREE.MeshStandardMaterial({
      color: 0x67727a,
      map: steelMap,
      roughness: 0.38,
      metalness: 0.91,
      envMapIntensity: 0.84,
    }),
    ovenFrame: new THREE.MeshPhysicalMaterial({
      color: 0x090b0d,
      roughness: 0.3,
      metalness: 0.76,
      clearcoat: 0.32,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.2,
    }),
    ovenGlass: new THREE.MeshPhysicalMaterial({
      color: 0x111820,
      roughness: 0.18,
      metalness: 0.08,
      transmission: 0.32,
      thickness: 0.12,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      clearcoat: 0.96,
      clearcoatRoughness: 0.09,
      envMapIntensity: 0.5,
    }),
    ovenCavity: new THREE.MeshStandardMaterial({
      color: 0x06090c,
      emissive: 0x10161b,
      emissiveIntensity: 0.18,
      roughness: 0.42,
      metalness: 0.12,
    }),
    ovenRack: new THREE.MeshStandardMaterial({
      color: 0x687077,
      map: steelMap,
      emissive: 0x263038,
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.88,
      envMapIntensity: 0.84,
    }),
    ovenDialDark: new THREE.MeshPhysicalMaterial({
      color: 0x15191c,
      roughness: 0.27,
      metalness: 0.82,
      clearcoat: 0.5,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.32,
    }),
    ovenDialLight: new THREE.MeshStandardMaterial({
      color: 0xe2e7e8,
      emissive: 0xaab8bb,
      emissiveIntensity: 0.48,
      roughness: 0.3,
      metalness: 0.48,
      envMapIntensity: 0.9,
    }),
    tintedGlass: new THREE.MeshPhysicalMaterial({
      color: 0x293033,
      roughness: 0.09,
      metalness: 0,
      transmission: 0.58,
      thickness: 0.15,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1,
      envMapIntensity: 1.5,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xbfc1bf,
      map: steelMap,
      roughness: 0.28,
      metalness: 0.96,
      envMapIntensity: 1.5,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x302e2d,
      map: steelMap,
      roughness: 0.32,
      metalness: 0.9,
      envMapIntensity: 1.25,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0x8a674b,
      roughness: 0.3,
      metalness: 0.88,
      envMapIntensity: 1.35,
    }),
    darkBronze: new THREE.MeshStandardMaterial({
      color: 0x43352c,
      roughness: 0.31,
      metalness: 0.9,
      envMapIntensity: 1.2,
    }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xb78943,
      roughness: 0.2,
      metalness: 0.94,
      clearcoat: 0.48,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.65,
    }),
    hoodBrass: new THREE.MeshPhysicalMaterial({
      color: 0xc2a078,
      map: patinatedBrassMap,
      roughness: 0.5,
      metalness: 0.91,
      clearcoat: 0.035,
      clearcoatRoughness: 0.72,
      envMapIntensity: 1.02,
    }),
    hoodBrassEdge: new THREE.MeshPhysicalMaterial({
      color: 0x73533a,
      roughness: 0.48,
      metalness: 0.92,
      clearcoat: 0.025,
      clearcoatRoughness: 0.68,
      envMapIntensity: 0.9,
    }),
    windowSky: new THREE.MeshBasicMaterial({
      color: 0xaebfc2,
      toneMapped: true,
    }),
    windowGlass: new THREE.MeshPhysicalMaterial({
      color: 0xdce6e3,
      roughness: 0.08,
      metalness: 0,
      transmission: 0.32,
      thickness: 0.12,
      transparent: true,
      opacity: 0.58,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.4,
      side: THREE.DoubleSide,
    }),
    shadow: new THREE.MeshStandardMaterial({
      color: 0x100e0e,
      roughness: 0.82,
      metalness: 0,
    }),
    leather: new THREE.MeshPhysicalMaterial({
      color: 0x68493b,
      map: leatherMap,
      bumpMap: leatherMap,
      bumpScale: 0.018,
      roughness: 0.5,
      clearcoat: 0.12,
      clearcoatRoughness: 0.5,
    }),
    whiteCeramic: new THREE.MeshPhysicalMaterial({
      color: 0xf3f0e9,
      roughness: 0.18,
      clearcoat: 0.8,
      clearcoatRoughness: 0.22,
    }),
    warmCeramic: new THREE.MeshPhysicalMaterial({
      color: 0x9c7760,
      roughness: 0.38,
      clearcoat: 0.32,
    }),
    plant: new THREE.MeshStandardMaterial({
      color: 0x364337,
      roughness: 0.76,
      side: THREE.DoubleSide,
    }),
    charcoal: new THREE.MeshStandardMaterial({
      color: 0x171717,
      roughness: 0.61,
    }),
    scaleFigure: new THREE.MeshPhysicalMaterial({
      color: 0x827a76,
      roughness: 0.84,
      metalness: 0,
      clearcoat: 0.025,
      clearcoatRoughness: 0.9,
      envMapIntensity: 0.48,
    }),
    warmLight: new THREE.MeshStandardMaterial({
      color: 0xffd6a3,
      emissive: 0xffa95a,
      emissiveIntensity: 3.2,
      roughness: 0.4,
    }),
    coolLight: new THREE.MeshStandardMaterial({
      color: 0xfff7e8,
      emissive: 0xffd9ad,
      emissiveIntensity: 1.45,
      roughness: 0.3,
    }),
  };

  materials.smokedOak.userData.textureAsset = "assets/textures/walnut-wall-cabinet-light.png";
  materials.smokedOak.userData.finish = "reference light grey-brown walnut";
  materials.smokedOakLong.userData.textureAsset = "assets/textures/walnut-wall-cabinet-light.png";
  materials.smokedOakLong.userData.finish = "reference light grey-brown walnut at long-run scale";
  materials.smokedOakDark.userData.textureAsset = "assets/textures/walnut-wall-cabinet-light.png";
  materials.darkWallWalnut.userData.textureAsset = "assets/textures/walnut-island-fluting-dark.png";
  materials.darkWallWalnut.userData.finish = "reference dark graphite-taupe wall framing";
  materials.darkWallWalnut.userData.finishTone = "dark-frame";
  materials.flutedWood.userData.textureAsset = "assets/textures/walnut-wall-cabinet-light.png";
  materials.islandWalnut.userData.textureAsset = "assets/textures/walnut-island-fluting-dark.png";
  materials.islandWalnut.userData.finish = "reference dark graphite walnut";
  materials.islandFluteBacking.userData.textureAsset = "assets/textures/walnut-island-fluting-dark.png";
  materials.islandFluteBacking.userData.finish = "reference dark graphite walnut recessed backing";
  materials.islandFluteRib.userData.textureAsset = "assets/textures/walnut-island-fluting-dark.png";
  materials.islandFluteGroove.userData.textureAsset = "assets/textures/walnut-island-fluting-dark.png";
  materials.ovenSteel.userData.finish = "cool gray brushed steel";
  materials.ovenGlass.userData.finish = "cool smoked glass";
  materials.marbleEdge.userData.finish = "polished Breccia Imperiale slab edge";
  materials.stoneSystem = {
    master: {
      asset: BRECCIA_MASTER_ASSET,
      pixels: [...BRECCIA_MASTER_PIXELS],
      channelAssets: {
        albedo: "assets/textures/breccia-imperiale-master-albedo.png",
        normal: "assets/textures/breccia-imperiale-master-normal.png",
        roughness: "assets/textures/breccia-imperiale-master-roughness.png",
        ao: "assets/textures/breccia-imperiale-master-ao.png",
      },
      textures: brecciaMasters,
      nonTileable: true,
    },
    cuts: {
      island: materials.marbleSurface.userData,
      cook: materials.marble.userData,
      ovenFeature: materials.ovenFeatureMarble.userData,
    },
  };

  materials.ceiling.map.repeat.set(7, 6);
  materials.ceiling.map.wrapS = THREE.RepeatWrapping;
  materials.ceiling.map.wrapT = THREE.RepeatWrapping;

  return materials;
}

function buildFloor(root, materials) {
  const group = new THREE.Group();
  group.name = "Limestone floor";
  group.add(
    roundedBox([22.2, 0.12, 23.15], materials.grout, [0.2, -0.09, 1.475], {
      radius: 0,
      castShadow: false,
      name: "Grout bed",
    }),
  );

  const tileSize = 3.52;
  const gap = 0.035;
  const variants = [0xd9d1c5, 0xd1c9bd, 0xe0d8cc, 0xccc4b8].map((color, index) => {
    const material = materials.limestone.clone();
    material.color.setHex(color);
    material.roughness += index * 0.012;
    return material;
  });

  let tileIndex = 0;
  for (let x = -9.55; x <= 9.7; x += tileSize) {
    for (let z = -9.55; z <= 11.1; z += tileSize) {
      const tile = roundedBox(
        [tileSize - gap, 0.065, tileSize - gap],
        variants[tileIndex % variants.length],
        [x, 0, z],
        { radius: 0.012, segments: 2, castShadow: false },
      );
      tileIndex += 1;
      group.add(tile);
    }
  }
  root.add(group);
}

function buildRoomShell(root, materials) {
  const shell = new THREE.Group();
  shell.name = "Architectural shell";
  const wallBottomY = -0.035;
  const wallTopY = WALL_CEILING_UNDERSIDE_Y + 0.145;
  const wallHeight = wallTopY - wallBottomY;
  const wallCenterY = (wallTopY + wallBottomY) * 0.5;
  const ceilingThickness = 0.2;
  const ceilingCenterY = WALL_CEILING_UNDERSIDE_Y + ceilingThickness * 0.5;

  shell.add(
    roundedBox([13.94, wallHeight, 0.22], materials.plaster, [-3.63, wallCenterY, -9.96], {
      radius: 0,
      castShadow: false,
      name: "Main kitchen back partition",
    }),
    roundedBox([0.22, wallHeight, 22.81], materials.plaster, [-10.6, wallCenterY, 1.445], {
      radius: 0,
      castShadow: false,
      name: "Left wall",
    }),
    roundedBox([0.22, wallHeight, 22.81], materials.plaster, [11.15, wallCenterY, 1.445], {
      radius: 0,
      castShadow: false,
      name: "Right wall",
    }),
    roundedBox([21.75, wallHeight, 0.22], materials.plaster, [0.275, wallCenterY, 12.85], {
      radius: 0,
      castShadow: false,
      name: "Front wall",
    }),
    roundedBox([21.75, ceilingThickness, 22.65], materials.ceiling, [0.275, ceilingCenterY, 1.445], {
      radius: 0,
      castShadow: false,
      name: "Ceiling",
    }),
  );

  // The ceiling is intentionally uninterrupted limewash: no dark tray reveal.

  // Wide front glazing reads as the daylight source behind the hero camera.
  const window = new THREE.Group();
  const frameZ = 12.69;
  window.add(
    roundedBox([18.1, 0.12, 0.12], materials.darkBronze, [0, 8.7, frameZ], { radius: 0 }),
    roundedBox([18.1, 0.12, 0.12], materials.darkBronze, [0, 0.75, frameZ], { radius: 0 }),
    roundedBox([0.12, 7.95, 0.12], materials.darkBronze, [-9.05, 4.72, frameZ], { radius: 0 }),
    roundedBox([0.12, 7.95, 0.12], materials.darkBronze, [9.05, 4.72, frameZ], { radius: 0 }),
  );
  for (const x of [-4.5, 0, 4.5]) {
    window.add(
      roundedBox([0.065, 7.95, 0.1], materials.darkBronze, [x, 4.72, frameZ - 0.01], {
        radius: 0,
      }),
    );
  }
  shell.add(window);
  root.add(shell);
}

function addVerticalFlutes(
  parent,
  {
    width,
    height,
    depth,
    position,
    material,
    spacing = 0.18,
    ribWidth = 0.14,
    radius = 0.01,
    facing = "z",
    name = "Raised vertical walnut fluting",
    fitEdges = false,
  },
) {
  const count = fitEdges
    ? Math.max(1, Math.round((width - ribWidth) / spacing) + 1)
    : Math.max(1, Math.floor(width / spacing));
  const fittedSpacing = fitEdges && count > 1
    ? (width - ribWidth) / (count - 1)
    : spacing;
  const geometry = facing === "z"
    ? new THREE.BoxGeometry(ribWidth, height, depth)
    : new THREE.BoxGeometry(depth, height, ribWidth);
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const usedSpan = (count - 1) * fittedSpacing;
  for (let i = 0; i < count; i += 1) {
    const offset = -usedSpan * 0.5 + i * fittedSpacing;
    if (facing === "z") dummy.position.set(position[0] + offset, position[1], position[2]);
    else dummy.position.set(position[0], position[1], position[2] + offset);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.name = name;
  mesh.userData.fluting = {
    spacing: fittedSpacing,
    nominalSpacing: spacing,
    ribWidth,
    depth,
    radius,
    count,
    facing,
    fitEdges,
  };
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const REFERENCE_PANEL_PROFILE_INCHES = Object.freeze({
  profileDepth: 2,
  frontThickness: 0.5,
  lightFaceInset: 1.5,
  jointWidth: 3 / 16,
  jointInset: 3 / 16,
  frameWidth: 0.5,
  easedRadius: 1 / 16,
  pullProjection: 0.24,
});

function addSculptedPanelGrid(sourceMeshes, materials, {
  name,
  frontAxis,
  frontSign,
  rows = 1,
  columns = 1,
  rowDatums = null,
  addDrawerPulls = false,
}) {
  if (!sourceMeshes.length) return null;
  const parent = sourceMeshes[0].parent;
  if (!parent || sourceMeshes.some((mesh) => mesh.parent !== parent)) {
    throw new Error(`${name} source fronts must share one parent.`);
  }
  const spanAxis = frontAxis === "z" ? "x" : "z";
  const bounds = new THREE.Box3();
  bounds.makeEmpty();
  const frontDatums = [];
  sourceMeshes.forEach((mesh) => {
    mesh.geometry.computeBoundingBox();
    mesh.updateMatrix();
    const localBounds = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix);
    bounds.union(localBounds);
    frontDatums.push(frontSign > 0 ? localBounds.max[frontAxis] : localBounds.min[frontAxis]);
    mesh.visible = false;
    mesh.userData.logicalEnvelopeProxy = true;
    mesh.userData.referencePanelSculptingReplacement = name;
  });
  const finishedFace = frontDatums.reduce((sum, value) => sum + value, 0) / frontDatums.length;
  if (frontDatums.some((value) => Math.abs(value - finishedFace) > 0.002)) {
    throw new Error(`${name} source fronts do not share one finished-face datum.`);
  }

  const group = new THREE.Group();
  group.name = name;
  const profileDepth = REFERENCE_PANEL_PROFILE_INCHES.profileDepth / 12;
  const frontThickness = REFERENCE_PANEL_PROFILE_INCHES.frontThickness / 12;
  const lightFaceInset = REFERENCE_PANEL_PROFILE_INCHES.lightFaceInset / 12;
  const jointWidth = REFERENCE_PANEL_PROFILE_INCHES.jointWidth / 12;
  const jointInset = REFERENCE_PANEL_PROFILE_INCHES.jointInset / 12;
  const frameWidth = REFERENCE_PANEL_PROFILE_INCHES.frameWidth / 12;
  const easedRadius = REFERENCE_PANEL_PROFILE_INCHES.easedRadius / 12;
  const spanMin = bounds.min[spanAxis];
  const spanMax = bounds.max[spanAxis];
  const yMin = bounds.min.y;
  const yMax = bounds.max.y;
  const span = spanMax - spanMin;
  const height = yMax - yMin;
  const spanCenter = (spanMin + spanMax) * 0.5;
  const yCenter = (yMin + yMax) * 0.5;
  const profileBack = finishedFace - frontSign * profileDepth;

  function addDetail(detailName, detailSpan, detailHeight, detailDepth, spanPosition, yPosition, normalPosition, material, role, castShadow = true) {
    const size = frontAxis === "z"
      ? [detailSpan, detailHeight, detailDepth]
      : [detailDepth, detailHeight, detailSpan];
    const position = frontAxis === "z"
      ? [spanPosition, yPosition, normalPosition]
      : [normalPosition, yPosition, spanPosition];
    const detail = roundedBox(size, material, position, {
      radius: Math.min(easedRadius, detailSpan * 0.2, detailHeight * 0.2, detailDepth * 0.2),
      segments: 3,
      castShadow,
      receiveShadow: true,
      name: `${name} ${detailName}`,
    });
    detail.userData = {
      cabinetFrontDetail: true,
      role,
      finishTone: material === materials.smokedOak
        ? "light-front"
        : role === "jointBacking"
          ? "shadow-joint"
          : "dark-frame",
      frontAxis,
      frontSign,
    };
    group.add(detail);
    return detail;
  }

  const frameNormal = (finishedFace + profileBack) * 0.5;
  addDetail("top proud rail", span, frameWidth, profileDepth, spanCenter, yMax - frameWidth * 0.5, frameNormal, materials.darkWallWalnut, "topRail");
  addDetail("bottom proud rail", span, frameWidth, profileDepth, spanCenter, yMin + frameWidth * 0.5, frameNormal, materials.darkWallWalnut, "bottomRail");
  addDetail("left proud stile", frameWidth, height - frameWidth * 2, profileDepth, spanMin + frameWidth * 0.5, yCenter, frameNormal, materials.darkWallWalnut, "leftStile");
  addDetail("right proud stile", frameWidth, height - frameWidth * 2, profileDepth, spanMax - frameWidth * 0.5, yCenter, frameNormal, materials.darkWallWalnut, "rightStile");

  const innerSpan = span - (frameWidth + jointWidth) * 2;
  const innerHeight = height - (frameWidth + jointWidth) * 2;
  const jointDepth = profileDepth - lightFaceInset - jointInset;
  const jointNormal = profileBack + frontSign * jointDepth * 0.5;
  addDetail("recessed continuous joint backing", innerSpan, innerHeight, jointDepth, spanCenter, yCenter, jointNormal, materials.shadow, "jointBacking", false);

  const cellSpan = (innerSpan - jointWidth * (columns - 1)) / columns;
  const innerBottom = yMin + frameWidth + jointWidth;
  const innerTop = yMax - frameWidth - jointWidth;
  const resolvedRowDatums = rowDatums ?? Array.from(
    { length: Math.max(0, rows - 1) },
    (_, index) => innerBottom
      + ((innerHeight - jointWidth * (rows - 1)) / rows + jointWidth) * (index + 1)
      - jointWidth * 0.5,
  );
  if (
    resolvedRowDatums.length !== Math.max(0, rows - 1)
    || resolvedRowDatums.some((datum, index) => (
      datum <= innerBottom
      || datum >= innerTop
      || (index > 0 && datum <= resolvedRowDatums[index - 1])
    ))
  ) {
    throw new Error(`${name} has invalid row datums.`);
  }
  const rowBounds = Array.from({ length: rows }, (_, row) => [
    row === 0 ? innerBottom : resolvedRowDatums[row - 1] + jointWidth * 0.5,
    row === rows - 1 ? innerTop : resolvedRowDatums[row] - jointWidth * 0.5,
  ]);
  const fieldNormal = profileBack + frontSign * frontThickness * 0.5;
  for (let row = 0; row < rows; row += 1) {
    const [rowBottom, rowTop] = rowBounds[row];
    const cellHeight = rowTop - rowBottom;
    const cellY = (rowBottom + rowTop) * 0.5;
    for (let column = 0; column < columns; column += 1) {
      const cellSpanPosition = spanMin + frameWidth + jointWidth + cellSpan * 0.5 + column * (cellSpan + jointWidth);
      const field = addDetail(
        `light slab field r${row + 1}c${column + 1}`,
        cellSpan,
        cellHeight,
        frontThickness,
        cellSpanPosition,
        cellY,
        fieldNormal,
        materials.smokedOak,
        "field",
      );
      field.userData.row = row + 1;
      field.userData.column = column + 1;
      if (addDrawerPulls) {
        const pullSpan = Math.min(cellSpan * 0.48, 9 / 12);
        const pullHeight = 0.18 / 12;
        const pullDepth = REFERENCE_PANEL_PROFILE_INCHES.pullProjection / 12;
        const pullNormal = finishedFace + frontSign * pullDepth * 0.5;
        const pullY = cellY + cellHeight * 0.5 - 0.72 / 12;
        const pull = addDetail(
          `drawer pull r${row + 1}c${column + 1}`,
          pullSpan,
          pullHeight,
          pullDepth,
          cellSpanPosition,
          pullY,
          pullNormal,
          materials.darkBronze,
          "drawerPull",
        );
        pull.userData.finishTone = "hardware";
        pull.userData.recessedPanelHardwareMount = true;
        pull.userData.generatedForSculptedPanel = true;
        pull.userData.mountingExtensionInches = lightFaceInset * 12;
        pull.userData.roomFacePreserved = true;
        [-1, 1].forEach((direction, mountIndex) => {
          const mount = addDetail(
            `drawer pull r${row + 1}c${column + 1} mount post ${mountIndex + 1}`,
            0.18 / 12,
            0.18 / 12,
            lightFaceInset,
            cellSpanPosition + direction * pullSpan * 0.3,
            pullY,
            finishedFace - frontSign * lightFaceInset * 0.5,
            materials.darkBronze,
            "drawerPullMount",
          );
          mount.userData.finishTone = "hardware";
          mount.userData.recessedPanelHardwareMountPost = true;
          mount.userData.mountingExtensionInches = lightFaceInset * 12;
          mount.userData.forHardware = pull.name;
        });
      }
    }
  }

  group.userData = {
    referencePanelSculpting: true,
    sculptingLanguage: "thick flush slabs, recessed joints, proud perimeter framing",
    sourceFrontNames: sourceMeshes.map(({ name: sourceName }) => sourceName),
    rows,
    columns,
    fieldCount: rows * columns,
    rowDatumsInches: resolvedRowDatums.map((datum) => datum * 12),
    finishedFaceDatumInches: finishedFace * 12,
    frontAxis,
    frontSign,
    profileDepthInches: profileDepth * 12,
    frontThicknessInches: frontThickness * 12,
    lightFaceInsetInches: lightFaceInset * 12,
    frameProjectionInches: lightFaceInset * 12,
    jointWidthInches: jointWidth * 12,
    jointInsetInches: jointInset * 12,
    frameWidthInches: frameWidth * 12,
    easedRadiusInches: easedRadius * 12,
    outerEnvelopeInches: {
      span: span * 12,
      height: height * 12,
      bottom: yMin * 12,
      top: yMax * 12,
    },
    preservesSourceEnvelope: true,
  };
  parent.add(group);
  return group;
}

function applyReferencePanelSculpting(root, materials) {
  const byName = (name) => {
    const matches = [];
    root.traverse((object) => {
      if (object.isMesh && object.name === name) matches.push(object);
    });
    return matches;
  };
  const sculpt = (sourceNames, options) => {
    const sourceMeshes = sourceNames.flatMap(byName);
    if (!sourceMeshes.length) throw new Error(`${options.name} has no source fronts.`);
    return addSculptedPanelGrid(sourceMeshes, materials, options);
  };

  sculpt(["Feature base even-grid blue-walnut cabinet front"], {
    name: "Reference-sculpted 66-inch feature-base drawer grid",
    frontAxis: "z",
    frontSign: 1,
    rows: 2,
    columns: 2,
  });
  sculpt([
    "Tall cabinet matched lower blue-walnut drawer front",
    "Tall cabinet blue-walnut upper door",
  ], {
    name: "Reference-sculpted 24-inch tall-column front",
    frontAxis: "z",
    frontSign: 1,
    rows: 3,
    rowDatums: [17.435 / 12, 34.75 / 12],
  });
  sculpt([
    "Lower oven-bay walnut drawer front",
    "Upper oven-bay walnut drawer front",
  ], {
    name: "Reference-sculpted oven-bay lower drawer stack",
    frontAxis: "z",
    frontSign: 1,
    rows: 2,
    rowDatums: [18.93 / 12],
  });
  sculpt(["Upper oven-bay walnut cabinet front"], {
    name: "Reference-sculpted upper oven-bay cabinet front",
    frontAxis: "z",
    frontSign: 1,
  });
  sculpt([
    "Left 84-inch paneled refrigerator front",
    "Left 16-inch refrigerator upper cabinet front",
  ], {
    name: "Reference-sculpted left 32-inch tower front",
    frontAxis: "x",
    frontSign: -1,
    rows: 2,
    rowDatums: [84 / 12],
  });
  sculpt([
    "Right mirrored 84-inch tower front",
    "Right mirrored 16-inch upper cabinet front",
  ], {
    name: "Reference-sculpted right 32-inch tower front",
    frontAxis: "x",
    frontSign: -1,
    rows: 2,
    rowDatums: [84 / 12],
  });
  sculpt(["Exact 45-inch left window storage bay"], {
    name: "Reference-sculpted left 45-inch cook-base drawer stack",
    frontAxis: "x",
    frontSign: -1,
    rows: 2,
    addDrawerPulls: true,
  });
  sculpt(["Exact 60-inch centered hood-zone base module"], {
    name: "Reference-sculpted center 60-inch cook-base four-drawer grid",
    frontAxis: "x",
    frontSign: -1,
    rows: 2,
    columns: 2,
    addDrawerPulls: true,
  });
  sculpt(["Exact 45-inch right window storage bay"], {
    name: "Reference-sculpted right 45-inch cook-base drawer stack",
    frontAxis: "x",
    frontSign: -1,
    rows: 2,
    addDrawerPulls: true,
  });

  let legacyHardwareMountedCount = 0;
  let legacyHardwareMountPostCount = 0;
  const addHardwareMountsToRecessedFields = (
    names,
    frontAxis,
    frontSign,
    finishedFace,
  ) => {
    const mountingExtension = REFERENCE_PANEL_PROFILE_INCHES.lightFaceInset / 12;
    names.flatMap(byName).forEach((hardware) => {
      hardware.geometry.computeBoundingBox();
      const bounds = hardware.geometry.boundingBox;
      const planeAxes = ["x", "y", "z"].filter((axis) => axis !== frontAxis);
      const scaledLength = (axis) => (bounds.max[axis] - bounds.min[axis])
        * Math.abs(hardware.scale[axis]);
      const longAxis = planeAxes.reduce(
        (longest, axis) => scaledLength(axis) > scaledLength(longest) ? axis : longest,
        planeAxes[0],
      );
      const shortAxis = planeAxes.find((axis) => axis !== longAxis);
      const normalScale = hardware.scale[frontAxis];
      const hardwareRear = hardware.position[frontAxis] + (
        frontSign > 0 ? bounds.min[frontAxis] : bounds.max[frontAxis]
      ) * normalScale;
      const panelSurface = finishedFace - frontSign * mountingExtension;
      const mountDepth = Math.abs(hardwareRear - panelSurface);
      if (!(mountDepth > 0)) {
        throw new Error(`${hardware.name} has no measurable mounting depth.`);
      }
      const geometryCenter = (axis) => (
        hardware.position[axis]
        + (bounds.min[axis] + bounds.max[axis]) * 0.5 * hardware.scale[axis]
      );
      [-1, 1].forEach((direction, mountIndex) => {
        const position = {
          x: geometryCenter("x"),
          y: geometryCenter("y"),
          z: geometryCenter("z"),
        };
        position[frontAxis] = (hardwareRear + panelSurface) * 0.5;
        position[longAxis] += direction * scaledLength(longAxis) * 0.3;
        position[shortAxis] = geometryCenter(shortAxis);
        const size = { x: 0.18 / 12, y: 0.18 / 12, z: 0.18 / 12 };
        size[frontAxis] = mountDepth;
        const mount = roundedBox(
          [size.x, size.y, size.z],
          hardware.material,
          [position.x, position.y, position.z],
          {
            radius: 0.03 / 12,
            name: `${hardware.name} recessed-panel mount post ${mountIndex + 1}`,
          },
        );
        mount.userData.recessedPanelHardwareMountPost = true;
        mount.userData.mountingExtensionInches = mountingExtension * 12;
        mount.userData.forHardware = hardware.name;
        hardware.parent.add(mount);
        legacyHardwareMountPostCount += 1;
      });
      hardware.userData.recessedPanelHardwareMount = true;
      hardware.userData.generatedForSculptedPanel = false;
      hardware.userData.mountingExtensionInches = mountingExtension * 12;
      hardware.userData.roomFacePreserved = true;
      legacyHardwareMountedCount += 1;
    });
  };
  addHardwareMountsToRecessedFields([
    "Feature base even-grid recessed darkened-brass pull",
    "Tall cabinet matched drawer darkened-brass pull",
    "Tall cabinet upper-door integrated pull",
    "Darkened brass oven-bay recessed S-pull",
  ], "z", 1, OVEN_WALL_FINISHED_FACE_Z);
  addHardwareMountsToRecessedFields([
    "Left refrigerator integrated pull",
    "Right mirrored tower integrated pull",
    "Left upper cabinet integrated pull",
    "Right upper cabinet integrated pull",
  ], "x", -1, 8.45);

  [
    "Feature base even-grid vertical reveal",
    "Feature base even-grid horizontal reveal",
    "Tall cabinet matched drawers horizontal reveal",
    "Measured cook-wall base reveal",
    "Left refrigerator 84-inch horizontal reveal",
    "Right mirrored tower 84-inch horizontal reveal",
    "Left refrigerator boundary reveal",
    "Right mirrored tower boundary reveal",
  ].forEach((detailName) => byName(detailName).forEach((object) => {
    object.visible = false;
    object.userData.replacedByRecessedReferenceJoint = true;
  }));

  const sculptedGroups = [];
  root.traverse((object) => {
    if (object.isGroup && object.userData.referencePanelSculpting) sculptedGroups.push(object);
  });
  root.userData.referencePanelSculpting = {
    enabled: true,
    groupCount: sculptedGroups.length,
    finishedDatumsPreserved: true,
    profileDepthInches: REFERENCE_PANEL_PROFILE_INCHES.profileDepth,
    lightFaceInsetInches: REFERENCE_PANEL_PROFILE_INCHES.lightFaceInset,
    frameProjectionInches: REFERENCE_PANEL_PROFILE_INCHES.lightFaceInset,
    jointWidthInches: REFERENCE_PANEL_PROFILE_INCHES.jointWidth,
    jointInsetInches: REFERENCE_PANEL_PROFILE_INCHES.jointInset,
    frontThicknessInches: REFERENCE_PANEL_PROFILE_INCHES.frontThickness,
    legacyHardwareMountedCount,
    generatedHardwareMountedCount: 8,
    hardwareMountPostCount: legacyHardwareMountPostCount + 16,
    woodFinishAssignmentsPreserved: true,
    darkFinishAsset: "assets/textures/walnut-island-fluting-dark.png",
    lightFinishAsset: "assets/textures/walnut-wall-cabinet-light.png",
    cookBaseDrawerSchedule: {
      left: { columns: 1, rows: 2 },
      center: { columns: 2, rows: 2 },
      right: { columns: 1, rows: 2 },
    },
    upperPanelDatumsInches: { tower: [84, 100], header: [100, 106] },
  };
}

function buildAdditiveWallSideFrame(parent, materials, {
  name,
  wall,
  side,
  facing,
  center,
  frontFace,
  backFace,
  originalBoundary,
}) {
  const width = WALL_SIDE_FRAME_WIDTH;
  const bottomY = WALL_SIDE_FRAME_BOTTOM_Y;
  const topY = WALL_CEILING_UNDERSIDE_Y;
  const height = topY - bottomY;
  const centerY = (topY + bottomY) * 0.5;
  const frontDirection = Math.sign(frontFace - backFace);
  const depth = Math.abs(frontFace - backFace);
  const depthCenter = (frontFace + backFace) * 0.5;
  const group = new THREE.Group();
  group.name = name + " floor-to-ceiling fluted frame";
  group.userData.dimensionsInches = {
    width: 2,
    height: height * 12,
    bottom: bottomY * 12,
    top: topY * 12,
    depth: depth * 12,
  };
  group.userData.additiveSideFrame = true;
  group.userData.preservesOriginalBoundary = originalBoundary * 12;
  group.userData.originalBoundarySpace = "parent-local before assembly translation";
  group.userData.wall = wall;
  group.userData.side = side;
  group.userData.finish = "dark graphite-taupe walnut framing";

  const backingSize = facing === "z"
    ? [width, height, depth]
    : [depth, height, width];
  const backingPosition = facing === "z"
    ? [center, centerY, depthCenter]
    : [depthCenter, centerY, center];
  const backing = roundedBox(backingSize, materials.darkWallWalnut, backingPosition, {
    radius: 0.006,
    name: name + " full-height frame backing",
  });
  Object.assign(backing.userData, group.userData);
  backing.userData.dimensionsInches = { ...group.userData.dimensionsInches };
  group.add(backing);

  const fluteFace = frontFace + frontDirection * 0.02;
  const flutePosition = facing === "z"
    ? [center, centerY, fluteFace]
    : [fluteFace, centerY, center];
  const flutes = addVerticalFlutes(group, {
    width,
    height,
    depth: 0.04,
    position: flutePosition,
    material: materials.darkWallWalnut,
    ribWidth: WALL_SIDE_FRAME_RIB_WIDTH,
    facing,
    name: name + " raised walnut fluting",
  });
  Object.assign(flutes.userData, group.userData);
  flutes.userData.dimensionsInches = { ...group.userData.dimensionsInches };
  flutes.userData.matchesIslandProfile = "scaled-to-two-inch-pilaster";
  flutes.visible = false;
  flutes.userData.replacedBySmoothReferencePanel = true;

  // One narrow recessed joint separates each smooth, proud gable from the
  // adjacent cabinet field. Its exposed outside edge is left unlined so the
  // two-inch element reads as a solid slab instead of a miniature frame.
  const innerDirection = side.startsWith("left") ? 1 : -1;
  const edgeOffset = innerDirection
    * (width * 0.5 - WALL_SIDE_FRAME_EDGE_REVEAL_WIDTH * 0.5);
  {
    const revealNormalDepth = 0.01;
    const revealPosition = facing === "z"
      ? [
        center + edgeOffset,
        centerY,
        frontFace + frontDirection * revealNormalDepth * 0.5,
      ]
      : [
        frontFace + frontDirection * revealNormalDepth * 0.5,
        centerY,
        center + edgeOffset,
      ];
    const revealSize = facing === "z"
      ? [WALL_SIDE_FRAME_EDGE_REVEAL_WIDTH, height, revealNormalDepth]
      : [revealNormalDepth, height, WALL_SIDE_FRAME_EDGE_REVEAL_WIDTH];
    const reveal = roundedBox(revealSize, materials.shadow, revealPosition, {
      radius: 0.002,
      name: name + " cabinet-side recessed edge reveal",
    });
    Object.assign(reveal.userData, group.userData);
    reveal.userData.sideFrameEdgeReveal = true;
    reveal.userData.edgeRevealWidthInches = WALL_SIDE_FRAME_EDGE_REVEAL_WIDTH * 12;
    group.add(reveal);
  }

  parent.add(group);
  return group;
}

function buildTopFasciaBack(parent, materials, width = 12.8, centerX = 4.2) {
  const frameBottomY = WALL_TOP_FRAME_BOTTOM_Y;
  const frameTopY = WALL_CEILING_UNDERSIDE_Y;
  const frameHeight = WALL_TOP_FRAME_HEIGHT;
  const frameCenterY = (frameTopY + frameBottomY) * 0.5;
  const backing = roundedBox([width, frameHeight, OVEN_WALL_DEPTH], materials.darkWallWalnut, [
    centerX,
    frameCenterY,
    OVEN_WALL_DEPTH_CENTER_Z,
  ], {
    radius: 0.012,
    name: "Oven-wall 6-inch fluted ceiling frame backing",
  });
  backing.userData.dimensionsInches = {
    height: 6,
    bottom: frameBottomY * 12,
    top: frameTopY * 12,
    finish: "dark graphite-taupe walnut framing",
  };
  parent.add(backing);

  const flutes = addVerticalFlutes(parent, {
    width,
    height: frameHeight - 0.04,
    depth: 0.04,
    position: [
      centerX,
      frameCenterY,
      OVEN_WALL_FINISHED_FACE_Z + 0.02,
    ],
    material: materials.darkWallWalnut,
    facing: "z",
    fitEdges: true,
    name: "Oven-wall 6-inch ceiling-frame raised walnut fluting",
  });
  flutes.userData.wallTopFrame = true;
  flutes.userData.frameHeightInches = 6;
  flutes.userData.finish = "dark graphite-taupe walnut";
  flutes.userData.matchesIslandProfile = true;
  flutes.visible = false;
  flutes.userData.replacedBySmoothReferencePanel = true;
}

function makeBackCabinetPanel(parent, materials, x, width, options = {}) {
  const {
    y = WALL_CABINET_FINISHED_CENTER_Y,
    height = WALL_CABINET_FINISHED_HEIGHT,
    material = materials.smokedOak,
    front = OVEN_WALL_FACE_CENTER_Z,
    hasHandle = false,
    name = "Oven wall paneled cabinet front",
  } = options;
  const panel = roundedBox([width - 0.035, height, 0.1], material, [x, y, front], {
    radius: 0.018,
    segments: 3,
    name,
  });
  parent.add(panel);
  if (hasHandle) {
    parent.add(
      roundedBox([0.035, Math.min(2.65, height * 0.45), 0.05], materials.darkBronze, [
        x + width * 0.38,
        y,
        front + 0.075,
      ], { radius: 0.015 }),
    );
  }
  return panel;
}

function buildTallCabinetColumnWithMatchedDrawers(parent, materials, centerX) {
  const column = new THREE.Group();
  column.name = "Exact 24-inch blue-walnut cabinet column";
  const width = 24 / 12;
  const frontZ = OVEN_WALL_FACE_CENTER_Z;
  const gridBottomY = WALL_CABINET_FINISHED_BOTTOM_Y;
  const counterBottomY = OVEN_FEATURE_COUNTER_TOP_Y - 1.25 / 12;
  const gridTopY = counterBottomY - 0.025;
  const rowHeight = (gridTopY - gridBottomY) * 0.5;
  const gridMidY = gridBottomY + rowHeight;
  const drawerFaceHeight = rowHeight - 0.0175;
  const drawerFaceWidth = width - 0.035;
  const drawerFaceBounds = [
    [gridBottomY, gridMidY - 0.0175],
    [gridMidY + 0.0175, gridTopY],
  ];
  const upperDoorBottomY = counterBottomY;
  const upperDoorTopY = WALL_TOP_FRAME_BOTTOM_Y;
  const upperDoorHeight = upperDoorTopY - upperDoorBottomY - 0.025;

  column.userData.dimensionsInches = {
    width: 24,
    finish: "blue walnut",
    lowerDrawerCount: 2,
    lowerDrawersMatchFeatureBaseRows: true,
    drawerNominalBounds: [
      [gridBottomY * 12, gridMidY * 12],
      [gridMidY * 12, gridTopY * 12],
    ],
    drawerFrontCenters: drawerFaceBounds.map(
      ([bottom, top]) => (bottom + top) * 6,
    ),
    drawerFrontBounds: drawerFaceBounds.map(
      ([bottom, top]) => [bottom * 12, top * 12],
    ),
    drawerFrontHeights: [drawerFaceHeight * 12, drawerFaceHeight * 12],
    drawerFrontWidths: [drawerFaceWidth * 12, drawerFaceWidth * 12],
    upperDoorBounds: [upperDoorBottomY * 12, upperDoorTopY * 12],
  };

  const proxy = roundedBox(
    [width, WALL_CABINET_FINISHED_HEIGHT, 0.02],
    materials.shadow,
    [centerX, WALL_CABINET_FINISHED_CENTER_Y, OVEN_WALL_FACE_CENTER_Z - 0.11],
    { radius: 0, name: "Exact 24-inch blue-walnut cabinet-column bay proxy" },
  );
  proxy.visible = false;
  column.add(proxy);

  for (const [bottom, top] of drawerFaceBounds) {
    column.add(
      roundedBox([drawerFaceWidth, top - bottom, 0.1], materials.smokedOak, [
        centerX,
        (bottom + top) * 0.5,
        frontZ,
      ], {
        radius: 0.012,
        name: "Tall cabinet matched lower blue-walnut drawer front",
      }),
      roundedBox([0.72, 0.035, 0.045], materials.hoodBrassEdge, [
        centerX,
        top - 0.15,
        frontZ + 0.078,
      ], {
        radius: 0.012,
        name: "Tall cabinet matched drawer darkened-brass pull",
      }),
    );
  }

  column.add(
    roundedBox([drawerFaceWidth, upperDoorHeight, 0.1], materials.smokedOak, [
      centerX,
      upperDoorBottomY + 0.0125 + upperDoorHeight * 0.5,
      frontZ,
    ], {
      radius: 0.012,
      name: "Tall cabinet blue-walnut upper door",
    }),
    roundedBox([0.035, Math.min(2.65, upperDoorHeight * 0.45), 0.05], materials.darkBronze, [
      centerX + width * 0.38,
      (upperDoorTopY + upperDoorBottomY) * 0.5,
      frontZ + 0.075,
    ], {
      radius: 0.015,
      name: "Tall cabinet upper-door integrated pull",
    }),
    roundedBox([drawerFaceWidth, 0.018, 0.025], materials.shadow, [
      centerX,
      gridMidY,
      frontZ + 0.058,
    ], {
      radius: 0,
      name: "Tall cabinet matched drawers horizontal reveal",
    }),
  );

  parent.add(column);
  return column;
}

function buildOvenFeatureBay(parent, materials, centerX = -1.4666667) {
  const bay = new THREE.Group();
  bay.name = "Exact 66-inch oven-wall counter and display bay";
  const width = 66 / 12;
  const faceWidth = width - 0.035;
  const counterTopY = OVEN_FEATURE_COUNTER_TOP_Y;
  const counterThickness = 1.25 / 12;
  const counterBottomY = counterTopY - counterThickness;
  const frameBottomY = WALL_TOP_FRAME_BOTTOM_Y;
  const openZoneTopY = 62 / 12;
  const brassTopY = 80 / 12;
  const upperShelfY = 90 / 12;
  const frontZ = OVEN_WALL_FACE_CENTER_Z;
  // The visible niche back now meets the actual plaster wall instead of
  // stopping eight inches behind the cabinet face, so the counter visibly
  // continues through the full cabinet depth.
  const recessBackZ = OVERALL_BACK_DATUM_Z + 0.185;
  const recessDepth = OVEN_WALL_FINISHED_FACE_Z - recessBackZ;
  const recessCenterZ = (OVEN_WALL_FINISHED_FACE_Z + recessBackZ) * 0.5;
  const counterDepth = OVEN_WALL_DEPTH + 0.08;
  const counterCenterZ = (
    OVERALL_BACK_DATUM_Z + OVEN_WALL_FINISHED_FACE_Z + 0.08
  ) * 0.5;

  if (Math.abs((frameBottomY - counterTopY) - OVEN_FEATURE_COUNTER_TO_FRAME_Y) > 1e-8) {
    throw new Error("Oven feature bay must preserve the exact 64-inch counter-to-frame opening.");
  }

  bay.userData.dimensionsInches = {
    width: 66,
    baseCabinetFinishedHeight: 36,
    countertopTop: 36,
    countertopThickness: 1.25,
    counterToFrameUnderside: 64,
    frameUnderside: frameBottomY * 12,
    ceilingUnderside: WALL_CEILING_UNDERSIDE_Y * 12,
    openWorkZone: [36, 62],
    brassUpperCabinet: [62, 80],
    brassDivision: "vertical",
    brassCabinetWidths: [33, 33],
    brassFrontCount: 2,
    brassOpeningStyle: "top-hinged lift-up",
    brassDoorStates: ["closed", "slightly open"],
    brassDoorOpenAngles: [0, 22],
    brassHingeHeight: 80,
    openShelfLevels: [80, 90],
    openShelfBays: [[80, 90], [90, frameBottomY * 12]],
    baseCabinetGrid: {
      columns: 2,
      rows: 2,
      equalWidth: true,
      equalHeight: true,
    },
    countertopDepth: counterDepth * 12,
    countertopBackDatum: OVERALL_BACK_DATUM_Z * 12,
    fullDepthToWall: true,
    finish: "light blue walnut, patinated brass, Breccia Imperiale",
  };

  const bayProxy = roundedBox(
    [width, frameBottomY - WALL_CABINET_FINISHED_BOTTOM_Y, 0.02],
    materials.shadow,
    [
      centerX,
      (frameBottomY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      OVEN_WALL_FACE_CENTER_Z - 0.11,
    ],
    { radius: 0, name: "Exact 66-inch oven feature bay proxy" },
  );
  bayProxy.visible = false;
  bay.add(bayProxy);

  // Base-only structure: the upper bay remains physically recessed instead of
  // being painted over a full-height solid carcass.
  bay.add(
    roundedBox([
      width - 0.06,
      counterBottomY - WALL_CABINET_FINISHED_BOTTOM_Y,
      OVEN_WALL_CARCASS_DEPTH,
    ], materials.smokedOakDark, [
      centerX,
      (counterBottomY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      OVEN_WALL_CARCASS_CENTER_Z,
    ], {
      radius: 0.018,
      name: "Exact 66-inch feature base-only carcass",
    }),
    roundedBox([
      faceWidth,
      frameBottomY - counterTopY,
      0.08,
    ], materials.darkWallWalnut, [
      centerX,
      (frameBottomY + counterTopY) * 0.5,
      recessBackZ,
    ], {
      radius: 0.012,
      name: "Feature bay recessed blue-walnut back",
    }),
  );

  const columnWidth = width * 0.5;
  const gridBottomY = WALL_CABINET_FINISHED_BOTTOM_Y;
  const gridTopY = counterBottomY - 0.025;
  const rowHeight = (gridTopY - gridBottomY) * 0.5;
  const gridMidY = gridBottomY + rowHeight;
  const columnCenters = [
    centerX - columnWidth * 0.5,
    centerX + columnWidth * 0.5,
  ];
  const rowBounds = [
    [gridBottomY, gridMidY - 0.0175],
    [gridMidY + 0.0175, gridTopY],
  ];
  for (const columnX of columnCenters) {
    for (const [bottom, top] of rowBounds) {
      bay.add(
        roundedBox([
          columnWidth - 0.035,
          top - bottom,
          0.1,
        ], materials.smokedOak, [
          columnX,
          (bottom + top) * 0.5,
          frontZ,
        ], {
          radius: 0.012,
          name: "Feature base even-grid blue-walnut cabinet front",
        }),
        roundedBox([0.72, 0.035, 0.045], materials.hoodBrassEdge, [
          columnX,
          top - 0.15,
          frontZ + 0.078,
        ], {
          radius: 0.012,
          name: "Feature base even-grid recessed darkened-brass pull",
        }),
      );
    }
  }
  bay.add(
    roundedBox([0.018, gridTopY - gridBottomY, 0.025], materials.shadow, [
      centerX,
      (gridTopY + gridBottomY) * 0.5,
      frontZ + 0.058,
    ], { radius: 0, name: "Feature base even-grid vertical reveal" }),
    roundedBox([faceWidth, 0.018, 0.025], materials.shadow, [
      centerX,
      gridMidY,
      frontZ + 0.058,
    ], { radius: 0, name: "Feature base even-grid horizontal reveal" }),
  );
  bay.userData.dimensionsInches.baseCabinetGrid.visibleBounds = [
    gridBottomY * 12,
    gridTopY * 12,
  ];
  bay.userData.dimensionsInches.baseCabinetGrid.horizontalSplit = gridMidY * 12;
  bay.userData.dimensionsInches.baseCabinetGrid.frontWidths = [
    (columnWidth - 0.035) * 12,
    (columnWidth - 0.035) * 12,
  ];
  bay.userData.dimensionsInches.baseCabinetGrid.frontBounds = rowBounds.map(
    ([bottom, top]) => [bottom * 12, top * 12],
  );
  bay.userData.dimensionsInches.baseCabinetGrid.frontHeights = [
    (rowHeight - 0.0175) * 12,
    (rowHeight - 0.0175) * 12,
  ];

  const counter = roundedBox([
    width,
    counterThickness,
    counterDepth,
  ], materials.marbleEdge, [
    centerX,
    counterTopY - counterThickness * 0.5,
    counterCenterZ,
  ], {
    radius: 0.035,
    name: "Exact 66-inch full-depth Breccia oven-feature countertop",
  });
  counter.userData.dimensionsInches = {
    width: 66,
    depth: counterDepth * 12,
    thickness: 1.25,
    finishedTop: 36,
    backDatum: OVERALL_BACK_DATUM_Z * 12,
    frontOverhang: 0.96,
    fullDepthToWall: true,
  };
  counter.userData.stoneCutId = BRECCIA_CUTS.ovenFeature.id;
  counter.userData.edgeForStoneCut = BRECCIA_CUTS.ovenFeature.id;
  bay.add(counter);

  const featureStoneSurface = plane(
    [width - 0.01, counterDepth - 0.01],
    materials.ovenFeatureMarble,
    [centerX, counterTopY + 0.006, counterCenterZ],
    [-Math.PI / 2, 0, 0],
  );
  remapPlaneUvLongAxisToV(featureStoneSurface.geometry);
  featureStoneSurface.name = "Exact 66 by 28.96 inch continuous Breccia Imperiale oven-feature surface";
  featureStoneSurface.castShadow = false;
  featureStoneSurface.userData = {
    stoneCutId: BRECCIA_CUTS.ovenFeature.id,
    masterAsset: BRECCIA_MASTER_ASSET,
    pixelRect: [...BRECCIA_CUTS.ovenFeature.pixelRect],
    physicalSizeInches: [...BRECCIA_CUTS.ovenFeature.physicalSizeInches],
    nonTileable: true,
    longAxisUv: "master-v along world-x",
    fullDepthToWall: true,
  };
  bay.add(featureStoneSurface);

  // Full-depth recessed cheeks carry the feature bay cleanly back to the
  // plaster wall without consuming any of the exact 66-inch face width.
  for (const edgeX of [centerX - width * 0.5 + 0.03, centerX + width * 0.5 - 0.03]) {
    bay.add(
      roundedBox([0.06, frameBottomY - counterTopY, recessDepth], materials.smokedOakDark, [
        edgeX,
        (frameBottomY + counterTopY) * 0.5,
        recessCenterZ,
      ], {
        radius: 0.008,
        name: "Feature bay full-height recessed side cheek",
      }),
    );
  }

  const brassFaceZ = OVEN_WALL_FINISHED_FACE_Z - 0.18;
  const brassCaseDepth = brassFaceZ - recessBackZ;
  const brassCaseCenterZ = (brassFaceZ + recessBackZ) * 0.5;
  const brassFrontWidth = width * 0.5;
  const brassFrontHeight = brassTopY - openZoneTopY;
  const brassDoorHeight = brassFrontHeight - 0.025;
  const brassDoorThickness = 0.065;
  const caseRail = 0.07;

  // A genuinely hollow cabinet remains visible behind the raised applied
  // fronts. The back, rails, sides, and divider carry the uninterrupted dark
  // walnut interior shown in the lift-up hardware reference.
  bay.add(
    roundedBox([width - 0.1, brassFrontHeight - 0.08, 0.08], materials.smokedOakDark, [
      centerX,
      (brassTopY + openZoneTopY) * 0.5,
      recessBackZ + 0.04,
    ], {
      radius: 0.008,
      name: "Feature lift-up cabinet walnut back",
    }),
    roundedBox([width - 0.1, caseRail, brassCaseDepth], materials.smokedOakDark, [
      centerX,
      openZoneTopY + caseRail * 0.5,
      brassCaseCenterZ,
    ], {
      radius: 0.008,
      name: "Feature lift-up cabinet bottom rail",
    }),
    roundedBox([width - 0.1, caseRail, brassCaseDepth], materials.smokedOakDark, [
      centerX,
      brassTopY - caseRail * 0.5,
      brassCaseCenterZ,
    ], {
      radius: 0.008,
      name: "Feature lift-up cabinet top rail",
    }),
    roundedBox([caseRail, brassFrontHeight - 0.08, brassCaseDepth], materials.smokedOakDark, [
      centerX - width * 0.5 + caseRail * 0.5,
      (brassTopY + openZoneTopY) * 0.5,
      brassCaseCenterZ,
    ], {
      radius: 0.008,
      name: "Feature lift-up cabinet left side",
    }),
    roundedBox([caseRail, brassFrontHeight - 0.08, brassCaseDepth], materials.smokedOakDark, [
      centerX + width * 0.5 - caseRail * 0.5,
      (brassTopY + openZoneTopY) * 0.5,
      brassCaseCenterZ,
    ], {
      radius: 0.008,
      name: "Feature lift-up cabinet right side",
    }),
    roundedBox([0.055, brassFrontHeight - 0.08, brassCaseDepth], materials.smokedOakDark, [
      centerX,
      (brassTopY + openZoneTopY) * 0.5,
      brassCaseCenterZ,
    ], {
      radius: 0.006,
      name: "Feature lift-up cabinet center divider",
    }),
  );

  function addLiftStay(start, end, sideLabel) {
    const direction = end.clone().sub(start);
    const stay = cylinder(0.018, direction.length(), materials.darkSteel, [
      (start.x + end.x) * 0.5,
      (start.y + end.y) * 0.5,
      (start.z + end.z) * 0.5,
    ], {
      radialSegments: 12,
    });
    stay.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.clone().normalize(),
    );
    stay.name = sideLabel + " lift-up brass front support stay";
    bay.add(
      stay,
      roundedBox([0.035, 0.22, 0.16], materials.darkSteel, [
        start.x,
        start.y,
        start.z,
      ], {
        radius: 0.012,
        name: sideLabel + " lift-up brass front fixed mounting plate",
      }),
    );
  }

  const liftDoorPivots = [];
  for (const [index, columnX] of [
    [0, centerX - brassFrontWidth * 0.5],
    [1, centerX + brassFrontWidth * 0.5],
  ]) {
    const isLeft = index === 0;
    const doorOpenAngle = isLeft ? 0 : 22;
    const doorOpenRadians = THREE.MathUtils.degToRad(doorOpenAngle);
    const doorState = isLeft ? "closed" : "slightly open";
    const pivot = new THREE.Group();
    pivot.name = isLeft
      ? "Left brass feature cabinet lift-up pivot"
      : "Right brass feature cabinet lift-up pivot";
    const closedDoorCenterZ = brassFaceZ + 0.045;
    pivot.position.set(
      columnX,
      brassTopY - 0.0125,
      closedDoorCenterZ + brassDoorThickness * 0.5,
    );
    pivot.rotation.x = -doorOpenRadians;
    pivot.userData.dimensionsInches = {
      nominalWidth: 33,
      nominalHeight: 18,
      hingeHeight: 80,
      openAngleDegrees: doorOpenAngle,
      open: doorOpenAngle > 0,
      state: doorState,
      openingStyle: "top-hinged lift-up",
    };

    const door = roundedBox([
      brassFrontWidth - 0.025,
      brassDoorHeight,
      brassDoorThickness,
    ], materials.hoodBrass, [
      0,
      -brassDoorHeight * 0.5,
      -brassDoorThickness * 0.5,
    ], {
      radius: 0.012,
      name: isLeft
        ? "Left lift-up patinated-brass feature cabinet front"
        : "Right lift-up patinated-brass feature cabinet front",
    });
    door.userData.dimensionsInches = {
      nominalWidth: 33,
      nominalHeight: 18,
      actualWidth: (brassFrontWidth - 0.025) * 12,
      actualHeight: brassDoorHeight * 12,
      appliedBrassFront: true,
      openingStyle: "top-hinged lift-up",
    };

    const doorInnerFace = roundedBox([
      brassFrontWidth - 0.1,
      brassDoorHeight - 0.1,
      0.018,
    ], materials.smokedOakDark, [
      0,
      -brassDoorHeight * 0.5,
      -brassDoorThickness - 0.012,
    ], {
      radius: 0.006,
      name: "Lift-up brass front dark-walnut inner face",
    });
    const hingeBarrel = cylinder(0.024, brassFrontWidth - 0.15, materials.darkSteel, [
      0,
      -0.018,
      -brassDoorThickness - 0.026,
    ], {
      radialSegments: 16,
      rotation: [0, 0, Math.PI / 2],
    });
    hingeBarrel.name = "Lift-up brass front continuous hinge barrel";

    pivot.add(
      door,
      doorInnerFace,
      hingeBarrel,
      roundedBox([brassFrontWidth - 0.16, 0.035, 0.045], materials.hoodBrassEdge, [
        0,
        -brassDoorHeight + 0.08,
        0.018,
      ], {
        radius: 0.008,
        name: "Lift-up brass front recessed lower finger edge",
      }),
      roundedBox([0.12, 0.08, 0.06], materials.darkBronze, [
        -brassFrontWidth * 0.42,
        -0.04,
        -brassDoorThickness - 0.075,
      ], {
        radius: 0.008,
        name: "Lift-up brass front left concealed hinge",
      }),
      roundedBox([0.12, 0.08, 0.06], materials.darkBronze, [
        brassFrontWidth * 0.42,
        -0.04,
        -brassDoorThickness - 0.075,
      ], {
        radius: 0.008,
        name: "Lift-up brass front right concealed hinge",
      }),
    );
    if (doorOpenAngle > 0) {
      const staySide = isLeft ? -1 : 1;
      const plateThickness = 0.035;
      const fixedStayPoint = new THREE.Vector3(
        centerX + staySide * (width * 0.5 - caseRail - plateThickness * 0.5),
        73.25 / 12,
        brassFaceZ - 0.23,
      );
      const movingStayLocal = new THREE.Vector3(
        staySide * (brassFrontWidth * 0.5 - caseRail - 0.035),
        -brassDoorHeight * 0.33,
        -brassDoorThickness - 0.035,
      );
      pivot.add(
        roundedBox([0.11, 0.18, 0.025], materials.darkSteel, [
          movingStayLocal.x,
          movingStayLocal.y,
          movingStayLocal.z,
        ], {
          radius: 0.008,
          name: (isLeft ? "Left" : "Right") + " lift-up brass front moving mounting plate",
        }),
      );
      const movingStayPoint = movingStayLocal.clone()
        .applyEuler(pivot.rotation)
        .add(pivot.position);
      addLiftStay(fixedStayPoint, movingStayPoint, isLeft ? "Left" : "Right");
    }
    bay.add(pivot);
    liftDoorPivots.push(pivot);
  }
  bay.userData.liftUpDoorPivots = liftDoorPivots;

  // Both applied-front cabinets use one uninterrupted empty interior volume:
  // no internal shelf and no staged contents.

  // Keep both shelf noses behind the closed-door plane so the lift-up
  // fronts clear them cleanly from front elevation through oblique views.
  const shelfBackZ = recessBackZ + 0.045;
  const shelfFrontZ = brassFaceZ - 0.07;
  const shelfDepth = shelfFrontZ - shelfBackZ;
  const shelfCenterZ = (shelfBackZ + shelfFrontZ) * 0.5;
  for (const [index, shelfY] of [brassTopY, upperShelfY].entries()) {
    bay.add(
      roundedBox([width - 0.1, 0.075, shelfDepth], materials.smokedOak, [
        centerX,
        shelfY,
        shelfCenterZ,
      ], {
        radius: 0.012,
        name: index === 0
          ? "Feature bay lower open walnut shelf"
          : "Feature bay upper open walnut shelf",
      }),
      roundedBox([width - 0.16, 0.025, 0.045], materials.hoodBrassEdge, [
        centerX,
        shelfY - 0.045,
        shelfFrontZ - 0.012,
      ], {
        radius: 0.006,
        name: "Feature open shelf darkened-brass nose",
      }),
    );
  }

  bay.add(
    roundedBox([0.62, 0.52, 0.22], materials.onyxSoft, [
      centerX - 1.65,
      brassTopY + 0.34,
      shelfFrontZ - 0.02,
    ], { radius: 0.018, name: "Feature shelf sculptural vessel" }),
    roundedBox([0.08, 0.58, 0.2], materials.marbleEdge, [
      centerX + 1.32,
      brassTopY + 0.34,
      shelfFrontZ - 0.015,
    ], { radius: 0.008, rotation: [0, 0, -0.05], name: "Feature shelf styling book" }),
    roundedBox([0.07, 0.48, 0.2], materials.smokedOakDark, [
      centerX + 1.43,
      brassTopY + 0.29,
      shelfFrontZ - 0.015,
    ], { radius: 0.008, rotation: [0, 0, 0.04], name: "Feature shelf styling book" }),
    roundedBox([width - 0.28, 0.025, 0.03], materials.warmLight, [
      centerX,
      openZoneTopY - 0.09,
      recessBackZ + 0.055,
    ], {
      radius: 0.006,
      castShadow: false,
      name: "Feature bay concealed open-zone light",
    }),
  );

  parent.add(bay);
}

function buildThinBrassCabinet(parent, materials, centerX = 1.5333333) {
  const cabinet = new THREE.Group();
  cabinet.name = "Exact 6-inch vertical patinated-brass shelf column";
  const width = 6 / 12;
  const clearShelfWidth = 4.4 / 12;
  cabinet.userData.dimensionsInches = {
    width: 6,
    finish: "patinated brass",
    openShelfCabinet: true,
    clearShelfWidth: 4.4,
    shelfCount: 8,
  };

  const bayProxy = roundedBox(
    [width, WALL_CABINET_FINISHED_HEIGHT, 0.02],
    materials.shadow,
    [centerX, WALL_CABINET_FINISHED_CENTER_Y, OVEN_WALL_FACE_CENTER_Z - 0.29],
    { radius: 0, name: "Exact 6-inch brass shelf-column bay proxy" },
  );
  bayProxy.visible = false;
  cabinet.add(bayProxy);

  const cheekOffset = width * 0.5 - 0.0275;
  cabinet.add(
    roundedBox([
      clearShelfWidth,
      WALL_CABINET_FINISHED_HEIGHT,
      0.08,
    ], materials.shadow, [
      centerX,
      WALL_CABINET_FINISHED_CENTER_Y,
      OVEN_WALL_FACE_CENTER_Z - 0.07,
    ], {
      radius: 0.004,
      name: "Six-inch brass shelf column recessed shadow back",
    }),
    roundedBox([0.045, WALL_CABINET_FINISHED_HEIGHT, 0.67], materials.hoodBrass, [
      centerX - cheekOffset,
      WALL_CABINET_FINISHED_CENTER_Y,
      OVEN_WALL_FACE_CENTER_Z - 0.165,
    ], {
      radius: 0.006,
      name: "Six-inch brass shelf column left cheek",
    }),
    roundedBox([0.045, WALL_CABINET_FINISHED_HEIGHT, 0.67], materials.hoodBrass, [
      centerX + cheekOffset,
      WALL_CABINET_FINISHED_CENTER_Y,
      OVEN_WALL_FACE_CENTER_Z - 0.165,
    ], {
      radius: 0.006,
      name: "Six-inch brass shelf column right cheek",
    }),
  );

  const shelfYs = [
    WALL_CABINET_FINISHED_BOTTOM_Y + 0.0225,
    1.37,
    2.47,
    3.57,
    4.67,
    5.77,
    6.87,
    7.97,
    WALL_TOP_FRAME_BOTTOM_Y - 0.0225,
  ];
  for (const [index, y] of shelfYs.entries()) {
    cabinet.add(
      roundedBox([clearShelfWidth, 0.045, 0.67], materials.hoodBrass, [
        centerX,
        y,
        OVEN_WALL_FACE_CENTER_Z - 0.165,
      ], {
        radius: 0.004,
        name: index === shelfYs.length - 1
          ? "Six-inch brass shelf column top"
          : "Six-inch brass shelf column shelf",
      }),
      roundedBox([clearShelfWidth, 0.018, 0.035], materials.hoodBrassEdge, [
        centerX,
        y - 0.028,
        OVEN_WALL_FACE_CENTER_Z + 0.195,
      ], {
        radius: 0.003,
        name: "Six-inch shelf-column darkened brass edge",
      }),
    );
  }

  for (const [offsetX, y, material, lean] of [
    [-0.045, 1.61, materials.smokedOak, -0.04],
    [0.035, 3.81, materials.onyxSoft, 0.04],
    [-0.03, 5.98, materials.marbleEdge, 0.03],
    [0.04, 7.12, materials.smokedOak, -0.04],
  ]) {
    cabinet.add(
      roundedBox([0.052, 0.39, 0.2], material, [
        centerX + offsetX,
        y,
        OVEN_WALL_FACE_CENTER_Z + 0.19,
      ], {
        radius: 0.004,
        rotation: [0, 0, lean],
        name: "Six-inch brass shelf-column styling volume",
      }),
    );
  }

  parent.add(cabinet);
}

function buildOven(parent, materials, x = -0.72) {
  const group = new THREE.Group();
  group.name = "Exact 24-inch built-in oven stack";
  const cabinetFrameFaceZ = OVEN_WALL_FINISHED_FACE_Z;
  const cabinetPanelFaceZ = (
    cabinetFrameFaceZ - REFERENCE_PANEL_PROFILE_INCHES.lightFaceInset / 12
  );
  const chassisFrontZ = cabinetFrameFaceZ - 0.125 / 12;
  const chassisDepth = 1.92 / 12;
  const fasciaFrontZ = cabinetFrameFaceZ;
  const glassFrontZ = cabinetFrameFaceZ + 0.125 / 12;
  const displayFrontZ = glassFrontZ;
  const dialFrontZ = cabinetFrameFaceZ + 0.42 / 12;
  group.userData.dimensionsInches = {
    width: 24,
    applianceFaceWidth: 24,
    applianceHeight: 26.5,
    glassWidth: 19.5,
    glassHeight: 14.75,
    applianceFinish: "cool gray brushed steel",
    doorFinish: "smoked glass",
    control: "centered illuminated rotary dial",
    handleless: true,
    surroundFinish: "blue walnut",
    upperPanels: 1,
    lowerPanels: 2,
    flushWithCabinetFrame: true,
    cabinetFrameFaceDatum: cabinetFrameFaceZ * 12,
    recessedCabinetPanelFaceDatum: cabinetPanelFaceZ * 12,
    mainFasciaProjection: 0,
    glassProjection: 0.125,
    displayProjection: 0.125,
    dialProjection: 0.42,
    chassisFrontRecess: 0.125,
    chassisDepth: 1.92,
    chassisToCarcassClearance: 0.08,
  };

  const bayWidth = 24 / 12;
  const applianceWidth = 24 / 12;
  const applianceHeight = 26.5 / 12;
  const glassWidth = 19.5 / 12;
  const glassHeight = 14.75 / 12;
  const faceWidth = bayWidth - 0.035;
  const frontZ = OVEN_WALL_FACE_CENTER_Z;
  const centerY = 4.23;
  const glassCenterY = 4.09;
  const applianceBottom = centerY - applianceHeight * 0.5;
  const applianceTop = centerY + applianceHeight * 0.5;
  const applianceReveal = 0.03;
  const openFaceFrame = ({
    name,
    material,
    outerWidth,
    outerHeight,
    innerWidth,
    innerHeight,
    outerCenterY = centerY,
    innerCenterY = outerCenterY,
    depth,
    centerZ,
    radius = 0.008,
    castShadow = false,
  }) => {
    const frame = new THREE.Group();
    frame.name = name;
    const outerLeft = x - outerWidth * 0.5;
    const outerRight = x + outerWidth * 0.5;
    const outerBottom = outerCenterY - outerHeight * 0.5;
    const outerTop = outerCenterY + outerHeight * 0.5;
    const innerLeft = x - innerWidth * 0.5;
    const innerRight = x + innerWidth * 0.5;
    const innerBottom = innerCenterY - innerHeight * 0.5;
    const innerTop = innerCenterY + innerHeight * 0.5;
    const parts = [
      [
        outerWidth,
        outerTop - innerTop,
        x,
        (outerTop + innerTop) * 0.5,
        "top",
      ],
      [
        outerWidth,
        innerBottom - outerBottom,
        x,
        (innerBottom + outerBottom) * 0.5,
        "bottom",
      ],
      [
        innerLeft - outerLeft,
        innerHeight,
        (innerLeft + outerLeft) * 0.5,
        innerCenterY,
        "left",
      ],
      [
        outerRight - innerRight,
        innerHeight,
        (outerRight + innerRight) * 0.5,
        innerCenterY,
        "right",
      ],
    ];
    for (const [width, height, px, py, role] of parts) {
      if (width <= 0 || height <= 0) continue;
      frame.add(
        roundedBox([width, height, depth], material, [px, py, centerZ], {
          radius: Math.min(radius, width * 0.45, height * 0.45, depth * 0.45),
          castShadow,
          name: `${name} ${role}`,
        }),
      );
    }
    frame.userData = {
      trueOpenCenter: true,
      pieceCount: frame.children.length,
      apertureInches: {
        width: innerWidth * 12,
        height: innerHeight * 12,
        centerY: innerCenterY * 12,
      },
    };
    return frame;
  };

  const bayProxy = roundedBox(
    [bayWidth, WALL_CABINET_FINISHED_HEIGHT, 0.02],
    materials.shadow,
    [x, WALL_CABINET_FINISHED_CENTER_Y, OVEN_WALL_FACE_CENTER_Z - 0.11],
    {
      radius: 0,
      name: "Exact 24-inch oven cabinet bay proxy",
    },
  );
  bayProxy.visible = false;
  group.add(bayProxy);

  const surroundPanels = [
    [WALL_CABINET_FINISHED_BOTTOM_Y, 1.56, "Lower oven-bay walnut drawer front"],
    [1.595, applianceBottom - applianceReveal, "Upper oven-bay walnut drawer front"],
    [applianceTop + applianceReveal, WALL_TOP_FRAME_BOTTOM_Y, "Upper oven-bay walnut cabinet front"],
  ];
  for (const [bottom, top, name] of surroundPanels) {
    group.add(
      roundedBox([faceWidth, top - bottom, 0.1], materials.smokedOak, [
        x,
        (bottom + top) * 0.5,
        frontZ,
      ], {
        radius: 0.012,
        segments: 3,
        name,
      }),
    );
  }
  for (const y of [1.445, applianceBottom - 0.145]) {
    group.add(
      roundedBox([0.58, 0.035, 0.045], materials.hoodBrassEdge, [x, y, OVEN_WALL_FACE_CENTER_Z + 0.078], {
        radius: 0.012,
        name: "Darkened brass oven-bay recessed S-pull",
      }),
    );
  }

  const revealDepth = 0.025;
  const reveal = openFaceFrame({
    name: "Fine oven appliance perimeter reveal",
    material: materials.shadow,
    outerWidth: bayWidth,
    outerHeight: applianceHeight + applianceReveal * 2,
    innerWidth: applianceWidth - applianceReveal * 2,
    innerHeight: applianceHeight,
    depth: revealDepth,
    centerZ: chassisFrontZ - revealDepth * 0.5,
    radius: 0.004,
  });
  const chassis = openFaceFrame({
    name: "Oven chassis",
    material: materials.ovenSteel,
    outerWidth: applianceWidth,
    outerHeight: applianceHeight,
    innerWidth: glassWidth,
    innerHeight: glassHeight,
    innerCenterY: glassCenterY,
    depth: chassisDepth,
    centerZ: chassisFrontZ - chassisDepth * 0.5,
    radius: 0.025,
    castShadow: true,
  });
  chassis.userData.dimensionsInches = {
    width: 24,
    height: 26.5,
    depth: 1.92,
    frontRecess: 0.125,
    backClearance: 0.08,
    finish: "cool gray brushed steel",
  };
  group.add(reveal, chassis);

  const perimeterBorder = 0.025;
  const perimeterTrimDepth = 0.025;
  const brushedFaceDepth = 0.018;
  const perimeterTrimOuterWidth = applianceWidth - 0.01;
  const perimeterTrimOuterHeight = applianceHeight - 0.01;
  const brushedFaceOuterWidth = applianceWidth - perimeterBorder * 2;
  const brushedFaceOuterHeight = applianceHeight - perimeterBorder * 2;
  const perimeterTrim = openFaceFrame({
    name: "Oven graphite perimeter trim",
    material: materials.ovenFrame,
    outerWidth: perimeterTrimOuterWidth,
    outerHeight: perimeterTrimOuterHeight,
    innerWidth: brushedFaceOuterWidth,
    innerHeight: brushedFaceOuterHeight,
    depth: perimeterTrimDepth,
    centerZ: fasciaFrontZ - 1 / 384 - perimeterTrimDepth * 0.5,
    radius: 0.008,
  });
  const brushedFace = openFaceFrame({
    name: "Oven brushed steel face",
    material: materials.ovenSteel,
    outerWidth: brushedFaceOuterWidth,
    outerHeight: brushedFaceOuterHeight,
    innerWidth: glassWidth,
    innerHeight: glassHeight,
    innerCenterY: glassCenterY,
    depth: brushedFaceDepth,
    centerZ: fasciaFrontZ - brushedFaceDepth * 0.5,
    radius: 0.009,
  });
  group.add(perimeterTrim, brushedFace);

  const glassBorder = new THREE.Group();
  glassBorder.name = "Oven smoked-glass graphite surround";
  const glassBorderWidth = 0.045;
  const glassBorderDepth = 0.045;
  const glassOuterWidth = glassWidth + 0.09;
  const glassOuterHeight = glassHeight + 0.09;
  const glassBorderZ = (
    cabinetFrameFaceZ + 0.0625 / 12 - glassBorderDepth * 0.5
  );
  for (const [width, height, px, py, name] of [
    [
      glassOuterWidth,
      glassBorderWidth,
      x,
      glassCenterY + (glassOuterHeight - glassBorderWidth) * 0.5,
      "Oven smoked-glass graphite surround top",
    ],
    [
      glassOuterWidth,
      glassBorderWidth,
      x,
      glassCenterY - (glassOuterHeight - glassBorderWidth) * 0.5,
      "Oven smoked-glass graphite surround bottom",
    ],
    [
      glassBorderWidth,
      glassOuterHeight - glassBorderWidth * 2,
      x - (glassOuterWidth - glassBorderWidth) * 0.5,
      glassCenterY,
      "Oven smoked-glass graphite surround left",
    ],
    [
      glassBorderWidth,
      glassOuterHeight - glassBorderWidth * 2,
      x + (glassOuterWidth - glassBorderWidth) * 0.5,
      glassCenterY,
      "Oven smoked-glass graphite surround right",
    ],
  ]) {
    glassBorder.add(
      roundedBox([width, height, glassBorderDepth], materials.ovenFrame, [
        px,
        py,
        glassBorderZ,
      ], {
        radius: 0.012,
        castShadow: false,
        name,
      }),
    );
  }
  glassBorder.userData = {
    trueOpenCenter: true,
    pieceCount: 4,
    frontProjectionInches: 0.0625,
  };
  const cavity = roundedBox([
    glassWidth - 0.14,
    glassHeight - 0.15,
    0.024,
  ], materials.ovenCavity, [
    x,
    glassCenterY,
    cabinetFrameFaceZ - 0.35 / 12 - 0.024 * 0.5,
  ], {
    radius: 0.018,
    castShadow: false,
    name: "Oven cavity",
  });
  group.add(glassBorder, cavity);

  for (const shelfY of [3.73, 4.02, 4.31]) {
    const rackDepth = 0.025;
    group.add(
      roundedBox([glassWidth - 0.34, 0.018, rackDepth], materials.ovenRack, [
        x,
        shelfY,
        cabinetFrameFaceZ - 0.25 / 12 - rackDepth * 0.5,
      ], {
        radius: 0.005,
        castShadow: false,
        name: "Oven interior rack",
      }),
    );
  }
  for (const railX of [x - glassWidth * 0.36, x + glassWidth * 0.36]) {
    const rackSupportDepth = 0.022;
    group.add(
      roundedBox([0.018, glassHeight - 0.3, rackSupportDepth], materials.ovenRack, [
        railX,
        glassCenterY,
        cabinetFrameFaceZ - 0.25 / 12 - rackSupportDepth * 0.5,
      ], {
        radius: 0.004,
        castShadow: false,
        name: "Oven interior rack support",
      }),
    );
  }

  const glassDepth = 0.03;
  const smokedGlass = roundedBox([glassWidth, glassHeight, glassDepth], materials.ovenGlass, [
    x,
    glassCenterY,
    glassFrontZ - glassDepth * 0.5,
  ], {
    radius: 0.025,
    castShadow: false,
    name: "Oven glass",
  });
  smokedGlass.renderOrder = 3;
  smokedGlass.userData.dimensionsInches = { width: 19.5, height: 14.75 };
  group.add(smokedGlass);

  const displayTexture = makeDisplayTexture({
    top: "570°",
    middle: "",
    bottom: "",
    width: 512,
    height: 180,
  });
  const displayMaterial = new THREE.MeshBasicMaterial({
    map: displayTexture,
    toneMapped: false,
  });
  const displayDepth = 0.024;
  const display = roundedBox([0.56, 0.265, displayDepth], displayMaterial, [
    x,
    5.04,
    displayFrontZ - displayDepth * 0.5,
  ], {
    radius: 0.012,
    castShadow: false,
    name: "Oven control display",
  });
  display.userData.dimensionsInches = { width: 6.72, height: 3.18 };
  group.add(display);

  const dialY = 4.97;
  const dialRadius = 1.05 / 12;
  const dialDepth = 0.07;
  const dial = cylinder(dialRadius, dialDepth, materials.ovenSteel, [
    x,
    dialY,
    dialFrontZ - dialDepth * 0.5,
  ], {
    radialSegments: 48,
    rotation: [Math.PI / 2, 0, 0],
    castShadow: false,
  });
  dial.name = "Oven centered rotary dial";
  dial.userData.dimensionsInches = {
    diameter: 2.1,
    projection: 0.42,
    bodyDepth: 0.84,
  };
  const dialHubDepth = 0.075;
  const dialHub = cylinder(dialRadius * 0.72, dialHubDepth, materials.ovenDialDark, [
    x,
    dialY,
    dialFrontZ - dialHubDepth * 0.5,
  ], {
    radialSegments: 48,
    rotation: [Math.PI / 2, 0, 0],
    castShadow: false,
  });
  dialHub.name = "Oven rotary dial dark hub";
  const dialRing = new THREE.Mesh(
    new THREE.TorusGeometry(dialRadius * 0.91, 0.009, 12, 48),
    materials.ovenDialLight,
  );
  dialRing.position.set(x, dialY, cabinetFrameFaceZ + 0.3 / 12);
  dialRing.castShadow = false;
  dialRing.name = "Oven illuminated dial ring";
  group.add(
    dial,
    dialHub,
    dialRing,
    roundedBox([0.012, 0.037, 0.012], materials.ovenDialLight, [
      x,
      dialY + 0.055,
      cabinetFrameFaceZ + (0.42 - 0.072) / 12,
    ], {
      radius: 0.003,
      castShadow: false,
      name: "Oven dial indicator",
    }),
  );

  const badgeCanvas = document.createElement("canvas");
  badgeCanvas.width = 512;
  badgeCanvas.height = 96;
  const badgeContext = badgeCanvas.getContext("2d");
  badgeContext.clearRect(0, 0, badgeCanvas.width, badgeCanvas.height);
  badgeContext.fillStyle = "rgba(14,16,18,.82)";
  badgeContext.textAlign = "center";
  badgeContext.font = "600 30px Arial";
  badgeContext.fillText("GAGGENAU", 256, 60);
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  badgeTexture.colorSpace = THREE.SRGBColorSpace;
  const badgeMaterial = new THREE.MeshBasicMaterial({
    map: badgeTexture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const badge = plane([
    0.42,
    0.08,
  ], badgeMaterial, [x, 3.29, cabinetFrameFaceZ + 1 / 384]);
  badge.name = "Oven steel fascia wordmark";
  badge.castShadow = false;
  group.add(badge);

  parent.add(group);
}

function buildPocketPantry(parent, materials, centerX = 7.1166667) {
  const pantry = new THREE.Group();
  pantry.name = "Exact 32-inch pocket pantry doorway";
  pantry.userData.dimensionsInches = { clearWidth: 32, tunnelDepth: OVEN_WALL_DEPTH * 12 };
  const clearWidth = 32 / 12;
  const frontZ = OVEN_WALL_FACE_CENTER_Z + 0.04;
  const pocketDoorZ = OVEN_WALL_FINISHED_FACE_Z - 0.12;
  const depthCenterZ = OVEN_WALL_DEPTH_CENTER_Z;
  const tunnelDepth = OVEN_WALL_DEPTH;
  const jambOffset = clearWidth * 0.5 + 0.055;
  pantry.userData.doorLeafRecessInches = (
    OVEN_WALL_FINISHED_FACE_Z - (pocketDoorZ + 0.055)
  ) * 12;
  pantry.userData.doorLeafBehindFixedCasing = true;
  pantry.userData.dimensionsInches.doorLeafRecessInches = (
    pantry.userData.doorLeafRecessInches
  );
  pantry.userData.dimensionsInches.doorLeafBehindFixedCasing = true;

  pantry.add(
    roundedBox([0.11, 7.45, tunnelDepth], materials.darkWallWalnut, [centerX - jambOffset, 4.04, depthCenterZ], {
      radius: 0.01,
      name: "Full-depth pocket jamb left",
    }),
    roundedBox([0.11, 7.45, tunnelDepth], materials.darkWallWalnut, [centerX + jambOffset, 4.04, depthCenterZ], {
      radius: 0.01,
      name: "Full-depth pocket jamb right",
    }),
    roundedBox([clearWidth + 0.22, 0.12, tunnelDepth], materials.darkBronze, [centerX, 7.78, depthCenterZ], {
      radius: 0.01,
      name: "Full-depth pocket door head track",
    }),
    roundedBox([clearWidth - 0.06, 0.035, tunnelDepth - 0.08], materials.marbleEdge, [centerX, 0.075, depthCenterZ], {
      radius: 0.01,
      name: "Pocket pantry stone threshold",
    }),
  );

  pantry.add(
    roundedBox([32 / 12, 7.18, 0.11], materials.darkWallWalnut, [centerX + 2.6833334, 4.02, pocketDoorZ], {
      radius: 0.018,
      name: "Partially open walnut pocket door",
    }),
    roundedBox([0.035, 1.34, 0.035], materials.darkBronze, [centerX + 1.5, 4.03, pocketDoorZ + 0.075], {
      radius: 0.012,
      name: "Pocket door recessed pull",
    }),
    roundedBox([
      clearWidth + 0.24,
      WALL_TOP_FRAME_BOTTOM_Y - 7.87,
      tunnelDepth,
    ], materials.darkWallWalnut, [
      centerX,
      (WALL_TOP_FRAME_BOTTOM_Y + 7.87) * 0.5,
      depthCenterZ,
    ], {
      radius: 0.012,
      name: "Plain full-depth pantry lintel backing",
    }),
    roundedBox([
      clearWidth,
      WALL_TOP_FRAME_BOTTOM_Y - 7.97,
      0.04,
    ], materials.darkWallWalnut, [
      centerX,
      (WALL_TOP_FRAME_BOTTOM_Y + 7.97) * 0.5,
      frontZ,
    ], {
      radius: 0.01,
      name: "Plain pantry lintel blue walnut face",
    }),
    roundedBox([clearWidth - 0.3, 0.025, 0.03], materials.warmLight, [centerX, 7.55, -9.815], {
      radius: 0.01,
      castShadow: false,
      name: "Pantry entry concealed light",
    }),
  );

  parent.add(pantry);
}

function buildBackWallCabinetry(root, materials) {
  const cabinetry = new THREE.Group();
  cabinetry.name = "179-inch nominal oven wall with exact 152-inch visible face";
  const doorRight = 8.45;
  const doorLeft = doorRight - 32 / 12;
  const nominalStart = doorLeft - 120 / 12;
  const featureEnd = nominalStart + 66 / 12;
  const cabinetEnd = featureEnd + 24 / 12;
  const brassShelfEnd = cabinetEnd + 6 / 12;
  const nominalEnd = doorRight + 27 / 12;
  const featureCenter = (nominalStart + featureEnd) * 0.5;
  const cabinetCenter = (featureEnd + cabinetEnd) * 0.5;
  const brassShelfCenter = (cabinetEnd + brassShelfEnd) * 0.5;
  const ovenCenter = (brassShelfEnd + doorLeft) * 0.5;
  const doorCenter = (doorLeft + doorRight) * 0.5;
  const visibleFaceWidth = doorRight - nominalStart;
  const cabinetryLeftOfDoor = doorLeft - nominalStart;
  const hiddenContinuation = nominalEnd - doorRight;

  cabinetry.userData.dimensionsInches = {
    mainRun: (nominalEnd - nominalStart) * 12,
    nominalRun: 179,
    cabinetDepth: OVEN_WALL_DEPTH * 12,
    finishedFaceDatum: OVEN_WALL_FINISHED_FACE_Z * 12,
    finishedDepth: (OVEN_WALL_FINISHED_FACE_Z - OVERALL_BACK_DATUM_Z) * 12,
    exposedRun: visibleFaceWidth * 12,
    visibleFaceRun: 152,
    cabinetryLeftOfPantryDoor: cabinetryLeftOfDoor * 12,
    hiddenContinuation: hiddenContinuation * 12,
    visibleRunToOriginalCorner: 154,
    occludedByCookWall: 25,
    translationAlongWall: { axis: "x", inches: -2 },
    toeKicksRemoved: true,
    finishedFloorDatumInches: CABINET_FLOOR_DATUM_Y * 12,
    pantryDoor: 32,
    ovenStack: 24,
    nominalStart: nominalStart * 12,
    nominalEnd: nominalEnd * 12,
    nominalDatumSpace: "group-local before 2-inch assembly translation",
    worldNominalStart: (nominalStart + OVEN_WALL_RUN_SHIFT_X) * 12,
    worldNominalEnd: (nominalEnd + OVEN_WALL_RUN_SHIFT_X) * 12,
    featureBay: {
      width: 66,
      baseCabinetFinishedHeight: 36,
      counterToFrameUnderside: 64,
      brassCabinetFronts: 2,
      brassDivision: "vertical",
      brassCabinetWidths: [33, 33],
      openWorkZone: [36, 62],
      brassCabinetZone: [62, 80],
      brassOpeningStyle: "top-hinged lift-up",
      brassDoorStates: ["closed", "slightly open"],
      brassDoorOpenAngles: [0, 22],
      openShelfLevels: [80, 90],
      openShelves: 2,
    },
    preOvenZone: {
      width: 54,
      moduleOrder: ["woodCabinet", "brassShelving", "oven"],
      woodCabinet: 24,
      brassShelving: 6,
      oven: 24,
    },
    exposedModuleSchedule: {
      featureBay: 66,
      woodCabinet: 24,
      thinBrassShelving: 6,
      oven: 24,
      pantryDoor: 32,
    },
    bayOffsets: [0, 66, 90, 96, 120, 152, 179],
    additiveSideFrames: {
      widthEach: 2,
      visibleFacadeRun: 152,
      framedEnvelope: 156,
      leftOfFeatureBay: true,
      rightOfPantryDoor: true,
    },
  };

  const carcassHeight = WALL_TOP_FRAME_BOTTOM_Y + 0.005;
  const carcassCenterY = (WALL_TOP_FRAME_BOTTOM_Y - 0.005) * 0.5;
  const fullNominalRun = nominalEnd - nominalStart;
  const carcassProxy = roundedBox([
    fullNominalRun,
    carcassHeight,
    OVEN_WALL_DEPTH,
  ], materials.smokedOakDark, [
    (nominalStart + nominalEnd) * 0.5,
    carcassCenterY,
    OVEN_WALL_DEPTH_CENTER_Z,
  ], {
    radius: 0.025,
    name: "Back wall cabinetry carcass",
  });
  carcassProxy.visible = false;
  carcassProxy.userData.dimensionsInches = {
    run: fullNominalRun * 12,
    visibleFace: 152,
    depth: OVEN_WALL_DEPTH * 12,
  };

  const applianceBodyWidth = doorLeft - featureEnd;
  const rightBodyWidth = nominalEnd - doorRight;
  cabinetry.add(
    carcassProxy,
    roundedBox([
      applianceBodyWidth,
      carcassHeight,
      OVEN_WALL_CARCASS_DEPTH,
    ], materials.smokedOakDark, [
      (featureEnd + doorLeft) * 0.5,
      carcassCenterY,
      OVEN_WALL_CARCASS_CENTER_Z,
    ], {
      radius: 0.025,
      name: "Full-height 54-inch oven-wall appliance block carcass",
    }),
    roundedBox([
      rightBodyWidth,
      carcassHeight,
      OVEN_WALL_CARCASS_DEPTH,
    ], materials.smokedOakDark, [
      (doorRight + nominalEnd) * 0.5,
      carcassCenterY,
      OVEN_WALL_CARCASS_CENTER_Z,
    ], {
      radius: 0.025,
      name: "Full-depth hidden oven-wall corner body",
    }),
    roundedBox([
      0.16,
      WALL_TOP_FRAME_BOTTOM_Y - WALL_CABINET_FINISHED_BOTTOM_Y,
      OVEN_WALL_DEPTH,
    ], materials.smokedOak, [
      nominalStart + 0.08,
      (WALL_TOP_FRAME_BOTTOM_Y + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      OVEN_WALL_DEPTH_CENTER_Z,
    ], {
      radius: 0.012,
      name: "Oven wall exposed full-depth cabinet return",
    }),
    roundedBox([
      0.16,
      WALL_TOP_FRAME_BOTTOM_Y - WALL_CABINET_FINISHED_BOTTOM_Y,
      OVEN_WALL_DEPTH,
    ], materials.smokedOakDark, [
      nominalEnd - 0.08,
      (WALL_TOP_FRAME_BOTTOM_Y + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      OVEN_WALL_DEPTH_CENTER_Z,
    ], {
      radius: 0.012,
      name: "Oven wall hidden full-depth corner return",
    }),
  );

  const cabinetColumn = buildTallCabinetColumnWithMatchedDrawers(
    cabinetry,
    materials,
    cabinetCenter,
  );

  // Preserve the 27-inch structural continuation behind the perpendicular cook
  // wall. Only 25 inches are physically occluded because the visible two-inch
  // pantry-side fluted frame occupies the inside corner.
  makeBackCabinetPanel(cabinetry, materials, (doorRight + nominalEnd) * 0.5, rightBodyWidth, {
    material: materials.smokedOakDark,
    name: "Occluded oven-wall facade continuation",
  });

  const revealBottomY = WALL_CABINET_FINISHED_BOTTOM_Y;
  const revealTopY = WALL_TOP_FRAME_BOTTOM_Y - 0.015;
  for (const x of [
    nominalStart,
    featureEnd,
    cabinetEnd,
    brassShelfEnd,
    doorLeft,
    doorRight,
    nominalEnd,
  ]) {
    cabinetry.add(
      roundedBox([
        0.012,
        revealTopY - revealBottomY,
        0.018,
      ], materials.shadow, [
        x,
        (revealTopY + revealBottomY) * 0.5,
        OVEN_WALL_FACE_CENTER_Z + 0.056,
      ], {
        radius: 0,
        name: "Measured oven-wall module reveal",
      }),
    );
  }

  buildOvenFeatureBay(cabinetry, materials, featureCenter);
  buildThinBrassCabinet(cabinetry, materials, brassShelfCenter);
  buildOven(cabinetry, materials, ovenCenter);
  buildPocketPantry(cabinetry, materials, doorCenter);

  // The continuous 152-inch fluted header spans the five visible bays and
  // terminates exactly against both additive side frames.
  buildTopFasciaBack(
    cabinetry,
    materials,
    visibleFaceWidth,
    (nominalStart + doorRight) * 0.5,
  );
  buildAdditiveWallSideFrame(cabinetry, materials, {
    name: "Oven-wall left additive 2-inch",
    wall: "oven",
    side: "left of 66-inch feature bay",
    facing: "z",
    center: nominalStart - WALL_SIDE_FRAME_WIDTH * 0.5,
    frontFace: OVEN_WALL_FINISHED_FACE_Z,
    backFace: OVERALL_BACK_DATUM_Z,
    originalBoundary: nominalStart,
  });
  buildAdditiveWallSideFrame(cabinetry, materials, {
    name: "Oven-wall right additive 2-inch",
    wall: "oven",
    side: "right of pantry door",
    facing: "z",
    center: doorRight + WALL_SIDE_FRAME_WIDTH * 0.5,
    frontFace: OVEN_WALL_FINISHED_FACE_Z,
    backFace: OVERALL_BACK_DATUM_Z,
    originalBoundary: doorRight,
  });

  cabinetry.position.x = OVEN_WALL_RUN_SHIFT_X;
  cabinetry.userData.cornerFrameOuterDatumInches = 8.45 * 12;
  root.add(cabinetry);
}

function buildWalkInPantry(root, materials) {
  const pantry = new THREE.Group();
  pantry.name = "Walk-in pocket pantry";
  const pantryWallBottomY = -0.035;
  const pantryWallTopY = WALL_CEILING_UNDERSIDE_Y + 0.145;
  const pantryWallHeight = pantryWallTopY - pantryWallBottomY;
  const pantryWallCenterY = (pantryWallTopY + pantryWallBottomY) * 0.5;
  const pantryCeilingCenterY = WALL_CEILING_UNDERSIDE_Y + 0.1;

  pantry.userData.dimensionsInches = {
    clearRun: 96,
    clearAisle: 60,
    cabinetDepth: 27,
    pocketDoor: 32,
    window: [24, 36],
    prepSink: 15,
    moduleSchedule: { openLeft: 24, sinkBase: 24, freezerDrawers: 24, openRight: 24 },
    returnShelving: [48, 15],
    toeKicksRemoved: true,
    finishedFloorDatumInches: CABINET_FLOOR_DATUM_Y * 12,
  };

  pantry.add(
    roundedBox([0.22, pantryWallHeight, 8.22], materials.plaster, [11.15, pantryWallCenterY, -14.07], {
      radius: 0,
      castShadow: false,
      name: "Pantry north wall extension",
    }),
    roundedBox([0.22, pantryWallHeight, 8.22], materials.plaster, [3.34, pantryWallCenterY, -14.07], {
      radius: 0,
      castShadow: false,
      name: "Pantry south wall",
    }),
    roundedBox([7.81, pantryWallHeight, 0.22], materials.plaster, [7.245, pantryWallCenterY, -18.18], {
      radius: 0,
      castShadow: false,
      name: "Pantry west wall",
    }),
    roundedBox([8.03, 0.2, 8.44], materials.ceiling, [7.245, pantryCeilingCenterY, -14.07], {
      radius: 0,
      castShadow: false,
      name: "Pantry ceiling",
    }),
    roundedBox([7.59, 0.11, 8.0], materials.grout, [7.245, -0.035, -14.07], {
      radius: 0,
      castShadow: false,
      name: "Pantry limestone floor bed",
    }),
  );

  const pantryFloor = plane(
    [7.5, 7.92],
    materials.limestone,
    [7.245, 0.0325, -14.07],
    [-Math.PI / 2, 0, 0],
  );
  pantryFloor.name = "Pantry continuous limestone floor";
  pantryFloor.castShadow = false;
  pantry.add(pantryFloor);

  const runCenterZ = -14.07;
  const pantryCabinetTopY = 2.94;
  const pantryFrontTopY = 2.87;
  const pantryRevealTopY = 2.835;
  pantry.add(
    roundedBox([
      2.25,
      pantryCabinetTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
      8.0,
    ], materials.smokedOakDark, [
      9.575,
      (pantryCabinetTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      runCenterZ,
    ], {
      radius: 0.025,
      name: "Exact 96-inch pantry cabinet run",
    }),
    roundedBox([2.36, 0.16, 8.08], materials.marbleEdge, [9.56, 3.02, runCenterZ], {
      radius: 0.035,
      name: "Pantry stone counter",
    }),
  );

  const moduleCenters = [-17.07, -15.07, -13.07, -11.07];
  const moduleNames = [
    "Exact 24-inch pantry open bay left",
    "Exact 24-inch pantry sink base",
    "Exact 24-inch pantry freezer drawers",
    "Exact 24-inch pantry open bay right",
  ];
  for (let i = 0; i < moduleCenters.length; i += 1) {
    const panel = roundedBox([
      0.095,
      pantryFrontTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
      1.965,
    ], materials.smokedOak, [
      8.4975,
      (pantryFrontTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      moduleCenters[i],
    ], {
      radius: 0.016,
      name: moduleNames[i],
    });
    panel.userData.dimensionsInches = { width: 24 };
    pantry.add(panel);
  }
  for (const z of [-18.07, -16.07, -14.07, -12.07, -10.07]) {
    pantry.add(
      roundedBox([
        0.026,
        pantryRevealTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
        0.018,
      ], materials.shadow, [
        8.437,
        (pantryRevealTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
        z,
      ], {
        radius: 0,
        name: "Pantry measured base reveal",
      }),
    );
  }

  const prepSink = roundedBox([1.28, 0.05, 1.25], materials.blackGlass, [9.4, 3.115, -15.07], {
    radius: 0.11,
    name: "Exact 15-inch pantry prep sink",
  });
  prepSink.userData.dimensionsInches = { width: 15 };
  pantry.add(
    prepSink,
    cylinder(0.045, 0.72, materials.brass, [9.25, 3.48, -14.48], {
      rotation: [0, 0, Math.PI / 2],
      radialSegments: 18,
      name: "Pantry faucet spout",
    }),
    cylinder(0.06, 0.48, materials.brass, [8.92, 3.28, -14.48], {
      radialSegments: 18,
      name: "Pantry faucet riser",
    }),
  );

  for (const y of [0.72, 1.55, 2.38]) {
    pantry.add(
      roundedBox([0.04, 0.055, 1.42], materials.darkBronze, [8.425, y, -13.07], {
        radius: 0.012,
        name: "Pantry freezer drawer pull",
      }),
    );
  }
  for (const y of [1.12, 1.95]) {
    pantry.add(
      roundedBox([0.028, 0.018, 1.86], materials.shadow, [8.432, y, -13.07], {
        radius: 0,
        name: "Pantry freezer drawer reveal",
      }),
    );
  }

  for (const z of [-17.07, -11.07]) {
    pantry.add(
      roundedBox([0.16, 3.72, 1.88], materials.smokedOakDark, [10.61, 5.16, z], {
        radius: 0.015,
        name: "Pantry open-bay backing",
      }),
    );
    for (const y of [3.58, 4.62, 5.66, 6.7]) {
      pantry.add(
        roundedBox([1.92, 0.075, 1.82], materials.smokedOak, [9.67, y, z], {
          radius: 0.012,
          name: "Pantry open shelf",
        }),
      );
    }
  }

  const windowCenterZ = -15.07;
  pantry.add(
    roundedBox([0.105, 3.0, 2.0], materials.windowSky, [10.79, 5.42, windowCenterZ], {
      radius: 0.01,
      castShadow: false,
      name: "Exact 24-by-36-inch pantry window daylight",
    }),
    roundedBox([0.04, 2.88, 1.88], materials.windowGlass, [10.73, 5.42, windowCenterZ], {
      radius: 0.01,
      castShadow: false,
      name: "Pantry window glass",
    }),
  );
  for (const edgeZ of [windowCenterZ - 1.0, windowCenterZ + 1.0]) {
    pantry.add(roundedBox([0.08, 3.0, 0.07], materials.darkBronze, [10.69, 5.42, edgeZ], { radius: 0.006, name: "Pantry window frame" }));
  }
  for (const edgeY of [3.92, 6.92]) {
    pantry.add(roundedBox([0.08, 0.07, 2.0], materials.darkBronze, [10.69, edgeY, windowCenterZ], { radius: 0.006, name: "Pantry window frame" }));
  }

  const returnBacking = roundedBox([4.0, 5.1, 0.12], materials.smokedOakDark, [5.45, 4.3, -17.98], {
    radius: 0.015,
    name: "Exact 48-inch pantry return backing",
  });
  returnBacking.userData.dimensionsInches = { length: 48, depth: 15 };
  pantry.add(returnBacking);
  for (const y of [1.15, 2.22, 3.29, 4.36, 5.43, 6.5]) {
    pantry.add(
      roundedBox([3.92, 0.075, 1.25], materials.smokedOak, [5.45, y, -17.445], {
        radius: 0.012,
        name: "Pantry return open shelf",
      }),
    );
  }

  const pantryLight = new THREE.RectAreaLight(0xffd8ad, 8.5, 4.5, 5.4);
  pantryLight.position.set(7.15, 8.95, -14.0);
  pantryLight.rotation.x = -Math.PI / 2;
  pantryLight.name = "Pantry ceiling light";
  pantryLight.userData.baseIntensity = 8.5;
  pantryLight.userData.eveningIntensity = 13;
  pantry.add(pantryLight);

  pantry.position.x = OVEN_WALL_RUN_SHIFT_X;
  pantry.userData.translationAlongWall = { axis: "x", inches: -2 };
  root.add(pantry);
}

function makeSidePanel(parent, materials, z, width, options = {}) {
  const {
    y = 4.27,
    height = 8.05,
    x = 8.5,
    material = materials.smokedOak,
    name = "Cook wall paneled cabinet front",
  } = options;
  const panel = roundedBox([0.1, height, width - 0.035], material, [x, y, z], {
    radius: 0.018,
    segments: 3,
    name,
  });
  parent.add(panel);
  return panel;
}

function buildCooktopModules(
  parent,
  materials,
  { frontX = 8.45, backX = 10.7833333, centerZ = 2.475 } = {},
) {
  const y = 3.2;
  const depth = backX - frontX;
  const centerX = (frontX + backX) * 0.5;
  const cooktopWidth = 48 / 12;
  const range = roundedBox([depth, 0.07, cooktopWidth], materials.blackGlass, [centerX, y, centerZ], {
    radius: 0.035,
    name: "Exact 48-inch flush-front cooktop",
  });
  range.userData.dimensionsInches = {
    frontDatum: frontX * 12,
    depth: depth * 12,
    width: 48,
    windowSetback: (backX - frontX) * 12,
  };
  parent.add(range);

  parent.add(
    roundedBox([0.055, 0.11, cooktopWidth + 0.05], materials.darkSteel, [frontX + 0.0275, y - 0.005, centerZ], {
      radius: 0.012,
      name: "Cooktop flush front rail",
    }),
  );

  for (const x of [frontX + 0.56, frontX + 1.55]) {
    for (const z of [centerZ - 1.05, centerZ, centerZ + 1.05]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.025, 10, 28),
        materials.darkSteel,
      );
      ring.position.set(x, y + 0.055, z);
      ring.rotation.x = Math.PI / 2;
      ring.castShadow = true;
      parent.add(ring);
    }
  }
  for (const z of [centerZ - 1.42, centerZ - 0.48, centerZ + 0.48, centerZ + 1.42]) {
    parent.add(
      roundedBox([depth - 0.16, 0.035, 0.035], materials.darkSteel, [centerX, y + 0.07, z], {
        radius: 0.008,
      }),
    );
  }
  parent.add(
    roundedBox([0.12, 0.045, cooktopWidth - 0.57], materials.darkSteel, [backX - 0.12, y + 0.07, centerZ], {
      radius: 0.012,
      name: "Cooktop downdraft channel",
    }),
  );
}

function buildPotFiller(parent, materials, centerZ = 2.475, wallX = 10.6) {
  const group = new THREE.Group();
  group.name = "Wall-mounted pot filler";
  const x = wallX;
  const y = 4.38;
  const z = centerZ;
  group.add(
    cylinder(0.04, 0.47, materials.bronze, [x - 0.09, y, z], {
      rotation: [0, 0, Math.PI / 2],
      radialSegments: 16,
    }),
    cylinder(0.035, 0.76, materials.bronze, [x - 0.3, y, z + 0.33], {
      rotation: [Math.PI / 2, 0, 0],
      radialSegments: 16,
    }),
    cylinder(0.055, 0.12, materials.bronze, [x - 0.12, y, z], {
      rotation: [0, 0, Math.PI / 2],
      radialSegments: 16,
    }),
  );
  const valve = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.022, 8, 24),
    materials.bronze,
  );
  valve.position.set(x - 0.14, y, z);
  valve.rotation.y = Math.PI / 2;
  group.add(valve);
  parent.add(group);
}

function featurelessEllipsoid(size, material, position, name) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 24, 18),
    material,
  );
  mesh.scale.set(...size);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  return mesh;
}

function featurelessLimb(parent, material, start, end, radius, name) {
  const from = new THREE.Vector3(...start);
  const to = new THREE.Vector3(...end);
  const direction = to.clone().sub(from);
  const totalLength = direction.length();
  const geometry = new THREE.CapsuleGeometry(
    radius,
    Math.max(0.001, totalLength - radius * 2),
    6,
    16,
  );
  const limb = new THREE.Mesh(geometry, material);
  limb.position.copy(from).add(to).multiplyScalar(0.5);
  limb.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize(),
  );
  limb.castShadow = true;
  limb.receiveShadow = true;
  limb.name = name;
  parent.add(limb);
  return limb;
}

function buildCooktopScaleFigure(
  parent,
  materials,
  {
    x = 7.45,
    floorY = 0.035,
    z = 1.225,
  } = {},
) {
  const figure = new THREE.Group();
  figure.name = "Exact 60-inch faceless female scale figure at cooktop";
  figure.position.set(x, floorY, z);
  figure.userData.architecturalScaleFigure = true;
  figure.userData.presentation = "female";
  figure.userData.faceless = true;
  figure.userData.featureless = true;
  figure.userData.monochrome = true;
  figure.userData.facingWorldAxis = "+X";
  figure.userData.alignedTo = "Exact 48-inch flush-front cooktop";
  figure.userData.dimensionsInches = {
    height: 60,
    heightFeet: 5,
    cabinetFaceClearance: (8.45 - x) * 12,
    islandWorkingEdgeClearance: (x - 4.45) * 12,
    handWorkingHeight: 39,
    verticalSegments: {
      footAnkle: 2.25,
      lowerLeg: 14,
      thigh: 14.25,
      pelvis: 5.5,
      torso: 13.75,
      neck: 1.5,
      head: 8.75,
    },
  };
  figure.userData.referenceFigure = {
    gender: "female",
    treatment: "faceless featureless architectural mannequin",
    facing: "+X toward cooktop",
    station: "centered on cooktop and hood",
    referenceOnly: true,
  };

  const material = materials.scaleFigure;

  // One smooth lathed shell gives the mannequin a restrained female silhouette:
  // slightly wider hips and shoulders around a tapered waist, without clothing
  // seams, anatomy, or surface features.
  const torsoProfile = [
    [0.35, 0],
    [0.43, 0.16],
    [0.48, 0.4],
    [0.34, 0.64],
    [0.31, 0.82],
    [0.4, 1.08],
    [0.58, 1.32],
    [0.25, 1.48],
  ].map(([radius, y]) => new THREE.Vector2(radius, y));
  const torso = new THREE.Mesh(
    new THREE.LatheGeometry(torsoProfile, 36),
    material,
  );
  torso.position.set(0, 2.72, 0);
  torso.scale.x = 0.63;
  torso.castShadow = true;
  torso.receiveShadow = true;
  torso.name = "Featureless female mannequin torso";
  figure.add(torso);

  // Legs and feet terminate exactly at local Y=0; the head crown terminates at
  // local Y=5.0, making the visible figure exactly 60 inches tall.
  const legStations = [
    {
      side: "left",
      hip: [-0.015, 2.86, -0.2],
      knee: [-0.035, 1.56, -0.17],
      ankle: [-0.055, 0.21, -0.18],
      shoeCenter: [0.13, 0.08, -0.18],
    },
    {
      side: "right",
      hip: [0.015, 2.86, 0.2],
      knee: [0.04, 1.56, 0.17],
      ankle: [0.055, 0.21, 0.18],
      shoeCenter: [0.2, 0.08, 0.18],
    },
  ];
  for (const station of legStations) {
    featurelessLimb(
      figure,
      material,
      station.hip,
      station.knee,
      0.145,
      "Featureless " + station.side + " thigh",
    );
    featurelessLimb(
      figure,
      material,
      station.knee,
      station.ankle,
      0.105,
      "Featureless " + station.side + " lower leg",
    );
    figure.add(
      featurelessEllipsoid(
        [0.46, 0.16, 0.25],
        material,
        station.shoeCenter,
        "Featureless " + station.side + " foot",
      ),
    );
  }

  const armStations = [
    {
      side: "left",
      shoulder: [0, 4.02, -0.5],
      elbow: [0.18, 3.5, -0.43],
      wrist: [0.72, 3.28, -0.28],
      hand: [0.83, 3.25, -0.25],
    },
    {
      side: "right",
      shoulder: [0, 4.02, 0.5],
      elbow: [0.18, 3.5, 0.43],
      wrist: [0.72, 3.28, 0.28],
      hand: [0.83, 3.25, 0.25],
    },
  ];
  for (const station of armStations) {
    featurelessLimb(
      figure,
      material,
      station.shoulder,
      station.elbow,
      0.105,
      "Featureless " + station.side + " upper arm",
    );
    featurelessLimb(
      figure,
      material,
      station.elbow,
      station.wrist,
      0.085,
      "Featureless " + station.side + " forearm",
    );
    figure.add(
      featurelessEllipsoid(
        [0.22, 0.17, 0.16],
        material,
        station.hand,
        "Featureless " + station.side + " hand",
      ),
    );
  }

  const neck = cylinder(0.115, 0.25, material, [0.01, 4.31, 0], {
    radialSegments: 20,
    castShadow: true,
  });
  neck.name = "Featureless mannequin neck";
  figure.add(
    neck,
    featurelessEllipsoid(
      [0.46, 0.6, 0.48],
      material,
      [0.02, 4.7, 0],
      "Completely featureless mannequin head",
    ),
  );

  parent.add(figure);
  return figure;
}

function buildCookWindow(
  parent,
  materials,
  z,
  { planeX = 10.7833333, side = "left", rangeFrontX = 8.45 } = {},
) {
  const windowBottomY = 3.22;
  const windowTopY = WALL_TOP_FRAME_BOTTOM_Y;
  const y = (windowBottomY + windowTopY) * 0.5;
  const width = 45 / 12;
  const height = windowTopY - windowBottomY;
  const frame = new THREE.Group();
  frame.name = side === "left" ? "Left hood window" : "Right hood window";
  frame.userData.dimensionsInches = {
    width: 45,
    height: height * 12,
    plane: planeX * 12,
    rangeFront: rangeFrontX * 12,
    recess: (planeX - rangeFrontX) * 12,
  };

  frame.add(
    roundedBox([0.105, height, width], materials.windowSky, [planeX + 0.0525, y, z], {
      radius: 0.015,
      castShadow: false,
      name: `${side === "left" ? "Left" : "Right"} window daylight plane`,
    }),
    roundedBox([0.03, height - 0.14, width - 0.14], materials.windowGlass, [planeX - 0.02, y, z], {
      radius: 0.01,
      castShadow: false,
      name: `${side === "left" ? "Left" : "Right"} window glass`,
    }),
  );

  for (const edgeZ of [z - width * 0.5, z + width * 0.5]) {
    frame.add(
      roundedBox([0.08, height, 0.075], materials.darkBronze, [planeX - 0.05, y, edgeZ], {
        radius: 0.008,
        name: "Window frame",
      }),
    );
  }
  const horizontalRailHeight = 0.075;
  for (const edgeY of [
    windowBottomY + horizontalRailHeight * 0.5,
    windowTopY - horizontalRailHeight * 0.5,
  ]) {
    frame.add(
      roundedBox([0.08, horizontalRailHeight, width], materials.darkBronze, [planeX - 0.05, edgeY, z], {
        radius: 0.008,
        name: "Window frame",
      }),
    );
  }
  frame.add(
    roundedBox([0.075, 0.055, width - 0.08], materials.darkBronze, [planeX - 0.06, 4.55, z], {
      radius: 0.008,
      name: "Window transom",
    }),
  );
  parent.add(frame);
}

function buildCookWall(root, materials) {
  const cabinetry = new THREE.Group();
  cabinetry.name = "214-inch measured cook wall";

  // From the 28-inch oven face, the stove wall is 216 inches through the
  // module endpoint: a 2-inch inner fluted frame plus 214 inches of modules.
  // The far 2-inch fluted frame remains additive beyond that dimension.
  const overallBackZ = OVERALL_BACK_DATUM_Z;
  const ovenWallDepth = OVEN_WALL_DEPTH;
  const runLength = 214 / 12;
  const runStart = overallBackZ + ovenWallDepth;
  const runEnd = runStart + runLength;
  const overallRunLength = runEnd - overallBackZ;
  const shiftedOverallRunLength = overallRunLength + COOK_WALL_RUN_SHIFT_Z;
  const runCenter = (runStart + runEnd) * 0.5;
  const windowWidth = 45 / 12;
  const hoodWidth = 60 / 12;
  const nicheWidth = windowWidth * 2 + hoodWidth;
  const nicheLeft = runCenter - nicheWidth * 0.5;
  const nicheRight = runCenter + nicheWidth * 0.5;
  const cabinetFrontX = 8.45;
  const windowPlaneX = cabinetFrontX + COOK_WALL_CABINET_DEPTH;
  const cabinetBodyCenterX = cabinetFrontX + COOK_WALL_CABINET_DEPTH * 0.5;
  const cabinetBodyDepth = COOK_WALL_CABINET_DEPTH;
  const tallBankSkinSetback = 2.125 / 12;
  const pocketCenterX = cabinetBodyCenterX;
  const pocketDepth = COOK_WALL_CABINET_DEPTH;
  const rangeBackX = windowPlaneX;
  const cabinetTopY = WALL_TOP_FRAME_BOTTOM_Y;
  const ceilingUndersideY = WALL_CEILING_UNDERSIDE_Y;
  const headerBottomY = cabinetTopY;
  const headerHeight = ceilingUndersideY - headerBottomY;
  const countertopDepth = 28.32 / 12;
  const countertopFrontOverhang = 0.32 / 12;
  const countertopCenterX = cabinetFrontX - countertopFrontOverhang + countertopDepth * 0.5;
  const baseCarcassDepth = COOK_WALL_CABINET_DEPTH - 2.125 / 12;
  const baseCarcassCenterX = windowPlaneX - baseCarcassDepth * 0.5;
  const nicheBackingCenterX = windowPlaneX + 0.06;
  const backsplashX = windowPlaneX - 0.01;
  const hoodBackX = windowPlaneX - 0.05;

  cabinetry.userData.dimensionsInches = {
    run: runLength * 12,
    exposedRun: runLength * 12,
    architecturalDatum: shiftedOverallRunLength * 12,
    moduleEndStation: shiftedOverallRunLength * 12,
    framedEndStation: (shiftedOverallRunLength + WALL_SIDE_FRAME_WIDTH) * 12,
    overallBackDatum: overallBackZ * 12,
    overallEndDatum: (runEnd + COOK_WALL_RUN_SHIFT_Z) * 12,
    outerFrameEndDatum: (runEnd + COOK_WALL_RUN_SHIFT_Z + WALL_SIDE_FRAME_WIDTH) * 12,
    ovenWallDepth: ovenWallDepth * 12,
    cookStartStation: (ovenWallDepth + COOK_WALL_RUN_SHIFT_Z) * 12,
    translationAlongWall: { axis: "z", inches: 2 },
    toeKicksRemoved: true,
    finishedFloorDatumInches: CABINET_FLOOR_DATUM_Y * 12,
    wallLengthIncludingInnerFrame: (WALL_SIDE_FRAME_WIDTH + runLength) * 12,
    countertopRun: nicheWidth * 12,
    moduleSchedule: {
      tallStorage: 32,
      leftWindowBay: 45,
      hoodBay: 60,
      rightWindowBay: 45,
      refrigerator: 32,
    },
    tallCabinetWidths: [32, 32],
    windowWidths: [45, 45],
    refrigeratorWidth: 32,
    refrigeratorHeight: 84,
    upperTowerCabinetHeight: 16,
    towerVerticalSchedule: [CABINET_FLOOR_DATUM_Y * 12, 84, 100, 106],
    towerRoles: {
      left: "84-inch paneled refrigerator with upper cabinet",
      right: "mirrored 84-inch tower with upper cabinet",
    },
    cooktopWidth: 48,
    hoodWidth: 60,
    cabinetFrontDatum: cabinetFrontX * 12,
    windowRecess: (windowPlaneX - cabinetFrontX) * 12,
    rangeDepth: (rangeBackX - cabinetFrontX) * 12,
    cabinetSideDepth: cabinetBodyDepth * 12,
    hoodCenterFromOverallBack: (
      runCenter + COOK_WALL_RUN_SHIFT_Z - overallBackZ
    ) * 12,
    hoodCenterFromExposedStart: (runCenter - runStart) * 12,
    cabinetTop: cabinetTopY * 12,
    headerBottom: headerBottomY * 12,
    headerHeight: headerHeight * 12,
    additiveSideFrames: {
      widthEach: 2,
      originalRun: 214,
      wallIncludingInnerFrame: 216,
      framedEnvelope: 218,
      outsideTallCabinets: true,
      innerCornerReveal: 2,
      outerFrameAddition: 2,
    },
  };

  // The fixed rear datum remains at the back of the oven wall while the cook
  // assembly advances two inches along Z, placing the module endpoint at 244.
  // Counter-offset the proxy locally because it is parented to the shifted wall.
  const overallDatumLocalStart = overallBackZ - COOK_WALL_RUN_SHIFT_Z;
  const overallDatumProxy = roundedBox(
    [0.01, 0.01, shiftedOverallRunLength],
    materials.shadow,
    [10.99, 0.1, overallDatumLocalStart + shiftedOverallRunLength * 0.5],
    { radius: 0, name: "Exact 244-inch shifted back-wall module-end datum proxy" },
  );
  overallDatumProxy.visible = false;
  overallDatumProxy.userData.dimensionsInches = {
    moduleEnd: 244,
    framedEnd: 246,
    stoveWallIncludingInnerFrame: 216,
    datumType: "rear datum to shifted cook-module endpoint",
    ovenWallDepth: 28,
    exposedCookRun: 214,
  };

  const cookCarcassHeight = cabinetTopY + 0.005;
  const cookCarcassCenterY = (cabinetTopY - 0.005) * 0.5;
  const cookCarcass = roundedBox([
    0.28,
    cookCarcassHeight,
    runLength,
  ], materials.smokedOakDark, [
    windowPlaneX + 0.14,
    cookCarcassCenterY,
    runCenter,
  ], {
    radius: 0.025,
    name: "Cook wall carcass",
  });
  // This mesh remains as the exact measured wall-envelope proxy used by the
  // plan audit. Rendering it behind the recessed windows exposed broad gray
  // strips through the open tower sides, so the visible finish is now carried
  // by the individual full-depth towers and the hood backsplash instead.
  cookCarcass.visible = false;
  cookCarcass.userData.dimensionProxy = true;
  cookCarcass.userData.windowBaysOpen = true;
  cabinetry.add(overallDatumProxy, cookCarcass);

  // Full-depth tall banks flank the recessed hood/window pocket.
  const leftBankCenter = (runStart + nicheLeft) * 0.5;
  const rightBankCenter = (nicheRight + runEnd) * 0.5;
  const bankWidth = nicheLeft - runStart;
  const bankBodyDepth = cabinetBodyDepth - tallBankSkinSetback;
  const bankBodyHeight = cabinetTopY - WALL_CABINET_FINISHED_BOTTOM_Y;
  const bankBodyCenter = [
    cabinetBodyCenterX + tallBankSkinSetback * 0.5,
    (cabinetTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
  ];
  const openInnerFaceMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
    side: THREE.DoubleSide,
  });
  openInnerFaceMaterial.name = "Invisible cook-tower window-side face";

  const darkTowerInteriorBackMaterial = materials.darkWallWalnut.clone();
  darkTowerInteriorBackMaterial.name = "Dark graphite-walnut tower interior back";
  darkTowerInteriorBackMaterial.side = THREE.DoubleSide;
  darkTowerInteriorBackMaterial.userData = {
    ...materials.darkWallWalnut.userData,
    interiorFinish: true,
    finish: "dark graphite-taupe wall framing",
    faceDirection: "+X rear",
  };

  function buildOpenInnerTallBank(centerZ, innerMaterialIndex, name, side) {
    const geometry = new THREE.BoxGeometry(bankBodyDepth, bankBodyHeight, bankWidth - 0.04);
    const faceMaterials = Array(6).fill(materials.darkWallWalnut);
    // The side remains physically open, while the exposed rear of the tower
    // reads as the continuous dark framing field instead of falling through
    // to plaster.
    // Double-sided rendering exposes its interior-facing side without adding
    // a new full-depth jamb or consuming any of the exact 45-inch window bay.
    faceMaterials[0] = darkTowerInteriorBackMaterial;
    faceMaterials[innerMaterialIndex] = openInnerFaceMaterial;
    const body = new THREE.Mesh(geometry, faceMaterials);
    body.position.set(bankBodyCenter[0], bankBodyCenter[1], centerZ);
    body.castShadow = false;
    body.receiveShadow = true;
    body.name = name;
    body.userData = {
      fullDepth: true,
      windowSideFaceOpen: true,
      windowSide: side,
      interiorBackFaceMaterialIndex: 0,
      interiorFinish: "dark graphite-taupe wall framing",
      windowBayIntrusionInches: 0,
      dimensionsInches: {
        depth: bankBodyDepth * 12,
        width: (bankWidth - 0.04) * 12,
        height: bankBodyHeight * 12,
      },
    };
    return body;
  }

  const leftBankBody = buildOpenInnerTallBank(
    leftBankCenter,
    4,
    "Rear tall cabinet bank body with open window-side face",
    "right",
  );
  const rightBankBody = buildOpenInnerTallBank(
    rightBankCenter,
    5,
    "Front tall cabinet bank body with open window-side face",
    "left",
  );
  const towerStileDepth = 2.28 / 12;
  const towerStileFrontReveal = -0.036 / 12;
  const towerStileCenterX = cabinetFrontX
    + towerStileFrontReveal
    + towerStileDepth * 0.5;
  cabinetry.add(
    leftBankBody,
    rightBankBody,
    roundedBox([towerStileDepth, bankBodyHeight, 0.055], materials.darkWallWalnut, [
      // A 0.036-inch forward offset prevents coplanar overlap with the
      // adjacent tower-front finish. The deeper return overlaps the recessed
      // tower body behind the two-inch sculpted facade pocket.
      towerStileCenterX,
      bankBodyCenter[1],
      nicheLeft - 0.0275,
    ], {
      radius: 0.008,
      name: "Left tower slim finished window-side stile",
    }),
    roundedBox([towerStileDepth, bankBodyHeight, 0.055], materials.darkWallWalnut, [
      // A 0.036-inch forward offset prevents coplanar overlap with the
      // adjacent tower-front finish. The deeper return overlaps the recessed
      // tower body behind the two-inch sculpted facade pocket.
      towerStileCenterX,
      bankBodyCenter[1],
      nicheRight + 0.0275,
    ], {
      radius: 0.008,
      name: "Right tower slim finished window-side stile",
    }),
    roundedBox([
      cabinetBodyDepth,
      cabinetTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
      0.18,
    ], materials.darkWallWalnut, [
      cabinetBodyCenterX,
      (cabinetTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      runStart + 0.09,
    ], {
      radius: 0.012,
      name: "28-inch cook-wall occlusion of oven facade",
    }),
    roundedBox([
      cabinetBodyDepth,
      cabinetTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
      0.18,
    ], materials.darkWallWalnut, [
      cabinetBodyCenterX,
      (cabinetTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      runEnd - 0.09,
    ], {
      radius: 0.012,
      name: "Front full-depth cabinet side return",
    }),
  );

  // The two 32-inch towers share the same 84-inch appliance datum and the
  // same 16-inch upper cabinet. The left tower contains the refrigerator;
  // the right tower mirrors its visible proportions.
  const refrigeratorTopY = 84 / 12;
  const towerFaceReveal = 0.025;
  const lowerFaceBottomY = WALL_CABINET_FINISHED_BOTTOM_Y;
  const lowerFaceTopY = refrigeratorTopY - towerFaceReveal * 0.5;
  const lowerFaceHeight = lowerFaceTopY - lowerFaceBottomY;
  const upperFaceBottomY = refrigeratorTopY + towerFaceReveal * 0.5;
  const upperFaceTopY = cabinetTopY - towerFaceReveal * 0.5;
  const upperFaceHeight = upperFaceTopY - upperFaceBottomY;

  function buildCookTowerFace(centerZ, { side, role, pullZ }) {
    const tower = new THREE.Group();
    tower.name = side === "left"
      ? "Left 32-inch refrigerator and upper cabinet tower"
      : "Right 32-inch mirrored refrigerator-height tower";
    tower.userData.dimensionsInches = {
      width: 32,
      applianceEnvelopeHeight: 84,
      upperCabinetBounds: [84, 100],
      upperCabinetHeight: 16,
      headerBounds: [100, 106],
      role,
      mirrorsOppositeTower: side === "right",
    };

    const envelopeProxy = roundedBox([
      0.02,
      refrigeratorTopY,
      bankWidth,
    ], materials.shadow, [
      8.48,
      refrigeratorTopY * 0.5,
      centerZ,
    ], {
      radius: 0,
      castShadow: false,
      name: side === "left"
        ? "Exact 32 by 84 inch left refrigerator envelope proxy"
        : "Exact 32 by 84 inch right mirrored tower envelope proxy",
    });
    envelopeProxy.visible = false;
    envelopeProxy.userData.dimensionsInches = { width: 32, height: 84 };

    const lowerFront = roundedBox([
      0.1,
      lowerFaceHeight,
      bankWidth - 0.035,
    ], materials.smokedOak, [
      8.5,
      (lowerFaceBottomY + lowerFaceTopY) * 0.5,
      centerZ,
    ], {
      radius: 0.018,
      castShadow: false,
      name: side === "left"
        ? "Left 84-inch paneled refrigerator front"
        : "Right mirrored 84-inch tower front",
    });
    lowerFront.userData.dimensionsInches = {
      nominalWidth: 32,
      applianceEnvelopeHeight: 84,
      visibleBounds: [lowerFaceBottomY * 12, lowerFaceTopY * 12],
    };

    const upperFront = roundedBox([
      0.1,
      upperFaceHeight,
      bankWidth - 0.035,
    ], materials.smokedOak, [
      8.5,
      (upperFaceBottomY + upperFaceTopY) * 0.5,
      centerZ,
    ], {
      radius: 0.018,
      castShadow: false,
      name: side === "left"
        ? "Left 16-inch refrigerator upper cabinet front"
        : "Right mirrored 16-inch upper cabinet front",
    });
    upperFront.userData.dimensionsInches = {
      nominalWidth: 32,
      nominalHeight: 16,
      nominalBounds: [84, 100],
    };

    tower.add(
      envelopeProxy,
      lowerFront,
      upperFront,
      roundedBox([0.028, 0.022, bankWidth - 0.06], materials.shadow, [
        8.435,
        refrigeratorTopY,
        centerZ,
      ], {
        radius: 0,
        name: side === "left"
          ? "Left refrigerator 84-inch horizontal reveal"
          : "Right mirrored tower 84-inch horizontal reveal",
      }),
      roundedBox([0.035, 2.7, 0.055], materials.darkBronze, [8.4325, 4.1, pullZ], {
        radius: 0.012,
        name: side === "left"
          ? "Left refrigerator integrated pull"
          : "Right mirrored tower integrated pull",
      }),
      roundedBox([0.035, 0.035, 0.92], materials.darkBronze, [
        8.4325,
        upperFaceBottomY + 0.16,
        centerZ,
      ], {
        radius: 0.01,
        name: side === "left"
          ? "Left upper cabinet integrated pull"
          : "Right upper cabinet integrated pull",
      }),
    );
    return tower;
  }

  const leftRefrigeratorTower = buildCookTowerFace(leftBankCenter, {
    side: "left",
    role: "contains 84-inch refrigerator",
    pullZ: nicheLeft - 0.22,
  });
  const rightMirroredTower = buildCookTowerFace(rightBankCenter, {
    side: "right",
    role: "mirrors left refrigerator tower",
    pullZ: nicheRight + 0.22,
  });
  cabinetry.add(
    leftRefrigeratorTower,
    rightMirroredTower,
    roundedBox([
      0.028,
      upperFaceTopY - lowerFaceBottomY,
      0.022,
    ], materials.shadow, [
      8.435,
      (upperFaceTopY + lowerFaceBottomY) * 0.5,
      nicheLeft,
    ], {
      radius: 0,
      name: "Left refrigerator boundary reveal",
    }),
    roundedBox([
      0.028,
      upperFaceTopY - lowerFaceBottomY,
      0.022,
    ], materials.shadow, [
      8.435,
      (upperFaceTopY + lowerFaceBottomY) * 0.5,
      nicheRight,
    ], {
      radius: 0,
      name: "Right mirrored tower boundary reveal",
    }),
  );
  // The work niche is genuinely deep: cabinet fronts and range begin at the
  // same datum, while the backsplash and window glass sit exactly 28 inches back.
  const cookBaseCarcassTopY = 2.96;
  const cookBaseFrontTopY = 2.91;
  const cookBaseRevealTopY = 2.86;
  cabinetry.add(
    roundedBox([
      0.12,
      cabinetTopY - 3.05,
      nicheWidth,
    ], materials.plaster, [
      nicheBackingCenterX,
      (cabinetTopY + 3.05) * 0.5,
      runCenter,
    ], {
      radius: 0.015,
      name: "Cook niche plaster",
    }),
    roundedBox([countertopDepth, 0.2, nicheWidth + 0.22], materials.marbleEdge, [countertopCenterX, 3.08, runCenter], {
      radius: 0.045,
      name: "Cook wall countertop",
    }),
    roundedBox([
      baseCarcassDepth,
      cookBaseCarcassTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
      nicheWidth,
    ], materials.smokedOakDark, [
      baseCarcassCenterX,
      (cookBaseCarcassTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      runCenter,
    ], {
      radius: 0.02,
      name: "Cook wall base cabinets",
    }),
  );

  const cookCounterBody = cabinetry.getObjectByName("Cook wall countertop");
  cookCounterBody.userData.stoneCutId = BRECCIA_CUTS.cook.id;
  cookCounterBody.userData.edgeForStoneCut = BRECCIA_CUTS.cook.id;
  cookCounterBody.userData.dimensionsInches = [28.32, 2.4, 152.64];

  const cookStoneSurface = plane(
    [countertopDepth - 0.02, nicheWidth + 0.2],
    materials.marble,
    [countertopCenterX, 3.183, runCenter],
    [-Math.PI / 2, 0, 0],
  );
  remapPlaneUvLongAxisToV(cookStoneSurface.geometry);
  cookStoneSurface.name = "Cook wall continuous Breccia Imperiale surface";
  cookStoneSurface.castShadow = false;
  cookStoneSurface.userData = {
    stoneCutId: BRECCIA_CUTS.cook.id,
    masterAsset: BRECCIA_MASTER_ASSET,
    pixelRect: [...BRECCIA_CUTS.cook.pixelRect],
    physicalSizeInches: [...BRECCIA_CUTS.cook.physicalSizeInches],
    nonTileable: true,
    longAxisUv: "master-u along world-z",
  };
  cabinetry.add(cookStoneSurface);

  const baseModules = [
    [nicheLeft + windowWidth * 0.5, windowWidth, "Exact 45-inch left window storage bay"],
    [runCenter, hoodWidth, "Exact 60-inch centered hood-zone base module"],
    [nicheRight - windowWidth * 0.5, windowWidth, "Exact 45-inch right window storage bay"],
  ];
  for (const [z, width, name] of baseModules) {
    const front = roundedBox([
      0.095,
      cookBaseFrontTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
      width - 0.035,
    ], materials.smokedOak, [
      8.4975,
      (cookBaseFrontTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
      z,
    ], {
      radius: 0.016,
      name,
    });
    front.userData.dimensionsInches = { width: width * 12 };
    cabinetry.add(front);
  }
  for (const z of [nicheLeft, nicheLeft + windowWidth, nicheRight - windowWidth, nicheRight]) {
    cabinetry.add(
      roundedBox([
        0.026,
        cookBaseRevealTopY - WALL_CABINET_FINISHED_BOTTOM_Y,
        0.018,
      ], materials.shadow, [
        8.437,
        (cookBaseRevealTopY + WALL_CABINET_FINISHED_BOTTOM_Y) * 0.5,
        z,
      ], {
        radius: 0,
        name: "Measured cook-wall base reveal",
      }),
    );
  }

  buildCookWindow(cabinetry, materials, runCenter - (hoodWidth + windowWidth) * 0.5, {
    planeX: windowPlaneX,
    side: "left",
    rangeFrontX: cabinetFrontX,
  });
  buildCookWindow(cabinetry, materials, runCenter + (hoodWidth + windowWidth) * 0.5, {
    planeX: windowPlaneX,
    side: "right",
    rangeFrontX: cabinetFrontX,
  });

  const hoodBacksplash = plane(
    [hoodWidth, headerBottomY - 3.18],
    materials.darkWallWalnut,
    [backsplashX, (headerBottomY + 3.18) * 0.5, runCenter],
    [0, -Math.PI / 2, 0],
  );
  hoodBacksplash.name = "Full-height cabinet-matched blue walnut hood backsplash";
  hoodBacksplash.userData.dimensionsInches = {
    width: 60,
    height: (headerBottomY - 3.18) * 12,
    material: "dark graphite-taupe wall framing",
    uvOrientation: "vertical grain",
  };

  // Keep the recessed window bays open all the way to the tower edges. The
  // former full-depth pocket jambs read as thick panels masking the glass;
  // the slim finished stiles at the cabinet fronts now provide the intended
  // edge detail while the tower carcasses retain their full 28-inch depth.
  cabinetry.add(hoodBacksplash);

  const hoodDepth = 1.75;
  const hoodBottomY = 5.945;
  const hoodTopY = headerBottomY;
  const hoodHeight = hoodTopY - hoodBottomY;
  const hoodCenterY = (hoodTopY + hoodBottomY) * 0.5;
  const hoodCenterX = hoodBackX - hoodDepth * 0.5;
  const hoodFrontEdgeX = hoodCenterX - hoodDepth * 0.5 - 0.012;
  const hood = roundedBox([hoodDepth, hoodHeight, hoodWidth], materials.hoodBrass, [
    hoodCenterX,
    hoodCenterY,
    runCenter,
  ], {
    radius: 0.025,
    segments: 4,
    name: "Exact 60-inch brass statement hood",
  });
  hood.userData.dimensionsInches = {
    width: 60,
    height: hoodHeight * 12,
    depth: hoodDepth * 12,
    shape: "rectangular",
    chimney: false,
    finish: "patinated brass",
  };
  cabinetry.add(
    hood,
    roundedBox([0.035, 0.055, hoodWidth - 0.07], materials.hoodBrassEdge, [
      hoodFrontEdgeX,
      hoodTopY - 0.0325,
      runCenter,
    ], {
      radius: 0.008,
      name: "Patinated brass folded top edge",
    }),
    roundedBox([0.035, 0.055, hoodWidth - 0.07], materials.hoodBrassEdge, [
      hoodFrontEdgeX,
      hoodTopY - hoodHeight + 0.0325,
      runCenter,
    ], {
      radius: 0.008,
      name: "Patinated brass folded bottom edge",
    }),
    roundedBox([0.035, hoodHeight - 0.11, 0.05], materials.hoodBrassEdge, [
      hoodFrontEdgeX,
      hoodCenterY,
      runCenter - hoodWidth * 0.5 + 0.0325,
    ], {
      radius: 0.008,
      name: "Patinated brass folded side edge",
    }),
    roundedBox([0.035, hoodHeight - 0.11, 0.05], materials.hoodBrassEdge, [
      hoodFrontEdgeX,
      hoodCenterY,
      runCenter + hoodWidth * 0.5 - 0.0325,
    ], {
      radius: 0.008,
      name: "Patinated brass folded side edge",
    }),
    roundedBox([hoodDepth - 0.17, 0.035, hoodWidth - 0.3], materials.warmLight, [
      hoodCenterX,
      hoodCenterY - hoodHeight * 0.5 - 0.0175,
      runCenter,
    ], {
      radius: 0.012,
      castShadow: false,
      name: "Hood task light",
    }),
  );

  // The reference uses one smooth, dark six-inch ceiling band. The existing
  // 100-to-106-inch envelope is retained exactly; no taller upper panel is
  // introduced.
  const cookFrameBacking = roundedBox([
    pocketDepth,
    headerHeight,
    runLength,
  ], materials.darkWallWalnut, [
    pocketCenterX,
    (ceilingUndersideY + headerBottomY) * 0.5,
    runCenter,
  ], {
    radius: 0.012,
    name: "Cook-wall 6-inch fluted ceiling frame backing",
  });
  cookFrameBacking.userData.dimensionsInches = {
    height: 6,
    bottom: headerBottomY * 12,
    top: ceilingUndersideY * 12,
    finish: "dark graphite-taupe walnut framing",
  };
  cabinetry.add(cookFrameBacking);
  const cookFrameFlutes = addVerticalFlutes(cabinetry, {
    width: runLength,
    height: headerHeight - 0.04,
    depth: 0.04,
    position: [
      cabinetFrontX - 0.02,
      (ceilingUndersideY + headerBottomY) * 0.5,
      runCenter,
    ],
    material: materials.darkWallWalnut,
    facing: "x",
    fitEdges: true,
    name: "Cook-wall 6-inch ceiling-frame raised walnut fluting",
  });
  cookFrameFlutes.userData.wallTopFrame = true;
  cookFrameFlutes.userData.frameHeightInches = 6;
  cookFrameFlutes.userData.finish = "dark graphite-taupe walnut";
  cookFrameFlutes.userData.matchesIslandProfile = true;
  cookFrameFlutes.visible = false;
  cookFrameFlutes.userData.replacedBySmoothReferencePanel = true;
  buildAdditiveWallSideFrame(cabinetry, materials, {
    name: "Cook-wall left additive 2-inch",
    wall: "cook",
    side: "left of tall storage",
    facing: "x",
    center: runStart - WALL_SIDE_FRAME_WIDTH * 0.5,
    frontFace: cabinetFrontX,
    backFace: windowPlaneX,
    originalBoundary: runStart,
  });
  buildAdditiveWallSideFrame(cabinetry, materials, {
    name: "Cook-wall right additive 2-inch",
    wall: "cook",
    side: "right of refrigerator",
    facing: "x",
    center: runEnd + WALL_SIDE_FRAME_WIDTH * 0.5,
    frontFace: cabinetFrontX,
    backFace: windowPlaneX,
    originalBoundary: runEnd,
  });

  buildCooktopModules(cabinetry, materials, {
    frontX: cabinetFrontX,
    backX: rangeBackX,
    centerZ: runCenter,
  });
  buildPotFiller(cabinetry, materials, runCenter, windowPlaneX - 0.1);
  buildCooktopScaleFigure(cabinetry, materials, {
    x: cabinetFrontX - 1,
    floorY: 0.035,
    z: runCenter,
  });

  const hoodLight = new THREE.RectAreaLight(0xffd8ad, 3.2, 1.45, hoodWidth - 0.55);
  hoodLight.position.set(
    hoodCenterX,
    hoodCenterY - hoodHeight * 0.5 - 0.06,
    runCenter,
  );
  hoodLight.lookAt(hoodCenterX, 3.2, runCenter);
  hoodLight.name = "Hood task light";
  hoodLight.userData.baseIntensity = 3.2;
  hoodLight.userData.eveningIntensity = 7;
  cabinetry.add(hoodLight);

  cabinetry.position.z = COOK_WALL_RUN_SHIFT_Z;
  cabinetry.userData.cornerFrameOuterDatumInches = OVEN_WALL_FINISHED_FACE_Z * 12;
  root.add(cabinetry);
}

function makeStool(materials, x, z) {
  const stool = new THREE.Group();
  stool.name = "Counter stool";
  const seatY = 2.22;
  stool.add(
    roundedBox([1.25, 0.2, 0.76], materials.leather, [x, seatY, z], {
      radius: 0.16,
      segments: 5,
      name: "Leather saddle seat",
    }),
  );
  const legOffsetX = 0.43;
  const legOffsetZ = 0.22;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = cylinder(0.035, 1.98, materials.darkBronze, [
        x + sx * legOffsetX,
        1.19,
        z + sz * legOffsetZ,
      ], {
        radialSegments: 12,
      });
      leg.rotation.z = sx * 0.06;
      leg.rotation.x = sz * 0.035;
      stool.add(leg);
    }
  }
  stool.add(
    cylinder(0.026, 0.9, materials.darkBronze, [x, 0.87, z - 0.21], {
      radialSegments: 12,
      rotation: [0, 0, Math.PI / 2],
    }),
    cylinder(0.026, 0.9, materials.darkBronze, [x, 0.87, z + 0.21], {
      radialSegments: 12,
      rotation: [0, 0, Math.PI / 2],
    }),
    cylinder(0.026, 0.47, materials.darkBronze, [x - 0.43, 0.87, z], {
      radialSegments: 12,
      rotation: [Math.PI / 2, 0, 0],
    }),
    cylinder(0.026, 0.47, materials.darkBronze, [x + 0.43, 0.87, z], {
      radialSegments: 12,
      rotation: [Math.PI / 2, 0, 0],
    }),
  );
  return stool;
}

function makeVase(materials) {
  const points = [
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.23, 0.08),
    new THREE.Vector2(0.32, 0.28),
    new THREE.Vector2(0.34, 0.58),
    new THREE.Vector2(0.29, 0.85),
    new THREE.Vector2(0.16, 1.05),
    new THREE.Vector2(0.13, 1.28),
  ];
  const vase = new THREE.Mesh(
    new THREE.LatheGeometry(points, 32),
    materials.warmCeramic,
  );
  vase.castShadow = true;
  vase.receiveShadow = true;
  return vase;
}

function addBranch(parent, materials, start, controlA, controlB, end) {
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(...start),
    new THREE.Vector3(...controlA),
    new THREE.Vector3(...controlB),
    new THREE.Vector3(...end),
  );
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 20, 0.016, 7, false),
    materials.darkBronze,
  );
  stem.castShadow = true;
  parent.add(stem);

  for (const t of [0.5, 0.68, 0.84]) {
    const p = curve.getPoint(t);
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 8),
      materials.plant,
    );
    leaf.scale.set(0.45, 1, 0.18);
    leaf.position.copy(p);
    leaf.rotation.set(t * 2, t * 4, t);
    leaf.castShadow = true;
    parent.add(leaf);
  }
}

function buildIslandAccessories(parent, materials) {
  const accessories = new THREE.Group();
  accessories.name = "Island styling";

  const tray = roundedBox([2.25, 0.055, 0.9], materials.bronze, [-2.22, 3.38, 0.16], {
    radius: 0.08,
    name: "Bronze tray",
  });
  accessories.add(tray);

  // Low sculptural bowl.
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 32, 16, 0, TAU, 0, Math.PI * 0.44),
    materials.charcoal,
  );
  bowl.scale.y = 0.34;
  bowl.rotation.x = Math.PI;
  bowl.position.set(-2.35, 3.55, 0.18);
  bowl.castShadow = true;
  accessories.add(bowl);
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * TAU;
    const fruit = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 + (i % 3) * 0.012, 16, 12),
      i % 2 ? materials.warmCeramic : materials.onyxSoft,
    );
    fruit.position.set(
      -2.35 + Math.cos(angle) * 0.22,
      3.63 + (i % 3) * 0.035,
      0.18 + Math.sin(angle) * 0.19,
    );
    fruit.castShadow = true;
    accessories.add(fruit);
  }

  const vaseArrangement = new THREE.Group();
  vaseArrangement.name = "Ceramic vase arrangement";
  vaseArrangement.position.set(-2.7, 0, -1.2);
  const vase = makeVase(materials);
  vase.position.set(0, 3.34, 0);
  vaseArrangement.add(vase);
  addBranch(
    vaseArrangement,
    materials,
    [0, 4.51, 0],
    [-0.3, 5.1, 0.2],
    [-0.68, 5.78, -0.18],
    [-1.02, 6.22, -0.02],
  );
  addBranch(
    vaseArrangement,
    materials,
    [0, 4.48, 0],
    [0.3, 5.16, 0.14],
    [0.5, 5.55, 0.64],
    [0.74, 5.94, 0.52],
  );
  addBranch(
    vaseArrangement,
    materials,
    [0, 4.47, 0],
    [0.08, 5.05, -0.34],
    [-0.06, 5.52, -0.56],
    [-0.22, 5.85, -0.78],
  );
  accessories.add(vaseArrangement);

  // Layered design books.
  accessories.add(
    roundedBox([1.26, 0.08, 0.78], materials.plaster, [0.48, 3.42, -0.62], {
      radius: 0.018,
    }),
    roundedBox([1.1, 0.09, 0.72], materials.onyx, [0.45, 3.51, -0.6], {
      radius: 0.018,
      rotation: [0, 0.09, 0],
    }),
  );

  parent.add(accessories);
}

function buildIslandSink(parent, materials) {
  const sink = new THREE.Group();
  sink.name = "Exact 30-inch island sink";
  sink.userData.dimensionsInches = { width: 30 };
  sink.add(
    roundedBox([2.5, 0.045, 1.56], materials.darkSteel, [0, 3.006, -1.42], {
      radius: 0.12,
      segments: 6,
      name: "Sink rim",
    }),
    roundedBox([2.32, 0.035, 1.34], materials.blackGlass, [0, 3.033, -1.42], {
      radius: 0.11,
      segments: 5,
      name: "Inset sink basin",
    }),
  );

  const faucetCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0.86, 3.02, -0.53),
    new THREE.Vector3(0.86, 4.12, -0.53),
    new THREE.Vector3(0.86, 4.22, -1.46),
    new THREE.Vector3(0.86, 3.62, -1.5),
  );
  const faucet = new THREE.Mesh(
    new THREE.TubeGeometry(faucetCurve, 32, 0.045, 12, false),
    materials.brass,
  );
  faucet.name = "Brass island faucet";
  faucet.castShadow = true;
  sink.add(
    faucet,
    cylinder(0.075, 0.22, materials.brass, [0.86, 3.1, -0.53], {
      radialSegments: 20,
    }),
    cylinder(0.025, 0.26, materials.brass, [1.03, 3.25, -0.5], {
      radialSegments: 14,
      rotation: [0, 0, Math.PI / 2],
    }),
  );
  sink.position.x = -8 / 12;
  sink.userData.alignmentInches = {
    slabOffset: 8,
    hoodCenterFromExposedCookStart: 107,
    hoodCenterFromOverallBack: 137,
    sinkCenterFromOverallBack: 135,
    hoodToSinkOffset: 2,
  };
  parent.add(sink);
}

function buildIsland(root, materials) {
  const island = new THREE.Group();
  island.name = "130-inch fluted island with L seating";

  const topLength = 130 / 12;
  const topDepth = 60 / 12;
  const baseLength = 115 / 12;
  const baseDepth = 45 / 12;
  const finishedHeight = 36 / 12;
  const slabThickness = 2.25 / 12;
  const floorDatum = CABINET_FLOOR_DATUM_Y;
  const bodyBottom = floorDatum;
  const slabMinX = -topLength * 0.5;
  const slabMaxX = topLength * 0.5;
  const slabMinZ = -topDepth * 0.5;
  const slabMaxZ = topDepth * 0.5;
  const baseMinX = slabMinX;
  const baseMinZ = slabMinZ;
  const baseCenterX = baseMinX + baseLength * 0.5;
  const baseCenterZ = baseMinZ + baseDepth * 0.5;
  const baseMaxX = baseMinX + baseLength;
  const baseMaxZ = baseMinZ + baseDepth;
  const baseHeight = finishedHeight - slabThickness - bodyBottom;
  const baseCenterY = bodyBottom + baseHeight * 0.5;
  const slabCenterY = finishedHeight - slabThickness * 0.5;
  // The 115 × 45-inch cabinet core occupies the working corner of the
  // 130 × 60-inch slab. The seating faces sit on the nominal core lines,
  // while three long solid-walnut wings flare through the full 15-inch
  // overhang to the actual stone corners.
  const seatingOverhang = 15 / 12;
  const rightFaceX = baseMaxX;
  const rightFaceMinZ = baseMinZ + seatingOverhang;
  const frontFaceZ = baseMaxZ;
  const rightFaceMaxZ = frontFaceZ;
  const rightFaceSpan = rightFaceMaxZ - rightFaceMinZ;
  const frontFaceMinX = baseMinX + seatingOverhang;
  const frontFaceMaxX = rightFaceX;
  const frontFaceSpan = frontFaceMaxX - frontFaceMinX;
  const frontFaceCenterX = (frontFaceMinX + frontFaceMaxX) * 0.5;
  const diagonalLength = Math.hypot(seatingOverhang, seatingOverhang);
  const diagonalWingThickness = 1.25 / 12;
  // Keep the measured 115 × 45-inch cabinet carcass intact. The two marked
  // triangular fills are modeled as separate floor-to-stone wood prisms so
  // the front-right seating corner remains genuinely open.
  const footprintPoints = [
    [baseMinX, baseMinZ],
    [baseMaxX, baseMinZ],
    [baseMaxX, baseMaxZ],
    [baseMinX, baseMaxZ],
  ];

  const makeFootprintMesh = (points, height, bottom, material, name) => {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i][0], points[i][1]);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 1,
      steps: 1,
    });
    geometry.rotateX(Math.PI / 2);
    geometry.translate(0, bottom + height, 0);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.footprintInches = points.map(([pointX, pointZ]) => [
      pointX * 12,
      pointZ * 12,
    ]);
    return mesh;
  };

  const clipFootprintBoundary = (points, axis, boundary, keepGreater) => {
    const clipped = [];
    for (let index = 0; index < points.length; index += 1) {
      const current = points[index];
      const previous = points[(index + points.length - 1) % points.length];
      const currentInside = keepGreater
        ? current[axis] >= boundary - 1e-8
        : current[axis] <= boundary + 1e-8;
      const previousInside = keepGreater
        ? previous[axis] >= boundary - 1e-8
        : previous[axis] <= boundary + 1e-8;
      if (currentInside !== previousInside) {
        const denominator = current[axis] - previous[axis];
        const amount = Math.abs(denominator) < 1e-10
          ? 0
          : (boundary - previous[axis]) / denominator;
        const intersection = [
          previous[0] + (current[0] - previous[0]) * amount,
          previous[1] + (current[1] - previous[1]) * amount,
        ];
        intersection[axis] = boundary;
        clipped.push(intersection);
      }
      if (currentInside) clipped.push(current);
    }
    return clipped;
  };

  const clipFootprintToSlab = (points) => {
    let clipped = clipFootprintBoundary(points, 0, slabMinX, true);
    clipped = clipFootprintBoundary(clipped, 0, slabMaxX, false);
    clipped = clipFootprintBoundary(clipped, 1, slabMinZ, true);
    return clipFootprintBoundary(clipped, 1, slabMaxZ, false);
  };

  const baseShell = makeFootprintMesh(
    footprintPoints,
    baseHeight,
    bodyBottom,
    materials.islandFluteBacking,
    "Inset fluted island base",
  );
  baseShell.userData.cabinetCoreInches = [115, 45];
  baseShell.userData.wingEnvelopeInches = [130, 60];
  baseShell.userData.cornerFillsAreSeparatePrisms = true;
  baseShell.userData.rightSeatingFaceSetbackInches = 15;
  baseShell.userData.frontSeatingFaceSetbackInches = 15;

  island.userData.dimensionsInches = {
    topLength: 130,
    topDepth: 60,
    baseLength: 115,
    baseDepth: 45,
    cabinetCoreLength: 115,
    cabinetCoreDepth: 45,
    wingEnvelopeLength: 130,
    wingEnvelopeDepth: 60,
    filledCornerWedges: ["front-left", "top-right"],
    openCorner: "front-right",
    longSideSetback: 15,
    endSetback: 15,
    frontFaceCenterSetback: 15,
    rightFaceCenterSetback: 15,
    seatingFaceAdditionalInset: 0,
    frontFaceStraightSpan: 100,
    rightFaceStraightSpan: 30,
    diagonalRun: 15,
    diagonalLength: Math.SQRT2 * 15,
    diagonalWingThickness: 1.25,
    diagonalAngle: 45,
    diagonalCorners: ["front-left", "front-right", "top-right"],
    diagonalReachesOuterCorners: true,
    toeKickRemoved: true,
    structuralFloorDatum: floorDatum * 12,
    continuousFlutedFaces: [
      "rear",
      "top-right-diagonal",
      "right",
      "front-right-diagonal-outer",
      "front-right-diagonal-inner",
      "front",
      "front-left-diagonal",
      "left",
    ],
    finishedHeight: 36,
    slabCenterOffsetFromBase: 7.5,
    cookWallClearance: 48,
    ovenWallAisle: 50,
    rearClearance: 50,
    frontClearance: 36,
    frontClearanceToModuleEnd: 36,
    frontClearanceToOuterFrame: 38,
    shiftedCookWallStartStation: 30,
    hoodCenterFromShiftedCookStart: 107,
    sinkCenterFromShiftedCookStart: 105,
    hoodSinkOffset: 2,
    overallBackHoodCenter: 137,
    overallBackSinkCenter: 135,
    workingModuleSchedule: { bookendLeft: 18, dishwasher: 24, sink: 30, doubleTrash: 24, bookendRight: 19 },
  };

  island.add(
    baseShell,
    roundedBox([topLength, slabThickness, topDepth], materials.marbleEdge, [0, slabCenterY, 0], {
      radius: 0.065,
      segments: 5,
      name: "Exact 130-inch continuous Breccia island slab",
    }),
    roundedBox([topLength - 0.12, 0.025, topDepth - 0.12], materials.marbleEdge, [0, finishedHeight - 0.012, 0], {
      radius: 0.045,
      segments: 4,
      name: "Polished slab edge highlight",
    }),
  );

  const slabSurface = plane(
    [topLength - 0.04, topDepth - 0.04],
    materials.marbleSurface,
    [0, finishedHeight + 0.006, 0],
    [-Math.PI / 2, 0, 0],
  );
  slabSurface.name = "Exact 130 by 60 inch continuous Breccia Imperiale surface";
  slabSurface.castShadow = false;
  slabSurface.userData = {
    dimensionsInches: [130, 60],
    stoneCutId: BRECCIA_CUTS.island.id,
    masterAsset: BRECCIA_MASTER_ASSET,
    pixelRect: [...BRECCIA_CUTS.island.pixelRect],
    physicalSizeInches: [...BRECCIA_CUTS.island.physicalSizeInches],
    nonTileable: true,
    longAxisUv: "master-u along island-local-x",
  };
  island.add(slabSurface);
  const islandSlabBody = island.getObjectByName("Exact 130-inch continuous Breccia island slab");
  islandSlabBody.userData.stoneCutId = BRECCIA_CUTS.island.id;
  islandSlabBody.userData.edgeForStoneCut = BRECCIA_CUTS.island.id;
  islandSlabBody.userData.dimensionsInches = [130, 2.25, 60];
  const islandSlabHighlight = island.getObjectByName("Polished slab edge highlight");
  islandSlabHighlight.userData.stoneCutId = BRECCIA_CUTS.island.id;
  islandSlabHighlight.userData.edgeForStoneCut = BRECCIA_CUTS.island.id;

  // A plan-only perimeter keeps the stone's true 130 × 60-inch boundary
  // visible when the opaque slab is hidden to inspect the base footprint.
  const slabPlanOutlineGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(slabMinX, finishedHeight - slabThickness + 0.008, slabMinZ),
    new THREE.Vector3(slabMaxX, finishedHeight - slabThickness + 0.008, slabMinZ),
    new THREE.Vector3(slabMaxX, finishedHeight - slabThickness + 0.008, slabMaxZ),
    new THREE.Vector3(slabMinX, finishedHeight - slabThickness + 0.008, slabMaxZ),
  ]);
  const slabPlanOutline = new THREE.LineLoop(
    slabPlanOutlineGeometry,
    new THREE.LineBasicMaterial({
      color: 0xb68a55,
      transparent: true,
      opacity: 0.98,
      depthTest: false,
      depthWrite: false,
    }),
  );
  slabPlanOutline.name = "Exact 130 by 60 inch island slab plan outline";
  slabPlanOutline.userData.planOnly = true;
  slabPlanOutline.userData.dimensionsInches = [130, 60];
  slabPlanOutline.visible = false;
  slabPlanOutline.renderOrder = 24;
  island.add(slabPlanOutline);

  // Reference-profile fluting: broad raised walnut battens and narrow
  // recessed channels run continuously from the floor datum to a slim top rail.
  const bodyTop = finishedHeight - slabThickness;
  const topRailHeight = 0.22;
  const sideStileWidth = 0.26;
  const fluteBottom = bodyBottom;
  const fluteTop = bodyTop - topRailHeight;
  const fluteHeight = fluteTop - fluteBottom;
  const fluteCenterY = (fluteBottom + fluteTop) * 0.5;
  const topRailY = bodyTop - topRailHeight * 0.5;
  const faceDepth = 0.04;

  const makeContinuousFaceMetadata = (
    faceId,
    endpointsInches,
    spanInches,
    normal,
    side = "outward",
  ) => ({
    islandExposedFaceFluting: true,
    continuousPaneling: true,
    faceId,
    endpointsInches,
    spanInches,
    normal,
    side,
    verticalDatumInches: {
      bottom: floorDatum * 12,
      top: bodyTop * 12,
      fluteBottom: fluteBottom * 12,
      fluteTop: fluteTop * 12,
    },
  });

  // The working/rear and local-left fields extend across the new triangular
  // fills as single uninterrupted framed panels. There is no stile or flute
  // phase reset at the 115 × 45-inch core boundary.
  const rearFace = new THREE.Group();
  rearFace.name = "Island continuous fluted face — rear";
  rearFace.userData = makeContinuousFaceMetadata(
    "rear",
    [[-65, -30], [65, -30]],
    130,
    [0, -1],
  );
  const rearFaceZ = baseMinZ + faceDepth * 0.5;
  rearFace.add(
    roundedBox([topLength, topRailHeight, faceDepth], materials.islandWalnut, [0, topRailY, rearFaceZ], {
      radius: 0.012,
      name: "Island rear continuous fluted top rail",
    }),
    roundedBox([sideStileWidth, baseHeight, faceDepth], materials.islandWalnut, [slabMinX + sideStileWidth * 0.5, baseCenterY, rearFaceZ], {
      radius: 0.012,
      name: "Island rear continuous fluted side stile",
    }),
    roundedBox([sideStileWidth, baseHeight, faceDepth], materials.islandWalnut, [slabMaxX - sideStileWidth * 0.5, baseCenterY, rearFaceZ], {
      radius: 0.012,
      name: "Island rear continuous fluted side stile",
    }),
  );
  const rearFlutes = addVerticalFlutes(rearFace, {
    width: topLength - sideStileWidth * 2,
    height: fluteHeight,
    depth: faceDepth,
    position: [0, fluteCenterY, rearFaceZ],
    material: materials.islandFluteRib,
    name: "Island rear raised walnut fluting",
  });
  Object.assign(rearFlutes.userData, rearFace.userData);
  island.add(rearFace);

  const frontInset = new THREE.Group();
  frontInset.name = "Island continuous fluted face — front";
  frontInset.userData.dimensionsInches = {
    seatingFaceSetback: 15,
    straightSpan: 100,
    endCorners: ["front-left", "front-right"],
  };
  Object.assign(
    frontInset.userData,
    makeContinuousFaceMetadata(
      "front",
      [[-50, 15], [50, 15]],
      100,
      [0, 1],
    ),
  );
  const frontFaceSurfaceZ = frontFaceZ + faceDepth * 0.5;
  frontInset.add(
    roundedBox([frontFaceSpan, topRailHeight, faceDepth], materials.islandWalnut, [
      frontFaceCenterX,
      topRailY,
      frontFaceSurfaceZ,
    ], { radius: 0.012, name: "Island front recessed top rail" }),
    roundedBox([sideStileWidth, baseHeight, faceDepth], materials.islandWalnut, [
      frontFaceMinX + sideStileWidth * 0.5,
      baseCenterY,
      frontFaceSurfaceZ,
    ], { radius: 0.012, name: "Island front recessed corner stile" }),
    roundedBox([sideStileWidth, baseHeight, faceDepth], materials.islandWalnut, [
      frontFaceMaxX - sideStileWidth * 0.5,
      baseCenterY,
      frontFaceSurfaceZ,
    ], { radius: 0.012, name: "Island front recessed corner stile" }),
  );
  const frontFlutes = addVerticalFlutes(frontInset, {
    width: frontFaceSpan - sideStileWidth * 2,
    height: fluteHeight,
    depth: faceDepth,
    position: [frontFaceCenterX, fluteCenterY, frontFaceSurfaceZ],
    material: materials.islandFluteRib,
    name: "Island front recessed raised walnut fluting",
  });
  frontFlutes.userData.frontInsetField = true;
  Object.assign(frontFlutes.userData, frontInset.userData);
  island.add(frontInset);

  const leftFace = new THREE.Group();
  leftFace.name = "Island continuous fluted face — left";
  leftFace.userData = makeContinuousFaceMetadata(
    "left",
    [[-65, -30], [-65, 30]],
    60,
    [-1, 0],
  );
  const leftEndFaceX = baseMinX + faceDepth * 0.5;
  leftFace.add(
    roundedBox([faceDepth, topRailHeight, topDepth], materials.islandWalnut, [
      leftEndFaceX,
      topRailY,
      0,
    ], { radius: 0.012, name: "Island left continuous fluted top rail" }),
    roundedBox([faceDepth, baseHeight, sideStileWidth], materials.islandWalnut, [
      leftEndFaceX,
      baseCenterY,
      slabMinZ + sideStileWidth * 0.5,
    ], { radius: 0.012, name: "Island left continuous fluted side stile" }),
    roundedBox([faceDepth, baseHeight, sideStileWidth], materials.islandWalnut, [
      leftEndFaceX,
      baseCenterY,
      slabMaxZ - sideStileWidth * 0.5,
    ], { radius: 0.012, name: "Island left continuous fluted side stile" }),
  );
  const leftFlutes = addVerticalFlutes(leftFace, {
    width: topDepth - sideStileWidth * 2,
    height: fluteHeight,
    depth: faceDepth,
    position: [leftEndFaceX, fluteCenterY, 0],
    material: materials.islandFluteRib,
    facing: "x",
    name: "Island left raised walnut fluting",
  });
  Object.assign(leftFlutes.userData, leftFace.userData);
  island.add(leftFace);

  // Fill only the two marked corner bays. ExtrudeGeometry uses material 0
  // for its caps and material 1 for its vertical perimeter, giving each wood
  // base a dark recessed cap and finished walnut sides without coplanar veneer.
  const supportBottom = floorDatum;
  const supportHeight = bodyTop - supportBottom;
  const cornerFillMaterials = [materials.islandFluteBacking, materials.islandWalnut];
  const frontLeftCornerFill = makeFootprintMesh(
    [
      [baseMinX, baseMaxZ],
      [frontFaceMinX, frontFaceZ],
      [slabMinX, slabMaxZ],
    ],
    supportHeight,
    supportBottom,
    cornerFillMaterials,
    "Island front-left solid triangular wood base fill",
  );
  frontLeftCornerFill.userData.dimensionsInches = {
    legs: [15, 15],
    area: 112.5,
    corner: "front-left",
    exteriorFacedEdge: [[-65, 15], [-65, 30]],
    exteriorFaceLength: 15,
    capFinish: "dark graphite walnut backing",
    sideFinish: "solid dark gray walnut",
    openSeatingBay: false,
    reachesFloor: true,
    reachesStoneUnderside: true,
  };
  const topRightCornerFill = makeFootprintMesh(
    [
      [baseMaxX, baseMinZ],
      [slabMaxX, slabMinZ],
      [rightFaceX, rightFaceMinZ],
    ],
    supportHeight,
    supportBottom,
    cornerFillMaterials,
    "Island top-right solid triangular wood base fill",
  );
  topRightCornerFill.userData.dimensionsInches = {
    legs: [15, 15],
    area: 112.5,
    corner: "top-right",
    exteriorFacedEdge: [[50, -30], [65, -30]],
    exteriorFaceLength: 15,
    capFinish: "dark graphite walnut backing",
    sideFinish: "solid dark gray walnut",
    openSeatingBay: false,
    reachesFloor: true,
    reachesStoneUnderside: true,
  };
  island.add(frontLeftCornerFill, topRightCornerFill);

  const seatingInset = new THREE.Group();
  seatingInset.name = "Island three-corner full-length diagonal wing assembly";
  seatingInset.userData.dimensionsInches = {
    seatingFaceSetback: 15,
    cabinetCore: [115, 45],
    wingEnvelope: [130, 60],
    frontSpan: 100,
    rightSpan: 30,
    diagonalRun: 15,
    diagonalLength: Math.SQRT2 * 15,
    diagonalWingThickness: 1.25,
    angleDegrees: 45,
    corners: ["front-left", "front-right", "top-right"],
    filledCornerWedges: ["front-left", "top-right"],
    openCorner: "front-right",
    reachesOuterCorners: true,
  };
  const rightFace = new THREE.Group();
  rightFace.name = "Island continuous fluted face — right";
  rightFace.userData = makeContinuousFaceMetadata(
    "right",
    [[50, -15], [50, 15]],
    30,
    [1, 0],
  );
  const rightFaceSurfaceX = rightFaceX + faceDepth * 0.5;
  rightFace.add(
    roundedBox([faceDepth, topRailHeight, rightFaceSpan], materials.islandWalnut, [
      rightFaceSurfaceX,
      topRailY,
      (rightFaceMinZ + rightFaceMaxZ) * 0.5,
    ], { radius: 0.012, name: "Island right-end recessed top rail" }),
    roundedBox([faceDepth, baseHeight, sideStileWidth], materials.islandWalnut, [
      rightFaceSurfaceX,
      baseCenterY,
      rightFaceMinZ + sideStileWidth * 0.5,
    ], { radius: 0.012, name: "Island right-end recessed corner stile" }),
    roundedBox([faceDepth, baseHeight, sideStileWidth], materials.islandWalnut, [
      rightFaceSurfaceX,
      baseCenterY,
      rightFaceMaxZ - sideStileWidth * 0.5,
    ], { radius: 0.012, name: "Island right-end recessed corner stile" }),
  );
  const rightEndFlutes = addVerticalFlutes(rightFace, {
    width: rightFaceSpan - sideStileWidth * 2,
    height: fluteHeight,
    depth: faceDepth,
    position: [
      rightFaceSurfaceX,
      fluteCenterY,
      (rightFaceMinZ + rightFaceMaxZ) * 0.5,
    ],
    material: materials.islandFluteRib,
    facing: "x",
    name: "Island right-end recessed raised walnut fluting",
  });
  rightEndFlutes.userData.rightEndInsetField = true;
  Object.assign(rightEndFlutes.userData, rightFace.userData);
  seatingInset.add(rightFace);

  const diagonalSpecs = [
    {
      name: "Island top-right full-length diagonal walnut wing",
      proxyName: "Island top-right 45-degree inset proxy",
      corner: "top-right",
      center: [
        slabMaxX - seatingOverhang * 0.5,
        baseCenterY,
        slabMinZ + seatingOverhang * 0.5,
      ],
      rotationY: -Math.PI / 4,
      start: [slabMaxX, slabMinZ],
      end: [rightFaceX, rightFaceMinZ],
    },
    {
      name: "Island front-right full-length diagonal walnut wing",
      proxyName: "Island front-right 45-degree inset proxy",
      corner: "front-right",
      center: [
        slabMaxX - seatingOverhang * 0.5,
        baseCenterY,
        slabMaxZ - seatingOverhang * 0.5,
      ],
      rotationY: Math.PI / 4,
      start: [rightFaceX, rightFaceMaxZ],
      end: [slabMaxX, slabMaxZ],
    },
    {
      name: "Island front-left full-length diagonal walnut wing",
      proxyName: "Island front-left 45-degree inset proxy",
      corner: "front-left",
      center: [
        slabMinX + seatingOverhang * 0.5,
        baseCenterY,
        slabMaxZ - seatingOverhang * 0.5,
      ],
      rotationY: -Math.PI / 4,
      start: [frontFaceMinX, frontFaceZ],
      end: [slabMinX, slabMaxZ],
    },
  ];
  const proxyMaterial = new THREE.LineBasicMaterial({ color: 0xff00ff });
  const wingBottom = supportBottom;
  const wingHeight = supportHeight;

  // Each exposed broad diagonal receives the same recessed dark-walnut field
  // and raised vertical battens as the straight faces. The structural wing is
  // left visible around that field, creating the top rail and mitered end
  // stiles without pushing any trim beyond the exact 130 × 60-inch slab.
  const addDiagonalFlutedFace = (spec, normalSign, faceId) => {
    const deltaX = spec.end[0] - spec.start[0];
    const deltaZ = spec.end[1] - spec.start[1];
    const span = Math.hypot(deltaX, deltaZ);
    const tangentX = deltaX / span;
    const tangentZ = deltaZ / span;
    const normalX = -tangentZ;
    const normalZ = tangentX;
    const centerX = (spec.start[0] + spec.end[0]) * 0.5;
    const centerZ = (spec.start[1] + spec.end[1]) * 0.5;
    const fieldLength = span - sideStileWidth * 2;
    const backingDepth = 0.012;
    const group = new THREE.Group();
    group.name = `Island continuous fluted face — ${faceId}`;
    group.position.set(centerX, 0, centerZ);
    group.rotation.y = -Math.atan2(tangentZ, tangentX);
    group.userData = makeContinuousFaceMetadata(
      faceId,
      [
        [spec.start[0] * 12, spec.start[1] * 12],
        [spec.end[0] * 12, spec.end[1] * 12],
      ],
      span * 12,
      [normalX * normalSign, normalZ * normalSign],
      normalSign > 0 ? "positive-normal" : "negative-normal",
    );
    group.userData.diagonal = true;
    group.userData.corner = spec.corner;
    group.userData.miterEndsRemainSolidWalnut = true;

    const backing = roundedBox(
      [fieldLength, fluteHeight, backingDepth],
      materials.islandFluteBacking,
      [
        0,
        fluteCenterY,
        normalSign * (diagonalWingThickness * 0.5 + backingDepth * 0.5),
      ],
      {
        radius: 0.004,
        castShadow: false,
        name: `Island ${faceId} recessed walnut backing`,
      },
    );
    Object.assign(backing.userData, group.userData);
    group.add(backing);

    const ribs = addVerticalFlutes(group, {
      width: fieldLength,
      height: fluteHeight,
      depth: faceDepth,
      position: [
        0,
        fluteCenterY,
        normalSign * (diagonalWingThickness * 0.5 + faceDepth * 0.5),
      ],
      material: materials.islandFluteRib,
      name: `Island ${faceId} raised walnut fluting`,
    });
    Object.assign(ribs.userData, group.userData);
    seatingInset.add(group);
  };

  for (const spec of diagonalSpecs) {
    const deltaX = spec.end[0] - spec.start[0];
    const deltaZ = spec.end[1] - spec.start[1];
    const centerlineLength = Math.hypot(deltaX, deltaZ);
    const normalX = -deltaZ / centerlineLength;
    const normalZ = deltaX / centerlineLength;
    const halfThickness = diagonalWingThickness * 0.5;
    const rawWingFootprint = [
      [spec.start[0] + normalX * halfThickness, spec.start[1] + normalZ * halfThickness],
      [spec.end[0] + normalX * halfThickness, spec.end[1] + normalZ * halfThickness],
      [spec.end[0] - normalX * halfThickness, spec.end[1] - normalZ * halfThickness],
      [spec.start[0] - normalX * halfThickness, spec.start[1] - normalZ * halfThickness],
    ];
    const clippedWingFootprint = clipFootprintToSlab(rawWingFootprint);
    const cheek = makeFootprintMesh(
      clippedWingFootprint,
      wingHeight,
      wingBottom,
      materials.islandWalnut,
      spec.name,
    );
    cheek.userData.dimensionsInches = {
      seatingFaceSetback: 15,
      diagonalRun: 15,
      diagonalLength: Math.SQRT2 * 15,
      thickness: 1.25,
      angleDegrees: 45,
      corner: spec.corner,
      reachesOuterCorner: true,
      reachesStoneUnderside: true,
      reachesFloor: true,
      miterClippedToStoneEnvelope: true,
      footprint: clippedWingFootprint.map(([pointX, pointZ]) => [
        pointX * 12,
        pointZ * 12,
      ]),
      finish: "solid dark gray walnut",
    };
    seatingInset.add(cheek);
    if (spec.corner === "front-right") {
      addDiagonalFlutedFace(spec, -1, "front-right-diagonal-outer");
      addDiagonalFlutedFace(spec, 1, "front-right-diagonal-inner");
    } else {
      addDiagonalFlutedFace(spec, -1, `${spec.corner}-diagonal`);
    }

    const proxyGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(spec.start[0], wingBottom, spec.start[1]),
      new THREE.Vector3(spec.end[0], wingBottom, spec.end[1]),
    ]);
    const proxy = new THREE.Line(proxyGeometry, proxyMaterial);
    proxy.name = spec.proxyName;
    proxy.visible = false;
    proxy.userData.dimensionsInches = cheek.userData.dimensionsInches;
    seatingInset.add(proxy);
  }
  island.add(seatingInset);

  // Working-face module reveals read bb / dishwasher / sink / trash / bb.
  for (const x of [-47 / 12, -23 / 12, 7 / 12, 31 / 12]) {
    island.add(
      roundedBox([0.026, baseHeight, 0.008], materials.darkBronze, [x, baseCenterY, baseMinZ - 0.004], {
        radius: 0.005,
        name: "Island working module reveal",
      }),
    );
  }

  // A fine datum line finishes the seating-side recessed façade.
  const brassDatumWidth = frontFaceSpan;
  const brassDatumCenterX = frontFaceCenterX;
  island.add(
    roundedBox([brassDatumWidth, 0.045, 0.035], materials.brass, [brassDatumCenterX, finishedHeight - slabThickness - 0.04, frontFaceZ + 0.06], {
      radius: 0.012,
      name: "Island brass datum",
    }),
  );

  buildIslandSink(island, materials);

  for (const [x, z] of [[-2.75, 2.72], [0, 2.76], [2.75, 2.72]]) {
    island.add(makeStool(materials, x, z));
  }
  const endStool = makeStool(materials, 0, 0);
  endStool.position.set(5.45, 0, -0.52);
  endStool.rotation.y = Math.PI / 2;
  endStool.name = "Right-end bar stool";
  island.add(endStool);

  const styling = new THREE.Group();
  styling.position.set(1.05, -0.36, 0.72);
  buildIslandAccessories(styling, materials);
  island.add(styling);

  // Local +Z is the long seating side; local +X is the right/end seating side.
  // Rotating the island keeps the working sink face aimed at the cook wall.
  island.rotation.y = -Math.PI / 2;
  island.position.set(1.95, 0, 1.8916667);
  root.add(island);
}

function makePlanLabel(text, width = 1.55) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "rgba(244, 237, 226, 0.92)";
  context.strokeStyle = "rgba(73, 52, 43, 0.52)";
  context.lineWidth = 4;
  context.beginPath();
  context.roundRect(4, 4, 504, 120, 16);
  context.fill();
  context.stroke();
  context.fillStyle = "#3d2d28";
  let fontSize = 68;
  context.font = `700 ${fontSize}px Arial`;
  const measuredWidth = context.measureText(text).width;
  if (measuredWidth > 460) {
    fontSize *= 460 / measuredWidth;
    context.font = `700 ${fontSize}px Arial`;
  }
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 256, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(width, width * 0.25, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function buildPlanDimensions(root) {
  const dimensions = new THREE.Group();
  dimensions.name = "Plan-only measured dimension chains";
  dimensions.userData.planOnly = true;
  const material = new THREE.LineBasicMaterial({
    color: 0x6a4a39,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
  });
  const y = 0.19;
  const addLine = (start, end) => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(start[0], y, start[1]),
      new THREE.Vector3(end[0], y, end[1]),
    ]);
    const line = new THREE.Line(geometry, material);
    line.renderOrder = 19;
    dimensions.add(line);
  };
  const addZSegment = (x, z1, z2, label, labelWidth = 1.4) => {
    addLine([x, z1], [x, z2]);
    addLine([x - 0.13, z1], [x + 0.13, z1]);
    addLine([x - 0.13, z2], [x + 0.13, z2]);
    const sprite = makePlanLabel(label, labelWidth);
    sprite.position.set(x + 0.52, y + 0.03, (z1 + z2) * 0.5);
    dimensions.add(sprite);
  };

  const overallBack = OVERALL_BACK_DATUM_Z;
  const ovenWallFace = OVEN_WALL_FINISHED_FACE_Z;
  const islandStart = -3.525;
  const islandEnd = 7.3083333;
  const cookModuleStart = ovenWallFace + COOK_WALL_RUN_SHIFT_Z;
  const cookEnd = cookModuleStart + 214 / 12;
  const cookOuterFrameEnd = cookEnd + WALL_SIDE_FRAME_WIDTH;
  addZSegment(5.18, ovenWallFace, islandStart, "50″ OVEN AISLE", 2.05);
  addZSegment(5.18, islandStart, islandEnd, "130″ ISLAND", 2.05);
  addZSegment(5.18, islandEnd, cookEnd, "36″ MODULE", 1.45);
  addZSegment(5.72, islandEnd, cookOuterFrameEnd, "38″ FRAME", 1.45);
  addZSegment(6.35, overallBack, cookEnd, "244″ MODULE END", 2.25);
  addZSegment(6.92, overallBack, cookOuterFrameEnd, "246″ FULL FRAME", 2.25);
  addZSegment(7.49, ovenWallFace, cookEnd, "216″ STOVE WALL", 2.25);

  const islandWorkingEdge = 4.45;
  const cookFacade = 8.45;
  const aisleZ = 5.15;
  addLine([islandWorkingEdge, aisleZ], [cookFacade, aisleZ]);
  addLine([islandWorkingEdge, aisleZ - 0.13], [islandWorkingEdge, aisleZ + 0.13]);
  addLine([cookFacade, aisleZ - 0.13], [cookFacade, aisleZ + 0.13]);
  const aisleLabel = makePlanLabel("48″ COOK CLEAR", 1.8);
  aisleLabel.position.set((islandWorkingEdge + cookFacade) * 0.5, y + 0.03, aisleZ + 0.42);
  dimensions.add(aisleLabel);

  dimensions.userData.dimensionsInches = {
    overallBackWallToModuleEnd: 244,
    overallBackWallToOuterFrame: 246,
    ovenWallDepth: 28,
    cookWallStartStation: 30,
    innerCornerFlutedReveal: 2,
    cookModuleRun: 214,
    stoveWallIncludingInnerFrame: 216,
    fullFramedEnvelope: 218,
    ovenWallToIslandShortEdge: 50,
    island: [130, 60],
    farEndClearanceToModule: 36,
    farEndClearanceToOuterFrame: 38,
    cookWallClearance: 48,
  };
  dimensions.visible = false;
  root.add(dimensions);
}

function buildSideboardArt(root, materials) {
  const group = new THREE.Group();
  group.name = "Side wall art";
  const artMaterial = new THREE.MeshStandardMaterial({
    map: makeArtTexture(),
    roughness: 0.72,
  });
  group.add(
    roundedBox([0.14, 2.7, 2.25], materials.darkBronze, [-10.36, 5.1, 5.7], {
      radius: 0.02,
    }),
  );
  const art = plane([2.4, 2.95], artMaterial, [-10.275, 5.1, 5.7], [0, Math.PI / 2, 0]);
  art.castShadow = false;
  group.add(art);
  root.add(group);
}

function buildCeilingLights(root, materials, lighting) {
  const positions = [
    [-6.6, -4.6],
    [-2.3, -4.6],
    [2.3, -4.6],
    [6.6, -4.6],
    [-6.6, 2.2],
    [-2.3, 2.2],
    [2.3, 2.2],
    [6.6, 2.2],
    [-6.6, 8.7],
    [-2.3, 8.7],
    [2.3, 8.7],
    [6.6, 8.7],
  ];

  for (let i = 0; i < positions.length; i += 1) {
    const [x, z] = positions[i];
    const bezel = cylinder(0.115, 0.035, materials.ceiling, [x, WALL_CEILING_UNDERSIDE_Y - 0.05, z], {
      rotation: [Math.PI / 2, 0, 0],
      radialSegments: 32,
      castShadow: false,
    });
    const lens = cylinder(0.082, 0.038, materials.coolLight, [x, WALL_CEILING_UNDERSIDE_Y - 0.075, z], {
      rotation: [Math.PI / 2, 0, 0],
      radialSegments: 32,
      castShadow: false,
    });
    root.add(bezel, lens);

    const spot = new THREE.SpotLight(0xffcf9a, i < 4 ? 42 : 32, 12, 0.43, 0.78, 1.45);
    spot.position.set(x, WALL_CEILING_UNDERSIDE_Y - 0.22, z);
    spot.target.position.set(x + (i < 4 ? 0.4 : 0), 0.2, z - (i < 4 ? 0.8 : 0.15));
    spot.castShadow = i === 1 || i === 5;
    if (spot.castShadow) {
      spot.shadow.mapSize.set(1024, 1024);
      spot.shadow.bias = -0.00016;
      spot.shadow.normalBias = 0.025;
    }
    spot.userData.baseIntensity = spot.intensity;
    spot.userData.eveningIntensity = spot.intensity * 1.72;
    root.add(spot, spot.target);
    lighting.practicals.push(spot);
  }
}

function buildLighting(root, materials) {
  const lighting = {
    practicals: [],
    areaLights: [],
  };

  const hemisphere = new THREE.HemisphereLight(0xe8eff7, 0x4b3d32, 1.15);
  hemisphere.name = "Ambient sky";
  hemisphere.userData.baseIntensity = 1.15;
  hemisphere.userData.eveningIntensity = 0.28;
  root.add(hemisphere);
  lighting.hemisphere = hemisphere;

  const daylight = new THREE.DirectionalLight(0xfff5e4, 3.7);
  daylight.position.set(-3.5, 10.5, 9.5);
  daylight.target.position.set(0, 1.8, -1.5);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(2048, 2048);
  daylight.shadow.camera.left = -13;
  daylight.shadow.camera.right = 13;
  daylight.shadow.camera.top = 12;
  daylight.shadow.camera.bottom = -10;
  daylight.shadow.camera.near = 0.5;
  daylight.shadow.camera.far = 30;
  daylight.shadow.bias = -0.0002;
  daylight.shadow.normalBias = 0.035;
  daylight.userData.baseIntensity = 3.7;
  daylight.userData.eveningIntensity = 0.38;
  root.add(daylight, daylight.target);
  lighting.daylight = daylight;

  const frontArea = new THREE.RectAreaLight(0xffe6ca, 13, 12, 7);
  frontArea.position.set(0, 5.2, 12.0);
  frontArea.lookAt(0, 3, -2);
  frontArea.userData.baseIntensity = 13;
  frontArea.userData.eveningIntensity = 1.6;
  root.add(frontArea);
  lighting.areaLights.push(frontArea);

  const sideArea = new THREE.RectAreaLight(0xdde8ee, 5.5, 7, 5);
  sideArea.position.set(-9.4, 5.7, 2.8);
  sideArea.lookAt(0, 3, 0);
  sideArea.userData.baseIntensity = 5.5;
  sideArea.userData.eveningIntensity = 0.8;
  root.add(sideArea);
  lighting.areaLights.push(sideArea);

  const islandArea = new THREE.RectAreaLight(0xffd0a0, 2.8, 3.2, 10.2);
  islandArea.position.set(1.95, WALL_CEILING_UNDERSIDE_Y - 0.52, 1.8916667);
  islandArea.rotation.x = -Math.PI / 2;
  islandArea.name = "Island ceiling wash";
  islandArea.userData.baseIntensity = 2.8;
  islandArea.userData.eveningIntensity = 9.5;
  root.add(islandArea);
  lighting.areaLights.push(islandArea);

  buildCeilingLights(root, materials, lighting);
  return lighting;
}

export function buildKitchen(scene) {
  const root = new THREE.Group();
  root.name = "Niche House kitchen";
  root.userData.toeKicksRemovedEverywhere = true;
  root.userData.finishedCabinetFloorDatumInches = CABINET_FLOOR_DATUM_Y * 12;
  const materials = materialSet();

  buildFloor(root, materials);
  buildRoomShell(root, materials);
  buildBackWallCabinetry(root, materials);
  buildWalkInPantry(root, materials);
  buildCookWall(root, materials);
  applyReferencePanelSculpting(root, materials);
  buildIsland(root, materials);
  buildPlanDimensions(root);
  buildSideboardArt(root, materials);
  const lighting = buildLighting(root, materials);

  scene.add(root);
  return { root, materials, lighting };
}

export function setKitchenAtmosphere(sceneState, evening, scene) {
  const { lighting, materials } = sceneState;
  const duration = 1100;
  const start = performance.now();
  const values = [];

  const allLights = [
    lighting.hemisphere,
    lighting.daylight,
    ...lighting.areaLights,
    ...lighting.practicals,
  ];
  sceneState.root.traverse((object) => {
    if (object.isLight && object.userData.baseIntensity !== undefined && !allLights.includes(object)) {
      allLights.push(object);
    }
  });
  for (const light of allLights) {
    values.push({
      light,
      from: light.intensity,
      to: evening ? light.userData.eveningIntensity : light.userData.baseIntensity,
    });
  }

  const fromBg = scene.background.clone();
  const toBg = new THREE.Color(evening ? 0x17110f : 0xc8c7c1);
  const fromFog = scene.fog.color.clone();
  const toFog = new THREE.Color(evening ? 0x1e1512 : 0xd4d0c7);
  const fromEmissive = materials.onyx.emissiveIntensity;
  const toEmissive = evening ? 0.42 : 0.12;
  const fromSoftEmissive = materials.onyxSoft.emissiveIntensity;
  const toSoftEmissive = evening ? 0.55 : 0.22;
  const fromEnvironment = scene.environmentIntensity;
  const toEnvironment = evening ? 0.24 : 0.82;

  function animate(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    for (const value of values) {
      value.light.intensity = THREE.MathUtils.lerp(value.from, value.to, eased);
    }
    scene.background.lerpColors(fromBg, toBg, eased);
    scene.fog.color.lerpColors(fromFog, toFog, eased);
    materials.onyx.emissiveIntensity = THREE.MathUtils.lerp(fromEmissive, toEmissive, eased);
    materials.onyxSoft.emissiveIntensity = THREE.MathUtils.lerp(fromSoftEmissive, toSoftEmissive, eased);
    scene.environmentIntensity = THREE.MathUtils.lerp(fromEnvironment, toEnvironment, eased);
    if (t < 1) requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
