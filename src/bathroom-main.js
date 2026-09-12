import "./style.css";
import "./bathroom-style.css";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import {
  buildBathroom,
  setBathroomAtmosphere,
  setBathroomShowerDoorOpen,
} from "./bathroom.js";

document.body.classList.add("bathroom-page");
document.body.dataset.room = "bathroom";

const canvas = document.querySelector("#scene");
const params = new URLSearchParams(window.location.search);
const captureView = params.get("capture");
const captureMode = Boolean(captureView);
const isPlanCapture = captureView === "plan";
const isEvening = params.get("time") === "evening";
let evening = isEvening;

if (captureMode) document.body.classList.add("capture-mode");
if (isPlanCapture) document.body.classList.add("capture-plan");

RectAreaLightUniformsLib.init();

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
  stencil: false,
  preserveDrawingBuffer: captureMode,
});
renderer.setPixelRatio(captureMode ? 1 : Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = isEvening
  ? 1.02
  : (captureView === "toilet"
      ? 0.68
      : (isPlanCapture ? 0.58 : (captureView === "vanity" ? 0.86 : (captureView === "stone" ? 0.84 : 0.92))));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(isEvening ? 0x1c2422 : 0xaeb9b2);
scene.fog = new THREE.FogExp2(isEvening ? 0x1c2422 : 0xc8cec7, 0.018);

const camera = new THREE.PerspectiveCamera(
  47,
  window.innerWidth / window.innerHeight,
  0.06,
  60,
);

const views = {
  hero: {
    position: new THREE.Vector3(1.85, 4.92, 2.62),
    target: new THREE.Vector3(-0.1, 3.05, -2.45),
    fov: 69,
  },
  vanity: {
    position: new THREE.Vector3(1.667, 4.0, 7.458),
    target: new THREE.Vector3(1.667, 4.0, -2.712),
    fov: 61,
    referenceElevation: true,
  },
  shower: {
    position: new THREE.Vector3(3.4, 4.8, -1.6),
    target: new THREE.Vector3(-4.9, 4.2, 0),
    fov: 66,
  },
  showerdoor: {
    position: new THREE.Vector3(4.617, 4.08, 0.45),
    target: new THREE.Vector3(-2.183, 4.08, 0.45),
    fov: 61,
    referenceElevation: true,
  },
  showerfixtures: {
    position: new THREE.Vector3(-3.708, 5.17, -0.15),
    target: new THREE.Vector3(-3.708, 5.28, 2.632),
    fov: 82,
    referenceElevation: true,
  },
  showerbench: {
    position: new THREE.Vector3(-3.9, 3.75, 2.142),
    target: new THREE.Vector3(-3.9, 3.0, -2.542),
    fov: 82,
    referenceElevation: true,
  },
  window: {
    position: new THREE.Vector3(2.567, 4.25, 2.808),
    target: new THREE.Vector3(-1.043, 4.0, -2.762),
    fov: 65,
  },
  toilet: {
    position: new THREE.Vector3(2.797, 2.5, -0.688),
    target: new THREE.Vector3(3.877, 1.4, 3.512),
    fov: 52,
  },
  stone: {
    position: new THREE.Vector3(-3.2, 4.2, 1.1),
    target: new THREE.Vector3(-4.85, 3.2, 0),
    fov: 68,
  },
  plan: {
    position: new THREE.Vector3(0, 55, 0.8),
    target: new THREE.Vector3(0, 0.1, 0.8),
    up: new THREE.Vector3(0, 0, -1),
    fov: 14,
  },
};

const initialView = views[captureView] || views.hero;
camera.position.copy(initialView.position);
camera.up.copy(initialView.up || new THREE.Vector3(0, 1, 0));
camera.fov = initialView.fov;
camera.updateProjectionMatrix();

const controls = new OrbitControls(camera, canvas);
controls.target.copy(initialView.target);
controls.enableDamping = !captureMode;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 2.2;
controls.maxDistance = isPlanCapture ? 60 : 14;
controls.minPolarAngle = isPlanCapture ? 0 : Math.PI * 0.18;
controls.maxPolarAngle = (isPlanCapture || views[captureView]?.referenceElevation)
  ? Math.PI
  : Math.PI * 0.49;
controls.enabled = !captureMode;
controls.update();

const pmrem = new THREE.PMREMGenerator(renderer);
const environmentScene = new RoomEnvironment();
scene.environment = pmrem.fromScene(environmentScene, 0.035).texture;
environmentScene.dispose();
pmrem.dispose();

const bathroom = buildBathroom(scene, renderer);
setBathroomAtmosphere(bathroom, isEvening, scene);

const planCutawayObjects = [];
bathroom.root.traverse((object) => {
  if (object.userData?.planCutaway) planCutawayObjects.push(object);
});
function setPlanCutaway(enabled) {
  planCutawayObjects.forEach((object) => {
    object.visible = !enabled;
  });
}
const vanityElevationCutawayNames = new Set([
  "Bathroom east wall",
  "Bathroom south wall west of entry",
  "Bathroom south wall east of entry",
  "Bathroom southeast recess return",
  "Bathroom southeast recess wall",
  "Bathroom entry lintel",
  "Bathroom toilet",
]);
function setVanityElevationCutaway(enabled) {
  bathroom.root.traverse((object) => {
    if (vanityElevationCutawayNames.has(object.name)) object.visible = !enabled;
    if (object.name?.startsWith("Bathroom tile field — ")) {
      const fieldId = object.userData?.fieldId;
      if (["south-west", "south-east", "entry-lintel", "southeast-return", "southeast-south"].includes(fieldId)) {
        object.visible = !enabled;
      }
    }
  });
  planCutawayObjects.forEach((object) => {
    if (enabled) object.visible = false;
  });
  bathroom.root.userData.vanityElevationCutaway = enabled;
  scene.background.set(enabled
    ? (evening ? 0x29221d : 0xb9aa99)
    : (evening ? 0x1c2422 : 0xaeb9b2));
  scene.fog.color.set(enabled
    ? (evening ? 0x29221d : 0xc3b7aa)
    : (evening ? 0x1c2422 : 0xc8cec7));
}
setPlanCutaway(isPlanCapture);
setVanityElevationCutaway(captureView === "vanity");

const composer = new EffectComposer(renderer);
composer.setPixelRatio(captureMode ? 1 : Math.min(window.devicePixelRatio, 1.75));
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));
const ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
ssaoPass.kernelRadius = 0.18;
ssaoPass.minDistance = 0.001;
ssaoPass.maxDistance = 0.042;
ssaoPass.enabled = !captureMode;
composer.addPass(ssaoPass);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  isEvening ? 0.12 : 0.035,
  0.48,
  0.9,
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
const smaaPass = new SMAAPass(
  window.innerWidth * renderer.getPixelRatio(),
  window.innerHeight * renderer.getPixelRatio(),
);
composer.addPass(smaaPass);

