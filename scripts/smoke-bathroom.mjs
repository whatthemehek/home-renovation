import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const baseUrl = process.env.BATHROOM_URL || "http://127.0.0.1:4317";
const expectedShowerSourceHash = "03a490c2da2b4ddc1de026839f0a20d3d374847b10a4139d3c1da5dbed376aed";
const bathroomSource = await readFile(new URL("../src/bathroom.js", import.meta.url), "utf8");
const showerSourceStart = bathroomSource.indexOf("function makeShowerWetWallFinishSystem");
const showerSourceEnd = bathroomSource.indexOf("function makeVanity", showerSourceStart);
if (showerSourceStart < 0 || showerSourceEnd < 0) {
  throw new Error("Could not isolate the frozen bathroom shower source.");
}
const showerSourceHash = createHash("sha256")
  .update(bathroomSource.slice(showerSourceStart, showerSourceEnd))
  .digest("hex");
if (showerSourceHash !== expectedShowerSourceHash) {
  throw new Error(`Frozen shower source changed: ${showerSourceHash}`);
}
const requiredViews = ["hero", "vanity", "shower", "showerdoor", "showerfixtures", "showerbench", "window", "toilet", "stone", "plan"];
const requiredObjectNames = [
  "Bathroom room shell",
  "Bathroom continuous floor",
  "Bathroom floor joint layout",
  "Bathroom main ceiling",
  "Bathroom east wall",
  "Bathroom dry-wall tile system",
  "Bathroom full 33 by 100 cm relief tile X-tangent",
  "Bathroom full 33 by 100 cm relief tile Z-tangent",
  "Bathroom tile physically displaced relief surface",
  "Bathroom two-zone shower wet-wall finish system",
  "Two-zone wet finish field — full west shower wall",
  "Two-zone wet finish field — north shower return",
  "Two-zone wet finish field — south shower return",
  "Two-zone wet finish field — pocket partition wet face",
  "Counter-marble shower wet-wall wainscot — west",
  "Counter-marble shower wet-wall wainscot — north",
  "Counter-marble shower wet-wall wainscot — south",
  "Counter-marble shower wet-wall wainscot — pocket",
  "Cream vertical shower tile field — west",
  "Cream vertical shower tile field — north",
  "Cream vertical shower tile field — south",
  "Cream vertical shower tile field — pocket",
  "Bathroom representative cream 4 by 12 inch shower tile",
  "Two-zone wet finish — squared-arch doorway fascia",
  "Recessed cream shower grout backing — doorway fascia",
  "Counter-marble shower wet doorway fascia — pocket-side jamb",
  "Counter-marble shower wet doorway fascia — closure-side jamb",
  "Counter-marble shower doorway aperture return — pocket-side straight jamb",
  "Counter-marble shower doorway aperture return — closure-side straight jamb",
  "Cream shower tile doorway aperture return — pocket-side straight jamb",
  "Cream shower tile doorway aperture return — closure-side straight jamb",
  "Cream shower tile doorway aperture return — curved shoulders and crown",
  "Curbless shower floor",
  "Shower west waterproof stone liner",
  "Shower north waterproof liner with niche aperture",
  "Shower south waterproof liner with niche aperture",
  "Bathroom shower marble niches and solid prism bench",
  "Recessed counter-marble shower niche — north",
  "Recessed counter-marble shower niche — south",
  "Counter-marble shower niche back — north",
  "Counter-marble shower niche back — south",
  "Counter-marble shower niche shelf — north",
  "Counter-marble shower niche shelf — south",
  "Solid counter-marble elongated rectangular-prism shower bench",
  "Bathroom shower fixture set",
  "Shower vertical riser",
  "Downward rain shower head",
  "Shower recessed linear drain body",
  "Bathroom shower rear-half opaque pocket partition",
  "Shower pocket partition wet-side opaque skin",
  "Shower pocket partition dry-side opaque skin",
  "Counter-marble shower pocket-wall dry-side wainscot",
  "Counter-marble squared-arch shower doorway molding",
  "Bathroom squared-arch shower doorway separated substrate skins",
  "Squared-arch shower doorway wet-side substrate skin",
  "Squared-arch shower doorway dry-side substrate skin",
  "Bathroom pocket sliding shower door",
  "Pocket sliding squared-arch shower glass leaf",
  "Concealed pocket shower door hanger 1",
  "Concealed pocket shower door hanger 2",
  "Recessed pocket shower door head track",
  "Pocket shower door south closure jamb",
  "Bathroom floor-to-ceiling glass-block window",
  "Bathroom clear glass-block window system",
  "Glass-block dark joint backing",
  "Bathroom representative clear glass block",
  "Bathroom representative raised glass-block rim",
  "Bathroom representative wavy glass-block center",
  "Bathroom vanity countertop",
  "Counter wall stone backsplash",
  "Counter wall stone pier",
  "Counter wall dark-oak column",
  "Floor-standing dark-oak vanity carcass",
  "Dark-oak vanity top cap",
  "Centered vanity sink",
  "Counter wall full-height mirror",
  "Counter wall mirror left LED",
  "Counter wall mirror right LED",
  "Bathroom toilet",
  "Bathroom south wall west of entry",
  "Bathroom south wall east of entry",
  "Bathroom entry lintel",
  "Bathroom main-room marble base molding",
];

function bathroomPageUrl(value) {
  const url = new URL(value);
  if (!/^\/bathroom\/?$/.test(url.pathname)) url.pathname = "/bathroom/";
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  url.search = "";
  return url.href;
}

const browser = await chromium.launch({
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
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  colorScheme: "light",
});
const browserErrors = [];
page.on("pageerror", (error) => browserErrors.push(error.stack || error.message));
page.on("console", (message) => {
  if (message.type() === "error") browserErrors.push(message.text());
});

