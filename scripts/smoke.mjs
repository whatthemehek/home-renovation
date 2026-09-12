import { chromium } from "playwright-core";
import * as THREE from "three";

const baseUrl = process.env.KITCHEN_URL || "http://127.0.0.1:4317";

const chromiumLaunchOptions = {
  headless: true,
  executablePath: "/usr/bin/google-chrome",
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
};

const browser = await chromium.launch(chromiumLaunchOptions);
let captureBrowser;

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
const textureWarnings = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
  if (
    message.type() === "warning"
    && /Texture marked for update|no image data/i.test(message.text())
  ) textureWarnings.push(message.text());
});

try {
  await page.goto(`${baseUrl}/`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForFunction(() => window.__SCENE_READY__ === true, null, {
    timeout: 90_000,
  });
  await page.waitForFunction(() => {
    const masters = window.__KITCHEN__?.kitchen?.materials?.stoneSystem?.master?.textures;
    return masters
      && Object.values(masters).length === 4
      && Object.values(masters).every((texture) => {
        const image = texture?.image;
        const width = image?.naturalWidth ?? image?.width;
        const height = image?.naturalHeight ?? image?.height;
        return texture?.userData?.loaded === true
          && image?.complete === true
          && width === 1672
          && height === 941;
      });
  }, null, {
    timeout: 90_000,
  });

  const before = await page.evaluate(() => window.__KITCHEN__.camera.position.toArray());
  await page.evaluate(() => window.__KITCHEN__.applyView("cook", true));
  await page.waitForTimeout(150);
  const after = await page.evaluate(() => window.__KITCHEN__.camera.position.toArray());
  const activeView = await page.locator(".view-button.is-active").getAttribute("data-view");

  await page.evaluate(() => document.querySelector(".mode-toggle").click());
  await page.waitForTimeout(1_250);
  const atmosphere = await page.locator(".mode-toggle strong").textContent();

  if (JSON.stringify(before) === JSON.stringify(after)) {
    throw new Error("Camera did not move after selecting the cook-wall view.");
  }
  if (activeView !== "cook") throw new Error(`Unexpected active view: ${activeView}`);
  if (atmosphere?.trim() !== "EVENING") {
    throw new Error(`Atmosphere toggle did not switch: ${atmosphere}`);
  }

  const modelAudit = await page.evaluate(() => {
    const kitchen = window.__KITCHEN__.kitchen;
    const root = kitchen.root;
    const find = (name) => root.getObjectByName(name);
    const findAll = (name) => {
      const matches = [];
      root.traverse((object) => {
        if (object.name === name) matches.push(object);
      });
      return matches;
    };

    // Obtain Box3 from scene geometry so this audit needs no global THREE.
    // setFromObject covers meshes, groups, transforms, instances, and invisible proxies.
    const boxSeed = find("Exact 130-inch continuous Breccia island slab");
    boxSeed.geometry.computeBoundingBox();
    const Box3 = boxSeed.geometry.boundingBox.constructor;
    const worldBox = (object) => {
      if (!object) throw new Error("Cannot measure a missing scene object.");
      root.updateWorldMatrix(true, true);
      const box = new Box3().setFromObject(object, false);
      if (box.isEmpty()) throw new Error(`Empty dimensional proxy: ${object.name}`);
      return box;
    };
    const size = (box) => ({
      x: box.max.x - box.min.x,
      y: box.max.y - box.min.y,
      z: box.max.z - box.min.z,
    });
    const center = (box) => ({
      x: (box.min.x + box.max.x) * 0.5,
      y: (box.min.y + box.max.y) * 0.5,
      z: (box.min.z + box.max.z) * 0.5,
    });
    const geometrySize = (object) => {
      if (!object?.geometry) throw new Error("Missing measurable scene geometry.");
      object.geometry.computeBoundingBox();
      return size(object.geometry.boundingBox);
    };
    const measureLineProxy = (object) => {
      if (!object?.geometry?.attributes?.position) {
        throw new Error("Missing diagonal inset line geometry.");
      }
      root.updateWorldMatrix(true, true);
      const position = object.geometry.attributes.position;
      const Vector3 = object.position.constructor;
      const worldVertices = [0, 1].map((index) => new Vector3(
        position.getX(index),
        position.getY(index),
        position.getZ(index),
      ).applyMatrix4(object.matrixWorld));
      const delta = worldVertices[1].clone().sub(worldVertices[0]);
      const dx = Math.abs(delta.x) * 12;
      const dy = Math.abs(delta.y) * 12;
      const dz = Math.abs(delta.z) * 12;
      return {
        vertexCount: position.count,
        worldVertices: worldVertices.map((vertex) => vertex.toArray()),
        dx,
        dy,
        dz,
        length: Math.hypot(dx, dz),
        angle: Math.atan2(Math.min(dx, dz), Math.max(dx, dz)) * 180 / Math.PI,
      };
    };
    const horizontalDistanceInches = (a, b) => (
      Math.hypot(a[0] - b[0], a[2] - b[2]) * 12
    );
    const normalizePlanFootprint = (points = []) => {
      const vertices = new Map();
      points.forEach(([pointX, pointZ]) => {
        const x = Math.round(pointX * 10000) / 10000;
        const z = Math.round(pointZ * 10000) / 10000;
        vertices.set(String(x) + "," + String(z), [x, z]);
      });
      return [...vertices.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    };
    const measurePlanFootprint = (object, coordinateRoot) => {
      if (!object?.geometry?.attributes?.position) {
        throw new Error("Missing measurable wing footprint geometry.");
      }
      root.updateWorldMatrix(true, true);
      const inverseRoot = coordinateRoot.matrixWorld.clone().invert();
      const position = object.geometry.attributes.position;
      const Vector3 = object.position.constructor;
      const vertices = new Map();
      for (let index = 0; index < position.count; index += 1) {
        const point = new Vector3(
          position.getX(index),
          position.getY(index),
          position.getZ(index),
        ).applyMatrix4(object.matrixWorld).applyMatrix4(inverseRoot);
        const x = Math.round(point.x * 12 * 10000) / 10000;
        const z = Math.round(point.z * 12 * 10000) / 10000;
        vertices.set(String(x) + "," + String(z), [x, z]);
      }
      return normalizePlanFootprint([...vertices.values()]);
    };
    const planFootprintsEqual = (actual, expected) => (
      actual.length === expected.length
      && actual.every((point, index) => (
        Math.abs(point[0] - expected[index][0]) < 0.01
        && Math.abs(point[1] - expected[index][1]) < 0.01
      ))
    );
    const polygonArea = (points = []) => Math.abs(points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0)) * 0.5;
    const planBounds = (points) => ({
      minX: Math.min(...points.map(([x]) => x)),
      maxX: Math.max(...points.map(([x]) => x)),
      minZ: Math.min(...points.map(([, z]) => z)),
      maxZ: Math.max(...points.map(([, z]) => z)),
    });

    const slab = find("Exact 130-inch continuous Breccia island slab");
    const islandStoneSurface = find("Exact 130 by 60 inch continuous Breccia Imperiale surface");
    const islandSlabHighlight = find("Polished slab edge highlight");
    const cookStoneSurface = find("Cook wall continuous Breccia Imperiale surface");
    const cookCounterBody = find("Cook wall countertop");
    const ovenFeatureStoneSurface = find(
      "Exact 66 by 28.96 inch continuous Breccia Imperiale oven-feature surface",
    );
    const base = find("Inset fluted island base");
    const island = find("130-inch fluted island with L seating");
    const sink = find("Exact 30-inch island sink");
    const seatingInset = find("Island three-corner full-length diagonal wing assembly");
    const frontInset = find("Island continuous fluted face — front");
    const topRightCheek = find("Island top-right full-length diagonal walnut wing");
    const frontRightCheek = find("Island front-right full-length diagonal walnut wing");
    const frontLeftCheek = find("Island front-left full-length diagonal walnut wing");
    const frontLeftCornerFill = find("Island front-left solid triangular wood base fill");
    const topRightCornerFill = find("Island top-right solid triangular wood base fill");
    const topRightProxy = find("Island top-right 45-degree inset proxy");
    const frontRightProxy = find("Island front-right 45-degree inset proxy");
    const frontLeftProxy = find("Island front-left 45-degree inset proxy");
    const rightEndTopRail = find("Island right-end recessed top rail");
    const rightEndFlutes = find("Island right-end recessed raised walnut fluting");
    const frontTopRail = find("Island front recessed top rail");
    const frontFlutes = find("Island front recessed raised walnut fluting");
    const forbiddenNoToeKickExactNames = [
      "Oven wall full-depth toe kick",
      "Hidden corner toe kick",
      "Pantry recessed toe kick",
      "Cook wall recessed toe kick",
      "Island rear continuous fluted bottom rail",
      "Island front recessed bottom plinth",
      "Island left continuous fluted bottom rail",
      "Island right-end recessed bottom plinth",
    ];
    const continuousFaceGroups = [];
    const continuousFaceFlutes = [];
    const forbiddenNoToeKickMeshNames = [];
    root.traverse((object) => {
      if (object.isGroup && object.userData?.islandExposedFaceFluting === true) {
        continuousFaceGroups.push(object);
      }
      if (object.isInstancedMesh && object.userData?.islandExposedFaceFluting === true) {
        continuousFaceFlutes.push(object);
      }
      if (object.isMesh && /(?:toe[\s-]?kick|plinth)/i.test(object.name || "")) {
        forbiddenNoToeKickMeshNames.push(object.name);
      }
    });
    const forbiddenNoToeKickExactNamesPresent = forbiddenNoToeKickExactNames
      .filter((name) => findAll(name).length > 0);
    const continuousFaceAudit = continuousFaceGroups
      .map((group) => {
        const flute = continuousFaceFlutes.find(
          (candidate) => candidate.userData?.faceId === group.userData?.faceId,
        );
        return {
          faceId: group.userData?.faceId,
          endpointsInches: group.userData?.endpointsInches,
          spanInches: group.userData?.spanInches,
          normal: group.userData?.normal,
          side: group.userData?.side,
          verticalDatumInches: group.userData?.verticalDatumInches,
          continuousPaneling: group.userData?.continuousPaneling === true,
          ribCount: flute?.count,
          fluting: flute?.userData?.fluting,
          usesDedicatedRibMaterial: flute?.material === kitchen.materials.islandFluteRib,
        };
      })
      .sort((a, b) => a.faceId.localeCompare(b.faceId));
    const cookWall = find("214-inch measured cook wall");
    const cookCarcass = find("Cook wall carcass");
    const cooktop = find("Exact 48-inch flush-front cooktop");
    const hood = find("Exact 60-inch brass statement hood");
    const cookHeader = find("Cook-wall 6-inch fluted ceiling frame backing");
    const cookHeaderFlutes = find("Cook-wall 6-inch ceiling-frame raised walnut fluting");
    const ovenHeader = find("Oven-wall 6-inch fluted ceiling frame backing");
    const ovenHeaderFlutes = find("Oven-wall 6-inch ceiling-frame raised walnut fluting");
    const preOvenWood = find("Exact 24-inch blue-walnut cabinet column");
    const preOvenProxy = find("Exact 24-inch blue-walnut cabinet-column bay proxy");
    const pantryLintel = find("Plain full-depth pantry lintel backing");
    const backsplash = find("Full-height cabinet-matched blue walnut hood backsplash");
    const ovenFeatureBay = find("Exact 66-inch oven-wall counter and display bay");
    const ovenFeatureProxy = find("Exact 66-inch oven feature bay proxy");
    const ovenFeatureCounter = find("Exact 66-inch full-depth Breccia oven-feature countertop");
    const ovenFeatureBaseCarcass = find("Exact 66-inch feature base-only carcass");
    const leftFeatureBrass = find("Left lift-up patinated-brass feature cabinet front");
    const rightFeatureBrass = find("Right lift-up patinated-brass feature cabinet front");
    const leftFeatureBrassPivot = find("Left brass feature cabinet lift-up pivot");
    const rightFeatureBrassPivot = find("Right brass feature cabinet lift-up pivot");
    const featureBrassSupportSides = ["Left", "Right"];
    const tallColumnDrawers = findAll(
      "Tall cabinet matched lower blue-walnut drawer front",
    ).sort((left, right) => left.position.y - right.position.y);
    const featureLowerShelf = find("Feature bay lower open walnut shelf");
    const featureUpperShelf = find("Feature bay upper open walnut shelf");
    const thinBrassCabinet = find("Exact 6-inch vertical patinated-brass shelf column");
    const thinBrassProxy = find("Exact 6-inch brass shelf-column bay proxy");
    const ovenReveal = find("Fine oven appliance perimeter reveal");
    const leftCookTower = find("Left 32-inch refrigerator and upper cabinet tower");
    const rightCookTower = find("Right 32-inch mirrored refrigerator-height tower");
    const leftTowerEnvelope = find("Exact 32 by 84 inch left refrigerator envelope proxy");
    const rightTowerEnvelope = find("Exact 32 by 84 inch right mirrored tower envelope proxy");
    const leftTowerLowerFront = find("Left 84-inch paneled refrigerator front");
    const rightTowerLowerFront = find("Right mirrored 84-inch tower front");
    const leftTowerUpperFront = find("Left 16-inch refrigerator upper cabinet front");
    const rightTowerUpperFront = find("Right mirrored 16-inch upper cabinet front");
    const leftTowerReveal = find("Left refrigerator 84-inch horizontal reveal");
    const rightTowerReveal = find("Right mirrored tower 84-inch horizontal reveal");
    const leftCookTowerBody = find(
      "Rear tall cabinet bank body with open window-side face",
    );
    const rightCookTowerBody = find(
      "Front tall cabinet bank body with open window-side face",
    );
    const leftCookTowerStile = find("Left tower slim finished window-side stile");
    const rightCookTowerStile = find("Right tower slim finished window-side stile");
    const cookTowerWindowSideStiles = [
      ...findAll("Left tower slim finished window-side stile"),
      ...findAll("Right tower slim finished window-side stile"),
    ];
    const formerBroadTowerBodyNames = [
      "Rear tall cabinet bank body",
      "Front tall cabinet bank body",
      "Left full-depth walnut pocket jamb",
      "Right full-depth walnut pocket jamb",
    ];
    const sideReturn = find("Front full-depth cabinet side return");
    const overallBackDatumProxy = find("Exact 244-inch shifted back-wall module-end datum proxy");
    const cookBaseCabinets = find("Cook wall base cabinets");
    const leftWindowPlane = find("Left window daylight plane");
    const rightWindowPlane = find("Right window daylight plane");
    const leftWindow = find("Left hood window");
    const rightWindow = find("Right hood window");
    const backWall = find("179-inch nominal oven wall with exact 152-inch visible face");
    const backCarcass = find("Back wall cabinetry carcass");
    const mainOvenWallBody = find("Full-height 54-inch oven-wall appliance block carcass");
    const ceiling = find("Ceiling");
    const ovenGroup = find("Exact 24-inch built-in oven stack");
    const ovenChassis = find("Oven chassis");
    const ovenPerimeterReveal = find("Fine oven appliance perimeter reveal");
    const ovenPerimeterTrim = find("Oven graphite perimeter trim");
    const ovenBrushedFace = find("Oven brushed steel face");
    const ovenGlassSurround = find("Oven smoked-glass graphite surround");
    const ovenCavity = find("Oven cavity");
    const ovenRacks = findAll("Oven interior rack");
    const ovenRackSupports = findAll("Oven interior rack support");
    const ovenGlass = find("Oven glass");
    const ovenDisplay = find("Oven control display");
    const ovenDial = find("Oven centered rotary dial");
    const ovenDialHub = find("Oven rotary dial dark hub");
    const ovenDialRing = find("Oven illuminated dial ring");
    const ovenDialIndicator = find("Oven dial indicator");
    const pocketDoorway = find("Exact 32-inch pocket pantry doorway");
    const pocketDoorLeaf = find("Partially open walnut pocket door");
    const hiddenCornerBody = find("Full-depth hidden oven-wall corner body");
    const walkInPantry = find("Walk-in pocket pantry");
    const pantryFloor = find("Pantry continuous limestone floor");
    const mainFloor = find("Limestone floor");
    const pantryRun = find("Exact 96-inch pantry cabinet run");
    const pantrySink = find("Exact 15-inch pantry prep sink");
    const pantryWindow = find("Exact 24-by-36-inch pantry window daylight");
    const pantryReturn = find("Exact 48-inch pantry return backing");
    const scaleFigure = find("Exact 60-inch faceless female scale figure at cooktop");
    const scaleFigureLeftHand = find("Featureless left hand");
    const scaleFigureRightHand = find("Featureless right hand");
    const ovenLeftSideFrameBacking = find("Oven-wall left additive 2-inch full-height frame backing");
    const ovenRightSideFrameBacking = find("Oven-wall right additive 2-inch full-height frame backing");
    const cookLeftSideFrameBacking = find("Cook-wall left additive 2-inch full-height frame backing");
    const cookRightSideFrameBacking = find("Cook-wall right additive 2-inch full-height frame backing");
    const ovenLeftSideFrameFlutes = find("Oven-wall left additive 2-inch raised walnut fluting");
    const ovenRightSideFrameFlutes = find("Oven-wall right additive 2-inch raised walnut fluting");
    const cookLeftSideFrameFlutes = find("Cook-wall left additive 2-inch raised walnut fluting");
    const cookRightSideFrameFlutes = find("Cook-wall right additive 2-inch raised walnut fluting");
    const sideFrameBackings = [
      ovenLeftSideFrameBacking,
      ovenRightSideFrameBacking,
      cookLeftSideFrameBacking,
      cookRightSideFrameBacking,
    ];
    const sideFrameFlutes = [
      ovenLeftSideFrameFlutes,
      ovenRightSideFrameFlutes,
      cookLeftSideFrameFlutes,
      cookRightSideFrameFlutes,
    ];
    const sideFrameEdgeReveals = [];
    root.traverse((object) => {
      if (object.userData?.sideFrameEdgeReveal === true) {
        sideFrameEdgeReveals.push(object);
      }
    });

    const slabBox = worldBox(slab);
    const baseBox = worldBox(base);
    const sinkBox = worldBox(sink);
    const cookBox = worldBox(cookCarcass);
    const cooktopBox = worldBox(cooktop);
    const hoodBox = worldBox(hood);
    const cookHeaderBox = worldBox(cookHeader);
    const ovenHeaderBox = worldBox(ovenHeader);
    const preOvenWoodBox = worldBox(find("Tall cabinet blue-walnut upper door"));
    const preOvenProxyBox = worldBox(preOvenProxy);
    const pantryLintelBox = worldBox(pantryLintel);
    const backsplashBox = worldBox(backsplash);
    const ovenFeatureProxyBox = worldBox(ovenFeatureProxy);
    const ovenFeatureCounterBox = worldBox(ovenFeatureCounter);
    const ovenFeatureBaseCarcassBox = worldBox(ovenFeatureBaseCarcass);
    const featureLowerShelfBox = worldBox(featureLowerShelf);
    const featureUpperShelfBox = worldBox(featureUpperShelf);
    const thinBrassProxyBox = worldBox(thinBrassProxy);
    const ovenRevealBox = worldBox(ovenReveal);
    const leftTowerEnvelopeBox = worldBox(leftTowerEnvelope);
    const rightTowerEnvelopeBox = worldBox(rightTowerEnvelope);
    const leftTowerLowerFrontBox = worldBox(leftTowerLowerFront);
    const rightTowerLowerFrontBox = worldBox(rightTowerLowerFront);
    const leftTowerUpperFrontBox = worldBox(leftTowerUpperFront);
    const rightTowerUpperFrontBox = worldBox(rightTowerUpperFront);
    const leftTowerRevealBox = worldBox(leftTowerReveal);
    const rightTowerRevealBox = worldBox(rightTowerReveal);
    const leftCookTowerBodyBox = worldBox(leftCookTowerBody);
    const rightCookTowerBodyBox = worldBox(rightCookTowerBody);
    const leftCookTowerStileBox = worldBox(leftCookTowerStile);
    const rightCookTowerStileBox = worldBox(rightCookTowerStile);
    const sideReturnBox = worldBox(sideReturn);
    const overallBackDatumBox = worldBox(overallBackDatumProxy);
    const cookBaseCabinetsBox = worldBox(cookBaseCabinets);
    const leftWindowBox = worldBox(leftWindowPlane);
    const rightWindowBox = worldBox(rightWindowPlane);
    const leftWindowGroupBox = worldBox(leftWindow);
    const rightWindowGroupBox = worldBox(rightWindow);
    const backBox = worldBox(backCarcass);
    const mainOvenWallBodyBox = worldBox(mainOvenWallBody);
    const ceilingBox = worldBox(ceiling);
    const ovenBox = worldBox(ovenGroup);
    const ovenChassisBox = worldBox(ovenChassis);
    const ovenPerimeterRevealBox = worldBox(ovenPerimeterReveal);
    const ovenPerimeterTrimBox = worldBox(ovenPerimeterTrim);
    const ovenBrushedFaceBox = worldBox(ovenBrushedFace);
    const ovenGlassSurroundBox = worldBox(ovenGlassSurround);
    const ovenCavityBox = worldBox(ovenCavity);
    const ovenRackBoxes = ovenRacks.map(worldBox);
    const ovenRackSupportBoxes = ovenRackSupports.map(worldBox);
    const ovenGlassBox = worldBox(ovenGlass);
    const ovenDisplayBox = worldBox(ovenDisplay);
    const ovenDialBox = worldBox(ovenDial);
    const ovenDialHubBox = worldBox(ovenDialHub);
    const ovenDialRingBox = worldBox(ovenDialRing);
    const ovenDialIndicatorBox = worldBox(ovenDialIndicator);
    const pocketDoorLeafBox = worldBox(pocketDoorLeaf);
    const hiddenCornerBodyBox = worldBox(hiddenCornerBody);
    const pantryRunBox = worldBox(pantryRun);
    const pantryWindowBox = worldBox(pantryWindow);
    const scaleFigureBox = worldBox(scaleFigure);
    const scaleFigureLeftHandBox = worldBox(scaleFigureLeftHand);
    const scaleFigureRightHandBox = worldBox(scaleFigureRightHand);
    const ovenLeftSideFrameBox = worldBox(ovenLeftSideFrameBacking);
    const ovenRightSideFrameBox = worldBox(ovenRightSideFrameBacking);
    const cookLeftSideFrameBox = worldBox(cookLeftSideFrameBacking);
    const cookRightSideFrameBox = worldBox(cookRightSideFrameBacking);
    const ovenLeftSideFluteBox = worldBox(ovenLeftSideFrameFlutes);
    const ovenRightSideFluteBox = worldBox(ovenRightSideFrameFlutes);
    const cookLeftSideFluteBox = worldBox(cookLeftSideFrameFlutes);
    const cookRightSideFluteBox = worldBox(cookRightSideFrameFlutes);
    const slabSize = size(slabBox);
    const baseSize = size(baseBox);
    const sinkSize = size(sinkBox);
    const cooktopSize = size(cooktopBox);
    const hoodSize = size(hoodBox);
    const cookHeaderSize = size(cookHeaderBox);
    const ovenHeaderSize = size(ovenHeaderBox);
    const backsplashSize = size(backsplashBox);
    const ovenFeatureSize = size(ovenFeatureProxyBox);
    const preOvenProxySize = size(preOvenProxyBox);
    const thinBrassSize = size(thinBrassProxyBox);
    const hiddenCornerBodySize = size(hiddenCornerBodyBox);
    const ovenRevealSize = size(ovenRevealBox);
    const ovenSize = size(ovenBox);
    const ovenChassisSize = size(ovenChassisBox);
    const ovenGlassSize = size(ovenGlassBox);
    const ovenDisplaySize = size(ovenDisplayBox);
    const ovenDialSize = size(ovenDialBox);
    const pantryRunSize = size(pantryRunBox);
    const pantryWindowSize = size(pantryWindowBox);
    const scaleFigureSize = size(scaleFigureBox);
    const slabCenter = center(slabBox);
    const baseCenter = center(baseBox);
    const sinkCenter = center(sinkBox);
    const hoodCenter = center(hoodBox);
    const scaleFigureCenter = center(scaleFigureBox);
    const scaleFigureLeftHandCenter = center(scaleFigureLeftHandBox);
    const scaleFigureRightHandCenter = center(scaleFigureRightHandBox);
    const scaleFigureWorldRoot = scaleFigure.getWorldPosition(
      new scaleFigure.position.constructor(),
    );
    let scaleFigureMeshCount = 0;
    let scaleFigureUsesOneMaterial = true;
    const prohibitedScaleFigureFeatures = [];
    scaleFigure.traverse((object) => {
      if (object.isMesh) {
        scaleFigureMeshCount += 1;
        if (object.material !== kitchen.materials.scaleFigure) {
          scaleFigureUsesOneMaterial = false;
        }
      }
      if (/\b(eye|nose|mouth|lip|brow|ear|hair)\b/i.test(object.name || "")) {
        prohibitedScaleFigureFeatures.push(object.name);
      }
    });
    const cookMetadata = cookWall?.userData.dimensionsInches;
    const backMetadata = backWall?.userData.dimensionsInches;
    const islandMetadata = island?.userData.dimensionsInches;
    const pantryMetadata = walkInPantry?.userData.dimensionsInches;
    const facadeX = cookMetadata?.cabinetFrontDatum / 12;
    const diagonalProxySpecs = [
      {
        proxy: topRightProxy,
        expected: [[65, -30], [50, -15]],
      },
      {
        proxy: frontRightProxy,
        expected: [[50, 15], [65, 30]],
      },
      {
        proxy: frontLeftProxy,
        expected: [[-50, 15], [-65, 30]],
      },
    ];
    const diagonalMeasures = diagonalProxySpecs.map(({ proxy }) => measureLineProxy(proxy));
    const Vector3 = island.position.constructor;
    const expectedInsetWorldVertices = diagonalProxySpecs.flatMap(({ expected }) => expected)
      .map(([pointX, pointZ]) => new Vector3(pointX / 12, 0, pointZ / 12)
        .applyMatrix4(island.matrixWorld)
        .toArray());
    const measuredInsetWorldVertices = diagonalMeasures.flatMap(
      (measurement) => measurement.worldVertices,
    );
    const insetProxyEndpointErrors = measuredInsetWorldVertices.map(
      (vertex, index) => horizontalDistanceInches(vertex, expectedInsetWorldVertices[index]),
    );
    // The wing envelope is slab-sized, but alignment remains tied to the
    // nominal 115 × 45-inch cabinet core centered at local (-7.5, -7.5).
    const cabinetCoreCenterWorld = new Vector3(-7.5 / 12, 0, -7.5 / 12)
      .applyMatrix4(island.matrixWorld);
    const measuredFootprint = measurePlanFootprint(base, island);
    const diagonalWings = [topRightCheek, frontRightCheek, frontLeftCheek];
    const diagonalWingBoxes = diagonalWings.map((wing) => worldBox(wing));
    const diagonalWingPlanFootprints = diagonalWings.map(
      (wing) => measurePlanFootprint(wing, island),
    );
    const diagonalWingMeshFootprints = diagonalWings.map(
      (wing) => normalizePlanFootprint(wing?.userData.footprintInches),
    );
    const diagonalWingMetadataFootprints = diagonalWings.map(
      (wing) => normalizePlanFootprint(wing?.userData.dimensionsInches?.footprint),
    );
    const diagonalWingFootprintsMatchMetadata = diagonalWingPlanFootprints.every(
      (footprint, index) => planFootprintsEqual(footprint, diagonalWingMeshFootprints[index])
        && planFootprintsEqual(footprint, diagonalWingMetadataFootprints[index]),
    );
    const diagonalWingPlanVertices = diagonalWingPlanFootprints.flat();
    const diagonalWingPlanExtrema = {
      minX: Math.min(...diagonalWingPlanVertices.map(([x]) => x)),
      maxX: Math.max(...diagonalWingPlanVertices.map(([x]) => x)),
      minZ: Math.min(...diagonalWingPlanVertices.map(([, z]) => z)),
      maxZ: Math.max(...diagonalWingPlanVertices.map(([, z]) => z)),
    };
    const diagonalWingVerticesWithinSlab = diagonalWingPlanVertices.every(([x, z]) => (
      x >= -65 - 0.001 && x <= 65 + 0.001 && z >= -30 - 0.001 && z <= 30 + 0.001
    ));
    const diagonalWingCornerHits = [[65, -30], [65, 30], [-65, 30]].map(
      ([cornerX, cornerZ], index) => diagonalWingPlanFootprints[index].some(([x, z]) => (
        Math.abs(x - cornerX) < 0.01 && Math.abs(z - cornerZ) < 0.01
      )),
    );
    const diagonalWingPlanAreas = diagonalWings.map(
      (wing) => polygonArea(wing?.userData.dimensionsInches?.footprint),
    );
    const diagonalWingBottomHeights = diagonalWingBoxes.map((box) => box.min.y * 12);
    const diagonalWingTopUndersideGaps = diagonalWingBoxes.map(
      (box) => (slabBox.min.y - box.max.y) * 12,
    );
    const cornerFills = [frontLeftCornerFill, topRightCornerFill];
    const cornerFillBoxes = cornerFills.map((fill) => worldBox(fill));
    const cornerFillPlanFootprints = cornerFills.map(
      (fill) => measurePlanFootprint(fill, island),
    );
    const cornerFillMeshFootprints = cornerFills.map(
      (fill) => normalizePlanFootprint(fill?.userData.footprintInches),
    );
    const cornerFillFootprintsMatchMetadata = cornerFillPlanFootprints.every(
      (footprint, index) => planFootprintsEqual(footprint, cornerFillMeshFootprints[index]),
    );
    const cornerFillPlanAreas = cornerFills.map(
      (fill) => polygonArea(fill?.userData.footprintInches),
    );
    const cornerFillPlanVertices = cornerFillPlanFootprints.flat();
    const cornerFillPlanExtrema = planBounds(cornerFillPlanVertices);
    const cornerFillBottomHeights = cornerFillBoxes.map((box) => box.min.y * 12);
    const cornerFillTopUndersideGaps = cornerFillBoxes.map(
      (box) => (slabBox.min.y - box.max.y) * 12,
    );

    const pantryModules = [
      "Exact 24-inch pantry open bay left",
      "Exact 24-inch pantry sink base",
      "Exact 24-inch pantry freezer drawers",
      "Exact 24-inch pantry open bay right",
    ].map((name) => find(name));

    // No pantry wall may cross the doorway continuation behind the pocket tunnel.
    const portalLeft = 5.7833333 - 2 / 12;
    const portalRight = 8.45 - 2 / 12;
    let pantryEntryObstructions = 0;
    walkInPantry?.traverse((object) => {
      if (!object.isMesh || !/Pantry .*wall/i.test(object.name)) return;
      const box = worldBox(object);
      const crossesPortal = box.max.x > portalLeft
        && box.min.x < portalRight
        && box.max.z > -10.35
        && box.min.z < -9.75
        && box.max.y > 1
        && box.min.y < 7.5;
      if (crossesPortal) pantryEntryObstructions += 1;
    });

    let stools = 0;
    root.traverse((object) => {
      if (object.isGroup && object.name.toLowerCase().includes("stool")) stools += 1;
    });

    const featureBrassDoorPivots = [leftFeatureBrassPivot, rightFeatureBrassPivot];
    const featureBrassDoorFronts = [leftFeatureBrass, rightFeatureBrass];
    const featureBrassFronts = featureBrassDoorFronts
      .filter((object) => object?.material === kitchen.materials.hoodBrass).length;
    const featureBrassPivotAudit = featureBrassDoorPivots.map((pivot, index) => ({
      exists: Boolean(pivot),
      metadata: pivot?.userData?.dimensionsInches,
      rotationXDegrees: pivot ? Math.abs(pivot.rotation.x) * 180 / Math.PI : undefined,
      localXOffsetFromFeatureCenter: pivot
        ? (pivot.position.x - ovenFeatureProxy.position.x) * 12
        : undefined,
      localHingeCenterY: pivot?.position.y * 12,
      registeredOnFeatureBay: ovenFeatureBay?.userData?.liftUpDoorPivots?.[index] === pivot,
    }));
    const featureBrassDoorAudit = featureBrassDoorFronts.map((door, index) => {
      const localSize = door ? geometrySize(door) : undefined;
      return {
        exists: Boolean(door),
        metadata: door?.userData?.dimensionsInches,
        localWidth: localSize?.x * 12,
        localHeight: localSize?.y * 12,
        localCenter: door ? [door.position.x * 12, door.position.y * 12] : undefined,
        localTopAtPivot: door && localSize
          ? (door.position.y + localSize.y * 0.5) * 12
          : undefined,
        usesPatinatedBrass: door?.material === kitchen.materials.hoodBrass,
        parentIsExpectedPivot: door?.parent === featureBrassDoorPivots[index],
      };
    });
    const featureBrassSupportAudit = featureBrassSupportSides.map((side) => {
      const stays = findAll(`${side} lift-up brass front support stay`);
      const mountingPlates = findAll(`${side} lift-up brass front fixed mounting plate`);
      return {
        stayCount: stays.length,
        mountingPlateCount: mountingPlates.length,
        staysUseDarkSteel: stays.every((stay) => stay.material === kitchen.materials.darkSteel),
      };
    });
    const featureFormerStagedContentNames = [];
    ovenFeatureBay?.traverse((object) => {
      if (/\b(cup|coffee|espresso)\b/i.test(object.name || "")) {
        featureFormerStagedContentNames.push(object.name);
      }
    });
    const tallColumnDrawerAudit = tallColumnDrawers.map((drawer) => {
      const localSize = geometrySize(drawer);
      const drawerBox = worldBox(drawer);
      return {
        centerY: drawer.position.y * 12,
        bounds: [drawerBox.min.y * 12, drawerBox.max.y * 12],
        width: localSize.x * 12,
        height: localSize.y * 12,
        usesBlueWalnut: drawer.material === kitchen.materials.smokedOak,
      };
    });
    const featureBaseFrontObjects = findAll("Feature base even-grid blue-walnut cabinet front")
      .filter((object) => object.material === kitchen.materials.smokedOak);
    const featureBaseFrontBoxes = featureBaseFrontObjects.map((object) => worldBox(object));
    const featureBaseWoodFronts = featureBaseFrontObjects.length;
    const featureOpenShelves = [featureLowerShelf, featureUpperShelf]
      .filter((object) => object?.material === kitchen.materials.smokedOak).length;
    const thinBrassShelves = findAll("Six-inch brass shelf column shelf")
      .filter((object) => object.material === kitchen.materials.hoodBrass).length;
    const thinBrassCheeks = [
      find("Six-inch brass shelf column left cheek"),
      find("Six-inch brass shelf column right cheek"),
    ].filter((object) => object?.material === kitchen.materials.hoodBrass).length;
    const ovenSurroundPanels = findAll("Lower oven-bay walnut drawer front").length
      + findAll("Upper oven-bay walnut drawer front").length
      + findAll("Upper oven-bay walnut cabinet front").length;

    const floorBottomAudit = (objects) => objects.map((object) => {
      const box = worldBox(object);
      return {
        name: object?.name,
        bottom: box.min.y * 12,
        top: box.max.y * 12,
      };
    });
    const lowerFeatureFronts = featureBaseFrontObjects.filter(
      (object) => worldBox(object).min.y * 12 < 1,
    );
    const lowerTallColumnDrawers = tallColumnDrawers.filter(
      (object) => worldBox(object).min.y * 12 < 1,
    );
    const lowestBrassColumnShelves = findAll("Six-inch brass shelf column shelf").filter(
      (object) => worldBox(object).min.y * 12 < 1,
    );
    const floorReachAudit = {
      island: {
        fluteFields: floorBottomAudit(continuousFaceFlutes),
        workingReveals: floorBottomAudit(findAll("Island working module reveal")),
      },
      oven: {
        carcasses: floorBottomAudit([ovenFeatureBaseCarcass]),
        lowerFronts: floorBottomAudit([
          ...lowerFeatureFronts,
          ...lowerTallColumnDrawers,
          find("Lower oven-bay walnut drawer front"),
        ]),
        returns: floorBottomAudit([
          find("Oven wall exposed full-depth cabinet return"),
          find("Oven wall hidden full-depth corner return"),
          find("Occluded oven-wall facade continuation"),
        ]),
        reveals: floorBottomAudit([
          find("Feature base even-grid vertical reveal"),
          ...findAll("Measured oven-wall module reveal"),
        ]),
        tallColumnProxy: floorBottomAudit([preOvenProxy]),
        brassShelfColumn: floorBottomAudit([
          find("Six-inch brass shelf column recessed shadow back"),
          find("Six-inch brass shelf column left cheek"),
          find("Six-inch brass shelf column right cheek"),
          ...lowestBrassColumnShelves,
        ]),
      },
      cook: {
        carcasses: floorBottomAudit([
          cookBaseCabinets,
          leftCookTowerBody,
          rightCookTowerBody,
        ]),
        lowerFronts: floorBottomAudit([
          find("Exact 45-inch left window storage bay"),
          find("Exact 60-inch centered hood-zone base module"),
          find("Exact 45-inch right window storage bay"),
          leftTowerLowerFront,
          rightTowerLowerFront,
        ]),
        returns: floorBottomAudit([
          find("28-inch cook-wall occlusion of oven facade"),
          sideReturn,
        ]),
        stiles: floorBottomAudit([leftCookTowerStile, rightCookTowerStile]),
        reveals: floorBottomAudit([
          ...findAll("Measured cook-wall base reveal"),
          find("Left refrigerator boundary reveal"),
          find("Right mirrored tower boundary reveal"),
        ]),
      },
      pantry: {
        carcasses: floorBottomAudit([pantryRun]),
        lowerFronts: floorBottomAudit(pantryModules),
        reveals: floorBottomAudit(findAll("Pantry measured base reveal")),
      },
    };
    const mainFloorTileTops = [];
    mainFloor?.traverse((object) => {
      if (object.isMesh && !object.name) mainFloorTileTops.push(worldBox(object).max.y * 12);
    });
    const pantryFloorAudit = {
      pantryTop: worldBox(pantryFloor).max.y * 12,
      mainFloorTop: Math.max(...mainFloorTileTops),
    };

    const cookTowerCarcassAudit = [
      {
        side: "left",
        body: leftCookTowerBody,
        bodyBox: leftCookTowerBodyBox,
        expectedWindowSide: "right",
        expectedInnerMaterialIndex: 4,
        expectedInnerFaceDirection: "+Z",
      },
      {
        side: "right",
        body: rightCookTowerBody,
        bodyBox: rightCookTowerBodyBox,
        expectedWindowSide: "left",
        expectedInnerMaterialIndex: 5,
        expectedInnerFaceDirection: "-Z",
      },
    ].map((carcass) => {
      const bodyMaterials = Array.isArray(carcass.body?.material)
        ? carcass.body.material
        : [];
      const invisibleFaceMaterialIndices = bodyMaterials
        .map((material, index) => ({ material, index }))
        .filter(({ material }) => (
          material?.transparent === true
          && material?.opacity === 0
          && material?.colorWrite === false
          && material?.depthWrite === false
        ))
        .map(({ index }) => index);
      const localBodySize = geometrySize(carcass.body);
      const boxFaceDirections = ["+X", "-X", "+Y", "-Y", "+Z", "-Z"];
      return {
        side: carcass.side,
        name: carcass.body?.name,
        geometryType: carcass.body?.geometry?.type,
        geometryGroupMaterialIndices: carcass.body?.geometry?.groups
          ?.map((group) => group.materialIndex),
        metadata: carcass.body?.userData,
        dimensions: [
          localBodySize.x * 12,
          localBodySize.z * 12,
          localBodySize.y * 12,
        ],
        worldDimensions: [
          size(carcass.bodyBox).x * 12,
          size(carcass.bodyBox).z * 12,
          size(carcass.bodyBox).y * 12,
        ],
        materialCount: bodyMaterials.length,
        invisibleFaceMaterialIndices,
        expectedInnerMaterialIndex: carcass.expectedInnerMaterialIndex,
        invisibleFaceDirections: invisibleFaceMaterialIndices
          .map((index) => boxFaceDirections[index]),
        innerMaterialName: bodyMaterials[carcass.expectedInnerMaterialIndex]?.name,
        interiorBackMaterialName: bodyMaterials[0]?.name,
        interiorBackMaterialUuid: bodyMaterials[0]?.uuid,
        interiorBackDoubleSided: bodyMaterials[0]?.side === 2,
        interiorBackMapMatchesDarkFrame:
          bodyMaterials[0]?.map === kitchen.materials.darkWallWalnut.map,
        interiorBackTextureAsset: bodyMaterials[0]?.userData.textureAsset,
        interiorBackFinish: bodyMaterials[0]?.userData.finish,
        interiorBackIsMarkedInteriorFinish:
          bodyMaterials[0]?.userData.interiorFinish === true,
        interiorBackFaceDirection: bodyMaterials[0]?.userData.faceDirection,
        darkFrameMaterialIndices: bodyMaterials
          .map((material, index) => ({ material, index }))
          .filter(({ material }) => (
            material === kitchen.materials.darkWallWalnut
            || material?.map === kitchen.materials.darkWallWalnut.map
          ))
          .map(({ index }) => index),
        castShadow: carcass.body?.castShadow,
      };
    });
    const cookTowerStileAudit = [
      {
        side: "left",
        stile: leftCookTowerStile,
        stileBox: leftCookTowerStileBox,
        towerFrontBox: leftTowerLowerFrontBox,
      },
      {
        side: "right",
        stile: rightCookTowerStile,
        stileBox: rightCookTowerStileBox,
        towerFrontBox: rightTowerLowerFrontBox,
      },
    ].map((entry) => {
      const localStileSize = geometrySize(entry.stile);
      return {
        side: entry.side,
        name: entry.stile?.name,
        depth: localStileSize.x * 12,
        thickness: localStileSize.z * 12,
        height: localStileSize.y * 12,
        frontDatumDelta: Math.abs(
          entry.stileBox.min.x - entry.towerFrontBox.min.x,
        ) * 12,
        usesDarkFrameTexture: entry.stile?.material === kitchen.materials.darkWallWalnut,
      };
    });

    const cookTowerAudit = [
      {
        side: "left",
        group: leftCookTower,
        envelope: leftTowerEnvelope,
        envelopeBox: leftTowerEnvelopeBox,
        lowerFront: leftTowerLowerFront,
        lowerFrontBox: leftTowerLowerFrontBox,
        upperFront: leftTowerUpperFront,
        upperFrontBox: leftTowerUpperFrontBox,
        reveal: leftTowerReveal,
        revealBox: leftTowerRevealBox,
      },
      {
        side: "right",
        group: rightCookTower,
        envelope: rightTowerEnvelope,
        envelopeBox: rightTowerEnvelopeBox,
        lowerFront: rightTowerLowerFront,
        lowerFrontBox: rightTowerLowerFrontBox,
        upperFront: rightTowerUpperFront,
        upperFrontBox: rightTowerUpperFrontBox,
        reveal: rightTowerReveal,
        revealBox: rightTowerRevealBox,
      },
    ].map((tower) => ({
      side: tower.side,
      groupName: tower.group?.name,
      dimensions: tower.group?.userData.dimensionsInches,
      envelopeName: tower.envelope?.name,
      envelopeHidden: tower.envelope?.visible === false,
      envelopeMetadata: tower.envelope?.userData.dimensionsInches,
      envelopeWidth: size(tower.envelopeBox).z * 12,
      envelopeHeight: size(tower.envelopeBox).y * 12,
      lowerFrontName: tower.lowerFront?.name,
      lowerFrontMetadata: tower.lowerFront?.userData.dimensionsInches,
      lowerFrontWidth: size(tower.lowerFrontBox).z * 12,
      lowerFrontVisibleBounds: [
        tower.lowerFrontBox.min.y * 12,
        tower.lowerFrontBox.max.y * 12,
      ],
      upperFrontName: tower.upperFront?.name,
      upperFrontMetadata: tower.upperFront?.userData.dimensionsInches,
      upperFrontWidth: size(tower.upperFrontBox).z * 12,
      upperFrontVisibleBounds: [
        tower.upperFrontBox.min.y * 12,
        tower.upperFrontBox.max.y * 12,
      ],
      revealName: tower.reveal?.name,
      revealCenter: center(tower.revealBox).y * 12,
      revealThickness: size(tower.revealBox).y * 12,
      frontsUseWallCabinetTexture: [tower.lowerFront, tower.upperFront]
        .every((front) => front?.material === kitchen.materials.smokedOak),
      facadeShadowAcneSuppressed: [tower.lowerFront, tower.upperFront]
        .every((front) => front?.castShadow === false),
    }));

    const referencePanelGroups = [];
    root.traverse((object) => {
      if (object.isGroup && object.userData?.referencePanelSculpting === true) {
        referencePanelGroups.push(object);
      }
    });
    const referencePanelSculptingAudit = referencePanelGroups.map((group) => {
      const details = group.children.filter(
        (object) => object.isMesh && object.userData?.cabinetFrontDetail === true,
      );
      const byRole = (role) => details.filter((object) => object.userData.role === role);
      const fields = byRole("field");
      const rails = [
        ...byRole("topRail"),
        ...byRole("bottomRail"),
        ...byRole("leftStile"),
        ...byRole("rightStile"),
      ];
      const jointBackings = byRole("jointBacking");
      const drawerPulls = byRole("drawerPull");
      const frontAxis = group.userData.frontAxis;
      const spanAxis = frontAxis === "z" ? "x" : "z";
      const frontSign = group.userData.frontSign;
      const roomFace = (object) => {
        const box = worldBox(object);
        return frontSign > 0 ? box.max[frontAxis] : box.min[frontAxis];
      };
      const groupBounds = worldBox(group);
      const railFace = rails.length
        ? rails.reduce((sum, object) => sum + roomFace(object), 0) / rails.length
        : NaN;
      const fieldFace = fields.length
        ? fields.reduce((sum, object) => sum + roomFace(object), 0) / fields.length
        : NaN;
      const jointFace = jointBackings.length
        ? jointBackings.reduce((sum, object) => sum + roomFace(object), 0)
          / jointBackings.length
        : NaN;
      const proxyMeshes = [...new Map(
        group.userData.sourceFrontNames
          .flatMap((sourceName) => findAll(sourceName).filter((object) => object.isMesh))
          .map((object) => [object.uuid, object]),
      ).values()];
      return {
        name: group.name,
        metadata: group.userData,
        roleCounts: {
          topRail: byRole("topRail").length,
          bottomRail: byRole("bottomRail").length,
          leftStile: byRole("leftStile").length,
          rightStile: byRole("rightStile").length,
          jointBacking: jointBackings.length,
          field: fields.length,
          drawerPull: drawerPulls.length,
        },
        outerEnvelopeInches: {
          span: (groupBounds.max[spanAxis] - groupBounds.min[spanAxis]) * 12,
          height: (groupBounds.max.y - groupBounds.min.y) * 12,
          bottom: groupBounds.min.y * 12,
          top: groupBounds.max.y * 12,
        },
        lightFaceInsetInches: Math.abs(railFace - fieldFace) * 12,
        jointFaceInsetInches: Math.abs(railFace - jointFace) * 12,
        railFaceInches: railFace * 12,
        fieldsUseLightFinish: fields.every(
          (object) => object.material === kitchen.materials.smokedOak
            && object.userData.finishTone === "light-front",
        ),
        frameUsesDarkFinish: rails.every(
          (object) => object.material === kitchen.materials.darkWallWalnut
            && object.userData.finishTone === "dark-frame",
        ),
        backingUsesShadowFinish: jointBackings.every(
          (object) => object.material === kitchen.materials.shadow
            && object.userData.finishTone === "shadow-joint",
        ),
        pullsUseDarkBronze: drawerPulls.every(
          (object) => object.material === kitchen.materials.darkBronze
            && object.userData.finishTone === "hardware",
        ),
        fieldThicknessesInches: fields.map((object) => (
          geometrySize(object)[frontAxis] * 12
        )),
        frameDepthsInches: rails.map((object) => (
          geometrySize(object)[frontAxis] * 12
        )),
        fieldsCastAndReceiveShadows: fields.every(
          (object) => object.castShadow === true && object.receiveShadow === true,
        ),
        frameCastsAndReceivesShadows: rails.every(
          (object) => object.castShadow === true && object.receiveShadow === true,
        ),
        backingDoesNotCastShadow: jointBackings.every(
          (object) => object.castShadow === false && object.receiveShadow === true,
        ),
        sourceProxyCount: proxyMeshes.length,
        sourceProxiesHidden: proxyMeshes.every(
          (object) => object.visible === false
            && object.userData.logicalEnvelopeProxy === true,
        ),
      };
    });
    const recessedPanelHardware = [];
    const recessedPanelHardwareMountPosts = [];
    root.traverse((object) => {
      if (object.isMesh && object.userData?.recessedPanelHardwareMount === true) {
        recessedPanelHardware.push(object);
      }
      if (object.isMesh && object.userData?.recessedPanelHardwareMountPost === true) {
        recessedPanelHardwareMountPosts.push(object);
      }
    });
    const referencePanelHardwareMountAudit = {
      count: recessedPanelHardware.length,
      generatedCount: recessedPanelHardware.filter(
        (object) => object.userData.generatedForSculptedPanel === true,
      ).length,
      legacyCount: recessedPanelHardware.filter(
        (object) => object.userData.generatedForSculptedPanel === false,
      ).length,
      allReachRecessedFace: recessedPanelHardware.every(
        (object) => Math.abs(object.userData.mountingExtensionInches - 1.5) < 1e-6,
      ),
      allPreserveRoomFace: recessedPanelHardware.every(
        (object) => object.userData.roomFacePreserved === true,
      ),
      mountPostCount: recessedPanelHardwareMountPosts.length,
      allMountPostsReachRecessedFace: recessedPanelHardwareMountPosts.every(
        (object) => Math.abs(object.userData.mountingExtensionInches - 1.5) < 1e-6,
      ),
      everyHandleHasTwoMountPosts: recessedPanelHardware.every((hardware) => (
        recessedPanelHardwareMountPosts.filter(
          (post) => post.userData.forHardware === hardware.name,
        ).length === 2 * recessedPanelHardware.filter(
          (candidate) => candidate.name === hardware.name,
        ).length
      )),
    };

    const moduleSchedule = cookMetadata?.moduleSchedule || {};
    const moduleWidths = [
      moduleSchedule.tallStorage,
      moduleSchedule.leftWindowBay,
      moduleSchedule.hoodBay,
      moduleSchedule.rightWindowBay,
      moduleSchedule.refrigerator,
    ];
    const pantryModuleWidths = pantryModules.map(
      (module) => module?.userData.dimensionsInches?.width,
    );

    const stoneSystem = kitchen.materials.stoneSystem;
    const stoneChannelSlots = {
      albedo: "map",
      normal: "normalMap",
      roughness: "roughnessMap",
      ao: "aoMap",
    };
    const textureImageDimensions = (texture) => [
      texture?.image?.naturalWidth ?? texture?.image?.width,
      texture?.image?.naturalHeight ?? texture?.image?.height,
    ];
    const textureAudit = (texture) => ({
      exists: Boolean(texture),
      uuid: texture?.uuid,
      sourceUuid: texture?.source?.uuid,
      name: texture?.name,
      imageDimensions: textureImageDimensions(texture),
      imageComplete: texture?.image?.complete === true,
      loaded: texture?.userData?.loaded,
      wrapS: texture?.wrapS,
      wrapT: texture?.wrapT,
      offset: texture ? [texture.offset.x, texture.offset.y] : undefined,
      repeat: texture ? [texture.repeat.x, texture.repeat.y] : undefined,
      center: texture ? [texture.center.x, texture.center.y] : undefined,
      rotation: texture?.rotation,
      flipY: texture?.flipY,
      colorSpace: texture?.colorSpace,
      minFilter: texture?.minFilter,
      magFilter: texture?.magFilter,
      anisotropy: texture?.anisotropy,
      generateMipmaps: texture?.generateMipmaps,
      masterAsset: texture?.userData?.masterAsset,
      masterPixels: texture?.userData?.masterPixels,
      stoneCutId: texture?.userData?.stoneCutId,
      pixelRect: texture?.userData?.pixelRect,
      normalizedRectTopLeft: texture?.userData?.normalizedRectTopLeft,
      textureTransform: texture?.userData?.textureTransform,
      physicalSizeInches: texture?.userData?.physicalSizeInches,
      channel: texture?.userData?.channel,
      nonTileable: texture?.userData?.nonTileable === true,
    });
    const vectorsMatch = (left, right, tolerance = 1e-9) => (
      Array.isArray(left)
      && Array.isArray(right)
      && left.length === right.length
      && left.every((value, index) => Math.abs(value - right[index]) < tolerance)
    );
    const geometryUvAudit = (object) => {
      const uv = object?.geometry?.attributes?.uv;
      const uv1 = object?.geometry?.attributes?.uv1;
      let uv1MatchesUv = Boolean(uv && uv1 && uv.count === uv1.count);
      if (uv1MatchesUv) {
        for (let index = 0; index < uv.count; index += 1) {
          if (
            Math.abs(uv.getX(index) - uv1.getX(index)) > 1e-9
            || Math.abs(uv.getY(index) - uv1.getY(index)) > 1e-9
          ) {
            uv1MatchesUv = false;
            break;
          }
        }
      }
      return {
        hasUv: Boolean(uv),
        hasUv1: Boolean(uv1),
        uvCount: uv?.count,
        uv1Count: uv1?.count,
        uv1MatchesUv,
      };
    };
    const stoneMaterialAudit = (role, material, surface, body, highlight = undefined) => {
      const channels = Object.fromEntries(
        Object.entries(stoneChannelSlots).map(([channel, slot]) => [
          channel,
          textureAudit(material?.[slot]),
        ]),
      );
      const channelValues = Object.values(channels);
      const first = channels.albedo;
      const transformsAligned = channelValues.every((channel) => (
        vectorsMatch(channel.offset, first.offset)
        && vectorsMatch(channel.repeat, first.repeat)
        && vectorsMatch(channel.center, first.center)
        && Math.abs(channel.rotation - first.rotation) < 1e-9
        && channel.flipY === first.flipY
      ));
      const metadataAligned = channelValues.every((channel) => (
        channel.stoneCutId === material?.userData?.stoneCutId
        && vectorsMatch(channel.pixelRect, material?.userData?.pixelRect)
        && vectorsMatch(channel.masterPixels, material?.userData?.masterPixels)
        && vectorsMatch(channel.physicalSizeInches, material?.userData?.physicalSizeInches)
        && channel.nonTileable
      ));
      return {
        role,
        materialName: material?.name,
        isPhysicalMaterial: material?.isMeshPhysicalMaterial === true,
        materialMatchesSurface: surface?.material === material,
        surfaceCount: findAll(surface?.name).length,
        cutRegistryUsesMaterialMetadata: stoneSystem?.cuts?.[role] === material?.userData,
        materialMetadata: material?.userData,
        meshMetadata: surface?.userData,
        bodyMetadata: body?.userData,
        highlightMetadata: highlight?.userData,
        bodyUsesEdgeMaterial: body?.material === kitchen.materials.marbleEdge,
        highlightUsesEdgeMaterial: highlight
          ? highlight.material === kitchen.materials.marbleEdge
          : true,
        uv: geometryUvAudit(surface),
        channels,
        transformsAligned,
        metadataAligned,
        hasPbrMaps: Boolean(
          material?.map
          && material?.normalMap
          && material?.roughnessMap
          && material?.aoMap
        ),
        hasNoLegacyBump: !material?.bumpMap,
        normalScale: material?.normalScale
          ? [material.normalScale.x, material.normalScale.y]
          : undefined,
        aoMapIntensity: material?.aoMapIntensity,
        aoUvChannel: material?.aoMap?.channel,
      };
    };
    const stoneCuts = [
      stoneMaterialAudit(
        "island",
        kitchen.materials.marbleSurface,
        islandStoneSurface,
        slab,
        islandSlabHighlight,
      ),
      stoneMaterialAudit(
        "cook",
        kitchen.materials.marble,
        cookStoneSurface,
        cookCounterBody,
      ),
      stoneMaterialAudit(
        "ovenFeature",
        kitchen.materials.ovenFeatureMarble,
        ovenFeatureStoneSurface,
        ovenFeatureCounter,
      ),
    ];
    const masterChannelAudit = Object.fromEntries(
      Object.entries(stoneSystem?.master?.textures || {}).map(([channel, texture]) => [
        channel,
        textureAudit(texture),
      ]),
    );
    const sourceSharingPerChannel = Object.fromEntries(
      Object.entries(stoneChannelSlots).map(([channel, slot]) => {
        const sourceUuids = [
          stoneSystem?.master?.textures?.[channel]?.source?.uuid,
          kitchen.materials.marbleSurface?.[slot]?.source?.uuid,
          kitchen.materials.marble?.[slot]?.source?.uuid,
          kitchen.materials.ovenFeatureMarble?.[slot]?.source?.uuid,
        ].filter(Boolean);
        return [channel, new Set(sourceUuids).size === 1 && sourceUuids.length === 4];
      }),
    );
    const cutRects = stoneCuts.map((cut) => cut.materialMetadata?.pixelRect);
    const rectanglesOverlap = ([ax, ay, aw, ah], [bx, by, bw, bh]) => (
      Math.max(ax, bx) < Math.min(ax + aw, bx + bw)
      && Math.max(ay, by) < Math.min(ay + ah, by + bh)
    );
    const cutRectPairs = cutRects.flatMap((left, leftIndex) => (
      cutRects.slice(leftIndex + 1).map((right) => [left, right])
    ));
    const stoneAudit = {
      masterAsset: stoneSystem?.master?.asset,
      masterPixels: stoneSystem?.master?.pixels,
      channelAssets: stoneSystem?.master?.channelAssets,
      nonTileable: stoneSystem?.master?.nonTileable === true,
      masterChannelAudit,
      masterSourceCount: new Set(
        Object.values(masterChannelAudit).map((channel) => channel.sourceUuid),
      ).size,
      sourceSharingPerChannel,
      cutMasterAssetCount: new Set(
        stoneCuts.map((cut) => cut.materialMetadata?.masterAsset),
      ).size,
      cutRects,
      cutRectsDistinct: new Set(cutRects.map((rect) => JSON.stringify(rect))).size
        === cutRects.length,
      cutRectPairCount: cutRectPairs.length,
      cutRectsNonOverlapping: cutRectPairs.every(
        ([left, right]) => !rectanglesOverlap(left, right),
      ),
      cuts: stoneCuts,
      rendererMaxAnisotropy: window.__KITCHEN__.renderer.capabilities.getMaxAnisotropy(),
    };

    return {
      stoneAudit,
      topLength: Math.max(slabSize.x, slabSize.z) * 12,
      topDepth: Math.min(slabSize.x, slabSize.z) * 12,
      baseLength: Math.max(baseSize.x, baseSize.z) * 12,
      baseDepth: Math.min(baseSize.x, baseSize.z) * 12,
      longSideSetback: (baseBox.min.x - slabBox.min.x) * 12,
      endSetback: (slabBox.max.z - baseBox.max.z) * 12,
      nonSeatingFlush: (baseBox.min.z - slabBox.min.z) * 12,
      workingFaceFlush: (slabBox.max.x - baseBox.max.x) * 12,
      ovenWallFinishedFaceZ: preOvenWoodBox.max.z * 12,
      ovenWallFinishedDepth: (preOvenWoodBox.max.z - overallBackDatumBox.min.z) * 12,
      ovenFacadeAlignment: (
        ovenBrushedFaceBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      rearEndClearance: (slabBox.min.z - preOvenWoodBox.max.z) * 12,
      frontEndClearance: (overallBackDatumBox.max.z - slabBox.max.z) * 12,
      cookWallClearance: (facadeX - slabBox.max.x) * 12,
      hoodBaseCenterZ: hoodCenter.z,
      islandBaseCenterZ: baseCenter.z,
      islandCabinetCoreCenterZ: cabinetCoreCenterWorld.z,
      islandSinkCenterZ: sinkCenter.z,
      islandSinkWidth: Math.max(sinkSize.x, sinkSize.z) * 12,
      islandSinkMetadata: sink?.userData.dimensionsInches,
      islandSinkAlignmentMetadata: sink?.userData.alignmentInches,
      islandBaseGeometryType: base?.geometry?.type,
      islandToeKickCount: findAll("Island toe kick").length,
      forbiddenNoToeKickMeshNames,
      forbiddenNoToeKickExactNamesPresent,
      floorReachAudit,
      pantryFloorAudit,
      floorDatumMetadata: {
        root: {
          toeKicksRemovedEverywhere: root.userData.toeKicksRemovedEverywhere,
          finishedCabinetFloorDatumInches: root.userData.finishedCabinetFloorDatumInches,
        },
        oven: {
          toeKicksRemoved: backMetadata?.toeKicksRemoved,
          finishedFloorDatumInches: backMetadata?.finishedFloorDatumInches,
        },
        cook: {
          toeKicksRemoved: cookMetadata?.toeKicksRemoved,
          finishedFloorDatumInches: cookMetadata?.finishedFloorDatumInches,
        },
        pantry: {
          toeKicksRemoved: pantryMetadata?.toeKicksRemoved,
          finishedFloorDatumInches: pantryMetadata?.finishedFloorDatumInches,
        },
        island: {
          toeKickRemoved: islandMetadata?.toeKickRemoved,
          structuralFloorDatum: islandMetadata?.structuralFloorDatum,
        },
      },
      islandBaseBottomHeight: baseBox.min.y * 12,
      islandBaseTopUndersideGap: (slabBox.min.y - baseBox.max.y) * 12,
      continuousFaceAudit,
      continuousFaceCount: continuousFaceGroups.length,
      continuousFluteFieldCount: continuousFaceFlutes.length,
      continuousRibInstanceTotal: continuousFaceFlutes.reduce(
        (sum, object) => sum + object.count,
        0,
      ),
      continuousFacesUseDarkRibMaterial: continuousFaceFlutes.every(
        (object) => object.material === kitchen.materials.islandFluteRib,
      ),
      islandBaseFootprint: measuredFootprint,
      islandBaseFootprintMetadata: base?.userData.footprintInches,
      islandBaseCabinetCore: base?.userData.cabinetCoreInches,
      islandBaseWingEnvelope: base?.userData.wingEnvelopeInches,
      islandBaseCornerFillsAreSeparatePrisms: base?.userData.cornerFillsAreSeparatePrisms === true,
      islandBaseRightFaceSetback: base?.userData.rightSeatingFaceSetbackInches,
      islandBaseFrontFaceSetback: base?.userData.frontSeatingFaceSetbackInches,
      seatingInsetMetadata: seatingInset?.userData.dimensionsInches,
      frontInsetMetadata: frontInset?.userData.dimensionsInches,
      diagonalInsetProxyCount: [topRightProxy, frontRightProxy, frontLeftProxy]
        .filter(Boolean).length,
      diagonalMeasures,
      insetProxyEndpointErrors,
      squareCornerPostCount: findAll("Island right-end working-corner square post").length
        + findAll("Island right-end seating-corner square post").length,
      diagonalCheekCount: [topRightCheek, frontRightCheek, frontLeftCheek]
        .filter(Boolean).length,
      diagonalCheeksUseSolidWalnut: [topRightCheek, frontRightCheek, frontLeftCheek]
        .every((object) => object?.material === kitchen.materials.islandWalnut),
      diagonalCheeksReachOuterCorners: diagonalWings
        .every((object) => object?.userData.dimensionsInches?.reachesOuterCorner === true),
      diagonalWingGeometryTypes: diagonalWings.map((object) => object?.geometry?.type),
      diagonalWingPlanFootprints,
      diagonalWingMetadataFootprints,
      diagonalWingPlanVertexCounts: diagonalWingPlanFootprints.map((footprint) => footprint.length),
      diagonalWingPlanAreas,
      diagonalWingFootprintsMatchMetadata,
      diagonalWingPlanExtrema,
      diagonalWingVerticesWithinSlab,
      diagonalWingCornerHits,
      diagonalCheekRuns: diagonalWings.map(
        (object) => object?.userData.dimensionsInches?.diagonalRun,
      ),
      diagonalCheekMetadataThicknesses: diagonalWings.map(
        (object) => object?.userData.dimensionsInches?.thickness,
      ),
      diagonalCheeksReachStoneUnderside: diagonalWings
        .every((object) => object?.userData.dimensionsInches?.reachesStoneUnderside === true),
      diagonalCheeksReachFloor: diagonalWings
        .every((object) => object?.userData.dimensionsInches?.reachesFloor === true),
      diagonalCheeksMiterClippedToStone: diagonalWings
        .every((object) => object?.userData.dimensionsInches?.miterClippedToStoneEnvelope === true),
      diagonalWingBottomHeights,
      diagonalWingTopUndersideGaps,
      cornerFillCount: cornerFills.filter(Boolean).length,
      frontRightCornerFillCount: findAll("Island front-right solid triangular wood base fill").length,
      cornerFillGeometryTypes: cornerFills.map((fill) => fill?.geometry?.type),
      cornerFillPlanFootprints,
      cornerFillPlanAreas,
      cornerFillFootprintsMatchMetadata,
      cornerFillPlanExtrema,
      cornerFillMaterialsAreFurnitureAccurate: cornerFills.every((fill) => (
        Array.isArray(fill?.material)
        && fill.material.length === 2
        && fill.material[0] === kitchen.materials.islandFluteBacking
        && fill.material[1] === kitchen.materials.islandWalnut
      )),
      cornerFillMetadata: cornerFills.map((fill) => fill?.userData.dimensionsInches),
      cornerFillsReachFloor: cornerFills
        .every((fill) => fill?.userData.dimensionsInches?.reachesFloor === true),
      cornerFillsReachStoneUnderside: cornerFills
        .every((fill) => fill?.userData.dimensionsInches?.reachesStoneUnderside === true),
      cornerFillBottomHeights,
      cornerFillTopUndersideGaps,
      frontTopRailSpan: Math.max(
        geometrySize(frontTopRail).x,
        geometrySize(frontTopRail).z,
      ) * 12,
      rightEndTopRailSpan: Math.max(
        geometrySize(rightEndTopRail).x,
        geometrySize(rightEndTopRail).z,
      ) * 12,
      topRailsUseSolidWalnut: [frontTopRail, rightEndTopRail]
        .every((object) => object?.material === kitchen.materials.islandWalnut),
      frontFlutesUseDedicatedRibMaterial: frontFlutes?.material
        === kitchen.materials.islandFluteRib,
      rightEndFlutesUseDedicatedRibMaterial: rightEndFlutes?.material
        === kitchen.materials.islandFluteRib,
      frontFluteProfile: frontFlutes?.userData.fluting,
      rightEndFluteProfile: rightEndFlutes?.userData.fluting,
      frontFlutesAreInsetField: frontFlutes?.userData.frontInsetField === true,
      rightEndFlutesAreInsetField: rightEndFlutes?.userData.rightEndInsetField === true,

      activeCookFacade: (cookBox.max.z - cookBox.min.z) * 12,
      cookCarcassVisible: cookCarcass?.visible,
      cookCarcassIsDimensionProxy: cookCarcass?.userData.dimensionProxy === true,
      cookCarcassWindowBaysOpen: cookCarcass?.userData.windowBaysOpen === true,
      cookCarcassUsesDarkMaterial: cookCarcass?.material === kitchen.materials.smokedOakDark,
      measuredOverallBackWallRun: size(overallBackDatumBox).z * 12,
      ovenDepthToCookStart: (cookBox.min.z - backBox.min.z) * 12,
      cookCounterRun: size(cookBaseCabinetsBox).z * 12,
      architecturalDatum: cookMetadata?.architecturalDatum,
      cookMetadata,
      overallBackDatumMetadata: overallBackDatumProxy?.userData.dimensionsInches,
      cookModuleWidths: moduleWidths,
      cookModuleTotal: moduleWidths.reduce((sum, width) => sum + (width || 0), 0),
      cookWindowWidths: [
        leftWindow?.userData.dimensionsInches?.width,
        rightWindow?.userData.dimensionsInches?.width,
      ],
      cooktopWidth: cooktopSize.z * 12,
      cooktopMetadata: cooktop?.userData.dimensionsInches,
      scaleFigureHeight: scaleFigureSize.y * 12,
      scaleFigureBottomDatum: scaleFigureBox.min.y * 12,
      scaleFigureCrownDatum: scaleFigureBox.max.y * 12,
      scaleFigureWorldRoot: scaleFigureWorldRoot.toArray(),
      scaleFigureCenterlineDelta: Math.abs(scaleFigureCenter.z - center(cooktopBox).z) * 12,
      scaleFigureRootToCabinetFace: (facadeX - scaleFigureWorldRoot.x) * 12,
      scaleFigureEnvelopeToCabinetFace: (facadeX - scaleFigureBox.max.x) * 12,
      scaleFigureRootFromIslandEdge: (scaleFigureWorldRoot.x - slabBox.max.x) * 12,
      scaleFigureHandHeights: [
        scaleFigureLeftHandCenter.y * 12,
        scaleFigureRightHandCenter.y * 12,
      ],
      scaleFigureCrownToHood: (hoodBox.min.y - scaleFigureBox.max.y) * 12,
      scaleFigureMeshCount,
      scaleFigureUsesOneMaterial,
      scaleFigureProhibitedFeatureNames: prohibitedScaleFigureFeatures,
      scaleFigureMetadata: scaleFigure?.userData,
      hoodWidth: hoodSize.z * 12,
      hoodHeight: hoodSize.y * 12,
      hoodDepth: hoodSize.x * 12,
      hoodMetadata: hood?.userData.dimensionsInches,
      hoodIsPatinatedMaterial: hood?.material === kitchen.materials.hoodBrass,
      headerSpan: cookHeaderSize.z * 12,
      headerHeight: cookHeaderSize.y * 12,
      headerCabinetTopDelta: Math.max(
        Math.abs(
          cookHeaderBox.min.y * 12
            - leftCookTower?.userData.dimensionsInches?.upperCabinetBounds?.[1],
        ),
        Math.abs(
          cookHeaderBox.min.y * 12
            - rightCookTower?.userData.dimensionsInches?.upperCabinetBounds?.[1],
        ),
      ),
      headerWindowTopDelta: Math.max(
        Math.abs(cookHeaderBox.min.y - leftWindowGroupBox.max.y),
        Math.abs(cookHeaderBox.min.y - rightWindowGroupBox.max.y),
      ) * 12,
      headerHoodGap: (cookHeaderBox.min.y - hoodBox.max.y) * 12,
      headerCeilingBand: (ceilingBox.min.y - cookHeaderBox.max.y) * 12,
      cookHeaderCount: findAll("Cook-wall 6-inch fluted ceiling frame backing").length,
      ovenHeaderCount: findAll("Oven-wall 6-inch fluted ceiling frame backing").length,
      wallTopFluteFieldCount: [cookHeaderFlutes, ovenHeaderFlutes].filter(Boolean).length,
      wallTopRibInstanceTotal: (cookHeaderFlutes?.count ?? 0) + (ovenHeaderFlutes?.count ?? 0),
      cookHeaderFluteProfile: cookHeaderFlutes?.userData.fluting,
      ovenHeaderFluteProfile: ovenHeaderFlutes?.userData.fluting,
      wallTopFlutesUseDarkFrameMaterial: [cookHeaderFlutes, ovenHeaderFlutes]
        .every((object) => object?.material === kitchen.materials.darkWallWalnut),
      wallTopLegacyFlutesHidden: [cookHeaderFlutes, ovenHeaderFlutes]
        .every((object) => (
          object?.visible === false
          && object?.userData.replacedBySmoothReferencePanel === true
        )),
      wallTopBackingsUseDarkFrame: [cookHeader, ovenHeader]
        .every((object) => object?.material === kitchen.materials.darkWallWalnut),
      wallTopFramesMatchIslandProfile: [cookHeaderFlutes, ovenHeaderFlutes]
        .every((object) => (
          Math.abs((
            object?.userData.fluting?.nominalSpacing
              ?? object?.userData.fluting?.spacing
              ?? 0
          ) - (continuousFaceFlutes[0]?.userData.fluting?.spacing ?? -1)) < 1e-6
          && Math.abs((object?.userData.fluting?.ribWidth ?? 0)
            - (continuousFaceFlutes[0]?.userData.fluting?.ribWidth ?? -1)) < 1e-6
          && Math.abs((object?.userData.fluting?.depth ?? 0)
            - (continuousFaceFlutes[0]?.userData.fluting?.depth ?? -1)) < 1e-6
        )),
      ovenHeaderSpan: ovenHeaderSize.x * 12,
      ovenHeaderHeight: ovenHeaderSize.y * 12,
      ovenHeaderLeftSideFrameSeam: Math.abs(
        ovenHeaderBox.min.x - ovenLeftSideFrameBox.max.x
      ) * 12,
      ovenHeaderRightSideFrameSeam: Math.abs(
        ovenHeaderBox.max.x - ovenRightSideFrameBox.min.x
      ) * 12,
      cookHeaderLeftSideFrameSeam: Math.abs(
        cookHeaderBox.min.z - cookLeftSideFrameBox.max.z
      ) * 12,
      cookHeaderRightSideFrameSeam: Math.abs(
        cookHeaderBox.max.z - cookRightSideFrameBox.min.z
      ) * 12,
      headerBottomAlignment: Math.abs(cookHeaderBox.min.y - ovenHeaderBox.min.y) * 12,
      headerTopAlignment: Math.abs(cookHeaderBox.max.y - ovenHeaderBox.max.y) * 12,
      ovenHeaderCeilingBand: (ceilingBox.min.y - ovenHeaderBox.max.y) * 12,
      ovenHeaderCabinetDelta: Math.abs(ovenHeaderBox.min.y - preOvenProxyBox.max.y) * 12,
      pantryLintelTopDelta: Math.abs(pantryLintelBox.max.y - ovenHeaderBox.min.y) * 12,
      cookTowerAudit,
      cookTowerCarcassAudit,
      cookTowerStileAudit,
      referencePanelSculptingMetadata: root.userData.referencePanelSculpting,
      referencePanelSculptingAudit,
      referencePanelHardwareMountAudit,
      cookTowerWindowSideStileCount: cookTowerWindowSideStiles.length,
      formerBroadTowerBodyNamesPresent: formerBroadTowerBodyNames
        .filter((name) => findAll(name).length > 0),
      leftWindowHeight: size(leftWindowGroupBox).y * 12,
      rightWindowHeight: size(rightWindowGroupBox).y * 12,
      backsplashWidth: Math.max(backsplashSize.x, backsplashSize.z) * 12,
      backsplashHeight: backsplashSize.y * 12,
      backsplashUsesDarkFrame: backsplash?.material === kitchen.materials.darkWallWalnut,
      backsplashMetadata: backsplash?.userData.dimensionsInches,
      ovenFeatureMetadata: ovenFeatureBay?.userData.dimensionsInches,
      ovenFeatureWidth: ovenFeatureSize.x * 12,
      ovenFeatureCounterMetadata: ovenFeatureCounter?.userData.dimensionsInches,
      ovenFeatureCounterTop: ovenFeatureCounterBox.max.y * 12,
      ovenFeatureCounterDepth: size(ovenFeatureCounterBox).z * 12,
      ovenFeatureCounterBackDatum: ovenFeatureCounterBox.min.z * 12,
      ovenFeatureCounterFrontDatum: ovenFeatureCounterBox.max.z * 12,
      ovenFeatureCounterToFrameUnderside: (
        ovenHeaderBox.min.y - ovenFeatureCounterBox.max.y
      ) * 12,
      ovenFeatureBaseCarcassTop: ovenFeatureBaseCarcassBox.max.y * 12,
      ovenFeatureHeaderVerticalRange: [ovenHeaderBox.min.y * 12, ovenHeaderBox.max.y * 12],
      ceilingUnderside: ceilingBox.min.y * 12,
      ovenFeatureBrassFronts: featureBrassFronts,
      ovenFeatureBrassPivotAudit: featureBrassPivotAudit,
      ovenFeatureBrassDoorAudit: featureBrassDoorAudit,
      ovenFeatureBrassSupportAudit: featureBrassSupportAudit,
      ovenFeatureInteriorShelfCount: findAll(
        "Feature lift-up cabinet interior walnut shelf",
      ).length,
      ovenFeatureFormerStagedContentNames: featureFormerStagedContentNames,
      tallColumnDrawerCount: tallColumnDrawers.length,
      tallColumnDrawerAudit,
      ovenFeatureBaseWoodFronts: featureBaseWoodFronts,
      ovenFeatureBaseFrontCenters: featureBaseFrontBoxes.map((box) => [
        (center(box).x - center(ovenFeatureProxyBox).x) * 12,
        center(box).y * 12,
      ]),
      ovenFeatureBaseFrontBounds: featureBaseFrontBoxes.map(
        (box) => [box.min.y * 12, box.max.y * 12],
      ),
      ovenFeatureBaseFrontWidths: featureBaseFrontBoxes.map((box) => size(box).x * 12),
      ovenFeatureBaseFrontHeights: featureBaseFrontBoxes.map((box) => size(box).y * 12),
      ovenFeatureOpenShelves: featureOpenShelves,
      ovenFeatureOpenShelfCenters: [
        center(featureLowerShelfBox).y * 12,
        center(featureUpperShelfBox).y * 12,
      ],
      preOvenWoodMetadata: preOvenWood?.userData.dimensionsInches,
      preOvenWoodWidth: preOvenProxySize.x * 12,
      thinBrassMetadata: thinBrassCabinet?.userData.dimensionsInches,
      thinBrassWidth: thinBrassSize.x * 12,
      hiddenCornerWidth: hiddenCornerBodySize.x * 12,
      thinBrassShelves,
      thinBrassCheeks,
      ovenFeatureCenterOffset: (center(ovenFeatureProxyBox).x - backBox.min.x) * 12,
      preOvenWoodCenterOffset: (center(preOvenProxyBox).x - backBox.min.x) * 12,
      thinBrassCenterOffset: (center(thinBrassProxyBox).x - backBox.min.x) * 12,
      ovenCenterOffset: (center(ovenBox).x - backBox.min.x) * 12,
      pantryCenterOffset: (7.1166667 - 2 / 12 - backBox.min.x) * 12,
      ovenPantryAdjacency: Math.abs(ovenBox.max.x - (5.7833333 - 2 / 12)) * 12,
      pocketDoorOpeningBlock: Math.max(
        0,
        Math.min(pocketDoorLeafBox.max.x, 8.45 - 2 / 12)
          - Math.max(pocketDoorLeafBox.min.x, 5.7833333 - 2 / 12),
      ) * 12,
      ovenSurroundPanels,
      ovenRevealWidth: ovenRevealSize.x * 12,
      tallBankBodySetback: (
        rightCookTowerBodyBox.min.x - leftTowerLowerFrontBox.min.x
      ) * 12,
      rangeCabinetFrontDelta: Math.abs(cooktopBox.min.x - facadeX) * 12,
      rangeDepth: cooktopSize.x * 12,
      leftWindowRecess: (leftWindowBox.min.x - facadeX) * 12,
      rightWindowRecess: (rightWindowBox.min.x - facadeX) * 12,
      cabinetSideDepth: size(sideReturnBox).x * 12,
      windowCenterSymmetry: Math.abs(
        (center(leftWindowBox).z + center(rightWindowBox).z) * 0.5 - hoodCenter.z
      ) * 12,

      sideFrameBackingCount: sideFrameBackings.filter(Boolean).length,
      sideFrameFluteFieldCount: sideFrameFlutes.filter(Boolean).length,
      sideFrameRibInstanceTotal: sideFrameFlutes.reduce(
        (sum, object) => sum + (object?.count ?? 0),
        0,
      ),
      sideFrameWidths: sideFrameBackings.map(
        (object) => object?.userData.dimensionsInches?.width,
      ),
      sideFrameHeights: sideFrameBackings.map(
        (object) => object?.userData.dimensionsInches?.height,
      ),
      sideFrameBottoms: sideFrameBackings.map(
        (object) => object?.userData.dimensionsInches?.bottom,
      ),
      sideFrameTops: sideFrameBackings.map(
        (object) => object?.userData.dimensionsInches?.top,
      ),
      sideFrameDepths: sideFrameBackings.map(
        (object) => object?.userData.dimensionsInches?.depth,
      ),
      sideFrameProfiles: sideFrameFlutes.map((object) => object?.userData.fluting),
      sideFrameEdgeRevealCount: sideFrameEdgeReveals.length,
      sideFrameEdgeRevealWidths: sideFrameEdgeReveals.map(
        (object) => object?.userData.edgeRevealWidthInches,
      ),
      sideFrameEdgeRevealsUseShadowMaterial: sideFrameEdgeReveals.every(
        (object) => object.material === kitchen.materials.shadow,
      ),
      ovenWallRunShiftInches: backWall.position.x * 12,
      pantryRunShiftInches: walkInPantry.position.x * 12,
      cookWallRunShiftInches: cookWall.position.z * 12,
      ovenInnerFrameWorldX: [
        ovenRightSideFrameBox.min.x * 12,
        ovenRightSideFrameBox.max.x * 12,
      ],
      cookInnerFrameWorldZ: [
        cookLeftSideFrameBox.min.z * 12,
        cookLeftSideFrameBox.max.z * 12,
      ],
      cookOuterFrameWorldZ: [
        cookRightSideFrameBox.min.z * 12,
        cookRightSideFrameBox.max.z * 12,
      ],
      cookWallInnerFramePlusModules: (
        cookBox.max.z - cookLeftSideFrameBox.min.z
      ) * 12,
      cookWallOuterFrameAdditiveExtension: (
        cookRightSideFrameBox.max.z - cookBox.max.z
      ) * 12,
      measuredFullFramedBackWallRun: (
        cookRightSideFrameBox.max.z - overallBackDatumBox.min.z
      ) * 12,
      ovenInnerFrameOuterCornerDelta: Math.abs(
        ovenRightSideFrameBox.max.x - facadeX
      ) * 12,
      cookInnerFrameOuterCornerDelta: Math.abs(
        cookLeftSideFrameBox.min.z - preOvenWoodBox.max.z
      ) * 12,
      sideFramesUseDarkFrameMaterial: sideFrameFlutes.every(
        (object) => object?.material === kitchen.materials.darkWallWalnut,
      ),
      sideFrameLegacyFlutesHidden: sideFrameFlutes.every((object) => (
        object?.visible === false
        && object?.userData.replacedBySmoothReferencePanel === true
      )),
      sideFrameBackingsUseDarkFrame: sideFrameBackings.every(
        (object) => object?.material === kitchen.materials.darkWallWalnut,
      ),
      sideFramesAreAdditive: sideFrameBackings.every(
        (object) => object?.userData.additiveSideFrame === true,
      ) && sideFrameFlutes.every(
        (object) => object?.userData.additiveSideFrame === true,
      ),
      ovenLeftSideFrameBoundaryDelta: Math.abs(
        ovenLeftSideFrameBox.max.x - backBox.min.x
      ) * 12,
      ovenRightSideFrameBoundaryDelta: Math.abs(
        ovenRightSideFrameBox.min.x - (backBox.min.x + 152 / 12)
      ) * 12,
      cookLeftSideFrameBoundaryDelta: Math.abs(
        cookLeftSideFrameBox.max.z - cookBox.min.z
      ) * 12,
      cookRightSideFrameBoundaryDelta: Math.abs(
        cookRightSideFrameBox.min.z - cookBox.max.z
      ) * 12,
      ovenSideFrameEnvelope: (
        ovenRightSideFrameBox.max.x - ovenLeftSideFrameBox.min.x
      ) * 12,
      cookSideFrameEnvelope: (
        cookRightSideFrameBox.max.z - cookLeftSideFrameBox.min.z
      ) * 12,
      ovenSideFluteFaceDeltas: [
        Math.abs(ovenLeftSideFluteBox.min.z - preOvenWoodBox.max.z) * 12,
        Math.abs(ovenRightSideFluteBox.min.z - preOvenWoodBox.max.z) * 12,
      ],
      cookSideFluteFaceDeltas: [
        Math.abs(cookLeftSideFluteBox.max.x - facadeX) * 12,
        Math.abs(cookRightSideFluteBox.max.x - facadeX) * 12,
      ],
      ovenNominalRun: (backBox.max.x - backBox.min.x) * 12,
      ovenDepth: (backBox.max.z - backBox.min.z) * 12,
      ovenBodyDepth: size(mainOvenWallBodyBox).z * 12,
      ovenBodyBackDatumDelta: Math.abs(
        mainOvenWallBodyBox.min.z - overallBackDatumBox.min.z
      ) * 12,
      ovenVisibleFaceRun: (ovenRightSideFrameBox.min.x - backBox.min.x) * 12,
      ovenCabinetryLeftOfPantryDoor: (
        (5.7833333 - 2 / 12) - backBox.min.x
      ) * 12,
      ovenHiddenContinuation: (
        backBox.max.x - (8.45 - 2 / 12)
      ) * 12,
      ovenExposedRun: (facadeX - backBox.min.x) * 12,
      ovenOcclusion: (backBox.max.x - facadeX) * 12,
      ovenGroupWidth: ovenSize.x * 12,
      ovenChassisWidth: ovenChassisSize.x * 12,
      ovenChassisHeight: ovenChassisSize.y * 12,
      ovenChassisDepth: ovenChassisSize.z * 12,
      ovenChassisFrontRecess: (
        preOvenWoodBox.max.z - ovenChassisBox.max.z
      ) * 12,
      ovenChassisToCarcassClearance: (
        ovenChassisBox.min.z - mainOvenWallBodyBox.max.z
      ) * 12,
      ovenPerimeterRevealRecess: (
        preOvenWoodBox.max.z - ovenPerimeterRevealBox.max.z
      ) * 12,
      ovenPerimeterTrimRecess: (
        preOvenWoodBox.max.z - ovenPerimeterTrimBox.max.z
      ) * 12,
      ovenGlassSurroundProjection: (
        ovenGlassSurroundBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      ovenGlassProjection: (
        ovenGlassBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      ovenGlassBackRecess: (
        preOvenWoodBox.max.z - ovenGlassBox.min.z
      ) * 12,
      ovenCavityFrontRecess: (
        preOvenWoodBox.max.z - ovenCavityBox.max.z
      ) * 12,
      ovenRackFrontRecesses: ovenRackBoxes.map((box) => (
        preOvenWoodBox.max.z - box.max.z
      ) * 12),
      ovenRackSupportFrontRecesses: ovenRackSupportBoxes.map((box) => (
        preOvenWoodBox.max.z - box.max.z
      ) * 12),
      ovenGlassSurroundMetadata: ovenGlassSurround?.userData,
      ovenGlassSurroundPieceCount: ovenGlassSurround?.children?.length,
      ovenGlassSurroundUsesFrameMaterial: ovenGlassSurround?.children?.every(
        (child) => child.isMesh && child.material === kitchen.materials.ovenFrame,
      ),
      ovenDisplayProjection: (
        ovenDisplayBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      ovenDialProjection: (
        ovenDialBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      ovenDialHubProjection: (
        ovenDialHubBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      ovenDialRingProjection: (
        ovenDialRingBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      ovenDialIndicatorProjection: (
        ovenDialIndicatorBox.max.z - preOvenWoodBox.max.z
      ) * 12,
      ovenOpenLayerAudit: {
        reveal: {
          metadata: ovenPerimeterReveal?.userData,
          pieceCount: ovenPerimeterReveal?.children?.length,
          usesExpectedMaterial: ovenPerimeterReveal?.children?.every(
            (child) => child.isMesh && child.material === kitchen.materials.shadow,
          ),
        },
        chassis: {
          metadata: ovenChassis?.userData,
          pieceCount: ovenChassis?.children?.length,
          usesExpectedMaterial: ovenChassis?.children?.every(
            (child) => child.isMesh && child.material === kitchen.materials.ovenSteel,
          ),
        },
        perimeterTrim: {
          metadata: ovenPerimeterTrim?.userData,
          pieceCount: ovenPerimeterTrim?.children?.length,
          usesExpectedMaterial: ovenPerimeterTrim?.children?.every(
            (child) => child.isMesh && child.material === kitchen.materials.ovenFrame,
          ),
        },
        brushedFace: {
          metadata: ovenBrushedFace?.userData,
          pieceCount: ovenBrushedFace?.children?.length,
          usesExpectedMaterial: ovenBrushedFace?.children?.every(
            (child) => child.isMesh && child.material === kitchen.materials.ovenSteel,
          ),
        },
      },
      ovenChassisUsesGraySteel: ovenChassis?.children?.every(
        (child) => child.isMesh && child.material === kitchen.materials.ovenSteel,
      ),
      ovenSteelHasBrushedMap: Boolean(kitchen.materials.ovenSteel.map),
      ovenSteelMetalness: kitchen.materials.ovenSteel.metalness,
      ovenGlassWidth: ovenGlassSize.x * 12,
      ovenGlassHeight: ovenGlassSize.y * 12,
      ovenGlassUsesSmokedMaterial: ovenGlass?.material === kitchen.materials.ovenGlass,
      ovenGlassPhysical: Boolean(kitchen.materials.ovenGlass.isMeshPhysicalMaterial),
      ovenGlassTransparent: kitchen.materials.ovenGlass.transparent,
      ovenGlassTransmission: kitchen.materials.ovenGlass.transmission,
      ovenGlassOpacity: kitchen.materials.ovenGlass.opacity,
      ovenGlassRoughness: kitchen.materials.ovenGlass.roughness,
      ovenGlassEnvMapIntensity: kitchen.materials.ovenGlass.envMapIntensity,
      ovenRackColor: kitchen.materials.ovenRack.color.getHex(),
      ovenRackEmissive: kitchen.materials.ovenRack.emissive.getHex(),
      ovenRackEmissiveIntensity: kitchen.materials.ovenRack.emissiveIntensity,
      ovenCavityEmissive: kitchen.materials.ovenCavity.emissive.getHex(),
      ovenCavityEmissiveIntensity: kitchen.materials.ovenCavity.emissiveIntensity,
      ovenDisplayWidth: ovenDisplaySize.x * 12,
      ovenDisplayHeight: ovenDisplaySize.y * 12,
      ovenDisplayHasMap: Boolean(ovenDisplay?.material?.map),
      ovenDialDiameter: Math.max(ovenDialSize.x, ovenDialSize.y) * 12,
      ovenDialMetadata: ovenDial?.userData.dimensionsInches,
      ovenHasHandle: Boolean(find("Oven handle")),
      ovenPerimeterTrimCount: findAll("Oven graphite perimeter trim").length,
      ovenBrushedFaceUsesGraySteel: ovenBrushedFace?.children?.every(
        (child) => child.isMesh && child.material === kitchen.materials.ovenSteel,
      ),
      ovenDialUsesSubduedLight: find("Oven illuminated dial ring")?.material
        === kitchen.materials.ovenDialLight
        && kitchen.materials.ovenDialLight.emissiveIntensity < 0.6,
      ovenRackCount: findAll("Oven interior rack").length,
      ovenRackSupportCount: findAll("Oven interior rack support").length,
      ovenHasWordmark: Boolean(find("Oven steel fascia wordmark")),
      ovenMetadata: ovenGroup?.userData.dimensionsInches,
      backMetadata,
      pocketDoorwayMetadata: pocketDoorway?.userData.dimensionsInches,

      hasWalkInPantry: Boolean(walkInPantry),
      pantryMetadata,
      pantryRun: Math.max(pantryRunSize.x, pantryRunSize.z) * 12,
      pantryModuleWidths,
      pantrySinkMetadata: pantrySink?.userData.dimensionsInches,
      pantryWindowDimensions: [
        Math.min(pantryWindowSize.y, pantryWindowSize.z) * 12,
        Math.max(pantryWindowSize.y, pantryWindowSize.z) * 12,
      ],
      pantryReturnMetadata: pantryReturn?.userData.dimensionsInches,
      pantryEntryObstructions,
      hasNamedPantryBackObstruction: Boolean(
        find("Pantry interior back obstruction")
        || find("Pantry interior back wall obstruction")
      ),

      views: {
        cook: Boolean(window.__KITCHEN__.views.cook),
        cookscale: Boolean(window.__KITCHEN__.views.cookscale),
        pantry: Boolean(window.__KITCHEN__.views.pantry),
        pantryinterior: Boolean(window.__KITCHEN__.views.pantryinterior),
        plan: Boolean(window.__KITCHEN__.views.plan),
        fullplan: Boolean(window.__KITCHEN__.views.fullplan),
        cornerproof: Boolean(window.__KITCHEN__.views.cornerproof),
        wallcorner: Boolean(window.__KITCHEN__.views.wallcorner),
        ovenelevation: Boolean(window.__KITCHEN__.views.ovenelevation),
        ovenfeature: Boolean(window.__KITCHEN__.views.ovenfeature),
        ovendetail: Boolean(window.__KITCHEN__.views.ovendetail),
        islandcorner: Boolean(window.__KITCHEN__.views.islandcorner),
        islandfront: Boolean(window.__KITCHEN__.views.islandfront),
        islandplan: Boolean(window.__KITCHEN__.views.islandplan),
      },
      planView: {
        vertical: Math.abs(window.__KITCHEN__.views.plan.position.x
          - window.__KITCHEN__.views.plan.target.x) < 1e-6
          && Math.abs(window.__KITCHEN__.views.plan.position.z
            - window.__KITCHEN__.views.plan.target.z) < 1e-6,
        up: window.__KITCHEN__.views.plan.up.toArray(),
        y: window.__KITCHEN__.views.plan.position.y,
      },
      fullplanView: {
        vertical: Math.abs(window.__KITCHEN__.views.fullplan.position.x
          - window.__KITCHEN__.views.fullplan.target.x) < 1e-6
          && Math.abs(window.__KITCHEN__.views.fullplan.position.z
            - window.__KITCHEN__.views.fullplan.target.z) < 1e-6,
        up: window.__KITCHEN__.views.fullplan.up.toArray(),
        y: window.__KITCHEN__.views.fullplan.position.y,
      },
      islandPlanView: {
        vertical: Math.abs(window.__KITCHEN__.views.islandplan.position.x
          - window.__KITCHEN__.views.islandplan.target.x) < 1e-6
          && Math.abs(window.__KITCHEN__.views.islandplan.position.z
            - window.__KITCHEN__.views.islandplan.target.z) < 1e-6,
        up: window.__KITCHEN__.views.islandplan.up.toArray(),
        y: window.__KITCHEN__.views.islandplan.position.y,
      },

      stools,
      hasPocketDoor: Boolean(find("Partially open walnut pocket door")),
      hasLeftWindow: Boolean(find("Left hood window")),
      hasRightWindow: Boolean(find("Right hood window")),
      hasBrassHood: Boolean(hood),
      hasFullHeightBacksplash: Boolean(find("Full-height cabinet-matched blue walnut hood backsplash")),
      hasUnexpectedPocketHead: Boolean(find("Ceiling-height walnut pocket head")),
      hasSmoothCookHeader: Boolean(
        cookHeader && cookHeaderFlutes?.visible === false,
      ),
      hasSmoothOvenHeader: Boolean(
        ovenHeader && ovenHeaderFlutes?.visible === false,
      ),
      hasPlainPantryLintel: Boolean(find("Plain pantry lintel blue walnut face")),
      hasUnexpectedBackWallFluting: Boolean(find("Back wall raised walnut fluting")),
      hasUnexpectedPantryLintelFluting: Boolean(find("Pantry lintel raised walnut fluting")),
      hasUnexpectedCookWallFluting: Boolean(find("Cook wall raised walnut fluting")),
      hasUnexpectedHoodPocketFluting: Boolean(find("Hood pocket raised walnut fluting")),
      hasHoodChimney: Boolean(find("Brass hood chimney")),
      islandFlutingProfile: continuousFaceFlutes[0]?.userData.fluting,
      islandHasDedicatedWalnut: base.material === kitchen.materials.islandFluteBacking,
      wallCabinetTextureAsset: kitchen.materials.smokedOak.userData.textureAsset,
      wallCabinetTextureName: kitchen.materials.smokedOak.map?.name,
      wallCabinetTextureDimensions: [
        kitchen.materials.smokedOak.map?.image?.naturalWidth
          ?? kitchen.materials.smokedOak.map?.image?.width,
        kitchen.materials.smokedOak.map?.image?.naturalHeight
          ?? kitchen.materials.smokedOak.map?.image?.height,
      ],
      wallCabinetHasLegacyBump: Boolean(kitchen.materials.smokedOak.bumpMap),
      darkWallFrameTextureAsset: kitchen.materials.darkWallWalnut.userData.textureAsset,
      darkWallFrameTextureName: kitchen.materials.darkWallWalnut.map?.name,
      darkWallFrameTextureDimensions: [
        kitchen.materials.darkWallWalnut.map?.image?.naturalWidth
          ?? kitchen.materials.darkWallWalnut.map?.image?.width,
        kitchen.materials.darkWallWalnut.map?.image?.naturalHeight
          ?? kitchen.materials.darkWallWalnut.map?.image?.height,
      ],
      darkWallFrameHasLegacyBump: Boolean(kitchen.materials.darkWallWalnut.bumpMap),
      darkWallFrameMaterialSignature: {
        color: kitchen.materials.darkWallWalnut.color.getHex(),
        roughness: kitchen.materials.darkWallWalnut.roughness,
        metalness: kitchen.materials.darkWallWalnut.metalness,
        clearcoat: kitchen.materials.darkWallWalnut.clearcoat,
        clearcoatRoughness: kitchen.materials.darkWallWalnut.clearcoatRoughness,
        envMapIntensity: kitchen.materials.darkWallWalnut.envMapIntensity,
      },
      cookTowerFacadesUseWallCabinetTexture: cookTowerAudit
        .every((tower) => tower.frontsUseWallCabinetTexture),
      cookTowerFacadeShadowAcneSuppressed: cookTowerAudit
        .every((tower) => tower.facadeShadowAcneSuppressed),
      ovenHeaderUsesDarkFrame: ovenHeaderFlutes?.material === kitchen.materials.darkWallWalnut,
      pantryLintelUsesDarkFrame: find("Plain pantry lintel blue walnut face")?.material
        === kitchen.materials.darkWallWalnut,
      cookHeaderUsesDarkFrame: cookHeaderFlutes?.material === kitchen.materials.darkWallWalnut,
      islandTextureAsset: kitchen.materials.islandFluteRib.userData.textureAsset,
      islandTextureName: kitchen.materials.islandFluteRib.map?.name,
      islandTextureDimensions: [
        kitchen.materials.islandFluteRib.map?.image?.naturalWidth
          ?? kitchen.materials.islandFluteRib.map?.image?.width,
        kitchen.materials.islandFluteRib.map?.image?.naturalHeight
          ?? kitchen.materials.islandFluteRib.map?.image?.height,
      ],
      islandHasLegacyBump: Boolean(kitchen.materials.islandFluteRib.bumpMap),
      islandBackingUsesDarkTexture: base.material?.userData?.textureAsset
        === "assets/textures/walnut-island-fluting-dark.png",
      islandRibsUseDarkTexture: continuousFaceFlutes.every(
        (object) => object.material === kitchen.materials.islandFluteRib,
      ),
      ceilingColor: kitchen.materials.ceiling.color.getHex(),
      islandMetadata,
    };
  });

  const viewControlAudit = await page.evaluate(() => {
    const state = window.__KITCHEN__;
    const root = state.kitchen.root;
    const ceiling = root.getObjectByName("Ceiling");
    const pantryCeiling = root.getObjectByName("Pantry ceiling");
    const planDimensions = root.getObjectByName("Plan-only measured dimension chains");
    const snapshot = () => ({
      distance: state.camera.position.distanceTo(state.controls.target),
      maxDistance: state.controls.maxDistance,
      minPolarAngle: state.controls.minPolarAngle,
      maxPolarAngle: state.controls.maxPolarAngle,
      ceilingVisible: ceiling.visible,
      pantryCeilingVisible: pantryCeiling.visible,
      planDimensionsVisible: planDimensions.visible,
    });

    state.applyView("plan", true);
    const plan = snapshot();
    state.applyView("fullplan", true);
    const fullplan = snapshot();
    state.applyView("islandplan", true);
    const islandplan = snapshot();
    state.applyView("pantry", true);
    const restored = snapshot();
    return { plan, fullplan, islandplan, restored };
  });
  modelAudit.viewControlAudit = viewControlAudit;

  // Use a fresh page for the final capture-mode audit. Re-navigating the
  // heavily exercised SwiftShader page can intermittently stall WebGL teardown.
  await page.close();
  await browser.close();
  captureBrowser = await chromium.launch(chromiumLaunchOptions);
  const capturePage = await captureBrowser.newPage({ viewport: { width: 1280, height: 800 } });
  capturePage.on("pageerror", (error) => errors.push(error.message));
  capturePage.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
    if (
      message.type() === "warning"
      && /Texture marked for update|no image data/i.test(message.text())
    ) textureWarnings.push(message.text());
  });
  await capturePage.goto(baseUrl + "/?capture=islandplan", {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await capturePage.waitForFunction(() => window.__SCENE_READY__ === true, null, {
    timeout: 90_000,
  });
  modelAudit.islandPlanCaptureAudit = await capturePage.evaluate(() => {
    const state = window.__KITCHEN__;
    const root = state.kitchen.root;
    const ceiling = root.getObjectByName("Ceiling");
    const pantryCeiling = root.getObjectByName("Pantry ceiling");
    const planDimensions = root.getObjectByName("Plan-only measured dimension chains");
    return {
      distance: state.camera.position.distanceTo(state.controls.target),
      cameraY: state.camera.position.y,
      ceilingVisible: ceiling.visible,
      pantryCeilingVisible: pantryCeiling.visible,
      planDimensionsVisible: planDimensions.visible,
    };
  });
  await capturePage.close();
  await captureBrowser.close();
  const closeTo = (actual, expected, tolerance = 0.05) => (
    Number.isFinite(actual) && Math.abs(actual - expected) < tolerance
  );
  const exactArray = (actual, expected) => (
    Array.isArray(actual)
    && actual.length === expected.length
    && actual.every((value, index) => closeTo(value, expected[index]))
  );
  const exactNestedArray = (actual, expected) => (
    Array.isArray(actual)
    && actual.length === expected.length
    && actual.every((value, index) => exactArray(value, expected[index]))
  );
  const stone = modelAudit.stoneAudit;
  const expectedStoneMasterAsset = "assets/textures/breccia-imperiale-master-albedo.png";
  const expectedStoneChannelAssets = {
    albedo: "assets/textures/breccia-imperiale-master-albedo.png",
    normal: "assets/textures/breccia-imperiale-master-normal.png",
    roughness: "assets/textures/breccia-imperiale-master-roughness.png",
    ao: "assets/textures/breccia-imperiale-master-ao.png",
  };
  const expectedStoneCuts = [
    {
      role: "island",
      id: "breccia-island-130x60",
      rect: [37, 37, 1208, 557],
      physicalSize: [130, 60],
      longAxisUv: "master-u along island-local-x",
    },
    {
      role: "cook",
      id: "breccia-cook-152.64x28.32",
      rect: [232, 641, 1418, 263],
      physicalSize: [152.64, 28.32],
      longAxisUv: "master-u along world-z",
    },
    {
      role: "ovenFeature",
      id: "breccia-oven-feature-66x28.96",
      rect: [1260, 20, 269, 613],
      physicalSize: [66, 28.96],
      longAxisUv: "master-v along world-x",
    },
  ];
  const expectedStoneChannels = ["albedo", "normal", "roughness", "ao"];
  const assetMatches = (actual, expected) => {
    if (typeof actual !== "string" || typeof expected !== "string") return false;
    const expectedFilename = expected.split("/").pop();
    const expectedStem = expectedFilename.replace(/\.[^.]+$/, "");
    return actual.includes(expectedStem);
  };
  const validStoneTexture = (texture, channel, expectedCut = undefined) => {
    const expectedColorSpace = channel === "albedo"
      ? THREE.SRGBColorSpace
      : THREE.NoColorSpace;
    const transform = expectedCut
      ? [
        expectedCut.rect[0] / 1672,
        1 - (expectedCut.rect[1] + expectedCut.rect[3]) / 941,
        expectedCut.rect[2] / 1672,
        expectedCut.rect[3] / 941,
      ]
      : undefined;
    return texture?.exists
      && exactArray(texture.imageDimensions, [1672, 941])
      && texture.imageComplete
      && texture.wrapS === THREE.ClampToEdgeWrapping
      && texture.wrapT === THREE.ClampToEdgeWrapping
      && texture.minFilter === THREE.LinearMipmapLinearFilter
      && texture.magFilter === THREE.LinearFilter
      && texture.generateMipmaps === true
      && texture.anisotropy >= 8
      && texture.anisotropy <= stone.rendererMaxAnisotropy
      && texture.colorSpace === expectedColorSpace
      && assetMatches(texture.masterAsset, expectedStoneChannelAssets[channel])
      && exactArray(texture.masterPixels, [1672, 941])
      && (
        !expectedCut
        || (
          texture.channel === channel
          && texture.stoneCutId === expectedCut.id
          && exactArray(texture.pixelRect, expectedCut.rect)
          && exactArray(texture.physicalSizeInches, expectedCut.physicalSize)
          && texture.nonTileable
          && exactArray(texture.textureTransform, transform)
          && exactArray(texture.offset, transform.slice(0, 2))
          && exactArray(texture.repeat, transform.slice(2, 4))
          && texture.offset[0] >= 0
          && texture.offset[1] >= 0
          && texture.repeat[0] > 0
          && texture.repeat[1] > 0
          && texture.offset[0] + texture.repeat[0] <= 1 + 1e-9
          && texture.offset[1] + texture.repeat[1] <= 1 + 1e-9
        )
      );
  };
  const stoneCutsMatch = (
    stone?.cuts?.length === expectedStoneCuts.length
    && stone.cuts.every((cut, index) => {
      const expected = expectedStoneCuts[index];
      return cut.role === expected.role
        && cut.isPhysicalMaterial
        && cut.materialMatchesSurface
        && cut.surfaceCount === 1
        && cut.cutRegistryUsesMaterialMetadata
        && cut.materialMetadata?.stoneCutId === expected.id
        && cut.materialMetadata?.masterAsset === expectedStoneMasterAsset
        && exactArray(cut.materialMetadata?.masterPixels, [1672, 941])
        && exactArray(cut.materialMetadata?.pixelRect, expected.rect)
        && exactArray(cut.materialMetadata?.physicalSizeInches, expected.physicalSize)
        && cut.materialMetadata?.nonTileable === true
        && cut.materialMetadata?.pbrChannels?.join("|") === expectedStoneChannels.join("|")
        && cut.meshMetadata?.stoneCutId === expected.id
        && cut.meshMetadata?.masterAsset === expectedStoneMasterAsset
        && exactArray(cut.meshMetadata?.pixelRect, expected.rect)
        && exactArray(cut.meshMetadata?.physicalSizeInches, expected.physicalSize)
        && cut.meshMetadata?.nonTileable === true
        && cut.meshMetadata?.longAxisUv === expected.longAxisUv
        && cut.bodyMetadata?.stoneCutId === expected.id
        && cut.bodyMetadata?.edgeForStoneCut === expected.id
        && cut.bodyUsesEdgeMaterial
        && (
          expected.role !== "island"
          || (
            cut.highlightMetadata?.stoneCutId === expected.id
            && cut.highlightMetadata?.edgeForStoneCut === expected.id
            && cut.highlightUsesEdgeMaterial
          )
        )
        && cut.uv?.hasUv
        && cut.uv?.hasUv1
        && cut.uv?.uvCount === cut.uv?.uv1Count
        && cut.uv?.uv1MatchesUv
        && cut.hasPbrMaps
        && cut.hasNoLegacyBump
        && cut.normalScale?.every((value) => value > 0)
        && cut.aoMapIntensity > 0
        && cut.aoUvChannel === 1
        && cut.transformsAligned
        && cut.metadataAligned
        && expectedStoneChannels.every(
          (channel) => validStoneTexture(cut.channels?.[channel], channel, expected),
        );
    })
  );
  if (
    !stone
    || stone.masterAsset !== expectedStoneMasterAsset
    || !exactArray(stone.masterPixels, [1672, 941])
    || stone.nonTileable !== true
    || expectedStoneChannels.some(
      (channel) => stone.channelAssets?.[channel] !== expectedStoneChannelAssets[channel],
    )
    || expectedStoneChannels.some(
      (channel) => !validStoneTexture(stone.masterChannelAudit?.[channel], channel),
    )
    || stone.masterSourceCount !== 4
    || expectedStoneChannels.some((channel) => stone.sourceSharingPerChannel?.[channel] !== true)
    || stone.cutMasterAssetCount !== 1
    || !exactNestedArray(stone.cutRects, expectedStoneCuts.map((cut) => cut.rect))
    || !stone.cutRectsDistinct
    || stone.cutRectPairCount !== 3
    || !stone.cutRectsNonOverlapping
    || !stoneCutsMatch
  ) {
    throw new Error(`Breccia Imperiale single-master PBR system is incorrect: ${JSON.stringify(stone)}`);
  }

  const expectedFloorReachTops = {
    island: {
      fluteFields: Array(8).fill(31.11),
      workingReveals: Array(4).fill(33.75),
    },
    oven: {
      carcasses: [34.75],
      lowerFronts: [17.225, 17.225, 17.225, 18.72],
      returns: [100, 100, 100],
      reveals: [34.45, ...Array(7).fill(99.82)],
      tallColumnProxy: [100],
      brassShelfColumn: [100, 100, 100, 0.96],
    },
    cook: {
      carcasses: [35.52, 100, 100],
      lowerFronts: [34.92, 34.92, 34.92, 83.85, 83.85],
      returns: [100, 100],
      stiles: [100, 100],
      reveals: [34.32, 34.32, 34.32, 34.32, 99.85, 99.85],
    },
    pantry: {
      carcasses: [35.28],
      lowerFronts: [34.44, 34.44, 34.44, 34.44],
      reveals: [34.02, 34.02, 34.02, 34.02, 34.02],
    },
  };
  const floorReachMatches = Object.entries(expectedFloorReachTops).every(
    ([system, sections]) => Object.entries(sections).every(([section, expectedTops]) => {
      const measured = modelAudit.floorReachAudit?.[system]?.[section];
      return measured?.length === expectedTops.length
        && measured.every((entry) => closeTo(entry.bottom, 0.42))
        && exactArray(measured.map((entry) => entry.top), expectedTops);
    }),
  );
  if (
    modelAudit.forbiddenNoToeKickMeshNames?.length !== 0
    || modelAudit.forbiddenNoToeKickExactNamesPresent?.length !== 0
    || modelAudit.floorDatumMetadata?.root?.toeKicksRemovedEverywhere !== true
    || !closeTo(modelAudit.floorDatumMetadata?.root?.finishedCabinetFloorDatumInches, 0.42)
    || modelAudit.floorDatumMetadata?.oven?.toeKicksRemoved !== true
    || !closeTo(modelAudit.floorDatumMetadata?.oven?.finishedFloorDatumInches, 0.42)
    || modelAudit.floorDatumMetadata?.cook?.toeKicksRemoved !== true
    || !closeTo(modelAudit.floorDatumMetadata?.cook?.finishedFloorDatumInches, 0.42)
    || modelAudit.floorDatumMetadata?.pantry?.toeKicksRemoved !== true
    || !closeTo(modelAudit.floorDatumMetadata?.pantry?.finishedFloorDatumInches, 0.42)
    || modelAudit.floorDatumMetadata?.island?.toeKickRemoved !== true
    || !closeTo(modelAudit.floorDatumMetadata?.island?.structuralFloorDatum, 0.42)
    || !floorReachMatches
    || !closeTo(modelAudit.pantryFloorAudit?.pantryTop, 0.39)
    || !closeTo(modelAudit.pantryFloorAudit?.mainFloorTop, 0.39)
    || !closeTo(
      modelAudit.pantryFloorAudit?.pantryTop - modelAudit.pantryFloorAudit?.mainFloorTop,
      0,
    )
  ) {
    throw new Error("Global no-toe-kick floor datum contract is incorrect: " + JSON.stringify({
      forbiddenNoToeKickMeshNames: modelAudit.forbiddenNoToeKickMeshNames,
      forbiddenNoToeKickExactNamesPresent: modelAudit.forbiddenNoToeKickExactNamesPresent,
      floorDatumMetadata: modelAudit.floorDatumMetadata,
      floorReachAudit: modelAudit.floorReachAudit,
      pantryFloorAudit: modelAudit.pantryFloorAudit,
    }));
  }

  const expectedContinuousFaces = [
    { faceId: "front", span: 100, ribs: 43, endpoints: [[-50, 15], [50, 15]] },
    { faceId: "front-left-diagonal", span: Math.SQRT2 * 15, ribs: 6, endpoints: [[-50, 15], [-65, 30]] },
    { faceId: "front-right-diagonal-inner", span: Math.SQRT2 * 15, ribs: 6, endpoints: [[50, 15], [65, 30]] },
    { faceId: "front-right-diagonal-outer", span: Math.SQRT2 * 15, ribs: 6, endpoints: [[50, 15], [65, 30]] },
    { faceId: "left", span: 60, ribs: 24, endpoints: [[-65, -30], [-65, 30]] },
    { faceId: "rear", span: 130, ribs: 57, endpoints: [[-65, -30], [65, -30]] },
    { faceId: "right", span: 30, ribs: 11, endpoints: [[50, -15], [50, 15]] },
    { faceId: "top-right-diagonal", span: Math.SQRT2 * 15, ribs: 6, endpoints: [[65, -30], [50, -15]] },
  ];
  const continuousFacesMatch = (
    modelAudit.continuousFaceAudit?.length === expectedContinuousFaces.length
    && modelAudit.continuousFaceAudit.every((face, index) => {
      const expected = expectedContinuousFaces[index];
      return face.faceId === expected.faceId
        && closeTo(face.spanInches, expected.span)
        && face.ribCount === expected.ribs
        && exactNestedArray(face.endpointsInches, expected.endpoints)
        && exactArray(face.normal, face.normal)
        && closeTo(Math.hypot(...face.normal), 1)
        && face.continuousPaneling
        && face.usesDedicatedRibMaterial
        && closeTo(face.verticalDatumInches?.bottom, 0.42)
        && closeTo(face.verticalDatumInches?.top, 33.75)
        && closeTo(face.verticalDatumInches?.fluteBottom, 0.42)
        && closeTo(face.verticalDatumInches?.fluteTop, 31.11)
        && closeTo(face.fluting?.spacing, 0.18)
        && closeTo(face.fluting?.ribWidth, 0.14)
        && closeTo(face.fluting?.depth, 0.04);
    })
  );

  if (
    !closeTo(modelAudit.topLength, 130)
    || !closeTo(modelAudit.topDepth, 60)
    || !closeTo(modelAudit.baseLength, 115)
    || !closeTo(modelAudit.baseDepth, 45)
    || !closeTo(modelAudit.longSideSetback, 15)
    || !closeTo(modelAudit.endSetback, 15)
    || !closeTo(modelAudit.nonSeatingFlush, 0)
    || !closeTo(modelAudit.workingFaceFlush, 0)
    || !exactArray(modelAudit.islandBaseCabinetCore, [115, 45])
    || !exactArray(modelAudit.islandBaseWingEnvelope, [130, 60])
    || !modelAudit.islandBaseCornerFillsAreSeparatePrisms
    || modelAudit.islandBaseRightFaceSetback !== 15
    || modelAudit.islandBaseFrontFaceSetback !== 15
    || !closeTo(modelAudit.islandSinkWidth, 30)
    || modelAudit.islandSinkMetadata?.width !== 30
    || modelAudit.islandSinkAlignmentMetadata?.hoodCenterFromExposedCookStart !== 107
    || modelAudit.islandSinkAlignmentMetadata?.hoodCenterFromOverallBack !== 137
    || modelAudit.islandSinkAlignmentMetadata?.sinkCenterFromOverallBack !== 135
    || modelAudit.islandSinkAlignmentMetadata?.hoodToSinkOffset !== 2
  ) {
    throw new Error(`Island dimensions are incorrect: ${JSON.stringify(modelAudit)}`);
  }

  if (
    modelAudit.islandBaseGeometryType !== "ExtrudeGeometry"
    || modelAudit.islandToeKickCount !== 0
    || !closeTo(modelAudit.islandBaseBottomHeight, 0.42)
    || !closeTo(modelAudit.islandBaseTopUndersideGap, 0)
    || modelAudit.continuousFaceCount !== 8
    || modelAudit.continuousFluteFieldCount !== 8
    || modelAudit.continuousRibInstanceTotal !== 159
    || !modelAudit.continuousFacesUseDarkRibMaterial
    || !continuousFacesMatch
    || !exactNestedArray(modelAudit.islandBaseFootprint, [
      [-65, -30],
      [-65, 15],
      [50, -30],
      [50, 15],
    ])
    || !exactNestedArray(modelAudit.islandBaseFootprintMetadata, [
      [-65, -30],
      [50, -30],
      [50, 15],
      [-65, 15],
    ])
    || modelAudit.diagonalInsetProxyCount !== 3
    || !exactNestedArray(modelAudit.diagonalMeasures?.map((measurement) => [
      measurement.vertexCount,
      measurement.dx,
      measurement.dy,
      measurement.dz,
      measurement.length,
      measurement.angle,
    ]), [
      [2, 15, 0, 15, 21.2132034, 45],
      [2, 15, 0, 15, 21.2132034, 45],
      [2, 15, 0, 15, 21.2132034, 45],
    ])
    || !exactArray(modelAudit.insetProxyEndpointErrors, [0, 0, 0, 0, 0, 0])
    || modelAudit.squareCornerPostCount !== 0
    || modelAudit.diagonalCheekCount !== 3
    || !modelAudit.diagonalCheeksUseSolidWalnut
    || !modelAudit.diagonalCheeksReachOuterCorners
    || !modelAudit.diagonalWingGeometryTypes?.every((type) => type === "ExtrudeGeometry")
    || !exactArray(modelAudit.diagonalWingPlanVertexCounts, [5, 5, 5])
    || !exactArray(modelAudit.diagonalWingPlanAreas, [26.1258793, 26.1258793, 26.1258793])
    || !modelAudit.diagonalWingFootprintsMatchMetadata
    || !closeTo(modelAudit.diagonalWingPlanExtrema?.minX, -65)
    || !closeTo(modelAudit.diagonalWingPlanExtrema?.maxX, 65)
    || !closeTo(modelAudit.diagonalWingPlanExtrema?.minZ, -30)
    || !closeTo(modelAudit.diagonalWingPlanExtrema?.maxZ, 30)
    || !modelAudit.diagonalWingVerticesWithinSlab
    || !modelAudit.diagonalWingCornerHits?.every(Boolean)
    || !exactArray(modelAudit.diagonalCheekRuns, [15, 15, 15])
    || !exactArray(modelAudit.diagonalCheekMetadataThicknesses, [1.25, 1.25, 1.25])
    || !modelAudit.diagonalCheeksReachStoneUnderside
    || !modelAudit.diagonalCheeksReachFloor
    || !modelAudit.diagonalCheeksMiterClippedToStone
    || !exactArray(modelAudit.diagonalWingBottomHeights, [0.42, 0.42, 0.42])
    || !exactArray(modelAudit.diagonalWingTopUndersideGaps, [0, 0, 0])
    || modelAudit.cornerFillCount !== 2
    || modelAudit.frontRightCornerFillCount !== 0
    || !modelAudit.cornerFillGeometryTypes?.every((type) => type === "ExtrudeGeometry")
    || !exactNestedArray(modelAudit.cornerFillPlanFootprints?.[0], [
      [-65, 15],
      [-65, 30],
      [-50, 15],
    ])
    || !exactNestedArray(modelAudit.cornerFillPlanFootprints?.[1], [
      [50, -30],
      [50, -15],
      [65, -30],
    ])
    || !exactArray(modelAudit.cornerFillPlanAreas, [112.5, 112.5])
    || !modelAudit.cornerFillFootprintsMatchMetadata
    || !closeTo(modelAudit.cornerFillPlanExtrema?.minX, -65)
    || !closeTo(modelAudit.cornerFillPlanExtrema?.maxX, 65)
    || !closeTo(modelAudit.cornerFillPlanExtrema?.minZ, -30)
    || !closeTo(modelAudit.cornerFillPlanExtrema?.maxZ, 30)
    || !modelAudit.cornerFillMaterialsAreFurnitureAccurate
    || !exactArray(modelAudit.cornerFillMetadata?.[0]?.legs, [15, 15])
    || modelAudit.cornerFillMetadata?.[0]?.area !== 112.5
    || modelAudit.cornerFillMetadata?.[0]?.corner !== "front-left"
    || !exactNestedArray(modelAudit.cornerFillMetadata?.[0]?.exteriorFacedEdge, [
      [-65, 15],
      [-65, 30],
    ])
    || modelAudit.cornerFillMetadata?.[0]?.exteriorFaceLength !== 15
    || modelAudit.cornerFillMetadata?.[0]?.openSeatingBay !== false
    || !exactArray(modelAudit.cornerFillMetadata?.[1]?.legs, [15, 15])
    || modelAudit.cornerFillMetadata?.[1]?.area !== 112.5
    || modelAudit.cornerFillMetadata?.[1]?.corner !== "top-right"
    || !exactNestedArray(modelAudit.cornerFillMetadata?.[1]?.exteriorFacedEdge, [
      [50, -30],
      [65, -30],
    ])
    || modelAudit.cornerFillMetadata?.[1]?.exteriorFaceLength !== 15
    || modelAudit.cornerFillMetadata?.[1]?.openSeatingBay !== false
    || !modelAudit.cornerFillsReachFloor
    || !modelAudit.cornerFillsReachStoneUnderside
    || !exactArray(modelAudit.cornerFillBottomHeights, [0.42, 0.42])
    || !exactArray(modelAudit.cornerFillTopUndersideGaps, [0, 0])
    || !closeTo(modelAudit.frontTopRailSpan, 100)
    || !closeTo(modelAudit.rightEndTopRailSpan, 30)
    || !modelAudit.topRailsUseSolidWalnut
    || !modelAudit.frontFlutesUseDedicatedRibMaterial
    || !modelAudit.rightEndFlutesUseDedicatedRibMaterial
    || !modelAudit.frontFlutesAreInsetField
    || !modelAudit.rightEndFlutesAreInsetField
    || modelAudit.frontFluteProfile?.facing !== "z"
    || modelAudit.frontFluteProfile?.count !== 43
    || modelAudit.rightEndFluteProfile?.facing !== "x"
    || modelAudit.rightEndFluteProfile?.count !== 11
    || modelAudit.frontInsetMetadata?.seatingFaceSetback !== 15
    || modelAudit.frontInsetMetadata?.straightSpan !== 100
    || modelAudit.seatingInsetMetadata?.seatingFaceSetback !== 15
    || !exactArray(modelAudit.seatingInsetMetadata?.cabinetCore, [115, 45])
    || !exactArray(modelAudit.seatingInsetMetadata?.wingEnvelope, [130, 60])
    || modelAudit.seatingInsetMetadata?.frontSpan !== 100
    || modelAudit.seatingInsetMetadata?.rightSpan !== 30
    || modelAudit.seatingInsetMetadata?.diagonalRun !== 15
    || !closeTo(modelAudit.seatingInsetMetadata?.diagonalLength, 21.2132034)
    || modelAudit.seatingInsetMetadata?.diagonalWingThickness !== 1.25
    || modelAudit.seatingInsetMetadata?.angleDegrees !== 45
    || modelAudit.seatingInsetMetadata?.reachesOuterCorners !== true
    || modelAudit.islandMetadata?.baseLength !== 115
    || modelAudit.islandMetadata?.baseDepth !== 45
    || modelAudit.islandMetadata?.cabinetCoreLength !== 115
    || modelAudit.islandMetadata?.cabinetCoreDepth !== 45
    || modelAudit.islandMetadata?.wingEnvelopeLength !== 130
    || modelAudit.islandMetadata?.wingEnvelopeDepth !== 60
    || modelAudit.islandMetadata?.filledCornerWedges?.join("|") !== "front-left|top-right"
    || modelAudit.islandMetadata?.openCorner !== "front-right"
    || modelAudit.islandMetadata?.longSideSetback !== 15
    || modelAudit.islandMetadata?.endSetback !== 15
    || modelAudit.islandMetadata?.frontFaceCenterSetback !== 15
    || modelAudit.islandMetadata?.rightFaceCenterSetback !== 15
    || modelAudit.islandMetadata?.seatingFaceAdditionalInset !== 0
    || modelAudit.islandMetadata?.frontFaceStraightSpan !== 100
    || modelAudit.islandMetadata?.rightFaceStraightSpan !== 30
    || modelAudit.islandMetadata?.diagonalRun !== 15
    || !closeTo(modelAudit.islandMetadata?.diagonalLength, 21.2132034)
    || modelAudit.islandMetadata?.diagonalWingThickness !== 1.25
    || modelAudit.islandMetadata?.diagonalAngle !== 45
    || modelAudit.islandMetadata?.diagonalReachesOuterCorners !== true
    || modelAudit.islandMetadata?.toeKickRemoved !== true
    || !closeTo(modelAudit.islandMetadata?.structuralFloorDatum, 0.42)
    || modelAudit.islandMetadata?.continuousFlutedFaces?.join("|")
      !== "rear|top-right-diagonal|right|front-right-diagonal-outer|front-right-diagonal-inner|front|front-left-diagonal|left"
  ) {
    throw new Error(`Island separate corner-fill and clipped-wing construction is incorrect: ${JSON.stringify(modelAudit)}`);
  }

  if (
    !closeTo(modelAudit.rearEndClearance, 50)
    || !closeTo(modelAudit.frontEndClearance, 36)
    || !closeTo(modelAudit.ovenWallFinishedDepth, 28)
    || !closeTo(modelAudit.ovenFacadeAlignment, 0)
    || !closeTo(modelAudit.cookWallClearance, 48)
    || !closeTo(
      (modelAudit.hoodBaseCenterZ - modelAudit.islandSinkCenterZ) * 12,
      2,
    )
    || modelAudit.islandMetadata?.ovenWallAisle !== 50
    || modelAudit.islandMetadata?.rearClearance !== 50
    || modelAudit.islandMetadata?.frontClearance !== 36
    || modelAudit.islandMetadata?.frontClearanceToModuleEnd !== 36
    || modelAudit.islandMetadata?.frontClearanceToOuterFrame !== 38
    || modelAudit.islandMetadata?.cookWallClearance !== 48
    || modelAudit.islandMetadata?.hoodSinkOffset !== 2
    || modelAudit.islandMetadata?.overallBackHoodCenter !== 137
    || modelAudit.islandMetadata?.overallBackSinkCenter !== 135
  ) {
    throw new Error(`Island placement does not match the measured plan: ${JSON.stringify(modelAudit)}`);
  }

  if (
    !closeTo(modelAudit.measuredOverallBackWallRun, 244)
    || !closeTo(modelAudit.ovenDepthToCookStart, 30)
    || !closeTo(modelAudit.activeCookFacade, 214)
    || modelAudit.cookCarcassVisible !== false
    || !modelAudit.cookCarcassIsDimensionProxy
    || !modelAudit.cookCarcassWindowBaysOpen
    || !modelAudit.cookCarcassUsesDarkMaterial
    || modelAudit.architecturalDatum !== 244
    || modelAudit.cookMetadata?.moduleEndStation !== 244
    || !closeTo(modelAudit.cookMetadata?.framedEndStation, 246)
    || !closeTo(modelAudit.cookMetadata?.overallEndDatum, 123.7)
    || !closeTo(modelAudit.cookMetadata?.outerFrameEndDatum, 125.7)
    || modelAudit.cookMetadata?.ovenWallDepth !== 28
    || modelAudit.cookMetadata?.cookStartStation !== 30
    || modelAudit.cookMetadata?.wallLengthIncludingInnerFrame !== 216
    || modelAudit.cookMetadata?.translationAlongWall?.axis !== "z"
    || modelAudit.cookMetadata?.translationAlongWall?.inches !== 2
    || modelAudit.cookMetadata?.countertopRun !== 150
    || !exactArray(modelAudit.cookMetadata?.tallCabinetWidths, [32, 32])
    || !exactArray(modelAudit.cookWindowWidths, [45, 45])
    || !exactArray(modelAudit.cookModuleWidths, [32, 45, 60, 45, 32])
    || !closeTo(modelAudit.cookModuleTotal, 214)
    || !closeTo(modelAudit.cookCounterRun, 150)
    || !closeTo(modelAudit.cooktopWidth, 48)
    || modelAudit.cooktopMetadata?.width !== 48
    || !closeTo(modelAudit.hoodWidth, 60)
    || modelAudit.hoodMetadata?.width !== 60
    || modelAudit.cookMetadata?.refrigeratorWidth !== 32
    || modelAudit.cookMetadata?.run !== 214
    || modelAudit.overallBackDatumMetadata?.moduleEnd !== 244
    || modelAudit.overallBackDatumMetadata?.framedEnd !== 246
    || modelAudit.overallBackDatumMetadata?.stoveWallIncludingInnerFrame !== 216
    || modelAudit.overallBackDatumMetadata?.ovenWallDepth !== 28
    || modelAudit.overallBackDatumMetadata?.exposedCookRun !== 214
  ) {
    throw new Error(`Cook-wall module schedule is incorrect: ${JSON.stringify(modelAudit)}`);
  }

  const sculptedPanels = modelAudit.referencePanelSculptingAudit || [];
  const sculptedPanelMetadata = modelAudit.referencePanelSculptingMetadata;
  const sculptedPanelHardware = modelAudit.referencePanelHardwareMountAudit;
  const totalSculptedFields = sculptedPanels.reduce(
    (sum, panel) => sum + (panel.roleCounts?.field ?? 0),
    0,
  );
  const totalSculptedPulls = sculptedPanels.reduce(
    (sum, panel) => sum + (panel.roleCounts?.drawerPull ?? 0),
    0,
  );
  const findSculptedPanel = (name) => sculptedPanels.find((panel) => panel.name === name);
  const featureDrawers = findSculptedPanel(
    "Reference-sculpted 66-inch feature-base drawer grid",
  );
  const tallColumnFront = findSculptedPanel(
    "Reference-sculpted 24-inch tall-column front",
  );
  const ovenLowerDrawers = findSculptedPanel(
    "Reference-sculpted oven-bay lower drawer stack",
  );
  const ovenUpperFront = findSculptedPanel(
    "Reference-sculpted upper oven-bay cabinet front",
  );
  const leftTowerFront = findSculptedPanel(
    "Reference-sculpted left 32-inch tower front",
  );
  const rightTowerFront = findSculptedPanel(
    "Reference-sculpted right 32-inch tower front",
  );
  const leftCookDrawers = findSculptedPanel(
    "Reference-sculpted left 45-inch cook-base drawer stack",
  );
  const centerCookDrawers = findSculptedPanel(
    "Reference-sculpted center 60-inch cook-base four-drawer grid",
  );
  const rightCookDrawers = findSculptedPanel(
    "Reference-sculpted right 45-inch cook-base drawer stack",
  );
  const sculptedPanelManifest = [
    ["Reference-sculpted 66-inch feature-base drawer grid", "z", 1, -92.3, 65.58, 0.42, 34.45, 2, 2, [17.435], 4, 0, 4],
    ["Reference-sculpted 24-inch tall-column front", "z", 1, -92.3, 23.58, 0.42, 99.85, 3, 1, [17.435, 34.75], 3, 0, 3],
    ["Reference-sculpted oven-bay lower drawer stack", "z", 1, -92.3, 23.58, 0.42, 37.15, 2, 1, [18.93], 2, 0, 2],
    ["Reference-sculpted upper oven-bay cabinet front", "z", 1, -92.3, 23.58, 64.37, 100, 1, 1, [], 1, 0, 1],
    ["Reference-sculpted left 32-inch tower front", "x", -1, 101.4, 31.58, 0.42, 99.85, 2, 1, [84], 2, 0, 2],
    ["Reference-sculpted right 32-inch tower front", "x", -1, 101.4, 31.58, 0.42, 99.85, 2, 1, [84], 2, 0, 2],
    ["Reference-sculpted left 45-inch cook-base drawer stack", "x", -1, 101.37, 44.58, 0.42, 34.92, 2, 1, [17.67], 2, 2, 1],
    ["Reference-sculpted center 60-inch cook-base four-drawer grid", "x", -1, 101.37, 59.58, 0.42, 34.92, 2, 2, [17.67], 4, 4, 1],
    ["Reference-sculpted right 45-inch cook-base drawer stack", "x", -1, 101.37, 44.58, 0.42, 34.92, 2, 1, [17.67], 2, 2, 1],
  ];
  const sculptedPanelManifestCorrect = sculptedPanelManifest.every(([
    name,
    axis,
    sign,
    face,
    span,
    bottom,
    top,
    rows,
    columns,
    rowDatums,
    fields,
    pulls,
    sourceProxies,
  ]) => {
    const panel = findSculptedPanel(name);
    return panel?.metadata?.frontAxis === axis
      && panel?.metadata?.frontSign === sign
      && closeTo(panel?.railFaceInches, face)
      && closeTo(panel?.outerEnvelopeInches?.span, span)
      && closeTo(panel?.outerEnvelopeInches?.bottom, bottom)
      && closeTo(panel?.outerEnvelopeInches?.top, top)
      && panel?.metadata?.rows === rows
      && panel?.metadata?.columns === columns
      && exactArray(panel?.metadata?.rowDatumsInches, rowDatums)
      && panel?.roleCounts?.field === fields
      && panel?.roleCounts?.drawerPull === pulls
      && panel?.sourceProxyCount === sourceProxies;
  });
  if (
    sculptedPanelMetadata?.enabled !== true
    || sculptedPanelMetadata?.groupCount !== 9
    || sculptedPanels.length !== 9
    || sculptedPanelMetadata?.finishedDatumsPreserved !== true
    || !closeTo(sculptedPanelMetadata?.profileDepthInches, 2)
    || !closeTo(sculptedPanelMetadata?.lightFaceInsetInches, 1.5)
    || !closeTo(sculptedPanelMetadata?.frameProjectionInches, 1.5)
    || !closeTo(sculptedPanelMetadata?.frontThicknessInches, 0.5)
    || !closeTo(sculptedPanelMetadata?.jointWidthInches, 3 / 16)
    || !closeTo(sculptedPanelMetadata?.jointInsetInches, 3 / 16)
    || sculptedPanelMetadata?.legacyHardwareMountedCount !== 13
    || sculptedPanelMetadata?.generatedHardwareMountedCount !== 8
    || sculptedPanelMetadata?.hardwareMountPostCount !== 42
    || sculptedPanelMetadata?.woodFinishAssignmentsPreserved !== true
    || sculptedPanelHardware?.count !== 21
    || sculptedPanelHardware?.legacyCount !== 13
    || sculptedPanelHardware?.generatedCount !== 8
    || sculptedPanelHardware?.allReachRecessedFace !== true
    || sculptedPanelHardware?.allPreserveRoomFace !== true
    || sculptedPanelHardware?.mountPostCount !== 42
    || sculptedPanelHardware?.allMountPostsReachRecessedFace !== true
    || sculptedPanelHardware?.everyHandleHasTwoMountPosts !== true
    || sculptedPanelMetadata?.darkFinishAsset
      !== "assets/textures/walnut-island-fluting-dark.png"
    || sculptedPanelMetadata?.lightFinishAsset
      !== "assets/textures/walnut-wall-cabinet-light.png"
    || !exactArray(sculptedPanelMetadata?.upperPanelDatumsInches?.tower, [84, 100])
    || !exactArray(sculptedPanelMetadata?.upperPanelDatumsInches?.header, [100, 106])
    || sculptedPanelMetadata?.cookBaseDrawerSchedule?.left?.columns !== 1
    || sculptedPanelMetadata?.cookBaseDrawerSchedule?.left?.rows !== 2
    || sculptedPanelMetadata?.cookBaseDrawerSchedule?.center?.columns !== 2
    || sculptedPanelMetadata?.cookBaseDrawerSchedule?.center?.rows !== 2
    || sculptedPanelMetadata?.cookBaseDrawerSchedule?.right?.columns !== 1
    || sculptedPanelMetadata?.cookBaseDrawerSchedule?.right?.rows !== 2
    || totalSculptedFields !== 22
    || totalSculptedPulls !== 8
    || !sculptedPanelManifestCorrect
    || sculptedPanels.some((panel) => (
      panel.roleCounts?.topRail !== 1
      || panel.roleCounts?.bottomRail !== 1
      || panel.roleCounts?.leftStile !== 1
      || panel.roleCounts?.rightStile !== 1
      || panel.roleCounts?.jointBacking !== 1
      || panel.roleCounts?.field !== panel.metadata?.fieldCount
      || panel.sourceProxyCount < 1
      || !panel.sourceProxiesHidden
      || !panel.fieldsUseLightFinish
      || !panel.frameUsesDarkFinish
      || !panel.backingUsesShadowFinish
      || !panel.pullsUseDarkBronze
      || !panel.fieldsCastAndReceiveShadows
      || !panel.frameCastsAndReceivesShadows
      || !panel.backingDoesNotCastShadow
      || !closeTo(panel.lightFaceInsetInches, 1.5)
      || !closeTo(panel.jointFaceInsetInches, 27 / 16)
      || panel.fieldThicknessesInches.some((value) => !closeTo(value, 0.5))
      || panel.frameDepthsInches.some((value) => !closeTo(value, 2))
      || !closeTo(panel.metadata?.profileDepthInches, 2)
      || !closeTo(panel.metadata?.frameProjectionInches, 1.5)
      || !closeTo(
        panel.metadata?.frontThicknessInches + panel.metadata?.lightFaceInsetInches,
        panel.metadata?.profileDepthInches,
      )
      || !closeTo(panel.metadata?.frameWidthInches, 0.5)
      || !closeTo(panel.metadata?.easedRadiusInches, 1 / 16)
      || !closeTo(
        panel.outerEnvelopeInches?.span,
        panel.metadata?.outerEnvelopeInches?.span,
      )
      || !closeTo(
        panel.outerEnvelopeInches?.height,
        panel.metadata?.outerEnvelopeInches?.height,
      )
      || !closeTo(
        panel.outerEnvelopeInches?.bottom,
        panel.metadata?.outerEnvelopeInches?.bottom,
      )
      || !closeTo(
        panel.outerEnvelopeInches?.top,
        panel.metadata?.outerEnvelopeInches?.top,
      )
    ))
    || featureDrawers?.metadata?.rows !== 2
    || featureDrawers?.metadata?.columns !== 2
    || !exactArray(featureDrawers?.metadata?.rowDatumsInches, [17.435])
    || tallColumnFront?.metadata?.rows !== 3
    || tallColumnFront?.metadata?.columns !== 1
    || !exactArray(tallColumnFront?.metadata?.rowDatumsInches, [17.435, 34.75])
    || ovenLowerDrawers?.metadata?.rows !== 2
    || !exactArray(ovenLowerDrawers?.metadata?.rowDatumsInches, [18.93])
    || ovenUpperFront?.metadata?.rows !== 1
    || ovenUpperFront?.roleCounts?.field !== 1
    || leftTowerFront?.metadata?.rows !== 2
    || !exactArray(leftTowerFront?.metadata?.rowDatumsInches, [84])
    || rightTowerFront?.metadata?.rows !== 2
    || !exactArray(rightTowerFront?.metadata?.rowDatumsInches, [84])
    || leftCookDrawers?.metadata?.rows !== 2
    || leftCookDrawers?.metadata?.columns !== 1
    || leftCookDrawers?.roleCounts?.field !== 2
    || leftCookDrawers?.roleCounts?.drawerPull !== 2
    || !exactArray(leftCookDrawers?.metadata?.rowDatumsInches, [17.67])
    || centerCookDrawers?.metadata?.rows !== 2
    || centerCookDrawers?.metadata?.columns !== 2
    || centerCookDrawers?.roleCounts?.field !== 4
    || centerCookDrawers?.roleCounts?.drawerPull !== 4
    || !exactArray(centerCookDrawers?.metadata?.rowDatumsInches, [17.67])
    || rightCookDrawers?.metadata?.rows !== 2
    || rightCookDrawers?.metadata?.columns !== 1
    || rightCookDrawers?.roleCounts?.field !== 2
    || rightCookDrawers?.roleCounts?.drawerPull !== 2
    || !exactArray(rightCookDrawers?.metadata?.rowDatumsInches, [17.67])
    || modelAudit.darkWallFrameTextureAsset
      !== "assets/textures/walnut-island-fluting-dark.png"
    || modelAudit.darkWallFrameTextureName
      !== "Reference dark graphite walnut albedo — fine rail scale"
    || !exactArray(modelAudit.darkWallFrameTextureDimensions, [1254, 1254])
    || modelAudit.darkWallFrameHasLegacyBump
    || modelAudit.darkWallFrameMaterialSignature?.color !== 0xa79b91
    || !closeTo(modelAudit.darkWallFrameMaterialSignature?.roughness, 0.66)
    || !closeTo(modelAudit.darkWallFrameMaterialSignature?.metalness, 0)
    || !closeTo(modelAudit.darkWallFrameMaterialSignature?.clearcoat, 0.018)
    || !closeTo(modelAudit.darkWallFrameMaterialSignature?.clearcoatRoughness, 0.84)
    || !closeTo(modelAudit.darkWallFrameMaterialSignature?.envMapIntensity, 0.42)
  ) {
    throw new Error(`Reference-sculpted wall panels are incorrect: ${JSON.stringify({
      sculptedPanelMetadata,
      sculptedPanels,
      sculptedPanelHardware,
      darkWallFrameTextureAsset: modelAudit.darkWallFrameTextureAsset,
      darkWallFrameTextureName: modelAudit.darkWallFrameTextureName,
      darkWallFrameTextureDimensions: modelAudit.darkWallFrameTextureDimensions,
      darkWallFrameMaterialSignature: modelAudit.darkWallFrameMaterialSignature,
    })}`);
  }

  const [leftCookTowerAudit, rightCookTowerAudit] = modelAudit.cookTowerAudit || [];
  if (
    modelAudit.cookTowerAudit?.length !== 2
    || leftCookTowerAudit?.side !== "left"
    || leftCookTowerAudit?.groupName !== "Left 32-inch refrigerator and upper cabinet tower"
    || leftCookTowerAudit?.dimensions?.width !== 32
    || leftCookTowerAudit?.dimensions?.applianceEnvelopeHeight !== 84
    || leftCookTowerAudit?.dimensions?.upperCabinetHeight !== 16
    || !exactArray(leftCookTowerAudit?.dimensions?.upperCabinetBounds, [84, 100])
    || !exactArray(leftCookTowerAudit?.dimensions?.headerBounds, [100, 106])
    || leftCookTowerAudit?.dimensions?.role !== "contains 84-inch refrigerator"
    || leftCookTowerAudit?.dimensions?.mirrorsOppositeTower !== false
    || leftCookTowerAudit?.envelopeName
      !== "Exact 32 by 84 inch left refrigerator envelope proxy"
    || !leftCookTowerAudit?.envelopeHidden
    || leftCookTowerAudit?.envelopeMetadata?.width !== 32
    || leftCookTowerAudit?.envelopeMetadata?.height !== 84
    || !closeTo(leftCookTowerAudit?.envelopeWidth, 32)
    || !closeTo(leftCookTowerAudit?.envelopeHeight, 84)
    || leftCookTowerAudit?.lowerFrontName !== "Left 84-inch paneled refrigerator front"
    || leftCookTowerAudit?.lowerFrontMetadata?.nominalWidth !== 32
    || leftCookTowerAudit?.lowerFrontMetadata?.applianceEnvelopeHeight !== 84
    || !exactArray(leftCookTowerAudit?.lowerFrontMetadata?.visibleBounds, [0.42, 83.85])
    || !closeTo(leftCookTowerAudit?.lowerFrontWidth, 31.58)
    || !exactArray(leftCookTowerAudit?.lowerFrontVisibleBounds, [0.42, 83.85])
    || leftCookTowerAudit?.upperFrontName
      !== "Left 16-inch refrigerator upper cabinet front"
    || leftCookTowerAudit?.upperFrontMetadata?.nominalWidth !== 32
    || leftCookTowerAudit?.upperFrontMetadata?.nominalHeight !== 16
    || !exactArray(leftCookTowerAudit?.upperFrontMetadata?.nominalBounds, [84, 100])
    || !closeTo(leftCookTowerAudit?.upperFrontWidth, 31.58)
    || !exactArray(leftCookTowerAudit?.upperFrontVisibleBounds, [84.15, 99.85])
    || leftCookTowerAudit?.revealName !== "Left refrigerator 84-inch horizontal reveal"
    || !closeTo(leftCookTowerAudit?.revealCenter, 84)
    || !closeTo(leftCookTowerAudit?.revealThickness, 0.264)
    || !leftCookTowerAudit?.frontsUseWallCabinetTexture
    || !leftCookTowerAudit?.facadeShadowAcneSuppressed
    || rightCookTowerAudit?.side !== "right"
    || rightCookTowerAudit?.groupName
      !== "Right 32-inch mirrored refrigerator-height tower"
    || rightCookTowerAudit?.dimensions?.width !== 32
    || rightCookTowerAudit?.dimensions?.applianceEnvelopeHeight !== 84
    || rightCookTowerAudit?.dimensions?.upperCabinetHeight !== 16
    || !exactArray(rightCookTowerAudit?.dimensions?.upperCabinetBounds, [84, 100])
    || !exactArray(rightCookTowerAudit?.dimensions?.headerBounds, [100, 106])
    || rightCookTowerAudit?.dimensions?.role !== "mirrors left refrigerator tower"
    || rightCookTowerAudit?.dimensions?.mirrorsOppositeTower !== true
    || rightCookTowerAudit?.envelopeName
      !== "Exact 32 by 84 inch right mirrored tower envelope proxy"
    || !rightCookTowerAudit?.envelopeHidden
    || rightCookTowerAudit?.envelopeMetadata?.width !== 32
    || rightCookTowerAudit?.envelopeMetadata?.height !== 84
    || !closeTo(rightCookTowerAudit?.envelopeWidth, 32)
    || !closeTo(rightCookTowerAudit?.envelopeHeight, 84)
    || rightCookTowerAudit?.lowerFrontName !== "Right mirrored 84-inch tower front"
    || rightCookTowerAudit?.lowerFrontMetadata?.nominalWidth !== 32
    || rightCookTowerAudit?.lowerFrontMetadata?.applianceEnvelopeHeight !== 84
    || !exactArray(rightCookTowerAudit?.lowerFrontMetadata?.visibleBounds, [0.42, 83.85])
    || !closeTo(rightCookTowerAudit?.lowerFrontWidth, 31.58)
    || !exactArray(rightCookTowerAudit?.lowerFrontVisibleBounds, [0.42, 83.85])
    || rightCookTowerAudit?.upperFrontName !== "Right mirrored 16-inch upper cabinet front"
    || rightCookTowerAudit?.upperFrontMetadata?.nominalWidth !== 32
    || rightCookTowerAudit?.upperFrontMetadata?.nominalHeight !== 16
    || !exactArray(rightCookTowerAudit?.upperFrontMetadata?.nominalBounds, [84, 100])
    || !closeTo(rightCookTowerAudit?.upperFrontWidth, 31.58)
    || !exactArray(rightCookTowerAudit?.upperFrontVisibleBounds, [84.15, 99.85])
    || rightCookTowerAudit?.revealName !== "Right mirrored tower 84-inch horizontal reveal"
    || !closeTo(rightCookTowerAudit?.revealCenter, 84)
    || !closeTo(rightCookTowerAudit?.revealThickness, 0.264)
    || !rightCookTowerAudit?.frontsUseWallCabinetTexture
    || !rightCookTowerAudit?.facadeShadowAcneSuppressed
    || !closeTo(leftCookTowerAudit?.lowerFrontWidth, rightCookTowerAudit?.lowerFrontWidth)
    || !closeTo(leftCookTowerAudit?.upperFrontWidth, rightCookTowerAudit?.upperFrontWidth)
    || !exactArray(
      leftCookTowerAudit?.upperFrontVisibleBounds,
      rightCookTowerAudit?.upperFrontVisibleBounds,
    )
    || modelAudit.cookMetadata?.refrigeratorHeight !== 84
    || modelAudit.cookMetadata?.upperTowerCabinetHeight !== 16
    || !exactArray(modelAudit.cookMetadata?.towerVerticalSchedule, [0.42, 84, 100, 106])
    || modelAudit.cookMetadata?.towerRoles?.left
      !== "84-inch paneled refrigerator with upper cabinet"
    || modelAudit.cookMetadata?.towerRoles?.right
      !== "mirrored 84-inch tower with upper cabinet"
  ) {
    throw new Error(`Cook-wall tower schedule is incorrect: ${JSON.stringify(modelAudit)}`);
  }

  const [leftCookCarcassAudit, rightCookCarcassAudit]
    = modelAudit.cookTowerCarcassAudit || [];
  const [leftCookStileAudit, rightCookStileAudit] = modelAudit.cookTowerStileAudit || [];
  if (
    modelAudit.cookTowerCarcassAudit?.length !== 2
    || leftCookCarcassAudit?.side !== "left"
    || leftCookCarcassAudit?.name
      !== "Rear tall cabinet bank body with open window-side face"
    || leftCookCarcassAudit?.geometryType !== "BoxGeometry"
    || !exactArray(leftCookCarcassAudit?.geometryGroupMaterialIndices, [0, 1, 2, 3, 4, 5])
    || leftCookCarcassAudit?.metadata?.fullDepth !== true
    || leftCookCarcassAudit?.metadata?.windowSideFaceOpen !== true
    || leftCookCarcassAudit?.metadata?.windowSide !== "right"
    || leftCookCarcassAudit?.metadata?.interiorBackFaceMaterialIndex !== 0
    || leftCookCarcassAudit?.metadata?.interiorFinish
      !== "dark graphite-taupe wall framing"
    || leftCookCarcassAudit?.metadata?.windowBayIntrusionInches !== 0
    || !exactArray(
      [
        leftCookCarcassAudit?.metadata?.dimensionsInches?.depth,
        leftCookCarcassAudit?.metadata?.dimensionsInches?.width,
        leftCookCarcassAudit?.metadata?.dimensionsInches?.height,
      ],
      [25.875, 31.52, 99.58],
    )
    || !exactArray(leftCookCarcassAudit?.dimensions, [25.875, 31.52, 99.58])
    || !exactArray(leftCookCarcassAudit?.worldDimensions, [25.875, 31.52, 99.58])
    || leftCookCarcassAudit?.materialCount !== 6
    || !exactArray(leftCookCarcassAudit?.invisibleFaceMaterialIndices, [4])
    || leftCookCarcassAudit?.expectedInnerMaterialIndex !== 4
    || leftCookCarcassAudit?.invisibleFaceDirections?.join("|") !== "+Z"
    || leftCookCarcassAudit?.innerMaterialName !== "Invisible cook-tower window-side face"
    || leftCookCarcassAudit?.interiorBackMaterialName
      !== "Dark graphite-walnut tower interior back"
    || !leftCookCarcassAudit?.interiorBackDoubleSided
    || !leftCookCarcassAudit?.interiorBackMapMatchesDarkFrame
    || leftCookCarcassAudit?.interiorBackTextureAsset
      !== "assets/textures/walnut-island-fluting-dark.png"
    || leftCookCarcassAudit?.interiorBackFinish
      !== "dark graphite-taupe wall framing"
    || !leftCookCarcassAudit?.interiorBackIsMarkedInteriorFinish
    || leftCookCarcassAudit?.interiorBackFaceDirection !== "+X rear"
    || !exactArray(leftCookCarcassAudit?.darkFrameMaterialIndices, [0, 1, 2, 3, 5])
    || leftCookCarcassAudit?.castShadow !== false
    || rightCookCarcassAudit?.side !== "right"
    || rightCookCarcassAudit?.name
      !== "Front tall cabinet bank body with open window-side face"
    || rightCookCarcassAudit?.geometryType !== "BoxGeometry"
    || !exactArray(rightCookCarcassAudit?.geometryGroupMaterialIndices, [0, 1, 2, 3, 4, 5])
    || rightCookCarcassAudit?.metadata?.fullDepth !== true
    || rightCookCarcassAudit?.metadata?.windowSideFaceOpen !== true
    || rightCookCarcassAudit?.metadata?.windowSide !== "left"
    || rightCookCarcassAudit?.metadata?.interiorBackFaceMaterialIndex !== 0
    || rightCookCarcassAudit?.metadata?.interiorFinish
      !== "dark graphite-taupe wall framing"
    || rightCookCarcassAudit?.metadata?.windowBayIntrusionInches !== 0
    || !exactArray(
      [
        rightCookCarcassAudit?.metadata?.dimensionsInches?.depth,
        rightCookCarcassAudit?.metadata?.dimensionsInches?.width,
        rightCookCarcassAudit?.metadata?.dimensionsInches?.height,
      ],
      [25.875, 31.52, 99.58],
    )
    || !exactArray(rightCookCarcassAudit?.dimensions, [25.875, 31.52, 99.58])
    || !exactArray(rightCookCarcassAudit?.worldDimensions, [25.875, 31.52, 99.58])
    || rightCookCarcassAudit?.materialCount !== 6
    || !exactArray(rightCookCarcassAudit?.invisibleFaceMaterialIndices, [5])
    || rightCookCarcassAudit?.expectedInnerMaterialIndex !== 5
    || rightCookCarcassAudit?.invisibleFaceDirections?.join("|") !== "-Z"
    || rightCookCarcassAudit?.innerMaterialName !== "Invisible cook-tower window-side face"
    || rightCookCarcassAudit?.interiorBackMaterialName
      !== "Dark graphite-walnut tower interior back"
    || !rightCookCarcassAudit?.interiorBackDoubleSided
    || !rightCookCarcassAudit?.interiorBackMapMatchesDarkFrame
    || rightCookCarcassAudit?.interiorBackTextureAsset
      !== "assets/textures/walnut-island-fluting-dark.png"
    || rightCookCarcassAudit?.interiorBackFinish
      !== "dark graphite-taupe wall framing"
    || !rightCookCarcassAudit?.interiorBackIsMarkedInteriorFinish
    || rightCookCarcassAudit?.interiorBackFaceDirection !== "+X rear"
    || !exactArray(rightCookCarcassAudit?.darkFrameMaterialIndices, [0, 1, 2, 3, 4])
    || rightCookCarcassAudit?.castShadow !== false
    || leftCookCarcassAudit?.interiorBackMaterialUuid
      !== rightCookCarcassAudit?.interiorBackMaterialUuid
    || !exactArray(leftCookCarcassAudit?.dimensions, rightCookCarcassAudit?.dimensions)
    || !exactArray(leftCookCarcassAudit?.worldDimensions, rightCookCarcassAudit?.worldDimensions)
    || modelAudit.cookTowerWindowSideStileCount !== 2
    || modelAudit.cookTowerStileAudit?.length !== 2
    || leftCookStileAudit?.side !== "left"
    || leftCookStileAudit?.name !== "Left tower slim finished window-side stile"
    || !closeTo(leftCookStileAudit?.depth, 2.28)
    || !closeTo(leftCookStileAudit?.thickness, 0.66)
    || !closeTo(leftCookStileAudit?.height, 99.58)
    || !closeTo(leftCookStileAudit?.frontDatumDelta, 0.036, 0.005)
    || !leftCookStileAudit?.usesDarkFrameTexture
    || rightCookStileAudit?.side !== "right"
    || rightCookStileAudit?.name !== "Right tower slim finished window-side stile"
    || !closeTo(rightCookStileAudit?.depth, 2.28)
    || !closeTo(rightCookStileAudit?.thickness, 0.66)
    || !closeTo(rightCookStileAudit?.height, 99.58)
    || !closeTo(rightCookStileAudit?.frontDatumDelta, 0.036, 0.005)
    || !rightCookStileAudit?.usesDarkFrameTexture
    || !exactArray(
      [leftCookStileAudit?.depth, leftCookStileAudit?.thickness, leftCookStileAudit?.height],
      [rightCookStileAudit?.depth, rightCookStileAudit?.thickness, rightCookStileAudit?.height],
    )
    || modelAudit.formerBroadTowerBodyNamesPresent?.length !== 0
  ) {
    throw new Error(`Cook-wall open-sided tower carcasses are incorrect: ${JSON.stringify(modelAudit)}`);
  }

  if (
    !closeTo(modelAudit.scaleFigureHeight, 60)
    || !closeTo(modelAudit.scaleFigureBottomDatum, 0.42)
    || !closeTo(modelAudit.scaleFigureCrownDatum, 60.42)
    || !exactArray(modelAudit.scaleFigureWorldRoot, [7.45, 0.035, 1.3916667])
    || !closeTo(modelAudit.scaleFigureCenterlineDelta, 0)
    || !closeTo(modelAudit.scaleFigureRootToCabinetFace, 12)
    || modelAudit.scaleFigureEnvelopeToCabinetFace <= 0
    || !closeTo(modelAudit.scaleFigureRootFromIslandEdge, 36)
    || !exactArray(modelAudit.scaleFigureHandHeights, [39.42, 39.42])
    || modelAudit.scaleFigureCrownToHood < 8
    || modelAudit.scaleFigureMeshCount !== 15
    || !modelAudit.scaleFigureUsesOneMaterial
    || modelAudit.scaleFigureProhibitedFeatureNames?.length !== 0
    || modelAudit.scaleFigureMetadata?.architecturalScaleFigure !== true
    || modelAudit.scaleFigureMetadata?.presentation !== "female"
    || modelAudit.scaleFigureMetadata?.faceless !== true
    || modelAudit.scaleFigureMetadata?.featureless !== true
    || modelAudit.scaleFigureMetadata?.monochrome !== true
    || modelAudit.scaleFigureMetadata?.facingWorldAxis !== "+X"
    || modelAudit.scaleFigureMetadata?.alignedTo !== "Exact 48-inch flush-front cooktop"
    || modelAudit.scaleFigureMetadata?.dimensionsInches?.height !== 60
    || modelAudit.scaleFigureMetadata?.dimensionsInches?.heightFeet !== 5
    || modelAudit.scaleFigureMetadata?.referenceFigure?.referenceOnly !== true
    || !modelAudit.views.cookscale
  ) {
    throw new Error("Cooktop scale figure is not an exact faceless 60-inch reference: " + JSON.stringify(modelAudit));
  }

  if (
    modelAudit.sideFrameBackingCount !== 4
    || modelAudit.sideFrameFluteFieldCount !== 4
    || modelAudit.sideFrameRibInstanceTotal !== 4
    || !exactArray(modelAudit.sideFrameWidths, [2, 2, 2, 2])
    || !exactArray(modelAudit.sideFrameHeights, [106, 106, 106, 106])
    || !exactArray(modelAudit.sideFrameBottoms, [0, 0, 0, 0])
    || !exactArray(modelAudit.sideFrameTops, [106, 106, 106, 106])
    || !exactArray(modelAudit.sideFrameDepths, [28, 28, 28, 28])
    || modelAudit.sideFrameProfiles.some((profile, index) => (
      profile?.count !== 1
      || profile?.facing !== (index < 2 ? "z" : "x")
      || !closeTo(profile?.spacing, 0.18)
      || !closeTo(profile?.nominalSpacing, 0.18)
      || !closeTo(profile?.ribWidth, 1 / 12)
      || !closeTo(profile?.depth, 0.04)
      || !closeTo(profile?.radius, 0.01)
      || profile?.fitEdges !== false
    ))
    || modelAudit.sideFrameEdgeRevealCount !== 4
    || !closeTo(modelAudit.ovenWallRunShiftInches, -2)
    || !closeTo(modelAudit.pantryRunShiftInches, -2)
    || !closeTo(modelAudit.cookWallRunShiftInches, 2)
    || !exactArray(modelAudit.ovenInnerFrameWorldX, [99.4, 101.4])
    || !exactArray(modelAudit.cookInnerFrameWorldZ, [-92.3, -90.3])
    || !exactArray(modelAudit.cookOuterFrameWorldZ, [123.7, 125.7])
    || !closeTo(modelAudit.cookWallInnerFramePlusModules, 216)
    || !closeTo(
      modelAudit.cookWallInnerFramePlusModules,
      modelAudit.activeCookFacade + modelAudit.sideFrameWidths[2],
    )
    || !closeTo(modelAudit.cookWallOuterFrameAdditiveExtension, 2)
    || !closeTo(
      modelAudit.cookWallOuterFrameAdditiveExtension,
      modelAudit.sideFrameWidths[3],
    )
    || !closeTo(modelAudit.measuredFullFramedBackWallRun, 246)
    || !closeTo(modelAudit.ovenInnerFrameOuterCornerDelta, 0)
    || !closeTo(modelAudit.cookInnerFrameOuterCornerDelta, 0)
    || !exactArray(modelAudit.sideFrameEdgeRevealWidths, [0.12, 0.12, 0.12, 0.12])
    || !modelAudit.sideFrameEdgeRevealsUseShadowMaterial
    || !modelAudit.sideFramesUseDarkFrameMaterial
    || !modelAudit.sideFrameLegacyFlutesHidden
    || !modelAudit.sideFrameBackingsUseDarkFrame
    || !modelAudit.sideFramesAreAdditive
    || !modelAudit.views.wallcorner
    || !closeTo(modelAudit.ovenLeftSideFrameBoundaryDelta, 0)
    || !closeTo(modelAudit.ovenRightSideFrameBoundaryDelta, 0)
    || !closeTo(modelAudit.cookLeftSideFrameBoundaryDelta, 0)
    || !closeTo(modelAudit.cookRightSideFrameBoundaryDelta, 0)
    || !closeTo(modelAudit.ovenSideFrameEnvelope, 156)
    || !closeTo(modelAudit.cookSideFrameEnvelope, 218)
    || !exactArray(modelAudit.ovenSideFluteFaceDeltas, [0, 0])
    || !exactArray(modelAudit.cookSideFluteFaceDeltas, [0, 0])
    || modelAudit.cookMetadata?.additiveSideFrames?.widthEach !== 2
    || modelAudit.cookMetadata?.additiveSideFrames?.originalRun !== 214
    || modelAudit.cookMetadata?.additiveSideFrames?.wallIncludingInnerFrame !== 216
    || modelAudit.cookMetadata?.additiveSideFrames?.framedEnvelope !== 218
    || modelAudit.cookMetadata?.additiveSideFrames?.innerCornerReveal !== 2
    || modelAudit.cookMetadata?.additiveSideFrames?.outerFrameAddition !== 2
    || modelAudit.backMetadata?.additiveSideFrames?.widthEach !== 2
    || modelAudit.backMetadata?.additiveSideFrames?.visibleFacadeRun !== 152
    || modelAudit.backMetadata?.additiveSideFrames?.framedEnvelope !== 156
  ) {
    throw new Error("Additive full-height fluted wall side frames are incorrect: " + JSON.stringify(modelAudit));
  }

  if (
    !closeTo(modelAudit.headerSpan, 214)
    || !closeTo(modelAudit.headerHeight, 6)
    || !closeTo(modelAudit.headerCabinetTopDelta, 0)
    || !closeTo(modelAudit.headerWindowTopDelta, 0)
    || !closeTo(modelAudit.headerHoodGap, 0)
    || !closeTo(modelAudit.headerCeilingBand, 0)
    || modelAudit.cookHeaderCount !== 1
    || modelAudit.ovenHeaderCount !== 1
    || modelAudit.wallTopFluteFieldCount !== 2
    || !modelAudit.wallTopFlutesUseDarkFrameMaterial
    || !modelAudit.wallTopLegacyFlutesHidden
    || !modelAudit.wallTopBackingsUseDarkFrame
    || !closeTo(modelAudit.ovenHeaderSpan, 152)
    || !closeTo(modelAudit.ovenHeaderHeight, 6)
    || !closeTo(modelAudit.ovenHeaderLeftSideFrameSeam, 0)
    || !closeTo(modelAudit.ovenHeaderRightSideFrameSeam, 0)
    || !closeTo(modelAudit.cookHeaderLeftSideFrameSeam, 0)
    || !closeTo(modelAudit.cookHeaderRightSideFrameSeam, 0)
    || !closeTo(modelAudit.headerBottomAlignment, 0)
    || !closeTo(modelAudit.headerTopAlignment, 0)
    || !closeTo(modelAudit.ovenHeaderCeilingBand, 0)
    || !closeTo(modelAudit.ovenHeaderCabinetDelta, 0)
    || !closeTo(modelAudit.pantryLintelTopDelta, 0)
    || !closeTo(modelAudit.leftWindowHeight, 61.36)
    || !closeTo(modelAudit.rightWindowHeight, 61.36)
    || !closeTo(modelAudit.backsplashWidth, 60)
    || !closeTo(modelAudit.backsplashHeight, 61.84)
    || !modelAudit.backsplashUsesDarkFrame
    || modelAudit.backsplashMetadata?.material !== "dark graphite-taupe wall framing"
    || modelAudit.backsplashMetadata?.uvOrientation !== "vertical grain"
    || modelAudit.ovenFeatureMetadata?.width !== 66
    || modelAudit.ovenFeatureMetadata?.baseCabinetFinishedHeight !== 36
    || modelAudit.ovenFeatureMetadata?.countertopTop !== 36
    || modelAudit.ovenFeatureMetadata?.counterToFrameUnderside !== 64
    || modelAudit.ovenFeatureMetadata?.frameUnderside !== 100
    || modelAudit.ovenFeatureMetadata?.ceilingUnderside !== 106
    || !exactArray(modelAudit.ovenFeatureMetadata?.openWorkZone || [], [36, 62])
    || !exactArray(modelAudit.ovenFeatureMetadata?.brassUpperCabinet || [], [62, 80])
    || modelAudit.ovenFeatureMetadata?.brassDivision !== "vertical"
    || !exactArray(modelAudit.ovenFeatureMetadata?.brassCabinetWidths || [], [33, 33])
    || modelAudit.ovenFeatureMetadata?.brassFrontCount !== 2
    || !exactArray(modelAudit.ovenFeatureMetadata?.openShelfLevels || [], [80, 90])
    || !exactNestedArray(modelAudit.ovenFeatureMetadata?.openShelfBays || [], [[80, 90], [90, 100]])
    || modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.columns !== 2
    || modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.rows !== 2
    || modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.equalWidth !== true
    || modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.equalHeight !== true
    || !exactArray(
      modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.visibleBounds || [],
      [0.42, 34.45],
    )
    || !closeTo(modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.horizontalSplit, 17.435)
    || !exactArray(
      modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.frontWidths || [],
      [32.58, 32.58],
    )
    || !exactNestedArray(
      modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.frontBounds || [],
      [[0.42, 17.225], [17.645, 34.45]],
    )
    || !exactArray(
      modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.frontHeights || [],
      [16.805, 16.805],
    )
    || !closeTo(
      modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.frontBounds?.[1]?.[0]
        - modelAudit.ovenFeatureMetadata?.baseCabinetGrid?.frontBounds?.[0]?.[1],
      0.42,
    )
    || !closeTo(modelAudit.ovenFeatureMetadata?.countertopDepth, 28.96)
    || !closeTo(modelAudit.ovenFeatureMetadata?.countertopBackDatum, -120.3)
    || modelAudit.ovenFeatureMetadata?.fullDepthToWall !== true
    || !closeTo(modelAudit.ovenFeatureWidth, 66)
    || modelAudit.ovenFeatureCounterMetadata?.width !== 66
    || !closeTo(modelAudit.ovenFeatureCounterMetadata?.depth, 28.96)
    || modelAudit.ovenFeatureCounterMetadata?.finishedTop !== 36
    || modelAudit.ovenFeatureCounterMetadata?.thickness !== 1.25
    || !closeTo(modelAudit.ovenFeatureCounterMetadata?.backDatum, -120.3)
    || !closeTo(modelAudit.ovenFeatureCounterMetadata?.frontOverhang, 0.96)
    || modelAudit.ovenFeatureCounterMetadata?.fullDepthToWall !== true
    || !closeTo(modelAudit.ovenFeatureCounterTop, 36)
    || !closeTo(modelAudit.ovenFeatureCounterDepth, 28.96)
    || !closeTo(modelAudit.ovenFeatureCounterBackDatum, -120.3)
    || !closeTo(modelAudit.ovenFeatureCounterFrontDatum, -91.34)
    || !closeTo(modelAudit.ovenFeatureCounterToFrameUnderside, 64)
    || !closeTo(modelAudit.ovenFeatureBaseCarcassTop, 34.75)
    || !exactArray(modelAudit.ovenFeatureHeaderVerticalRange, [100, 106])
    || !closeTo(modelAudit.ceilingUnderside, 106)
    || modelAudit.ovenFeatureMetadata?.brassOpeningStyle !== "top-hinged lift-up"
    || JSON.stringify(modelAudit.ovenFeatureMetadata?.brassDoorStates)
      !== JSON.stringify(["closed", "slightly open"])
    || !exactArray(
      modelAudit.ovenFeatureMetadata?.brassDoorOpenAngles || [],
      [0, 22],
    )
    || modelAudit.ovenFeatureMetadata?.brassHingeHeight !== 80
    || modelAudit.ovenFeatureBrassFronts !== 2
    || modelAudit.ovenFeatureBrassPivotAudit?.length !== 2
    || modelAudit.ovenFeatureBrassPivotAudit.some((pivot, index) => (
      !pivot.exists
      || pivot.metadata?.nominalWidth !== 33
      || pivot.metadata?.nominalHeight !== 18
      || pivot.metadata?.hingeHeight !== 80
      || pivot.metadata?.openAngleDegrees !== (index === 0 ? 0 : 22)
      || pivot.metadata?.open !== (index === 1)
      || pivot.metadata?.state !== (index === 0 ? "closed" : "slightly open")
      || pivot.metadata?.openingStyle !== "top-hinged lift-up"
      || !closeTo(pivot.rotationXDegrees, index === 0 ? 0 : 22)
      || !closeTo(pivot.localXOffsetFromFeatureCenter, index === 0 ? -16.5 : 16.5)
      || !closeTo(pivot.localHingeCenterY, 79.85)
      || !pivot.registeredOnFeatureBay
    ))
    || modelAudit.ovenFeatureBrassDoorAudit?.length !== 2
    || modelAudit.ovenFeatureBrassDoorAudit.some((door) => (
      !door.exists
      || door.metadata?.nominalWidth !== 33
      || door.metadata?.nominalHeight !== 18
      || !closeTo(door.metadata?.actualWidth, 32.7)
      || !closeTo(door.metadata?.actualHeight, 17.7)
      || door.metadata?.appliedBrassFront !== true
      || door.metadata?.openingStyle !== "top-hinged lift-up"
      || !closeTo(door.localWidth, 32.7)
      || !closeTo(door.localHeight, 17.7)
      || !exactArray(door.localCenter || [], [0, -8.85])
      || !closeTo(door.localTopAtPivot, 0)
      || !door.usesPatinatedBrass
      || !door.parentIsExpectedPivot
    ))
    || modelAudit.ovenFeatureBrassSupportAudit?.length !== 2
    || modelAudit.ovenFeatureBrassSupportAudit.some((support, index) => (
      support.stayCount !== (index === 0 ? 0 : 1)
      || support.mountingPlateCount !== (index === 0 ? 0 : 1)
      || !support.staysUseDarkSteel
    ))
    || modelAudit.ovenFeatureInteriorShelfCount !== 0
    || modelAudit.ovenFeatureFormerStagedContentNames?.length !== 0
    || modelAudit.ovenFeatureBaseWoodFronts !== 4
    || !exactNestedArray(
      modelAudit.ovenFeatureBaseFrontCenters,
      [
        [-16.5, 8.8225],
        [-16.5, 26.0475],
        [16.5, 8.8225],
        [16.5, 26.0475],
      ],
    )
    || !exactNestedArray(modelAudit.ovenFeatureBaseFrontBounds, [
      [0.42, 17.225],
      [17.645, 34.45],
      [0.42, 17.225],
      [17.645, 34.45],
    ])
    || !exactArray(modelAudit.ovenFeatureBaseFrontWidths, [32.58, 32.58, 32.58, 32.58])
    || !exactArray(modelAudit.ovenFeatureBaseFrontHeights, [16.805, 16.805, 16.805, 16.805])
    || modelAudit.ovenFeatureOpenShelves !== 2
    || !exactArray(modelAudit.ovenFeatureOpenShelfCenters, [80, 90])
    || modelAudit.preOvenWoodMetadata?.width !== 24
    || modelAudit.preOvenWoodMetadata?.finish !== "blue walnut"
    || modelAudit.preOvenWoodMetadata?.lowerDrawerCount !== 2
    || modelAudit.preOvenWoodMetadata?.lowerDrawersMatchFeatureBaseRows !== true
    || !exactNestedArray(
      modelAudit.preOvenWoodMetadata?.drawerNominalBounds || [],
      [[0.42, 17.435], [17.435, 34.45]],
    )
    || !exactArray(
      modelAudit.preOvenWoodMetadata?.drawerFrontCenters || [],
      [8.8225, 26.0475],
    )
    || !exactNestedArray(
      modelAudit.preOvenWoodMetadata?.drawerFrontBounds || [],
      [[0.42, 17.225], [17.645, 34.45]],
    )
    || !exactArray(
      modelAudit.preOvenWoodMetadata?.drawerFrontHeights || [],
      [16.805, 16.805],
    )
    || !closeTo(
      modelAudit.preOvenWoodMetadata?.drawerFrontBounds?.[1]?.[0]
        - modelAudit.preOvenWoodMetadata?.drawerFrontBounds?.[0]?.[1],
      0.42,
    )
    || !exactArray(
      modelAudit.preOvenWoodMetadata?.drawerFrontWidths || [],
      [23.58, 23.58],
    )
    || !closeTo(modelAudit.preOvenWoodWidth, 24)
    || modelAudit.tallColumnDrawerCount !== 2
    || modelAudit.tallColumnDrawerAudit?.length !== 2
    || modelAudit.tallColumnDrawerAudit.some((drawer, index) => (
      !closeTo(drawer.centerY, index === 0 ? 8.8225 : 26.0475)
      || !exactArray(
        drawer.bounds,
        index === 0 ? [0.42, 17.225] : [17.645, 34.45],
      )
      || !closeTo(drawer.width, 23.58)
      || !closeTo(drawer.height, 16.805)
      || !drawer.usesBlueWalnut
    ))
    || modelAudit.thinBrassMetadata?.width !== 6
    || modelAudit.thinBrassMetadata?.finish !== "patinated brass"
    || modelAudit.thinBrassMetadata?.openShelfCabinet !== true
    || modelAudit.thinBrassMetadata?.clearShelfWidth !== 4.4
    || modelAudit.thinBrassMetadata?.shelfCount !== 8
    || !closeTo(modelAudit.thinBrassWidth, 6)
    || !closeTo(modelAudit.hiddenCornerWidth, 27)
    || modelAudit.thinBrassShelves !== 8
    || modelAudit.thinBrassCheeks !== 2
    || modelAudit.ovenSurroundPanels !== 3
    || !closeTo(modelAudit.ovenRevealWidth, 24)
    || !closeTo(modelAudit.hoodHeight, 28.66)
    || !closeTo(modelAudit.hoodDepth, 21)
    || modelAudit.hoodMetadata?.shape !== "rectangular"
    || modelAudit.hoodMetadata?.chimney !== false
    || modelAudit.hoodMetadata?.finish !== "patinated brass"
    || !modelAudit.hoodIsPatinatedMaterial
    || modelAudit.hasHoodChimney
    || modelAudit.hasUnexpectedPocketHead
    || modelAudit.hasUnexpectedHoodPocketFluting
  ) {
    throw new Error("Shared headers, corrected oven-wall finishes, thin brass cabinet, oven surround, or hood are incorrect: " + JSON.stringify(modelAudit));
  }

  if (
    !closeTo(modelAudit.rangeCabinetFrontDelta, 0)
    || !closeTo(modelAudit.rangeDepth, 28)
    || !closeTo(modelAudit.leftWindowRecess, 28)
    || !closeTo(modelAudit.rightWindowRecess, 28)
    || !closeTo(modelAudit.cabinetSideDepth, 28)
    || !closeTo(modelAudit.cookWallClearance, 48)
    || modelAudit.windowCenterSymmetry > 0.05
  ) {
    throw new Error(`Cook-wall depth geometry is incorrect: ${JSON.stringify(modelAudit)}`);
  }

  if (
    !closeTo(modelAudit.ovenNominalRun, 179)
    || !closeTo(modelAudit.ovenDepth, 28)
    || !closeTo(modelAudit.ovenBodyDepth, 25.875)
    || !closeTo(modelAudit.ovenBodyBackDatumDelta, 0)
    || !closeTo(modelAudit.ovenVisibleFaceRun, 152)
    || !closeTo(modelAudit.ovenCabinetryLeftOfPantryDoor, 120)
    || !closeTo(modelAudit.ovenHiddenContinuation, 27)
    || !closeTo(modelAudit.ovenExposedRun, 154)
    || !closeTo(modelAudit.ovenOcclusion, 25)
    || !closeTo(modelAudit.ovenGroupWidth, 24)
    || !closeTo(modelAudit.ovenChassisWidth, 24)
    || !closeTo(modelAudit.ovenChassisHeight, 26.5)
    || !closeTo(modelAudit.ovenFacadeAlignment, 0, 0.01)
    || !closeTo(modelAudit.ovenChassisDepth, 1.92)
    || !closeTo(modelAudit.ovenChassisFrontRecess, 0.125)
    || !closeTo(modelAudit.ovenChassisToCarcassClearance, 0.08)
    || !closeTo(modelAudit.ovenPerimeterRevealRecess, 0.125)
    || !closeTo(modelAudit.ovenPerimeterTrimRecess, 0.03125)
    || !closeTo(modelAudit.ovenGlassSurroundProjection, 0.0625)
    || !closeTo(modelAudit.ovenGlassProjection, 0.125)
    || !closeTo(modelAudit.ovenGlassBackRecess, 0.235)
    || !closeTo(modelAudit.ovenCavityFrontRecess, 0.35)
    || !exactArray(modelAudit.ovenRackFrontRecesses, [0.25, 0.25, 0.25])
    || !exactArray(modelAudit.ovenRackSupportFrontRecesses, [0.25, 0.25])
    || modelAudit.ovenGlassSurroundMetadata?.trueOpenCenter !== true
    || modelAudit.ovenGlassSurroundMetadata?.pieceCount !== 4
    || !closeTo(modelAudit.ovenGlassSurroundMetadata?.frontProjectionInches, 0.0625)
    || modelAudit.ovenGlassSurroundPieceCount !== 4
    || !modelAudit.ovenGlassSurroundUsesFrameMaterial
    || Object.keys(modelAudit.ovenOpenLayerAudit || {}).length !== 4
    || Object.values(modelAudit.ovenOpenLayerAudit || {}).some((layer) => (
      layer?.metadata?.trueOpenCenter !== true
      || layer?.pieceCount !== 4
      || layer?.usesExpectedMaterial !== true
    ))
    || !closeTo(
      modelAudit.ovenOpenLayerAudit?.chassis?.metadata?.apertureInches?.width,
      19.5,
    )
    || !closeTo(
      modelAudit.ovenOpenLayerAudit?.chassis?.metadata?.apertureInches?.height,
      14.75,
    )
    || !closeTo(
      modelAudit.ovenOpenLayerAudit?.brushedFace?.metadata?.apertureInches?.width,
      19.5,
    )
    || !closeTo(
      modelAudit.ovenOpenLayerAudit?.brushedFace?.metadata?.apertureInches?.height,
      14.75,
    )
    || !closeTo(modelAudit.ovenDisplayProjection, 0.125)
    || !closeTo(modelAudit.ovenDialProjection, 0.42)
    || !closeTo(modelAudit.ovenDialHubProjection, 0.42)
    || !closeTo(modelAudit.ovenDialRingProjection, 0.408)
    || !closeTo(modelAudit.ovenDialIndicatorProjection, 0.42)
    || !modelAudit.ovenChassisUsesGraySteel
    || !modelAudit.ovenSteelHasBrushedMap
    || modelAudit.ovenSteelMetalness < 0.9
    || !closeTo(modelAudit.ovenGlassWidth, 19.5)
    || !closeTo(modelAudit.ovenGlassHeight, 14.75)
    || !modelAudit.ovenGlassUsesSmokedMaterial
    || !modelAudit.ovenGlassPhysical
    || !modelAudit.ovenGlassTransparent
    || !closeTo(modelAudit.ovenGlassTransmission, 0.32)
    || !closeTo(modelAudit.ovenGlassOpacity, 0.58)
    || !closeTo(modelAudit.ovenGlassRoughness, 0.18)
    || !closeTo(modelAudit.ovenGlassEnvMapIntensity, 0.5)
    || modelAudit.ovenRackColor !== 0x687077
    || modelAudit.ovenRackEmissive !== 0x263038
    || !closeTo(modelAudit.ovenRackEmissiveIntensity, 0.22)
    || modelAudit.ovenCavityEmissive !== 0x10161b
    || !closeTo(modelAudit.ovenCavityEmissiveIntensity, 0.18)
    || !closeTo(modelAudit.ovenDisplayWidth, 6.72)
    || !closeTo(modelAudit.ovenDisplayHeight, 3.18)
    || !modelAudit.ovenDisplayHasMap
    || !closeTo(modelAudit.ovenDialDiameter, 2.1)
    || modelAudit.ovenDialMetadata?.diameter !== 2.1
    || modelAudit.ovenDialMetadata?.projection !== 0.42
    || modelAudit.ovenDialMetadata?.bodyDepth !== 0.84
    || modelAudit.ovenHasHandle
    || modelAudit.ovenPerimeterTrimCount !== 1
    || !modelAudit.ovenBrushedFaceUsesGraySteel
    || !modelAudit.ovenDialUsesSubduedLight
    || modelAudit.ovenRackCount !== 3
    || modelAudit.ovenRackSupportCount !== 2
    || !modelAudit.ovenHasWordmark
    || modelAudit.ovenMetadata?.width !== 24
    || modelAudit.ovenMetadata?.applianceFaceWidth !== 24
    || modelAudit.ovenMetadata?.applianceHeight !== 26.5
    || modelAudit.ovenMetadata?.applianceFinish !== "cool gray brushed steel"
    || modelAudit.ovenMetadata?.doorFinish !== "smoked glass"
    || modelAudit.ovenMetadata?.handleless !== true
    || modelAudit.ovenMetadata?.surroundFinish !== "blue walnut"
    || modelAudit.ovenMetadata?.flushWithCabinetFrame !== true
    || !closeTo(modelAudit.ovenMetadata?.cabinetFrameFaceDatum, -92.3)
    || !closeTo(modelAudit.ovenMetadata?.recessedCabinetPanelFaceDatum, -93.8)
    || !closeTo(modelAudit.ovenMetadata?.mainFasciaProjection, 0)
    || !closeTo(modelAudit.ovenMetadata?.glassProjection, 0.125)
    || !closeTo(modelAudit.ovenMetadata?.displayProjection, 0.125)
    || !closeTo(modelAudit.ovenMetadata?.dialProjection, 0.42)
    || !closeTo(modelAudit.ovenMetadata?.chassisFrontRecess, 0.125)
    || !closeTo(modelAudit.ovenMetadata?.chassisDepth, 1.92)
    || !closeTo(modelAudit.ovenMetadata?.chassisToCarcassClearance, 0.08)
    || modelAudit.pocketDoorwayMetadata?.doorLeafBehindFixedCasing !== true
    || !closeTo(modelAudit.pocketDoorwayMetadata?.doorLeafRecessInches, 0.78)
    || modelAudit.backMetadata?.mainRun !== 179
    || modelAudit.backMetadata?.nominalRun !== 179
    || modelAudit.backMetadata?.cabinetDepth !== 28
    || !closeTo(modelAudit.backMetadata?.finishedDepth, 28)
    || !closeTo(modelAudit.backMetadata?.finishedFaceDatum, -92.3)
    || modelAudit.backMetadata?.exposedRun !== 152
    || modelAudit.backMetadata?.visibleFaceRun !== 152
    || modelAudit.backMetadata?.cabinetryLeftOfPantryDoor !== 120
    || modelAudit.backMetadata?.hiddenContinuation !== 27
    || modelAudit.backMetadata?.visibleRunToOriginalCorner !== 154
    || modelAudit.backMetadata?.occludedByCookWall !== 25
    || modelAudit.backMetadata?.translationAlongWall?.axis !== "x"
    || modelAudit.backMetadata?.translationAlongWall?.inches !== -2
    || !exactArray(
      Object.values(modelAudit.backMetadata?.exposedModuleSchedule || {}),
      [66, 24, 6, 24, 32],
    )
    || !exactArray(modelAudit.backMetadata?.bayOffsets || [], [0, 66, 90, 96, 120, 152, 179])
    || modelAudit.backMetadata?.featureBay?.width !== 66
    || modelAudit.backMetadata?.featureBay?.baseCabinetFinishedHeight !== 36
    || modelAudit.backMetadata?.featureBay?.counterToFrameUnderside !== 64
    || modelAudit.backMetadata?.featureBay?.brassCabinetFronts !== 2
    || modelAudit.backMetadata?.featureBay?.brassDivision !== "vertical"
    || !exactArray(
      modelAudit.backMetadata?.featureBay?.brassCabinetWidths || [],
      [33, 33],
    )
    || !exactArray(
      modelAudit.backMetadata?.featureBay?.openWorkZone || [],
      [36, 62],
    )
    || !exactArray(
      modelAudit.backMetadata?.featureBay?.brassCabinetZone || [],
      [62, 80],
    )
    || modelAudit.backMetadata?.featureBay?.brassOpeningStyle !== "top-hinged lift-up"
    || JSON.stringify(modelAudit.backMetadata?.featureBay?.brassDoorStates)
      !== JSON.stringify(["closed", "slightly open"])
    || !exactArray(
      modelAudit.backMetadata?.featureBay?.brassDoorOpenAngles || [],
      [0, 22],
    )
    || !exactArray(
      modelAudit.backMetadata?.featureBay?.openShelfLevels || [],
      [80, 90],
    )
    || modelAudit.backMetadata?.featureBay?.openShelves !== 2
    || modelAudit.backMetadata?.preOvenZone?.width !== 54
    || JSON.stringify(modelAudit.backMetadata?.preOvenZone?.moduleOrder)
      !== JSON.stringify(["woodCabinet", "brassShelving", "oven"])
    || modelAudit.backMetadata?.preOvenZone?.brassShelving !== 6
    || modelAudit.backMetadata?.preOvenZone?.woodCabinet !== 24
    || modelAudit.backMetadata?.preOvenZone?.oven !== 24
    || !closeTo(modelAudit.ovenFeatureCenterOffset, 33)
    || !closeTo(modelAudit.thinBrassCenterOffset, 93)
    || !closeTo(modelAudit.preOvenWoodCenterOffset, 78)
    || !closeTo(modelAudit.ovenCenterOffset, 108)
    || !closeTo(modelAudit.pantryCenterOffset, 136)
    || !closeTo(modelAudit.ovenPantryAdjacency, 0)
    || !closeTo(modelAudit.pocketDoorOpeningBlock, 0)
    || modelAudit.pocketDoorwayMetadata?.clearWidth !== 32
    || modelAudit.pocketDoorwayMetadata?.tunnelDepth !== 28
    || !modelAudit.views.ovenelevation
    || !modelAudit.views.ovenfeature
    || !modelAudit.views.ovendetail
  ) {
    throw new Error("Corrected oven/pantry-wall dimensions are incorrect: " + JSON.stringify(modelAudit));
  }

  if (
    !modelAudit.hasWalkInPantry
    || !closeTo(modelAudit.pantryRun, 96)
    || modelAudit.pantryMetadata?.clearRun !== 96
    || !exactArray(modelAudit.pantryModuleWidths, [24, 24, 24, 24])
    || !exactArray(
      Object.values(modelAudit.pantryMetadata?.moduleSchedule || {}),
      [24, 24, 24, 24],
    )
    || modelAudit.pantrySinkMetadata?.width !== 15
    || !exactArray(modelAudit.pantryWindowDimensions, [24, 36])
    || !exactArray(modelAudit.pantryMetadata?.window, [24, 36])
    || modelAudit.pantryReturnMetadata?.length !== 48
    || modelAudit.pantryReturnMetadata?.depth !== 15
    || !exactArray(modelAudit.pantryMetadata?.returnShelving, [48, 15])
    || modelAudit.pantryEntryObstructions !== 0
    || modelAudit.hasNamedPantryBackObstruction
  ) {
    throw new Error(`Walk-in pantry dimensions or entry are incorrect: ${JSON.stringify(modelAudit)}`);
  }

  const planControls = modelAudit.viewControlAudit.plan;
  const fullplanControls = modelAudit.viewControlAudit.fullplan;
  const islandPlanControls = modelAudit.viewControlAudit.islandplan;
  const islandPlanCapture = modelAudit.islandPlanCaptureAudit;
  const restoredControls = modelAudit.viewControlAudit.restored;
  if (
    !Object.values(modelAudit.views).every(Boolean)
    || !modelAudit.planView.vertical
    || !modelAudit.fullplanView.vertical
    || !modelAudit.islandPlanView.vertical
    || !exactArray(modelAudit.planView.up, [0, 0, -1])
    || !exactArray(modelAudit.fullplanView.up, [0, 0, -1])
    || !exactArray(modelAudit.islandPlanView.up, [1, 0, 0])
    || !closeTo(modelAudit.planView.y, 24)
    || !closeTo(modelAudit.fullplanView.y, 36)
    || !closeTo(modelAudit.islandPlanView.y, 50)
    || !closeTo(planControls.distance, 23.8)
    || !closeTo(fullplanControls.distance, 35.8)
    || !closeTo(islandPlanControls.distance, 49.8)
    || planControls.maxDistance !== 60
    || fullplanControls.maxDistance !== 60
    || islandPlanControls.maxDistance !== 60
    || !closeTo(planControls.minPolarAngle, 0)
    || !closeTo(fullplanControls.minPolarAngle, 0)
    || !closeTo(islandPlanControls.minPolarAngle, 0)
    || !closeTo(planControls.maxPolarAngle, Math.PI)
    || !closeTo(fullplanControls.maxPolarAngle, Math.PI)
    || !closeTo(islandPlanControls.maxPolarAngle, Math.PI)
    || planControls.ceilingVisible
    || planControls.pantryCeilingVisible
    || fullplanControls.ceilingVisible
    || fullplanControls.pantryCeilingVisible
    || islandPlanControls.ceilingVisible
    || islandPlanControls.pantryCeilingVisible
    || !planControls.planDimensionsVisible
    || !fullplanControls.planDimensionsVisible
    || !closeTo(islandPlanCapture?.distance, 49.8)
    || !closeTo(islandPlanCapture?.cameraY, 50)
    || islandPlanCapture?.ceilingVisible
    || islandPlanCapture?.pantryCeilingVisible
    || islandPlanCapture?.planDimensionsVisible
    || restoredControls.maxDistance !== 22
    || !restoredControls.ceilingVisible
    || !restoredControls.pantryCeilingVisible
    || restoredControls.planDimensionsVisible
  ) {
    throw new Error(`Plan/full-plan views or cutaway controls are incorrect: ${JSON.stringify(modelAudit)}`);
  }

  if (
    modelAudit.stools !== 4
    || !modelAudit.hasPocketDoor
    || !modelAudit.hasLeftWindow
    || !modelAudit.hasRightWindow
    || !modelAudit.hasBrassHood
    || !modelAudit.hasFullHeightBacksplash
    || !modelAudit.hasSmoothCookHeader
    || !modelAudit.hasSmoothOvenHeader
    || !modelAudit.hasPlainPantryLintel
    || modelAudit.hasUnexpectedBackWallFluting
    || modelAudit.hasUnexpectedPantryLintelFluting
    || modelAudit.hasUnexpectedCookWallFluting
    || !closeTo(modelAudit.islandFlutingProfile?.spacing ?? 0, 0.18)
    || !closeTo(modelAudit.islandFlutingProfile?.ribWidth ?? 0, 0.14)
    || !closeTo(modelAudit.islandFlutingProfile?.depth ?? 0, 0.04)
    || !modelAudit.islandHasDedicatedWalnut
    || modelAudit.wallCabinetTextureAsset !== "assets/textures/walnut-wall-cabinet-light.png"
    || modelAudit.wallCabinetTextureName !== "Reference light grey-brown walnut albedo"
    || !exactArray(modelAudit.wallCabinetTextureDimensions, [1254, 1254])
    || modelAudit.wallCabinetHasLegacyBump
    || !modelAudit.cookTowerFacadesUseWallCabinetTexture
    || !modelAudit.cookTowerFacadeShadowAcneSuppressed
    || !closeTo(modelAudit.tallBankBodySetback, 2.125)
    || !modelAudit.ovenHeaderUsesDarkFrame
    || !modelAudit.pantryLintelUsesDarkFrame
    || !modelAudit.cookHeaderUsesDarkFrame
    || modelAudit.islandTextureAsset !== "assets/textures/walnut-island-fluting-dark.png"
    || modelAudit.islandTextureName !== "Reference dark graphite walnut albedo"
    || !exactArray(modelAudit.islandTextureDimensions, [1254, 1254])
    || modelAudit.islandHasLegacyBump
    || !modelAudit.islandBackingUsesDarkTexture
    || !modelAudit.islandRibsUseDarkTexture
    || modelAudit.ceilingColor !== 0xf1eadf
    || modelAudit.islandMetadata?.baseLength !== 115
    || modelAudit.islandMetadata?.cabinetCoreLength !== 115
    || modelAudit.islandMetadata?.cabinetCoreDepth !== 45
  ) {
    throw new Error(`Missing requested scene elements: ${JSON.stringify(modelAudit)}`);
  }

  if (errors.some((message) => !message.includes("favicon"))) {
    throw new Error(`Browser errors: ${errors.join(" | ")}`);
  }
  if (textureWarnings.length > 0) {
    throw new Error(`Texture upload warnings: ${textureWarnings.join(" | ")}`);
  }

  process.stdout.write(`Interactive controls and measured model audit passed: ${JSON.stringify(modelAudit)}\n`);
} finally {
  if (captureBrowser?.isConnected()) await captureBrowser.close();
  if (browser.isConnected()) await browser.close();
}