let activeTransition = null;
let hasInteracted = false;
let frameCount = 0;

function easeInOutCubic(value) {
  return value < 0.5
    ? 4 * value ** 3
    : 1 - ((-2 * value + 2) ** 3) / 2;
}

function applyView(name, immediate = false) {
  const nextView = views[name];
  if (!nextView) return;
  document.querySelectorAll(".view-button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === name);
  });
  const plan = name === "plan";
  if (!evening) {
    renderer.toneMappingExposure = name === "toilet"
      ? 0.68
      : (plan ? 0.58 : (name === "vanity" ? 0.86 : (name === "stone" ? 0.84 : 0.92)));
  }
  setPlanCutaway(plan);
  setVanityElevationCutaway(name === "vanity");
  camera.up.copy(nextView.up || new THREE.Vector3(0, 1, 0));
  controls.minPolarAngle = plan ? 0 : Math.PI * 0.18;
  controls.maxPolarAngle = (plan || nextView.referenceElevation) ? Math.PI : Math.PI * 0.49;
  controls.maxDistance = plan ? 60 : 14;
  if (immediate) {
    hasInteracted = true;
    camera.position.copy(nextView.position);
    controls.target.copy(nextView.target);
    camera.fov = nextView.fov;
    camera.updateProjectionMatrix();
    controls.update();
    activeTransition = null;
    return;
  }
  hasInteracted = true;
  activeTransition = {
    start: performance.now(),
    duration: 1250,
    fromPosition: camera.position.clone(),
    toPosition: nextView.position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: nextView.target.clone(),
    fromFov: camera.fov,
    toFov: nextView.fov,
  };
}

