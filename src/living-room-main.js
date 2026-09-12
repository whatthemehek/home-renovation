import "./style.css";
import "./living-room-style.css";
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
  buildLivingRoom,
  setLivingRoomAtmosphere,
  setLivingRoomBookcaseFinish,
} from "./living-room.js";

document.body.dataset.room = "living-room";
const canvas = document.querySelector("#scene");
const params = new URLSearchParams(window.location.search);
const rawCaptureView = params.get("capture");
const captureView = rawCaptureView === "kitchen" ? "opening" : rawCaptureView;
const captureMode = Boolean(captureView);
const planCapture = captureView === "plan";
const initialEvening = params.get("time") === "evening";
const bookcaseFinishIds = ["burl-open", "grey-brass", "brass-burl-open"];
const requestedBookcaseFinish = params.get("bookcase");
const initialBookcaseFinish = bookcaseFinishIds.includes(requestedBookcaseFinish)
  ? requestedBookcaseFinish
  : "burl-open";
let evening = initialEvening;

if (captureMode) document.body.classList.add("capture-mode");
if (planCapture) document.body.classList.add("capture-plan");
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
renderer.toneMappingExposure = planCapture ? 0.95 : (initialEvening ? 0.96 : 0.94);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(initialEvening ? 0x151311 : 0x777974);
scene.fog = new THREE.FogExp2(initialEvening ? 0x3b352f : 0x817d75, initialEvening ? 0.0034 : 0.0023);
const planFrustumHeight = 23.5;
const initialAspect = window.innerWidth / window.innerHeight;
const perspectiveCamera = new THREE.PerspectiveCamera(48, initialAspect, 0.06, 70);
const planCamera = new THREE.OrthographicCamera(-planFrustumHeight * initialAspect / 2, planFrustumHeight * initialAspect / 2, planFrustumHeight / 2, -planFrustumHeight / 2, 0.06, 70);
let camera = planCapture ? planCamera : perspectiveCamera;

const openingView = {
  position: new THREE.Vector3(-6.35, 4.75, -3.5),
  target: new THREE.Vector3(8.78, 7.05, -0.35),
  fov: 62,
};
const views = {
  hero: {
    position: new THREE.Vector3(0.22, 4.75, 8.45),
    target: new THREE.Vector3(-0.08, 8.15, -7.15),
    fov: 70,
  },
  fireplace: {
    position: new THREE.Vector3(0, 4.85, 8.25),
    target: new THREE.Vector3(0, 6, -8.55),
    fov: 54,
  },
  fireplaceangle: {
    position: new THREE.Vector3(-5.8, 4.9, 5.8),
    target: new THREE.Vector3(0, 5.8, -8.72),
    fov: 55,
  },
  fireplaceangleeast: {
    position: new THREE.Vector3(5.8, 4.9, 5.8),
    target: new THREE.Vector3(0, 5.8, -8.72),
    fov: 55,
  },
  westbookcase: {
    position: new THREE.Vector3(-6.1, 6.25, 6.65),
    target: new THREE.Vector3(-6.1, 6.65, -8.9),
    fov: 50,
  },
  westbookcaseangle: {
    position: new THREE.Vector3(2.45, 6.25, 3.45),
    target: new THREE.Vector3(-6.15, 6.7, -8.92),
    fov: 48,
  },
  westbookcasedetail: {
    position: new THREE.Vector3(-3.9, 14.4, -3.1),
    target: new THREE.Vector3(-6.1, 11.8, -9.15),
    fov: 48,
  },
  westbookcasebase: {
    position: new THREE.Vector3(-5, 2.05, -1.8),
    target: new THREE.Vector3(-6.12, 1.34, -8.04),
    fov: 36,
  },
  window: {
    position: new THREE.Vector3(7.25, 4.85, -0.1),
    target: new THREE.Vector3(-8.82, 8.55, 0),
    fov: 68,
  },
  doors: {
    position: new THREE.Vector3(-0.05, 4.65, -7.85),
    target: new THREE.Vector3(0, 5.55, 9.72),
    fov: 54,
  },
  opening: openingView,
  kitchen: openingView,
  plan: {
    position: new THREE.Vector3(0, 42, 0),
    target: new THREE.Vector3(0, 0, 0),
    up: new THREE.Vector3(0, 0, -1),
    fov: 28,
  },
};
const initialView = views[captureView] || views.hero;
const initialPerspectiveView = planCapture ? views.hero : initialView;
perspectiveCamera.position.copy(initialPerspectiveView.position);
perspectiveCamera.up.copy(initialPerspectiveView.up || new THREE.Vector3(0, 1, 0));
perspectiveCamera.fov = initialPerspectiveView.fov;
perspectiveCamera.updateProjectionMatrix();
planCamera.position.copy(views.plan.position);
planCamera.up.copy(views.plan.up);
planCamera.lookAt(views.plan.target);
planCamera.updateProjectionMatrix();

