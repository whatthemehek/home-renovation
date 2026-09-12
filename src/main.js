import "./style.css";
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
import { buildKitchen, setKitchenAtmosphere } from "./kitchen.js";

const canvas = document.querySelector("#scene");
const params = new URLSearchParams(window.location.search);
const captureView = params.get("capture");
const captureMode = Boolean(captureView);
const isPlanCapture = captureView === "plan"
  || captureView === "fullplan"
  || captureView === "islandplan"
  || captureView === "stone";
const isOvenElevation = ["ovenelevation", "ovendetail", "ovenfeature"].includes(captureView);
const isEvening = params.get("time") === "evening";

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
renderer.toneMappingExposure = isEvening ? 1.12 : 1;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(isEvening ? 0x17110f : 0xc8c7c1);
scene.fog = new THREE.FogExp2(isEvening ? 0x1e1512 : 0xd4d0c7, 0.007);

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.08,
  80,
);

const views = {
  hero: {
    position: new THREE.Vector3(-6.4, 7.15, 12.1),
    target: new THREE.Vector3(3.0, 3.1, 1.1),
    fov: 58,
  },
  oven: {
    position: new THREE.Vector3(-7.2, 5.9, 5.8),
    target: new THREE.Vector3(1.7, 3.8, -7.8166667),
    fov: 52,
  },
  ovenelevation: {
    position: new THREE.Vector3(1.95, 4.4166667, 6.3333333),
    target: new THREE.Vector3(1.95, 4.4166667, -7.6916667),
    fov: 37,
  },
  ovenfeature: {
    position: new THREE.Vector3(-1.6333333, 4.4166667, 2.9),
    target: new THREE.Vector3(-1.6333333, 4.4166667, -7.6916667),
    fov: 46,
  },
  ovendetail: {
    position: new THREE.Vector3(4.4133333, 4.35, -1.8666667),
    target: new THREE.Vector3(4.6166666, 4.25, -7.4866667),
    fov: 31,
  },
  cook: {
    position: new THREE.Vector3(-6.8, 6.35, 1.3916667),
    target: new THREE.Vector3(9.1, 4.2, 1.3916667),
    fov: 43,
  },
  cookdepth: {
    position: new THREE.Vector3(-4.4, 5.45, 11.6666667),
    target: new THREE.Vector3(9.4, 3.9, 1.3916667),
    fov: 47,
  },
  cookscale: {
    position: new THREE.Vector3(5.05, 4.9, 9.9666667),
    target: new THREE.Vector3(8.65, 3.75, 1.3916667),
    fov: 58,
  },
  island: {
    position: new THREE.Vector3(-9.7, 5.45, 7.8),
    target: new THREE.Vector3(1.6, 2.3, 1.82),
    fov: 46,
  },
  fluting: {
    position: new THREE.Vector3(-4.4, 2.65, 6.8),
    target: new THREE.Vector3(1.0, 1.45, 2.04),
    fov: 39,
  },
  islandcorner: {
    // Bias toward the local front so the 45-degree front-right wing reads
    // broadside instead of collapsing into a post-like edge.
    position: new THREE.Vector3(-9.5, 4.45, 8.15),
    target: new THREE.Vector3(1.55, 1.45, 1.87),
    fov: 43,
  },
  islandfrontleft: {
    // Proof of the filled front-left triangle and its finished local-left edge.
    position: new THREE.Vector3(-3.6, 3.5, -5.72),
    target: new THREE.Vector3(0.1, 1.4, -2.97),
    fov: 44,
  },
  islandrearright: {
    // Proof of the filled rear-right triangle and its finished working edge.
    position: new THREE.Vector3(7.55, 3.55, 9.4),
    target: new THREE.Vector3(4.15, 1.4, 6.4),
    fov: 44,
  },
  islandend: {
    position: new THREE.Vector3(1.95, 3.75, 12.8),
    target: new THREE.Vector3(1.95, 1.75, 6.15),
    fov: 45,
  },
  islandfront: {
    // Stay inside the left room shell while looking squarely at the island's
    // long seating face. The former x=-11.2 position sat behind the x=-10.6
    // plaster wall and produced a blank capture.
    position: new THREE.Vector3(-9.45, 3.55, 1.8916667),
    target: new THREE.Vector3(-0.45, 1.48, 1.8916667),
    fov: 44,
  },
  islandplan: {
    // Long-lens vertical proof minimizes perspective scale drift between the
    // wing-top datum and the stone perimeter outline.
    position: new THREE.Vector3(1.95, 50, 1.8916667),
    target: new THREE.Vector3(1.95, 0.2, 1.8916667),
    up: new THREE.Vector3(1, 0, 0),
    fov: 15,
  },
  pocket: {
    position: new THREE.Vector3(-5.2, 6.4, 1.3916667),
    target: new THREE.Vector3(9.5, 6.4, 1.3916667),
    fov: 27,
  },
  cornerproof: {
    position: new THREE.Vector3(-6.8, 7.1, 10.8),
    target: new THREE.Vector3(7.4, 3.7, -5.4),
    fov: 47,
  },
  wallcorner: {
    position: new THREE.Vector3(4.1, 5.85, -0.9),
    target: new THREE.Vector3(8.32, 4.7, -7.5966667),
    fov: 50,
  },
  pantryentry: {
    position: new THREE.Vector3(6.3833333, 5.4, -1.0),
    target: new THREE.Vector3(6.3333333, 3.7, -14.5),
    fov: 48,
  },
  pantry: {
    position: new THREE.Vector3(3.8333333, 6.0, -10.4),
    target: new THREE.Vector3(9.1833333, 3.5, -14.2),
    fov: 62,
  },
  pantryinterior: {
    position: new THREE.Vector3(3.8333333, 6.0, -10.4),
    target: new THREE.Vector3(9.1833333, 3.5, -14.2),
    fov: 62,
  },
  plan: {
    position: new THREE.Vector3(4.2, 24, 1.225),
    target: new THREE.Vector3(4.2, 0.2, 1.225),
    up: new THREE.Vector3(0, 0, -1),
    fov: 52,
  },
  fullplan: {
    position: new THREE.Vector3(0.275, 36, -2.72),
    target: new THREE.Vector3(0.275, 0.2, -2.72),
    up: new THREE.Vector3(0, 0, -1),
    fov: 52,
  },
  stone: {
    position: new THREE.Vector3(4.15, 27.5, 1.55),
    target: new THREE.Vector3(4.15, 0.2, 1.55),
    up: new THREE.Vector3(0, 0, -1),
    fov: 47,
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
controls.minDistance = 5.2;
controls.maxDistance = isPlanCapture ? 60 : 22;
controls.minPolarAngle = isPlanCapture ? 0 : Math.PI * 0.22;
controls.maxPolarAngle = isPlanCapture ? Math.PI : Math.PI * 0.49;
controls.minAzimuthAngle = -Math.PI * 0.82;
controls.maxAzimuthAngle = Math.PI * 0.72;
controls.enabled = !captureMode;
controls.update();

const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const environmentScene = new RoomEnvironment();
scene.environment = pmrem.fromScene(environmentScene, 0.035).texture;
scene.environmentIntensity = isEvening ? 0.24 : 0.82;
environmentScene.dispose();
pmrem.dispose();

const kitchen = buildKitchen(scene);
const planCutawayMeshes = [];
const planOnlyObjects = [];
kitchen.root.traverse((object) => {
  if (object.userData?.planOnly) planOnlyObjects.push(object);
  if (["Ceiling", "Pantry ceiling"].includes(object.name)
      || (object.isMesh && object.position.y > 8.7)) {
    planCutawayMeshes.push({ object, visible: object.visible });
  }
});
function setPlanCutaway(enabled) {
  for (const entry of planCutawayMeshes) {
    entry.object.visible = enabled ? false : entry.visible;
  }
  for (const object of planOnlyObjects) object.visible = enabled;
}
setPlanCutaway(isPlanCapture);
if (captureView === "islandend") {
  const rightEndStool = kitchen.root.getObjectByName("Right-end bar stool");
  if (rightEndStool) rightEndStool.visible = false;
}
if (["islandcorner", "islandfront", "islandfrontleft", "islandrearright"].includes(captureView)) {
  kitchen.root.traverse((object) => {
    if (object.isGroup && object.name.toLowerCase().includes("stool")) object.visible = false;
  });
  if (["islandfrontleft", "islandrearright"].includes(captureView)) {
    const styling = kitchen.root.getObjectByName("Island styling");
    if (styling) styling.visible = false;
  }
}
if (captureView === "stone") {
  const globalPlanDimensions = kitchen.root.getObjectByName("Plan-only measured dimension chains");
  if (globalPlanDimensions) globalPlanDimensions.visible = false;
  const styling = kitchen.root.getObjectByName("Island styling");
  if (styling) styling.visible = false;
  kitchen.root.traverse((object) => {
    if (object.isGroup && object.name.toLowerCase().includes("stool")) object.visible = false;
  });
}
if (captureView === "islandplan") {
  const globalPlanDimensions = kitchen.root.getObjectByName("Plan-only measured dimension chains");
  if (globalPlanDimensions) globalPlanDimensions.visible = false;
  const islandPlanHiddenNames = [
    "Exact 130-inch continuous Breccia island slab",
    "Polished slab edge highlight",
    "Exact 130 by 60 inch continuous Breccia Imperiale surface",
    "Exact 30-inch island sink",
    "Island styling",
  ];
  islandPlanHiddenNames.forEach((name) => {
    const object = kitchen.root.getObjectByName(name);
    if (object) object.visible = false;
  });
  kitchen.root.traverse((object) => {
    if (object.isGroup && object.name.toLowerCase().includes("stool")) object.visible = false;
    if (object.name === "Island working module reveal") object.visible = false;
  });
}
if (isOvenElevation) {
  const island = kitchen.root.getObjectByName("130-inch fluted island with L seating");
  const cookWall = kitchen.root.getObjectByName("214-inch measured cook wall");
  if (island) island.visible = false;
  if (cookWall) cookWall.visible = false;
}

if (isEvening) {
  const allLights = [];
  kitchen.root.traverse((object) => {
    if (object.isLight && object.userData.eveningIntensity !== undefined) {
      allLights.push(object);
    }
  });
  allLights.forEach((light) => {
    light.intensity = light.userData.eveningIntensity;
  });
  kitchen.materials.onyx.emissiveIntensity = 0.42;
  kitchen.materials.onyxSoft.emissiveIntensity = 0.55;
}

const composer = new EffectComposer(renderer);
composer.setPixelRatio(captureMode ? 1 : Math.min(window.devicePixelRatio, 1.75));
composer.setSize(window.innerWidth, window.innerHeight);

const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
ssaoPass.kernelRadius = 0.24;
ssaoPass.minDistance = 0.0015;
ssaoPass.maxDistance = 0.048;
ssaoPass.output = SSAOPass.OUTPUT.Default;
ssaoPass.enabled = !captureMode;
composer.addPass(ssaoPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  isEvening ? 0.13 : 0.055,
  0.52,
  0.86,
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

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

  const isPlanView = name === "plan" || name === "fullplan" || name === "islandplan" || name === "stone";
  setPlanCutaway(isPlanView);
  camera.up.copy(nextView.up || new THREE.Vector3(0, 1, 0));
  controls.minPolarAngle = isPlanView ? 0 : Math.PI * 0.22;
  controls.maxPolarAngle = isPlanView ? Math.PI : Math.PI * 0.49;
  controls.maxDistance = isPlanView ? 60 : 22;

  if (immediate) {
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
    duration: 1450,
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
  camera.position.lerpVectors(
    activeTransition.fromPosition,
    activeTransition.toPosition,
    eased,
  );
  controls.target.lerpVectors(
    activeTransition.fromTarget,
    activeTransition.toTarget,
    eased,
  );
  camera.fov = THREE.MathUtils.lerp(
    activeTransition.fromFov,
    activeTransition.toFov,
    eased,
  );
  camera.updateProjectionMatrix();
  if (raw >= 1) activeTransition = null;
}

document.querySelectorAll(".view-button").forEach((button) => {
  button.addEventListener("click", () => applyView(button.dataset.view));
});

const modeToggle = document.querySelector(".mode-toggle");
let evening = isEvening;
if (evening) {
  modeToggle.classList.add("is-evening");
  modeToggle.querySelector("strong").textContent = "EVENING";
}
modeToggle.addEventListener("click", () => {
  evening = !evening;
  modeToggle.classList.toggle("is-evening", evening);
  modeToggle.querySelector("strong").textContent = evening ? "EVENING" : "DAYLIGHT";
  setKitchenAtmosphere(kitchen, evening, scene);
  const from = renderer.toneMappingExposure;
  const to = evening ? 1.12 : 1;
  const start = performance.now();
  const animateExposure = (now) => {
    const t = Math.min(1, (now - start) / 900);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(from, to, 1 - (1 - t) ** 3);
    bloomPass.strength = THREE.MathUtils.lerp(
      bloomPass.strength,
      evening ? 0.13 : 0.055,
      0.1,
    );
    if (t < 1) requestAnimationFrame(animateExposure);
  };
  requestAnimationFrame(animateExposure);
});

document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  applyView("hero");
});

controls.addEventListener("start", () => {
  hasInteracted = true;
  activeTransition = null;
});

window.addEventListener("keydown", (event) => {
  const keyMap = { 1: "hero", 2: "oven", 3: "cook", 4: "island", 5: "pantry", 6: "cornerproof", 7: "plan", 8: "fullplan", 9: "pantryentry" };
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
  smaaPass.setSize(
    width * renderer.getPixelRatio(),
    height * renderer.getPixelRatio(),
  );
}
window.addEventListener("resize", resize);

const clock = new THREE.Clock();
function render(now) {
  const elapsed = clock.getElapsedTime();
  updateTransition(now);

  // A near-imperceptible editorial drift keeps the landing view alive.
  if (!captureMode && !hasInteracted && !activeTransition) {
    const drift = Math.sin(elapsed * 0.12) * 0.035;
    camera.position.x = views.hero.position.x + drift;
    camera.position.y = views.hero.position.y + Math.sin(elapsed * 0.1) * 0.012;
  }

  controls.update();
  if (captureMode) renderer.render(scene, camera);
  else composer.render();
  frameCount += 1;

  if (frameCount === 3) {
    document.querySelector(".loader").classList.add("is-hidden");
  }
  const readyFrame = 3;
  if (frameCount === readyFrame) {
    window.__SCENE_READY__ = true;
    document.body.dataset.sceneReady = "true";
  }
  if (!captureMode || frameCount < 4) requestAnimationFrame(render);
}

renderer.compile(scene, camera);
requestAnimationFrame(render);

window.__KITCHEN__ = {
  scene,
  camera,
  controls,
  renderer,
  composer,
  views,
  kitchen,
  applyView,
};