function updateTransition(now) {
  if (!activeTransition) return;
  const raw = Math.min(1, (now - activeTransition.start) / activeTransition.duration);
  const eased = easeInOutCubic(raw);
  camera.position.lerpVectors(activeTransition.fromPosition, activeTransition.toPosition, eased);
  controls.target.lerpVectors(activeTransition.fromTarget, activeTransition.toTarget, eased);
  camera.fov = THREE.MathUtils.lerp(activeTransition.fromFov, activeTransition.toFov, eased);
  camera.updateProjectionMatrix();
  if (raw >= 1) activeTransition = null;
}

function setShowerDoorOpen(nextOpen, { render = true } = {}) {
  const result = setBathroomShowerDoorOpen(bathroom, nextOpen);
  if (render) renderOnce();
  return result;
}

document.querySelectorAll(".view-button").forEach((button) => {
  button.addEventListener("click", () => applyView(button.dataset.view));
});

document.querySelector(".brand").addEventListener("click", (event) => {
  if (event.currentTarget.getAttribute("href") === "#") {
    event.preventDefault();
    applyView("hero");
  }
});

const modeToggle = document.querySelector(".mode-toggle");
if (evening) {
  modeToggle.classList.add("is-evening");
  modeToggle.querySelector("strong").textContent = "EVENING";
}
modeToggle.addEventListener("click", () => {
  evening = !evening;
  modeToggle.classList.toggle("is-evening", evening);
  modeToggle.querySelector("strong").textContent = evening ? "EVENING" : "DAYLIGHT";
  setBathroomAtmosphere(bathroom, evening, scene);
  setVanityElevationCutaway(bathroom.root.userData.vanityElevationCutaway === true);
  renderer.toneMappingExposure = evening ? 1.02 : 0.92;
  bloomPass.strength = evening ? 0.12 : 0.035;
});

controls.addEventListener("start", () => {
  hasInteracted = true;
  activeTransition = null;
});

window.addEventListener("keydown", (event) => {
  const keyMap = {
    1: "hero",
    2: "vanity",
    3: "shower",
    4: "window",
    5: "toilet",
    6: "stone",
    7: "plan",
    8: "showerdoor",
    9: "showerfixtures",
    0: "showerbench",
  };
  if (keyMap[event.key]) applyView(keyMap[event.key]);
});

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  ssaoPass.setSize(width, height);
  smaaPass.setSize(width * renderer.getPixelRatio(), height * renderer.getPixelRatio());
}
window.addEventListener("resize", resize);

function renderOnce() {
  controls.update();
  renderer.render(scene, camera);
}

const clock = new THREE.Clock();
function render(now) {
  const elapsed = clock.getElapsedTime();
  updateTransition(now);
  if (!captureMode && !hasInteracted && !activeTransition) {
    camera.position.x = views.hero.position.x + Math.sin(elapsed * 0.13) * 0.028;
    camera.position.y = views.hero.position.y + Math.sin(elapsed * 0.09) * 0.012;
  }
  controls.update();
  if (captureMode) renderer.render(scene, camera);
  else composer.render();
  frameCount += 1;
  if (frameCount === 3) document.querySelector(".loader").classList.add("is-hidden");
  if (frameCount === 4) {
    window.__SCENE_READY__ = true;
    document.body.dataset.sceneReady = "true";
  }
  if (!captureMode || frameCount < 5) requestAnimationFrame(render);
}

renderer.compile(scene, camera);
requestAnimationFrame(render);

window.__BATHROOM__ = {
  page: "bathroom",
  scene,
  camera,
  controls,
  renderer,
  composer,
  views,
  bathroom,
  root: bathroom.root,
  get showerDoorOpen() {
    return bathroom.shower.userData.slidingDoorOpen;
  },
  applyView,
  setShowerDoorOpen,
  renderOnce,
};