const controls = new OrbitControls(perspectiveCamera, canvas);
controls.target.copy(initialPerspectiveView.target);
controls.enableDamping = !captureMode;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 3.2;
controls.maxDistance = 26;
controls.minPolarAngle = Math.PI * 0.16;
controls.maxPolarAngle = Math.PI * 0.62;
controls.enabled = !captureMode;
controls.update();

const pmrem = new THREE.PMREMGenerator(renderer);
const environmentScene = new RoomEnvironment();
scene.environment = pmrem.fromScene(environmentScene, 0.035).texture;
scene.environmentIntensity = planCapture ? 0.48 : (initialEvening ? 0.4 : 0.42);
environmentScene.dispose();
pmrem.dispose();

const room = buildLivingRoom(scene);
let activeBookcaseFinish = setLivingRoomBookcaseFinish(room, initialBookcaseFinish);
document.body.dataset.bookcaseFinish = activeBookcaseFinish;
const wallLimewashMap = room.materials.plaster.map;
wallLimewashMap.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
wallLimewashMap.userData.appliedAnisotropy = wallLimewashMap.anisotropy;
const ceilingLimewashMap = room.materials.ceiling.map;
ceilingLimewashMap.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
ceilingLimewashMap.userData.appliedAnisotropy = ceilingLimewashMap.anisotropy;
const patagoniaLouvreMap = room.materials.patagoniaLouvre.map;
patagoniaLouvreMap.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
patagoniaLouvreMap.userData.appliedAnisotropy = patagoniaLouvreMap.anisotropy;
const bookcaseGreyWalnutMap = room.materials.builtIn.map;
bookcaseGreyWalnutMap.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
bookcaseGreyWalnutMap.userData.appliedAnisotropy = bookcaseGreyWalnutMap.anisotropy;
const horizontalBookcaseGreyWalnutMap = room.materials.builtInHorizontal.map;
horizontalBookcaseGreyWalnutMap.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
horizontalBookcaseGreyWalnutMap.userData.appliedAnisotropy = horizontalBookcaseGreyWalnutMap.anisotropy;
const eastBurlShelfMap = room.materials.eastBurlShelf.map;
eastBurlShelfMap.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
eastBurlShelfMap.userData.appliedAnisotropy = eastBurlShelfMap.anisotropy;
[
  room.materials.fireplacePatinatedBrass.map,
  room.materials.fireplacePatinatedBrass.roughnessMap,
  room.materials.fireplacePatinatedBrass.metalnessMap,
  room.materials.bookcaseShelfBrass.map,
  room.materials.bookcaseShelfBrass.roughnessMap,
  room.materials.bookcaseShelfBrass.metalnessMap,
].forEach((texture) => {
  texture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  texture.userData.appliedAnisotropy = texture.anisotropy;
});
setLivingRoomAtmosphere(room, initialEvening, scene);
const planCutaways = [];
const planOnly = [];
const planHiddenLights = [];
const flameCards = [];
room.root.traverse((object) => {
  if (object.userData?.planCutaway) planCutaways.push(object);
  if (object.userData?.planOnly) planOnly.push(object);
  if (object.userData?.planHidden) planHiddenLights.push(object);
  if (object.userData?.flameCard) flameCards.push(object);
});
function updateFireFlicker(elapsed) {
  const fixedOrLiveTime = captureMode ? 0.73 : elapsed;
  flameCards.forEach((flame, index) => {
    const phase = fixedOrLiveTime * (3.2 + index % 4 * 0.37) + flame.userData.flickerPhase;
    const amplitude = flame.userData.flickerAmplitude;
    const stretch = 1 + Math.sin(phase) * amplitude + Math.sin(phase * 1.73 + 0.8) * amplitude * 0.35;
    flame.scale.y = stretch;
    flame.scale.x = 1 + Math.sin(phase * 0.71 + 1.1) * 0.018;
    flame.position.y = flame.userData.baseY + flame.userData.cardHeight * (stretch - 1) / 2;
    flame.rotation.z = flame.userData.baseRotationZ + Math.sin(phase * 0.83) * 0.012;
  });
}
function setPlanCutaway(enabled) {
  planCutaways.forEach((object) => { object.visible = !enabled; });
  planOnly.forEach((object) => { object.visible = enabled; });
  planHiddenLights.forEach((object) => { object.visible = !enabled; });
  if (enabled) {
    scene.background.set(0x817b73);
    scene.fog.density = 0;
    scene.environmentIntensity = 0.48;
  } else {
    setLivingRoomAtmosphere(room, evening, scene);
    scene.environmentIntensity = evening ? 0.4 : 0.42;
  }
  document.body.classList.toggle("capture-plan", enabled && captureMode);
  room.root.userData.planCutaway = enabled;
}
setPlanCutaway(planCapture);