try {
  const url = bathroomPageUrl(baseUrl);
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForFunction(() => {
    const api = window.__BATHROOM__;
    const scene = api?.scene;
    const glassBlockSystem = scene?.getObjectByName("Bathroom clear glass-block window system");
    const hasMappedFinish = (objectName, width, height) => {
      const mappedMaterials = [];
      scene?.getObjectByName(objectName)?.traverse((object) => {
        if (!object.isMesh) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (material?.map) mappedMaterials.push(material);
        });
      });
      return mappedMaterials.some((material) => (
        material.map.image?.width === width
        && material.map.image?.height === height
      ));
    };
    return window.__SCENE_READY__ === true
      && api?.page === "bathroom"
      && glassBlockSystem?.userData?.columns === 4
      && glassBlockSystem?.userData?.rows === 16
      && scene?.getObjectByName("Bathroom representative clear glass block")
      && scene?.getObjectByName("Bathroom representative raised glass-block rim")
      && scene?.getObjectByName("Bathroom representative wavy glass-block center")
      && hasMappedFinish("Bathroom vanity countertop", 1254, 1254)
      && hasMappedFinish("Counter wall stone backsplash", 1254, 1254)
      && hasMappedFinish("Counter wall stone pier", 1254, 1254)
      && hasMappedFinish("Counter-marble shower pocket-wall dry-side wainscot", 1254, 1254)
      && hasMappedFinish("Counter-marble squared-arch shower doorway molding", 1254, 1254)
      && hasMappedFinish("Bathroom main-room marble base molding", 1254, 1254)
      && hasMappedFinish("Counter wall dark-oak column", 1024, 1536)
      && hasMappedFinish("Floor-standing dark-oak vanity carcass", 1024, 1536)
      && hasMappedFinish("Dark-oak vanity top cap", 1024, 1536)
      && hasMappedFinish("Bathroom continuous floor", 1254, 1254)
      && hasMappedFinish("Bathroom main ceiling", 1254, 1254)
      && scene?.getObjectByName("Counter wall full-height mirror")
      && scene?.getObjectByName("Counter wall mirror left LED")
      && scene?.getObjectByName("Counter wall mirror right LED")
      && scene?.getObjectByName("Bathroom shower rear-half opaque pocket partition")
      && scene?.getObjectByName("Counter-marble shower pocket-wall dry-side wainscot")?.userData?.physicallyModeled === true
      && scene?.getObjectByName("Counter-marble shower pocket-wall dry-side wainscot")?.userData?.reachesDoorwayMolding === true
      && scene?.getObjectByName("Counter-marble shower pocket-wall dry-side wainscot")?.userData?.meetsDoorwayMoldingAtZInches === 32.5
      && scene?.getObjectByName("Counter-marble shower pocket-wall dry-side wainscot")?.userData?.doorwayJambExtensionInches === 0
      && scene?.getObjectByName("Counter-marble shower pocket-wall dry-side wainscot")?.userData?.exactPocketMouthButtJoint === true
      && scene?.getObjectByName("Squared-arch shower doorway dry-side substrate skin")?.userData?.notchedForMarbleWainscotExtension === false
      && scene?.getObjectByName("Squared-arch shower doorway dry-side substrate skin")?.userData?.wainscotAbutsCasingAtPocketMouth === true
      && scene?.getObjectByName("Bathroom squared-arch shower doorway separated substrate skins")?.userData?.drySkinNotchedForMarbleWainscotExtension === false
      && scene?.getObjectByName("Bathroom squared-arch shower doorway separated substrate skins")?.userData?.wainscotAbutsCasingAtPocketMouth === true
      && scene?.getObjectByName("Counter-marble squared-arch shower doorway molding")?.userData?.noSill === true
      && scene?.getObjectByName("Bathroom main-room marble base molding")?.userData?.runCount === 5
      && scene?.getObjectByName("Bathroom squared-arch shower doorway separated substrate skins")
      && scene?.getObjectByName("Bathroom pocket sliding shower door")?.userData?.hinged === false
      && scene?.getObjectByName("Pocket sliding squared-arch shower glass leaf")?.userData?.physicallyShapedGlass === true;
  }, null, { timeout: 90_000 });
  await page.waitForTimeout(350);

  const interactionBefore = await page.evaluate(() => (
    window.__BATHROOM__.camera.position.toArray()
  ));
  await page.evaluate(() => {
    const button = document.querySelector('[data-view="shower"]');
    if (!button) throw new Error("Bathroom shower view button is missing.");
    button.click();
    const active = document.querySelector(".view-button.is-active")?.dataset.view;
    if (active !== "shower") throw new Error("Bathroom shower view button did not update its active UI state.");
    window.__BATHROOM__.applyView("shower", true);
  });
  await page.waitForFunction(() => {
    const api = window.__BATHROOM__;
    const active = document.querySelector(".view-button.is-active")?.dataset.view;
    const expected = api?.views?.shower?.position;
    return active === "shower"
      && expected
      && api.camera.position.distanceTo(expected) < 0.01;
  }, null, { timeout: 10_000 });
  const interactionAfter = await page.evaluate(() => ({
    camera: window.__BATHROOM__.camera.position.toArray(),
    activeView: document.querySelector('.view-button.is-active')?.dataset.view,
  }));
  if (
    interactionAfter.activeView !== "shower"
    || interactionBefore.every((value, index) => (
      Math.abs(value - interactionAfter.camera[index]) < 0.01
    ))
  ) {
    throw new Error(`Bathroom view-button interaction failed: ${JSON.stringify({
      interactionBefore,
      interactionAfter,
    })}`);
  }

  await page.waitForFunction(() => {
    const system = window.__BATHROOM__?.scene
      ?.getObjectByName("Bathroom two-zone shower wet-wall finish system");
    const doorwayFascia = window.__BATHROOM__?.scene
      ?.getObjectByName("Two-zone wet finish — squared-arch doorway fascia");
    const mappedMaterials = [];
    system?.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material?.map) mappedMaterials.push(material);
      });
    });
    return system?.userData?.wainscotCount === 4
      && system?.userData?.creamTileCount === 232
      && system?.userData?.installedCreamTileModuleCount === 224
      && system?.userData?.nicheBoundaryClippedModuleCount === 24
      && doorwayFascia?.userData?.marbleSegmentCount === 2
      && doorwayFascia?.userData?.creamTileCount === 27
      && mappedMaterials.length > 0
      && mappedMaterials.every((material) => material.map.image?.width > 0);
  }, null, { timeout: 90_000 });

  const audit = await page.evaluate(({ expectedViews, expectedObjectNames }) => {
    const api = window.__BATHROOM__;
    const sceneState = api?.bathroom || api;
    const root = sceneState?.root;
    const assert = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    const nearly = (actual, expected, tolerance = 0.15) => (
      Math.abs(actual - expected) <= tolerance
    );
    const collectNumbers = (value, output = []) => {
      if (typeof value === "number" && Number.isFinite(value)) output.push(value);
      else if (Array.isArray(value)) value.forEach((entry) => collectNumbers(entry, output));
      else if (value && typeof value === "object") {
        Object.values(value).forEach((entry) => collectNumbers(entry, output));
      }
      return output;
    };
    const hasDimension = (value, expected, tolerance = 0.15) => (
      collectNumbers(value).some((number) => nearly(number, expected, tolerance))
    );
    const hasDimensions = (value, expected) => (
      expected.every((number) => hasDimension(value, number))
    );

    assert(api?.page === "bathroom", "Bathroom API must declare page='bathroom'.");
    assert(root?.isObject3D, "Bathroom API is missing bathroom.root.");
    assert(api.scene?.isScene, "Bathroom API is missing its Three.js scene.");
    assert(api.camera?.isCamera, "Bathroom API is missing its camera.");
    assert(api.renderer?.isWebGLRenderer, "Bathroom API is missing its WebGL renderer.");
    assert(typeof api.applyView === "function", "Bathroom API is missing applyView().");
    assert(typeof api.setShowerDoorOpen === "function", "Bathroom API is missing setShowerDoorOpen().");
    assert(typeof api.setTileScheme !== "function", "Legacy setTileScheme() API must be removed.");
    assert(typeof api.setTileOrientation !== "function", "Legacy setTileOrientation() API must be removed.");
    assert(api.tileSchemes === undefined && api.tileScheme === undefined, "Legacy tile-scheme API state must be removed.");
    assert(api.tileOrientations === undefined && api.tileOrientation === undefined, "Legacy tile-orientation API state must be removed.");
    assert(document.body.dataset.tileScheme === undefined, "Legacy tile-scheme body state must be removed.");
    assert(document.body.dataset.tileOrientation === undefined, "Legacy tile-orientation body state must be removed.");
    assert(!document.querySelector(".tile-scheme-panel"), "Legacy tile picker must not remain in the bathroom UI.");
    assert(!document.querySelector(".tile-orientation-toggle"), "Legacy tile orientation toggle must not remain in the bathroom UI.");
    const activeUrl = new URL(window.location.href);
    assert(!activeUrl.searchParams.has("scheme") && !activeUrl.searchParams.has("orientation"), "Legacy tile state must not remain URL-addressable.");

    const viewNames = Object.keys(api.views || {});
    expectedViews.forEach((name) => {
      assert(viewNames.includes(name), `Missing bathroom view: ${name}`);
      assert(api.views[name]?.position, `Bathroom view ${name} has no camera position.`);
      assert(api.views[name]?.target, `Bathroom view ${name} has no camera target.`);
    });

    const vanityView = api.views.vanity;
    assert(
      vanityView.position.distanceTo(new vanityView.position.constructor(1.667, 4, 7.458)) < 0.0001,
      `Vanity reference-elevation camera position changed: ${vanityView.position.toArray().join(",")}.`,
    );
    assert(
      vanityView.target.distanceTo(new vanityView.target.constructor(1.667, 4, -2.712)) < 0.0001,
      `Vanity reference-elevation camera target changed: ${vanityView.target.toArray().join(",")}.`,
    );
    assert(vanityView.fov === 61 && vanityView.referenceElevation === true, "Vanity view must retain its measured 61-degree front elevation contract.");


    const showerFixturesView = api.views.showerfixtures;
    assert(
      showerFixturesView.position.distanceTo(new showerFixturesView.position.constructor(-3.708, 5.17, -0.15)) < 0.0001
      && showerFixturesView.target.distanceTo(new showerFixturesView.target.constructor(-3.708, 5.28, 2.632)) < 0.0001
      && showerFixturesView.fov === 82
      && showerFixturesView.referenceElevation === true,
      "Shower-fixtures proof view must retain the complete doorway-side fixture elevation contract.",
    );
    const showerBenchView = api.views.showerbench;
    assert(
      showerBenchView.position.distanceTo(new showerBenchView.position.constructor(-3.9, 3.75, 2.142)) < 0.0001
      && showerBenchView.target.distanceTo(new showerBenchView.target.constructor(-3.9, 3, -2.542)) < 0.0001
      && showerBenchView.fov === 82
      && showerBenchView.referenceElevation === true,
      "Shower-bench proof view must retain the complete north niche and solid-prism elevation contract.",
    );
    const cameraPositions = [];
    expectedViews.forEach((name) => {
      api.applyView(name, true);
      cameraPositions.push(api.camera.position.toArray().map((value) => Number(value.toFixed(4))));
    });
    const uniqueCameraPositions = new Set(cameraPositions.map((position) => position.join(",")));
    assert(uniqueCameraPositions.size >= 4, "Bathroom viewpoints do not provide distinct camera positions.");

    const vanityCutawayNames = [
      "Bathroom east wall",
      "Bathroom south wall west of entry",
      "Bathroom south wall east of entry",
      "Bathroom southeast recess return",
      "Bathroom southeast recess wall",
      "Bathroom entry lintel",
      "Bathroom toilet",
    ];
    const vanityCutawayObjects = vanityCutawayNames.map((name) => root.getObjectByName(name));
    assert(vanityCutawayObjects.every(Boolean), "Vanity elevation cutaway is missing one or more named occluders.");
    const planCutawayObjects = [];
    const dryReliefFields = [];
    root.traverse((object) => {
      if (object.userData?.planCutaway) planCutawayObjects.push(object);
      if (object.name?.startsWith("Bathroom tile field — ")) dryReliefFields.push(object);
    });
    assert(planCutawayObjects.length > 0, "Bathroom must expose plan-cutaway objects for the vanity elevation.");
    assert(dryReliefFields.length === 5, `Vanity elevation expects five dry relief fields; found ${dryReliefFields.length}.`);
    api.applyView("vanity", true);
    assert(root.userData?.vanityElevationCutaway === true, "Vanity view did not enable its reference-elevation cutaway.");
    assert(vanityCutawayObjects.every((object) => object.visible === false), "Vanity reference elevation leaves a named foreground occluder visible.");
    assert(planCutawayObjects.every((object) => object.visible === false), "Vanity reference elevation leaves a plan-cutaway object visible.");
    assert(dryReliefFields.every((object) => object.visible === false), "Vanity reference elevation leaves a dry relief field visible.");
    api.applyView("showerdoor", true);
    assert(root.userData?.vanityElevationCutaway === false, "Vanity cutaway state leaked into the shower-door proof view.");
    assert(
      vanityCutawayObjects.every((object) => object.visible === true)
      && planCutawayObjects.every((object) => object.visible === true)
      && dryReliefFields.every((object) => object.visible === true),
      "Shower-door proof view hides unrelated room geometry.",
    );
    api.applyView("shower", true);
    assert(root.userData?.vanityElevationCutaway === false, "Vanity cutaway state leaked into the shower view.");
    assert(vanityCutawayObjects.every((object) => object.visible === true), "A vanity-only named cutaway did not restore in the shower view.");
    assert(planCutawayObjects.every((object) => object.visible === true), "Plan-cutaway objects did not restore after leaving the vanity view.");
    assert(dryReliefFields.every((object) => object.visible === true), "Dry relief fields did not restore after leaving the vanity view.");
    api.applyView("plan", true);

    const elevationCamera = api.camera.clone();
    elevationCamera.position.copy(vanityView.position);
    elevationCamera.up.set(0, 1, 0);
    elevationCamera.aspect = 600 / 800;
    elevationCamera.fov = vanityView.fov;
    elevationCamera.lookAt(vanityView.target);
    elevationCamera.updateProjectionMatrix();
    elevationCamera.updateMatrixWorld(true);
    const projectRoomInches = ([x, y, z]) => {
      const point = new vanityView.position.constructor((x - 64.5) / 12, y / 12, (z - 32.5) / 12);
      point.project(elevationCamera);
      return {
        ndc: [point.x, point.y, point.z],
        pixel: [(point.x + 1) * 300, (1 - point.y) * 400],
      };
    };
    const framingPoints = Object.fromEntries(Object.entries({
      floorLeft: [40, 0, 0],
      floorRight: [129, 0, 0],
      ceilingLeft: [40, 96, 0],
      ceilingRight: [129, 96, 0],
      counterBackLowerLeft: [40, 28, 0],
      counterBackLowerRight: [129, 28, 0],
      counterBackUpperLeft: [40, 36, 0],
      counterBackUpperRight: [129, 36, 0],
      glassBandCenter: [52, 66, 0],
      oakBandCenter: [76, 66, 0.75],
      mirrorBandCenter: [108.5, 66, 0.78],
    }).map(([name, point]) => [name, projectRoomInches(point)]));
    const wallEnvelopeNames = ["floorLeft", "floorRight", "ceilingLeft", "ceilingRight"];
    wallEnvelopeNames.forEach((name) => {
      const { ndc, pixel } = framingPoints[name];
      assert(Math.abs(ndc[0]) < 0.97 && Math.abs(ndc[1]) < 0.68 && ndc[2] > -1 && ndc[2] < 1, `${name} falls outside the canonical 600x800 vanity frame: ${JSON.stringify(framingPoints[name])}.`);
      assert(pixel[0] >= 8 && pixel[0] <= 592 && pixel[1] >= 120 && pixel[1] <= 680, `${name} does not retain the portrait-frame reveal: ${JSON.stringify(pixel)}.`);
    });
    ["counterBackLowerLeft", "counterBackLowerRight", "counterBackUpperLeft", "counterBackUpperRight"].forEach((name) => {
      assert(Math.abs(framingPoints[name].ndc[0]) < 0.97 && Math.abs(framingPoints[name].ndc[1]) < 1, `The full 89-inch counter datum is cropped at ${name}.`);
    });
    const bandCenters = ["glassBandCenter", "oakBandCenter", "mirrorBandCenter"].map((name) => framingPoints[name].ndc[0]);
    assert(bandCenters.every((x) => Math.abs(x) < 0.75) && bandCenters[0] < bandCenters[1] && bandCenters[1] < bandCenters[2], "The 24/24/41-inch glass, oak, and mirror bands are not all visible and ordered in the portrait elevation.");
    const framingAudit = {
      viewport: [600, 800],
      camera: {
        position: vanityView.position.toArray(),
        target: vanityView.target.toArray(),
        fov: vanityView.fov,
      },
      points: framingPoints,
    };
    api.applyView("hero", true);

    const objects = Object.fromEntries(expectedObjectNames.map((name) => [name, root.getObjectByName(name)]));
    expectedObjectNames.forEach((name) => {
      assert(objects[name], `Missing named bathroom object: ${name}`);
    });

    const allNames = [];
    let geometrySeed = null;
    root.traverse((object) => {
      if (object.name) allNames.push(object.name);
      if (!geometrySeed && object.isMesh && object.geometry) geometrySeed = object;
    });
    const tubNames = allNames.filter((name) => /(?:^|\b)(?:bath)?tub(?:\b|$)/i.test(name));
    assert(tubNames.length === 0, `Tub geometry is forbidden: ${tubNames.join(", ")}`);
    const removedEntryDoorNames = ["Bathroom entry door", "Open bathroom entry door leaf", "Bathroom door handle"];
    assert(removedEntryDoorNames.every((name) => !allNames.includes(name)), "Removed entry-door geometry or hardware remains in the bathroom scene.");
    assert(sceneState.door === undefined, "The bathroom API must not expose the removed entry-door assembly.");
    assert(geometrySeed, "Bathroom has no measurable meshes.");

    geometrySeed.geometry.computeBoundingBox();
    const Box3 = geometrySeed.geometry.boundingBox.constructor;
    const worldBox = (object) => {
      root.updateWorldMatrix(true, true);
      const box = new Box3().setFromObject(object, true);
      assert(!box.isEmpty(), `Empty bathroom object bounds: ${object.name}`);
      return box;
    };
    const inchesBox = (object) => {
      const box = worldBox(object);
      return {
        min: { x: box.min.x * 12, y: box.min.y * 12, z: box.min.z * 12 },
        max: { x: box.max.x * 12, y: box.max.y * 12, z: box.max.z * 12 },
        size: {
          x: (box.max.x - box.min.x) * 12,
          y: (box.max.y - box.min.y) * 12,
          z: (box.max.z - box.min.z) * 12,
        },
        center: {
          x: (box.max.x + box.min.x) * 6,
          y: (box.max.y + box.min.y) * 6,
          z: (box.max.z + box.min.z) * 6,
        },
      };
    };
    const roomBox = (object) => {
      const bounds = inchesBox(object);
      [bounds.min, bounds.max, bounds.center].forEach((point) => {
        point.x += 64.5;
        point.z += 32.5;
      });
      return bounds;
    };
    const planGap = (first, second) => {
      const gapX = Math.max(0, first.min.x - second.max.x, second.min.x - first.max.x);
      const gapZ = Math.max(0, first.min.z - second.max.z, second.min.z - first.max.z);
      return Math.hypot(gapX, gapZ);
    };

    const tileSystem = objects["Bathroom dry-wall tile system"];
    const fullTileX = objects["Bathroom full 33 by 100 cm relief tile X-tangent"];
    const fullTileZ = objects["Bathroom full 33 by 100 cm relief tile Z-tangent"];
    const reliefSurface = objects["Bathroom tile physically displaced relief surface"];
    const tileMetadata = tileSystem.userData;
    assert(tileMetadata.orientation === "vertical", "Bathroom wall tile must be vertical.");
    assert(tileMetadata.sourceRotationDegrees === 90, "Supplied tile image must be rotated 90 degrees.");
    assert(tileMetadata.modeledRelief === true, "Bathroom tile must have modeled relief.");
    assert(tileMetadata.showerExcluded === true, "Bathroom tile must exclude the shower wet walls.");
    assert(nearly(tileMetadata.tileSizeCm?.width, 33, 0.001), "Tile width must be 33 cm.");
    assert(nearly(tileMetadata.tileSizeCm?.height, 100, 0.001), "Tile height must be 100 cm.");
    assert(tileMetadata.fieldCount === 5, `Expected five dry-wall tile fields; found ${tileMetadata.fieldCount}.`);
    assert(nearly(tileMetadata.coverageAreaSquareInches, 7680, 0.01), "Dry-wall tile coverage must be 7,680 square inches.");
    const expectedTileFields = [
      "south-west",
      "south-east",
      "entry-lintel",
      "southeast-return",
      "southeast-south",
    ];
    const actualTileFields = tileSystem.children.map((field) => field.userData?.fieldId);
    expectedTileFields.forEach((fieldId) => {
      assert(actualTileFields.includes(fieldId), `Missing dry-wall tile field: ${fieldId}`);
    });
    assert(!actualTileFields.includes("north-vanity"), "Relief tile must be removed behind the counter-wall finishes.");
    assert(!actualTileFields.includes("east-wall"), "Relief finish must remain absent from the east-wall plaster substrate.");
    assert(
      tileMetadata.excludedRegionsInches?.some((region) => (
        region.wall === "north"
        && JSON.stringify(region.x) === JSON.stringify([64, 129])
        && /counter-wall/i.test(region.reason || "")
      )),
      "Dry-tile metadata must reserve north x=64..129 for the counter-wall finish assembly.",
    );
    assert(
      tileMetadata.excludedRegionsInches?.some((region) => (
        region.wall === "east"
        && JSON.stringify(region.z) === JSON.stringify([0, 84])
        && /plaster|removed/i.test(region.reason || "")
      )),
      "Dry-tile metadata must reserve the east wall from relief finish while allowing its applied marble base.",
    );
    assert(!actualTileFields.includes("west-dry-return"), "Relief tile must not cover any part of the full west shower wall.");
    const coverageById = Object.fromEntries(
      tileSystem.children.map((field) => [field.userData?.fieldId, field.userData?.coverageInches]),
    );
    assert(
      JSON.stringify(coverageById["south-west"]) === JSON.stringify({ wall: "south", x: [40, 50], y: [0, 96] }),
      "South dry-wall tile must start after the 40-inch shower return.",
    );
    const overlap = (first, second) => Math.max(
      0,
      Math.min(first[1], second[1]) - Math.max(first[0], second[0]),
    );
    Object.values(coverageById).forEach((coverage) => {
      assert(coverage?.wall !== "west", "Relief tile may not cover the west shower wall.");
      if ((coverage?.wall === "north" || coverage?.wall === "south") && coverage.x) {
        assert(overlap(coverage.x, [0, 40]) <= 0.001, `Relief tile intrudes into the ${coverage.wall} 40-inch shower return.`);
      }
    });
    const fullTileXBounds = inchesBox(fullTileX);
    const fullTileZBounds = inchesBox(fullTileZ);
    assert(fullTileXBounds.size.x > 12.8 && fullTileXBounds.size.x < 13.1, `X-running tile has wrong width: ${fullTileXBounds.size.x.toFixed(3)} inches.`);
    assert(fullTileZBounds.size.z > 12.8 && fullTileZBounds.size.z < 13.1, `Z-running tile has wrong width: ${fullTileZBounds.size.z.toFixed(3)} inches.`);
    assert(fullTileXBounds.size.y > 39.15 && fullTileXBounds.size.y < 39.5, `X-running tile has wrong height: ${fullTileXBounds.size.y.toFixed(3)} inches.`);
    assert(fullTileZBounds.size.y > 39.15 && fullTileZBounds.size.y < 39.5, `Z-running tile has wrong height: ${fullTileZBounds.size.y.toFixed(3)} inches.`);
    assert(fullTileXBounds.size.z > 0.05 && fullTileXBounds.size.z < 0.75, "X-running tile lacks plausible modeled thickness.");
    assert(fullTileZBounds.size.x > 0.05 && fullTileZBounds.size.x < 0.75, "Z-running tile lacks plausible modeled thickness.");
    assert(reliefSurface.userData?.actualCpuReliefDepthInches > 0.03, "Tile relief surface is not physically displaced.");
    const topCutHeights = [];
    tileSystem.traverse((object) => {
      const cutHeight = object.userData?.cutSizeInches?.[1];
      if (Number.isFinite(cutHeight) && cutHeight < 39.36) topCutHeights.push(cutHeight);
    });
    assert(topCutHeights.some((height) => nearly(height, 17.2598, 0.02)), "Full-height walls are missing the 17.26-inch ceiling cut course.");
    const tileMaterial = reliefSurface.material;
    assert(tileMaterial?.map?.image, "Supplied tile albedo did not load.");
    assert(tileMaterial?.displacementMap?.image, "Tile height map did not load.");
    assert(tileMaterial?.normalMap?.image, "Tile normal map did not load.");
    assert(tileMaterial?.roughnessMap?.image, "Tile roughness map did not load.");
    assert(tileMaterial?.aoMap?.image, "Tile ambient-occlusion map did not load.");
    assert(tileMaterial.map.image.width === 390 && tileMaterial.map.image.height === 1181, "Vertical tile map must be the exact 390 by 1181 crop.");
    assert(tileMaterial.map.colorSpace === "srgb", "Tile albedo must use sRGB color space.");
    assert(tileMaterial.displacementMap.colorSpace !== "srgb", "Tile height map must remain non-color data.");
    const westWetLiner = objects["Shower west waterproof stone liner"];
    const northWetLiner = objects["Shower north waterproof liner with niche aperture"];
    const southWetLiner = objects["Shower south waterproof liner with niche aperture"];
    assert(westWetLiner.material.uuid !== tileMaterial.uuid, "Dry-wall tile must not replace the west wet liner.");
    const apertureLinerSpecs = [
      [northWetLiner, { x: [9.5, 25.5], y: [43, 67] }],
      [southWetLiner, { x: [12, 28], y: [43, 67] }],
    ];
    apertureLinerSpecs.forEach(([liner, aperture]) => {
      assert(liner.isGroup && liner.userData?.physicallyNotchedForNiche === true, `${liner.name} must be physically grouped around its niche aperture.`);
      const segments = [];
      liner.traverse((object) => { if (object.isMesh) segments.push(object); });
      assert(segments.length === 4 && liner.userData?.segmentCount === 4, `${liner.name} must use four exact aperture-surround segments.`);
      segments.forEach((segment) => {
        assert(segment.material.uuid !== tileMaterial.uuid && segment.userData?.nicheApertureLiner === true, `${segment.name} must remain an independent waterproof liner segment.`);
        const [x0, x1] = segment.userData.planBoundsInches.x;
        const [y0, y1] = segment.userData.elevationBoundsInches.y;
        assert(overlap([x0, x1], aperture.x) <= 0.001 || overlap([y0, y1], aperture.y) <= 0.001, `${segment.name} bridges the niche aperture.`);
      });
      assert(JSON.stringify(liner.userData?.nicheApertureInches) === JSON.stringify(aperture), `${liner.name} has stale aperture metadata.`);
    });
    const westWetBounds = inchesBox(westWetLiner);
    const northWetBounds = inchesBox(northWetLiner);
    const southWetBounds = inchesBox(southWetLiner);
    assert(nearly(westWetBounds.size.z, 65, 0.15), `West wet liner must span 65 inches; found ${westWetBounds.size.z.toFixed(2)}.`);
    assert(nearly(westWetBounds.size.y, 96, 0.15), "West wet liner must reach the 96-inch ceiling.");
    assert(nearly(northWetBounds.size.x, 35.5, 0.15), "North waterproof substrate must stop at the pocket-wall x=35.5-inch datum.");
    assert(nearly(southWetBounds.size.x, 40, 0.15), "South shower return must be 40 inches.");

    const Vector3 = geometrySeed.position.constructor;
    const wetFinishSystem = objects["Bathroom two-zone shower wet-wall finish system"];
    const doorwayWetFinish = objects["Two-zone wet finish — squared-arch doorway fascia"];
    const representativeCreamTile = objects["Bathroom representative cream 4 by 12 inch shower tile"];
    const fasciaGrout = objects["Recessed cream shower grout backing — doorway fascia"];
    const expectedWetFields = {
      west: {
        field: objects["Two-zone wet finish field — full west shower wall"],
        wainscot: objects["Counter-marble shower wet-wall wainscot — west"],
        tileField: objects["Cream vertical shower tile field — west"],
        coverage: { wall: "west", z: [0, 65], y: [0, 96] },
        columnWidths: [2.5, ...Array(15).fill(4), 2.5],
        physicalPieceCount: 85,
        nominalGridCellCount: 85,
        installedModuleCount: 85,
        clippedModuleCount: 0,
        clippedPhysicalPieceCount: 0,
        nicheAperture: null,
        spanAxis: "z",
        spanInches: 65,
        depthAxis: "x",
      },
      north: {
        field: objects["Two-zone wet finish field — north shower return"],
        wainscot: objects["Counter-marble shower wet-wall wainscot — north"],
        tileField: objects["Cream vertical shower tile field — north"],
        coverage: { wall: "north", x: [0, 34.9856], y: [0, 96] },
        columnWidths: [3.4928, ...Array(7).fill(4), 3.4928],
        physicalPieceCount: 46,
        nominalGridCellCount: 45,
        installedModuleCount: 42,
        clippedModuleCount: 12,
        clippedPhysicalPieceCount: 16,
        nicheAperture: { start: 9.5, end: 25.5, bottom: 43, top: 67 },
        spanAxis: "x",
        spanInches: 34.9856,
        depthAxis: "z",
      },
      south: {
        field: objects["Two-zone wet finish field — south shower return"],
        wainscot: objects["Counter-marble shower wet-wall wainscot — south"],
        tileField: objects["Cream vertical shower tile field — south"],
        coverage: { wall: "south", x: [0, 40], y: [0, 96] },
        columnWidths: [2, ...Array(9).fill(4), 2],
        physicalPieceCount: 56,
        nominalGridCellCount: 55,
        installedModuleCount: 52,
        clippedModuleCount: 12,
        clippedPhysicalPieceCount: 16,
        nicheAperture: { start: 12, end: 28, bottom: 43, top: 67 },
        spanAxis: "x",
        spanInches: 40,
        depthAxis: "z",
      },
      pocket: {
        field: objects["Two-zone wet finish field — pocket partition wet face"],
        wainscot: objects["Counter-marble shower wet-wall wainscot — pocket"],
        tileField: objects["Cream vertical shower tile field — pocket"],
        coverage: { wall: "pocket-wet-face", z: [0, 32.5], y: [0, 96] },
        columnWidths: [2.25, ...Array(7).fill(4), 2.25],
        physicalPieceCount: 45,
        nominalGridCellCount: 45,
        installedModuleCount: 45,
        clippedModuleCount: 0,
        clippedPhysicalPieceCount: 0,
        nicheAperture: null,
        spanAxis: "z",
        spanInches: 32.5,
        depthAxis: "x",
      },
    };
    const wetFinishMetadata = wetFinishSystem.userData;
    assert(
      wetFinishMetadata.finishName === "Dark breccia wainscot with warm cream vertical shower tile"
      && wetFinishMetadata.fieldCount === 4
      && JSON.stringify(wetFinishMetadata.fieldIds) === JSON.stringify(["west", "north", "south", "pocket"])
      && wetFinishMetadata.finishBreakYInches === 36
      && wetFinishMetadata.wainscotCount === 4
      && nearly(wetFinishMetadata.wainscotPhysicalDepthInches, 0.5, 0.0001)
      && wetFinishMetadata.wainscotWorldScaledUv === true
      && wetFinishMetadata.flatWainscotNoPanelJoints === true,
      `Two-zone wet-wall lower-finish metadata changed: ${JSON.stringify(wetFinishMetadata)}.`,
    );
    assert(
      JSON.stringify(wetFinishMetadata.creamTileModuleInches) === JSON.stringify([4, 12, 0.375])
      && nearly(wetFinishMetadata.creamTileJointInches, 0.125, 0.0001)
      && wetFinishMetadata.creamTileCount === 232
      && wetFinishMetadata.physicalCreamTilePieceCount === 232
      && wetFinishMetadata.nominalCreamTileGridCellCount === 230
      && wetFinishMetadata.installedCreamTileModuleCount === 224
      && wetFinishMetadata.nicheBoundaryClippedModuleCount === 24
      && wetFinishMetadata.creamTileOrientation === "vertical"
      && wetFinishMetadata.referenceRichCream === true
      && JSON.stringify(wetFinishMetadata.creamPaletteHex) === JSON.stringify(["#b7a274", "#b9a477", "#b5a070", "#baa77a"])
      && wetFinishMetadata.creamGroutHex === "#927d59"
      && JSON.stringify(wetFinishMetadata.nicheAperturesInches) === JSON.stringify({ north: { x: [9.5, 25.5], y: [43, 67] }, south: { x: [12, 28], y: [43, 67] } })
      && wetFinishMetadata.nicheAperturesUsePhysicalTileClipping === true
      && JSON.stringify(wetFinishMetadata.upperCourseDatumsInches) === JSON.stringify([36, 48, 60, 72, 84, 96]),
      "Two-zone wet-wall upper tile piece/module counts, rich cream palette, niche apertures, or course datums changed.",
    );
    assert(
      nearly(wetFinishMetadata.lowerMarbleAreaSquareInches, 6209.4816, 0.001)
      && nearly(wetFinishMetadata.upperCreamTileAreaSquareInches, 10349.136, 0.001)
      && nearly(wetFinishMetadata.totalWetWallAreaSquareInches, 16558.6176, 0.001),
      "Two-zone wet-wall area schedule changed.",
    );
    assert(
      wetFinishMetadata.oldFourFootStonePanelsRemoved === true
      && wetFinishMetadata.dippedCeramicTilesRemoved === true,
      "Two-zone wet-wall metadata must record removal of both obsolete shower finishes.",
    );

    const wetWainscots = [];
    const primaryCreamTiles = [];
    wetFinishSystem.traverse((object) => {
      if (object.isMesh && object.userData?.wetWallWainscot === true) wetWainscots.push(object);
      if (object.isMesh && object.userData?.creamVerticalShowerTile === true) primaryCreamTiles.push(object);
    });
    assert(wetWainscots.length === 4, `Expected four primary wet-wall wainscots; found ${wetWainscots.length}.`);
    assert(primaryCreamTiles.length === 232, `Expected 232 physical primary cream shower tile pieces; found ${primaryCreamTiles.length}.`);
    assert(primaryCreamTiles.includes(representativeCreamTile), "Named representative is not one of the 232 physical primary cream shower tile pieces.");
    const counterStoneMaterial = objects["Bathroom vanity countertop"].material;
    const creamMaterials = [...new Map(primaryCreamTiles.map((tile) => [tile.material.uuid, tile.material])).values()];
    assert(creamMaterials.length === 4, `Primary shower tile field must retain four rich honey-cream material variants; found ${creamMaterials.length}.`);
    assert(
      JSON.stringify(creamMaterials.map((material) => `#${material.color.getHexString()}`).sort())
        === JSON.stringify(["#b5a070", "#b7a274", "#b9a477", "#baa77a"]),
      "Shower tiles no longer use the exact rich honey-cream reference palette.",
    );
    creamMaterials.forEach((material) => {
      assert(/^Warm cream vertical shower tile [1-4]$/.test(material.name), `Unexpected primary shower tile material: ${material.name}.`);
      assert(material.transparent !== true && material.opacity === 1, `${material.name} must remain opaque.`);
      assert(material.userData?.referenceRichCream === true && material.userData?.finish === "rich honey-ivory satin glaze", `${material.name} is missing the rich reference finish contract.`);
      assert(material.userData?.paletteHex === `#${material.color.getHexString()}`, `${material.name} metadata does not match its rendered palette color.`);
    });
    for (let first = 0; first < creamMaterials.length; first += 1) {
      for (let second = first + 1; second < creamMaterials.length; second += 1) {
        const firstHex = creamMaterials[first].color.getHex();
        const secondHex = creamMaterials[second].color.getHex();
        const firstChannels = [(firstHex >> 16) & 255, (firstHex >> 8) & 255, firstHex & 255];
        const secondChannels = [(secondHex >> 16) & 255, (secondHex >> 8) & 255, secondHex & 255];
        assert(
          Math.max(...firstChannels.map((channel, index) => Math.abs(channel - secondChannels[index]))) <= 10,
          "Cream shower tile color variation must remain subtle.",
        );
      }
    }

    Object.entries(expectedWetFields).forEach(([fieldId, expected]) => {
      const { field, wainscot, tileField } = expected;
      assert(field.userData?.fieldId === fieldId, `${field.name} has the wrong field id.`);
      assert(JSON.stringify(field.userData?.coverageInches) === JSON.stringify(expected.coverage), `${field.name} has the wrong full-height coverage.`);
      assert(field.userData?.finishBreakYInches === 36, `${field.name} does not split finishes at y=36 inches.`);
      assert(JSON.stringify(field.userData?.lowerCoverageInches) === JSON.stringify({ ...expected.coverage, y: [0, 36] }), `${field.name} has the wrong lower coverage.`);
      assert(JSON.stringify(field.userData?.upperCoverageInches) === JSON.stringify({ ...expected.coverage, y: [36, 96] }), `${field.name} has the wrong upper coverage.`);
      assert(
        field.userData?.wainscotCount === 1
        && field.userData?.tileCount === expected.physicalPieceCount
        && field.userData?.physicalTilePieceCount === expected.physicalPieceCount
        && field.userData?.nominalGridCellCount === expected.nominalGridCellCount
        && field.userData?.installedModuleCount === expected.installedModuleCount
        && field.userData?.boundaryClippedModuleCount === expected.clippedModuleCount,
        `${field.name} has the wrong physical-piece, nominal-cell, installed-module, or clipped-module count.`,
      );
      assert(JSON.stringify(field.userData?.tileModuleInches) === JSON.stringify([4, 12]) && field.userData?.upperTileOrientation === "vertical", `${field.name} has the wrong upper tile format.`);

      assert(wainscot.material === counterStoneMaterial, `${wainscot.name} must share the vanity counter's exact breccia material instance.`);
      assert(
        wainscot.userData?.wetWallWainscot === true
        && wainscot.userData?.fieldId === fieldId
        && wainscot.userData?.physicalDepthInches === 0.5
        && wainscot.userData?.finishBreakYInches === 36
        && wainscot.userData?.flatContinuousSlab === true
        && wainscot.userData?.panelJoints === false
        && wainscot.userData?.worldScaledUv === true,
        `${wainscot.name} must be one flat, continuous half-inch counter-marble slab with no panel joints.`,
      );
      assert(
        wainscot.geometry?.userData?.stoneUv?.worldScaled === true
        && wainscot.geometry?.userData?.stoneUv?.sharedCounterStoneAtlas === true
        && wainscot.geometry?.userData?.stoneUv?.showerWetWainscot === true
        && nearly(wainscot.geometry?.userData?.stoneUv?.inchesPerUv, 89, 0.001),
        `${wainscot.name} is missing the shared 89-inch counter-stone atlas.`,
      );
      const wainscotBounds = roomBox(wainscot);
      assert(nearly(wainscotBounds.size[expected.spanAxis], expected.spanInches, 0.03), `${wainscot.name} has the wrong horizontal span.`);
      assert(nearly(wainscotBounds.size.y, 36, 0.03) && nearly(wainscotBounds.min.y, 0, 0.03) && nearly(wainscotBounds.max.y, 36, 0.03), `${wainscot.name} must occupy y=0..36 inches.`);
      assert(nearly(wainscotBounds.size[expected.depthAxis], 0.5, 0.03), `${wainscot.name} is not physically half an inch deep.`);

      assert(
        tileField.userData?.fieldId === fieldId
        && tileField.userData?.balancedEndCuts === true
        && tileField.userData?.orientation === "vertical"
        && tileField.userData?.tileCount === expected.physicalPieceCount
        && tileField.userData?.physicalTilePieceCount === expected.physicalPieceCount
        && tileField.userData?.nominalGridCellCount === expected.nominalGridCellCount
        && tileField.userData?.installedModuleCount === expected.installedModuleCount
        && tileField.userData?.boundaryClippedModuleCount === expected.clippedModuleCount
        && JSON.stringify(tileField.userData?.moduleInches) === JSON.stringify([4, 12, 0.375])
        && nearly(tileField.userData?.jointWidthInches, 0.125, 0.0001)
        && JSON.stringify(tileField.userData?.courseHeightsInches) === JSON.stringify([12, 12, 12, 12, 12]),
        `${tileField.name} has the wrong vertical 4-by-12 tile contract.`,
      );
      const actualWidths = tileField.userData?.columnWidthsInches;
      assert(actualWidths?.length === expected.columnWidths.length, `${tileField.name} has the wrong column count.`);
      actualWidths.forEach((width, index) => {
        assert(nearly(width, expected.columnWidths[index], 0.0001), `${tileField.name} has an incorrect balanced cut at column ${index + 1}: ${width}.`);
      });
      assert(nearly(actualWidths[0], actualWidths.at(-1), 0.0001), `${tileField.name} does not have equal cuts at both ends.`);
      const fieldTiles = primaryCreamTiles.filter((tile) => tile.userData?.fieldId === fieldId);
      assert(fieldTiles.length === expected.physicalPieceCount, `${tileField.name} contains ${fieldTiles.length} physical pieces instead of ${expected.physicalPieceCount}.`);
      fieldTiles.forEach((tile) => {
        assert(
          JSON.stringify(tile.userData?.nominalModuleInches) === JSON.stringify([4, 12])
          && tile.userData?.physicalDepthInches === 0.375
          && tile.userData?.jointWidthInches === 0.125
          && tile.userData?.orientation === "vertical"
          && tile.userData?.upperFinish === true,
          `${tile.name} has stale dimensional or orientation metadata.`,
        );
        const [cutWidth, cutHeight] = tile.userData.cutSizeInches;
        const [visibleWidth, visibleHeight] = tile.userData.visibleSizeInches;
        assert(nearly(visibleWidth, cutWidth - 0.125, 0.001) && nearly(visibleHeight, cutHeight - 0.125, 0.001), `${tile.name} does not reserve the specified recessed joint.`);
      });
      const clippedFieldPieces = fieldTiles.filter((tile) => tile.userData?.boundaryClippedForNiche === true);
      assert(clippedFieldPieces.length === expected.clippedPhysicalPieceCount, `${tileField.name} has ${clippedFieldPieces.length} clipped physical pieces instead of ${expected.clippedPhysicalPieceCount}.`);
      if (expected.nicheAperture) {
        const aperture = expected.nicheAperture;
        assert(
          JSON.stringify(tileField.userData?.nicheApertureInches) === JSON.stringify(aperture)
          && tileField.userData?.tilesPhysicallyClippedAroundNiche === true
          && nearly(tileField.userData?.maximumNicheRevealInches, 0.0625, 0.0001),
          `${tileField.name} must preserve the exact physical niche cut with no more than a half-joint reveal.`,
        );
        fieldTiles.forEach((tile) => {
          const physical = tile.userData?.physicalPieceBoundsInches;
          assert(physical && tile.userData?.creamVerticalShowerTilePiece === true && tile.userData?.neverCoversNicheOpening === true, `${tile.name} is missing physical niche-clipping metadata.`);
          assert(
            overlap(physical.along, [aperture.start, aperture.end]) <= 0.001
            || overlap(physical.y, [aperture.bottom, aperture.top]) <= 0.001,
            `${tile.name} physically overlaps the ${fieldId} niche aperture.`,
          );
        });
        const physicalBounds = fieldTiles.map((tile) => tile.userData.physicalPieceBoundsInches);
        assert(
          physicalBounds.some((piece) => nearly(piece.along[1], aperture.start, 0.0001))
          && physicalBounds.some((piece) => nearly(piece.along[0], aperture.end, 0.0001))
          && physicalBounds.some((piece) => nearly(piece.y[1], aperture.bottom, 0.0001))
          && physicalBounds.some((piece) => nearly(piece.y[0], aperture.top, 0.0001)),
          `${tileField.name} does not terminate precisely at all four niche-aperture edges.`,
        );
        const apertureGroutBands = tileField.children.filter((child) => child.userData?.nicheApertureGrout === true);
        assert(apertureGroutBands.length === 4, `${tileField.name} must have four exact grout bands around its niche.`);
        apertureGroutBands.forEach((band) => {
          assert(band.userData?.fieldId === fieldId, `${band.name} has the wrong field id.`);
          assert(
            overlap(band.userData.alongBoundsInches, [aperture.start, aperture.end]) <= 0.001
            || overlap(band.userData.elevationBoundsInches, [aperture.bottom, aperture.top]) <= 0.001,
            `${band.name} bridges the niche aperture.`,
          );
        });
      } else {
        assert(tileField.userData?.nicheApertureInches === null && tileField.userData?.tilesPhysicallyClippedAroundNiche === false, `${tileField.name} must remain an uninterrupted field.`);
      }
      const tileBounds = fieldTiles.map((tile) => roomBox(tile));
      assert(nearly(Math.min(...tileBounds.map((bounds) => bounds.min.y)), 36.0625, 0.03), `${tileField.name} must begin immediately above the y=36 split with a half-joint.`);
      assert(nearly(Math.max(...tileBounds.map((bounds) => bounds.max.y)), 95.9375, 0.03), `${tileField.name} must finish at the ceiling with a half-joint.`);
    });

const showerInteriorFeatures = objects["Bathroom shower marble niches and solid prism bench"];
    const northNiche = objects["Recessed counter-marble shower niche — north"];
    const southNiche = objects["Recessed counter-marble shower niche — south"];
    const northNicheBack = objects["Counter-marble shower niche back — north"];
    const southNicheBack = objects["Counter-marble shower niche back — south"];
    const northNicheShelf = objects["Counter-marble shower niche shelf — north"];
    const southNicheShelf = objects["Counter-marble shower niche shelf — south"];
    const solidPrismBench = objects["Solid counter-marble elongated rectangular-prism shower bench"];
    const showerFixtures = objects["Bathroom shower fixture set"];
    const showerRiser = objects["Shower vertical riser"];
    const rainShowerHead = objects["Downward rain shower head"];
    const showerDrain = objects["Shower recessed linear drain body"];
    assert(
      showerInteriorFeatures.userData?.nicheCount === 2
      && JSON.stringify(showerInteriorFeatures.userData?.nicheIds) === JSON.stringify(["north", "south"])
      && JSON.stringify(showerInteriorFeatures.userData?.nicheDimensionsInches) === JSON.stringify([16, 24, 3.5])
      && showerInteriorFeatures.userData?.nicheShelfYInches === 55
      && JSON.stringify(showerInteriorFeatures.userData?.benchDimensionsInches) === JSON.stringify([22, 17, 15])
      && showerInteriorFeatures.userData?.benchWall === "north non-fixture wall"
      && showerInteriorFeatures.userData?.fixtureWall === "south doorway-side wall"
      && showerInteriorFeatures.userData?.usesCounterMarble === true,
      "Shower interior feature-group contract changed.",
    );
    const nicheSpecs = [
      [northNiche, northNicheBack, northNicheShelf, "north", "north non-fixture wall", [9.5, 25.5], 0, [-3.75, 0.66]],
      [southNiche, southNicheBack, southNicheShelf, "south", "south doorway-side fixture wall", [12, 28], 65, [64.34, 68.75]],
    ];
    const nicheMarbleMeshes = [];
    nicheSpecs.forEach(([niche, back, shelf, id, wall, xBounds, wallZ, zEnvelope]) => {
      assert(
        niche.userData?.nicheId === id
        && niche.userData?.wall === wall
        && JSON.stringify(niche.userData?.outerBoundsInches) === JSON.stringify({ x: xBounds, y: [43, 67] })
        && JSON.stringify(niche.userData?.dimensionsInches) === JSON.stringify([16, 24, 3.5])
        && niche.userData?.recessDepthInches === 3.5
        && niche.userData?.frameWidthInches === 1
        && niche.userData?.shelfYInches === 55
        && niche.userData?.compartmentCount === 2
        && niche.userData?.counterMarbleLined === true
        && niche.userData?.physicallyRecessed === true
        && niche.userData?.worldScaledUv === true,
        "Recessed shower niche metadata changed for " + id + ".",
      );
      const meshes = [];
      niche.traverse((object) => { if (object.isMesh) meshes.push(object); });
      assert(meshes.length === 6, "The " + id + " niche must contain a back, four returns, and one shelf.");
      meshes.forEach((mesh) => {
        assert(mesh.material === counterStoneMaterial, mesh.name + " must share the exact counter marble material.");
        assert(
          mesh.geometry?.userData?.stoneUv?.worldScaled === true
          && mesh.geometry?.userData?.stoneUv?.sharedCounterStoneAtlas === true
          && mesh.geometry?.userData?.stoneUv?.endWallNicheOrBench === true
          && nearly(mesh.geometry?.userData?.stoneUv?.inchesPerUv, 89, 0.001),
          mesh.name + " has stretched or reset marble UVs.",
        );
      });
      nicheMarbleMeshes.push(...meshes);
      const nicheBounds = roomBox(niche);
      const backBounds = roomBox(back);
      const shelfBounds = roomBox(shelf);
      assert(nearly(nicheBounds.min.x, xBounds[0], 0.03) && nearly(nicheBounds.max.x, xBounds[1], 0.03), "The " + id + " niche has the wrong 16-inch opening width.");
      assert(nearly(nicheBounds.min.y, 43, 0.03) && nearly(nicheBounds.max.y, 67, 0.03), "The " + id + " niche has the wrong y=43..67 opening.");
      assert(nearly(nicheBounds.min.z, zEnvelope[0], 0.03) && nearly(nicheBounds.max.z, zEnvelope[1], 0.03), "The " + id + " niche does not physically recess through its end wall.");
      assert(id === "north" ? backBounds.max.z < wallZ : backBounds.min.z > wallZ, "The " + id + " niche back is not behind the wall plane.");
      assert(nearly(shelfBounds.center.y, 55, 0.03) && nearly(shelfBounds.size.y, 0.75, 0.03), "The " + id + " niche shelf must divide the opening at y=55.");
    });
    assert(
      solidPrismBench.material === counterStoneMaterial
      && solidPrismBench.geometry?.type === "BoxGeometry"
      && JSON.stringify(solidPrismBench.userData?.dimensionsInches) === JSON.stringify([22, 17, 15])
      && JSON.stringify(solidPrismBench.userData?.planBoundsInches) === JSON.stringify({ x: [6.5, 28.5], z: [0.65, 15.65] })
      && JSON.stringify(solidPrismBench.userData?.elevationBoundsInches) === JSON.stringify({ y: [0, 17] })
      && solidPrismBench.userData?.wall === "north non-fixture wall"
      && solidPrismBench.userData?.geometryType === "solid rectangular prism"
      && solidPrismBench.userData?.elongatedCube === true
      && solidPrismBench.userData?.pedestalOrBenchShape === false
      && solidPrismBench.userData?.solidMarble === true,
      "North shower bench must remain a solid 22-by-17-by-15-inch elongated marble rectangular prism.",
    );
    assert(
      solidPrismBench.geometry?.userData?.stoneUv?.worldScaled === true
      && solidPrismBench.geometry?.userData?.stoneUv?.sharedCounterStoneAtlas === true
      && solidPrismBench.geometry?.userData?.stoneUv?.endWallNicheOrBench === true,
      "Solid shower bench marble UVs are not world-scaled with the niche/counter atlas.",
    );
    const benchBounds = roomBox(solidPrismBench);
    assert(
      nearly(benchBounds.min.x, 6.5, 0.03) && nearly(benchBounds.max.x, 28.5, 0.03)
      && nearly(benchBounds.min.z, 0.65, 0.03) && nearly(benchBounds.max.z, 15.65, 0.03)
      && nearly(benchBounds.min.y, 0, 0.03) && nearly(benchBounds.max.y, 17, 0.03),
      "Solid shower bench geometry does not match its exact plan/elevation bounds.",
    );
    assert(
      showerFixtures.userData?.wall === "south doorway-side fixture wall"
      && showerFixtures.userData?.wallStationZInches === 65
      && showerFixtures.userData?.riserAndControlXInches === 9.5
      && showerFixtures.userData?.rainHeadCenterXInches === 20
      && showerFixtures.userData?.movedToDoorSide === true
      && showerFixtures.userData?.clearsSouthNiche === true
      && showerFixtures.userData?.fixtureRailBesideNiche === true
      && showerFixtures.userData?.rainHeadCenteredOverShower === true,
      "Shower fixtures must remain on the south doorway-side wall with the riser beside the niche and head centered.",
    );
    const riserBounds = roomBox(showerRiser);
    const rainHeadBounds = roomBox(rainShowerHead);
    assert(nearly(riserBounds.center.x, 9.5, 0.03) && riserBounds.max.x < 12, "Shower riser must remain fully beside the south niche.");
    assert(nearly(rainHeadBounds.center.x, 20, 0.03), "Rain head must remain centered on the 40-inch shower width.");
    const drainBounds = roomBox(showerDrain);
    const benchDrainClearance = drainBounds.min.z - benchBounds.max.z;
    assert(showerDrain.userData?.stationZInches === 20 && showerDrain.userData?.clearOfNorthBench === true, "Linear drain station or north-bench clearance metadata changed.");
    assert(benchDrainClearance >= 4, "Linear drain collides with the solid north bench; clearance is " + benchDrainClearance.toFixed(3) + " inches.");
    const fasciaMarble = [
      objects["Counter-marble shower wet doorway fascia — pocket-side jamb"],
      objects["Counter-marble shower wet doorway fascia — closure-side jamb"],
    ];
    const fasciaApertureMarbleReturns = [
      objects["Counter-marble shower doorway aperture return — pocket-side straight jamb"],
      objects["Counter-marble shower doorway aperture return — closure-side straight jamb"],
    ];
    const fasciaApertureCreamReturns = [
      objects["Cream shower tile doorway aperture return — pocket-side straight jamb"],
      objects["Cream shower tile doorway aperture return — closure-side straight jamb"],
    ];
    const fasciaCurvedCreamReturn = objects["Cream shower tile doorway aperture return — curved shoulders and crown"];
    const fasciaCreamTiles = [];
    doorwayWetFinish.traverse((object) => {
      if (object.isMesh && object.userData?.doorwayFascia === true) fasciaCreamTiles.push(object);
    });
    assert(
      doorwayWetFinish.userData?.fieldId === "doorway-fascia"
      && doorwayWetFinish.userData?.finishBreakYInches === 36
      && doorwayWetFinish.userData?.marbleSegmentCount === 2
      && doorwayWetFinish.userData?.creamTileCount === 27
      && doorwayWetFinish.userData?.groutBackingCount === 1
      && doorwayWetFinish.userData?.apertureReturnCount === 5
      && JSON.stringify(doorwayWetFinish.userData?.tileModuleInches) === JSON.stringify([4, 12, 0.375])
      && doorwayWetFinish.userData?.clippedAroundClearSquaredArch === true
      && doorwayWetFinish.userData?.boundaryClippedTileCount === 12
      && doorwayWetFinish.userData?.physicalBoundaryClipping === true
      && doorwayWetFinish.userData?.rawSubstrateVisibleAtAperture === false
      && doorwayWetFinish.userData?.preservesPocketCavity === true,
      `Doorway wet-fascia metadata changed: ${JSON.stringify(doorwayWetFinish.userData)}.`,
    );
    assert(fasciaMarble.every(Boolean) && fasciaCreamTiles.length === 27, `Doorway fascia must contain two marble segments and 27 cream tile cells; found ${fasciaMarble.filter(Boolean).length} and ${fasciaCreamTiles.length}.`);
    assert(
      fasciaGrout.userData?.doorwayFasciaGroutBacking === true
      && JSON.stringify(fasciaGrout.userData?.elevationBoundsInches) === JSON.stringify({ y: [36, 96] })
      && fasciaGrout.userData?.clippedAroundClearSquaredArch === true,
      "Doorway fascia must retain its separately clipped cream grout backing.",
    );
    fasciaMarble.forEach((slab) => {
      const slabBounds = roomBox(slab);
      assert(slab.material === counterStoneMaterial && slab.userData?.wetDoorwayFasciaWainscot === true, `${slab.name} must share the counter-marble finish.`);
      assert(slab.userData?.flatContinuousSlab === true && slab.userData?.worldScaledUv === true, `${slab.name} must remain a flat, world-scaled marble segment.`);
      assert(nearly(slabBounds.min.y, 0, 0.03) && nearly(slabBounds.max.y, 36, 0.03), `${slab.name} must occupy the lower y=0..36 zone.`);
      assert(slabBounds.max.z <= 35.001 || slabBounds.min.z >= 62.499, `${slab.name} intrudes into the clear doorway.`);
    });
    fasciaApertureMarbleReturns.forEach((returnMesh) => {
      assert(returnMesh?.material === counterStoneMaterial, `${returnMesh?.name || "Doorway marble return"} must share the counter marble.`);
      assert(returnMesh.userData?.doorwayApertureReturn === true && returnMesh.userData?.finishZone === "lower marble" && returnMesh.userData?.preservesPocketCavity === true, `${returnMesh.name} has stale aperture-return metadata.`);
      const returnBounds = roomBox(returnMesh);
      assert(nearly(returnBounds.min.y, 0, 0.03) && nearly(returnBounds.max.y, 36, 0.03), `${returnMesh.name} must stop exactly at the y=36 finish split.`);
    });
    fasciaApertureCreamReturns.forEach((returnMesh) => {
      assert(returnMesh?.userData?.doorwayApertureReturn === true && returnMesh.userData?.finishZone === "upper cream tile edge" && returnMesh.userData?.preservesPocketCavity === true, `${returnMesh?.name || "Doorway cream return"} has stale aperture-return metadata.`);
      const returnBounds = roomBox(returnMesh);
      assert(nearly(returnBounds.min.y, 36, 0.03) && nearly(returnBounds.max.y, 74, 0.03), `${returnMesh.name} must occupy y=36..74 on the straight jamb return.`);
    });
    assert(
      fasciaCurvedCreamReturn?.geometry?.type === "BufferGeometry"
      && fasciaCurvedCreamReturn.userData?.doorwayApertureReturn === true
      && fasciaCurvedCreamReturn.userData?.finishZone === "upper cream tile edge"
      && fasciaCurvedCreamReturn.userData?.segmentId === "curved shoulders and crown"
      && JSON.stringify(fasciaCurvedCreamReturn.userData?.elevationBoundsInches) === JSON.stringify({ y: [74, 83] })
      && fasciaCurvedCreamReturn.userData?.followsSquaredArchProfile === true
      && fasciaCurvedCreamReturn.userData?.preservesPocketCavity === true,
      "Doorway fascia is missing the continuous finished cream return around both curved shoulders and crown.",
    );
    const openingBoundsAtY = (y, reveal = 0) => {
      const radius = 9 + reveal;
      if (y <= 74) return [35 - reveal, 62.5 + reveal];
      if (y >= 74 + radius) return [44, 53.5];
      const horizontal = Math.sqrt(Math.max(0, radius ** 2 - (y - 74) ** 2));
      return [44 - horizontal, 53.5 + horizontal];
    };
    fasciaCreamTiles.forEach((tile) => {
      assert(
        tile.userData?.creamVerticalShowerTile === true
        && tile.userData?.orientation === "vertical"
        && tile.userData?.boundaryClipped === true
        && tile.userData?.physicalClip === true
        && tile.userData?.neverBridgesOpening === true
        && tile.geometry?.type === "BufferGeometry"
        && tile.geometry?.userData?.boundaryClipped === true
        && tile.geometry?.userData?.physicalClip === true
        && tile.geometry?.userData?.neverBridgesOpening === true
        && tile.geometry?.userData?.clipSubdivisionInches === 0.5,
        `${tile.name} must remain a physically clipped vertical cream tile cell that never bridges the opening.`,
      );
      tile.updateWorldMatrix(true, false);
      const positions = tile.geometry?.attributes?.position;
      assert(positions?.count >= 3 && positions.count % 3 === 0, `${tile.name} has invalid clipped triangle geometry.`);
      const roomPoint = (index) => {
        const point = new Vector3().fromBufferAttribute(positions, index).applyMatrix4(tile.matrixWorld);
        return { y: point.y * 12, z: point.z * 12 + 32.5 };
      };
      const worldSamples = Array.from({ length: positions.count }, (_, index) => roomPoint(index));
      assert(
        worldSamples.every(({ y, z }) => Number.isFinite(y) && Number.isFinite(z)),
        `${tile.name} contains a non-finite clipped-geometry vertex.`,
      );
    });
    const physicallyShortenedFasciaTiles = fasciaCreamTiles.filter((tile) => {
      tile.geometry.computeBoundingBox();
      const geometrySize = tile.geometry.boundingBox.getSize(new Vector3()).multiplyScalar(12);
      const [cutWidth, cutHeight] = tile.userData.cutSizeInches;
      return geometrySize.z < cutWidth - 0.125 - 0.01 || geometrySize.y < cutHeight - 0.125 - 0.01;
    });
    assert(physicallyShortenedFasciaTiles.length === 12, `Expected twelve physically shortened arch-boundary tiles; found ${physicallyShortenedFasciaTiles.length}.`);

    const obsoletePanelObjects = [];
    root.traverse((object) => {
      if (
        /48 by 48 inch stone shower panel|Stone panel field|Stone panel closed body|Bathroom full 48 by 48 inch stone panel/i.test(object.name || "")
        || object.userData?.stonePanelSurface === true
      ) obsoletePanelObjects.push(object.name || object.uuid);
    });
    assert(obsoletePanelObjects.length === 0, `Obsolete four-foot shower-panel geometry remains: ${obsoletePanelObjects.join(", ")}.`);

    const legacyStoneNames = allNames.filter((name) => /shibori|4 by 8 inch/i.test(name));
    assert(legacyStoneNames.length === 0, `Legacy dipped-tile objects remain: ${legacyStoneNames.join(", ")}`);
    const legacyStoneMaterials = [];
    root.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (/shibori/i.test(material?.name || "")) legacyStoneMaterials.push(material.name);
      });
    });
    assert(legacyStoneMaterials.length === 0, `Legacy Shibori materials remain in the scene: ${legacyStoneMaterials.join(", ")}`);

    const rootDimensions = root.userData?.dimensionsInches;
    assert(rootDimensions, "Bathroom root is missing dimensionsInches metadata.");
    assert(hasDimensions(rootDimensions, [129, 65]), "Main bathroom must be 129 by 65 inches.");
    assert(hasDimensions(rootDimensions, [36, 19]), "SE extension must be 36 by 19 inches.");
    assert(hasDimensions(rootDimensions.overallEnvelope, [129, 84]), "Overall footprint must report the 129 by 84-inch toilet-pocket envelope.");
    assert(hasDimension(rootDimensions, 96), "Bathroom ceiling must be 96 inches.");
    assert(JSON.stringify(rootDimensions.showerPocketDoor) === JSON.stringify([0.375, 82.5, 32]), "Root dimensions must report the shaped pocket leaf as 3/8 by 82.5 by 32 inches.");
    assert(JSON.stringify(rootDimensions.showerDoorwayMolding) === JSON.stringify([0.875, 32.5, 85.5]), "Root dimensions must report the full-front-half dry-side doorway molding projection, width, and crown height.");
    assert(JSON.stringify(rootDimensions.showerDoorwayRegion) === JSON.stringify([32.5, 65]), "Root dimensions must retain the 32.5-inch front doorway region at z=32.5..65.");
    assert(JSON.stringify(rootDimensions.showerWetWallWainscot) === JSON.stringify([0.5, 36]), "Root dimensions must report the half-inch wet-wall marble through y=36.");
    assert(JSON.stringify(rootDimensions.showerFrontMarbleWainscot) === JSON.stringify([0.75, 32.5, 36]), "Root dimensions must report the dry-side marble wainscot reaching the doorway at z=32.5.");
    assert(JSON.stringify(rootDimensions.showerCreamTile) === JSON.stringify([4, 12, 0.375]), "Root dimensions must report the vertical 4-by-12-by-3/8-inch cream shower tile.");
    assert(JSON.stringify(rootDimensions.showerRecessedNiche) === JSON.stringify([16, 24, 3.5]), "Root dimensions must report the paired recessed niche module.");
    assert(JSON.stringify(rootDimensions.showerSolidPrismBench) === JSON.stringify([22, 17, 15]), "Root dimensions must report the solid elongated prism bench.");
    assert(rootDimensions.showerStonePanel === undefined, "Obsolete four-foot shower-panel dimensions remain on the bathroom root.");
    assert(JSON.stringify(rootDimensions.entryOpening) === JSON.stringify({ x: 50, width: 32, height: 84, doorInstalled: false }), "Entry must remain an unobstructed 32 by 84-inch opening with no installed leaf.");
    assert(root.userData?.relationships?.entryOpeningHasNoDoor === true, "Root relationships must identify the intentionally doorless entry opening.");
    const planAssumptions = root.userData?.planAssumptions;
    assert(
      planAssumptions?.dimensionsAreProvisional === false
      && planAssumptions?.measuredEnvelopeApplied === true,
      "Bathroom plan metadata must mark the supplied envelope as measured rather than provisional.",
    );
    assert(
      JSON.stringify(planAssumptions?.suppliedMeasurementsInches) === JSON.stringify({
        ceilingHeight: 96,
        showerLongWall: 65,
        showerWidth: 40,
        windowWidth: 24,
        wallAfterWindow: 65,
      }),
      `Supplied bathroom measurement schedule changed: ${JSON.stringify(planAssumptions?.suppliedMeasurementsInches)}.`,
    );
    const measuredRelationships = root.userData?.relationships;
    assert(
      JSON.stringify(measuredRelationships?.counterWallSegmentStationsInches) === JSON.stringify([40, 64, 88, 129])
      && JSON.stringify(measuredRelationships?.measuredNorthWallRunInches) === JSON.stringify([40, 24, 65]),
      "Counter-wall stations must preserve the measured 40 + 24 + 65 = 129-inch run.",
    );
    assert(
      measuredRelationships?.mainRoomDepthInches === 65
      && measuredRelationships?.toiletPocketAddsDepthInches === 19
      && measuredRelationships?.overallPlanDepthInches === 84,
      "Plan depth metadata must preserve 65 + 19 = 84 inches.",
    );
    const rootShowerFinish = root.userData?.showerFinish;
    assert(
      rootShowerFinish?.system === "two-zone wet-wall finish"
      && rootShowerFinish?.finishBreakYInches === 36
      && rootShowerFinish?.lowerFinish === "flat continuous counter-breccia marble wainscot"
      && rootShowerFinish?.upperFinish === "warm cream vertical rectangular tile"
      && rootShowerFinish?.wainscotDepthInches === 0.5
      && JSON.stringify(rootShowerFinish?.creamTileModuleInches) === JSON.stringify([4, 12, 0.375])
      && rootShowerFinish?.creamTileJointInches === 0.125
      && rootShowerFinish?.primaryWetFieldCount === 4
      && rootShowerFinish?.primaryWainscotCount === 4
      && rootShowerFinish?.primaryCreamTileCount === 232
      && rootShowerFinish?.nominalCreamTileGridCellCount === 230
      && rootShowerFinish?.installedCreamTileModuleCount === 224
      && rootShowerFinish?.nicheBoundaryClippedModuleCount === 24
      && JSON.stringify(rootShowerFinish?.richCreamReferencePaletteHex) === JSON.stringify(["#b7a274", "#b9a477", "#b5a070", "#baa77a"])
      && rootShowerFinish?.richCreamGroutHex === "#927d59"
      && rootShowerFinish?.doorwayFasciaIncluded === true
      && rootShowerFinish?.sourceAsset === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
      `Bathroom root has stale two-zone shower-finish metadata: ${JSON.stringify(rootShowerFinish)}.`,
    );

    assert(
      sceneState.shower?.userData?.recessedMarbleNicheCount === 2
      && JSON.stringify(sceneState.shower.userData?.recessedMarbleNicheWalls) === JSON.stringify(["north non-fixture wall", "south doorway-side fixture wall"])
      && sceneState.shower.userData?.showerBench === "Solid counter-marble elongated rectangular-prism shower bench"
      && sceneState.shower.userData?.showerBenchWall === "north non-fixture wall"
      && sceneState.shower.userData?.showerBenchIsSolidRectangularPrism === true
      && sceneState.shower.userData?.showerFixtureWall === "south doorway-side fixture wall"
      && sceneState.shower.userData?.showerFixturesAreOnDoorSide === true
      && sceneState.shower.userData?.showerTilesUseRichCreamReferencePalette === true
      && sceneState.shower.userData?.creamVerticalTileCount === 232,
      "Shower root metadata no longer reports the paired niches, solid north bench, south fixtures, and rich cream tile field.",
    );

    const roomShell = objects["Bathroom room shell"];
    const continuousFloor = objects["Bathroom continuous floor"];
    const floorJointLayout = objects["Bathroom floor joint layout"];
    const mainCeiling = objects["Bathroom main ceiling"];
    const eastWall = objects["Bathroom east wall"];
    const shower = objects["Curbless shower floor"];
    const pocketPartition = objects["Bathroom shower rear-half opaque pocket partition"];
    const pocketWetSkin = objects["Shower pocket partition wet-side opaque skin"];
    const pocketDrySkin = objects["Shower pocket partition dry-side opaque skin"];
    const pocketWainscot = objects["Counter-marble shower pocket-wall dry-side wainscot"];
    const doorwayMolding = objects["Counter-marble squared-arch shower doorway molding"];
    const doorwaySubstrate = objects["Bathroom squared-arch shower doorway separated substrate skins"];
    const doorwayWetSkin = objects["Squared-arch shower doorway wet-side substrate skin"];
    const doorwayDrySkin = objects["Squared-arch shower doorway dry-side substrate skin"];
    const slidingDoor = objects["Bathroom pocket sliding shower door"];
    const slidingGlassLeaf = objects["Pocket sliding squared-arch shower glass leaf"];
    const doorHangerOne = objects["Concealed pocket shower door hanger 1"];
    const doorHangerTwo = objects["Concealed pocket shower door hanger 2"];
    const slidingDoorTrack = objects["Recessed pocket shower door head track"];
    const slidingDoorJamb = objects["Pocket shower door south closure jamb"];
    const glassWindow = objects["Bathroom floor-to-ceiling glass-block window"];
    const glassSystem = objects["Bathroom clear glass-block window system"];
    const glassBacking = objects["Glass-block dark joint backing"];
    const representativeGlassBlock = objects["Bathroom representative clear glass block"];
    const representativeGlassRim = objects["Bathroom representative raised glass-block rim"];
    const representativeWavyCenter = objects["Bathroom representative wavy glass-block center"];
    const counter = objects["Bathroom vanity countertop"];
    const backsplash = objects["Counter wall stone backsplash"];
    const stonePier = objects["Counter wall stone pier"];
    const oakColumn = objects["Counter wall dark-oak column"];
    const vanityCarcass = objects["Floor-standing dark-oak vanity carcass"];
    const vanityTopCap = objects["Dark-oak vanity top cap"];
    const sink = objects["Centered vanity sink"];
    const mirror = objects["Counter wall full-height mirror"];
    const mirrorLeftLed = objects["Counter wall mirror left LED"];
    const mirrorRightLed = objects["Counter wall mirror right LED"];
    const toilet = objects["Bathroom toilet"];
    const southWallWest = objects["Bathroom south wall west of entry"];
    const southWallEast = objects["Bathroom south wall east of entry"];
    const entryLintel = objects["Bathroom entry lintel"];
    const baseMolding = objects["Bathroom main-room marble base molding"];

    assert(hasDimensions(shower.userData?.dimensionsInches, [40, 65]), "Shower must be 40 by 65 inches.");
    assert(sceneState.shower?.userData?.fullWestWall === true, "Shower metadata must mark the full west wall as wet.");
    assert(
      sceneState.shower?.userData?.wetWallReturnsInches?.north === 35.5
      && sceneState.shower?.userData?.wetWallReturnsInches?.south === 40,
      "Shower wet returns must stop at the north pocket wall and span the full south return.",
    );
    assert(sceneState.shower?.userData?.rearOpaquePartitionLengthInches === 32.5, "Opaque shower partition must close the rear 32.5 inches.");
    assert(sceneState.shower?.userData?.frontSlidingDoorRegionInches === 32.5, "Pocket door must remain in the front 32.5-inch region.");
    assert(sceneState.shower?.userData?.frontSlidingDoorOpeningInches === 32.5, "The framed doorway must occupy the full 32.5-inch front half.");
    assert(
      sceneState.shower?.userData?.doorwayCenteredInFrontRegion === true
      && nearly(sceneState.shower?.userData?.doorwayCenterZInches, 48.75, 0.001)
      && nearly(sceneState.shower?.userData?.doorwayEqualSideMarginsInches, 0, 0.001),
      "The framed doorway must exactly fill the z=32.5..65 front half.",
    );
    assert(sceneState.shower?.userData?.counterSupportedByOpaquePartition === true, "Shower metadata must identify the opaque counter support.");
    [
      "Frameless shower glass panel",
      "Shower glass wall channel",
      "Shower glass polished top edge",
      "Shower glass polished entry edge",
      "Lower shower glass clamp",
      "Upper shower glass clamp",
    ].forEach((name) => assert(!root.getObjectByName(name), `Legacy fixed-glass object remains: ${name}.`));

    const doorwayProfile = doorwayMolding.userData;
    assert(
      JSON.stringify(doorwayProfile.outerProfile) === JSON.stringify({
        widthInches: 32.5,
        edgeTopInches: 74,
        crownTopInches: 85.5,
        shoulderRadiusInches: 11.5,
      }),
      `Squared-arch molding outer profile changed: ${JSON.stringify(doorwayProfile.outerProfile)}.`,
    );
    assert(
      JSON.stringify(doorwayProfile.innerClearOpening) === JSON.stringify({
        widthInches: 27.5,
        boundsZInches: [35, 62.5],
        edgeTopInches: 74,
        crownTopInches: 83,
        shoulderRadiusInches: 9,
      }),
      `Squared-arch molding inner profile changed: ${JSON.stringify(doorwayProfile.innerClearOpening)}.`,
    );
    assert(
      JSON.stringify(doorwayProfile.planBoundsInches?.z) === JSON.stringify([32.5, 65])
      && JSON.stringify(doorwayProfile.centeredWithinRegionInches) === JSON.stringify([32.5, 65])
      && nearly(doorwayProfile.centerZInches, 48.75, 0.001)
      && nearly(doorwayProfile.equalBayMarginsInches, 0, 0.001)
      && nearly((doorwayProfile.planBoundsInches.z[0] + doorwayProfile.planBoundsInches.z[1]) * 0.5, 48.75, 0.001)
      && nearly((doorwayProfile.innerClearOpening.boundsZInches[0] + doorwayProfile.innerClearOpening.boundsZInches[1]) * 0.5, 48.75, 0.001)
      && nearly(doorwayProfile.planBoundsInches.z[0] - doorwayProfile.centeredWithinRegionInches[0], 0, 0.001)
      && nearly(doorwayProfile.centeredWithinRegionInches[1] - doorwayProfile.planBoundsInches.z[1], 0, 0.001),
      "The 32.5-inch framed doorway must occupy the full z=32.5..65 front half with zero outer margins.",
    );
    assert(
      doorwayProfile.moldingWidthInches === 2.5
      && doorwayProfile.moldingDepthInches === 0.875
      && doorwayProfile.bevelInches === undefined
      && doorwayProfile.profileType === "ornate stepped and coved architrave"
      && doorwayProfile.profileStepCount === 3
      && doorwayProfile.coveCount === 1
      && doorwayProfile.raisedInnerBead === true
      && doorwayProfile.trueCove === true
      && doorwayProfile.customProfiledBufferGeometry === true
      && doorwayProfile.artifactFreeApertureEdge === true
      && doorwayProfile.profiled === true
      && doorwayProfile.physicallyProfiled === true
      && doorwayProfile.noSill === true
      && doorwayProfile.drySideOnly === true
      && doorwayProfile.physicallyModeled === true,
      "Shower doorway must use one ornate stepped/coved 2.5-inch architrave on the dry side, with a raised inner bead and no sill.",
    );
    assert(
      nearly((doorwayProfile.outerProfile.widthInches - doorwayProfile.innerClearOpening.widthInches) * 0.5, doorwayProfile.moldingWidthInches, 0.001)
      && nearly(doorwayProfile.innerClearOpening.boundsZInches[0] - doorwayProfile.planBoundsInches.z[0], doorwayProfile.moldingWidthInches, 0.001)
      && nearly(doorwayProfile.planBoundsInches.z[1] - doorwayProfile.innerClearOpening.boundsZInches[1], doorwayProfile.moldingWidthInches, 0.001)
      && nearly(doorwayProfile.outerProfile.shoulderRadiusInches - doorwayProfile.innerClearOpening.shoulderRadiusInches, doorwayProfile.moldingWidthInches, 0.001)
      && nearly(doorwayProfile.outerProfile.crownTopInches - doorwayProfile.innerClearOpening.crownTopInches, doorwayProfile.moldingWidthInches, 0.001),
      "Squared-arch casing inner profile must be a uniform 2.5-inch inset from its outer silhouette.",
    );
    const expectedCasingProfile = [
      [0, 0], [0, 0.18], [0.22, 0.18], [0.22, 0.32], [0.55, 0.32],
      [0.72, 0.48], [0.9, 0.58], [1.08, 0.48], [1.25, 0.38], [1.42, 0.36],
      [1.59, 0.4], [1.76, 0.5], [1.92, 0.64], [2.08, 0.64], [2.08, 0.78],
      [2.28, 0.78], [2.28, 0.875], [2.5, 0.875], [2.5, 0],
    ];
    assert(
      JSON.stringify(doorwayProfile.profilePointsInches) === JSON.stringify(expectedCasingProfile)
      && doorwayProfile.profilePointsInches.length === 19
      && nearly(Math.max(...doorwayProfile.profilePointsInches.map((point) => point[1])), 0.875, 0.0001),
      "Shower doorway casing must retain the exact 19-point stepped/coved profile with a 0.875-inch maximum projection.",
    );
    const moldingGeometryMetadata = doorwayMolding.geometry?.userData;
    assert(
      doorwayMolding.geometry?.type === "BufferGeometry"
      && doorwayMolding.geometry?.parameters?.options === undefined
      && moldingGeometryMetadata?.customProfiledBufferGeometry === true
      && moldingGeometryMetadata?.trueCove === true
      && moldingGeometryMetadata?.raisedInnerBead === true
      && moldingGeometryMetadata?.steppedReturns === true
      && moldingGeometryMetadata?.watertightSweep === true
      && moldingGeometryMetadata?.pathArcSegments === 24,
      "Shower doorway casing must use custom stepped/coved BufferGeometry, not legacy bevel options.",
    );
    assert(
      doorwayProfile.sourceAsset === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png"
      && doorwayMolding.material === counter.material
      && doorwayMolding.material?.name === "Counter wall dark brown-black reference breccia v2"
      && doorwayMolding.material?.map?.image?.width === 1254
      && doorwayMolding.material?.map?.image?.height === 1254
      && doorwayMolding.material?.bumpMap?.image?.width === 1254
      && doorwayMolding.material?.bumpMap?.image?.height === 1254,
      "The squared-arch shower casing must share the counter's exact native-resolution dark breccia material.",
    );
    assert(
      doorwayProfile.worldScaledUv === true
      && doorwayMolding.geometry?.userData?.stoneUv?.worldScaled === true
      && doorwayMolding.geometry?.userData?.stoneUv?.sharedCounterStoneAtlas === true
      && nearly(doorwayMolding.geometry?.userData?.stoneUv?.inchesPerUv, 89, 0.001),
      "Shower casing marble must retain the counter's 89-inch world-scale atlas contract.",
    );
    const showerCounterStoneMeshes = [];
    sceneState.shower.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (materials.includes(counter.material)) showerCounterStoneMeshes.push(object);
    });
    const authorizedShowerCounterStoneMeshes = new Set([
      doorwayMolding,
      pocketWainscot,
      ...wetWainscots,
      ...fasciaMarble,
      ...fasciaApertureMarbleReturns,
      ...nicheMarbleMeshes,
      solidPrismBench,
    ]);
    assert(
      showerCounterStoneMeshes.length === 23
      && authorizedShowerCounterStoneMeshes.size === 23
      && showerCounterStoneMeshes.every((object) => authorizedShowerCounterStoneMeshes.has(object)),
      `Counter marble inside the shower must be limited to the established doorway/wainscot pieces, twelve niche pieces, and solid prism bench; found ${showerCounterStoneMeshes.map((object) => object.name).join(", ")}.`,
    );

    doorwayMolding.updateWorldMatrix(true, false);
    const moldingPositions = doorwayMolding.geometry?.attributes?.position;
    const moldingIndex = doorwayMolding.geometry?.index;
    assert(moldingPositions, "Squared-arch molding has no measurable profile geometry.");
    const moldingVertex = (vertexIndex) => {
      const vertex = new Vector3().fromBufferAttribute(moldingPositions, vertexIndex).applyMatrix4(doorwayMolding.matrixWorld);
      return { x: vertex.x * 12 + 64.5, y: vertex.y * 12, z: vertex.z * 12 + 32.5 };
    };
    const moldingProfilePoints = [];
    for (let index = 0; index < moldingPositions.count; index += 1) moldingProfilePoints.push(moldingVertex(index));
    assert(moldingProfilePoints.length >= 1000, "Ornate squared-arch molding has insufficient physical profile detail.");
    assert(moldingProfilePoints.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z)), "Ornate casing contains non-finite geometry coordinates.");
    const moldingProjections = moldingProfilePoints.map((point) => point.x - 40);
    assert(
      nearly(Math.min(...moldingProjections), 0, 0.002)
      && nearly(Math.max(...moldingProjections), 0.875, 0.002),
      "Ornate casing geometry does not physically span the full 0-to-0.875-inch projection profile.",
    );
    const triangleContains = (point, first, second, third) => {
      const sign = (subject, a, b) => (
        (subject.z - b.z) * (a.y - b.y) - (a.z - b.z) * (subject.y - b.y)
      );
      const d1 = sign(point, first, second);
      const d2 = sign(point, second, third);
      const d3 = sign(point, third, first);
      const hasNegative = d1 < -0.0001 || d2 < -0.0001 || d3 < -0.0001;
      const hasPositive = d1 > 0.0001 || d2 > 0.0001 || d3 > 0.0001;
      return !(hasNegative && hasPositive);
    };
    const moldingProjectsOver = (z, y) => {
      const elementCount = moldingIndex?.count ?? moldingPositions.count;
      for (let element = 0; element < elementCount; element += 3) {
        const indices = [0, 1, 2].map((offset) => (
          moldingIndex ? moldingIndex.getX(element + offset) : element + offset
        ));
        const triangle = indices.map(moldingVertex);
        if (triangleContains({ z, y }, ...triangle)) return true;
      }
      return false;
    };
    assert(
      moldingProjectsOver(33.75, 12)
      && moldingProjectsOver(63.75, 12)
      && moldingProjectsOver(48.75, 84.25)
      && moldingProjectsOver(35.5, 80),
      "Squared-arch molding is missing solid material in a jamb, crown, or curved shoulder.",
    );
    [[48.75, 1], [48.75, 36], [48.75, 73], [48.75, 82.9], [39, 80], [58.5, 80]].forEach(([z, y]) => {
      assert(!moldingProjectsOver(z, y), `Ornate casing creates a projected artifact in the clear aperture at z=${z}, y=${y}.`);
    });
    const moldingNormals = doorwayMolding.geometry?.attributes?.normal;
    assert(moldingNormals?.count === moldingPositions.count, "Ornate casing is missing per-vertex normals.");
    for (let index = 0; index < moldingNormals.count; index += 1) {
      assert(
        Number.isFinite(moldingNormals.getX(index))
        && Number.isFinite(moldingNormals.getY(index))
        && Number.isFinite(moldingNormals.getZ(index)),
        `Ornate casing contains a non-finite normal at vertex ${index}.`,
      );
    }

    assert(
      doorwaySubstrate.userData?.separatedSkins === true
      && doorwaySubstrate.userData?.solidCore === false
      && doorwaySubstrate.userData?.noSill === true
      && JSON.stringify(doorwaySubstrate.userData?.clearPocketCavityInches) === JSON.stringify([36.25, 39.25])
      && doorwaySubstrate.userData?.cavityWidthInches === 3,
      "The squared-arch doorway substrate must preserve separate skins and the continuous three-inch glass pocket.",
    );
    assert(doorwayWetSkin.material?.transparent !== true && doorwayDrySkin.material?.transparent !== true, "Both squared-arch doorway substrate skins must remain opaque.");

    assert(slidingGlassLeaf.geometry?.type === "ExtrudeGeometry", "The glass leaf must be physically shaped to the squared arch rather than left rectangular.");
    assert(
      JSON.stringify(slidingGlassLeaf.userData?.dimensionsInches) === JSON.stringify([0.375, 82.5, 32])
      && JSON.stringify(slidingGlassLeaf.userData?.elevationBoundsInches) === JSON.stringify({ y: [0.5, 83] })
      && slidingGlassLeaf.userData?.edgeTopInches === 74
      && slidingGlassLeaf.userData?.crownTopInches === 83
      && slidingGlassLeaf.userData?.shoulderRadiusInches === 9
      && slidingGlassLeaf.userData?.silhouette === "flat-crowned squared arch"
      && slidingGlassLeaf.userData?.physicallyShapedGlass === true
      && slidingGlassLeaf.userData?.singleLeaf === true
      && slidingGlassLeaf.userData?.frameless === true
      && slidingGlassLeaf.userData?.hinged === false,
      "The pocket leaf must be one frameless 3/8-inch glass silhouette matching the 74/83-inch squared arch.",
    );
    assert(
      slidingDoor.userData?.silhouette === "flat-crowned squared arch"
      && slidingDoor.userData?.crownTopInches === 83
      && slidingDoor.userData?.shoulderRadiusInches === 9
      && slidingDoor.userData?.edgeTopInches === 74
      && slidingDoor.userData?.hangerCount === 2
      && slidingDoor.userData?.concealedHeadTrack === true
      && slidingDoor.userData?.pocketsIntoContinuousCavity === true
      && slidingDoor.userData?.singleLeaf === true
      && slidingDoor.userData?.hinged === false
      && slidingDoor.userData?.travelAxis === "negative Z",
      "The shower door metadata must describe one hinge-free squared-arch leaf pocketing into the rear wall.",
    );
    const forbiddenSwingParts = [];
    slidingDoor.traverse((object) => {
      if (/hinge|pivot|swing|center mullion/i.test(object.name || "")) forbiddenSwingParts.push(object.name);
    });
    assert(forbiddenSwingParts.length === 0, `Pocket door contains swing-door hardware: ${forbiddenSwingParts.join(", ")}.`);
    assert(!root.getObjectByName("Pocket shower door top edge"), "Obsolete straight top-edge trim must not cross the shaped glass crown.");
    [doorHangerOne, doorHangerTwo].forEach((hanger, index) => {
      const hangerBounds = inchesBox(hanger);
      assert(
        hanger.parent === slidingDoor
        && JSON.stringify(hanger.userData?.dimensionsInches) === JSON.stringify([0.18, 0.24, 0.32])
        && hanger.userData?.concealedAboveCrown === true
        && hanger.userData?.recessedBehindDoorwayHead === true
        && hanger.userData?.movesWithLeaf === true
        && hanger.visible === false,
        `Concealed pocket hanger ${index + 1} is not attached to the translating leaf.`,
      );
      assert(
        nearly(hangerBounds.size.x, 0.18, 0.02)
        && nearly(hangerBounds.size.y, 0.24, 0.02)
        && nearly(hangerBounds.size.z, 0.32, 0.02)
        && hangerBounds.min.y >= 85.5,
        `Concealed pocket hanger ${index + 1} is not physically recessed above the outer crown.`,
      );
    });
    const showerRuntime = {
      objectCount: 0,
      meshCount: 0,
      groupCount: 0,
      positionCount: 0,
      indexCount: 0,
      rows: [],
    };
    sceneState.shower.traverse((object) => {
      const positionCount = object.geometry?.attributes?.position?.count || 0;
      const indexCount = object.geometry?.index?.count || 0;
      showerRuntime.objectCount += 1;
      if (object.isMesh) showerRuntime.meshCount += 1;
      if (object.isGroup) showerRuntime.groupCount += 1;
      showerRuntime.positionCount += positionCount;
      showerRuntime.indexCount += indexCount;
      showerRuntime.rows.push([
        object.name,
        object.type,
        ...object.position.toArray().map((value) => Number(value.toFixed(6))),
        ...object.rotation.toArray().slice(0, 3).map((value) => Number(value.toFixed(6))),
        positionCount,
        indexCount,
      ]);
    });
    let showerRuntimeHash = 2166136261;
    JSON.stringify(showerRuntime.rows).split("").forEach((character) => {
      showerRuntimeHash ^= character.charCodeAt(0);
      showerRuntimeHash = Math.imul(showerRuntimeHash, 16777619);
    });
    showerRuntime.hash = (showerRuntimeHash >>> 0).toString(16).padStart(8, "0");
    delete showerRuntime.rows;
    assert(
      JSON.stringify(showerRuntime) === JSON.stringify({
        objectCount: 373,
        meshCount: 353,
        groupCount: 20,
        positionCount: 264009,
        indexCount: 15492,
        hash: "b2c618de",
      }),
      `Frozen shower runtime changed: ${JSON.stringify(showerRuntime)}.`,
    );

    const glassMetadata = glassSystem.userData;
    assert(glassMetadata.columns === 4 && glassMetadata.rows === 16, "Glass-block window must use a 4 by 16 grid.");
    assert(nearly(glassMetadata.blockFaceSizeInches, 5.75, 0.001), "Glass-block face size must be 5.75 inches.");
    assert(JSON.stringify(glassMetadata.blockSizeInches) === JSON.stringify([5.75, 5.75, 3.25]), "Glass-block physical size metadata must be 5.75 by 5.75 by 3.25 inches.");
    assert(nearly(glassMetadata.modulePitchInches, 6, 0.001), "Glass-block module pitch must be six inches.");
    assert(nearly(glassMetadata.jointWidthInches, 0.25, 0.001), "Glass-block joints must be 0.25 inch.");
    assert(nearly(glassMetadata.depthInches, 3.25, 0.001), "Glass blocks must be 3.25 inches deep.");
    assert(
      JSON.stringify(glassMetadata.yEnvelopeInches) === JSON.stringify([0, 96]),
      "Glass-block modules must use the y=0..96 measured envelope.",
    );
    assert(
      JSON.stringify(counter.userData?.dimensionsInches) === JSON.stringify([89, 18, 8]),
      `Vanity stone must be 89 by 18 by 8 inches; found ${JSON.stringify(counter.userData?.dimensionsInches)}.`,
    );
    assert(
      JSON.stringify(counter.userData?.spansWindowInches) === JSON.stringify([40, 64]),
      "Vanity stone metadata must span the full 40-to-64-inch window.",
    );
    assert(JSON.stringify(southWallWest.userData?.endpointsInches) === JSON.stringify([[0, 67.25], [50, 67.25]]), "West entry wall must terminate at the 50-inch opening station.");
    assert(JSON.stringify(southWallEast.userData?.endpointsInches) === JSON.stringify([[82, 67.25], [93, 67.25]]), "East entry wall must begin at the 82-inch opening station.");
    assert(JSON.stringify(entryLintel.userData?.endpointsInches) === JSON.stringify([[50, 67.25], [82, 67.25]]) && entryLintel.userData?.bottomInches === 84 && entryLintel.userData?.heightInches === 12 && entryLintel.userData?.planCutaway === true, "Entry lintel must retain the unobstructed 32 by 84-inch opening and hide in plan.");

    const bounds = {
      shower: inchesBox(shower),
      pocketPartition: inchesBox(pocketPartition),
      pocketWetSkin: inchesBox(pocketWetSkin),
      pocketDrySkin: inchesBox(pocketDrySkin),
      pocketWainscot: roomBox(pocketWainscot),
      pocketWainscotWorld: inchesBox(pocketWainscot),
      doorwayMolding: roomBox(doorwayMolding),
      doorwaySubstrate: roomBox(doorwaySubstrate),
      doorwayWetSkin: roomBox(doorwayWetSkin),
      doorwayDrySkin: roomBox(doorwayDrySkin),
      slidingGlassLeaf: inchesBox(slidingGlassLeaf),
      doorHangerOne: inchesBox(doorHangerOne),
      doorHangerTwo: inchesBox(doorHangerTwo),
      slidingDoorTrack: inchesBox(slidingDoorTrack),
      slidingDoorJamb: inchesBox(slidingDoorJamb),
      glassWindow: roomBox(glassWindow),
      glassSystem: roomBox(glassSystem),
      glassBacking: roomBox(glassBacking),
      representativeGlassBlock: roomBox(representativeGlassBlock),
      representativeGlassRim: roomBox(representativeGlassRim),
      representativeWavyCenter: roomBox(representativeWavyCenter),
      counter: roomBox(counter),
      backsplash: roomBox(backsplash),
      stonePier: roomBox(stonePier),
      oakColumn: roomBox(oakColumn),
      vanityCarcass: roomBox(vanityCarcass),
      vanityTopCap: roomBox(vanityTopCap),
      sink: roomBox(sink),
      mirror: roomBox(mirror),
      mirrorLeftLed: roomBox(mirrorLeftLed),
      mirrorRightLed: roomBox(mirrorRightLed),
      baseMolding: roomBox(baseMolding),
      toilet: inchesBox(toilet),
    };

    assert(nearly(bounds.shower.size.x, 40, 0.15), `Shower floor width must be 40 inches; found ${bounds.shower.size.x.toFixed(2)}.`);
    assert(nearly(bounds.shower.size.z, 65, 0.15), `Shower floor depth must be 65 inches; found ${bounds.shower.size.z.toFixed(2)}.`);
    assert(bounds.shower.size.y <= 2.25, `Shower floor is not flat/curbless: ${bounds.shower.size.y.toFixed(2)} inches high.`);
    assert(bounds.shower.min.y >= -1 && bounds.shower.max.y <= 2.25, "Shower floor is not aligned to the bathroom floor.");
    assert(nearly(bounds.pocketPartition.size.x, 4.5, 0.1), `Pocket wall must be 4.5 inches thick; found ${bounds.pocketPartition.size.x.toFixed(2)}.`);
    assert(
      nearly(bounds.pocketWetSkin.size.z, 32.5, 0.1)
      && nearly(bounds.pocketDrySkin.size.z, 32.5, 0.1),
      `Pocket wall's opaque skins must close the rear 32.5 inches; found wet=${bounds.pocketWetSkin.size.z.toFixed(2)}, dry=${bounds.pocketDrySkin.size.z.toFixed(2)}.`,
    );
    assert(nearly(bounds.pocketPartition.size.y, 96, 0.1), `Pocket wall must reach the 96-inch ceiling; found ${bounds.pocketPartition.size.y.toFixed(2)}.`);
    assert(pocketWetSkin.material?.transparent !== true && pocketWetSkin.material?.opacity === 1, "Pocket wet-side skin must be opaque.");
    assert(pocketDrySkin.material?.transparent !== true && pocketDrySkin.material?.opacity === 1, "Pocket dry-side skin must be opaque.");
    assert(pocketPartition.userData?.closesRearHalfOfShower === true && pocketPartition.userData?.fullHeight === true, "Pocket partition metadata must describe a full-height rear-half wall.");
    assert(pocketPartition.userData?.pocketWidthInches === 3, "Pocket partition must retain a three-inch internal cavity.");
    assert(
      JSON.stringify(pocketPartition.userData?.cavityBoundsXInches) === JSON.stringify([36.25, 39.25])
      && pocketPartition.userData?.cavityClearHeightInches === 84.25
      && JSON.stringify(pocketPartition.userData?.continuousPocketPathZInches) === JSON.stringify([0, 32.5])
      && pocketPartition.userData?.acceptsSquaredArchSlidingLeaf === true,
      "Rear opaque wall must expose a continuous three-inch pocket tall enough for the squared-arch leaf.",
    );
    const physicalPocketWidth = bounds.pocketDrySkin.min.x - bounds.pocketWetSkin.max.x;
    assert(nearly(physicalPocketWidth, 3, 0.05), `Physical glass pocket must be three inches wide; found ${physicalPocketWidth.toFixed(2)}.`);
    assert(
      nearly(bounds.pocketWainscot.min.x, 39.25, 0.03)
      && nearly(bounds.pocketWainscot.max.x, 40, 0.03)
      && nearly(bounds.pocketWainscot.min.z, 0, 0.03)
      && nearly(bounds.pocketWainscot.max.z, 32.5, 0.03)
      && nearly(bounds.pocketWainscot.min.y, 0, 0.03)
      && nearly(bounds.pocketWainscot.max.y, 36, 0.03),
      `Dry-side counter-marble wainscot must reach the doorway casing across x=39.25..40, z=0..32.5, y=0..36; found ${JSON.stringify(bounds.pocketWainscot)}.`,
    );
    assert(
      pocketWainscot.material === counter.material
      && JSON.stringify(pocketWainscot.userData?.dimensionsInches) === JSON.stringify([0.75, 36, 32.5])
      && JSON.stringify(pocketWainscot.userData?.planBoundsInches) === JSON.stringify({ x: [39.25, 40], z: [0, 32.5] })
      && JSON.stringify(pocketWainscot.userData?.elevationBoundsInches) === JSON.stringify({ y: [0, 36] })
      && pocketWainscot.userData?.counterTopAligned === true
      && pocketWainscot.userData?.drySideOnly === true
      && pocketWainscot.userData?.physicallyModeled === true
      && pocketWainscot.userData?.worldScaledUv === true
      && pocketWainscot.userData?.reachesDoorwayMolding === true
      && nearly(pocketWainscot.userData?.meetsDoorwayMoldingAtZInches, 32.5, 0.001)
      && nearly(pocketWainscot.userData?.doorwayJambExtensionInches, 0, 0.001)
      && pocketWainscot.userData?.exactPocketMouthButtJoint === true
      && pocketWainscot.userData?.sourceAsset === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png"
      && pocketWainscot.geometry?.userData?.stoneUv?.worldScaled === true
      && nearly(pocketWainscot.geometry?.userData?.stoneUv?.inchesPerUv, 89, 0.001),
      "Closed-wall wainscot must be dimensional dry-side counter marble, use the shared 89-inch UV scale, and butt directly into the casing at the pocket mouth.",
    );
    assert(
      nearly(bounds.doorwayMolding.min.x, 40, 0.03)
      && nearly(bounds.doorwayMolding.max.x, 40.875, 0.03)
      && nearly(bounds.doorwayMolding.min.z, 32.5, 0.03)
      && nearly(bounds.doorwayMolding.max.z, 65, 0.03)
      && nearly(bounds.doorwayMolding.min.y, 0, 0.03)
      && nearly(bounds.doorwayMolding.max.y, 85.5, 0.03),
      `Counter-marble doorway molding must occupy x=40..40.875, z=32.5..65, y=0..85.5; found ${JSON.stringify(bounds.doorwayMolding)}.`,
    );
    assert(
      nearly(bounds.doorwaySubstrate.min.x, 35.5, 0.03)
      && nearly(bounds.doorwaySubstrate.max.x, 40, 0.03)
      && nearly(bounds.doorwaySubstrate.min.z, 32.5, 0.03)
      && nearly(bounds.doorwaySubstrate.max.z, 65, 0.03)
      && nearly(bounds.doorwaySubstrate.min.y, 0, 0.03)
      && nearly(bounds.doorwaySubstrate.max.y, 96, 0.03),
      `Squared-arch doorway substrate envelope changed: ${JSON.stringify(bounds.doorwaySubstrate)}.`,
    );
    assert(
      nearly(bounds.doorwayWetSkin.min.x, 35.5, 0.03)
      && nearly(bounds.doorwayWetSkin.max.x, 36.25, 0.03)
      && nearly(bounds.doorwayDrySkin.min.x, 39.25, 0.03)
      && nearly(bounds.doorwayDrySkin.max.x, 40, 0.03)
      && nearly(bounds.doorwayDrySkin.min.x - bounds.doorwayWetSkin.max.x, 3, 0.03),
      "Doorway wet/dry substrate skins do not preserve the x=36.25..39.25 pocket cavity.",
    );
    assert(
      JSON.stringify(doorwayDrySkin.userData?.lowerPocketSideNotchInches) === JSON.stringify({
        x: [39.25, 40],
        y: [0, 36],
        z: [32.5, 32.5],
      })
      && doorwayDrySkin.userData?.notchedForMarbleWainscotExtension === false
      && doorwayDrySkin.userData?.wainscotAbutsCasingAtPocketMouth === true
      && doorwaySubstrate.userData?.drySkinNotchedForMarbleWainscotExtension === false
      && doorwaySubstrate.userData?.wainscotAbutsCasingAtPocketMouth === true,
      "Dry doorway substrate must retain a zero-length notch because the wainscot and casing meet at the exact pocket mouth.",
    );
    const expectedBaseRuns = [
      { id: "south-west", x: [40.875, 50], z: [63.815, 64.44], finishOffset: -0.56 },
      { id: "south-east", x: [82, 93], z: [63.815, 64.44], finishOffset: -0.56 },
      { id: "toilet-pocket-west", x: [93.56, 94.185], z: [65, 84], finishOffset: 0.56 },
      { id: "toilet-pocket-south", x: [93, 129], z: [82.815, 83.44], finishOffset: -0.56 },
      { id: "east", x: [128.375, 129], z: [18, 84], finishOffset: 0 },
    ];
    const baseRuns = baseMolding.children.filter((child) => child.userData?.baseMoldingRun === true);
    assert(
      baseMolding.userData?.heightInches === 4.5
      && baseMolding.userData?.projectionInches === 0.625
      && baseMolding.userData?.runCount === 5
      && baseMolding.userData?.usesCounterMarble === true
      && baseMolding.userData?.worldScaledUv === true
      && Array.isArray(baseMolding.userData?.profilePointsInches)
      && baseMolding.userData.profilePointsInches.length >= 3
      && baseMolding.userData?.noEntryThreshold === true
      && baseMolding.userData?.noShowerThreshold === true
      && baseRuns.length === 5,
      "Main-room marble base must report five 4.5-inch-high, 0.625-inch-projecting runs and no thresholds.",
    );
    expectedBaseRuns.forEach((expectedRun) => {
      const run = baseRuns.find((candidate) => candidate.userData?.runId === expectedRun.id);
      assert(run, `Missing main-room marble base run: ${expectedRun.id}.`);
      const runBounds = roomBox(run);
      assert(
        nearly(runBounds.min.x, expectedRun.x[0], 0.03)
        && nearly(runBounds.max.x, expectedRun.x[1], 0.03)
        && nearly(runBounds.min.z, expectedRun.z[0], 0.03)
        && nearly(runBounds.max.z, expectedRun.z[1], 0.03)
        && nearly(runBounds.min.y, 0, 0.03)
        && nearly(runBounds.max.y, 4.5, 0.03),
        `Main-room marble base run ${expectedRun.id} has wrong physical bounds: ${JSON.stringify(runBounds)}.`,
      );
      assert(
        run.material === counter.material
        && nearly(run.userData?.finishedWallOffsetInches, expectedRun.finishOffset, 0.02)
        && run.userData?.worldScaledUv === true
        && run.geometry?.userData?.stoneUv?.worldScaled === true
        && nearly(run.geometry?.userData?.stoneUv?.inchesPerUv, 89, 0.001),
        `Main-room marble base run ${expectedRun.id} must share counter marble and its 89-inch world UV scale.`,
      );
    });
    assert(bounds.baseMolding.min.y >= -0.03 && nearly(bounds.baseMolding.max.y, 4.5, 0.03), "Main-room marble base must stay on the floor datum and stop at y=4.5 inches.");
    assert(
      nearly(bounds.baseMolding.min.x, 40.875, 0.03)
      && nearly(bounds.baseMolding.max.x, 129, 0.03)
      && nearly(bounds.baseMolding.min.z, 18, 0.03)
      && nearly(bounds.baseMolding.max.z, 84, 0.03)
      && nearly(baseMolding.userData?.reliefTileFinishBuildUpInches, 0.56, 0.02),
      `Main-room marble base union must occupy only the approved perimeter envelope; found ${JSON.stringify(bounds.baseMolding)}.`,
    );
    assert(
      baseRuns.every((run) => {
        const runBounds = roomBox(run);
        const crossesEntry = runBounds.max.x > 50.001 && runBounds.min.x < 81.999 && runBounds.min.z < 64.441 && runBounds.max.z > 63.814;
        const crossesShowerThreshold = runBounds.max.x > -0.001 && runBounds.min.x < 40.001 && runBounds.min.z < 64.441 && runBounds.max.z > 63.814;
        return !crossesEntry && !crossesShowerThreshold;
      }),
      "Marble base molding crosses the doorless entry or curbless shower threshold.",
    );
    assert(
      nearly(bounds.doorwayMolding.min.z - bounds.pocketWainscot.max.z, 0, 0.03)
      && nearly(65 - bounds.doorwayMolding.max.z, 0, 0.03),
      "Dry-side marble wainscot must meet the doorway casing at z=32.5 while the casing fills the complete front half through z=65.",
    );
    const southWestBase = baseRuns.find((run) => run.userData?.runId === "south-west");
    const eastBase = baseRuns.find((run) => run.userData?.runId === "east");
    assert(planGap(roomBox(southWestBase), bounds.doorwayMolding) <= 0.03, "Southwest base run must butt the full-half doorway casing without a gap.");
    assert(planGap(roomBox(eastBase), bounds.counter) <= 0.03, "East-wall base does not begin cleanly at the counter's z=18 endpoint.");
    assert(
      bounds.slidingGlassLeaf.min.x >= bounds.pocketWetSkin.max.x
      && bounds.slidingGlassLeaf.max.x <= bounds.pocketDrySkin.min.x,
      "Sliding glass does not physically fit between the opaque pocket skins.",
    );
    assert(
      bounds.slidingGlassLeaf.max.x <= bounds.pocketWainscotWorld.min.x + 0.03,
      "Closed sliding glass intersects the dry-side marble wainscot.",
    );
    assert(
      slidingGlassLeaf.material?.transparent === true
      && slidingGlassLeaf.material?.opacity <= 0.1
      && slidingGlassLeaf.material?.transmission >= 0.95
      && nearly(slidingGlassLeaf.material?.thickness, 0.018, 0.001)
      && nearly(slidingGlassLeaf.material?.ior, 1.5, 0.001),
      "Pocket door leaf must use transmissive transparent glass.",
    );
    assert(nearly(bounds.slidingGlassLeaf.size.x, 0.375, 0.03), `Sliding glass must be 3/8 inch thick; found ${bounds.slidingGlassLeaf.size.x.toFixed(3)}.`);
    assert(
      nearly(bounds.slidingGlassLeaf.min.y, 0.5, 0.03)
      && nearly(bounds.slidingGlassLeaf.max.y, 83, 0.03)
      && nearly(bounds.slidingGlassLeaf.size.y, 82.5, 0.03),
      `Shaped glass must run from y=0.5 to its y=83 crown; found ${bounds.slidingGlassLeaf.min.y.toFixed(2)}..${bounds.slidingGlassLeaf.max.y.toFixed(2)}.`,
    );
    const closedDoorStart = bounds.slidingGlassLeaf.min.z - bounds.shower.min.z;
    const closedDoorEnd = bounds.slidingGlassLeaf.max.z - bounds.shower.min.z;
    assert(nearly(closedDoorStart, 32.75, 0.1) && nearly(closedDoorEnd, 64.75, 0.1), `Closed pocket door must span shower z=32.75..64.75; found ${closedDoorStart.toFixed(2)}..${closedDoorEnd.toFixed(2)}.`);
    slidingGlassLeaf.updateWorldMatrix(true, false);
    const glassPositions = slidingGlassLeaf.geometry?.attributes?.position;
    assert(glassPositions, "Squared-arch glass leaf has no profile geometry.");
    const glassProfilePoints = [];
    for (let index = 0; index < glassPositions.count; index += 1) {
      const point = new Vector3().fromBufferAttribute(glassPositions, index).applyMatrix4(slidingGlassLeaf.matrixWorld);
      glassProfilePoints.push({ x: point.x * 12 + 64.5, y: point.y * 12, z: point.z * 12 + 32.5 });
    }
    const hasGlassPoint = (z, y, tolerance = 0.03) => glassProfilePoints.some((point) => (
      nearly(point.z, z, tolerance) && nearly(point.y, y, tolerance)
    ));
    [
      [32.75, 0.5], [64.75, 0.5], [64.75, 74], [62.5, 74],
      [53.5, 83], [44, 83], [35, 74], [32.75, 74],
    ].forEach(([z, y]) => assert(hasGlassPoint(z, y), `Squared-arch glass is missing profile datum z=${z}, y=${y}.`));
    const glassArcPointCount = (centerZ, minZ, maxZ) => {
      const unique = new Set();
      glassProfilePoints.forEach((point) => {
        if (
          Math.abs(Math.hypot(point.z - centerZ, point.y - 74) - 9) <= 0.025
          && point.z >= minZ - 0.02 && point.z <= maxZ + 0.02
          && point.y >= 74 - 0.02 && point.y <= 83 + 0.02
        ) unique.add(`${point.z.toFixed(3)},${point.y.toFixed(3)}`);
      });
      return unique.size;
    };
    assert(
      glassArcPointCount(44, 35, 44) >= 6 && glassArcPointCount(53.5, 53.5, 62.5) >= 6,
      "Glass leaf geometry does not follow the two nine-inch squared-arch shoulders.",
    );
    assert(closedDoorStart <= 35 && closedDoorEnd >= 62.5, "Closed glass does not seal behind both sides of the 27.5-inch inner arch opening.");
    assert(
      nearly(bounds.slidingDoorTrack.size.x, 0.18, 0.02)
      && nearly(bounds.slidingDoorTrack.size.y, 0.3, 0.02)
      && nearly(bounds.slidingDoorTrack.size.z, 64.75, 0.1),
      `Pocket-door head track must be a recessed 0.18 by 0.3 by 64.75-inch channel; found ${JSON.stringify(bounds.slidingDoorTrack.size)}.`,
    );
    assert(
      nearly(bounds.slidingDoorTrack.center.y, 85.85, 0.03)
      && bounds.slidingDoorTrack.min.y >= 85.5
      && bounds.slidingDoorTrack.max.y < 96,
      `Concealed head track must sit above the 85.5-inch outer crown; found y=${bounds.slidingDoorTrack.min.y.toFixed(2)}..${bounds.slidingDoorTrack.max.y.toFixed(2)}.`,
    );
    assert(
      slidingDoorTrack.visible === false
      && slidingDoorTrack.userData?.concealedAboveDoorwayCrown === true
      && slidingDoorTrack.userData?.nonVisibleHardware === true,
      "Pocket-door head track must remain named for auditability but non-visible in every render.",
    );
    const doorToJambGap = bounds.slidingDoorJamb.min.z - (bounds.shower.min.z + 64.75);
    assert(Math.abs(doorToJambGap) <= 0.05, `Pocket door leading edge must meet the south jamb; gap is ${doorToJambGap.toFixed(3)} inches.`);
    assert(nearly(bounds.slidingDoorJamb.max.z - bounds.shower.min.z, 65, 0.05), "South closure jamb must finish at the shower's 65-inch boundary.");
    const closedDoorPosition = slidingDoor.position.clone();
    const closedDoorQuaternion = slidingDoor.quaternion.clone();
    const fixedMoldingMatrix = doorwayMolding.matrixWorld.elements.map((value) => Number(value.toFixed(8)));
    const openDoorResult = api.setShowerDoorOpen(true, { render: false });
    const openDoorBounds = inchesBox(slidingGlassLeaf);
    const openDoorStart = openDoorBounds.min.z - bounds.shower.min.z;
    const openDoorEnd = openDoorBounds.max.z - bounds.shower.min.z;
    assert(openDoorResult.open === true && api.showerDoorOpen === true, "Pocket-door API did not report the open state.");
    assert(nearly(openDoorStart, 0.5, 0.1) && nearly(openDoorEnd, 32.5, 0.1), `Open glass must fit inside z=0.5..32.5 pocket; found ${openDoorStart.toFixed(2)}..${openDoorEnd.toFixed(2)}.`);
    assert(openDoorBounds.max.x <= bounds.pocketWainscotWorld.min.x + 0.03, "Open sliding glass intersects the dry-side marble wainscot.");
    assert(nearly((closedDoorPosition.z - slidingDoor.position.z) * 12, 32.25, 0.1), "Pocket door must translate 32.25 inches north into the wall.");
    assert(nearly(slidingDoor.position.x, closedDoorPosition.x, 0.001) && nearly(slidingDoor.position.y, closedDoorPosition.y, 0.001), "Pocket door may only translate along Z.");
    assert(slidingDoor.quaternion.angleTo(closedDoorQuaternion) < 0.000001, "Pocket door rotated like a hinged leaf instead of translating only along Z.");
    doorwayMolding.updateWorldMatrix(true, false);
    assert(
      JSON.stringify(doorwayMolding.matrixWorld.elements.map((value) => Number(value.toFixed(8)))) === JSON.stringify(fixedMoldingMatrix),
      "Fixed counter-marble doorway molding moved with the sliding leaf.",
    );
    const closeDoorResult = api.setShowerDoorOpen(false, { render: false });
    assert(closeDoorResult.open === false && api.showerDoorOpen === false, "Pocket-door API did not restore the closed state.");
    assert(slidingDoor.position.distanceTo(closedDoorPosition) < 0.001, "Pocket door did not return to its exact closed transform.");
    [
      "Bathroom full-height window glazing",
      "Bathroom black window frame",
      "Window left jamb",
      "Window right jamb",
      "Window floor rail",
      "Window head rail",
      "Window horizontal transom",
    ].forEach((name) => assert(!root.getObjectByName(name), `Legacy sheet-window object remains: ${name}.`));

    assert(nearly(bounds.glassWindow.size.x, 24, 0.3), `Glass-block opening must be nominally 24 inches wide; found ${bounds.glassWindow.size.x.toFixed(2)}.`);
    assert(bounds.glassWindow.min.y <= 0.05 && bounds.glassWindow.max.y >= 95.95, "Glass-block window group must retain the floor-to-ceiling 0..96-inch opening.");
    assert(JSON.stringify(glassMetadata.planBoundsInches?.x) === JSON.stringify([40, 64]), "Glass-block system must occupy the x=40..64 opening.");
    assert(
      nearly(glassMetadata.planBoundsInches?.z?.[0], -3.275, 0.02)
      && nearly(glassMetadata.planBoundsInches?.z?.[1], -0.025, 0.02)
      && nearly(glassMetadata.planBoundsInches.z[1] - glassMetadata.planBoundsInches.z[0], 3.25, 0.02),
      "Glass-block system plan metadata must describe a 3.25-inch-deep wall-recessed field.",
    );
    const glassBodies = [];
    const glassRims = [];
    const glassCenters = [];
    glassSystem.traverse((object) => {
      if (object.userData?.part === "glass-block-shell") glassBodies.push(object);
      if (object.userData?.part === "raised-rim") glassRims.push(object);
      if (object.userData?.part === "wavy-center") glassCenters.push(object);
    });
    assert(glassBodies.length === 64, `Glass-block system must contain 64 block bodies; found ${glassBodies.length}.`);
    assert(glassRims.length === 64, `Glass-block system must contain 64 raised rims; found ${glassRims.length}.`);
    assert(glassCenters.length === 64, `Glass-block system must contain 64 wavy centers; found ${glassCenters.length}.`);
    assert(glassBodies.includes(representativeGlassBlock), "Named glass-block representative is not an installed block body.");
    assert(glassRims.includes(representativeGlassRim), "Named raised-rim representative is not an installed block rim.");
    assert(glassCenters.includes(representativeWavyCenter), "Named wavy-center representative is not an installed block center.");
    const seenGlassCells = new Set();
    glassBodies.forEach((block) => {
      const { row, column, dimensionsInches } = block.userData;
      assert(Number.isInteger(row) && row >= 0 && row < 16, `${block.name} has an invalid row index.`);
      assert(Number.isInteger(column) && column >= 0 && column < 4, `${block.name} has an invalid column index.`);
      assert(JSON.stringify(dimensionsInches) === JSON.stringify([5.75, 5.75, 3.25]), `${block.name} has the wrong physical dimensions.`);
      seenGlassCells.add(`${row}:${column}`);
      const blockBounds = roomBox(block);
      assert(nearly(blockBounds.center.x, 43 + column * 6, 0.02), `${block.name} is off its six-inch horizontal module.`);
      assert(nearly(blockBounds.center.y, 3 + row * 6, 0.02), `${block.name} is off its six-inch vertical module.`);
      assert(nearly(blockBounds.size.x, 5.75, 0.03) && nearly(blockBounds.size.y, 5.75, 0.03), `${block.name} is not a 5.75-inch square.`);
      assert(nearly(blockBounds.size.z, 3.25, 0.03), `${block.name} is not 3.25 inches deep.`);
    });
    assert(seenGlassCells.size === 64, `Glass-block row/column metadata describes only ${seenGlassCells.size} unique cells.`);
    assert(nearly(Math.min(...glassBodies.map((block) => roomBox(block).min.x)), 40.125, 0.03), "Glass-block visible field has the wrong left perimeter joint.");
    assert(nearly(Math.max(...glassBodies.map((block) => roomBox(block).max.x)), 63.875, 0.03), "Glass-block visible field has the wrong right perimeter joint.");
    assert(nearly(Math.min(...glassBodies.map((block) => roomBox(block).min.y)), 0.125, 0.03), "Glass-block visible field has the wrong bottom perimeter joint.");
    assert(nearly(Math.max(...glassBodies.map((block) => roomBox(block).max.y)), 95.875, 0.03), "Glass-block visible field has the wrong top perimeter joint.");
    assert(representativeWavyCenter.userData?.wavy === true, "Representative glass-block center must report its wavy optical surface.");
    assert(bounds.representativeWavyCenter.size.x < bounds.representativeGlassRim.size.x - 0.2, "Wavy glass center is not inset from its raised rim horizontally.");
    assert(bounds.representativeWavyCenter.size.y < bounds.representativeGlassRim.size.y - 0.2, "Wavy glass center is not inset from its raised rim vertically.");
    assert(bounds.representativeWavyCenter.size.z > 0.02, "Wavy glass center has no modeled optical depth.");
    const glassMaterials = [];
    representativeGlassBlock.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => glassMaterials.push(material));
    });
    assert(glassMaterials.some((material) => material?.transparent === true && material?.transmission > 0.5), "Glass blocks must use transmissive transparent material.");
    const backingMaterials = [];
    glassBacking.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => backingMaterials.push(material));
    });
    assert(backingMaterials.length > 0, "Glass-block joint backing is missing its physical joint meshes.");
    backingMaterials.forEach((material) => {
      assert(material?.transparent !== true && material?.opacity === 1, "Glass-block joint backing must remain opaque.");
      assert(material?.color && material.color.r < 0.25 && material.color.g < 0.25 && material.color.b < 0.25, "Glass-block joint backing must be dark.");
    });

    const showerRoomBounds = roomBox(shower);
    const windowShowerGap = planGap(bounds.glassWindow, showerRoomBounds);
    assert(windowShowerGap <= 0.1, `Glass-block window is not adjacent to the shower; plan gap is ${windowShowerGap.toFixed(2)} inches.`);
    const counterWindowOverlap = overlap(
      [bounds.counter.min.x, bounds.counter.max.x],
      [40, 64],
    );
    assert(counterWindowOverlap >= 23.9, `Counter crosses only ${counterWindowOverlap.toFixed(2)} inches of the 24-inch window.`);
    assert(nearly(bounds.counter.min.x, 40, 0.05) && nearly(bounds.counter.max.x, 129.25, 0.05), "Stone counter must run from x=40 through its hidden quarter-inch east-wall embed.");
    assert(JSON.stringify(counter.userData?.planBoundsInches) === JSON.stringify({ startX: 40, endX: 129, northZ: 0, southZ: 18 }), "Stone counter must retain its visible x=40..129, z=0..18-inch contract.");
    assert(counter.userData?.visibleEastEndInches === 129 && counter.userData?.embeddedEastEndInches === 0.25 && counter.userData?.eastEndCapVisible === false, "Counter east end must terminate invisibly inside the wall rather than clad its face.");
    assert(nearly(bounds.counter.min.z, 0, 0.05) && nearly(bounds.counter.max.z, 18, 0.05), "Stone counter must occupy z=0..18 inches.");
    assert(nearly(bounds.counter.min.y, 28, 0.05) && nearly(bounds.counter.max.y, 36, 0.05), "Stone counter must occupy y=28..36 inches.");
    assert(nearly(bounds.backsplash.min.x, 64, 0.05) && nearly(bounds.backsplash.max.x, 120, 0.05), "Curved stone upstand must span x=64..120 inches.");
    assert(nearly(bounds.backsplash.min.y, 36, 0.05) && nearly(bounds.backsplash.max.y, 44, 0.05), "Stone upstand must be eight inches high at y=36..44.");
    assert(nearly(bounds.backsplash.min.z, 0, 0.05) && nearly(bounds.backsplash.max.z, 1.25, 0.05), "Stone upstand must be a true 1.25-inch-deep extrusion.");
    assert(backsplash.geometry?.type === "ExtrudeGeometry", "Stone upstand must use physical extruded geometry.");
    assert(backsplash.userData?.physicallyModeled === true && backsplash.userData?.quarterRound?.corner === "top-right", "Stone upstand must report its physical top-right quarter-round contract.");
    assert(JSON.stringify(backsplash.userData?.quarterRound?.centerInches) === JSON.stringify([116, 40]) && nearly(backsplash.userData?.quarterRound?.radiusInches, 4, 0.001), "Stone upstand must use the four-inch quarter round centered at x=116, y=40.");
    assert(backsplash.userData?.quarterRound?.arcStartDegrees === 0 && backsplash.userData?.quarterRound?.arcEndDegrees === 90, "Stone upstand arc must cover exactly one 90-degree quadrant, not a semicircle.");
    assert(backsplash.userData?.profile === "rectangle with top-right quarter-round elevation corner", "Stone upstand must identify a top-right quarter-round profile rather than a semicircular cap.");
    const upstandPositions = backsplash.geometry.attributes.position;
    const upstandArcPoints = new Set();
    const upstandProfilePoints = [];
    let forbiddenLowerSemicirclePoints = 0;
    for (let index = 0; index < upstandPositions.count; index += 1) {
      const x = upstandPositions.getX(index) * 12;
      const y = upstandPositions.getY(index) * 12;
      const radius = Math.hypot(x - 116, y - 40);
      upstandProfilePoints.push([x, y]);
      if (x >= 115.99 && y >= 39.99 && nearly(radius, 4, 0.01)) upstandArcPoints.add(`${x.toFixed(3)}:${y.toFixed(3)}`);
      if (x > 116.01 && y < 39.99 && nearly(radius, 4, 0.01)) forbiddenLowerSemicirclePoints += 1;
    }
    const hasUpstandProfilePoint = (expectedX, expectedY) => upstandProfilePoints.some(([x, y]) => (
      nearly(x, expectedX, 0.01) && nearly(y, expectedY, 0.01)
    ));
    [[64, 36], [120, 36], [120, 40], [116, 44], [64, 44]].forEach(([x, y]) => {
      assert(hasUpstandProfilePoint(x, y), `Stone upstand is missing exact profile waypoint (${x}, ${y}).`);
    });
    assert(upstandArcPoints.size >= 20, `Stone upstand quarter round is not geometrically resolved; found ${upstandArcPoints.size} arc points.`);
    assert(forbiddenLowerSemicirclePoints === 0, `Stone upstand retains ${forbiddenLowerSemicirclePoints} lower-half arc vertices from the obsolete semicircular end.`);
    assert(bounds.backsplash.max.x < 129 - 8, "Stone upstand must finish in front of the mirror without reaching or cladding the east wall.");
    assert(nearly(bounds.stonePier.min.x, 64, 0.05) && nearly(bounds.stonePier.max.x, 88, 0.05), "Stone pier must span x=64..88 inches.");
    assert(nearly(bounds.stonePier.min.z, 0, 0.05) && nearly(bounds.stonePier.max.z, 18, 0.05), "Stone pier must span the full counter depth.");
    assert(nearly(bounds.stonePier.min.y, 0, 0.05) && nearly(bounds.stonePier.max.y, 28, 0.05), "Stone pier must support the counter from floor to y=28.");
    const counterPierWidthOverlap = overlap([bounds.counter.min.x, bounds.counter.max.x], [bounds.stonePier.min.x, bounds.stonePier.max.x]);
    const counterPierDepthOverlap = overlap([bounds.counter.min.z, bounds.counter.max.z], [bounds.stonePier.min.z, bounds.stonePier.max.z]);
    assert(nearly(counterPierWidthOverlap, 24, 0.05) && nearly(counterPierDepthOverlap, 18, 0.05), "Stone pier must support a full 24 by 18-inch area of the counter.");
    assert(nearly(bounds.stonePier.max.y, bounds.counter.min.y, 0.05), "Stone pier must meet the counter underside.");
    const counterGlassDepthOverlap = overlap(
      [bounds.counter.min.z, bounds.counter.max.z],
      [bounds.glassSystem.min.z, bounds.glassSystem.max.z],
    );
    assert(counterGlassDepthOverlap <= 0.001, `Wall-recessed glass blocks project into the counter by ${counterGlassDepthOverlap.toFixed(3)} inches.`);

    assert(nearly(bounds.oakColumn.min.x, 64, 0.05) && nearly(bounds.oakColumn.max.x, 88, 0.05), "Dark-oak column must span x=64..88 inches.");
    assert(nearly(bounds.oakColumn.min.y, 0, 0.05) && nearly(bounds.oakColumn.max.y, 96, 0.05), "Dark-oak column must run continuously from floor to ceiling.");
    assert(JSON.stringify(vanityCarcass.userData?.planBoundsInches) === JSON.stringify({ x: [88, 129], z: [0, 17] }), "Floor-standing vanity carcass must reserve the x=88..129, z=0..17-inch plan bay.");
    assert(vanityCarcass.userData?.floorStanding === true, "Dark-oak vanity metadata must mark the base as floor-standing.");
    assert(nearly(bounds.vanityCarcass.center.x, 108.5, 0.05) && bounds.vanityCarcass.size.x >= 39, "Floor-standing vanity carcass must remain centered in and substantially fill its 41-inch bay.");
    assert(nearly(bounds.vanityCarcass.center.z, 8.5, 0.05) && bounds.vanityCarcass.size.z >= 15.5, "Floor-standing vanity carcass must remain centered in and substantially fill its 17-inch depth.");
    assert(nearly(bounds.vanityCarcass.min.y, 0, 0.05) && nearly(bounds.vanityCarcass.max.y, 27.5, 0.05), "Dark-oak vanity carcass must reach the floor and rise to y=27.5 inches.");
    assert(nearly(bounds.vanityTopCap.min.x, 88, 0.05) && nearly(bounds.vanityTopCap.max.x, 129, 0.05), "Dark-oak vanity top cap must span the full x=88..129-inch base.");
    assert(nearly(bounds.vanityTopCap.min.y, 27.5, 0.05) && nearly(bounds.vanityTopCap.max.y, 28, 0.05), "Dark-oak vanity top cap must complete the y=27.5..28-inch band.");
    const vanityFronts = [];
    const faucetParts = [];
    sceneState.vanity?.traverse((object) => {
      if (object.name === "Dark-oak handleless vanity front") vanityFronts.push(object);
      if (object.name.startsWith("Wall-mounted vanity faucet")) faucetParts.push(object);
    });
    assert(vanityFronts.length === 2, `Reference vanity must use two dark-oak handleless fronts; found ${vanityFronts.length}.`);
    const vanityFrontCenters = vanityFronts.map((front) => roomBox(front).center.x).sort((first, second) => first - second);
    assert(nearly(vanityFrontCenters[0], 98.25, 0.2) && nearly(vanityFrontCenters[1], 118.75, 0.2), "Vanity fronts must divide the 41-inch base into two equal bays.");
    assert(faucetParts.length > 0, "Wall-mounted vanity faucet assembly is missing.");
    const faucetPartBounds = faucetParts.map((part) => roomBox(part));
    const faucetEnvelope = {
      minX: Math.min(...faucetPartBounds.map((partBounds) => partBounds.min.x)),
      maxX: Math.max(...faucetPartBounds.map((partBounds) => partBounds.max.x)),
    };
    assert(nearly((faucetEnvelope.minX + faucetEnvelope.maxX) * 0.5, 108.5, 0.2), "Wall-mounted vanity faucet must be centered at room x=108.5 inches.");
    faucetPartBounds.forEach((partBounds) => {
      const overlapsUpstandElevation = overlap([partBounds.min.x, partBounds.max.x], [bounds.backsplash.min.x, bounds.backsplash.max.x]) > 0
        && overlap([partBounds.min.y, partBounds.max.y], [bounds.backsplash.min.y, bounds.backsplash.max.y]) > 0;
      if (overlapsUpstandElevation) {
        assert(partBounds.min.z >= bounds.backsplash.max.z + 0.02, `Wall faucet intersects the 1.25-inch stone upstand; front clearance is ${(partBounds.min.z - bounds.backsplash.max.z).toFixed(3)} inches.`);
      }
    });
    assert(bounds.sink.min.z >= bounds.counter.min.z - 0.05 && bounds.sink.max.z <= bounds.counter.max.z + 0.05, "Shallower stone no longer contains the sink footprint.");
    assert(nearly(bounds.sink.center.x, 108.5, 0.1) && nearly(bounds.sink.center.z, 11, 0.1), "Sink must be centered at room x=108.5, z=11 inches.");
    assert(nearly(bounds.sink.center.x, bounds.vanityCarcass.center.x, 0.1), "Sink must be centered on the floor-standing vanity base.");
    assert(root.userData?.relationships?.countertopSpansFullWindow === true, "Root relationships must report the full-window counter span.");
    assert(root.userData?.relationships?.showerRearHalfIsOpaquePocketWall === true, "Root relationships must report the rear opaque pocket wall.");
    assert(root.userData?.relationships?.showerFrontHalfHasPocketSlidingGlassDoor === true, "Root relationships must report the front pocket door.");
    assert(root.userData?.relationships?.showerDoorSlidesIntoRearOpaqueHalf === true, "Root relationships must report the negative-Z pocket travel into the rear wall.");
    assert(root.userData?.relationships?.showerDoorHasFlatCrownedSquaredArch === true, "Root relationships must report the shaped squared-arch glass leaf.");
    assert(
      root.userData?.relationships?.showerDoorwayCenteredInFrontHalf === true
      && nearly(root.userData?.relationships?.showerDoorwayCenterZInches, 48.75, 0.001)
      && nearly(root.userData?.relationships?.showerDoorwayEqualSideMarginsInches, 0, 0.001),
      "Root relationships must report the doorway filling its 32.5-inch front half.",
    );
    assert(root.userData?.relationships?.showerDoorwayMoldingUsesCounterMarble === true, "Root relationships must report the counter-marble doorway casing.");
    assert(root.userData?.relationships?.showerDoorwayMoldingIsPhysicallyProfiled === true, "Root relationships must report the physically profiled doorway casing.");
    assert(root.userData?.relationships?.showerUsesFlatContinuousMarbleWainscot === true, "Root relationships must report the flat continuous shower marble wainscot.");
    assert(root.userData?.relationships?.showerFrontMarbleWainscotReachesDoorwayMolding === true, "Root relationships must report that the dry-side marble wainscot reaches the doorway molding.");
    assert(root.userData?.relationships?.showerUsesVerticalCreamRectangularTileAboveWainscot === true, "Root relationships must report the vertical cream tile above y=36.");
    assert(root.userData?.relationships?.showerTileUsesRichHoneyCreamPalette === true, "Root relationships must report the richer honey-cream shower tile palette.");
    assert(root.userData?.relationships?.showerHasPairedOpposingRecessedMarbleNiches === true, "Root relationships must report the paired opposing marble niches.");
    assert(root.userData?.relationships?.showerNichesHavePhysicalWallTileAndLinerApertures === true, "Root relationships must report physical tile and liner apertures at both niches.");
    assert(root.userData?.relationships?.showerFixturesAreOnDoorSideSouthWall === true, "Root relationships must report the south doorway-side fixture wall.");
    assert(root.userData?.relationships?.showerBenchIsOnOpposingNonFixtureNorthWall === true, "Root relationships must report the north non-fixture bench wall.");
    assert(root.userData?.relationships?.showerBenchIsSolidElongatedRectangularPrism === true, "Root relationships must report the solid elongated rectangular-prism bench.");
    assert(root.userData?.relationships?.oldFourFootShowerStonePanelsRemoved === true, "Root relationships must record removal of the old four-foot shower panels.");
    assert(root.userData?.relationships?.dippedCeramicTilesRemoved === true, "Root relationships must record removal of the dipped ceramic shower finish.");
    assert(root.userData?.relationships?.showerDoorHasNoHinges === true, "Root relationships must report the hinge-free shower door.");
    assert(root.userData?.relationships?.showerDoorHasNoCenterMullion === true, "Root relationships must report the single-leaf shower door.");
    assert(root.userData?.relationships?.showerDoorwayHasNoThreshold === true, "Root relationships must report the no-sill doorway.");
    assert(root.userData?.relationships?.sinkCenteredOnVanityBase === true, "Root relationships must report the base-centered sink.");

    const mappedMaterials = (object) => {
      const materials = [];
      object.traverse((child) => {
        if (!child.isMesh) return;
        const candidates = Array.isArray(child.material) ? child.material : [child.material];
        candidates.forEach((material) => {
          if (material?.map) materials.push(material);
        });
      });
      return [...new Map(materials.map((material) => [material.uuid, material])).values()];
    };
    [counter, backsplash, stonePier].forEach((object) => {
      const materials = mappedMaterials(object);
      assert(materials.some((material) => material.map.image?.width === 1254 && material.map.image?.height === 1254), `${object.name} is missing the native 1254 by 1254 stone albedo.`);
      assert(materials.some((material) => material.map.colorSpace === "srgb"), `${object.name} stone albedo must use sRGB color space.`);
      assert(object.userData?.sourceAsset === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png", `${object.name} is not bound to the darker v2 breccia asset.`);
      assert(object.userData?.worldScaledUv === true, `${object.name} must report world-scaled stone UVs.`);
    });
    const auditGlobalStoneFrontUv = (object) => {
      const positions = object.geometry?.attributes?.position;
      const normals = object.geometry?.attributes?.normal;
      const uv = object.geometry?.attributes?.uv;
      assert(positions && normals && uv, `${object.name} is missing geometry data for its UV audit.`);
      const worldPosition = object.getWorldPosition(new Vector3());
      let frontVertexCount = 0;
      let maxUvError = 0;
      for (let index = 0; index < positions.count; index += 1) {
        const normalX = Math.abs(normals.getX(index));
        const normalY = Math.abs(normals.getY(index));
        const normalZ = Math.abs(normals.getZ(index));
        if (normalZ < normalX || normalZ < normalY) continue;
        const xInches = (worldPosition.x + positions.getX(index)) * 12 + 64.5;
        const yInches = (worldPosition.y + positions.getY(index)) * 12;
        const expectedU = (xInches - 40) / 89;
        const expectedV = 0.04 + yInches / 89;
        maxUvError = Math.max(maxUvError, Math.abs(uv.getX(index) - expectedU), Math.abs(uv.getY(index) - expectedV));
        frontVertexCount += 1;
      }
      assert(frontVertexCount >= 4, `${object.name} has too few front-face vertices for continuity validation.`);
      assert(maxUvError <= 0.00001, `${object.name} front-face marble UVs are stretched or reset; maximum global-atlas error is ${maxUvError}.`);
      assert(object.geometry.userData?.stoneUv?.worldScaled === true && nearly(object.geometry.userData?.stoneUv?.inchesPerUv, 89, 0.001), `${object.name} geometry is missing the shared 89-inch stone atlas contract.`);
      return { frontVertexCount, maxUvError };
    };
    const counterUvAudit = auditGlobalStoneFrontUv(counter);
    const pierUvAudit = auditGlobalStoneFrontUv(stonePier);
    assert(counter.geometry.userData.stoneUv.frontV0 === stonePier.geometry.userData.stoneUv.frontV0, "Counter and pier front faces do not share a continuous marble V origin.");
    assert(eastWall?.material?.uuid !== counter.material?.uuid, "Applied marble base must not replace the east wall's plaster substrate material.");

    const wallAlbedoAsset = "assets/textures/bathroom-reference-warm-mineral-wall-v3-albedo.png";
    const wallHeightAsset = "assets/textures/bathroom-reference-warm-mineral-wall-v3-height.png";
    const floorAlbedoAsset = "assets/textures/bathroom-reference-warm-mineral-floor-v3-albedo.png";
    const floorHeightAsset = "assets/textures/bathroom-reference-warm-mineral-floor-v3-height.png";
    const assertReferenceFinish = (object, materialName, albedoAsset, heightAsset) => {
      const material = mappedMaterials(object).find((candidate) => candidate.name === materialName);
      assert(material, `${object.name} is missing ${materialName}.`);
      assert(material.map?.image?.width === 1254 && material.map.image.height === 1254, `${object.name} reference albedo is not the native 1254 by 1254 asset.`);
      assert(material.bumpMap?.image?.width === 1254 && material.bumpMap.image.height === 1254, `${object.name} reference height map is not the native 1254 by 1254 asset.`);
      assert(material.map.colorSpace === "srgb" && material.bumpMap.colorSpace !== "srgb", `${object.name} reference maps use the wrong color-data treatment.`);
      assert(material.map.userData?.asset?.endsWith(albedoAsset) && material.bumpMap.userData?.asset?.endsWith(heightAsset), `${object.name} is not bound to the warm v3 reference asset pair.`);
      return material;
    };
    const wallFinishMaterial = assertReferenceFinish(
      roomShell,
      "Bathroom reference warm mineral architectural wall v3",
      wallAlbedoAsset,
      wallHeightAsset,
    );
    [mainCeiling, eastWall].forEach((object) => {
      assert(mappedMaterials(object).some((material) => material.uuid === wallFinishMaterial.uuid), `${object.name} must share the warm architectural wall/ceiling finish.`);
    });
    assertReferenceFinish(
      continuousFloor,
      "Bathroom reference warm mineral seamless floor v3",
      floorAlbedoAsset,
      floorHeightAsset,
    );
    assert(
      JSON.stringify(roomShell.userData?.referenceFinish) === JSON.stringify({
        architecturalWallOnly: true,
        albedoAsset: wallAlbedoAsset,
        heightAsset: wallHeightAsset,
        showerMaterialsUnchanged: true,
      }),
      "Room-shell warm reference-finish metadata changed.",
    );
    assert(
      continuousFloor.userData?.referenceFinish?.seamless === true
      && continuousFloor.userData?.referenceFinish?.albedoAsset === floorAlbedoAsset
      && continuousFloor.userData?.referenceFinish?.heightAsset === floorHeightAsset,
      "Dry floor must report the seamless warm v3 finish pair.",
    );
    assert(floorJointLayout.visible === false, "Reference floor joint layout must remain visually disabled.");
    assert(
      floorJointLayout.userData?.referenceSeamlessFloor === true
      && floorJointLayout.userData?.visibleJointCount === 0
      && floorJointLayout.userData?.disabledForReference === true,
      "Floor-joint metadata must record a seamless reference floor with zero visible joints.",
    );
    assert(root.userData?.relationships?.dryFloorIsSeamlessWarmMineral === true, "Root relationships must report the seamless warm-mineral dry floor.");
    assert(root.userData?.relationships?.architecturalWallsUseWarmMineralFinish === true, "Root relationships must report the warm-mineral architectural finish.");

    const verticalOakAsset = "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png";
    const verticalOakObjects = [oakColumn, vanityCarcass, vanityTopCap, ...vanityFronts];
    verticalOakObjects.forEach((object) => {
      const materials = mappedMaterials(object);
      assert(materials.some((material) => material.map.image?.width === 1024 && material.map.image?.height === 1536), `${object.name} is missing the native 1024 by 1536 dark-oak albedo.`);
      assert(materials.some((material) => material.map.colorSpace === "srgb"), `${object.name} dark-oak albedo must use sRGB color space.`);
      assert(object.userData?.sourceAsset === verticalOakAsset, `${object.name} is not bound to the shared vertical v2 oak asset.`);
    });
    [oakColumn, vanityTopCap, ...vanityFronts].forEach((object) => {
      assert(object.userData?.grainDirection === "vertical", `${object.name} must report vertical grain parallel to the wall column.`);
    });
    const verticalOakTextureUuids = new Set(verticalOakObjects.flatMap((object) => mappedMaterials(object).map((material) => material.map.uuid)));
    assert(verticalOakTextureUuids.size === 1, "Counter-wall column, carcass, cap, and fronts must share one vertical-grain oak texture source.");
    assert(new Set(vanityFronts.map((front) => front.material.uuid)).size === 1, "Both vanity fronts must share one veneer material instance.");
    const orderedVanityFronts = [...vanityFronts].sort((first, second) => first.userData.column - second.userData.column);
    const frontUvAudits = orderedVanityFronts.map((front, column) => {
      assert(front.userData?.column === column, `Vanity front ${column} has stale column metadata.`);
      assert(front.userData?.sharedContinuousVeneerAcrossFronts === true, `Vanity front ${column} does not declare the shared veneer.`);
      assert(
        JSON.stringify(front.geometry.userData?.oakUv) === JSON.stringify({
          sharedAcrossCabinetFronts: true,
          horizontalEnvelopeInches: [88, 129],
          verticalEnvelopeInches: [0, 96],
          grainDirection: "vertical",
        }),
        `Vanity front ${column} is missing the shared 41-inch veneer UV contract.`,
      );
      const positions = front.geometry.attributes.position;
      const normals = front.geometry.attributes.normal;
      const uv = front.geometry.attributes.uv;
      const worldPosition = front.getWorldPosition(new Vector3());
      let frontVertexCount = 0;
      let maxUError = 0;
      let minU = Infinity;
      let maxU = -Infinity;
      let minV = Infinity;
      let maxV = -Infinity;
      let minVOffset = Infinity;
      let maxVOffset = -Infinity;
      for (let index = 0; index < positions.count; index += 1) {
        if (Math.abs(normals.getZ(index)) <= 0.8) continue;
        const xInches = (worldPosition.x + positions.getX(index)) * 12 + 64.5;
        const expectedU = (xInches - 88) / 41;
        const actualU = uv.getX(index);
        const actualV = uv.getY(index);
        const vOffset = actualV - positions.getY(index) * 12 / 96;
        maxUError = Math.max(maxUError, Math.abs(actualU - expectedU));
        minU = Math.min(minU, actualU);
        maxU = Math.max(maxU, actualU);
        minV = Math.min(minV, actualV);
        maxV = Math.max(maxV, actualV);
        minVOffset = Math.min(minVOffset, vOffset);
        maxVOffset = Math.max(maxVOffset, vOffset);
        frontVertexCount += 1;
      }
      assert(frontVertexCount >= 4, `Vanity front ${column} has too few face vertices for the veneer audit.`);
      assert(maxUError <= 0.00001, `Vanity front ${column} resets or stretches the shared veneer U field; maximum error ${maxUError}.`);
      assert(maxVOffset - minVOffset <= 0.00001 && maxV - minV >= 0.25, `Vanity front ${column} does not preserve one vertical world-scale veneer field.`);
      return { column, frontVertexCount, maxUError, minU, maxU, minV, maxV, vOffset: (minVOffset + maxVOffset) * 0.5 };
    });
    assert(frontUvAudits[0].maxU < 0.5 && frontUvAudits[1].minU > 0.5, "The two vanity-front UV fields do not meet on opposite sides of the x=108.5-inch center seam.");
    assert(nearly(0.5 - frontUvAudits[0].maxU, frontUvAudits[1].minU - 0.5, 0.00001), "The rounded vanity-front face samples are not symmetric around the shared veneer centerline.");
    assert(nearly(frontUvAudits[0].vOffset, frontUvAudits[1].vOffset, 0.00001), "The two vanity fronts do not share the same vertical veneer origin.");
    assert(root.userData?.relationships?.vanityCabinetGrainParallelToWall === true, "Root relationships must report the cabinet veneer parallel to the wall column.");
    const vanityShelfNames = [];
    sceneState.vanity?.traverse((object) => {
      if (/shelf/i.test(object.name)) vanityShelfNames.push(object.name);
    });
    assert(vanityShelfNames.length === 0, `Counter wall must not contain a physical shelf: ${vanityShelfNames.join(", ")}.`);
    [
      "Floating vanity carcass",
      "Floating pale-oak vanity carcass",
      "Exposed walnut vanity shelf top",
      "Pale-oak vanity top cap",
      "Vanity faucet base escutcheon",
      "Vanity mirror warm metal frame",
      "Vanity mirror",
      "Ceiling-suspended vanity mirror hanger",
    ].forEach((name) => assert(!root.getObjectByName(name), `Legacy vanity object remains: ${name}.`));

    assert(nearly(bounds.mirror.min.x, 88.5, 0.05) && nearly(bounds.mirror.max.x, 128.5, 0.05), "Counter-wall mirror must span x=88.5..128.5 inches.");
    assert(nearly(bounds.mirror.min.y, 36, 0.05) && nearly(bounds.mirror.max.y, 96, 0.05), "Counter-wall mirror must span y=36..96 inches behind the quarter-round stone.");
    assert(JSON.stringify(mirror.userData?.dimensionsInches) === JSON.stringify([40, 60]), "Counter-wall mirror must retain its 40 by 60-inch measured proportions.");
    assert(mirror.userData?.extendsBehindStoneUpstand === true && mirror.userData?.visibleImmediatelyRightOfQuarterRound === true, "Mirror metadata must report the behind-upstand/right-of-arc visibility contract.");
    assert(nearly(bounds.mirror.min.y, bounds.counter.max.y, 0.05), "Mirror must continue behind the stone upstand down to the 36-inch counter datum.");
    assert(nearly(bounds.mirror.max.x - bounds.backsplash.max.x, 8.5, 0.05), "Mirror must expose an 8.5-inch strip immediately right of the quarter-round end.");
    assert(nearly(bounds.mirror.min.z, 0.78, 0.01) && bounds.mirror.min.z < bounds.backsplash.max.z, "Mirror plane must sit behind the dimensional 1.25-inch stone upstand.");
    const mirrorNormal = new Vector3(0, 0, 1).applyQuaternion(mirror.getWorldQuaternion(mirror.quaternion.clone())).normalize();
    assert(Math.abs(mirrorNormal.x) < 0.001 && Math.abs(mirrorNormal.y) < 0.001 && Math.abs(Math.abs(mirrorNormal.z) - 1) < 0.001, "Counter-wall mirror must remain wall-parallel and vertical.");
    assert(Math.abs(mirror.rotation.x) < 0.0001 && Math.abs(mirror.rotation.y) < 0.0001 && Math.abs(mirror.rotation.z) < 0.0001, "Counter-wall mirror must not retain the old diagonal rotation.");
    [bounds.mirrorLeftLed, bounds.mirrorRightLed].forEach((ledBounds, index) => {
      assert(nearly(ledBounds.size.x, 0.3, 0.03) && nearly(ledBounds.size.y, 60, 0.03) && nearly(ledBounds.size.z, 0.14, 0.03), `${index === 0 ? "Left" : "Right"} mirror LED must retain its subdued 0.3 by 60 by 0.14-inch dimensions.`);
      assert(nearly(ledBounds.min.y, 36, 0.05) && nearly(ledBounds.max.y, 96, 0.05), `${index === 0 ? "Left" : "Right"} mirror LED is not aligned to the mirror height.`);
    });
    assert(bounds.mirrorLeftLed.center.x < bounds.mirror.center.x && bounds.mirrorRightLed.center.x > bounds.mirror.center.x, "Mirror LEDs must flank opposite vertical edges.");
    [mirrorLeftLed, mirrorRightLed].forEach((led) => {
      assert(JSON.stringify(led.userData?.dimensionsInches) === JSON.stringify([0.3, 60, 0.14]), `${led.name} metadata has stale strip dimensions.`);
      assert(led.userData?.warmEmissive === true && led.userData?.mirrorEdgeAligned === true, `${led.name} must report its warm mirror-edge role.`);
      assert(led.material?.emissiveIntensity > 0, `${led.name} must use an emissive material.`);
      const emissive = led.material.emissive;
      assert(emissive?.r > emissive?.b, `${led.name} must emit warm light.`);
    });

    api.renderer.render(api.scene, api.camera);
    const gl = api.renderer.getContext();
    const drawingWidth = gl.drawingBufferWidth;
    const drawingHeight = gl.drawingBufferHeight;
    const pixels = new Uint8Array(drawingWidth * drawingHeight * 4);
    gl.readPixels(0, 0, drawingWidth, drawingHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const pixelCount = drawingWidth * drawingHeight;
    const stride = Math.max(1, Math.floor(pixelCount / 50000));
    let samples = 0;
    let mean = 0;
    let m2 = 0;
    let minLuma = 255;
    let maxLuma = 0;
    let opaque = 0;
    const colorBuckets = new Set();
    for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += stride) {
      const index = pixelIndex * 4;
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const alpha = pixels[index + 3];
      const luma = red * 0.2126 + green * 0.7152 + blue * 0.0722;
      samples += 1;
      const delta = luma - mean;
      mean += delta / samples;
      m2 += delta * (luma - mean);
      minLuma = Math.min(minLuma, luma);
      maxLuma = Math.max(maxLuma, luma);
      if (alpha > 245) opaque += 1;
      colorBuckets.add(`${red >> 4},${green >> 4},${blue >> 4}`);
    }
    const pixelAudit = {
      drawingWidth,
      drawingHeight,
      opaqueRatio: opaque / samples,
      lumaRange: maxLuma - minLuma,
      lumaStdDev: Math.sqrt(m2 / Math.max(1, samples - 1)),
      colorBuckets: colorBuckets.size,
    };
    assert(pixelAudit.opaqueRatio >= 0.95, "Bathroom canvas is unexpectedly transparent.");
    assert(pixelAudit.lumaRange >= 18, `Bathroom canvas lacks tonal range: ${pixelAudit.lumaRange.toFixed(2)}.`);
    assert(pixelAudit.lumaStdDev >= 3, `Bathroom canvas appears blank: stddev ${pixelAudit.lumaStdDev.toFixed(2)}.`);
    assert(pixelAudit.colorBuckets >= 12, `Bathroom canvas has too few colors: ${pixelAudit.colorBuckets}.`);

    return {
      route: window.location.pathname,
      page: api.page,
      views: viewNames,
      namedObjectCount: expectedObjectNames.length,
      dimensionsInches: rootDimensions,
      tubNames,
      showerWetFinish: {
        fieldCount: wetFinishMetadata.fieldCount,
        wainscotCount: wetWainscots.length,
        primaryCreamTileCount: primaryCreamTiles.length,
        doorwayMarbleSegmentCount: fasciaMarble.length,
        doorwayCreamTileCount: fasciaCreamTiles.length,
        doorwayBoundaryClippedTileCount: doorwayWetFinish.userData.boundaryClippedTileCount,
        doorwayGroutBackingCount: doorwayWetFinish.userData.groutBackingCount,
        doorwayApertureReturnCount: doorwayWetFinish.userData.apertureReturnCount,
        finishBreakYInches: wetFinishMetadata.finishBreakYInches,
        primaryCoverageSquareInches: wetFinishMetadata.totalWetWallAreaSquareInches,
        upperCourseDatumsInches: wetFinishMetadata.upperCourseDatumsInches,
      },
      glassBlocks: {
        columns: glassMetadata.columns,
        rows: glassMetadata.rows,
        blockCount: glassBodies.length,
        modulePitchInches: glassMetadata.modulePitchInches,
      },
      counterWallUv: {
        counter: counterUvAudit,
        pier: pierUvAudit,
        vanityFronts: frontUvAudits,
      },
      vanityFraming: framingAudit,
      showerRuntime,
      relationshipsInches: {
        windowShowerGap,
        counterWindowOverlap,
        counterPierWidthOverlap,
        counterPierDepthOverlap,
        counterGlassDepthOverlap,
        physicalPocketWidth,
        doorToJambGap,
        showerDoorTravel: openDoorResult.travelInches,
        sinkCenter: bounds.sink.center,
      },
      bounds,
      pixelAudit,
    };
  }, { expectedViews: requiredViews, expectedObjectNames: requiredObjectNames });

  if (audit.route !== "/bathroom/") {
    throw new Error(`Unexpected bathroom route: ${audit.route}`);
  }
  if (browserErrors.length) {
    throw new Error(`Bathroom browser errors:
${browserErrors.join("\n")}`);
  }

  process.stdout.write("Bathroom smoke test passed.\n");
  process.stdout.write(`Page: ${audit.page}; views: ${audit.views.join(", ")}\n`);
  process.stdout.write(`Named objects: ${audit.namedObjectCount}; forbidden tub names: ${audit.tubNames.length}\n`);
  process.stdout.write(`Shower wet finish: ${JSON.stringify(audit.showerWetFinish)}\n`);
  process.stdout.write(`Glass blocks: ${JSON.stringify(audit.glassBlocks)}\n`);
  process.stdout.write(`Frozen shower runtime: ${JSON.stringify(audit.showerRuntime)}\n`);
  process.stdout.write(`Vanity 600x800 framing: ${JSON.stringify(audit.vanityFraming)}\n`);
  process.stdout.write(`Relationships: ${JSON.stringify(audit.relationshipsInches)}\n`);
  process.stdout.write(`Pixel sanity: ${JSON.stringify(audit.pixelAudit)}\n`);
} finally {
  await browser.close();
}
