import { chromium } from "playwright-core";
import { createServer as createNetServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createViteServer } from "vite";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const requiredObjects = [
  "Arched window assembly — west wall",
  "Open passage — east wall",
  "Fireplace and chimney breast — north wall",
  "French door assembly — south wall",
];
const requiredViews = ["hero", "fireplace", "fireplaceangle", "fireplaceangleeast", "westbookcase", "westbookcaseangle", "westbookcasedetail", "westbookcasebase", "window", "doors", "opening", "plan"];

async function reservePort() {
  const probe = createNetServer();
  await new Promise((accept, reject) => {
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", accept);
  });
  const address = probe.address();
  const port = typeof address === "object" && address ? address.port : null;
  await new Promise((accept, reject) => probe.close((error) => error ? reject(error) : accept()));
  if (!port) throw new Error("Could not reserve a port for the living-room smoke test.");
  return port;
}

const port = await reservePort();
const server = await createViteServer({
  root: projectRoot,
  logLevel: "error",
  clearScreen: false,
  server: { host: "127.0.0.1", port, strictPort: true },
});
let browser;

try {
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    executablePath: "/usr/bin/google-chrome",
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    deviceScaleFactor: 1,
    colorScheme: "light",
  });
  const browserErrors = [];
  const failedRequests = [];
  page.on("pageerror", (error) => browserErrors.push(error.stack || error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  page.on("requestfailed", (request) => {
    failedRequests.push(`${request.url()}: ${request.failure()?.errorText || "request failed"}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400) failedRequests.push(`${response.url()}: HTTP ${response.status()}`);
  });

  const response = await page.goto(`http://127.0.0.1:${port}/living-room/`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  if (!response?.ok()) {
    throw new Error(`Living-room route failed with HTTP ${response?.status() ?? "unknown"}.`);
  }
  await page.waitForFunction(() => {
    const api = window.__LIVING_ROOM__;
    const root = api?.root ?? api?.room?.root ?? api?.room;
    return window.__SCENE_READY__ === true
      && api?.scene?.isScene
      && api?.camera?.isCamera
      && api?.views
      && root?.isObject3D
      && api?.room?.materials?.plaster?.map?.userData?.loaded === true
      && api.room.materials.plaster.map.image?.complete === true
      && api.room.materials.plaster.map.image?.naturalWidth === 1254
      && api.room.materials.plaster.map.image?.naturalHeight === 1254
      && api?.room?.materials?.ceiling?.map?.userData?.loaded === true
      && api.room.materials.ceiling.map.image?.complete === true
      && api.room.materials.ceiling.map.image?.naturalWidth === 1254
      && api.room.materials.ceiling.map.image?.naturalHeight === 1254
      && api?.room?.materials?.patagoniaLouvre?.map?.userData?.loaded === true
      && api.room.materials.patagoniaLouvre.map.image?.complete === true
      && api.room.materials.patagoniaLouvre.map.image?.naturalWidth === 2464
      && api.room.materials.patagoniaLouvre.map.image?.naturalHeight === 4096
      && api?.room?.materials?.builtIn?.map?.userData?.loaded === true
      && api.room.materials.builtIn.map.image?.complete === true
      && api.room.materials.builtIn.map.image?.naturalWidth === 1254
      && api.room.materials.builtIn.map.image?.naturalHeight === 1254
      && api?.room?.materials?.eastBurlShelf?.map?.userData?.loaded === true
      && api.room.materials.eastBurlShelf.map.image?.complete === true
      && api.room.materials.eastBurlShelf.map.image?.naturalWidth === 1254
      && api.room.materials.eastBurlShelf.map.image?.naturalHeight === 1254
      && api?.room?.materials?.fireplacePatinatedBrass?.map?.userData?.loaded === true
      && api.room.materials.fireplacePatinatedBrass.map.image?.complete === true
      && api.room.materials.fireplacePatinatedBrass.map.image?.naturalWidth === 1774
      && api.room.materials.fireplacePatinatedBrass.map.image?.naturalHeight === 887
      && api.room.materials.fireplacePatinatedBrass.roughnessMap?.userData?.loaded === true
      && api.room.materials.fireplacePatinatedBrass.roughnessMap.image?.complete === true
      && api.room.materials.fireplacePatinatedBrass.roughnessMap.image?.naturalWidth === 1774
      && api.room.materials.fireplacePatinatedBrass.roughnessMap.image?.naturalHeight === 887
      && api.room.materials.fireplacePatinatedBrass.metalnessMap?.userData?.loaded === true
      && api.room.materials.fireplacePatinatedBrass.metalnessMap.image?.complete === true
      && api.room.materials.fireplacePatinatedBrass.metalnessMap.image?.naturalWidth === 1774
      && api.room.materials.fireplacePatinatedBrass.metalnessMap.image?.naturalHeight === 887
      && typeof api.applyView === "function"
      && typeof api.setBookcaseFinish === "function";
  }, null, { timeout: 90_000 });
  await page.waitForTimeout(250);

  const audit = await page.evaluate(async ({ expectedObjects, expectedViews }) => {
    const {
      DoubleSide,
      LinearFilter,
      LinearMipmapLinearFilter,
      Matrix3,
      Raycaster,
      RepeatWrapping,
      SRGBColorSpace,
      Vector3,
    } = await import("/node_modules/three/build/three.module.js");
    const api = window.__LIVING_ROOM__;
    const root = api.root ?? api.room?.root ?? api.room;
    const assert = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    const nearly = (actual, expected, tolerance = 0.001) =>
      Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
    const boxWidthInches = (mesh) => mesh?.geometry?.parameters?.width * 12;
    const boxHeightInches = (mesh) => mesh?.geometry?.parameters?.height * 12;
    const boxDepthInches = (mesh) => mesh?.geometry?.parameters?.depth * 12;
    const boxBoundsYInches = (mesh) => ({
      min: (mesh?.position?.y - (mesh?.geometry?.parameters?.height ?? NaN) / 2) * 12,
      max: (mesh?.position?.y + (mesh?.geometry?.parameters?.height ?? NaN) / 2) * 12,
    });
    const boxBoundsXInches = (mesh) => ({
      min: (mesh?.position?.x - (mesh?.geometry?.parameters?.width ?? NaN) / 2) * 12,
      max: (mesh?.position?.x + (mesh?.geometry?.parameters?.width ?? NaN) / 2) * 12,
    });
    const boxBoundsZInches = (mesh) => ({
      min: (mesh?.position?.z - (mesh?.geometry?.parameters?.depth ?? NaN) / 2) * 12,
      max: (mesh?.position?.z + (mesh?.geometry?.parameters?.depth ?? NaN) / 2) * 12,
    });
    const meshVerticesInches = (mesh) => {
      const positions = mesh?.geometry?.getAttribute?.("position");
      if (!positions) return [];
      return Array.from({ length: positions.count }, (_, index) => ({
        x: (positions.getX(index) + mesh.position.x) * 12,
        y: (positions.getY(index) + mesh.position.y) * 12,
        z: (positions.getZ(index) + mesh.position.z) * 12,
      }));
    };
    const transformedBoundsInches = (mesh, localRoot) => {
      mesh?.geometry?.computeBoundingBox?.();
      mesh?.updateWorldMatrix?.(true, false);
      localRoot?.updateWorldMatrix?.(true, false);
      const bounds = mesh?.geometry?.boundingBox?.clone?.().applyMatrix4(mesh.matrixWorld);
      const origin = localRoot?.getWorldPosition?.(localRoot.position.clone());
      return {
        x: { min: (bounds?.min?.x - origin.x) * 12, max: (bounds?.max?.x - origin.x) * 12 },
        y: { min: (bounds?.min?.y - origin.y) * 12, max: (bounds?.max?.y - origin.y) * 12 },
        z: { min: (bounds?.min?.z - origin.z) * 12, max: (bounds?.max?.z - origin.z) * 12 },
      };
    };
    const objectBoundsInches = (object, localRoot, { visibleOnly = false } = {}) => {
      const merged = {
        x: { min: Infinity, max: -Infinity },
        y: { min: Infinity, max: -Infinity },
        z: { min: Infinity, max: -Infinity },
      };
      object?.traverse?.((child) => {
        if (!child.isMesh || (visibleOnly && child.visible === false)) return;
        const bounds = transformedBoundsInches(child, localRoot);
        ["x", "y", "z"].forEach((axis) => {
          merged[axis].min = Math.min(merged[axis].min, bounds[axis].min);
          merged[axis].max = Math.max(merged[axis].max, bounds[axis].max);
        });
      });
      return merged;
    };
    const boundsSizeInches = (bounds, axis) => bounds?.[axis]?.max - bounds?.[axis]?.min;
    const roundedDimensionsInches = (mesh) => mesh?.userData?.dimensionsInches ?? [
      mesh?.geometry?.parameters?.width * 12,
      mesh?.geometry?.parameters?.height * 12,
      mesh?.geometry?.parameters?.depth * 12,
    ];
    const dimensionsMatchInches = (mesh, expected, tolerance = 0.001) => {
      const actual = roundedDimensionsInches(mesh);
      return actual?.length === expected.length
        && actual.every((value, index) => nearly(value, expected[index], tolerance));
    };
    const frontProjectionInches = (mesh) =>
      (mesh?.position?.z + (mesh?.geometry?.parameters?.depth ?? NaN) / 2) * 12;
    const viewFor = (name) => api.views[name] ?? (name === "opening" ? api.views.kitchen : null);
    const runtimeNameFor = (name) => api.views[name]
      ? name
      : name === "opening" && api.views.kitchen
        ? "kitchen"
        : null;

    assert(location.pathname === "/living-room/", `Unexpected living-room route: ${location.pathname}`);
    assert(api.scene.isScene, "Living-room API is missing its Three.js scene.");
    assert(api.camera.isCamera, "Living-room API is missing its camera.");
    assert(root?.isObject3D, "Living-room API is missing room/root.");
    assert(typeof api.applyView === "function", "Living-room API is missing applyView().");
    assert(typeof api.setBookcaseFinish === "function", "Living-room API is missing setBookcaseFinish().");
    assert(root.name === "Photo-derived living room shell", `Unexpected living-room root: ${root.name}`);
    assert(api.scene.getObjectByName(root.name) === root, "Living-room root is not attached to the scene.");
    const expectedBookcaseFinishIds = ["burl-open", "grey-brass", "brass-burl-open"];
    const initialBookcaseFinishInputs = [...document.querySelectorAll("input[name='bookcase-finish'][data-bookcase-finish]")];
    assert(JSON.stringify(api.bookcaseFinishOptions) === JSON.stringify(expectedBookcaseFinishIds)
      && JSON.stringify(api.room.bookcaseFinishOptions?.map(({ id }) => id)) === JSON.stringify(expectedBookcaseFinishIds),
    "The runtime API and model must publish the same ordered three-option bookcase catalog.");
    assert(api.bookcaseFinish === "burl-open"
      && api.room.bookcaseFinishOption === "burl-open"
      && root.userData?.bookcaseFinishOption === "burl-open"
      && document.body.dataset.bookcaseFinish === "burl-open",
    "Burl with an open painted wall must be the initial bookcase finish option.");
    assert(initialBookcaseFinishInputs.length === 3
      && JSON.stringify(initialBookcaseFinishInputs.map(({ value }) => value)) === JSON.stringify(expectedBookcaseFinishIds)
      && initialBookcaseFinishInputs.filter(({ checked }) => checked).length === 1
      && initialBookcaseFinishInputs[0].checked,
    "The accessible finish selector must expose exactly three ordered native radios with burl/open selected initially.");

    const limewash = api.room?.limewash;
    const limewashMaterial = api.room?.materials?.plaster;
    const limewashMap = limewashMaterial?.map;
    const expectedLimewashAsset = "assets/textures/living-room-wall-limewash-albedo-v3.png";
    const expectedLimewashStrokeSource = "assets/textures/living-room-limewash-stroke-mask-v2.png";
    const expectedLimewashPixels = [1254, 1254];
    const expectedLimewashSampleInches = [48, 48];
    const expectedLimewashSourcePanelInches = [24, 24];
    const expectedLimewashAverage = "#968b7e";
    const ceilingLimewashMaterial = api.room?.materials?.ceiling;
    const ceilingLimewashMap = ceilingLimewashMaterial?.map;
    const expectedCeilingLimewashAsset = "assets/textures/living-room-ceiling-limewash-albedo-v2.png";
    const expectedCeilingLimewashPixels = [1254, 1254];
    const expectedCeilingLimewashAverage = "#bcb3a6";
    assert(limewashMaterial?.isMeshStandardMaterial
      && limewashMaterial?.name === "Warm greige hand-brushed limewash walls",
    "Living-room walls must use the named hand-brushed limewash material.");
    assert(limewashMaterial?.color?.getHex() === 0xffffff
      && nearly(limewashMaterial?.roughness, 0.97)
      && nearly(limewashMaterial?.metalness, 0)
      && limewashMaterial?.side === DoubleSide,
    "The baked limewash albedo must retain a white tint, 0.97 matte roughness, nonmetallic response, and two-sided wall rendering.");
    assert(limewashMaterial?.userData?.finish === "matte mineral limewash with broad feathered overlapping brush strokes"
      && limewashMaterial?.userData?.textureAsset === expectedLimewashAsset
      && JSON.stringify(limewashMaterial?.userData?.texturePixels) === JSON.stringify(expectedLimewashPixels)
      && JSON.stringify(limewashMaterial?.userData?.physicalTextureSampleInches) === JSON.stringify(expectedLimewashSampleInches)
      && JSON.stringify(limewashMaterial?.userData?.sourcePanelInches) === JSON.stringify(expectedLimewashSourcePanelInches)
      && limewashMaterial?.userData?.legacySolidColorHex === expectedLimewashAverage
      && limewashMaterial?.userData?.targetAverageSrgb === expectedLimewashAverage
      && limewashMaterial?.userData?.bakedAlbedoPreservesLegacyWallColor === true
      && limewashMaterial?.userData?.materialTintHex === "#ffffff",
    "Limewash material metadata must preserve #968b7e, the original 24-inch source panel, and the larger 48-inch installed field.");
    assert(limewashMaterial?.userData?.generatedFromUserStrokeReference === true
      && limewashMaterial?.userData?.referenceUsedForStrokePatternOnly === true
      && limewashMaterial?.userData?.broadFeatheredOverlappingBrushPasses === true
      && limewashMaterial?.userData?.largerSmudgierStrokeField === true
      && JSON.stringify(limewashMaterial?.userData?.broadGestureScaleInches) === JSON.stringify([12, 28])
      && limewashMaterial?.userData?.highFrequencyGrainSuppressed === true
      && limewashMaterial?.userData?.physicalPatternScaleMultiplier === 2
      && limewashMaterial?.userData?.worldRegisteredUvs === true
      && limewashMaterial?.userData?.ceilingUsesSeparateColorMatchedLimewashMaterial === true,
    "Wall-limewash metadata must identify the supplied brush-stroke reference, world registration, and separate color-matched ceiling finish.");
    assert(limewashMap?.isTexture && !limewashMap?.isCanvasTexture
      && limewashMap?.name === "Reference-stroke warm-greige limewash wall albedo"
      && limewashMap?.userData?.asset === expectedLimewashAsset,
    "Living-room limewash must use the final reference-derived raster albedo.");
    assert(limewashMap?.userData?.loaded === true
      && limewashMap?.image?.complete === true
      && limewashMap?.image?.naturalWidth === expectedLimewashPixels[0]
      && limewashMap?.image?.naturalHeight === expectedLimewashPixels[1]
      && JSON.stringify(limewashMap?.userData?.decodedPixels) === JSON.stringify(expectedLimewashPixels)
      && JSON.stringify(limewashMap?.userData?.masterPixels) === JSON.stringify(expectedLimewashPixels),
    "Limewash albedo must decode at its native 1254-square resolution before validation.");
    assert(limewashMap?.colorSpace === SRGBColorSpace
      && limewashMap?.wrapS === RepeatWrapping
      && limewashMap?.wrapT === RepeatWrapping
      && nearly(limewashMap?.repeat?.x, 1)
      && nearly(limewashMap?.repeat?.y, 1)
      && nearly(limewashMap?.offset?.x, 0)
      && nearly(limewashMap?.offset?.y, 0)
      && nearly(limewashMap?.rotation, 0),
    "The limewash albedo must remain an untransformed sRGB repeating tile; geometry UVs provide the physical scale.");
    assert(limewashMap?.generateMipmaps === true
      && limewashMap?.minFilter === LinearMipmapLinearFilter
      && limewashMap?.magFilter === LinearFilter
      && limewashMap?.anisotropy >= 8
      && limewashMap?.anisotropy <= api.renderer.capabilities.getMaxAnisotropy()
      && limewashMap?.userData?.appliedAnisotropy === limewashMap?.anisotropy,
    "The limewash albedo must retain mipmapped linear filtering and high renderer-supported anisotropy.");
    assert(JSON.stringify(limewashMap?.userData?.physicalSampleInches) === JSON.stringify(expectedLimewashSampleInches)
      && JSON.stringify(limewashMap?.userData?.sourcePanelInches) === JSON.stringify(expectedLimewashSourcePanelInches)
      && limewashMap?.userData?.targetAverageSrgb === expectedLimewashAverage
      && limewashMap?.userData?.measuredAverageSrgb === expectedLimewashAverage
      && limewashMap?.userData?.generatedFromUserStrokeReference === true
      && limewashMap?.userData?.referenceUsedForStrokePatternOnly === true
      && limewashMap?.userData?.broadFeatheredOverlappingBrushPasses === true
      && limewashMap?.userData?.sourceStrokeAsset === expectedLimewashStrokeSource
      && limewashMap?.userData?.largerSmudgierStrokeField === true
      && JSON.stringify(limewashMap?.userData?.broadGestureScaleInches) === JSON.stringify([12, 28])
      && limewashMap?.userData?.highFrequencyGrainSuppressed === true
      && limewashMap?.userData?.softeningRadiusPixels === 12
      && limewashMap?.userData?.physicalPatternScaleMultiplier === 2
      && limewashMap?.userData?.seamlessTile === true
      && limewashMap?.userData?.worldRegisteredUvs === true,
    "Limewash texture metadata must distinguish the two-foot source panel from the four-foot installed field while preserving its average and seamless mapping.");

    const limewashCanvas = document.createElement("canvas");
    limewashCanvas.width = limewashMap.image.naturalWidth;
    limewashCanvas.height = limewashMap.image.naturalHeight;
    const limewashContext = limewashCanvas.getContext("2d", { willReadFrequently: true });
    limewashContext.drawImage(limewashMap.image, 0, 0);
    const limewashPixels = limewashContext.getImageData(0, 0, limewashCanvas.width, limewashCanvas.height).data;
    const limewashChannelTotals = [0, 0, 0];
    for (let pixel = 0; pixel < limewashPixels.length; pixel += 4) {
      limewashChannelTotals[0] += limewashPixels[pixel];
      limewashChannelTotals[1] += limewashPixels[pixel + 1];
      limewashChannelTotals[2] += limewashPixels[pixel + 2];
    }
    const limewashPixelCount = limewashPixels.length / 4;
    const limewashMeanRgb = limewashChannelTotals.map((total) => Math.round(total / limewashPixelCount));
    const limewashMeanHex = `#${limewashMeanRgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
    assert(limewashMeanHex === expectedLimewashAverage,
      `Limewash albedo mean must round to the legacy wall color ${expectedLimewashAverage}; received ${limewashMeanHex}.`);

    root.updateWorldMatrix(true, true);
    const limewashMeshes = [];
    root.traverse((object) => {
      if (object?.isMesh && object.material === limewashMaterial) limewashMeshes.push(object);
    });
    const expectedLimewashMeshNames = [
      "North fireplace wall",
      "West arched-window gable wall with true opening",
      "West south-wall return",
      "East south-wall return",
      "North east-wall pier",
      "South east-wall pier",
      "South lintel above French doors",
      "East wall band between passage and loft",
      "North return beside upper loft aperture",
      "South return beside upper loft aperture",
      "East gable with flat ceiling crown",
      "Measured 77-inch centered fireplace chimney breast",
      "Chimney plaster front with true linear-firebox opening",
      "North drywall reveal inside east passage",
      "South drywall reveal inside east passage",
      "Drywall soffit reveal inside east passage",
    ];
    assert(limewashMeshes.length === 16
      && expectedLimewashMeshNames.every((name) => limewashMeshes.some((mesh) => mesh.name === name)),
    `Exactly the 16 architectural wall meshes must use limewash; received: ${limewashMeshes.map(({ name }) => name).join(", ")}`);
    limewashMeshes.forEach((mesh) => {
      const position = mesh.geometry?.getAttribute?.("position");
      const uv = mesh.geometry?.getAttribute?.("uv");
      assert(position?.count > 0 && uv?.count === position.count,
        `${mesh.name} must carry one world-registered limewash UV for every vertex.`);
      assert(mesh.userData?.worldRegisteredUvs === true
        && mesh.userData?.limewashFinish === true
        && JSON.stringify(mesh.userData?.physicalTextureSampleInches) === JSON.stringify(expectedLimewashSampleInches)
        && mesh.userData?.limewashTextureAsset === expectedLimewashAsset,
      `${mesh.name} must publish its limewash finish, v3 asset, and 48-inch installed world scale.`);
    });
    assert(limewashMaterial?.userData?.worldMappedMeshCount === 16,
      "The limewash material must report all 16 world-mapped architectural wall meshes.");
    assert(limewash?.material === limewashMaterial
      && limewash?.albedo === limewashMap
      && limewash?.wallMaterial === limewashMaterial
      && limewash?.wallAlbedo === limewashMap
      && limewash?.ceilingMaterial === ceilingLimewashMaterial
      && limewash?.ceilingAlbedo === ceilingLimewashMap
      && limewash?.mappedMeshCount === 21
      && limewash?.wallMappedMeshCount === 16
      && limewash?.ceilingMappedMeshCount === 5
      && JSON.stringify(limewash?.physicalSampleInches) === JSON.stringify(expectedLimewashSampleInches)
      && limewash?.targetAverageSrgb === expectedLimewashAverage
      && limewash?.wallTargetAverageSrgb === expectedLimewashAverage
      && limewash?.ceilingTargetAverageSrgb === expectedCeilingLimewashAverage
      && limewash?.ceilingIncluded === true
      && limewash?.sameStrokeFieldAcrossWallsAndCeiling === true
      && limewash?.largerSmudgierStrokeField === true
      && JSON.stringify(limewash?.broadGestureScaleInches) === JSON.stringify([12, 28])
      && JSON.stringify(limewash?.sourcePanelInches) === JSON.stringify(expectedLimewashSourcePanelInches)
      && limewash?.physicalPatternScaleMultiplier === 2,
    "room.limewash must expose both color-matched materials, the 16 + 5 mesh split, four-foot installed field, and shared stroke pattern.");
    assert(root.userData?.wallFinish === "reference-stroke warm greige mineral limewash"
      && root.userData?.ceilingFinish === "reference-stroke light warm mineral limewash"
      && root.userData?.limewashMappedMeshCount === 21
      && root.userData?.wallLimewashMappedMeshCount === 16
      && root.userData?.ceilingLimewashMappedMeshCount === 5
      && JSON.stringify(root.userData?.limewashPhysicalSampleInches) === JSON.stringify(expectedLimewashSampleInches)
      && root.userData?.limewashTargetAverageSrgb === expectedLimewashAverage
      && root.userData?.ceilingLimewashTargetAverageSrgb === expectedCeilingLimewashAverage
      && root.userData?.limewashCeilingIncluded === true
      && root.userData?.sameLimewashStrokeFieldAcrossWallsAndCeiling === true
      && root.userData?.largerSmudgierLimewashStrokeField === true
      && JSON.stringify(root.userData?.limewashBroadGestureScaleInches) === JSON.stringify([12, 28])
      && JSON.stringify(root.userData?.limewashSourcePanelInches) === JSON.stringify(expectedLimewashSourcePanelInches)
      && root.userData?.limewashPhysicalPatternScaleMultiplier === 2,
    "Living-room root metadata must publish the final wall-and-ceiling limewash contract.");

    const worldFacingUvSpan = (mesh, axis, direction) => {
      mesh.updateWorldMatrix(true, false);
      const normalMatrix = new Matrix3().getNormalMatrix(mesh.matrixWorld);
      const normal = mesh.geometry.getAttribute("normal");
      const uv = mesh.geometry.getAttribute("uv");
      const worldNormal = new Vector3();
      const values = [];
      for (let vertex = 0; vertex < normal.count; vertex += 1) {
        worldNormal.fromBufferAttribute(normal, vertex).applyNormalMatrix(normalMatrix).normalize();
        if (worldNormal[axis] * direction > 0.99) values.push([uv.getX(vertex), uv.getY(vertex)]);
      }
      return {
        count: values.length,
        u: Math.max(...values.map(([u]) => u)) - Math.min(...values.map(([u]) => u)),
        v: Math.max(...values.map(([, v]) => v)) - Math.min(...values.map(([, v]) => v)),
      };
    };
    const limewashSampleWidthFeet = expectedLimewashSampleInches[0] / 12;
    const limewashSampleHeightFeet = expectedLimewashSampleInches[1] / 12;
    const limewashDimensions = api.room?.dimensions ?? root.userData?.dimensionsFeet;
    const northWallLimewashSpan = worldFacingUvSpan(root.getObjectByName("North fireplace wall"), "z", 1);
    assert(northWallLimewashSpan.count >= 4
      && nearly(northWallLimewashSpan.u, limewashDimensions.eastWest / limewashSampleWidthFeet)
      && nearly(northWallLimewashSpan.v, (155 / 12) / limewashSampleHeightFeet),
    "The north interior wall must derive its U/V tile spans from the 48-inch installed limewash field.");
    const westGableLimewashSpan = worldFacingUvSpan(root.getObjectByName("West arched-window gable wall with true opening"), "x", 1);
    assert(westGableLimewashSpan.count >= 3
      && nearly(westGableLimewashSpan.u, limewashDimensions.northSouth / limewashSampleWidthFeet)
      && nearly(westGableLimewashSpan.v, (198.5 / 12) / limewashSampleHeightFeet),
    "The west gable must derive its U/V tile spans from the 48-inch installed limewash field.");
    const limewashChase = root.getObjectByName("Measured 77-inch centered fireplace chimney breast");
    assert(limewashChase?.geometry?.getAttribute?.("uv")?.count === limewashChase?.geometry?.getAttribute?.("position")?.count
      && limewashChase?.userData?.worldRegisteredUvs === true,
    "The custom sloped chimney chase must receive complete world-registered limewash UVs.");

    const namedGroups = Object.fromEntries(expectedObjects.map((name) => {
      const group = root.getObjectByName(name);
      assert(group, `Missing living-room object: ${name}`);
      return [name, group];
    }));
    root.updateWorldMatrix(true, true);
    const worldPositionFor = (group) => {
      const position = group.getWorldPosition(group.position.clone());
      return { x: position.x, y: position.y, z: position.z };
    };
    const positions = {
      archedWindow: worldPositionFor(namedGroups["Arched window assembly — west wall"]),
      openPassage: worldPositionFor(namedGroups["Open passage — east wall"]),
      fireplace: worldPositionFor(namedGroups["Fireplace and chimney breast — north wall"]),
      frenchDoors: worldPositionFor(namedGroups["French door assembly — south wall"]),
    };
    assert(positions.archedWindow.x < 0, "Arched window must be west of the room center.");
    assert(positions.openPassage.x > 0, "Open passage must be east of the room center.");
    assert(
      Math.abs(positions.archedWindow.z - positions.openPassage.z) <= 0.25,
      "Arched window and open passage must be opposite each other.",
    );
    assert(positions.fireplace.z < 0, "Fireplace must be north of the room center.");
    assert(positions.frenchDoors.z > 0, "French doors must be south of the room center.");
    assert(
      Math.abs(positions.fireplace.x - positions.frenchDoors.x) <= 0.25,
      "Fireplace and French doors must be opposite each other.",
    );

    const layout = root.userData?.layout;
    assert(layout?.archedWindow?.wall === "west", "Arched window must be on the west wall.");
    assert(layout?.openPassage?.wall === "east", "Open passage must be on the east wall.");
    assert(layout?.fireplace?.wall === "north", "Fireplace must be on the north wall.");
    assert(layout?.frenchDoors?.wall === "south", "French doors must be on the south wall.");
    assert(layout?.kitchenBuilt === false, "The kitchen must not be built in the living-room model.");
    const expectedPairs = [
      ["archedWindow", "openPassage"],
      ["fireplace", "frenchDoors"],
    ];
    assert(
      JSON.stringify(layout?.oppositePairs) === JSON.stringify(expectedPairs),
      `Unexpected opposite-wall pairs: ${JSON.stringify(layout?.oppositePairs)}`,
    );

    const dimensions = api.room?.dimensions ?? root.userData?.dimensionsFeet;
    const fireplaceDimensions = dimensions?.fireplaceWall;
    const fireplace = namedGroups["Fireplace and chimney breast — north wall"];
    const expectedSlopeRisePerRun = 12 / 24;
    const expectedSlopeAngleDegrees = Math.atan(expectedSlopeRisePerRun) * 180 / Math.PI;
    assert(nearly(fireplaceDimensions?.columnWidth * 12, 77), "Fireplace chimney breast must be 77 inches wide.");
    assert(nearly(fireplaceDimensions?.columnTopFront * 12, 167), "Fireplace chimney breast front must be 167 inches high.");
    assert(nearly(fireplaceDimensions?.columnTopBack * 12, 155), "Fireplace chimney breast must fall to 155 inches at the back wall.");
    assert(nearly(fireplaceDimensions?.columnDepth * 12, 24), "Fireplace chimney breast must be 24 inches deep.");
    assert(
      nearly((fireplaceDimensions.columnTopFront - fireplaceDimensions.columnTopBack) * 12, 12),
      "Fireplace chimney breast top must fall 12 inches from front to back.",
    );
    assert(nearly(dimensions?.ceilingSlope, expectedSlopeRisePerRun), "Both angled ceiling planes must use a 12/24 rise/run.");
    assert(nearly(layout?.ceilingSlopeRisePerRun, expectedSlopeRisePerRun), "Root layout must publish the 12/24 ceiling slope.");
    assert(nearly(layout?.ceilingSlopeAngleDegrees, expectedSlopeAngleDegrees), "Root layout must publish the ceiling slope angle.");

    const fireplaceMeasurements = fireplace.userData;
    assert(nearly(fireplaceMeasurements?.measuredWidthInches, 77), "Fireplace metadata must report the measured 77-inch width.");
    assert(nearly(fireplaceMeasurements?.measuredFrontHeightInches, 167), "Fireplace metadata must report the measured 167-inch front height.");
    assert(nearly(fireplaceMeasurements?.measuredBackHeightInches, 155), "Fireplace metadata must report the measured 155-inch back height.");
    assert(nearly(fireplaceMeasurements?.measuredDepthInches, 24), "Fireplace metadata must report the measured 24-inch depth.");
    assert(nearly(fireplaceMeasurements?.measuredTopFallInches, 12), "Fireplace metadata must report the measured 12-inch top fall.");
    assert(nearly(fireplaceMeasurements?.measuredSlopeRisePerRun, expectedSlopeRisePerRun), "Fireplace metadata must report the measured 12/24 slope.");
    assert(nearly(fireplaceMeasurements?.measuredSlopeAngleDegrees, expectedSlopeAngleDegrees), "Fireplace metadata must report the measured slope angle.");

    const linearFireboxDimensions = fireplaceDimensions?.linearFirebox;
    const linearFirebox = fireplace.getObjectByName("Wide linear firebox opening");
    const fireboxWidth = boxWidthInches(linearFirebox);
    const fireboxHeight = boxHeightInches(linearFirebox);
    const fireboxBounds = boxBoundsYInches(linearFirebox);
    const fireboxAspectRatio = fireboxWidth / fireboxHeight;
    assert(linearFirebox?.isMesh, "Wide linear firebox opening is missing.");
    assert(nearly(linearFireboxDimensions?.width * 12, 60), "Linear-firebox schedule must retain its 60-inch width.");
    assert(nearly(linearFireboxDimensions?.height * 12, 18), "Linear-firebox schedule must retain its 18-inch height.");
    assert(nearly(linearFireboxDimensions?.bottom * 12, 12), "Linear-firebox schedule must retain its 12-inch bottom datum.");
    assert(nearly(fireboxWidth, 60) && nearly(fireboxHeight, 18), "Linear-firebox geometry must be 60 by 18 inches.");
    assert(nearly(fireboxBounds.min, 12) && nearly(fireboxBounds.max, 30), "Linear firebox must span from 12 to 30 inches above the floor.");
    assert(nearly(fireboxAspectRatio, 60 / 18), "Linear firebox must retain its 3.33:1 aspect ratio.");
    assert(fireboxAspectRatio >= 2.75, "Firebox must remain decisively horizontal.");
    assert(nearly(linearFirebox?.position?.x, 0), "Linear firebox must remain centered on the chimney breast.");
    assert(nearly((fireplaceDimensions.columnWidth * 12 - fireboxWidth) / 2, 8.5), "Linear firebox must retain balanced 8.5-inch brass piers inside the 77-inch column.");
    assert(nearly((linearFirebox.position.z - linearFirebox.geometry.parameters.depth / 2) * 12, 21.99, 0.01), "Linear firebox backing must sit at the rear of the true 2.25-inch recess.");
    assert(nearly((24.25 - (linearFirebox.position.z - linearFirebox.geometry.parameters.depth / 2) * 12), 2.26, 0.01), "Linear firebox must retain its physical depth behind the brass face.");
    assert(nearly(fireplaceMeasurements?.linearFireboxWidthInches, 60), "Fireplace metadata must report the 60-inch linear opening.");
    assert(nearly(fireplaceMeasurements?.linearFireboxHeightInches, 18), "Fireplace metadata must report the 18-inch linear opening.");
    assert(nearly(fireplaceMeasurements?.linearFireboxBottomInches, 12), "Fireplace metadata must report the 12-inch bottom datum.");
    assert(nearly(fireplaceMeasurements?.linearFireboxTopInches, 30), "Fireplace metadata must report the 30-inch top datum.");
    assert(nearly(fireplaceMeasurements?.linearFireboxAspectRatio, 60 / 18), "Fireplace metadata must report the linear aspect ratio.");
    assert(fireplaceMeasurements?.televisionIncluded === false, "Fireplace metadata must confirm that the television is removed.");
    assert(fireplaceMeasurements?.decorativeMantelIncluded === false, "Fireplace metadata must confirm that applied mantel molding is removed.");
    assert(fireplaceMeasurements?.legacyAppliedSurroundIncluded === false, "Fireplace metadata must confirm that the former applied ivory/travertine surround remains removed.");
    assert(fireplaceMeasurements?.hearthIncluded === true, "Fireplace metadata must retain the low hearth.");

    const removedFireplaceNames = [
      "Wall-mounted 65-inch-class television",
      "West white mantel pilaster",
      "East white mantel pilaster",
      "West mantel plinth block",
      "East mantel plinth block",
      "West mantel capital",
      "East mantel capital",
      "Paneled white mantel frieze",
      "Mantel frieze inset panel 1",
      "Mantel frieze inset panel 2",
      "Mantel frieze inset panel 3",
      "Fireplace lower mantel molding",
      "Fireplace stepped mantel shelf",
      "Fireplace left travertine slip",
      "Fireplace right travertine slip",
      "Fireplace travertine lintel",
      "West minimal travertine firebox stile",
      "East minimal travertine firebox stile",
      "Minimal travertine firebox lintel",
      "Minimal travertine firebox sill",
    ];
    removedFireplaceNames.forEach((name) => {
      assert(!fireplace.getObjectByName(name), `Removed fireplace object returned: ${name}`);
    });
    const forbiddenFireplaceSignatures = [];
    fireplace.traverse((object) => {
      [object.name, object.geometry?.name, object.material?.name].filter(Boolean).forEach((signature) => {
        if (/\b(?:television|mantel)\b|molding/i.test(signature)) forbiddenFireplaceSignatures.push(signature);
      });
    });
    assert(forbiddenFireplaceSignatures.length === 0, `TV or mantel signatures remain: ${forbiddenFireplaceSignatures.join(", ")}`);
    assert(!Object.hasOwn(api.room.materials, "television"), "Unused television material must be removed.");
    assert(!Object.hasOwn(api.room.materials, "trimInset"), "Mantel-only inset material must be removed.");

    const linearEmberBed = fireplace.getObjectByName("Linear fireplace granular charcoal ember bed");
    const linearLogs = Array.from({ length: 6 }, (_, index) => fireplace.getObjectByName(`Linear fireplace charred log ${index + 1}`));
    const emberChips = fireplace.children
      .flatMap((child) => child.children ?? [])
      .filter(({ name }) => /^Linear fireplace ember chip \d+$/.test(name));
    const fireplaceHearth = fireplace.getObjectByName("Fireplace thin raised hearth");
    assert(nearly(boxWidthInches(linearEmberBed), 52), "Linear ember bed must spread across 52 inches of the opening.");
    assert(nearly(boxHeightInches(linearEmberBed), 0.68) && nearly(boxDepthInches(linearEmberBed), 0.44) && linearEmberBed.material === api.room.materials.fireBed, "Linear ember bed must be a dimensional, non-neon granular charcoal trough.");
    assert(linearLogs.every((log) => log?.isMesh && log.geometry?.type === "CylinderGeometry" && log.material === api.room.materials.fireLog), "Linear fireplace must use six short, clustered rounded charred logs.");
    assert(emberChips.length === 46 && emberChips.every((chip) => chip.material === api.room.materials.fire || chip.material === api.room.materials.fireEmberWarm), "Linear fireplace must distribute 46 hot and warm ember fragments.");
    assert(new Set(emberChips.map(({ material }) => material)).size === 2, "Granular embers must use at least two heat levels instead of one luminous bar.");
    assert(nearly(boxWidthInches(fireplaceHearth), 68), "Hearth must widen to 68 inches beneath the 60-inch opening.");
    assert(nearly(boxDepthInches(fireplaceHearth), 15.5), "Hearth must retain its 15.5-inch room-side projection.");

    const lowerWrapSchedule = fireplaceDimensions?.lowerBrassWrap;
    const lowerWrap = fireplace.getObjectByName("Single-piece lower patinated-brass fireplace wrap");
    const lowerWrapVertices = meshVerticesInches(lowerWrap);
    const lowerWrapBounds = {
      x: { min: Math.min(...lowerWrapVertices.map(({ x }) => x)), max: Math.max(...lowerWrapVertices.map(({ x }) => x)) },
      y: { min: Math.min(...lowerWrapVertices.map(({ y }) => y)), max: Math.max(...lowerWrapVertices.map(({ y }) => y)) },
      z: { min: Math.min(...lowerWrapVertices.map(({ z }) => z)), max: Math.max(...lowerWrapVertices.map(({ z }) => z)) },
    };
    const lowerWrapMaterial = api.room.materials.lowerPatinatedBrass;
    const columnBrassMaterial = api.room.materials.columnBrass;
    const referencePatinaMaterial = api.room.materials.fireplacePatinatedBrass;
    assert(lowerWrap?.isMesh && lowerWrap.parent === fireplace, "The lower fireplace face must use one direct single-piece patinated-brass wrap.");
    assert(nearly(lowerWrapSchedule?.height * 12, 39) && nearly(lowerWrapSchedule?.thickness * 12, 0.25), "Lower brass-wrap schedule must retain its 39-inch height and quarter-inch skin.");
    assert(nearly(lowerWrapBounds.x.min, -38.5, 0.01) && nearly(lowerWrapBounds.x.max, 38.5, 0.01), "Lower brass wrap must cover the full 77-inch column width.");
    assert(nearly(lowerWrapBounds.y.min, 0, 0.01) && nearly(lowerWrapBounds.y.max, 39, 0.01), "Lower brass wrap must run from the floor to the slab's 39-inch bottom.");
    assert(nearly(lowerWrapBounds.z.min, 24, 0.01) && nearly(lowerWrapBounds.z.max, 24.25, 0.01), "Lower brass wrap must remain a quarter-inch skin over the 24-inch chase face.");
    assert(lowerWrap?.geometry?.type === "ExtrudeGeometry" && nearly(lowerWrap.geometry.parameters?.options?.depth * 12, 0.25), "Lower brass wrap must be a true quarter-inch extruded sheet.");
    assert(lowerWrap.geometry.parameters?.options?.steps === 1 && lowerWrap.geometry.parameters?.options?.bevelEnabled === false, "Lower brass wrap must remain an unbeveled single-step sheet.");
    assert(lowerWrap.geometry.parameters?.shapes?.holes?.length === 1, "Lower brass wrap must retain one true firebox cutout.");
    assert(lowerWrap.userData?.singleSheet === true && lowerWrap.userData?.seamCount === 0, "Lower brass wrap must remain one seamless sheet.");
    assert(JSON.stringify(lowerWrap.userData?.fireboxCutoutInches) === JSON.stringify({ left: -30, right: 30, bottom: 12, top: 30 }), "Lower brass wrap must preserve the exact 60-by-18-inch firebox cutout.");
    assert(JSON.stringify(lowerWrap.userData?.hearthNotchInches) === JSON.stringify({ left: -34, right: 34, bottom: 0, top: 1.5 }), "Lower brass wrap must remain notched around the retained 68-inch hearth.");
    assert(nearly(lowerWrap.userData?.netFaceAreaSquareInches, 1821) && nearly(lowerWrap.userData?.meetsPatagoniaAtInches, 39), "Lower brass-wrap metadata must report its net face area and exact stone junction.");
    assert(fireplaceMeasurements?.lowerMatchedBrassWrapIncluded === true && nearly(fireplaceMeasurements?.lowerMatchedBrassWrapAreaSquareInches, 1821), "Fireplace metadata must confirm the lower matched-brass wrap.");
    assert(fireplaceMeasurements?.brassFinishSharedAcrossColumn === true && fireplaceMeasurements?.brassFinishMatchedAcrossColumn === true && fireplaceMeasurements?.brassReferenceDrivenPatina === true && fireplaceMeasurements?.lowerBrassLowContrastPatina === true && fireplaceMeasurements?.sharedBrassMaterialName === referencePatinaMaterial?.name, "Fireplace metadata must confirm the shared broad, low-contrast patina across the lower face and full-height sides.");
    assert(fireplaceMeasurements?.brassPatinaAlbedoAsset === "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png" && fireplaceMeasurements?.brassPatinaRoughnessAsset === "assets/textures/living-room-fireplace-brass-patina-roughness-v4.png" && fireplaceMeasurements?.brassPatinaMetalnessAsset === "assets/textures/living-room-fireplace-brass-patina-metalness-v4.png", "Fireplace metadata must publish the aligned v4 low-contrast brass texture set.");
    assert(JSON.stringify(fireplaceMeasurements?.brassPatinaTexturePixels) === JSON.stringify([1774, 887])
      && JSON.stringify(fireplaceMeasurements?.brassPatinaAuxiliaryTexturePixels) === JSON.stringify([1774, 887])
      && JSON.stringify(fireplaceMeasurements?.brassPatinaPhysicalSampleInches) === JSON.stringify([154, 78]),
    "Fireplace metadata must publish the native v4 pixels and doubled 154-by-78-inch physical sample.");
    assert(lowerWrap.userData?.matchesColumnSideCladding === true
      && lowerWrap.userData?.referenceDrivenDarkPatina === false
      && lowerWrap.userData?.largerFainterPatinaFields === true
      && lowerWrap.userData?.normalizedSingleSampleUv === false
      && lowerWrap.userData?.physicalScaleUvs === true
      && lowerWrap.userData?.sharedMaterialName === referencePatinaMaterial?.name
      && lowerWrap.userData?.textureAsset === "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png"
      && JSON.stringify(lowerWrap.userData?.texturePixels) === JSON.stringify([1774, 887])
      && JSON.stringify(lowerWrap.userData?.auxiliaryTexturePixels) === JSON.stringify([1774, 887])
      && JSON.stringify(lowerWrap.userData?.physicalTextureSampleInches) === JSON.stringify([154, 78]),
    "Lower wrap metadata must identify its shared, physically mapped, softly varied column-side patina.");
    assert(Array.isArray(lowerWrap.material) && lowerWrap.material[0] === referencePatinaMaterial && lowerWrap.material[1] === columnBrassMaterial, "Lower brass cap must use the reference patina while folded edges use the matched rubbed-brass edge finish.");
    assert(lowerWrapMaterial === referencePatinaMaterial && api.room.materials.columnBrassPatina === referencePatinaMaterial && api.room.materials.lowerPatinatedBrassEdge === columnBrassMaterial && referencePatinaMaterial !== columnBrassMaterial, "Lower and side patina faces must share one mapped material while narrow folded edges retain a coordinated solid finish.");
    assert(new Set(lowerWrap.geometry.groups.map(({ materialIndex }) => materialIndex)).size === 2 && lowerWrap.geometry.groups.every(({ materialIndex }) => materialIndex === 0 || materialIndex === 1), "Lower brass wrap geometry must use only continuous cap and folded-edge material groups.");
    const lowerWrapCapGroups = lowerWrap.geometry.groups.filter(({ materialIndex }) => materialIndex === 0);
    const lowerWrapUv = lowerWrap.geometry.getAttribute("uv");
    const lowerWrapCapUvs = lowerWrapCapGroups.flatMap(({ start, count }) => Array.from({ length: count }, (_, offset) => ({
      u: lowerWrapUv.getX(start + offset),
      v: lowerWrapUv.getY(start + offset),
    })));
    assert(nearly(Math.min(...lowerWrapCapUvs.map(({ u }) => u)), 0) && nearly(Math.max(...lowerWrapCapUvs.map(({ u }) => u)), 0.5), "Lower brass face UVs must occupy half of the larger patina sample horizontally.");
    assert(nearly(Math.min(...lowerWrapCapUvs.map(({ v }) => v)), 0) && nearly(Math.max(...lowerWrapCapUvs.map(({ v }) => v)), 0.5), "Lower brass face UVs must occupy half of the larger patina sample vertically.");
    assert(referencePatinaMaterial?.isMeshPhysicalMaterial && referencePatinaMaterial?.name === "Large-scale softly varied patinated brass fireplace cladding" && referencePatinaMaterial?.color?.getHex() === 0xb9bec6 && referencePatinaMaterial?.metalness === 1 && nearly(referencePatinaMaterial?.roughness, 0.92) && nearly(referencePatinaMaterial?.clearcoat, 0.018) && nearly(referencePatinaMaterial?.clearcoatRoughness, 0.72) && nearly(referencePatinaMaterial?.envMapIntensity, 1.35) && referencePatinaMaterial?.emissive?.getHex() === 0x171412 && nearly(referencePatinaMaterial?.emissiveIntensity, 0.028), "Mapped fireplace sheets must use the calibrated softly varied neutral smoke-bronze physical response.");
    const brassMaps = [referencePatinaMaterial?.map, referencePatinaMaterial?.roughnessMap, referencePatinaMaterial?.metalnessMap];
    assert(brassMaps.every((map) => map?.isTexture && !map?.isCanvasTexture && map?.image?.complete === true && map.image.naturalWidth === 1774 && map.image.naturalHeight === 887 && map.userData?.loaded === true), "Reference brass must use three fully decoded, aligned 1774-by-887 v4 raster maps rather than procedural canvas color.");
    assert(referencePatinaMaterial.map.colorSpace === "srgb" && referencePatinaMaterial.roughnessMap.colorSpace === "" && referencePatinaMaterial.metalnessMap.colorSpace === "", "Reference brass albedo must be sRGB while roughness and metalness remain linear.");
    assert(brassMaps.every((map) => map.wrapS === 1002 && map.wrapT === 1002 && map.generateMipmaps === true && map.minFilter === 1008 && map.magFilter === 1006), "Reference brass maps must use mirrored physical-scale continuation and mipmapped filtering.");
    assert(brassMaps.every((map) =>
      JSON.stringify(map.userData?.masterPixels) === JSON.stringify([1774, 887])
        && JSON.stringify(map.userData?.decodedPixels) === JSON.stringify([1774, 887])
        && JSON.stringify(map.userData?.physicalSampleInches) === JSON.stringify([154, 78])
        && map.userData?.physicallyScaledAcrossFrontAndSides === true
        && map.userData?.alignedWithCurrentAlbedo === true
        && map.userData?.lowContrastLargeScaleVariation === true),
    "All three v4 brass maps must publish one aligned 154-by-78-inch physical field.");
    assert(brassMaps.every((map) =>
      map.anisotropy >= 8 && map.anisotropy <= api.renderer.capabilities.getMaxAnisotropy()),
    "All three fireplace brass maps must use high anisotropy capped by the active renderer.");
    assert(referencePatinaMaterial.map.userData?.asset === "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png"
      && referencePatinaMaterial.map.userData?.generatedSourceAsset === "assets/textures/living-room-fireplace-brass-patina-reference-v2.png"
      && referencePatinaMaterial.roughnessMap.userData?.asset === "assets/textures/living-room-fireplace-brass-patina-roughness-v4.png"
      && referencePatinaMaterial.roughnessMap.userData?.generatedSourceAsset === "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png"
      && referencePatinaMaterial.metalnessMap.userData?.asset === "assets/textures/living-room-fireplace-brass-patina-metalness-v4.png"
      && referencePatinaMaterial.metalnessMap.userData?.generatedSourceAsset === "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png",
    "Brass map metadata must preserve reference provenance for albedo and v4-albedo derivation for both auxiliary maps.");
    assert(referencePatinaMaterial.userData?.generatedFromUserReference === true
      && referencePatinaMaterial.userData?.continuousAcrossLowerWrapAndColumnSides === true
      && referencePatinaMaterial.userData?.finish === "broad softly clouded low-contrast architectural brass patina"
      && referencePatinaMaterial.userData?.patternScaleMultiplier === 2.25
      && referencePatinaMaterial.userData?.physicalSampleScaleMultiplier === 2
      && referencePatinaMaterial.userData?.albedoLocalContrastReductionPercent === 55
      && referencePatinaMaterial.userData?.albedoNeutralizerHex === "#b9bec6"
      && referencePatinaMaterial.userData?.smootherColorVariation === true
      && referencePatinaMaterial.userData?.largerFainterPatinaFields === true
      && referencePatinaMaterial.userData?.auxiliaryMapsDerivedFromCurrentAlbedo === true
      && referencePatinaMaterial.userData?.auxiliaryMapsLargeScaleAndLowContrast === true,
    "Reference brass material must identify its broader, fainter, lower-contrast v4 treatment and continuous application.");
    assert(columnBrassMaterial?.isMeshPhysicalMaterial && columnBrassMaterial?.color?.getHex() === 0x6b5e52 && nearly(columnBrassMaterial?.metalness, 0.78) && nearly(columnBrassMaterial?.roughness, 0.47) && nearly(columnBrassMaterial?.clearcoat, 0.02) && nearly(columnBrassMaterial?.envMapIntensity, 1.16) && columnBrassMaterial?.emissive?.getHex() === 0x141210 && nearly(columnBrassMaterial?.emissiveIntensity, 0.014) && !columnBrassMaterial?.map, "Folded edges and narrow returns must retain the coordinated cooler rubbed-brass response without texture smearing.");

    const activeFire = fireplace.getObjectByName("Active linear fireplace fire");
    const rearFlames = activeFire?.children?.filter(({ name }) => /^Linear fireplace rear flame wisp \d+$/.test(name)) ?? [];
    const outerFlames = activeFire?.children?.filter(({ name }) => /^Linear fireplace outer flame tongue \d+$/.test(name)) ?? [];
    const innerFlames = activeFire?.children?.filter(({ name }) => /^Linear fireplace golden flame core \d+$/.test(name)) ?? [];
    const flameMeshes = [...rearFlames, ...outerFlames, ...innerFlames];
    const localizedGlows = activeFire?.children?.filter(({ name }) => /^Linear fireplace localized glow \d+$/.test(name)) ?? [];
    const firelight = activeFire?.getObjectByName("Linear fireplace warm firelight");
    assert(activeFire?.isGroup && activeFire.parent === fireplace && activeFire.userData?.active === true, "Fireplace must contain one active linear-fire group.");
    assert(outerFlames.length === 11 && innerFlames.length === 5 && activeFire.userData?.flameTongueCount === 11 && activeFire.userData?.flameCoreCount === 5, "Active fire must contain eleven irregular flame tongues with five selective golden cores.");
    assert(rearFlames.length === 7 && activeFire.userData?.rearFlameWispCount === 7, "Fire must add seven low rear wisps between the primary flame clusters.");
    assert(activeFire.userData?.flameCardCount === 23 && activeFire.userData?.animatedFlicker === true && activeFire.userData?.deterministicFlameAtlas === true, "Fire must publish its layered deterministic flame-card treatment.");
    assert(JSON.stringify(activeFire.userData?.flameDepthLayersInches) === JSON.stringify([23.05, 23.18, 23.42]), "Fire must retain three explicit depth planes through the recess.");
    assert(activeFire.userData?.emberChipCount === 46 && activeFire.userData?.roundedLogCount === 6, "Fire metadata must retain granular embers and rounded logs.");
    rearFlames.forEach((flame, index) => assert(flame?.isMesh && flame.geometry?.type === "PlaneGeometry" && flame.material === api.room.materials.fireFlameRear && flame.userData?.rearWisp === true, `Rear flame ${index + 1} must be a dim overlapping wisp.`));
    outerFlames.forEach((flame, index) => assert(flame?.isMesh && flame.geometry?.type === "PlaneGeometry" && flame.material === api.room.materials.fireFlameOuter && flame.userData?.flameCard === true, `Outer flame ${index + 1} must be a soft textured card.`));
    innerFlames.forEach((flame, index) => assert(flame?.isMesh && flame.geometry?.type === "PlaneGeometry" && flame.material === api.room.materials.fireFlameInner && flame.userData?.goldenCore === true, `Inner flame ${index + 1} must be a restrained textured core.`));
    flameMeshes.forEach((flame) => {
      const bounds = transformedBoundsInches(flame, fireplace);
      assert(bounds.x.min >= -30 && bounds.x.max <= 30, `${flame.name} must remain inside the firebox width after yaw and flicker.`);
      assert(bounds.y.min >= 12 && bounds.y.max <= 30, `${flame.name} must remain inside the firebox height after flicker.`);
      assert(bounds.z.min >= 22 && bounds.z.max < 24.25, `${flame.name} must remain inside the true recessed firebox at every depth layer.`);
      assert(Number.isFinite(flame.userData?.flickerPhase) && flame.userData?.flickerAmplitude > 0 && flame.userData?.flickerAmplitude < 0.1, `${flame.name} must carry restrained deterministic flicker metadata.`);
    });
    assert(new Set(outerFlames.map(({ userData }) => userData.layer)).size === 3 && new Set(flameMeshes.map(({ position }) => position.z.toFixed(3))).size >= 5, "Primary and rear flame cards must overlap across multiple physical depth planes.");
    assert(localizedGlows.length === 3 && localizedGlows.every((glow) => glow.material === api.room.materials.fireGlow && glow.userData?.planHidden === true), "Fire must use three localized glow pools instead of one flat luminous wash.");
    assert(api.room.materials.fireFlameRear?.blending === 1 && api.room.materials.fireFlameRear?.transparent === true && api.room.materials.fireFlameRear?.depthWrite === false, "Rear wisps must use restrained normal alpha compositing.");
    assert(api.room.materials.fireFlameOuter?.blending === 1 && api.room.materials.fireFlameOuter?.transparent === true && api.room.materials.fireFlameOuter?.depthWrite === false, "Main flame cards must use normal alpha compositing for natural color without writing depth.");
    assert(api.room.materials.fireFlameInner?.blending === 2 && api.room.materials.fireFlameInner?.transparent === true && api.room.materials.fireFlameInner?.depthWrite === false, "Golden flame cores must use additive transparent rendering without writing depth.");
    const flameAtlas = api.room.materials.fireFlameOuter?.map;
    const flameCoreAtlas = api.room.materials.fireFlameInner?.map;
    assert(flameAtlas?.isCanvasTexture && flameAtlas?.image?.width === 2048 && flameAtlas?.image?.height === 512 && api.room.materials.fireFlameRear?.map === flameAtlas, "Rear and primary flames must share one eight-cell high-resolution outer atlas.");
    assert(flameCoreAtlas?.isCanvasTexture && flameCoreAtlas !== flameAtlas && flameCoreAtlas.image.width === 2048 && flameCoreAtlas.image.height === 512, "Selective pale cores must use a separate eight-cell atlas rather than duplicating every outer core.");
    assert(flameAtlas?.colorSpace === "srgb" && flameAtlas?.wrapS === 1001 && flameAtlas?.wrapT === 1001 && flameAtlas?.userData?.atlasCells === 8 && flameAtlas?.userData?.fullEdgeFade === true && flameAtlas?.userData?.atlasRole === "irregular outer flames", "Outer flame atlas must be sRGB, clamped, deterministic, varied, and fade before every card edge.");
    assert(flameCoreAtlas?.colorSpace === "srgb" && flameCoreAtlas?.userData?.atlasCells === 8 && flameCoreAtlas?.userData?.atlasRole === "selective pale cores", "Core atlas must be separately identified and restricted to selective pale cores.");
    assert(api.room.materials.fireFlameOuter?.toneMapped === true && api.room.materials.fireFlameInner?.toneMapped === true, "Flames must remain tone-mapped rather than neon overlays.");
    assert(firelight?.isRectAreaLight && nearly(firelight.width * 12, 44) && nearly(firelight.height * 12, 6), "Linear fire must include one restrained 44-by-6-inch firelight.");
    assert(firelight?.color?.getHex() === 0xff9850 && nearly(firelight?.position?.x, 0) && nearly(firelight?.position?.y * 12, 18.3) && nearly(firelight?.position?.z * 12, 23.45), "Firelight must stay warm, centered, and recessed inside the firebox.");
    assert(nearly(firelight?.userData?.daylightIntensity, 1.35) && nearly(firelight?.userData?.eveningIntensity, 4.2) && firelight?.userData?.planHidden === true, "Firelight must publish restrained daylight/evening states and hide in plan.");
    assert(nearly(api.room.materials.fire?.emissiveIntensity, 1.35) && nearly(api.room.materials.fireEmberWarm?.emissiveIntensity, 0.68) && nearly(api.room.materials.fireLog?.emissiveIntensity, 0.1), "Daylight ember heat levels and logs must already be active without forming a neon bar.");
    assert(nearly(api.room.materials.fireFlameRear?.opacity, 0.34) && nearly(api.room.materials.fireFlameOuter?.opacity, 0.58) && nearly(api.room.materials.fireFlameInner?.opacity, 0.12) && nearly(api.room.materials.fireGlow?.opacity, 0.09) && nearly(firelight?.intensity, 1.35), "Daylight photographic flames and localized glow must remain restrained.");
    const unlitFireSignatures = [];
    activeFire.traverse((object) => {
      [object.name, object.material?.name].filter(Boolean).forEach((signature) => {
        if (/unlit/i.test(signature)) unlitFireSignatures.push(signature);
      });
    });
    assert(unlitFireSignatures.length === 0, `Active fireplace retains unlit signatures: ${unlitFireSignatures.join(", ")}`);
    assert(fireplaceMeasurements?.activeFireIncluded === true && fireplaceMeasurements?.activeFlameTongueCount === 11 && fireplaceMeasurements?.activeFlameCoreCount === 5 && fireplaceMeasurements?.activeRearFlameWispCount === 7 && fireplaceMeasurements?.activeFlameCardCount === 23 && fireplaceMeasurements?.activeEmberChipCount === 46 && fireplaceMeasurements?.activeRoundedLogCount === 6 && nearly(fireplaceMeasurements?.fireboxRecessDepthInches, 2.25), "Fireplace metadata must confirm the layered photographic fire and true recess.");
    const modeToggle = document.querySelector(".mode-toggle");
    assert(root.userData?.atmosphere === "daylight" && modeToggle && !modeToggle.classList.contains("is-evening"), "Fireplace atmosphere audit must begin in daylight.");
    modeToggle.click();
    assert(root.userData?.atmosphere === "evening" && modeToggle.classList.contains("is-evening") && modeToggle.querySelector("strong")?.textContent === "EVENING", "Mode control must enter evening for the fire-state audit.");
    assert(nearly(api.room.materials.fire?.emissiveIntensity, 2.2) && nearly(api.room.materials.fireEmberWarm?.emissiveIntensity, 1.15) && nearly(api.room.materials.fireLog?.emissiveIntensity, 0.18), "Evening fireplace embers and logs must intensify.");
    assert(nearly(api.room.materials.fireFlameRear?.opacity, 0.46) && nearly(api.room.materials.fireFlameOuter?.opacity, 0.72) && nearly(api.room.materials.fireFlameInner?.opacity, 0.18) && nearly(api.room.materials.fireGlow?.opacity, 0.16) && nearly(firelight?.intensity, 4.2), "Evening flame and firelight state must intensify without saturating.");
    modeToggle.click();
    assert(root.userData?.atmosphere === "daylight" && !modeToggle.classList.contains("is-evening") && nearly(firelight?.intensity, 1.35), "Fireplace atmosphere audit must restore daylight.");

    const patagoniaSchedule = fireplaceDimensions?.patagoniaSlab;
    const patagoniaSlab = fireplace.getObjectByName("Ceiling-down 77-by-128-by-2-inch Patagonia Louvre marble slab");
    const slabBoundsX = boxBoundsXInches(patagoniaSlab);
    const slabBoundsY = boxBoundsYInches(patagoniaSlab);
    const slabBoundsZ = boxBoundsZInches(patagoniaSlab);
    assert(patagoniaSlab?.isMesh, "Ceiling-down Patagonia Louvre fireplace slab is missing.");
    assert(nearly(patagoniaSchedule?.width * 12, 77), "Patagonia slab schedule must retain its 77-inch width.");
    assert(nearly(patagoniaSchedule?.height * 12, 128), "Patagonia slab schedule must retain its 128-inch height.");
    assert(nearly(patagoniaSchedule?.thickness * 12, 2), "Patagonia slab schedule must retain its two-inch thickness.");
    assert(nearly(patagoniaSchedule?.top * 12, 167), "Patagonia slab schedule must start at the 167-inch front ceiling datum.");
    assert(nearly(boxWidthInches(patagoniaSlab), 77), "Patagonia slab geometry must be 77 inches wide.");
    assert(nearly(boxHeightInches(patagoniaSlab), 128), "Patagonia slab geometry must be 128 inches high.");
    assert(nearly(boxDepthInches(patagoniaSlab), 2), "Patagonia slab geometry must be two inches thick.");
    assert(nearly(slabBoundsX.min, -38.5) && nearly(slabBoundsX.max, 38.5), "Patagonia slab must cover the full 77-inch chimney width.");
    assert(nearly(slabBoundsY.min, 39) && nearly(slabBoundsY.max, 167), "Patagonia slab must run ceiling-down from 167 to 39 inches.");
    assert(nearly(slabBoundsZ.min, 24) && nearly(slabBoundsZ.max, 26), "Patagonia slab must mount flush to the 24-inch chase face and project two inches.");
    assert(nearly(slabBoundsY.min - fireboxBounds.max, 9), "Patagonia slab must leave a balanced nine-inch patinated-brass field above the linear firebox.");
    assert(nearly(boxWidthInches(patagoniaSlab), fireplaceDimensions.columnWidth * 12), "Patagonia slab and chimney must have identical widths.");
    assert(nearly(slabBoundsY.max, fireplaceDimensions.columnTopFront * 12), "Patagonia slab top must align with the measured chimney front top.");
    assert(fireplaceMeasurements?.patagoniaSlabIncluded === true, "Fireplace metadata must confirm the Patagonia slab is installed.");
    assert(nearly(fireplaceMeasurements?.patagoniaSlabTopInches, 167), "Fireplace metadata must report the slab's ceiling datum.");
    assert(nearly(fireplaceMeasurements?.patagoniaSlabBottomInches, 39), "Fireplace metadata must report the slab's 39-inch bottom.");
    assert(fireplaceMeasurements?.patagoniaSlabAsset === "assets/textures/living-room-fireplace-patagonia-louvre-77x128in-albedo.jpg", "Fireplace metadata must publish the stable Patagonia texture asset.");
    assert(nearly(fireplaceMeasurements?.patagoniaSlabTransmission, 0.1), "Fireplace metadata must report the slab's restrained physical transmission.");
    assert(fireplaceMeasurements?.brassSidePanelsIncluded === true && fireplaceMeasurements?.brassSidePanelCount === 2, "Fireplace metadata must confirm both continuous brass side panels.");
    assert(nearly(fireplaceMeasurements?.brassSidePanelThicknessInches, 0.25), "Brass side-panel metadata must retain its nominal quarter-inch skin.");
    assert(nearly(fireplaceMeasurements?.brassStoneReturnDepthInches, 2), "Brass cladding must continue across the slab's two-inch returns.");
    assert(nearly(fireplaceMeasurements?.brassStoneReturnRevealInches, 0.25), "Visible brass edge-return metadata must retain a quarter-inch reveal.");
    assert(patagoniaSlab?.userData?.stone === "Patagonia Louvre marble", "Slab metadata must identify Patagonia Louvre marble.");
    assert(patagoniaSlab?.userData?.singleSlab === true && patagoniaSlab?.userData?.seamCount === 0, "Patagonia cladding must remain one seamless slab.");
    assert(patagoniaSlab?.userData?.nonTileable === true && patagoniaSlab?.userData?.frontMaterialIndex === 4, "Patagonia slab metadata must preserve its unique front-face mapping.");
    assert(JSON.stringify(patagoniaSlab?.userData?.texturePixels) === JSON.stringify([2464, 4096]), "Slab metadata must report the 2464-by-4096 master.");

    const patagoniaMaterial = api.room.materials.patagoniaLouvre;
    const patagoniaMap = patagoniaMaterial?.map;
    const brassMaterial = api.room.materials.columnBrass;
    assert(Array.isArray(patagoniaSlab.material) && patagoniaSlab.material.length === 6, "Patagonia slab must use separate face and edge materials.");
    assert(patagoniaSlab.material[4] === patagoniaMaterial, "Patagonia photo texture must be assigned only to local +Z/front material index 4.");
    assert(patagoniaSlab.material.filter((material) => material === patagoniaMaterial).length === 1, "Patagonia photo must not be squeezed across the two-inch returns.");
    assert(patagoniaSlab.material[0] === brassMaterial && patagoniaSlab.material[1] === brassMaterial, "Both two-inch slab side returns must be clad in the shared brass material.");
    assert(JSON.stringify(patagoniaSlab?.userData?.brassSideMaterialIndices) === JSON.stringify([0, 1]), "Slab metadata must identify both brass side-return material groups.");
    assert(nearly(patagoniaSlab?.userData?.brassSidePanelThicknessInches, 0.25), "Slab metadata must retain the thin brass panel gauge.");
    assert(nearly(patagoniaSlab?.userData?.marbleTransmission, 0.1), "Slab metadata must retain its subtle translucency.");
    assert(patagoniaMaterial?.isMeshPhysicalMaterial, "Patagonia slab face must use a physically based material.");
    assert(nearly(patagoniaMaterial?.transmission, 0.1) && patagoniaMaterial.transmission >= 0.04 && patagoniaMaterial.transmission <= 0.12, "Patagonia marble transmission must remain subtle rather than glass-like.");
    assert(nearly(patagoniaMaterial?.thickness * 12, 2), "Patagonia optical thickness must match the modeled two-inch slab.");
    assert(nearly(patagoniaMaterial?.ior, 1.5), "Patagonia marble must retain a stone-like index of refraction.");
    assert(nearly(patagoniaMaterial?.attenuationDistance, 0.5) && patagoniaMaterial.attenuationDistance > patagoniaMaterial.thickness, "Patagonia marble must retain shallow warm attenuation through its thickness.");
    assert(patagoniaMaterial?.attenuationColor?.getHex() === 0xffe6cf, "Patagonia marble must retain its warm transmitted-light color.");
    assert(nearly(patagoniaMaterial?.opacity, 1) && patagoniaMaterial?.transparent === false && patagoniaMaterial?.depthWrite === true, "Patagonia translucency must use physical transmission without alpha-sorting artifacts.");
    assert(nearly(patagoniaMaterial?.metalness, 0), "Patagonia marble must remain nonmetallic.");
    assert(brassMaterial?.isMeshPhysicalMaterial && nearly(brassMaterial?.metalness, 0.78), "Narrow brass returns must use the calibrated rubbed-metal response.");
    assert(nearly(brassMaterial?.roughness, 0.47), "Narrow brass returns must retain their coordinated satin finish.");
    assert(nearly(brassMaterial?.opacity, 1) && brassMaterial?.transparent === false && !brassMaterial?.map, "Narrow folded brass edges must remain solid, opaque, and free of squeezed texture.");
    assert(patagoniaMap?.isTexture && !patagoniaMap?.isCanvasTexture, "Patagonia slab must use the static high-resolution image texture.");
    assert(patagoniaMap?.userData?.loaded === true && patagoniaMap?.image?.complete === true, "Patagonia image must finish loading before scene validation.");
    assert(patagoniaMap?.image?.naturalWidth === 2464 && patagoniaMap?.image?.naturalHeight === 4096, "Patagonia runtime texture must decode at 2464 by 4096 pixels.");
    assert(JSON.stringify(patagoniaMap?.userData?.masterPixels) === JSON.stringify([2464, 4096]), "Patagonia texture metadata must retain the 4K master dimensions.");
    assert(JSON.stringify(patagoniaMap?.userData?.decodedPixels) === JSON.stringify([2464, 4096]), "Patagonia loader must report the decoded 4K dimensions.");
    assert(JSON.stringify(patagoniaMap?.userData?.physicalSizeInches) === JSON.stringify([77, 128]), "Patagonia texture metadata must retain the physical slab dimensions.");
    assert(patagoniaMap?.userData?.asset === "assets/textures/living-room-fireplace-patagonia-louvre-77x128in-albedo.jpg", "Patagonia texture metadata must retain its stable source path.");
    assert(patagoniaMap?.userData?.nonRepeatingSlab === true, "Patagonia texture must remain a unique non-repeating slab image.");
    assert(patagoniaMap?.colorSpace === "srgb", "Patagonia albedo must use sRGB color space.");
    assert(patagoniaMap?.wrapS === 1001 && patagoniaMap?.wrapT === 1001, "Patagonia texture must clamp to its slab edges.");
    assert(nearly(patagoniaMap?.repeat?.x, 1) && nearly(patagoniaMap?.repeat?.y, 1), "Patagonia texture must map exactly once across the slab.");
    assert(nearly(patagoniaMap?.offset?.x, 0) && nearly(patagoniaMap?.offset?.y, 0) && nearly(patagoniaMap?.rotation, 0), "Patagonia texture must retain its full unrotated portrait crop.");
    assert(patagoniaMap?.generateMipmaps === true && patagoniaMap?.minFilter === 1008 && patagoniaMap?.magFilter === 1006, "Patagonia texture must use trilinear mip filtering and linear magnification.");
    assert(patagoniaMap?.anisotropy >= 8 && patagoniaMap?.anisotropy <= api.renderer.capabilities.getMaxAnisotropy(), "Patagonia texture must use high renderer-supported anisotropy.");
    assert(api.renderer.capabilities.maxTextureSize >= 4096, "Renderer must support the 4K Patagonia master.");
    const frontGroup = patagoniaSlab.geometry.groups.find(({ materialIndex }) => materialIndex === 4);
    assert(frontGroup?.count === 6, "Patagonia slab must retain one complete front-face geometry group.");
    const slabUv = patagoniaSlab.geometry.getAttribute("uv");
    const slabIndex = patagoniaSlab.geometry.index;
    const frontUvs = Array.from({ length: frontGroup.count }, (_, offset) => slabIndex.getX(frontGroup.start + offset))
      .map((vertexIndex) => ({ u: slabUv.getX(vertexIndex), v: slabUv.getY(vertexIndex) }));
    assert(nearly(Math.min(...frontUvs.map(({ u }) => u)), 0) && nearly(Math.max(...frontUvs.map(({ u }) => u)), 1), "Patagonia front UVs must span the full slab width.");
    assert(nearly(Math.min(...frontUvs.map(({ v }) => v)), 0) && nearly(Math.max(...frontUvs.map(({ v }) => v)), 1), "Patagonia front UVs must span the full slab height.");

    [
      { side: "West", expectedX: [-38.5, -38.25], expectedFaceX: -38.5, expectedUvOffset: [0.08, 0.17] },
      { side: "East", expectedX: [38.25, 38.5], expectedFaceX: 38.5, expectedUvOffset: [0.56, 0.61] },
    ].forEach(({ side, expectedX, expectedFaceX, expectedUvOffset }) => {
      const panel = fireplace.getObjectByName(`${side} continuous full-height brass fireplace-column side panel`);
      const patinaFace = fireplace.getObjectByName(`${side} full-height reference-patina brass fireplace-column face`);
      const vertices = meshVerticesInches(panel);
      const uniqueVertices = [...new Map(vertices.map((vertex) => [
        `${vertex.x.toFixed(3)}:${vertex.y.toFixed(3)}:${vertex.z.toFixed(3)}`,
        vertex,
      ])).values()];
      const backVertices = uniqueVertices.filter(({ z }) => nearly(z, 0, 0.01));
      const frontVertices = uniqueVertices.filter(({ z }) => nearly(z, 24, 0.01));
      assert(panel?.isMesh && panel.parent === fireplace, `${side} brass panel must be one direct fireplace child.`);
      assert(panel?.geometry?.index === null && panel.geometry.getAttribute("position")?.count === 36 && uniqueVertices.length === 8, `${side} brass panel must remain one solid flat-shaded sloped prism.`);
      assert(nearly(Math.min(...uniqueVertices.map(({ x }) => x)), expectedX[0], 0.01) && nearly(Math.max(...uniqueVertices.map(({ x }) => x)), expectedX[1], 0.01), `${side} brass panel must nest inside the measured 77-inch column edge without stealing bookcase width.`);
      assert(nearly(Math.min(...uniqueVertices.map(({ y }) => y)), 0, 0.01), `${side} brass panel must begin at the floor.`);
      assert(nearly(Math.min(...uniqueVertices.map(({ z }) => z)), 0, 0.01) && nearly(Math.max(...uniqueVertices.map(({ z }) => z)), 24, 0.01), `${side} brass panel must cover the complete 24-inch column side.`);
      assert(nearly(Math.max(...backVertices.map(({ y }) => y)), 155, 0.01) && nearly(Math.max(...frontVertices.map(({ y }) => y)), 167, 0.01), `${side} brass panel must follow the 155-to-167-inch sloped ceiling profile.`);
      assert(panel.material === brassMaterial, `${side} brass panel must use the shared satin-brass material.`);
      assert(panel.userData?.solidPanel === true && panel.userData?.continuous === true && panel.userData?.seamCount === 0, `${side} brass side cladding must remain one continuous solid panel.`);
      assert(panel.userData?.nestedInsideMeasuredColumnEnvelope === true, `${side} brass panel must preserve the filled bookcase niche beside it.`);
      const patinaVertices = meshVerticesInches(patinaFace);
      const patinaUv = patinaFace?.geometry?.getAttribute?.("uv");
      const patinaU = Array.from({ length: patinaUv?.count ?? 0 }, (_, index) => patinaUv.getX(index));
      const patinaV = Array.from({ length: patinaUv?.count ?? 0 }, (_, index) => patinaUv.getY(index));
      assert(patinaFace?.isMesh && patinaFace.parent === fireplace && patinaFace.material === referencePatinaMaterial && patinaFace.geometry?.index?.count === 6 && patinaUv?.count === 4, `${side} column side must add one UV-mapped reference-patina face over its solid brass panel.`);
      assert(patinaVertices.every(({ x }) => nearly(x, expectedFaceX, 0.01)) && nearly(Math.min(...patinaVertices.map(({ y }) => y)), 0, 0.01) && nearly(Math.max(...patinaVertices.map(({ y }) => y)), 167, 0.01), `${side} mapped patina must remain coplanar with the measured outer side and reach the sloped 167-inch front top.`);
      assert(nearly(Math.min(...patinaVertices.map(({ z }) => z)), 0, 0.01) && nearly(Math.max(...patinaVertices.map(({ z }) => z)), 24, 0.01), `${side} mapped patina must cover the complete 24-inch column depth.`);
      assert(nearly(Math.min(...patinaU), expectedUvOffset[0]) && nearly(Math.max(...patinaU) - Math.min(...patinaU), 24 / 154) && nearly(Math.min(...patinaV), expectedUvOffset[1]) && nearly(Math.max(...patinaV) - Math.min(...patinaV), 167 / 78), `${side} patina UVs must preserve the larger, fainter front-sheet field over the sloped side.`);
      assert(JSON.stringify(patinaFace.userData?.physicalUvScaleInches) === JSON.stringify([154, 78]) && JSON.stringify(patinaFace.userData?.uvOffset) === JSON.stringify(expectedUvOffset) && patinaFace.userData?.overlaysSolidBrassPanel === true && patinaFace.userData?.sourceTextureAsset === "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png", `${side} patina face must publish its doubled physical mapping and distinct offset metadata.`);
    });

    [
      { side: "West", expectedX: [-38.75, -38.5] },
      { side: "East", expectedX: [38.5, 38.75] },
    ].forEach(({ side, expectedX }) => {
      const reveal = fireplace.getObjectByName(`${side} thin brass reveal beside Patagonia stone`);
      const revealBoundsX = boxBoundsXInches(reveal);
      const revealBoundsY = boxBoundsYInches(reveal);
      const revealBoundsZ = boxBoundsZInches(reveal);
      assert(reveal?.isMesh && reveal.parent === fireplace && reveal.material === brassMaterial, `${side} stone edge must carry one visible solid-brass return.`);
      assert(nearly(revealBoundsX.min, expectedX[0]) && nearly(revealBoundsX.max, expectedX[1]), `${side} brass return must form a quarter-inch reveal outside the unchanged 77-inch stone.`);
      assert(nearly(revealBoundsY.min, 39) && nearly(revealBoundsY.max, 167), `${side} brass return must run the full stone height.`);
      assert(nearly(revealBoundsZ.min, 24) && nearly(revealBoundsZ.max, 26), `${side} brass return must cover the stone's complete two-inch projection.`);
      assert(reveal.userData?.solidBrass === true && reveal.userData?.visibleFrontReveal === true && reveal.userData?.clearsBookcaseCounters === true, `${side} brass return metadata must preserve the visible collision-free detail.`);
    });

    const ceiling = root.getObjectByName("Truncated vaulted ceiling and recessed lights");
    const flatCenter = ceiling?.getObjectByName("Horizontal flat section at center of vault");
    assert(ceiling?.isGroup, "Living-room shell is missing the truncated vaulted ceiling group.");
    const ceilingMaterial = api.room.materials.ceiling;
    const ceilingFinishMeshes = [];
    ceiling.traverse((object) => {
      if (object?.isMesh && object.material === ceilingMaterial) ceilingFinishMeshes.push(object);
    });
    assert(ceilingMaterial === ceilingLimewashMaterial
      && ceilingMaterial !== limewashMaterial
      && ceilingMaterial?.isMeshStandardMaterial
      && ceilingMaterial?.name === "Light warm hand-brushed limewash ceiling"
      && ceilingMaterial?.color?.getHex() === 0xffffff
      && nearly(ceilingMaterial?.roughness, 0.97)
      && nearly(ceilingMaterial?.metalness, 0)
      && ceilingMaterial?.side === DoubleSide
      && ceilingMaterial?.map === ceilingLimewashMap,
    "The vaulted ceiling must use its separate color-matched, fully matte limewash material.");
    assert(ceilingMaterial?.userData?.finish === "matte mineral limewash sharing the wall brush-stroke field"
      && ceilingMaterial?.userData?.textureAsset === expectedCeilingLimewashAsset
      && JSON.stringify(ceilingMaterial?.userData?.texturePixels) === JSON.stringify(expectedCeilingLimewashPixels)
      && JSON.stringify(ceilingMaterial?.userData?.physicalTextureSampleInches) === JSON.stringify(expectedLimewashSampleInches)
      && JSON.stringify(ceilingMaterial?.userData?.sourcePanelInches) === JSON.stringify(expectedLimewashSourcePanelInches)
      && ceilingMaterial?.userData?.legacySolidColorHex === expectedCeilingLimewashAverage
      && ceilingMaterial?.userData?.targetAverageSrgb === expectedCeilingLimewashAverage
      && ceilingMaterial?.userData?.bakedAlbedoPreservesLegacyCeilingColor === true
      && ceilingMaterial?.userData?.materialTintHex === "#ffffff"
      && ceilingMaterial?.userData?.generatedFromUserStrokeReference === true
      && ceilingMaterial?.userData?.sameStrokeFieldAsWalls === true
      && ceilingMaterial?.userData?.broadFeatheredOverlappingBrushPasses === true
      && ceilingMaterial?.userData?.largerSmudgierStrokeField === true
      && JSON.stringify(ceilingMaterial?.userData?.broadGestureScaleInches) === JSON.stringify([12, 28])
      && ceilingMaterial?.userData?.highFrequencyGrainSuppressed === true
      && ceilingMaterial?.userData?.physicalPatternScaleMultiplier === 2
      && ceilingMaterial?.userData?.surfaceDistanceRegisteredUvs === true
      && ceilingMaterial?.userData?.continuousAcrossSlopesAndFlatCenter === true,
    "Ceiling-limewash metadata must preserve #bcb3a6 and apply the supplied two-foot stroke source as a four-foot installed field.");
    assert(ceilingLimewashMap?.isTexture && !ceilingLimewashMap?.isCanvasTexture
      && ceilingLimewashMap?.name === "Reference-stroke light-warm limewash ceiling albedo"
      && ceilingLimewashMap?.userData?.asset === expectedCeilingLimewashAsset,
    "The ceiling must use its separately color-calibrated reference-stroke raster albedo.");
    assert(ceilingLimewashMap?.userData?.loaded === true
      && ceilingLimewashMap?.image?.complete === true
      && ceilingLimewashMap?.image?.naturalWidth === expectedCeilingLimewashPixels[0]
      && ceilingLimewashMap?.image?.naturalHeight === expectedCeilingLimewashPixels[1]
      && JSON.stringify(ceilingLimewashMap?.userData?.decodedPixels) === JSON.stringify(expectedCeilingLimewashPixels)
      && JSON.stringify(ceilingLimewashMap?.userData?.masterPixels) === JSON.stringify(expectedCeilingLimewashPixels),
    "Ceiling limewash must decode at its native 1254-square resolution before validation.");
    assert(ceilingLimewashMap?.colorSpace === SRGBColorSpace
      && ceilingLimewashMap?.wrapS === RepeatWrapping
      && ceilingLimewashMap?.wrapT === RepeatWrapping
      && nearly(ceilingLimewashMap?.repeat?.x, 1)
      && nearly(ceilingLimewashMap?.repeat?.y, 1)
      && nearly(ceilingLimewashMap?.offset?.x, 0)
      && nearly(ceilingLimewashMap?.offset?.y, 0)
      && nearly(ceilingLimewashMap?.rotation, 0)
      && ceilingLimewashMap?.generateMipmaps === true
      && ceilingLimewashMap?.minFilter === LinearMipmapLinearFilter
      && ceilingLimewashMap?.magFilter === LinearFilter
      && ceilingLimewashMap?.anisotropy >= 8
      && ceilingLimewashMap?.anisotropy <= api.renderer.capabilities.getMaxAnisotropy()
      && ceilingLimewashMap?.userData?.appliedAnisotropy === ceilingLimewashMap?.anisotropy,
    "Ceiling limewash must retain untransformed sRGB repeat wrapping, mipmapped linear filtering, and high anisotropy.");
    assert(JSON.stringify(ceilingLimewashMap?.userData?.physicalSampleInches) === JSON.stringify(expectedLimewashSampleInches)
      && JSON.stringify(ceilingLimewashMap?.userData?.sourcePanelInches) === JSON.stringify(expectedLimewashSourcePanelInches)
      && ceilingLimewashMap?.userData?.targetAverageSrgb === expectedCeilingLimewashAverage
      && ceilingLimewashMap?.userData?.measuredAverageSrgb === expectedCeilingLimewashAverage
      && ceilingLimewashMap?.userData?.generatedFromUserStrokeReference === true
      && ceilingLimewashMap?.userData?.derivedFromSharedLimewashStrokeField === expectedLimewashAsset
      && ceilingLimewashMap?.userData?.referenceUsedForStrokePatternOnly === true
      && ceilingLimewashMap?.userData?.broadFeatheredOverlappingBrushPasses === true
      && ceilingLimewashMap?.userData?.sourceStrokeAsset === expectedLimewashStrokeSource
      && ceilingLimewashMap?.userData?.largerSmudgierStrokeField === true
      && JSON.stringify(ceilingLimewashMap?.userData?.broadGestureScaleInches) === JSON.stringify([12, 28])
      && ceilingLimewashMap?.userData?.highFrequencyGrainSuppressed === true
      && ceilingLimewashMap?.userData?.softeningRadiusPixels === 12
      && ceilingLimewashMap?.userData?.physicalPatternScaleMultiplier === 2
      && ceilingLimewashMap?.userData?.seamlessTile === true
      && ceilingLimewashMap?.userData?.surfaceDistanceRegisteredUvs === true,
    "Ceiling texture metadata must distinguish the 24-inch source panel from its 48-inch installed field while preserving color and stroke registration.");

    const ceilingLimewashCanvas = document.createElement("canvas");
    ceilingLimewashCanvas.width = ceilingLimewashMap.image.naturalWidth;
    ceilingLimewashCanvas.height = ceilingLimewashMap.image.naturalHeight;
    const ceilingLimewashContext = ceilingLimewashCanvas.getContext("2d", { willReadFrequently: true });
    ceilingLimewashContext.drawImage(ceilingLimewashMap.image, 0, 0);
    const ceilingLimewashPixels = ceilingLimewashContext.getImageData(
      0,
      0,
      ceilingLimewashCanvas.width,
      ceilingLimewashCanvas.height,
    ).data;
    const ceilingLimewashChannelTotals = [0, 0, 0];
    for (let pixel = 0; pixel < ceilingLimewashPixels.length; pixel += 4) {
      ceilingLimewashChannelTotals[0] += ceilingLimewashPixels[pixel];
      ceilingLimewashChannelTotals[1] += ceilingLimewashPixels[pixel + 1];
      ceilingLimewashChannelTotals[2] += ceilingLimewashPixels[pixel + 2];
    }
    const ceilingLimewashPixelCount = ceilingLimewashPixels.length / 4;
    const ceilingLimewashMeanRgb = ceilingLimewashChannelTotals.map(
      (total) => Math.round(total / ceilingLimewashPixelCount),
    );
    const ceilingLimewashMeanHex = `#${ceilingLimewashMeanRgb
      .map((channel) => channel.toString(16).padStart(2, "0"))
      .join("")}`;
    assert(ceilingLimewashMeanHex === expectedCeilingLimewashAverage,
      `Ceiling-limewash albedo mean must preserve ${expectedCeilingLimewashAverage}; received ${ceilingLimewashMeanHex}.`);

    const expectedCeilingFinishMeshNames = [
      "North sloped ceiling plane",
      "South sloped ceiling plane",
      "Horizontal flat section at center of vault",
      "North flat-ceiling transition feather",
      "South flat-ceiling transition feather",
    ];
    assert(ceilingFinishMeshes.length === 5
      && expectedCeilingFinishMeshNames.every((name) => ceilingFinishMeshes.some((mesh) => mesh.name === name))
      && !ceiling.children.some((object) => object?.material === limewashMaterial),
    `Exactly the five vaulted-ceiling surfaces must use the dedicated ceiling limewash; received: ${ceilingFinishMeshes.map(({ name }) => name).join(", ")}`);
    ceilingFinishMeshes.forEach((mesh) => {
      const position = mesh.geometry?.getAttribute?.("position");
      const uv = mesh.geometry?.getAttribute?.("uv");
      assert(position?.count > 0 && uv?.count === position.count,
        `${mesh.name} must carry one developed-vault limewash UV for every vertex.`);
      assert(mesh.userData?.limewashFinish === true
        && mesh.userData?.ceilingLimewash === true
        && mesh.userData?.surfaceDistanceRegisteredUvs === true
        && mesh.userData?.developedVaultUvs === true
        && mesh.userData?.continuousAcrossVaultBreaks === true
        && JSON.stringify(mesh.userData?.physicalTextureSampleInches) === JSON.stringify(expectedLimewashSampleInches)
        && mesh.userData?.limewashTextureAsset === expectedCeilingLimewashAsset,
      `${mesh.name} must publish the ceiling-limewash asset, developed mapping, continuity, and 48-inch installed scale.`);
    });
    assert(ceilingMaterial?.userData?.surfaceMappedMeshCount === 5
      && ceiling?.userData?.limewashFinish === true
      && ceiling?.userData?.limewashMappedMeshCount === 5
      && JSON.stringify(ceiling?.userData?.physicalTextureSampleInches) === JSON.stringify(expectedLimewashSampleInches)
      && ceiling?.userData?.developedVaultUvs === true
      && ceiling?.userData?.continuousAcrossSlopesAndFlatCenter === true
      && ceiling?.userData?.targetAverageSrgb === expectedCeilingLimewashAverage,
    "Ceiling group and material metadata must publish the five-surface developed-vault limewash contract.");

    const slopeLengthPerRun = Math.hypot(1, expectedSlopeRisePerRun);
    const flatHalf = dimensions.flatCeilingWidth / 2;
    const ceilingSampleWidthFeet = expectedLimewashSampleInches[0] / 12;
    const ceilingSampleHeightFeet = expectedLimewashSampleInches[1] / 12;
    const expectedDevelopedV = (name, worldZ) => {
      if (name === "North sloped ceiling plane") {
        return (-flatHalf + (worldZ + flatHalf) * slopeLengthPerRun) / ceilingSampleHeightFeet;
      }
      if (name === "South sloped ceiling plane") {
        return (flatHalf + (worldZ - flatHalf) * slopeLengthPerRun) / ceilingSampleHeightFeet;
      }
      const absoluteZ = Math.abs(worldZ);
      const distance = absoluteZ <= flatHalf
        ? absoluteZ
        : flatHalf + (absoluteZ - flatHalf) * slopeLengthPerRun;
      return (worldZ < 0 ? -distance : distance) / ceilingSampleHeightFeet;
    };
    ceilingFinishMeshes.forEach((mesh) => {
      mesh.updateWorldMatrix(true, false);
      const position = mesh.geometry.getAttribute("position");
      const uv = mesh.geometry.getAttribute("uv");
      const worldPosition = new Vector3();
      for (let vertex = 0; vertex < position.count; vertex += 1) {
        worldPosition.fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld);
        assert(nearly(uv.getX(vertex), worldPosition.x / ceilingSampleWidthFeet, 0.0001)
          && nearly(uv.getY(vertex), expectedDevelopedV(mesh.name, worldPosition.z), 0.0001),
        `${mesh.name} UV ${vertex} must follow the non-mirrored installed-scale developed-vault coordinate field.`);
      }
    });
    const northSlope = ceiling.getObjectByName("North sloped ceiling plane");
    const southSlope = ceiling.getObjectByName("South sloped ceiling plane");
    [northSlope, southSlope].forEach((mesh) => {
      const uv = mesh.geometry.getAttribute("uv");
      const uValues = Array.from({ length: uv.count }, (_, vertex) => uv.getX(vertex));
      const vValues = Array.from({ length: uv.count }, (_, vertex) => uv.getY(vertex));
      const uSpan = Math.max(...uValues) - Math.min(...uValues);
      const vSpan = Math.max(...vValues) - Math.min(...vValues);
      assert(nearly(uSpan * ceilingSampleWidthFeet, mesh.geometry.parameters.width, 0.0001)
        && nearly(vSpan * ceilingSampleHeightFeet, mesh.geometry.parameters.height, 0.0001),
      `${mesh.name} must map one UV unit to the configured physical field along both true surface axes.`);
      mesh.updateWorldMatrix(true, false);
      const position = mesh.geometry.getAttribute("position");
      const pairs = Array.from({ length: position.count }, (_, vertex) => {
        const worldPosition = new Vector3().fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld);
        return [worldPosition.z, uv.getY(vertex)];
      }).sort(([zA], [zB]) => zA - zB);
      for (let index = 1; index < pairs.length; index += 1) {
        assert(pairs[index][1] + 0.0001 >= pairs[index - 1][1],
          `${mesh.name} texture phase must increase from north to south without mirroring.`);
      }
    });
    const phaseAtWorldZ = (mesh, worldZ) => {
      mesh.updateWorldMatrix(true, false);
      const position = mesh.geometry.getAttribute("position");
      const uv = mesh.geometry.getAttribute("uv");
      const pointsByZ = new Map();
      for (let vertex = 0; vertex < position.count; vertex += 1) {
        const point = new Vector3().fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld);
        pointsByZ.set(point.z.toFixed(6), { z: point.z, v: uv.getY(vertex) });
      }
      const points = [...pointsByZ.values()].sort((a, b) => a.z - b.z);
      const first = points[0];
      const last = points.at(-1);
      const ratio = (worldZ - first.z) / (last.z - first.z);
      return first.v + (last.v - first.v) * ratio;
    };
    const northVaultBreakPhase = -flatHalf / ceilingSampleHeightFeet;
    const southVaultBreakPhase = flatHalf / ceilingSampleHeightFeet;
    assert(nearly(phaseAtWorldZ(northSlope, -flatHalf), northVaultBreakPhase, 0.0001)
      && nearly(phaseAtWorldZ(southSlope, flatHalf), southVaultBreakPhase, 0.0001),
    "Developed limewash phase must meet the flat ceiling continuously at scale-derived north and south break coordinates.");
    assert(nearly(ceiling?.userData?.slopeRisePerRun, expectedSlopeRisePerRun), "Ceiling group must publish the 12/24 slope.");
    assert(nearly(ceiling?.userData?.slopeAngleDegrees, expectedSlopeAngleDegrees), "Ceiling group must publish the slope angle.");
    assert(flatCenter?.isMesh, "Living-room vault is missing its horizontal flat center object.");
    assert(nearly(flatCenter?.rotation?.x, -Math.PI / 2), "The flat center ceiling object must remain horizontal.");
    assert(
      nearly(flatCenter?.geometry?.parameters?.height, dimensions.flatCeilingWidth + 0.08),
      "The flat center ceiling geometry must span the measured center width.",
    );
    ["North", "South"].forEach((side) => {
      assert(
        ceiling.getObjectByName(`${side} sloped ceiling plane`)?.isMesh,
        `Living-room vault is missing its ${side.toLowerCase()} angled ceiling plane.`,
      );
    });

    const chimney = fireplace.getObjectByName("Measured 77-inch centered fireplace chimney breast");
    const chimneyPosition = chimney?.geometry?.getAttribute("position");
    const chimneyNormals = chimney?.geometry?.getAttribute("normal");
    assert(chimney?.isMesh && chimney?.geometry?.index === null && chimneyPosition?.count === 30, "Measured chimney breast must retain its flat-shaded sloped-prism shell with the front face opened for the firebox.");
    const expandedChimneyVertices = Array.from({ length: chimneyPosition.count }, (_, index) => ({
      x: chimneyPosition.getX(index) * 12,
      y: chimneyPosition.getY(index) * 12,
      z: chimneyPosition.getZ(index) * 12,
    }));
    const uniqueChimneyVertices = new Map();
    expandedChimneyVertices.forEach((vertex) => {
      uniqueChimneyVertices.set(`${vertex.x.toFixed(3)}:${vertex.y.toFixed(3)}:${vertex.z.toFixed(3)}`, vertex);
    });
    const chimneyVertices = [...uniqueChimneyVertices.values()];
    assert(chimneyVertices.length === 8, "Measured chimney breast must retain eight unique survey vertices.");
    for (let index = 0; index < chimneyNormals.count; index += 3) {
      const normal = [chimneyNormals.getX(index), chimneyNormals.getY(index), chimneyNormals.getZ(index)];
      [index + 1, index + 2].forEach((vertexIndex) => {
        assert(
          nearly(chimneyNormals.getX(vertexIndex), normal[0])
            && nearly(chimneyNormals.getY(vertexIndex), normal[1])
            && nearly(chimneyNormals.getZ(vertexIndex), normal[2]),
          "Each chimney triangle must use one flat face normal without a diagonal shading seam.",
        );
      });
    }
    const chimneyWidth = Math.max(...chimneyVertices.map(({ x }) => x)) - Math.min(...chimneyVertices.map(({ x }) => x));
    const chimneyDepth = Math.max(...chimneyVertices.map(({ z }) => z)) - Math.min(...chimneyVertices.map(({ z }) => z));
    const backVertices = chimneyVertices.filter(({ z }) => nearly(z, 0, 0.01));
    const frontVertices = chimneyVertices.filter(({ z }) => nearly(z, 24, 0.01));
    const chimneyBackHeight = Math.max(...backVertices.map(({ y }) => y));
    const chimneyFrontHeight = Math.max(...frontVertices.map(({ y }) => y));
    assert(backVertices.length === 4 && frontVertices.length === 4, "Chimney geometry must retain four back and four front vertices.");
    assert(nearly(chimneyWidth, 77, 0.01), `Chimney geometry width is ${chimneyWidth.toFixed(3)} inches instead of 77.`);
    assert(nearly(chimneyDepth, 24, 0.01), `Chimney geometry depth is ${chimneyDepth.toFixed(3)} inches instead of 24.`);
    assert(nearly(chimneyFrontHeight, 167, 0.01), `Chimney front vertices reach ${chimneyFrontHeight.toFixed(3)} inches instead of 167.`);
    assert(nearly(chimneyBackHeight, 155, 0.01), `Chimney back vertices reach ${chimneyBackHeight.toFixed(3)} inches instead of 155.`);
    assert(nearly(chimneyFrontHeight - chimneyBackHeight, 12, 0.01), "Chimney vertices must encode a 12-inch front-to-back fall.");
    assert(nearly((chimneyFrontHeight - chimneyBackHeight) / chimneyDepth, expectedSlopeRisePerRun, 0.001), "Chimney vertices must encode the 12/24 slope.");
    const perforatedChimneyFront = fireplace.getObjectByName("Chimney plaster front with true linear-firebox opening");
    assert(perforatedChimneyFront?.isMesh && perforatedChimneyFront?.geometry?.parameters?.shapes?.holes?.length === 1, "Chimney front must contain one true firebox opening rather than a surface-mounted black panel.");
    assert(JSON.stringify(perforatedChimneyFront?.userData?.openingInches) === JSON.stringify({ left: -30, right: 30, bottom: 12, top: 30 }), "Chimney-front opening must match the exact 60-by-18-inch firebox aperture.");

    const windowDimensions = dimensions?.archedWindow;
    const archedWindow = namedGroups["Arched window assembly — west wall"];
    const windowSchedule = {
      width: windowDimensions?.width * 12,
      sill: windowDimensions?.sill * 12,
      divider: windowDimensions?.lowerTransom * 12,
      spring: windowDimensions?.spring * 12,
      rise: windowDimensions?.rise * 12,
      apex: (windowDimensions?.spring + windowDimensions?.rise) * 12,
    };
    assert(nearly(windowSchedule.width, 136.8), "Arched-window aperture must retain its photo-calibrated 136.8-inch width.");
    assert(nearly(windowSchedule.sill, 36), "Arched-window sill must remain 36 inches above the floor.");
    assert(nearly(windowSchedule.divider, 108), "Arched-window lower-to-clerestory divider must remain at 108 inches.");
    assert(nearly(windowSchedule.spring, 144), "Arched-window curve must spring at 144 inches.");
    assert(nearly(windowSchedule.rise, 45), "Arched-window ellipse must retain its 45-inch rise.");
    assert(nearly(windowSchedule.apex, 189), "Arched-window aperture must reach a 189-inch apex.");
    assert(nearly(archedWindow?.userData?.widthInches, 136.8), "Arched-window metadata must report its 136.8-inch aperture.");
    assert(nearly(archedWindow?.userData?.sillHeightInches, 36), "Arched-window metadata must report its 36-inch sill.");
    assert(nearly(archedWindow?.userData?.lowerTransomHeightInches, 108), "Arched-window metadata must report its 108-inch divider.");
    assert(nearly(archedWindow?.userData?.archSpringHeightInches, 144), "Arched-window metadata must report its 144-inch spring.");
    assert(nearly(archedWindow?.userData?.apexHeightInches, 189), "Arched-window metadata must report its 189-inch aperture apex.");
    assert(nearly(archedWindow?.userData?.finishedCasingWidthInches, 144.96), "Arched-window casing must remain approximately 145 inches wide.");
    assert(nearly(archedWindow?.userData?.finishedCasingBottomHeightInches, 33.24), "Arched-window casing must begin at 33.24 inches.");
    assert(nearly(archedWindow?.userData?.finishedCasingApexHeightInches, 192), "Arched-window casing must finish at a 192-inch apex.");
    assert(archedWindow?.userData?.verticalBays === 4, "Arched window must retain four aligned vertical bays.");

    const windowGlazing = archedWindow.getObjectByName("Arched window glazing");
    windowGlazing?.geometry?.computeBoundingBox();
    const windowBounds = windowGlazing?.geometry?.boundingBox;
    assert(windowGlazing?.isMesh && windowBounds, "Arched-window glazing geometry is missing.");
    assert(nearly((windowBounds.max.x - windowBounds.min.x) * 12, 136.8, 0.02), "Arched-window glazing geometry must be 136.8 inches wide.");
    assert(nearly(windowBounds.min.y * 12, 36, 0.02), "Arched-window glazing geometry must begin at the 36-inch sill.");
    assert(nearly(windowBounds.max.y * 12, 189, 0.02), "Arched-window glazing geometry must reach the 189-inch apex.");
    const windowDivider = archedWindow.getObjectByName("Arched window lower-to-clerestory transom");
    assert(nearly(windowDivider?.position?.y * 12, 108), "Arched-window horizontal divider must be centered at 108 inches.");
    assert(nearly(boxHeightInches(windowDivider), 6.96), "Arched-window horizontal divider must retain its substantial 6.96-inch face.");
    assert(nearly(boxWidthInches(windowDivider), 136.8), "Arched-window horizontal divider must span the full aperture.");
    const windowMullionCenters = [-34.2, 0, 34.2];
    const windowMullionTops = [];
    windowMullionCenters.forEach((expectedX, index) => {
      const lowerMullion = archedWindow.getObjectByName(`Arched window lower mullion ${index + 1}`);
      const upperMullion = archedWindow.getObjectByName(`Arched window upper aligned mullion ${index + 1}`);
      const lowerBounds = boxBoundsYInches(lowerMullion);
      const upperBounds = boxBoundsYInches(upperMullion);
      const expectedTop = 144 + 45 * Math.sqrt(1 - (expectedX / 68.4) ** 2);
      assert(nearly(lowerMullion?.position?.x * 12, expectedX), `Arched-window lower mullion ${index + 1} must preserve four equal bays.`);
      assert(nearly(upperMullion?.position?.x * 12, expectedX), `Arched-window upper mullion ${index + 1} must align with its lower mullion.`);
      assert(nearly(boxWidthInches(lowerMullion), 4.56), `Arched-window lower mullion ${index + 1} must retain its 4.56-inch face.`);
      assert(nearly(boxWidthInches(upperMullion), 4.56), `Arched-window upper mullion ${index + 1} must retain its 4.56-inch face.`);
      assert(nearly(lowerBounds.min, 36) && nearly(lowerBounds.max, 108), `Arched-window lower mullion ${index + 1} must run from sill to divider.`);
      assert(nearly(upperBounds.min, 108) && nearly(upperBounds.max, expectedTop, 0.01), `Arched-window upper mullion ${index + 1} must run from divider to the ellipse.`);
      windowMullionTops.push(upperBounds.max);
    });
    const windowSill = archedWindow.getObjectByName("Arched window sill");
    assert(nearly(boxWidthInches(windowSill), 144.96), "Arched-window sill must align to the approximately 145-inch casing envelope.");
    const windowPlanMarker = root.getObjectByName("Plan arched-window marker");
    assert(nearly(boxDepthInches(windowPlanMarker), 136.8), "Plan marker must retain the arched window's 136.8-inch aperture.");

    const frenchDoorDimensions = dimensions?.frenchDoors;
    const frenchDoors = namedGroups["French door assembly — south wall"];
    assert(nearly(frenchDoorDimensions?.width * 12, 120), "French-door opening must remain 120 inches wide.");
    assert(nearly(frenchDoorDimensions?.height * 12, 120), "French-door opening must remain 120 inches high.");
    assert(nearly(frenchDoorDimensions?.leafHeight * 12, 96), "French-door leaves must remain 96 inches high.");
    assert(nearly(frenchDoorDimensions?.transomHeight * 12, 24), "French-door transom zone must remain 24 inches high.");
    assert(nearly((frenchDoorDimensions?.leafHeight + frenchDoorDimensions?.transomHeight) * 12, 120), "French-door leaves and transom must fill the complete opening height.");
    assert(frenchDoors?.userData?.leafCount === 4 && frenchDoors?.userData?.lowerLights === 4, "French doors must retain four equal lower leaves.");
    assert(frenchDoors?.userData?.louverCount === 136, "French doors must retain 34 louvers per leaf, 136 total.");
    assert(frenchDoors?.userData?.hasContinuousTransom === true, "French doors must retain one continuous undivided transom.");
    assert(nearly(frenchDoors?.userData?.openingWidthInches, 120) && nearly(frenchDoors?.userData?.openingHeightInches, 120), "French-door metadata must report the 120-by-120-inch opening.");
    assert(nearly(frenchDoors?.userData?.finishedCasingWidthInches, 125.04), "French-door casing must finish at 125.04 inches wide.");
    assert(nearly(frenchDoors?.userData?.finishedCasingHeightInches, 125.04), "French-door casing must finish at 125.04 inches high.");

    const doorLeafCenters = [-45, -15, 15, 45];
    doorLeafCenters.forEach((expectedX, index) => {
      const light = frenchDoors.getObjectByName(`French door lower glazed light ${index + 1}`);
      assert(light?.isMesh, `French-door lower light ${index + 1} is missing.`);
      assert(nearly(light?.position?.x * 12, expectedX), `French-door lower light ${index + 1} must preserve four equal 30-inch bays.`);
      assert(nearly(boxWidthInches(light), 27.6), `French-door lower light ${index + 1} must retain its inset glazing width.`);
    });
    const doorMullionCenters = [-30, 0, 30];
    doorMullionCenters.forEach((expectedX, index) => {
      const mullion = frenchDoors.getObjectByName(`French door vertical mullion ${index + 1}`);
      const bounds = boxBoundsYInches(mullion);
      assert(mullion?.isMesh && nearly(mullion?.position?.x * 12, expectedX), `French-door mullion ${index + 1} must divide the four equal leaves.`);
      assert(nearly(bounds.min, 0) && nearly(bounds.max, 96), `French-door mullion ${index + 1} must stop below the continuous transom.`);
    });
    const doorTransom = frenchDoors.getObjectByName("French door continuous transom glass");
    const doorTransomBounds = boxBoundsYInches(doorTransom);
    const continuousTransoms = frenchDoors.children.filter((object) => object.name === "French door continuous transom glass");
    assert(continuousTransoms.length === 1 && doorTransom?.isMesh, "French doors must contain exactly one continuous transom pane.");
    assert(nearly(doorTransomBounds.min, 97.08) && nearly(doorTransomBounds.max, 118.92), "French-door transom glass must stay within the 24-inch transom zone.");
    assert(nearly(boxHeightInches(doorTransom) / 96, 0.2275), "French-door clear transom height must remain proportionate to the leaves.");
    const louvers = frenchDoors.getObjectByName("Four French door shutter panels with 136 angled louvers");
    assert(louvers?.isInstancedMesh && louvers.count === 136, "French doors must retain all 136 modeled shutter louvers.");
    const doorThreshold = frenchDoors.getObjectByName("French door threshold");
    const doorHead = frenchDoors.getObjectByName("French door head casing");
    const doorWestJamb = frenchDoors.getObjectByName("French door west jamb");
    const thresholdBounds = boxBoundsYInches(doorThreshold);
    const headBounds = boxBoundsYInches(doorHead);
    assert(nearly(boxWidthInches(doorThreshold), 125.04), "French-door threshold must align with the finished casing width.");
    assert(nearly(thresholdBounds.min, 0) && nearly(thresholdBounds.max, 1), "French-door threshold must remain one inch high.");
    assert(nearly(headBounds.min, 120) && nearly(headBounds.max, 125.04), "French-door head casing must sit above the 120-inch opening.");
    assert(nearly(boxHeightInches(doorWestJamb), 125.04), "French-door side casing must reach the finished 125.04-inch height.");
    const westSouthReturn = root.getObjectByName("West south-wall return");
    const southLintel = root.getObjectByName("South lintel above French doors");
    assert(nearly(boxWidthInches(westSouthReturn), 48), "Each south-wall return must preserve the centered 120-inch door opening.");
    assert(nearly(boxHeightInches(southLintel), 35), "South-wall lintel must fill the 35 inches between the door opening and eave.");
    assert(nearly(boxBoundsYInches(southLintel).min, 120), "South-wall lintel must begin at the 120-inch door head.");
    const doorPlanMarker = root.getObjectByName("Plan French-door marker");
    assert(nearly(boxWidthInches(doorPlanMarker), 120), "Plan marker must retain the 120-inch French-door opening.");

    const bookcaseMaterial = api.room.materials.builtIn;
    const horizontalBookcaseMaterial = api.room.materials.builtInHorizontal;
    const bookcaseBackMaterial = api.room.materials.shelfBack;
    const eastBurlShelfMaterial = api.room.materials.eastBurlShelf;
    const bookcaseHardwareMaterial = api.room.materials.cabinetHardware;
    const westBookcaseHardwareMaterial = api.room.materials.westBookcaseHardware;
    const bookcaseWoodMap = bookcaseMaterial?.map;
    const horizontalBookcaseWoodMap = horizontalBookcaseMaterial?.map;
    assert(bookcaseMaterial?.isMeshPhysicalMaterial, "Bookcases must use the kitchen's physical grey-walnut material.");
    assert(bookcaseMaterial?.name === "Kitchen-matched light grey-brown walnut built-ins", "Bookcases must identify the kitchen-matched grey walnut finish.");
    assert(bookcaseMaterial?.color?.getHex() === 0xb3b6b8, "Bookcases must retain the kitchen grey-walnut color multiplier.");
    assert(nearly(bookcaseMaterial?.roughness, 0.61) && nearly(bookcaseMaterial?.metalness, 0), "Bookcases must retain the kitchen grey-walnut roughness and nonmetallic response.");
    assert(nearly(bookcaseMaterial?.clearcoat, 0.018) && nearly(bookcaseMaterial?.clearcoatRoughness, 0.82) && nearly(bookcaseMaterial?.envMapIntensity, 0.47), "Bookcases must retain the kitchen grey-walnut clearcoat response.");
    assert(bookcaseMaterial?.userData?.textureAsset === "assets/textures/walnut-wall-cabinet-light.png", "Bookcase material metadata must reference the exact kitchen grey-walnut asset.");
    assert(bookcaseBackMaterial === bookcaseMaterial, "The retained generic shelf-back and door-panel material must remain the selected light kitchen walnut.");
    assert(bookcaseWoodMap?.isTexture && !bookcaseWoodMap?.isCanvasTexture, "Bookcases must replace the procedural maple with the kitchen's raster walnut texture.");
    assert(bookcaseWoodMap?.name === "Reference light grey-brown walnut albedo", "Bookcase texture must retain the kitchen's canonical grey-brown walnut name.");
    assert(bookcaseWoodMap?.userData?.asset === "assets/textures/walnut-wall-cabinet-light.png" && bookcaseWoodMap?.userData?.sourceRoom === "kitchen", "Bookcase texture metadata must retain its kitchen source.");
    assert(bookcaseWoodMap?.userData?.loaded === true && bookcaseWoodMap?.image?.complete === true, "Kitchen grey-walnut texture must finish loading before validation.");
    assert(bookcaseWoodMap?.image?.naturalWidth === 1254 && bookcaseWoodMap?.image?.naturalHeight === 1254, "Kitchen grey-walnut texture must decode at its native 1254-square resolution.");
    assert(JSON.stringify(bookcaseWoodMap?.userData?.masterPixels) === JSON.stringify([1254, 1254]), "Kitchen grey-walnut metadata must retain its native resolution.");
    assert(bookcaseWoodMap?.colorSpace === "srgb" && bookcaseWoodMap?.wrapS === 1000 && bookcaseWoodMap?.wrapT === 1000, "Kitchen grey-walnut texture must retain sRGB repeat wrapping.");
    assert(nearly(bookcaseWoodMap?.repeat?.x, 1) && nearly(bookcaseWoodMap?.repeat?.y, 1), "Kitchen grey-walnut texture must retain the kitchen's one-by-one mapping.");
    assert(bookcaseWoodMap?.generateMipmaps === true && bookcaseWoodMap?.minFilter === 1008 && bookcaseWoodMap?.magFilter === 1006, "Kitchen grey-walnut texture must retain trilinear mip filtering.");
    assert(bookcaseWoodMap?.anisotropy >= 8 && bookcaseWoodMap?.anisotropy <= api.renderer.capabilities.getMaxAnisotropy(), "Kitchen grey-walnut texture must use high renderer-supported anisotropy.");

    const eastBurlShelfMap = eastBurlShelfMaterial?.map;
    assert(eastBurlShelfMaterial?.isMeshPhysicalMaterial
      && eastBurlShelfMaterial !== bookcaseMaterial
      && eastBurlShelfMaterial !== horizontalBookcaseMaterial
      && eastBurlShelfMaterial !== bookcaseBackMaterial,
    "The East feature millwork must share its own physical burl material, separate from every selected-light-walnut material.");
    assert(eastBurlShelfMaterial?.name === "East midpoint-tone burl veneer sculptural bookcase"
      && eastBurlShelfMaterial?.color?.getHex() === 0xffffff
      && nearly(eastBurlShelfMaterial?.roughness, 0.61)
      && nearly(eastBurlShelfMaterial?.metalness, 0)
      && nearly(eastBurlShelfMaterial?.clearcoat, 0.018)
      && nearly(eastBurlShelfMaterial?.clearcoatRoughness, 0.82)
      && nearly(eastBurlShelfMaterial?.envMapIntensity, 0.47),
    "The East shelf burl must retain the selected light walnut's restrained satin, nonmetallic PBR response.");
    assert(eastBurlShelfMaterial?.userData?.textureAsset === "assets/textures/living-room-east-burl-shelf-albedo.png"
      && eastBurlShelfMaterial?.userData?.finish === "restrained satin burl veneer midway between the reference and selected light walnut"
      && eastBurlShelfMaterial?.userData?.generatedFromUserReference === true
      && eastBurlShelfMaterial?.userData?.colorBlend === "50% warm reference burl and 50% existing cool grey-brown walnut"
      && eastBurlShelfMaterial?.userData?.averageSrgb === "#766051"
      && eastBurlShelfMaterial?.userData?.displayColorMultiplier === "#ffffff"
      && eastBurlShelfMaterial?.userData?.displayTargetAverageSrgb === "#766051"
      && eastBurlShelfMaterial?.userData?.onlyEastFeatureMillwork === true
      && eastBurlShelfMaterial?.userData?.eastShelvesSegmentsAndLowerCabinetOnly === true
      && eastBurlShelfMaterial?.userData?.eastShelfBoardCount === 6
      && eastBurlShelfMaterial?.userData?.eastColumnSegmentCount === 6
      && eastBurlShelfMaterial?.userData?.eastLowerCabinetMeshCount === 11
      && eastBurlShelfMaterial?.userData?.eastTotalBurlMeshCount === 23
      && eastBurlShelfMaterial?.userData?.seamlessPhysicalScaleMapping === true,
    "The East burl material metadata must identify the midpoint tone and exclusive 23-piece feature-millwork scope.");
    assert(eastBurlShelfMap?.isTexture && !eastBurlShelfMap?.isCanvasTexture
      && eastBurlShelfMap?.name === "East midpoint-tone seamless burl feature-millwork veneer albedo"
      && eastBurlShelfMap?.colorSpace === SRGBColorSpace
      && eastBurlShelfMap?.wrapS === RepeatWrapping
      && eastBurlShelfMap?.wrapT === RepeatWrapping
      && nearly(eastBurlShelfMap?.repeat?.x, 1) && nearly(eastBurlShelfMap?.repeat?.y, 1)
      && nearly(eastBurlShelfMap?.offset?.x, 0) && nearly(eastBurlShelfMap?.offset?.y, 0)
      && nearly(eastBurlShelfMap?.rotation, 0)
      && eastBurlShelfMap?.generateMipmaps === true
      && eastBurlShelfMap?.minFilter === LinearMipmapLinearFilter
      && eastBurlShelfMap?.magFilter === LinearFilter,
    "The East shelf burl texture must retain unrotated seamless repeat mapping with mip filtering.");
    assert(eastBurlShelfMap?.userData?.loaded === true
      && eastBurlShelfMap?.image?.complete === true
      && eastBurlShelfMap?.image?.naturalWidth === 1254
      && eastBurlShelfMap?.image?.naturalHeight === 1254
      && JSON.stringify(eastBurlShelfMap?.userData?.masterPixels) === JSON.stringify([1254, 1254])
      && JSON.stringify(eastBurlShelfMap?.userData?.decodedPixels) === JSON.stringify([1254, 1254])
      && JSON.stringify(eastBurlShelfMap?.userData?.physicalSampleInches) === JSON.stringify([48, 48])
      && eastBurlShelfMap?.userData?.seamlessTile === true
      && eastBurlShelfMap?.userData?.shelfScaleVeneerField === true
      && eastBurlShelfMap?.userData?.shelfAndSegmentScaleVeneerField === true
      && eastBurlShelfMap?.userData?.shelfSegmentAndBaseScaleVeneerField === true
      && eastBurlShelfMap?.userData?.sharedAcrossEastShelvesSegmentsAndLowerCabinetry === true
      && eastBurlShelfMap?.userData?.colorBlend === "50% warm reference burl and 50% existing cool grey-brown walnut"
      && eastBurlShelfMap?.userData?.averageSrgb === "#766051"
      && eastBurlShelfMap?.userData?.generatedFromUserReference === true,
    "The East feature-millwork burl map must decode at 1254 square and publish its shared seamless 48-inch physical sample.");
    assert(eastBurlShelfMap?.anisotropy >= 8
      && eastBurlShelfMap?.anisotropy <= api.renderer.capabilities.getMaxAnisotropy(),
    "The East shelf burl map must use high anisotropy capped by the active renderer.");

    assert(horizontalBookcaseMaterial?.isMeshPhysicalMaterial, "Horizontal West millwork must remain a physical walnut material.");
    assert(horizontalBookcaseMaterial?.name === "Selected light grey-brown walnut horizontal-grain millwork", "Horizontal West millwork must identify the selected walnut finish.");
    assert(
      horizontalBookcaseMaterial?.color?.getHex() === bookcaseMaterial.color.getHex()
        && nearly(horizontalBookcaseMaterial?.roughness, bookcaseMaterial.roughness)
        && nearly(horizontalBookcaseMaterial?.metalness, bookcaseMaterial.metalness)
        && nearly(horizontalBookcaseMaterial?.clearcoat, bookcaseMaterial.clearcoat)
        && nearly(horizontalBookcaseMaterial?.clearcoatRoughness, bookcaseMaterial.clearcoatRoughness)
        && nearly(horizontalBookcaseMaterial?.envMapIntensity, bookcaseMaterial.envMapIntensity),
      "Horizontal West millwork must preserve the selected walnut's complete PBR response.",
    );
    assert(horizontalBookcaseMaterial?.userData?.textureAsset === "assets/textures/walnut-wall-cabinet-light.png" && horizontalBookcaseMaterial?.userData?.grainDirection === "horizontal", "Horizontal West millwork must derive from the selected kitchen walnut asset.");
    assert(horizontalBookcaseWoodMap?.isTexture && !horizontalBookcaseWoodMap?.isCanvasTexture, "Horizontal West millwork must use a separately oriented raster walnut texture.");
    assert(horizontalBookcaseWoodMap?.name === "Selected light grey-brown walnut horizontal-grain albedo", "Horizontal West millwork must retain its explicit horizontal-grain texture name.");
    assert(horizontalBookcaseWoodMap?.userData?.asset === bookcaseWoodMap?.userData?.asset && horizontalBookcaseWoodMap?.userData?.sourceRoom === "kitchen" && horizontalBookcaseWoodMap?.userData?.grainDirection === "horizontal", "Horizontal West millwork must retain the same canonical kitchen-walnut asset with explicit horizontal grain.");
    assert(nearly(horizontalBookcaseWoodMap?.rotation, Math.PI / 2) && nearly(horizontalBookcaseWoodMap?.center?.x, 0.5) && nearly(horizontalBookcaseWoodMap?.center?.y, 0.5), "Horizontal West walnut grain must be rotated exactly 90 degrees around the texture center.");
    assert(horizontalBookcaseWoodMap?.image?.complete === true && horizontalBookcaseWoodMap?.image?.naturalWidth === 1254 && horizontalBookcaseWoodMap?.image?.naturalHeight === 1254, "Horizontal West walnut must share the decoded 1254-square source image.");
    assert(bookcaseHardwareMaterial?.name === "Aged bronze cabinet hardware", "The retained general cabinet-hardware material must remain available.");
    assert(westBookcaseHardwareMaterial?.name === "Legible satin bronze west-bookcase hardware" && westBookcaseHardwareMaterial?.userData?.sameBronzeFamily === true && westBookcaseHardwareMaterial?.userData?.legibilityIncreasePercent === 25, "Both sculptural bookcases must retain the legible satin-bronze treatment.");

    const bookcaseAudit = {};
    ["West", "East"].forEach((side) => {
      const planFootprint = root.getObjectByName(`${side} plan projecting base-cabinet footprint`);
      assert(nearly(boxWidthInches(planFootprint), 69.5), `${side} plan footprint must preserve the 69.5-inch bay.`);
      assert(nearly(boxDepthInches(planFootprint), 26), `${side} plan footprint must preserve the 26-inch counter projection.`);
    });

    api.setBookcaseFinish("grey-brass");
    assert(api.bookcaseFinish === "grey-brass"
      && api.room.root.userData?.bookcaseFinishOption === "grey-brass",
    "The public bookcase setter must synchronously apply the grey/brass option.");
    const westBookcase = fireplace.getObjectByName("West built-in bookcase");
    const expectedWestCeilingBackInches = 155.12;
    const expectedWestShelfClearGapInches = 15.388571;
    assert(westBookcase?.isGroup && westBookcase.parent === fireplace, "West built-in bookcase must remain inside the fireplace assembly.");
    assert(nearly(westBookcase.position.x * 12, -73.25), "West bookcase center must preserve the measured -73.25-inch station.");
    assert(nearly(westBookcase?.userData?.bayWidthFeet * 12, 69.5) && nearly(westBookcase?.userData?.bayWidthInches, 69.5), "West bookcase must retain its 69.5-inch bay.");
    assert(nearly(westBookcase?.userData?.widthFeet * 12, 67.34) && nearly(westBookcase?.userData?.cabinetFootprintWidthInches, 67.34), "West cabinet footprint must retain its 67.34-inch width.");
    assert(nearly(westBookcase?.userData?.topHeightFeet * 12, expectedWestCeilingBackInches, 0.002)
      && nearly(westBookcase?.userData?.overallMaxTopInches, expectedWestCeilingBackInches, 0.002)
      && nearly(westBookcase?.userData?.ceilingBackInches, expectedWestCeilingBackInches, 0.002)
      && nearly(westBookcase?.userData?.ceilingSlopeRisePerRun, 0.5),
    "West sculptural unit must reach the 155.12-inch back-wall ceiling with an open top display tier.");
    assert(nearly(westBookcase?.userData?.nicheDepthFeet * 12, 24) && nearly(westBookcase?.userData?.cabinetDepthFeet * 12, 24) && nearly(westBookcase?.userData?.shelfDepthFeet * 12, 14) && nearly(westBookcase?.userData?.counterDepthFeet * 12, 26), "West bookcase must retain the established 24 / 14 / 26-inch depth datums.");
    assert(westBookcase?.userData?.style === "reference-inspired open sculptural walnut wall unit" && westBookcase?.userData?.westReferenceStyle === true, "West bookcase must identify its reference-inspired sculptural style.");
    assert(westBookcase?.userData?.finishOptionId === "grey-brass"
      && westBookcase?.userData?.shelfFinish === "grey-wood"
      && westBookcase?.userData?.columnFinish === "grey-wood"
      && westBookcase?.userData?.cabinetFinish === "grey-wood"
      && westBookcase?.userData?.backingFinish === "brass"
      && westBookcase?.userData?.textureAsset === "assets/textures/walnut-wall-cabinet-light.png",
    "West bookcase metadata must identify the selected light kitchen-walnut and brass-backed option.");
    assert(westBookcase?.userData?.plasterBackExposed === false && westBookcase?.userData?.upperBackIncluded === true,
      "West upper must cover the former exposed plaster with a continuous back panel.");
    assert(westBookcase?.userData?.brassBackIncluded === true
      && westBookcase?.userData?.brassBackContinuousSinglePanel === true
      && westBookcase?.userData?.brassBackSeamCount === 0
      && nearly(westBookcase?.userData?.brassBackWidthInches, 69.5)
      && nearly(westBookcase?.userData?.brassBackBottomInches, 32.4)
      && nearly(westBookcase?.userData?.brassBackTopInches, expectedWestCeilingBackInches, 0.002)
      && nearly(westBookcase?.userData?.brassBackHeightInches, expectedWestCeilingBackInches - 32.4, 0.002)
      && nearly(westBookcase?.userData?.brassBackThicknessInches, 0.125)
      && nearly(westBookcase?.userData?.brassBackFrontDatumInches, -0.06)
      && nearly(westBookcase?.userData?.brassBackBackDatumInches, -0.185)
      && westBookcase?.userData?.brassBackMatchesFireplace === true,
    "West metadata must publish one seamless 69.5-inch patinated-brass back from the 32.4-inch counter to the 155.12-inch ceiling datum.");
    assert(westBookcase?.userData?.legacyCrownIncluded === false && westBookcase?.userData?.legacyReturnsIncluded === false && westBookcase?.userData?.legacyCenterDividerIncluded === false, "West upper must omit the legacy crown, deep returns, and center divider.");
    assert(westBookcase?.userData?.shelfBoardCount === 6 && westBookcase?.userData?.shelfPlankCount === 6
      && westBookcase?.userData?.openShelfRows === 7 && westBookcase?.userData?.displayTierCount === 7,
    "West upper must use six shelf boards to form seven equally spaced display tiers from counter to ceiling.");
    assert(westBookcase?.userData?.baseDoorCount === 2 && westBookcase?.userData?.baseDrawerCount === 4, "West base must retain two outer slab doors and four centered drawers.");
    assert(nearly(westBookcase?.userData?.baseFrontRevealInches, 0.125) && nearly(westBookcase?.userData?.plinthHeightInches, 3) && nearly(westBookcase?.userData?.plinthFrontSetbackInches, 2.75), "West base metadata must retain the one-eighth-inch reveals and recessed three-inch plinth.");
    assert(nearly(westBookcase?.userData?.baseFrontTopInches, 30.9) && nearly(westBookcase?.userData?.baseOuterDoorWidthInches, 22.045) && nearly(westBookcase?.userData?.baseCenteredDrawerWidthInches, 22.5), "West slab fronts must retain the revised two-door/centered-drawer schedule below the cabinet top.");
    assert(westBookcase?.userData?.plinthReturnedWood === true && westBookcase?.userData?.plinthEndsClosed === true, "West plinth metadata must retain the returned-walnut assembly with closed ends.");
    assert(nearly(westBookcase?.userData?.counterVisibleThicknessInches, 1.375)
      && nearly(westBookcase?.userData?.counterVerticalFasciaHeightInches, 0.3)
      && nearly(westBookcase?.userData?.counterFrontChamferInsetInches, 3)
      && nearly(westBookcase?.userData?.counterBackChamferInsetInches, 3)
      && nearly(westBookcase?.userData?.counterEndChamferInsetInches, 3),
    "West counter metadata must retain its slim 0.3-inch fascia and three-inch underside retreat on all four edges.");
    assert(westBookcase?.userData?.counterCustomChamferedSlab === true
      && westBookcase?.userData?.counterCrispTopPlane === true
      && westBookcase?.userData?.counterAllFourEdgesChamfered === true
      && westBookcase?.userData?.counterTopRearTightToWall === true
      && nearly(westBookcase?.userData?.counterUndersideRearInsetInches, 3)
      && westBookcase?.userData?.counterRoundedBoxIncluded === false
      && westBookcase?.userData?.counterOuterDatumsPreserved === true,
    "West counter must keep its full wall-tight top while physically chamfering all four underside edges.");
    assert(JSON.stringify(westBookcase?.userData?.counterBottomFootprintInches) === JSON.stringify([63.5, 20]),
      "West counter metadata must identify the 63.5-by-20-inch lower footprint created by four three-inch insets.");
    assert(westBookcase?.userData?.counterSupportRailIncluded === false && westBookcase?.userData?.counterRevealBackingIncluded === false && westBookcase?.userData?.counterUndersideMaskIncluded === false && westBookcase?.userData?.upperFrontShadowBandIncluded === false && westBookcase?.userData?.counterPrimaryShadowSource === "four physical inward underside chamfers", "West counter shadow must come from its four physical underside chamfers rather than helper rails, masks, or an artificial front band.");

    const legacyWestNames = [
      "West bookcase recessed grey-walnut back",
      "West bookcase 24-inch niche crown",
      "West bookcase outer deep niche return",
      "West bookcase inner deep niche return",
      "West bookcase center divider",
      "West grey-walnut 24-inch base cabinet",
      "West grey-walnut projecting counter ledge",
      "West recessed counter support rail",
      "West continuous counter reveal backing",
      "West untextured counter underside mask",
      "West smooth upper front shadow band",
      ...Array.from({ length: 4 }, (_, index) => `West base raised door ${index + 1}`),
      ...Array.from({ length: 4 }, (_, index) => `West base recessed panel ${index + 1}`),
      ...Array.from({ length: 4 }, (_, index) => `West base pull ${index + 1}`),
      ...Array.from({ length: 5 }, (_, index) => `West bookcase 14-inch shelf ${index + 1}`),
      ...Array.from({ length: 4 }, (_, index) => `West softened shelf plank ${index + 1}`),
      ...Array.from({ length: 2 }, (_, index) => `West D-section sculptural fin ${index + 1}`),
      ...Array.from({ length: 2 }, (_, index) => `West true forward-facing half-round column ${index + 1}`),
      ...Array.from({ length: 4 }, (_, index) => `West full-bay front-eased shelf plank ${index + 1}`),
    ];
    assert(legacyWestNames.every((name) => !westBookcase.getObjectByName(name)), "West reference unit must not retain any legacy backed, crowned, divided, or raised-panel parts.");
    const northWall = root.getObjectByName("North fireplace wall");
    assert(northWall?.material === api.room.materials.plaster, "The retained north-wall substrate must remain plaster behind the new West brass sheet.");

    const westBrassBack = westBookcase.getObjectByName("West full-bay patinated-brass shelf back");
    const westBrassBackBounds = transformedBoundsInches(westBrassBack, westBookcase);
    const fireplacePatinaMaterial = api.room.materials.fireplacePatinatedBrass;
    assert(westBrassBack?.isMesh && westBrassBack.parent === westBookcase,
      "West shelving must contain one direct full-bay brass backing mesh.");
    assert(westBrassBack.material === fireplacePatinaMaterial
      && westBrassBack.material === fireplace.getObjectByName("Single-piece lower patinated-brass fireplace wrap")?.material?.[0],
    "West backing must reuse the exact mapped patina material object from the fireplace face.");
    assert(nearly(boxWidthInches(westBrassBack), 69.5)
      && nearly(boxHeightInches(westBrassBack), expectedWestCeilingBackInches - 32.4, 0.002)
      && nearly(boxDepthInches(westBrassBack), 0.125),
    "West brass backing must be a physical 69.5-by-122.72-by-0.125-inch sheet.");
    assert(nearly(westBrassBackBounds.x.min, -34.75) && nearly(westBrassBackBounds.x.max, 34.75)
      && nearly(westBrassBackBounds.y.min, 32.4) && nearly(westBrassBackBounds.y.max, expectedWestCeilingBackInches, 0.002)
      && nearly(westBrassBackBounds.z.min, -0.185) && nearly(westBrassBackBounds.z.max, -0.06),
    "West brass backing must cover the complete shelf-wall rectangle while remaining behind the z=0 shelf and column datum.");
    assert(westBrassBack.userData?.continuousFullBayBacking === true
      && westBrassBack.userData?.solidBrassSheet === true
      && westBrassBack.userData?.seamCount === 0
      && westBrassBack.userData?.behindShelvesAndColumns === true
      && westBrassBack.userData?.materialSharedWithFireplace === true
      && westBrassBack.userData?.materialName === fireplacePatinaMaterial.name
      && westBrassBack.userData?.textureAsset === "assets/textures/living-room-fireplace-brass-patina-albedo-v4.png"
      && JSON.stringify(westBrassBack.userData?.physicalTextureSampleInches) === JSON.stringify([154, 78])
      && westBrassBack.userData?.physicalScaleUvs === true,
    "West brass backing metadata must preserve its seamless construction, rear placement, and fireplace-matched physical patina scale.");
    const westBrassBackPosition = westBrassBack.geometry.getAttribute("position");
    const westBrassBackNormal = westBrassBack.geometry.getAttribute("normal");
    const westBrassBackUv = westBrassBack.geometry.getAttribute("uv");
    const westBrassBackFrontUvs = Array.from({ length: westBrassBackPosition.count }, (_, vertex) => ({
      u: westBrassBackUv.getX(vertex),
      v: westBrassBackUv.getY(vertex),
      front: westBrassBackNormal.getZ(vertex) > 0.5,
    })).filter(({ front }) => front);
    assert(westBrassBackFrontUvs.length > 0
      && nearly(Math.max(...westBrassBackFrontUvs.map(({ u }) => u)) - Math.min(...westBrassBackFrontUvs.map(({ u }) => u)), 69.5 / 154)
      && nearly(Math.max(...westBrassBackFrontUvs.map(({ v }) => v)) - Math.min(...westBrassBackFrontUvs.map(({ v }) => v)), (expectedWestCeilingBackInches - 32.4) / 78),
    "West brass backing face UVs must use the same enlarged 154-by-78-inch physical patina field as the fireplace.");

    const westPlinth = westBookcase.getObjectByName("West recessed plinth");
    const westPlinthReturns = [
      westBookcase.getObjectByName("West recessed plinth left return"),
      westBookcase.getObjectByName("West recessed plinth right return"),
    ];
    const westCabinet = westBookcase.getObjectByName("West reference-style base cabinet carcass");
    const westCounter = westBookcase.getObjectByName("West projecting counter ledge");
    const westPlinthBounds = transformedBoundsInches(westPlinth, westBookcase);
    const westPlinthReturnBounds = westPlinthReturns.map((object) => transformedBoundsInches(object, westBookcase));
    const westCabinetBounds = transformedBoundsInches(westCabinet, westBookcase);
    const westCounterBounds = transformedBoundsInches(westCounter, westBookcase);
    assert(westPlinth?.material === horizontalBookcaseMaterial && nearly(boxWidthInches(westPlinth), 64.34) && nearly(boxHeightInches(westPlinth), 3) && nearly(boxDepthInches(westPlinth), 0.75), "West recessed plinth front must be the exact returned-walnut face board.");
    assert(nearly(westPlinthBounds.y.min, 0) && nearly(westPlinthBounds.y.max, 3) && nearly(westPlinthBounds.z.min, 20.5) && nearly(westPlinthBounds.z.max, 21.25) && nearly(westPlinth?.userData?.frontSetbackInches, 2.75) && nearly(westPlinth?.userData?.frontDatumInches, 21.25), "West plinth face must occupy y=0..3 and finish 2.75 inches behind the cabinet carcass.");
    assert(westPlinth?.userData?.returnedWoodAssembly === true && westPlinth?.userData?.closedEnds === true, "West plinth face metadata must identify the closed returned-walnut assembly.");
    westPlinthReturns.forEach((plinthReturn, index) => {
      const bounds = westPlinthReturnBounds[index];
      assert(plinthReturn?.isMesh && plinthReturn.material === bookcaseMaterial && plinthReturn.userData?.returnedEnd === true, "West plinth must retain both vertical-grain returned ends.");
      assert(nearly(boxWidthInches(plinthReturn), 0.75) && nearly(boxHeightInches(plinthReturn), 3) && nearly(boxDepthInches(plinthReturn), 20.5), "Each West plinth return must retain its 0.75-by-3-by-20.5-inch geometry.");
      assert(nearly(bounds.y.min, 0) && nearly(bounds.y.max, 3) && nearly(bounds.z.min, 0) && nearly(bounds.z.max, 20.5), "Each West plinth return must close the full recessed side depth.");
    });
    assert(westPlinthReturns[0]?.userData?.side === "left" && westPlinthReturns[1]?.userData?.side === "right", "West plinth returns must retain their left/right identities.");
    assert(westCabinet?.material === bookcaseMaterial && nearly(boxWidthInches(westCabinet), 67.34) && nearly(boxHeightInches(westCabinet), 28.025) && nearly(boxDepthInches(westCabinet), 24), "West base carcass must preserve its 67.34-by-24-inch footprint and rise directly to the counter underside.");
    assert(nearly(westCabinetBounds.y.min, 3) && nearly(westCabinetBounds.y.max, 31.025) && nearly(westCabinetBounds.z.min, 0) && nearly(westCabinetBounds.z.max, 24), "West base carcass must rise from its plinth to the exact 31.025-inch counter underside.");
    assert(!westBookcase.getObjectByName("West smooth upper front shadow band"), "West counter reveal must rely on physical chamfer shadow without an artificial front band.");
    assert(
      westCounter?.material === horizontalBookcaseMaterial
        && nearly(westCounterBounds.x.min, -34.75) && nearly(westCounterBounds.x.max, 34.75)
        && nearly(westCounterBounds.y.min, 31.025) && nearly(westCounterBounds.y.max, 32.4)
        && nearly(westCounterBounds.z.min, 0) && nearly(westCounterBounds.z.max, 26),
      "West counter must use only selected horizontal walnut while preserving its full 69.5-by-26-inch top footprint and 32.4-inch datum.",
    );
    const counterPosition = westCounter.geometry?.getAttribute?.("position");
    const counterNormal = westCounter.geometry?.getAttribute?.("normal");
    const counterUv = westCounter.geometry?.getAttribute?.("uv");
    assert(westCounter.geometry?.type === "BufferGeometry"
      && westCounter.geometry?.name === "West projecting counter ledge four-edge chamfered geometry"
      && counterPosition?.count > 0 && counterNormal?.count === counterPosition.count && counterUv?.count === counterPosition.count,
    "West counter must remain a complete custom chamfered BufferGeometry without depending on a particular triangulation.");
    const counterGeometryData = westCounter.geometry?.userData;
    assert(counterGeometryData?.crispTopPlane === true
      && counterGeometryData?.fullTopFootprint === true
      && counterGeometryData?.exactTopBoundaryDatums === true
      && counterGeometryData?.verticalFasciaOnAllFourEdges === true
      && counterGeometryData?.allFourEdgesChamfered === true
      && JSON.stringify(counterGeometryData?.undersideChamferedEdges) === JSON.stringify(["front", "back", "left", "right"])
      && nearly(counterGeometryData?.width * 12, 69.5)
      && nearly(counterGeometryData?.depth * 12, 26)
      && nearly(counterGeometryData?.height * 12, 1.375)
      && nearly(counterGeometryData?.fasciaHeight * 12, 0.3)
      && Object.values(counterGeometryData?.edgeInsets ?? {}).length === 4
      && Object.values(counterGeometryData.edgeInsets).every((value) => nearly(value * 12, 3)),
    "West counter geometry must record a full-size top, 0.3-inch perimeter fascia, and physical three-inch chamfers on all four lower edges.");
    assert(westCounter?.userData?.outerDatumsInches?.width === 69.5 && westCounter?.userData?.outerDatumsInches?.depth === 26 && westCounter?.userData?.outerDatumsInches?.top === 32.4, "West counter metadata must preserve its measured width, depth, and top.");
    assert(nearly(westCounter?.userData?.customChamfer?.fasciaHeightInches, 0.3)
      && ["frontInsetInches", "backInsetInches", "leftInsetInches", "rightInsetInches"].every((key) => nearly(westCounter.userData.customChamfer[key], 3))
      && westCounter?.userData?.customChamfer?.allFourEdgesChamfered === true
      && nearly(westCounter?.userData?.customChamfer?.bottomFrontDatumInches, 23)
      && nearly(westCounter?.userData?.customChamfer?.bottomBackDatumInches, 3)
      && nearly(westCounter?.userData?.customChamfer?.topRearDatumInches, 0),
    "West counter mesh metadata must retain four three-inch underside insets beneath its wall-tight top.");
    const counterVertices = meshVerticesInches(westCounter);
    const counterProfileAtHeight = (heightInches) => counterVertices.filter((vertex) => nearly(vertex.y, heightInches, 0.002));
    const counterBottomProfile = counterProfileAtHeight(31.025);
    const counterChamferTopProfile = counterProfileAtHeight(32.1);
    const counterTopProfile = counterProfileAtHeight(32.4);
    const profileBounds = (vertices, axis) => ({
      min: Math.min(...vertices.map((vertex) => vertex[axis])),
      max: Math.max(...vertices.map((vertex) => vertex[axis])),
    });
    assert(counterBottomProfile.length > 0
      && nearly(profileBounds(counterBottomProfile, "x").min, -31.75) && nearly(profileBounds(counterBottomProfile, "x").max, 31.75)
      && nearly(profileBounds(counterBottomProfile, "z").min, 3) && nearly(profileBounds(counterBottomProfile, "z").max, 23),
    "West counter bottom must retreat exactly three inches from its left, right, back, and front edges.");
    assert(counterChamferTopProfile.length > 0 && nearly(profileBounds(counterChamferTopProfile, "x").min, -34.75) && nearly(profileBounds(counterChamferTopProfile, "x").max, 34.75) && nearly(profileBounds(counterChamferTopProfile, "z").min, 0) && nearly(profileBounds(counterChamferTopProfile, "z").max, 26), "West counter chamfers must meet the full footprint below the 0.3-inch vertical fascia.");
    assert(counterTopProfile.length > 0 && nearly(profileBounds(counterTopProfile, "x").min, -34.75) && nearly(profileBounds(counterTopProfile, "x").max, 34.75) && nearly(profileBounds(counterTopProfile, "z").min, 0) && nearly(profileBounds(counterTopProfile, "z").max, 26), "West counter top must remain a crisp full-bay wall-to-brass plane.");
    const counterNormals = Array.from({ length: counterNormal.count }, (_, index) => ({
      x: counterNormal.getX(index), y: counterNormal.getY(index), z: counterNormal.getZ(index),
    }));
    const hasCounterChamferNormal = (predicate) => counterNormals.some((normal) => normal.y < -0.1 && predicate(normal));
    assert(hasCounterChamferNormal((normal) => normal.x < -0.1)
      && hasCounterChamferNormal((normal) => normal.x > 0.1)
      && hasCounterChamferNormal((normal) => normal.z < -0.1)
      && hasCounterChamferNormal((normal) => normal.z > 0.1),
    "West counter must expose real downward-facing diagonal normals on its left, right, back, and front chamfers.");

    const westDoors = Array.from({ length: 2 }, (_, index) =>
      westBookcase.getObjectByName(`West outer slab door ${index + 1}`));
    const westDrawers = Array.from({ length: 4 }, (_, index) =>
      westBookcase.getObjectByName(`West centered drawer ${index + 1}`));
    const expectedDoorCenters = westBookcase.userData.baseDoorCentersInches;
    const westFaceBottomInches = westBookcase.userData.baseFaceBottomInches;
    const westFaceTopInches = westBookcase.userData.baseFrontTopInches;
    const westFaceHeightInches = westBookcase.userData.baseFrontHeightInches;
    const expectedDoorCenterY = westBookcase.userData.baseDoorCenterHeightInches;
    assert(JSON.stringify(expectedDoorCenters.map((value) => Number(value.toFixed(4)))) === JSON.stringify([-22.3975, 22.3975]) && nearly(expectedDoorCenterY, 17.325), "West door metadata must retain the revised outer-door stations.");
    westDoors.forEach((door, index) => {
      const bounds = transformedBoundsInches(door, westBookcase);
      assert(door?.isMesh && door.material === bookcaseMaterial, `West outer slab door ${index + 1} must use vertical selected walnut.`);
      assert(dimensionsMatchInches(door, [westBookcase.userData.baseOuterDoorWidthInches, westFaceHeightInches, westBookcase.userData.baseFaceThicknessInches]), `West outer slab door ${index + 1} must retain its metadata-derived slab dimensions.`);
      assert(nearly(door.position.x * 12, expectedDoorCenters[index]) && nearly(door.position.y * 12, expectedDoorCenterY) && nearly(bounds.y.min, westFaceBottomInches) && nearly(bounds.y.max, westFaceTopInches) && nearly(bounds.z.min, 24) && nearly(bounds.z.max, 24.75), `West outer slab door ${index + 1} must retain its end-field placement and flush face datum.`);
      assert(nearly(door.userData?.frontDatumInches, 24.75) && nearly(door.userData?.faceRevealInches, 0.125), `West outer slab door ${index + 1} metadata must retain the front datum and reveal.`);
    });
    const westDrawerHeightInches = westBookcase.userData.baseDrawerFaceHeightInches;
    const expectedDrawerCenters = westBookcase.userData.baseDrawerCentersInches;
    const expectedDrawerPullHeights = westBookcase.userData.baseDrawerPullHeightsInches;
    assert(JSON.stringify(expectedDrawerCenters.map((value) => Number(value.toFixed(6)))) === JSON.stringify([7.096875, 13.915625, 20.734375, 27.553125]), "West drawers must retain the final four-front vertical schedule.");
    westDrawers.forEach((drawer, index) => {
      const bounds = transformedBoundsInches(drawer, westBookcase);
      const expectedBottom = westFaceBottomInches + index * (westDrawerHeightInches + westBookcase.userData.baseFrontRevealInches);
      assert(drawer?.isMesh && drawer.material === horizontalBookcaseMaterial, `West centered drawer ${index + 1} must use horizontal selected walnut.`);
      assert(dimensionsMatchInches(drawer, [westBookcase.userData.baseCenteredDrawerWidthInches, westDrawerHeightInches, westBookcase.userData.baseFaceThicknessInches]), `West centered drawer ${index + 1} must retain its metadata-derived slab dimensions.`);
      assert(nearly(drawer.position.x * 12, 0) && nearly(drawer.position.y * 12, expectedDrawerCenters[index]) && nearly(bounds.y.min, expectedBottom) && nearly(bounds.y.max, expectedBottom + westDrawerHeightInches) && nearly(bounds.z.min, 24) && nearly(bounds.z.max, 24.75), `West centered drawer ${index + 1} must retain its stacked center-field placement.`);
      assert(nearly(drawer.userData?.frontDatumInches, 24.75) && nearly(drawer.userData?.faceRevealInches, 0.125), `West centered drawer ${index + 1} metadata must retain the front datum and reveal.`);
    });
    const leftDoorBounds = transformedBoundsInches(westDoors[0], westBookcase);
    const firstDrawerBounds = transformedBoundsInches(westDrawers[0], westBookcase);
    const rightDoorBounds = transformedBoundsInches(westDoors[1], westBookcase);
    assert(nearly(firstDrawerBounds.x.min - leftDoorBounds.x.max, 0.125) && nearly(rightDoorBounds.x.min - firstDrawerBounds.x.max, 0.125), "West end doors and centered drawer stack must retain one-eighth-inch lateral reveals.");

    const westPullSpecs = [
      { name: "West outer slab door 1 pull", orientation: "vertical", x: expectedDoorCenters[0] + westBookcase.userData.baseOuterDoorWidthInches / 2 - 0.9, y: expectedDoorCenterY, dimensions: [0.225, 5.75, 0.22] },
      { name: "West outer slab door 2 pull", orientation: "vertical", x: expectedDoorCenters[1] - westBookcase.userData.baseOuterDoorWidthInches / 2 + 0.9, y: expectedDoorCenterY, dimensions: [0.225, 5.75, 0.22] },
      ...expectedDrawerCenters.map((center, index) => ({
        name: `West centered drawer ${index + 1} pull`,
        orientation: "horizontal",
        x: 0,
        y: expectedDrawerPullHeights[index],
        dimensions: [5.5, 0.225, 0.22],
      })),
    ];
    westPullSpecs.forEach((spec) => {
      const pull = westBookcase.getObjectByName(spec.name);
      const bounds = transformedBoundsInches(pull, westBookcase);
      assert(pull?.isMesh && pull.material === westBookcaseHardwareMaterial && pull.userData?.orientation === spec.orientation, `${spec.name} must retain its specified satin-bronze orientation.`);
      assert(dimensionsMatchInches(pull, spec.dimensions), `${spec.name} must retain its exact bar dimensions.`);
      assert(nearly(pull.position.x * 12, spec.x) && nearly(pull.position.y * 12, spec.y) && nearly(bounds.z.min, 25.09) && nearly(bounds.z.max, 25.31) && nearly(pull.userData?.projectionInches, 0.56), `${spec.name} must retain its position and legible 0.56-inch total face projection.`);
      for (let index = 1; index <= 2; index += 1) {
        const standoff = westBookcase.getObjectByName(`${spec.name} standoff ${index}`);
        const standoffBounds = transformedBoundsInches(standoff, westBookcase);
        assert(standoff?.isMesh && standoff.material === westBookcaseHardwareMaterial, `${spec.name} must retain satin-bronze standoff ${index}.`);
        assert(dimensionsMatchInches(standoff, [0.2, 0.2, 0.34]) && nearly(standoffBounds.z.min, 24.75) && nearly(standoffBounds.z.max, bounds.z.min), `${spec.name} standoff ${index} must bridge the slab face continuously to the pull bar.`);
      }
    });

    const expectedWestShelfCenters = [49.038571, 66.927143, 84.815714, 102.704286, 120.592857, 138.481429];
    const westShelves = westBookcase.children
      .filter((object) => object.userData?.shelf === true)
      .sort((left, right) => left.userData.centerHeightInches - right.userData.centerHeightInches);
    assert(westShelves.length === 6, "West must have exactly six continuous display shelves from counter to ceiling.");
    assert(westBookcase.userData.shelfCentersInches.length === 6
      && westBookcase.userData.shelfCentersInches.every((center, index) => nearly(center, expectedWestShelfCenters[index], 0.002))
      && nearly(westBookcase.userData.shelfClearGapInches, expectedWestShelfClearGapInches, 0.002)
      && nearly(westBookcase.userData.shelfPitchInches, expectedWestShelfClearGapInches + 2.5, 0.002),
    "West shelf metadata must retain the six-board equal-gap schedule between the 32.4-inch counter and 155.12-inch back-wall ceiling.");
    westShelves.forEach((shelf, index) => {
      const bounds = transformedBoundsInches(shelf, westBookcase);
      assert(shelf.name === `West full-bay beveled shelf ${index + 1}` && shelf.material === horizontalBookcaseMaterial, "Every West shelf must retain the selected horizontal-grain walnut.");
      assert(nearly(bounds.x.min, -34.75) && nearly(bounds.x.max, 34.75)
        && nearly(bounds.y.min, expectedWestShelfCenters[index] - 1.25)
        && nearly(bounds.y.max, expectedWestShelfCenters[index] + 1.25)
        && nearly(bounds.z.min, 0) && nearly(bounds.z.max, 14),
      `West shelf ${index + 1} must fill the bay, meet the plaster, and retain its 14-inch display depth.`);
      const vertices = meshVerticesInches(shelf);
      const bottom = vertices.filter((vertex) => nearly(vertex.y, bounds.y.min, 0.002));
      const fasciaBottom = vertices.filter((vertex) => nearly(vertex.y, bounds.y.max - 0.3, 0.002));
      const top = vertices.filter((vertex) => nearly(vertex.y, bounds.y.max, 0.002));
      assert(bottom.length > 0
        && nearly(profileBounds(bottom, "x").min, -31.75) && nearly(profileBounds(bottom, "x").max, 31.75)
        && nearly(profileBounds(bottom, "z").min, 3) && nearly(profileBounds(bottom, "z").max, 11),
      `West shelf ${index + 1} underside must retreat three inches from all four edges.`);
      assert(fasciaBottom.length > 0
        && nearly(profileBounds(fasciaBottom, "x").min, -34.75) && nearly(profileBounds(fasciaBottom, "x").max, 34.75)
        && nearly(profileBounds(fasciaBottom, "z").min, 0) && nearly(profileBounds(fasciaBottom, "z").max, 14),
      `West shelf ${index + 1} must retain a 0.3-inch full-perimeter fascia above its chamfers.`);
      assert(top.length > 0
        && nearly(profileBounds(top, "x").min, -34.75) && nearly(profileBounds(top, "x").max, 34.75)
        && nearly(profileBounds(top, "z").min, 0) && nearly(profileBounds(top, "z").max, 14),
      `West shelf ${index + 1} top must preserve its full wall-to-brass and back-to-front footprint.`);
      const shelfGeometryData = shelf.geometry?.userData;
      assert(shelfGeometryData?.allFourEdgesChamfered === true
        && shelfGeometryData?.chamferedOnAllEdges === true
        && shelfGeometryData?.frontBevelOnly === false
        && shelfGeometryData?.fullTopFootprint === true
        && shelfGeometryData?.exactTopBoundaryDatums === true
        && shelfGeometryData?.topTouchesAllBoundaries === true
        && JSON.stringify(shelfGeometryData?.undersideChamferedEdges) === JSON.stringify(["front", "back", "left", "right"])
        && Object.values(shelfGeometryData?.edgeInsets ?? {}).length === 4
        && Object.values(shelfGeometryData.edgeInsets).every((value) => nearly(value * 12, 3)),
      `West shelf ${index + 1} metadata must identify genuine equal chamfers on all four underside edges.`);
      const normals = shelf.geometry.getAttribute("normal");
      const shelfNormals = Array.from({ length: normals.count }, (_, vertex) => ({
        x: normals.getX(vertex), y: normals.getY(vertex), z: normals.getZ(vertex),
      }));
      const hasShelfChamferNormal = (predicate) => shelfNormals.some((normal) => normal.y < -0.1 && predicate(normal));
      assert(hasShelfChamferNormal((normal) => normal.x < -0.1)
        && hasShelfChamferNormal((normal) => normal.x > 0.1)
        && hasShelfChamferNormal((normal) => normal.z < -0.1)
        && hasShelfChamferNormal((normal) => normal.z > 0.1),
      `West shelf ${index + 1} must expose real diagonal normals on its left, right, back, and front underside faces.`);
      assert(nearly(westBookcase.position.x + bounds.x.min / 12, -dimensions.eastWest / 2)
        && nearly(westBookcase.position.x + bounds.x.max / 12, -fireplaceDimensions.columnWidth / 2),
      `West shelf ${index + 1} full top must still touch the side wall and fireplace brass above its end chamfers.`);
    });
    const westShelfBounds = westShelves.map((shelf) => transformedBoundsInches(shelf, westBookcase));
    const westDisplayClearances = [
      westShelfBounds[0].y.min - westCounterBounds.y.max,
      ...westShelfBounds.slice(1).map((bounds, index) => bounds.y.min - westShelfBounds[index].y.max),
      expectedWestCeilingBackInches - westShelfBounds.at(-1).y.max,
    ];
    assert(westDisplayClearances.length === 7
      && westDisplayClearances.every((gap) => nearly(gap, expectedWestShelfClearGapInches, 0.002)),
    "The six shelves must form seven equal 15.388571-inch clear tiers from counter to back-wall ceiling.");

    const expectedColumnBayWidth = 69.5;
    const expectedColumnDiameter = 17;
    const expectedColumnFlatGap = (expectedColumnBayWidth - 2 * expectedColumnDiameter) / 3;
    const expectedColumnCenterOffset = (expectedColumnDiameter + expectedColumnFlatGap) / 2;
    const expectedColumnCenters = [-expectedColumnCenterOffset, expectedColumnCenterOffset];
    const expectedColumnRadius = 8.5;
    const expectedColumnWall = 0.625;
    const expectedColumnInnerRadius = expectedColumnRadius - expectedColumnWall;
    const expectedWestSegmentSides = ["right", "left", "right", "left", "right", "left"];
    const expectedWestSegmentBounds = expectedWestShelfCenters.map((shelfCenter, index) => ({
      tier: index + 1,
      side: expectedWestSegmentSides[index],
      stationIndex: index % 2 === 0 ? 1 : 0,
      centerX: expectedColumnCenters[index % 2 === 0 ? 1 : 0],
      bottom: index === 0 ? 32.4 : expectedWestShelfCenters[index - 1] + 1.25,
      topLow: shelfCenter - 1.25,
      topRear: shelfCenter - 1.25 + 2.2,
    }));
    const westColumns = westBookcase.children
      .filter((object) => object.userData?.hollowHalfCylinder === true)
      .sort((left, right) => left.userData.tier - right.userData.tier);
    assert(westColumns.length === 6
      && westBookcase.userData.halfRoundColumnCount === 6
      && westBookcase.userData.hollowHalfCylinderCount === 6
      && westBookcase.userData.columnStationCount === 2
      && westBookcase.userData.continuousHalfCylinderCount === 0
      && westBookcase.userData.alternatingHalfCylinderSegmentCount === 6
      && westBookcase.userData.alternatingSegmentedColumns === true
      && westBookcase.userData.mirroredAlternationAcrossFireplace === true
      && westBookcase.userData.pairedColumns === false
      && westBookcase.userData.pairedColumnStations === true
      && westBookcase.userData.topTierSegmentCount === 0
      && westBookcase.userData.topTierEmptyOfColumnSegments === true
      && westBookcase.userData.columnMaterialName === bookcaseMaterial.name
      && westBookcase.userData.columnUsesExactSelectedWalnutMaterial === true,
    "West must use six alternating hollow half-cylinder segments across two stations, leaving the top tier empty.");
    assert(westBookcase.userData.columnCentersInches.length === 2
      && westBookcase.userData.columnCentersInches.every((center, index) => nearly(center, expectedColumnCenters[index], 0.002))
      && nearly(westBookcase.userData.columnCenterOffsetInches, expectedColumnCenterOffset, 0.002)
      && nearly(westBookcase.userData.equalFlatRegionWidthInches, expectedColumnFlatGap, 0.002)
      && westBookcase.userData.flatRegionWidthsInches.every((gap) => nearly(gap, expectedColumnFlatGap, 0.002))
      && westBookcase.userData.stationGridFlatRegionWidthsInches.every((gap) => nearly(gap, expectedColumnFlatGap, 0.002))
      && westBookcase.userData.equalStationGridFlatRegions === true
      && westBookcase.userData.equalLeftRightFlatRegions === false
      && westBookcase.userData.equalLeftCenterRightFlatRegions === false
      && westBookcase.userData.alternatingSegmentsEqualHeights === true
      && westBookcase.userData.columnEqualTopHeights === false
      && JSON.stringify(westBookcase.userData.alternatingSegmentSidesByTier) === JSON.stringify(expectedWestSegmentSides),
    "West must preserve the two equal-gap stations while alternating right, left through the first six tiers.");
    assert(nearly(westBookcase.userData.columnDiameterInches, expectedColumnDiameter)
      && nearly(westBookcase.userData.columnRadiusInches, expectedColumnRadius)
      && nearly(westBookcase.userData.columnWallThicknessInches, expectedColumnWall)
      && nearly(westBookcase.userData.columnClearOpeningWidthInches, expectedColumnDiameter - 2 * expectedColumnWall)
      && westBookcase.userData.columnTopBackInches === null
      && westBookcase.userData.columnTopFrontInches === null
      && westBookcase.userData.columnTopFollowsCeiling === false
      && nearly(westBookcase.userData.columnTopSlopeRisePerRun, 0)
      && westBookcase.userData.columnTopCap === "rimless piecewise-profiled cuts fitted to shelf undersides"
      && westBookcase.userData.columnBottomCapIncluded === false
      && westBookcase.userData.columnSegmentBottomCapsOmittedAtCounterAndShelfSupports === true,
    "West column metadata must describe six rimless shelf-fitted segments rather than continuous ceiling-cut columns.");
    assert(westBookcase.userData.alternatingColumnSegments.length === 6
      && westBookcase.userData.alternatingColumnSegments.every((segment, index) => {
        const expected = expectedWestSegmentBounds[index];
        return segment.tier === expected.tier
          && segment.side === expected.side
          && segment.stationIndex === expected.stationIndex
          && nearly(segment.centerXInches, expected.centerX, 0.002)
          && nearly(segment.bottomInches, expected.bottom, 0.002)
          && nearly(segment.topLowInches, expected.topLow, 0.002)
          && nearly(segment.topRearInches, expected.topRear, 0.002)
          && nearly(segment.clearHeightInches, expectedWestShelfClearGapInches, 0.002)
          && nearly(segment.maximumRearHeightInches, expectedWestShelfClearGapInches + 2.2, 0.002);
      }),
    "West segment metadata must place one equal-height shell in each of the first six shelf openings.");
    const castInBookcase = (object, originInches, direction) => {
      const origin = westBookcase.localToWorld(new Vector3(...originInches).multiplyScalar(1 / 12));
      const worldDirection = new Vector3(...direction).transformDirection(westBookcase.matrixWorld);
      return new Raycaster(origin, worldDirection).intersectObject(object, false).map((hit) => ({
        point: westBookcase.worldToLocal(hit.point.clone()).multiplyScalar(12),
        distanceInches: hit.distance * 12,
      }));
    };
    const westColumnBounds = westColumns.map((column) => transformedBoundsInches(column, westBookcase));
    westColumns.forEach((column, index) => {
      const bounds = westColumnBounds[index];
      const expected = expectedWestSegmentBounds[index];
      assert(column.name === `West ${expected.side} open concave half-cylinder segment tier ${expected.tier}`
        && column.material === bookcaseMaterial
        && nearly(column.position.x * 12, expected.centerX, 0.002)
        && nearly(column.userData?.centerXInches, expected.centerX, 0.002)
        && column.userData?.hollowHalfCylinder === true
        && column.userData?.openingFacesRoom === true
        && column.userData?.concaveInterior === true
        && column.userData?.filledDiameterFace === false
        && column.userData?.continuous === false
        && column.userData?.segmented === true
        && column.userData?.alternatesByTier === true
        && column.userData?.tier === expected.tier
        && column.userData?.stationSide === expected.side
        && column.userData?.topFollowsCeiling === false
        && column.userData?.topFollowsShelfUnderside === true
        && column.userData?.topRimIncluded === false
        && column.userData?.verticalGrain === true
        && column.userData?.figuredBurlGrain === false
        && column.userData?.exactSelectedWoodMaterial === true
        && column.userData?.burlVeneer === false
        && column.userData?.materialName === bookcaseMaterial.name
        && nearly(column.userData?.topBackInches, expected.topRear, 0.002)
        && nearly(column.userData?.topFrontInches, expected.topLow, 0.002)
        && nearly(column.userData?.verticalUvOriginInches, 32.4)
        && nearly(column.userData?.topSlopeRisePerRun, 0),
      `West tier ${expected.tier} must contain one forward-open concave walnut segment at the ${expected.side} station.`);
      assert(nearly(bounds.x.min, expected.centerX - expectedColumnRadius, 0.002)
        && nearly(bounds.x.max, expected.centerX + expectedColumnRadius, 0.002)
        && nearly(bounds.y.min, expected.bottom, 0.002)
        && nearly(bounds.y.max, expected.topRear, 0.002)
        && nearly(bounds.z.min, 0, 0.002)
        && nearly(bounds.z.max, expectedColumnRadius, 0.002),
      `West tier ${expected.tier} segment must fill only its shelf opening and rise into the rear underside chamfer.`);
      const columnGeometryData = column.geometry?.userData;
      assert(columnGeometryData?.hollow === true
        && columnGeometryData?.openFront === true
        && columnGeometryData?.diameterClosure === false
        && columnGeometryData?.filledHalfDiscCap === false
        && columnGeometryData?.topFollowsSlope === false
        && columnGeometryData?.topFollowsProfile === true
        && columnGeometryData?.topProfileApplied === true
        && columnGeometryData?.topRimIncluded === false
        && nearly(columnGeometryData?.radius * 12, expectedColumnRadius)
        && nearly(columnGeometryData?.innerRadius * 12, expectedColumnInnerRadius)
        && nearly(columnGeometryData?.wallThickness * 12, expectedColumnWall)
        && nearly(columnGeometryData?.topSlope, 0)
        && nearly(columnGeometryData?.bottom * 12, expected.bottom, 0.002)
        && nearly(columnGeometryData?.topAtBack * 12, expected.topRear, 0.002)
        && nearly(columnGeometryData?.topAtFront * 12, expected.topLow, 0.002)
        && nearly(columnGeometryData?.verticalUvOrigin * 12, 32.4)
        && columnGeometryData?.wallVUsesVerticalUvOrigin === true,
      `West tier ${expected.tier} must be a hollow rimless shell fitted to the shelf underside with continuous veneer mapping.`);
      const testHeight = (expected.bottom + expected.topLow) / 2;
      const frontHits = castInBookcase(column, [expected.centerX, testHeight, expectedColumnRadius + 2], [0, 0, -1]);
      assert(frontHits.length > 0 && nearly(frontHits[0].point.z, expectedColumnWall, 0.02),
        `West tier ${expected.tier} segment must expose its recessed curved interior through an open mouth.`);
      const positions = column.geometry.getAttribute("position");
      const uvs = column.geometry.getAttribute("uv");
      const topVertices = Array.from({ length: positions.count }, (_, vertex) => ({
        x: positions.getX(vertex) * 12 + column.position.x * 12,
        y: positions.getY(vertex) * 12 + column.position.y * 12,
        z: positions.getZ(vertex) * 12 + column.position.z * 12,
        v: uvs.getY(vertex),
      })).filter((vertex) => vertex.y > expected.bottom + 0.01);
      const expectedUndersideAtZ = (z) => expected.topLow + Math.max(0, 2.2 * (1 - z / 3));
      assert(topVertices.length > 0
        && topVertices.every((vertex) => nearly(vertex.y, expectedUndersideAtZ(vertex.z), 0.02))
        && topVertices.some((vertex) => nearly(vertex.z, 0, 0.002) && nearly(vertex.y, expected.topRear, 0.002))
        && topVertices.filter((vertex) => vertex.z >= 3 - 0.002)
          .every((vertex) => nearly(vertex.y, expected.topLow, 0.02)),
      `West tier ${expected.tier} shell top must follow the shelf's 2.2-inch rear chamfer and remain level after z=3 inches.`);
      assert(Array.from({ length: positions.count }, (_, vertex) =>
        nearly(uvs.getY(vertex), (positions.getY(vertex) * 12 - 32.4) / 48, 0.0002)).every(Boolean),
      `West tier ${expected.tier} veneer V coordinates must continue from the shared 32.4-inch datum.`);
      [0.1, 1.5, 2.9, 3.1, 6, 8].forEach((z) => {
        const shelfUndersideHits = castInBookcase(
          westShelves[index],
          [expected.centerX, expected.topLow - 1, z],
          [0, 1, 0],
        );
        assert(shelfUndersideHits.length > 0
          && nearly(shelfUndersideHits[0].point.y, expectedUndersideAtZ(z), 0.02),
        `West tier ${expected.tier} top profile must meet shelf ${expected.tier}'s underside at z=${z} inches without a gap or overlap.`);
      });
      assert(nearly(bounds.y.min, index === 0 ? 32.4 : westShelfBounds[index - 1].y.max, 0.002),
        `West tier ${expected.tier} segment must begin exactly on its counter or lower shelf top.`);
    });
    const expectedWestTopOpenTierBottom = westShelfBounds.at(-1).y.max;
    assert(nearly(westBookcase.userData.topOpenTierBottomInches, expectedWestTopOpenTierBottom, 0.002)
      && nearly(westBookcase.userData.topOpenTierTopInches, expectedWestCeilingBackInches, 0.002)
      && westColumnBounds.every((bounds) => bounds.y.max < expectedWestTopOpenTierBottom - 0.002)
      && westColumns.every((segment) => segment.userData?.tier >= 1 && segment.userData?.tier <= 6)
      && !westBookcase.getObjectByName("West left open concave half-cylinder segment tier 7")
      && !westBookcase.getObjectByName("West right open concave half-cylinder segment tier 7"),
    "West top tier above shelf six must remain completely open from 139.731 to 155.12 inches.");
    assert(westBrassBackBounds.z.max < Math.min(
      ...westShelfBounds.map((bounds) => bounds.z.min),
      ...westColumnBounds.map((bounds) => bounds.z.min),
    ), "The brass sheet must sit physically behind every West shelf and all six alternating hollow segments.");
    const openBayBackingHits = castInBookcase(
      westBrassBack,
      [0, (32.4 + westShelfBounds[0].y.min) / 2, 4],
      [0, 0, -1],
    );
    assert(openBayBackingHits.length > 0 && nearly(openBayBackingHits[0].point.z, -0.06, 0.002),
      "A sightline through the lower open center bay must terminate on the visible brass backing face.");
    const westStationBounds = expectedColumnCenters.map((center) =>
      transformedBoundsInches(westColumns.find((column) => nearly(column.userData.centerXInches, center, 0.002)), westBookcase));
    const westFlatShelfRegions = [
      westStationBounds[0].x.min - (-expectedColumnBayWidth / 2),
      westStationBounds[1].x.min - westStationBounds[0].x.max,
      expectedColumnBayWidth / 2 - westStationBounds[1].x.max,
    ];
    assert(westFlatShelfRegions.every((gap) => nearly(gap, expectedColumnFlatGap, 0.002))
      && nearly(westFlatShelfRegions[0], westFlatShelfRegions[1], 0.002)
      && nearly(westFlatShelfRegions[1], westFlatShelfRegions[2], 0.002),
    "The exposed shelf region left of column 1, between the columns, and right of column 2 must have three equal 11.833333-inch clear widths.");

    const westBounds = objectBoundsInches(westBookcase, westBookcase);
    assert(nearly(westBounds.x.min, -34.75) && nearly(westBounds.x.max, 34.75) && nearly(boundsSizeInches(westBounds, "x"), 69.5), "West reference assembly must remain inside the full 69.5-inch bay.");
    assert(nearly(westBounds.y.min, 0) && nearly(westBounds.y.max, expectedWestCeilingBackInches, 0.002), "West reference assembly must span from the floor to the 155.12-inch brass-backed ceiling datum while leaving its top display tier open.");
    assert(nearly(westBounds.z.min, -0.185) && nearly(westBounds.z.max, 26), "West assembly must include the thin rear brass sheet while retaining the unchanged 26-inch counter projection.");
    assert(nearly(westBounds.y.max, westBrassBackBounds.y.max, 0.002)
      && westColumnBounds.every((bounds) => bounds.y.max < expectedWestTopOpenTierBottom - 0.002),
    "The West brass back must set the assembly top at 155.12 inches while every alternating segment remains below the open top tier.");
    const westWorldOuterEdge = westBookcase.position.x + westCounterBounds.x.min / 12;
    const westWorldInnerEdge = westBookcase.position.x + westCounterBounds.x.max / 12;
    assert(nearly(westWorldOuterEdge, -dimensions.eastWest / 2), "West counter must still reach the adjacent side wall.");
    assert(nearly(westWorldInnerEdge, -fireplaceDimensions.columnWidth / 2), "West counter must still meet the 77-inch fireplace column.");
    assert(westShelfBounds.every((bounds) => nearly(bounds.x.min, -34.75) && nearly(bounds.x.max, 34.75)) && westColumns.every((column) => {
      const bounds = transformedBoundsInches(column, westBookcase);
      return bounds.x.min >= -34.75 && bounds.x.max <= 34.75;
    }), "All West full-bay shelves must terminate at the bay boundaries, and all six half-round segments must stay inside them.");
    const westHardwareFrontInches = transformedBoundsInches(
      westBookcase.getObjectByName("West outer slab door 1 pull"),
      westBookcase,
    ).z.max;
    assert(
      nearly(westShelfBounds[0].z.min, 0)
        && nearly(westColumns[0].userData.backDatumInches, 0)
        && westColumns[0].userData.frontDatumInches < westShelfBounds[0].z.max
        && westShelfBounds[0].z.max < westPlinthBounds.z.max
        && westPlinthBounds.z.max < westCabinetBounds.z.max
        && westCabinetBounds.z.max < westDoors[0].userData.frontDatumInches
        && westDoors[0].userData.frontDatumInches < westHardwareFrontInches
        && westHardwareFrontInches < westCounterBounds.z.max,
      "West reference unit must retain the wall-aligned column back/shelf back < half-round projection < shelf < returned plinth < cabinet < slab face < hardware < counter depth hierarchy.",
    );
    const unexpectedWestMaterials = [];
    westBookcase.traverse((object) => {
      if (!object.isMesh) return;
      if (/ pull(?: standoff [12])?$/.test(object.name)) {
        if (object.material !== westBookcaseHardwareMaterial) unexpectedWestMaterials.push(object.name);
      } else if (object === westCounter) {
        if (object.material !== horizontalBookcaseMaterial) unexpectedWestMaterials.push(object.name);
      } else if (westShelves.includes(object)) {
        if (object.material !== horizontalBookcaseMaterial) unexpectedWestMaterials.push(object.name);
      } else if (object === westBrassBack) {
        if (object.material !== fireplacePatinaMaterial) unexpectedWestMaterials.push(object.name);
      } else if (westColumns.includes(object)) {
        if (object.material !== bookcaseMaterial) unexpectedWestMaterials.push(object.name);
      } else if (object.material !== bookcaseMaterial && object.material !== horizontalBookcaseMaterial) {
        unexpectedWestMaterials.push(object.name);
      }
    });
    assert(unexpectedWestMaterials.length === 0, `West reference unit contains an unexpected finish: ${unexpectedWestMaterials.join(", ")}`);
    bookcaseAudit.west = {
      style: westBookcase.userData.style,
      bayWidthInches: westBookcase.userData.bayWidthInches,
      carcassWidthInches: westBookcase.userData.cabinetFootprintWidthInches,
      overallTopInches: westBounds.y.max,
      shelfPlankCount: westShelves.length,
      displayTierCount: westBookcase.userData.displayTierCount,
      shelfHeightsInches: expectedWestShelfCenters,
      displayClearancesInches: westDisplayClearances,
      brassBackBoundsInches: westBrassBackBounds,
      hollowColumnBoundsInches: westColumns.map((column) => transformedBoundsInches(column, westBookcase)),
      baseFronts: { doors: westDoors.length, drawers: westDrawers.length },
      columnLayout: "six tier-separated segments alternating across two stations",
      topTierSegmentCount: 0,
      projections: {
        openColumnMouth: westColumns[0].userData.frontDatumInches,
        shelf: westShelfBounds[0].z.max,
        plinth: westPlinthBounds.z.max,
        cabinet: westCabinetBounds.z.max,
        slabFace: westDoors[0].userData.frontDatumInches,
        hardware: westHardwareFrontInches,
        counter: westCounterBounds.z.max,
      },
    };

    api.setBookcaseFinish("burl-open");
    assert(api.bookcaseFinish === "burl-open"
      && api.room.root.userData?.bookcaseFinishOption === "burl-open",
    "The public bookcase setter must synchronously restore the burl/open option.");
    const eastBookcase = fireplace.getObjectByName("East built-in bookcase");
    const eastCounter = eastBookcase?.getObjectByName("East projecting counter ledge");
    const eastCabinet = eastBookcase?.getObjectByName("East reference-style base cabinet carcass");
    const eastPlinth = eastBookcase?.getObjectByName("East recessed plinth");
    const eastPlinthReturns = [
      eastBookcase?.getObjectByName("East recessed plinth left return"),
      eastBookcase?.getObjectByName("East recessed plinth right return"),
    ];
    const eastDoors = Array.from({ length: 2 }, (_, index) =>
      eastBookcase?.getObjectByName(`East outer slab door ${index + 1}`));
    const eastDrawers = Array.from({ length: 4 }, (_, index) =>
      eastBookcase?.getObjectByName(`East centered drawer ${index + 1}`));
    const eastShelves = eastBookcase?.children
      .filter((object) => object.userData?.shelf === true)
      .sort((left, right) => left.userData.centerHeightInches - right.userData.centerHeightInches) ?? [];
    const eastColumns = eastBookcase?.children
      .filter((object) => object.userData?.hollowHalfCylinder === true)
      .sort((left, right) => left.userData.tier - right.userData.tier) ?? [];
    assert(eastBookcase?.isGroup && eastBookcase.parent === fireplace,
      "East sculptural bookcase must remain a direct child of the fireplace assembly.");
    assert(nearly(eastBookcase.position.x * 12, 73.25)
      && nearly(eastBookcase.position.x, -westBookcase.position.x),
    "East sculptural bookcase must mirror the West unit at the +73.25-inch station.");
    assert(eastBookcase.userData?.side === "East"
      && eastBookcase.userData?.style === westBookcase.userData.style
      && eastBookcase.userData?.referenceStyle === true
      && eastBookcase.userData?.eastReferenceStyle === true
      && eastBookcase.userData?.westReferenceStyle === false
      && nearly(eastBookcase.userData?.bayWidthInches, 69.5)
      && nearly(eastBookcase.userData?.cabinetFootprintWidthInches, 67.34)
      && nearly(eastBookcase.userData?.ceilingBackInches, expectedWestCeilingBackInches, 0.002)
      && nearly(eastBookcase.userData?.architecturalTopDatumInches, expectedWestCeilingBackInches, 0.002)
      && nearly(eastBookcase.userData?.overallMaxTopInches, expectedWestShelfCenters.at(-1) + 1.25, 0.002)
      && nearly(eastBookcase.userData?.topHeightFeet * 12, expectedWestShelfCenters.at(-1) + 1.25, 0.002),
    "East metadata must distinguish its actual 139.731-inch shelf top from the retained 155.12-inch architectural ceiling datum.");
    assert(eastBookcase.userData?.legacyCrownIncluded === false
      && eastBookcase.userData?.legacyReturnsIncluded === false
      && eastBookcase.userData?.legacyCenterDividerIncluded === false
      && eastBookcase.userData?.shelfBoardCount === 6
      && eastBookcase.userData?.shelfPlankCount === 6
      && eastBookcase.userData?.openShelfRows === 7
      && eastBookcase.userData?.displayTierCount === 7
      && eastBookcase.userData?.halfRoundColumnCount === 6
      && eastBookcase.userData?.hollowHalfCylinderCount === 6
      && eastBookcase.userData?.columnStationCount === 2
      && eastBookcase.userData?.continuousHalfCylinderCount === 0
      && eastBookcase.userData?.alternatingHalfCylinderSegmentCount === 6
      && eastBookcase.userData?.alternatingSegmentedColumns === true
      && eastBookcase.userData?.singleCenteredColumn === false
      && eastBookcase.userData?.pairedColumns === false
      && eastBookcase.userData?.pairedColumnStations === true
      && eastBookcase.userData?.topTierSegmentCount === 0
      && eastBookcase.userData?.topTierEmptyOfColumnSegments === true
      && eastBookcase.userData?.columnTopCap === "rimless piecewise-profiled cuts fitted to shelf undersides"
      && eastBookcase.userData?.columnBottomCapIncluded === false
      && eastBookcase.userData?.columnSegmentBottomCapsOmittedAtCounterAndShelfSupports === true
      && eastBookcase.userData?.baseDoorCount === 2
      && eastBookcase.userData?.baseDrawerCount === 4,
    "East must use six shelves and six alternating hollow column segments across two stations, with no segment in the top tier.");

    const removedEastBackNames = [
      "East single full-bay light-wood shelf back",
      "East single full-bay burl-wood shelf back",
      "East single full-bay burl-veneer shelf back",
    ];
    const eastBrassBack = eastBookcase.getObjectByName("East full-bay patinated-brass shelf back");
    assert(removedEastBackNames.every((name) => !eastBookcase.getObjectByName(name))
      && eastBrassBack?.isMesh
      && eastBrassBack.userData?.bookcaseFinishRole === "backing"
      && eastBrassBack.visible === false,
    "East must retain one hidden brass-option backing mesh while burl/open exposes the painted wall.");
    assert(eastBookcase.userData?.plasterBackExposed === true
      && eastBookcase.userData?.paintedWallBackExposed === true
      && eastBookcase.userData?.limewashWallBackExposed === true
      && eastBookcase.userData?.rightBackingRemoved === true
      && eastBookcase.userData?.upperBackIncluded === false
      && eastBookcase.userData?.backPanelIncluded === false
      && eastBookcase.userData?.backPanelContinuousSinglePanel === false
      && eastBookcase.userData?.backPanelSeamCount === null
      && eastBookcase.userData?.backPanelWidthInches === null
      && eastBookcase.userData?.backPanelBottomInches === null
      && eastBookcase.userData?.backPanelTopInches === null
      && eastBookcase.userData?.backPanelHeightInches === null
      && eastBookcase.userData?.backPanelThicknessInches === null
      && eastBookcase.userData?.backPanelFrontDatumInches === null
      && eastBookcase.userData?.backPanelBackDatumInches === null
      && eastBookcase.userData?.backPanelMaterialName === null
      && eastBookcase.userData?.backPanelTextureAsset === null
      && eastBookcase.userData?.backPanelPhysicalSampleInches === null
      && eastBookcase.userData?.brassBackIncluded === false
      && eastBookcase.userData?.woodBackIncluded === false
      && eastBookcase.userData?.woodBackContinuousSinglePanel === false
      && eastBookcase.userData?.woodBackSeamCount === null
      && eastBookcase.userData?.woodBackMaterialName === null
      && eastBookcase.userData?.woodBackTextureAsset === null
      && eastBookcase.userData?.woodBackUsesDedicatedBurlVeneer === false
      && eastBookcase.userData?.burlBackIncluded === false
      && eastBookcase.userData?.burlBackContinuousSinglePanel === false
      && eastBookcase.userData?.burlBackNonRepeating === false
      && eastBookcase.userData?.burlBackColorBlend === null
      && eastBookcase.userData?.burlBackAverageSrgb === null,
    "East group metadata must explicitly remove every former wood, burl, and brass backboard and expose the painted plaster wall.");

    assert(eastShelves.length === 6
      && eastBookcase.userData.shelfCentersInches.every((center, index) => nearly(center, expectedWestShelfCenters[index], 0.002))
      && eastBookcase.userData.shelfMaterialName === eastBurlShelfMaterial.name
      && eastBookcase.userData.shelvesUseSelectedLightWalnut === false
      && eastBookcase.userData.shelvesUseBurlVeneer === true
      && eastBookcase.userData.burlShelfCount === 6
      && eastBookcase.userData.burlColumnSegmentCount === 6
      && eastBookcase.userData.columnsUseBurlVeneer === true
      && eastBookcase.userData.columnMaterialName === eastBurlShelfMaterial.name
      && eastBookcase.userData.columnUsesExactSelectedWalnutMaterial === false
      && eastBookcase.userData.baseUsesBurlVeneer === true
      && eastBookcase.userData.lowerCabinetUsesBurlVeneer === true
      && eastBookcase.userData.burlBaseMeshCount === 11
      && eastBookcase.userData.burlLowerCabinetMeshCount === 11
      && eastBookcase.userData.burlTotalMeshCount === 23
      && eastBookcase.userData.baseVerticalMaterialName === eastBurlShelfMaterial.name
      && eastBookcase.userData.baseHorizontalMaterialName === eastBurlShelfMaterial.name
      && eastBookcase.userData.basePlinthUsesSelectedLightWalnut === false
      && eastBookcase.userData.baseDoorsUseSelectedLightWalnut === false
      && eastBookcase.userData.baseDrawersUseSelectedLightWalnut === false
      && eastBookcase.userData.counterMaterialName === eastBurlShelfMaterial.name
      && eastBookcase.userData.counterSingleSelectedWalnutMaterial === false
      && eastBookcase.userData.counterUsesBurlVeneer === true
      && eastBookcase.userData.burlShelfTextureAsset === "assets/textures/living-room-east-burl-shelf-albedo.png"
      && JSON.stringify(eastBookcase.userData.burlShelfPhysicalSampleInches) === JSON.stringify([48, 48])
      && eastBookcase.userData.burlShelfColorBlend === "50% warm reference burl and 50% existing cool grey-brown walnut",
    "East must retain its geometry while assigning the same burl family to six shelves, six alternating segments, and all eleven lower-cabinet wood pieces.");
    const eastShelfBounds = eastShelves.map((shelf) => transformedBoundsInches(shelf, eastBookcase));
    eastShelves.forEach((shelf, index) => {
      const bounds = eastShelfBounds[index];
      const westBoundsForShelf = westShelfBounds[index];
      const positions = shelf.geometry?.getAttribute?.("position");
      const westPositions = westShelves[index].geometry?.getAttribute?.("position");
      assert(shelf.name === `East full-bay beveled shelf ${index + 1}`
        && shelf.material === eastBurlShelfMaterial
        && shelf.userData?.grainDirection === "figured burl"
        && shelf.userData?.materialName === eastBurlShelfMaterial.name
        && shelf.userData?.selectedLightWalnut === false
        && shelf.userData?.burlVeneer === true
        && shelf.userData?.burlTextureAsset === "assets/textures/living-room-east-burl-shelf-albedo.png"
        && JSON.stringify(shelf.userData?.burlPhysicalSampleInches) === JSON.stringify([48, 48])
        && shelf.userData?.burlColorBlend === "50% warm reference burl and 50% existing cool grey-brown walnut"
        && shelf.userData?.faceAwareMappedUv === true
        && shelf.userData?.allFourEdgesChamfered === true
        && shelf.userData?.fullTopFootprint === true
        && shelf.userData?.touchesEastWall === true
        && shelf.userData?.touchesFireplaceBrassBoundary === true,
      `East shelf ${index + 1} must use midpoint burl at physical scale while retaining all four underside chamfers.`);
      assert(["x", "y", "z"].every((axis) =>
        nearly(bounds[axis].min, westBoundsForShelf[axis].min, 0.002)
          && nearly(bounds[axis].max, westBoundsForShelf[axis].max, 0.002)),
      `East shelf ${index + 1} must match the West shelf's full-bay proportions and elevation.`);
      assert(positions?.count === westPositions?.count
        && Array.from({ length: positions?.count ?? 0 }, (_, vertex) =>
          nearly(positions.getX(vertex), westPositions.getX(vertex), 0.0001)
            && nearly(positions.getY(vertex), westPositions.getY(vertex), 0.0001)
            && nearly(positions.getZ(vertex), westPositions.getZ(vertex), 0.0001)).every(Boolean),
      `East shelf ${index + 1} must share the exact dramatic chamfered geometry used on West.`);
    });
    const eastBurlMaterialUsers = [];
    eastBookcase.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (materials.includes(eastBurlShelfMaterial)) eastBurlMaterialUsers.push(object);
    });
    const eastBurlBaseMeshes = [
      eastPlinth,
      ...eastPlinthReturns,
      eastCabinet,
      eastCounter,
      ...eastDoors,
      ...eastDrawers,
    ];
    const expectedEastBurlUsers = [...eastShelves, ...eastColumns, ...eastBurlBaseMeshes];
    assert(eastBurlBaseMeshes.length === 11
      && eastBurlBaseMeshes.every(Boolean)
      && eastBurlMaterialUsers.length === 23
      && eastBurlMaterialUsers.every((object) => expectedEastBurlUsers.includes(object))
      && expectedEastBurlUsers.every((object) => eastBurlMaterialUsers.includes(object)),
    "The dedicated burl material must appear on exactly six East shelves, six semicircle segments, and eleven lower-cabinet wood meshes within the East unit.");

    const expectedEastSegmentSides = ["left", "right", "left", "right", "left", "right"];
    const expectedEastSegmentBounds = expectedWestShelfCenters.map((shelfCenter, index) => ({
      tier: index + 1,
      side: expectedEastSegmentSides[index],
      centerX: expectedColumnCenters[index % 2],
      bottom: index === 0 ? 32.4 : expectedWestShelfCenters[index - 1] + 1.25,
      topLow: shelfCenter - 1.25,
      topRear: shelfCenter - 1.25 + 2.2,
    }));
    assert(eastColumns.length === 6
      && eastBookcase.userData.columnCentersInches.length === 2
      && eastBookcase.userData.columnCentersInches.every((center, index) => nearly(center, expectedColumnCenters[index], 0.002))
      && nearly(eastBookcase.userData.columnCenterOffsetInches, expectedColumnCenterOffset, 0.002)
      && nearly(eastBookcase.userData.equalFlatRegionWidthInches, expectedColumnFlatGap, 0.002)
      && eastBookcase.userData.flatRegionWidthsInches.every((gap) => nearly(gap, expectedColumnFlatGap, 0.002))
      && eastBookcase.userData.stationGridFlatRegionWidthsInches.every((gap) => nearly(gap, expectedColumnFlatGap, 0.002))
      && eastBookcase.userData.equalStationGridFlatRegions === true
      && eastBookcase.userData.equalLeftRightFlatRegions === false
      && eastBookcase.userData.equalLeftCenterRightFlatRegions === false
      && eastBookcase.userData.alternatingSegmentsEqualHeights === true
      && eastBookcase.userData.columnEqualTopHeights === false
      && JSON.stringify(eastBookcase.userData.alternatingSegmentSidesByTier) === JSON.stringify(expectedEastSegmentSides),
    "East must restore the two 11.833-inch-spaced stations and alternate one segment per tier from left to right.");
    assert(eastBookcase.userData.alternatingColumnSegments.length === 6
      && eastBookcase.userData.alternatingColumnSegments.every((segment, index) => {
        const expected = expectedEastSegmentBounds[index];
        return segment.tier === expected.tier
          && segment.side === expected.side
          && segment.stationIndex === index % 2
          && nearly(segment.centerXInches, expected.centerX, 0.002)
          && nearly(segment.bottomInches, expected.bottom, 0.002)
          && nearly(segment.topLowInches, expected.topLow, 0.002)
          && nearly(segment.topRearInches, expected.topRear, 0.002)
          && nearly(segment.clearHeightInches, expectedWestShelfClearGapInches, 0.002)
          && nearly(segment.maximumRearHeightInches, expectedWestShelfClearGapInches + 2.2, 0.002);
      }),
    "East segment schedule metadata must place one equal-height shell in each of the first six clear shelf tiers.");
    const eastColumnBounds = eastColumns.map((column) => transformedBoundsInches(column, eastBookcase));
    const castInEastBookcase = (object, originInches, direction) => {
      const origin = eastBookcase.localToWorld(new Vector3(...originInches).multiplyScalar(1 / 12));
      const worldDirection = new Vector3(...direction).transformDirection(eastBookcase.matrixWorld);
      return new Raycaster(origin, worldDirection).intersectObject(object, false).map((hit) => ({
        point: eastBookcase.worldToLocal(hit.point.clone()).multiplyScalar(12),
        distanceInches: hit.distance * 12,
      }));
    };
    eastColumns.forEach((column, index) => {
      const bounds = eastColumnBounds[index];
      const expected = expectedEastSegmentBounds[index];
      assert(column.name === `East ${expected.side} open concave half-cylinder segment tier ${expected.tier}`
        && column.material === eastBurlShelfMaterial
        && nearly(column.position.x * 12, expected.centerX, 0.002)
        && nearly(column.userData?.centerXInches, expected.centerX, 0.002)
        && column.userData?.hollowHalfCylinder === true
        && column.userData?.openingFacesRoom === true
        && column.userData?.concaveInterior === true
        && column.userData?.filledDiameterFace === false
        && column.userData?.continuous === false
        && column.userData?.segmented === true
        && column.userData?.alternatesByTier === true
        && column.userData?.tier === expected.tier
        && column.userData?.stationSide === expected.side
        && column.userData?.topFollowsCeiling === false
        && column.userData?.topFollowsShelfUnderside === true
        && column.userData?.topRimIncluded === false
        && column.userData?.verticalGrain === false
        && column.userData?.figuredBurlGrain === true
        && column.userData?.exactSelectedWoodMaterial === false
        && column.userData?.burlVeneer === true
        && column.userData?.burlTextureAsset === "assets/textures/living-room-east-burl-shelf-albedo.png"
        && JSON.stringify(column.userData?.burlPhysicalSampleInches) === JSON.stringify([48, 48])
        && column.userData?.burlColorBlend === "50% warm reference burl and 50% existing cool grey-brown walnut"
        && column.userData?.materialName === eastBurlShelfMaterial.name
        && nearly(column.userData?.topBackInches, expected.topRear, 0.002)
        && nearly(column.userData?.topFrontInches, expected.topLow, 0.002)
        && nearly(column.userData?.verticalUvOriginInches, 32.4)
        && nearly(column.userData?.topSlopeRisePerRun, 0),
      `East tier ${expected.tier} must contain one forward-open concave burl segment at the ${expected.side} station.`);
      assert(nearly(bounds.x.min, expected.centerX - expectedColumnRadius, 0.002)
        && nearly(bounds.x.max, expected.centerX + expectedColumnRadius, 0.002)
        && nearly(bounds.y.min, expected.bottom, 0.002)
        && nearly(bounds.y.max, expected.topRear, 0.002)
        && nearly(bounds.z.min, 0, 0.002)
        && nearly(bounds.z.max, expectedColumnRadius, 0.002),
      `East tier ${expected.tier} segment must fill only its shelf opening and rise into the rear underside chamfer at the correct station.`);
      const columnGeometryData = column.geometry?.userData;
      assert(columnGeometryData?.hollow === true
        && columnGeometryData?.openFront === true
        && columnGeometryData?.diameterClosure === false
        && columnGeometryData?.filledHalfDiscCap === false
        && columnGeometryData?.topFollowsSlope === false
        && columnGeometryData?.topFollowsProfile === true
        && columnGeometryData?.topProfileApplied === true
        && columnGeometryData?.topRimIncluded === false
        && nearly(columnGeometryData?.topSlope, 0)
        && nearly(columnGeometryData?.bottom * 12, expected.bottom, 0.002)
        && nearly(columnGeometryData?.topAtBack * 12, expected.topRear, 0.002)
        && nearly(columnGeometryData?.topAtFront * 12, expected.topLow, 0.002)
        && nearly(columnGeometryData?.verticalUvOrigin * 12, 32.4)
        && columnGeometryData?.wallVUsesVerticalUvOrigin === true,
      `East tier ${expected.tier} must be a hollow rimless shell whose top follows the shelf underside and whose veneer remains vertically continuous.`);
      const testHeight = (expected.bottom + expected.topLow) / 2;
      const frontHits = castInEastBookcase(column, [expected.centerX, testHeight, expectedColumnRadius + 2], [0, 0, -1]);
      assert(frontHits.length > 0 && nearly(frontHits[0].point.z, expectedColumnWall, 0.02),
        `East tier ${expected.tier} segment must expose its recessed curved interior through an open mouth.`);
      const positions = column.geometry.getAttribute("position");
      const uvs = column.geometry.getAttribute("uv");
      const topVertices = Array.from({ length: positions.count }, (_, vertex) => ({
        x: positions.getX(vertex) * 12 + column.position.x * 12,
        y: positions.getY(vertex) * 12 + column.position.y * 12,
        z: positions.getZ(vertex) * 12 + column.position.z * 12,
        v: uvs.getY(vertex),
      })).filter((vertex) => vertex.y > expected.bottom + 0.01);
      const expectedUndersideAtZ = (z) =>
        expected.topLow + Math.max(0, 2.2 * (1 - z / 3));
      assert(topVertices.length > 0
        && topVertices.every((vertex) => nearly(vertex.y, expectedUndersideAtZ(vertex.z), 0.02))
        && topVertices.some((vertex) => nearly(vertex.z, 0, 0.002) && nearly(vertex.y, expected.topRear, 0.002))
        && topVertices.filter((vertex) => vertex.z >= 3 - 0.002)
          .every((vertex) => nearly(vertex.y, expected.topLow, 0.02)),
      `East tier ${expected.tier} shell top must follow the shelf's 2.2-inch rear chamfer over z=0..3 and stay level through z=3..8.5.`);
      assert(Array.from({ length: positions.count }, (_, vertex) =>
        nearly(uvs.getY(vertex), (positions.getY(vertex) * 12 - 32.4) / 48, 0.0002)).every(Boolean),
      `East tier ${expected.tier} veneer V coordinates must continue from the shared 32.4-inch datum across all separated segments.`);
      [0.1, 1.5, 2.9, 3.1, 6, 8].forEach((z) => {
        const shelfUndersideHits = castInEastBookcase(
          eastShelves[index],
          [expected.centerX, expected.topLow - 1, z],
          [0, 1, 0],
        );
        assert(shelfUndersideHits.length > 0
          && nearly(shelfUndersideHits[0].point.y, expectedUndersideAtZ(z), 0.02),
        `East tier ${expected.tier} top profile must meet shelf ${expected.tier}'s actual underside at z=${z} inches without a gap or overlap.`);
      });
      assert(nearly(bounds.y.min, index === 0 ? 32.4 : eastShelfBounds[index - 1].y.max, 0.002),
        `East tier ${expected.tier} segment must begin exactly on its counter or lower shelf top.`);
    });
    assert(westColumns.every((westSegment, index) => {
      const eastSegment = eastColumns[index];
      const westSegmentBounds = westColumnBounds[index];
      const eastSegmentBounds = eastColumnBounds[index];
      return westSegment.userData?.tier === eastSegment.userData?.tier
        && westSegment.userData?.stationSide !== eastSegment.userData?.stationSide
        && nearly(westSegment.position.x, -eastSegment.position.x, 0.0002)
        && nearly(westSegmentBounds.y.min, eastSegmentBounds.y.min, 0.002)
        && nearly(westSegmentBounds.y.max, eastSegmentBounds.y.max, 0.002)
        && nearly(westSegmentBounds.z.min, eastSegmentBounds.z.min, 0.002)
        && nearly(westSegmentBounds.z.max, eastSegmentBounds.z.max, 0.002)
        && westSegment.userData?.topFollowsShelfUnderside === eastSegment.userData?.topFollowsShelfUnderside
        && westSegment.userData?.topRimIncluded === eastSegment.userData?.topRimIncluded;
    })
      && expectedWestSegmentSides.every((side, index) => side !== expectedEastSegmentSides[index]),
    "West and East must use opposite station sides in every tier while retaining identical heights, depths, and rimless shelf-underprofile cuts.");
    const expectedTopOpenTierBottom = eastShelfBounds.at(-1).y.max;
    assert(nearly(eastBookcase.userData.topOpenTierBottomInches, expectedTopOpenTierBottom, 0.002)
      && nearly(eastBookcase.userData.topOpenTierTopInches, expectedWestCeilingBackInches, 0.002)
      && eastColumnBounds.every((bounds) => bounds.y.max < expectedTopOpenTierBottom - 0.002)
      && eastColumns.every((segment) => segment.userData?.tier >= 1 && segment.userData?.tier <= 6)
      && !eastBookcase.getObjectByName("East left open concave half-cylinder segment tier 7")
      && !eastBookcase.getObjectByName("East right open concave half-cylinder segment tier 7"),
    "East top tier above shelf six must remain completely open from 139.731 to 155.12 inches.");
    const eastOpenBayWallHits = castInEastBookcase(
      northWall,
      [0, (32.4 + eastShelfBounds[0].y.min) / 2, 4],
      [0, 0, -1],
    );
    assert(northWall.material === api.room.materials.plaster
      && eastOpenBayWallHits.length > 0
      && nearly(eastOpenBayWallHits[0].point.z, -0.24, 0.01),
    "A sightline through the unobstructed East lower center bay must terminate on the exposed warm-greige plaster wall.");

    const eastCounterBounds = transformedBoundsInches(eastCounter, eastBookcase);
    const eastCabinetBounds = transformedBoundsInches(eastCabinet, eastBookcase);
    const eastPlinthBounds = transformedBoundsInches(eastPlinth, eastBookcase);
    const eastPlinthReturnBounds = eastPlinthReturns.map((object) => transformedBoundsInches(object, eastBookcase));
    const eastRegisteredBurlBoxes = [
      eastPlinth,
      ...eastPlinthReturns,
      eastCabinet,
      ...eastDoors,
      ...eastDrawers,
    ];
    assert(eastCounter?.material === eastBurlShelfMaterial
      && eastCabinet?.material === eastBurlShelfMaterial
      && eastPlinth?.material === eastBurlShelfMaterial
      && eastPlinthReturns.every((object) => object?.material === eastBurlShelfMaterial)
      && ["x", "y", "z"].every((axis) =>
        nearly(eastCounterBounds[axis].min, westCounterBounds[axis].min, 0.002)
          && nearly(eastCounterBounds[axis].max, westCounterBounds[axis].max, 0.002))
      && ["x", "y", "z"].every((axis) =>
        nearly(eastCabinetBounds[axis].min, westCabinetBounds[axis].min, 0.002)
          && nearly(eastCabinetBounds[axis].max, westCabinetBounds[axis].max, 0.002))
      && ["x", "y", "z"].every((axis) =>
        nearly(eastPlinthBounds[axis].min, westPlinthBounds[axis].min, 0.002)
          && nearly(eastPlinthBounds[axis].max, westPlinthBounds[axis].max, 0.002))
      && eastPlinthReturnBounds.every((bounds, index) => ["x", "y", "z"].every((axis) =>
        nearly(bounds[axis].min, westPlinthReturnBounds[index][axis].min, 0.002)
          && nearly(bounds[axis].max, westPlinthReturnBounds[index][axis].max, 0.002))),
    "East counter, base carcass, and returned plinth must retain the refined West geometry while using the dedicated burl veneer.");
    assert(eastDoors.every((door, index) => door?.isMesh
      && door.material === eastBurlShelfMaterial
      && dimensionsMatchInches(door, [
        westBookcase.userData.baseOuterDoorWidthInches,
        westBookcase.userData.baseFrontHeightInches,
        westBookcase.userData.baseFaceThicknessInches,
      ])
      && nearly(door.position.x, westDoors[index].position.x)
      && nearly(door.position.y, westDoors[index].position.y))
      && eastDrawers.every((drawer, index) => drawer?.isMesh
        && drawer.material === eastBurlShelfMaterial
        && dimensionsMatchInches(drawer, [
          westBookcase.userData.baseCenteredDrawerWidthInches,
          westBookcase.userData.baseDrawerFaceHeightInches,
          westBookcase.userData.baseFaceThicknessInches,
        ])
        && nearly(drawer.position.x, westDrawers[index].position.x)
        && nearly(drawer.position.y, westDrawers[index].position.y)),
    "East base must mirror the refined two-door and four-drawer West layout in the dedicated burl veneer.");
    eastRegisteredBurlBoxes.forEach((mesh) => {
      assert(mesh?.material === eastBurlShelfMaterial
        && mesh.userData?.burlVeneer === true
        && mesh.userData?.materialName === eastBurlShelfMaterial.name
        && mesh.userData?.textureAsset === "assets/textures/living-room-east-burl-shelf-albedo.png"
        && JSON.stringify(mesh.userData?.physicalTextureSampleInches) === JSON.stringify([48, 48])
        && mesh.userData?.physicallyScaledUvs === true
        && mesh.userData?.groupRegisteredFrontVeneer === true,
      `${mesh?.name ?? "Missing East lower box"} must use the shared, group-registered 48-inch burl mapping.`);
      const positions = mesh.geometry.getAttribute("position");
      const normals = mesh.geometry.getAttribute("normal");
      const uvs = mesh.geometry.getAttribute("uv");
      const registrationOriginX = -69.5 / 24;
      assert(Array.from({ length: positions.count }, (_, vertex) => {
        const x = mesh.position.x + positions.getX(vertex);
        const y = mesh.position.y + positions.getY(vertex);
        const z = mesh.position.z + positions.getZ(vertex);
        const normalX = Math.abs(normals.getX(vertex));
        const normalY = Math.abs(normals.getY(vertex));
        const expectedUv = normalX > 0.5
          ? [z / 4, y / 4]
          : normalY > 0.5
            ? [(x - registrationOriginX) / 4, z / 4]
            : [(x - registrationOriginX) / 4, y / 4];
        return nearly(uvs.getX(vertex), expectedUv[0], 0.0002)
          && nearly(uvs.getY(vertex), expectedUv[1], 0.0002);
      }).every(Boolean),
      `${mesh.name} must carry actual continuous four-foot physical UV coordinates, not only metadata.`);
    });
    assert(eastRegisteredBurlBoxes.length === 10
      && eastCounter.userData?.burlVeneer === true
      && eastCounter.userData?.materialName === eastBurlShelfMaterial.name
      && eastCounter.userData?.textureAsset === "assets/textures/living-room-east-burl-shelf-albedo.png"
      && JSON.stringify(eastCounter.userData?.physicalTextureSampleInches) === JSON.stringify([48, 48])
      && eastCounter.userData?.physicallyScaledUvs === true
      && eastCounter.geometry?.userData?.physicalScaleUvs === true
      && nearly(eastCounter.geometry?.userData?.veneerTileFeet, 4),
    "East lower millwork must use ten registered box mappings plus the counter's existing continuous four-foot chamfer mapping.");
    const eastHardwareMeshes = [];
    eastBookcase.traverse((object) => {
      if (object.isMesh && / pull(?: standoff [12])?$/.test(object.name)) eastHardwareMeshes.push(object);
    });
    assert(eastHardwareMeshes.length === 18
      && eastHardwareMeshes.every((object) => object.material === westBookcaseHardwareMaterial),
    "East must use six satin-bronze pulls with twelve matching standoffs as its only non-wood cabinet finish.");
    const unexpectedEastMaterials = [];
    eastBookcase.traverse((object) => {
      if (!object.isMesh) return;
      if (object.userData?.bookcaseFinishRole === "backing" && object.visible === false) return;
      if (![westBookcaseHardwareMaterial, eastBurlShelfMaterial].includes(object.material)) {
        unexpectedEastMaterials.push(object.name);
      }
    });
    assert(unexpectedEastMaterials.length === 0,
      `East sculptural bookcase contains a finish outside its 23 burl feature-millwork meshes or satin hardware: ${unexpectedEastMaterials.join(", ")}`);
    assert(!eastBookcase.children.some((object) => object.visible !== false && object.material === fireplacePatinaMaterial),
      "East burl/open shelving must expose no visible brass cladding while its painted wall backing remains visible.");
    const legacyEastNames = [
      "East bookcase recessed grey-walnut back",
      "East bookcase 24-inch niche crown",
      "East bookcase outer deep niche return",
      "East bookcase inner deep niche return",
      "East bookcase center divider",
      "East grey-walnut 24-inch base cabinet",
      "East grey-walnut projecting counter ledge",
      ...Array.from({ length: 4 }, (_, index) => `East base raised door ${index + 1}`),
      ...Array.from({ length: 4 }, (_, index) => `East base recessed panel ${index + 1}`),
      ...Array.from({ length: 4 }, (_, index) => `East base pull ${index + 1}`),
      ...Array.from({ length: 5 }, (_, index) => `East bookcase 14-inch shelf ${index + 1}`),
    ];
    assert(legacyEastNames.every((name) => !eastBookcase.getObjectByName(name)),
      "East must not retain any legacy crowned-case, raised-panel, or five-shelf parts.");
    const eastBounds = objectBoundsInches(eastBookcase, eastBookcase, { visibleOnly: true });
    assert(nearly(eastBounds.x.min, westBounds.x.min, 0.002)
      && nearly(eastBounds.x.max, westBounds.x.max, 0.002)
      && nearly(eastBounds.y.min, 0)
      && nearly(eastBounds.y.max, expectedTopOpenTierBottom, 0.002)
      && nearly(eastBounds.y.max, eastBookcase.userData.overallMaxTopInches, 0.002)
      && nearly(eastBounds.z.min, 0, 0.002)
      && nearly(eastBounds.z.max, westBounds.z.max, 0.002),
    "With its back removed and top tier open, the East assembly must end at shelf six while retaining the established bay width and counter depth.");
    assert(nearly(eastBookcase.position.x + eastCounterBounds.x.min / 12, fireplaceDimensions.columnWidth / 2)
      && nearly(eastBookcase.position.x + eastCounterBounds.x.max / 12, dimensions.eastWest / 2),
    "East counter and shelf bay must span exactly from the fireplace column to the east wall.");
    bookcaseAudit.east = {
      style: eastBookcase.userData.style,
      bayWidthInches: eastBookcase.userData.bayWidthInches,
      carcassWidthInches: eastBookcase.userData.cabinetFootprintWidthInches,
      overallTopInches: eastBounds.y.max,
      shelfPlankCount: eastShelves.length,
      displayTierCount: eastBookcase.userData.displayTierCount,
      shelfHeightsInches: eastBookcase.userData.shelfCentersInches,
      architecturalTopDatumInches: eastBookcase.userData.architecturalTopDatumInches,
      paintedWallBackExposed: eastBookcase.userData.paintedWallBackExposed,
      shelfMaterial: eastBurlShelfMaterial.name,
      shelfTexturePixels: [eastBurlShelfMap.image.naturalWidth, eastBurlShelfMap.image.naturalHeight],
      burlShelfCount: eastShelves.length,
      burlColumnSegmentCount: eastColumns.length,
      totalBurlMeshCount: eastBurlMaterialUsers.length,
      hollowColumnBoundsInches: eastColumnBounds,
      baseFronts: { doors: eastDoors.length, drawers: eastDrawers.length },
      shelfGeometryAndBaseMirrorWest: true,
      columnLayout: "six tier-separated segments alternating across two stations",
      topTierSegmentCount: 0,
    };

    const kitchenNames = [];
    const kitchenGeometryNames = [];
    root.traverse((object) => {
      if (/kitchen/i.test(object.name || "")) kitchenNames.push(object.name);
      if (/kitchen/i.test(object.geometry?.name || "")) {
        kitchenGeometryNames.push(object.geometry.name);
      }
    });
    assert(kitchenNames.length === 0, `Kitchen-named scene objects found: ${kitchenNames.join(", ")}`);
    assert(
      kitchenGeometryNames.length === 0,
      `Kitchen-named geometry found: ${kitchenGeometryNames.join(", ")}`,
    );

    expectedViews.forEach((name) => {
      const view = viewFor(name);
      const runtimeName = runtimeNameFor(name);
      assert(view?.position && view?.target, `Missing living-room view: ${name}`);
      assert(runtimeName, `No runtime name for living-room view: ${name}`);
      api.applyView(runtimeName, true);
      assert(
        api.camera.position.distanceTo(view.position) < 0.01,
        `Living-room view did not apply: ${name}`,
      );
    });

    const expectedControls = ["hero", "fireplace", "window", "doors", "kitchen", "plan"];
    const controls = [...document.querySelectorAll("[data-view]")].map((element) => element.dataset.view);
    expectedControls.forEach((name) => {
      assert(controls.includes(name), `Missing living-room view control: ${name}`);
    });
    const openingView = viewFor("opening");
    api.applyView("hero", true);
    api.applyView("kitchen", true);
    assert(
      api.camera.position.distanceTo(openingView.position) < 0.01,
      "The kitchen view alias must point to the open east-wall passage.",
    );

    return {
      route: location.pathname,
      root: root.name,
      views: expectedViews,
      objects: expectedObjects,
      positions,
      oppositePairs: layout.oppositePairs,
      fireplaceMeasurements: {
        width: chimneyWidth,
        frontHeight: chimneyFrontHeight,
        backHeight: chimneyBackHeight,
        depth: chimneyDepth,
        slopeRisePerRun: fireplaceMeasurements.measuredSlopeRisePerRun,
        slopeAngleDegrees: fireplaceMeasurements.measuredSlopeAngleDegrees,
        linearOpeningWidth: fireboxWidth,
        linearOpeningHeight: fireboxHeight,
        linearOpeningBottom: fireboxBounds.min,
        linearOpeningTop: fireboxBounds.max,
        linearOpeningAspectRatio: fireboxAspectRatio,
        televisionIncluded: fireplaceMeasurements.televisionIncluded,
        decorativeMantelIncluded: fireplaceMeasurements.decorativeMantelIncluded,
        legacyAppliedSurroundIncluded: fireplaceMeasurements.legacyAppliedSurroundIncluded,
        hearthIncluded: fireplaceMeasurements.hearthIncluded,
      },
      patagoniaSlab: {
        dimensionsInches: patagoniaSlab.userData.dimensionsInches,
        boundsInches: { x: slabBoundsX, y: slabBoundsY, z: slabBoundsZ },
        texturePixels: patagoniaSlab.userData.texturePixels,
        textureAsset: patagoniaSlab.userData.textureAsset,
        anisotropy: patagoniaMap.anisotropy,
        singleSlab: patagoniaSlab.userData.singleSlab,
      },
      ceiling: {
        slopeRisePerRun: ceiling.userData.slopeRisePerRun,
        slopeAngleDegrees: ceiling.userData.slopeAngleDegrees,
        flatCenterWidthFeet: ceiling.userData.flatCenterWidthFeet,
      },
      archedWindowInches: {
        ...windowSchedule,
        finishedCasingWidth: archedWindow.userData.finishedCasingWidthInches,
        finishedCasingBottom: archedWindow.userData.finishedCasingBottomHeightInches,
        finishedCasingApex: archedWindow.userData.finishedCasingApexHeightInches,
        mullionTops: windowMullionTops,
      },
      frenchDoorsInches: {
        openingWidth: frenchDoors.userData.openingWidthInches,
        openingHeight: frenchDoors.userData.openingHeightInches,
        leafHeight: frenchDoors.userData.leafHeightInches,
        transomHeight: frenchDoors.userData.transomHeightInches,
        finishedCasingWidth: frenchDoors.userData.finishedCasingWidthInches,
        finishedCasingHeight: frenchDoors.userData.finishedCasingHeightInches,
        clearTransomBounds: doorTransomBounds,
      },
      bookcaseProjectionsInches: bookcaseAudit,
      kitchenBuilt: layout.kitchenBuilt,
      kitchenNames,
      kitchenGeometryNames,
    };
  }, { expectedObjects: requiredObjects, expectedViews: requiredViews });

  const finishCycle = ["grey-brass", "brass-burl-open", "burl-open"];
  const bookcaseIdentityBaseline = await page.evaluate(() => {
    const api = window.__LIVING_ROOM__;
    const groups = [api.room.bookcases.west, api.room.bookcases.east];
    const managedMeshes = [];
    const hardwareMeshes = [];
    groups.forEach((group) => {
      group.traverse((object) => {
        if (!object.isMesh) return;
        if (object.userData?.bookcaseFinishManaged) managedMeshes.push(object);
        if (/ pull(?: standoff [12])?$/.test(object.name)) hardwareMeshes.push(object);
      });
    });
    const identity = (mesh) => ({
      name: mesh.name,
      uuid: mesh.uuid,
      geometryUuid: mesh.geometry?.uuid ?? null,
    });
    const hardwareIdentity = (mesh) => ({
      ...identity(mesh),
      materialUuid: mesh.material?.uuid ?? null,
    });
    const fireplaceBrass = api.room.materials.fireplacePatinatedBrass;
    return {
      groups: Object.fromEntries(groups.map((group) => [group.userData.side, group.uuid])),
      managedMeshes: managedMeshes.map(identity).sort((left, right) => left.name.localeCompare(right.name)),
      hardwareMeshes: hardwareMeshes.map(hardwareIdentity).sort((left, right) => left.name.localeCompare(right.name)),
      fireplaceBrass: {
        materialUuid: fireplaceBrass.uuid,
        mapUuid: fireplaceBrass.map?.uuid,
        roughnessMapUuid: fireplaceBrass.roughnessMap?.uuid,
        metalnessMapUuid: fireplaceBrass.metalnessMap?.uuid,
      },
    };
  });

  const bookcaseFinishAudits = [];
  for (const optionId of finishCycle) {
    await page.locator(`.bookcase-option:has(input[name="bookcase-finish"][value="${optionId}"])`).click();
    await page.waitForFunction((expectedOptionId) => {
      const api = window.__LIVING_ROOM__;
      const checked = document.querySelector("input[name='bookcase-finish']:checked");
      return api?.bookcaseFinish === expectedOptionId
        && api?.room?.bookcaseFinishOption === expectedOptionId
        && api?.root?.userData?.bookcaseFinishOption === expectedOptionId
        && document.body.dataset.bookcaseFinish === expectedOptionId
        && checked?.value === expectedOptionId;
    }, optionId);
    await page.evaluate(() => window.__LIVING_ROOM__.renderOnce());

    const optionAudit = await page.evaluate(({ expectedOptionId, identityBaseline }) => {
      const api = window.__LIVING_ROOM__;
      const room = api.room;
      const assert = (condition, message) => {
        if (!condition) throw new Error(message);
      };
      const groups = [room.bookcases.west, room.bookcases.east];
      const expectedIds = ["burl-open", "grey-brass", "brass-burl-open"];
      const expectedRoleCountsPerSide = {
        shelf: 6,
        column: 6,
        "cabinet-horizontal": 6,
        "cabinet-vertical": 5,
        backing: 1,
      };
      const expectedFinishes = {
        "burl-open": { shelves: "burl", columns: "burl", cabinet: "burl", backing: "none" },
        "grey-brass": { shelves: "grey-wood", columns: "grey-wood", cabinet: "grey-wood", backing: "brass" },
        "brass-burl-open": { shelves: "brass", columns: "burl", cabinet: "burl", backing: "none" },
      };
      const expectedDistribution = {
        "burl-open": { burl: 46, greyHorizontal: 0, greyVertical: 0, shelfBrass: 0 },
        "grey-brass": { burl: 0, greyHorizontal: 24, greyVertical: 22, shelfBrass: 0 },
        "brass-burl-open": { burl: 34, greyHorizontal: 0, greyVertical: 0, shelfBrass: 12 },
      }[expectedOptionId];
      const option = room.bookcaseFinishOptions.find(({ id }) => id === expectedOptionId);
      assert(JSON.stringify(api.bookcaseFinishOptions) === JSON.stringify(expectedIds)
        && JSON.stringify(room.bookcaseFinishOptions.map(({ id }) => id)) === JSON.stringify(expectedIds),
      "The DOM runtime and room model must retain the same three ordered finish option IDs.");
      assert(option
        && option.shelves === expectedFinishes[expectedOptionId].shelves
        && option.columns === expectedFinishes[expectedOptionId].columns
        && option.cabinet === expectedFinishes[expectedOptionId].cabinet
        && option.backing === expectedFinishes[expectedOptionId].backing,
      `Bookcase finish catalog semantics are wrong for ${expectedOptionId}.`);
      assert(api.bookcaseFinish === expectedOptionId
        && room.bookcaseFinishOption === expectedOptionId
        && room.bookcases.currentOption === expectedOptionId
        && room.bookcaseFinishState?.id === expectedOptionId
        && room.root.userData?.bookcaseFinishOption === expectedOptionId,
      `Runtime state did not converge on ${expectedOptionId}.`);

      const inputs = [...document.querySelectorAll("input[name='bookcase-finish'][data-bookcase-finish]")];
      const checkedInputs = inputs.filter(({ checked }) => checked);
      const activeLabels = [...document.querySelectorAll(".bookcase-option.is-active")];
      assert(inputs.length === 3
        && JSON.stringify(inputs.map(({ value }) => value)) === JSON.stringify(expectedIds)
        && inputs.every((input) => input.labels?.length === 1 && input.labels[0].textContent.trim().length > 0)
        && checkedInputs.length === 1
        && checkedInputs[0].value === expectedOptionId
        && activeLabels.length === 1
        && activeLabels[0].contains(checkedInputs[0])
        && document.querySelector(".bookcase-options")?.dataset.activeFinish === expectedOptionId
        && document.body.dataset.bookcaseFinish === expectedOptionId
        && new URL(location.href).searchParams.get("bookcase") === expectedOptionId,
      `Accessible selector state, active styling, or URL persistence is wrong for ${expectedOptionId}.`);

      const managedMeshes = [];
      const hardwareMeshes = [];
      groups.forEach((group) => {
        assert(group?.isGroup && group.userData.side, "Both fixed bookcase groups must remain available.");
        const sideMeshes = [];
        group.traverse((object) => {
          if (!object.isMesh) return;
          if (object.userData?.bookcaseFinishManaged) {
            sideMeshes.push(object);
            managedMeshes.push(object);
            assert(object.userData.bookcaseSide === group.userData.side,
              `${object.name} must remain tagged to the ${group.userData.side} bookcase.`);
          }
          if (/ pull(?: standoff [12])?$/.test(object.name)) hardwareMeshes.push(object);
        });
        Object.entries(expectedRoleCountsPerSide).forEach(([role, count]) => {
          assert(sideMeshes.filter((mesh) => mesh.userData.bookcaseFinishRole === role).length === count,
            `${group.userData.side} must retain ${count} ${role} finish-managed meshes.`);
        });
        assert(group.userData.activeBookcaseFinishOption === expectedOptionId
          && group.userData.finishOptionId === expectedOptionId
          && group.userData.shelfFinish === option.shelves
          && group.userData.columnFinish === option.columns
          && group.userData.cabinetFinish === option.cabinet
          && group.userData.backingFinish === option.backing,
        `${group.userData.side} option metadata is stale after selecting ${expectedOptionId}.`);
      });
      assert(managedMeshes.length === 48, "The two bookcases must expose 46 selectable millwork meshes and two backing meshes.");

      const expectedMaterialFor = (role) => {
        if (role === "shelf") {
          if (option.shelves === "brass") return room.materials.bookcaseShelfBrass;
          if (option.shelves === "grey-wood") return room.materials.builtInHorizontal;
          return room.materials.bookcaseBurl;
        }
        if (role === "column") {
          return option.columns === "grey-wood" ? room.materials.builtIn : room.materials.bookcaseBurl;
        }
        if (role === "cabinet-horizontal") {
          return option.cabinet === "grey-wood" ? room.materials.builtInHorizontal : room.materials.bookcaseBurl;
        }
        if (role === "cabinet-vertical") {
          return option.cabinet === "grey-wood" ? room.materials.builtIn : room.materials.bookcaseBurl;
        }
        return room.materials.fireplacePatinatedBrass;
      };
      managedMeshes.forEach((mesh) => {
        const role = mesh.userData.bookcaseFinishRole;
        assert(mesh.material === expectedMaterialFor(role),
          `${mesh.name} has the wrong material in ${expectedOptionId}.`);
        assert(mesh.userData.activeBookcaseFinishOption === expectedOptionId,
          `${mesh.name} has stale option metadata in ${expectedOptionId}.`);
      });
      const selectableMeshes = managedMeshes.filter((mesh) => mesh.userData.bookcaseFinishRole !== "backing");
      const backings = managedMeshes.filter((mesh) => mesh.userData.bookcaseFinishRole === "backing");
      const materialCount = (material) => selectableMeshes.filter((mesh) => mesh.material === material).length;
      const distribution = {
        burl: materialCount(room.materials.bookcaseBurl),
        greyHorizontal: materialCount(room.materials.builtInHorizontal),
        greyVertical: materialCount(room.materials.builtIn),
        shelfBrass: materialCount(room.materials.bookcaseShelfBrass),
      };
      assert(JSON.stringify(distribution) === JSON.stringify(expectedDistribution),
        `Finish distribution is wrong for ${expectedOptionId}: ${JSON.stringify(distribution)}.`);
      assert(backings.length === 2
        && backings.every((backing) => backing.material === room.materials.fireplacePatinatedBrass)
        && backings.every((backing) => backing.visible === (option.backing === "brass")),
      `Both backing sheets must switch visibility together for ${expectedOptionId}.`);

      const currentIdentity = managedMeshes.map((mesh) => ({
        name: mesh.name,
        uuid: mesh.uuid,
        geometryUuid: mesh.geometry?.uuid ?? null,
      })).sort((left, right) => left.name.localeCompare(right.name));
      const currentGroups = Object.fromEntries(groups.map((group) => [group.userData.side, group.uuid]));
      const currentHardware = hardwareMeshes.map((mesh) => ({
        name: mesh.name,
        uuid: mesh.uuid,
        geometryUuid: mesh.geometry?.uuid ?? null,
        materialUuid: mesh.material?.uuid ?? null,
      })).sort((left, right) => left.name.localeCompare(right.name));
      assert(JSON.stringify(currentGroups) === JSON.stringify(identityBaseline.groups)
        && JSON.stringify(currentIdentity) === JSON.stringify(identityBaseline.managedMeshes),
      `Selecting ${expectedOptionId} must mutate finishes without rebuilding either bookcase or its geometry.`);
      assert(hardwareMeshes.length === 36
        && JSON.stringify(currentHardware) === JSON.stringify(identityBaseline.hardwareMeshes),
      `Selecting ${expectedOptionId} must not replace or recolor the 36 hardware meshes.`);

      const fireplaceBrass = room.materials.fireplacePatinatedBrass;
      const shelfBrass = room.materials.bookcaseShelfBrass;
      const currentFireplaceBrassIdentity = {
        materialUuid: fireplaceBrass.uuid,
        mapUuid: fireplaceBrass.map?.uuid,
        roughnessMapUuid: fireplaceBrass.roughnessMap?.uuid,
        metalnessMapUuid: fireplaceBrass.metalnessMap?.uuid,
      };
      assert(JSON.stringify(currentFireplaceBrassIdentity) === JSON.stringify(identityBaseline.fireplaceBrass),
        `Selecting ${expectedOptionId} must not replace the fireplace brass material or its maps.`);
      assert(shelfBrass?.name === "Bookcase shelf softly patinated brass"
        && shelfBrass !== fireplaceBrass
        && shelfBrass.map !== fireplaceBrass.map
        && shelfBrass.roughnessMap !== fireplaceBrass.roughnessMap
        && shelfBrass.metalnessMap !== fireplaceBrass.metalnessMap
        && shelfBrass.userData?.textureMappingIndependentFromFireplace === true,
      "Brass shelves must use a dedicated physical-scale material without mutating the fireplace maps.");

      return {
        id: expectedOptionId,
        selectableMeshCount: selectableMeshes.length,
        backingCount: backings.length,
        visibleBackingCount: backings.filter(({ visible }) => visible).length,
        materialDistribution: distribution,
      };
    }, { expectedOptionId: optionId, identityBaseline: bookcaseIdentityBaseline });
    bookcaseFinishAudits.push(optionAudit);
  }

  const invalidBookcaseOptionAudit = await page.evaluate(() => {
    const api = window.__LIVING_ROOM__;
    const before = {
      api: api.bookcaseFinish,
      room: api.room.bookcaseFinishOption,
      root: api.root.userData.bookcaseFinishOption,
      body: document.body.dataset.bookcaseFinish,
      url: location.href,
    };
    let error = null;
    try {
      api.setBookcaseFinish("not-a-bookcase-option");
    } catch (caught) {
      error = { name: caught.name, message: caught.message };
    }
    return {
      before,
      after: {
        api: api.bookcaseFinish,
        room: api.room.bookcaseFinishOption,
        root: api.root.userData.bookcaseFinishOption,
        body: document.body.dataset.bookcaseFinish,
        url: location.href,
      },
      error,
    };
  });
  if (invalidBookcaseOptionAudit.error?.name !== "RangeError"
    || !invalidBookcaseOptionAudit.error.message.startsWith("Unknown living-room bookcase finish option:")
    || JSON.stringify(invalidBookcaseOptionAudit.before) !== JSON.stringify(invalidBookcaseOptionAudit.after)) {
    throw new Error(`Unknown bookcase options must throw without changing state: ${JSON.stringify(invalidBookcaseOptionAudit)}`);
  }
  audit.bookcaseFinishSelector = {
    options: bookcaseFinishAudits,
    immutableBookcaseGeometry: true,
    immutableHardware: true,
    immutableFireplaceBrassMaps: true,
    invalidOptionRejectedWithoutMutation: true,
  };

  if (failedRequests.length) {
    throw new Error(`Living-room request failures:\n${failedRequests.join("\n")}`);
  }
  if (browserErrors.length) {
    throw new Error(`Living-room browser errors:\n${browserErrors.join("\n")}`);
  }
  process.stdout.write(`Living-room smoke test passed: ${JSON.stringify(audit)}\n`);
} finally {
  if (browser) await browser.close();
  await server.close();
}