const composer = new EffectComposer(renderer);
composer.setPixelRatio(captureMode ? 1 : Math.min(window.devicePixelRatio, 1.75));
composer.setSize(window.innerWidth, window.innerHeight);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const ssao = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
ssao.kernelRadius = 0.28;
ssao.minDistance = 0.002;
ssao.maxDistance = 0.068;
ssao.enabled = false;
composer.addPass(ssao);
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), initialEvening ? 0.12 : 0.055, 0.5, 0.78);
composer.addPass(bloom);
const smaa = new SMAAPass(window.innerWidth * renderer.getPixelRatio(), window.innerHeight * renderer.getPixelRatio());
composer.addPass(smaa);
composer.addPass(new OutputPass());

let transition = null;
let interacted = false;
let frameCount = 0;
const normalizeView = (name) => name === "kitchen" ? "opening" : name;
const ease = (value) => value < 0.5 ? 4 * value ** 3 : 1 - ((-2 * value + 2) ** 3) / 2;

function applyView(name, immediate = false) {
  const normalized = normalizeView(name);
  const next = views[normalized];
  if (!next) return;
  document.querySelectorAll(".view-button").forEach((button) => {
    button.classList.toggle("is-active", normalizeView(button.dataset.view) === normalized);
  });
  const plan = normalized === "plan";
  const projectionChanged = plan !== Boolean(camera.isOrthographicCamera);
  camera = plan ? planCamera : perspectiveCamera;
  renderPass.camera = camera;
  ssao.camera = camera;
  if (window.__LIVING_ROOM__) window.__LIVING_ROOM__.camera = camera;
  setPlanCutaway(plan);
  renderer.toneMappingExposure = plan ? 0.95 : (evening ? 0.96 : 0.94);
  camera.up.copy(next.up || new THREE.Vector3(0, 1, 0));
  controls.minPolarAngle = plan ? 0 : Math.PI * 0.16;
  controls.maxPolarAngle = plan ? Math.PI : Math.PI * 0.62;
  controls.maxDistance = plan ? 52 : 26;
  controls.enabled = !captureMode && !plan;
  if (plan) {
    interacted = true;
    camera.position.copy(next.position);
    camera.lookAt(next.target);
    camera.updateProjectionMatrix();
    transition = null;
    return;
  }
  if (projectionChanged) immediate = true;
  if (immediate) {
    interacted = true;
    camera.position.copy(next.position);
    controls.target.copy(next.target);
    if (camera.isPerspectiveCamera) camera.fov = next.fov;
    camera.updateProjectionMatrix();
    controls.update();
    transition = null;
    return;
  }
  interacted = true;
  transition = {
    start: performance.now(),
    duration: 1350,
    fromPosition: camera.position.clone(),
    toPosition: next.position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: next.target.clone(),
    fromFov: camera.isPerspectiveCamera ? camera.fov : 48,
    toFov: next.fov,
  };
}

function updateTransition(now) {
  if (!transition) return;
  const raw = Math.min(1, (now - transition.start) / transition.duration);
  const amount = ease(raw);
  camera.position.lerpVectors(transition.fromPosition, transition.toPosition, amount);
  controls.target.lerpVectors(transition.fromTarget, transition.toTarget, amount);
  if (camera.isPerspectiveCamera) camera.fov = THREE.MathUtils.lerp(transition.fromFov, transition.toFov, amount);
  camera.updateProjectionMatrix();
  if (raw >= 1) transition = null;
}

document.querySelectorAll(".view-button").forEach((button) => {
  button.addEventListener("click", () => applyView(button.dataset.view));
});
document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  applyView("hero");
});

const bookcaseFinishInputs = [...document.querySelectorAll("[data-bookcase-finish]")];
function syncBookcaseFinishControls() {
  bookcaseFinishInputs.forEach((input) => {
    const selected = input.value === activeBookcaseFinish;
    input.checked = selected;
    input.closest(".bookcase-option")?.classList.toggle("is-active", selected);
  });
  const panel = document.querySelector(".bookcase-options");
  if (panel) panel.dataset.activeFinish = activeBookcaseFinish;
}
function applyBookcaseFinish(optionId, updateUrl = !captureMode) {
  activeBookcaseFinish = setLivingRoomBookcaseFinish(room, optionId);
  document.body.dataset.bookcaseFinish = activeBookcaseFinish;
  syncBookcaseFinishControls();
  if (updateUrl) {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("bookcase", activeBookcaseFinish);
    window.history.replaceState({}, "", nextUrl);
  }
  renderOnce();
  return activeBookcaseFinish;
}
syncBookcaseFinishControls();
bookcaseFinishInputs.forEach((input) => {
  input.addEventListener("change", () => {
    if (input.checked) applyBookcaseFinish(input.value);
  });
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
  setLivingRoomAtmosphere(room, evening, scene);
  scene.environmentIntensity = evening ? 0.4 : 0.42;
  renderer.toneMappingExposure = room.root.userData.planCutaway ? 0.95 : (evening ? 0.96 : 0.94);
  bloom.strength = evening ? 0.12 : 0.055;
  if (room.root.userData.planCutaway) setPlanCutaway(true);
});
controls.addEventListener("start", () => {
  interacted = true;
  transition = null;
});
window.addEventListener("keydown", (event) => {
  const keyMap = { 1: "hero", 2: "fireplace", 3: "window", 4: "doors", 5: "opening", 6: "plan" };
  if (keyMap[event.key]) applyView(keyMap[event.key]);
});

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;
  perspectiveCamera.aspect = aspect;
  perspectiveCamera.updateProjectionMatrix();
  planCamera.left = -planFrustumHeight * aspect / 2;
  planCamera.right = planFrustumHeight * aspect / 2;
  planCamera.top = planFrustumHeight / 2;
  planCamera.bottom = -planFrustumHeight / 2;
  planCamera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  ssao.setSize(width, height);
  smaa.setSize(width * renderer.getPixelRatio(), height * renderer.getPixelRatio());
}
window.addEventListener("resize", resize);
function renderOnce() {
  controls.update();
  composer.render();
}

const clock = new THREE.Clock();
function render(now) {
  const elapsed = clock.getElapsedTime();
  updateFireFlicker(elapsed);
  updateTransition(now);
  if (!captureMode && camera.isPerspectiveCamera && !interacted && !transition) {
    camera.position.x = views.hero.position.x + Math.sin(elapsed * 0.12) * 0.035;
    camera.position.y = views.hero.position.y + Math.sin(elapsed * 0.09) * 0.014;
  }
  controls.update();
  composer.render();
  frameCount += 1;
  if (frameCount === (captureMode ? 1 : 3)) document.querySelector(".loader").classList.add("is-hidden");
  if (frameCount === (captureMode ? 2 : 4)) {
    window.__SCENE_READY__ = true;
    document.body.dataset.sceneReady = "true";
  }
  if (!captureMode || frameCount < 2) requestAnimationFrame(render);
}

renderer.compile(scene, camera);
requestAnimationFrame(render);
window.__LIVING_ROOM__ = {
  page: "living-room",
  scene,
  camera,
  controls,
  renderer,
  composer,
  views,
  room,
  root: room.root,
  applyView,
  setBookcaseFinish: applyBookcaseFinish,
  get bookcaseFinish() {
    return activeBookcaseFinish;
  },
  bookcaseFinishOptions: [...bookcaseFinishIds],
  renderOnce,
};
