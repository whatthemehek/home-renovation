import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const supportedViews = new Set([
  "hero",
  "vanity",
  "shower",
  "showerdoor",
  "showerfixtures",
  "showerbench",
  "window",
  "toilet",
  "stone",
  "plan",
]);
const baseUrl = process.env.BATHROOM_URL || "http://127.0.0.1:4317";
const view = process.argv[2] || "hero";
const width = Number(process.argv[3] || 1600);
const height = Number(process.argv[4] || 1000);

if (!supportedViews.has(view)) {
  throw new Error(`Unknown bathroom view "${view}". Use: ${[...supportedViews].join(", ")}`);
}
if (!Number.isInteger(width) || !Number.isInteger(height) || width < 320 || height < 240) {
  throw new Error("Bathroom capture dimensions must be integer pixels of at least 320 by 240.");
}
if (process.argv.length > 5) {
  throw new Error("Bathroom capture accepts only: view, width, height.");
}

function bathroomPageUrl(value) {
  const url = new URL(value);
  if (!/^\/bathroom\/?$/.test(url.pathname)) url.pathname = "/bathroom/";
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  url.search = "";
  url.searchParams.set("capture", view);
  return url.href;
}

const outputDir = resolve("renders");
const output = resolve(
  outputDir,
  "bathroom-" + view + "-" + width + "x" + height + ".png",
);
const url = bathroomPageUrl(baseUrl);
await mkdir(outputDir, { recursive: true });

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
    "--hide-scrollbars",
  ],
});

const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 1,
  colorScheme: "light",
});

const browserErrors = [];
page.on("console", (message) => {
  if (message.type() === "error") browserErrors.push(message.text());
});
page.on("pageerror", (error) => browserErrors.push(error.stack || error.message));

try {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForFunction((expectedView) => {
    const api = window.__BATHROOM__;
    const scene = api?.scene;
    const wetFinishSystem = scene?.getObjectByName("Bathroom two-zone shower wet-wall finish system");
    const doorwayWetFinish = scene?.getObjectByName("Two-zone wet finish — squared-arch doorway fascia");
    const wetFieldIds = ["west", "north", "south", "pocket"];
    const wetFields = [
      scene?.getObjectByName("Two-zone wet finish field — full west shower wall"),
      scene?.getObjectByName("Two-zone wet finish field — north shower return"),
      scene?.getObjectByName("Two-zone wet finish field — south shower return"),
      scene?.getObjectByName("Two-zone wet finish field — pocket partition wet face"),
    ];
    const wetWainscots = wetFieldIds.map((id) => scene?.getObjectByName(`Counter-marble shower wet-wall wainscot — ${id}`));
    const wetTileFields = wetFieldIds.map((id) => scene?.getObjectByName(`Cream vertical shower tile field — ${id}`));
    const fasciaGrout = scene?.getObjectByName("Recessed cream shower grout backing — doorway fascia");
    const fasciaMarble = [
      scene?.getObjectByName("Counter-marble shower wet doorway fascia — pocket-side jamb"),
      scene?.getObjectByName("Counter-marble shower wet doorway fascia — closure-side jamb"),
    ];
    const fasciaMarbleReturns = [
      scene?.getObjectByName("Counter-marble shower doorway aperture return — pocket-side straight jamb"),
      scene?.getObjectByName("Counter-marble shower doorway aperture return — closure-side straight jamb"),
    ];
    const fasciaCreamReturns = [
      scene?.getObjectByName("Cream shower tile doorway aperture return — pocket-side straight jamb"),
      scene?.getObjectByName("Cream shower tile doorway aperture return — closure-side straight jamb"),
    ];
    const fasciaCurvedCreamReturn = scene?.getObjectByName("Cream shower tile doorway aperture return — curved shoulders and crown");
    const fasciaTiles = [];
    doorwayWetFinish?.traverse((object) => {
      if (object.isMesh && object.userData?.doorwayFascia === true) fasciaTiles.push(object);
    });
    const glassBlockSystem = scene?.getObjectByName("Bathroom clear glass-block window system");
    const vanityFronts = [];
    let obsoleteShowerPanelArtifact = false;
    scene?.traverse((object) => {
      if (object.name === "Dark-oak handleless vanity front") vanityFronts.push(object);
      if (
        /48 by 48 inch stone shower panel|Stone panel field|Stone panel closed body|Bathroom full 48 by 48 inch stone panel/i.test(object.name || "")
        || object.userData?.stonePanelSurface === true
      ) obsoleteShowerPanelArtifact = true;
    });
    const mappedWetMarbleMaterials = [];
    wetFinishSystem?.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material?.map) mappedWetMarbleMaterials.push(material);
      });
    });
    const hasMappedFinish = (objectName, width, height) => {
      const object = scene?.getObjectByName(objectName);
      const mappedMaterials = [];
      object?.traverse((child) => {
        if (!child.isMesh) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
          if (material?.map) mappedMaterials.push(material);
        });
      });
      return mappedMaterials.some((material) => (
        material.map.image?.width === width
        && material.map.image?.height === height
      ));
    };
    const hasMappedPbrFinish = (objectName, materialName, albedoAsset, heightAsset) => {
      let ready = false;
      scene?.getObjectByName(objectName)?.traverse((child) => {
        if (!child.isMesh) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
          if (
            material?.name === materialName
            && material.map?.image?.width === 1254
            && material.map.image.height === 1254
            && material.bumpMap?.image?.width === 1254
            && material.bumpMap.image.height === 1254
            && material.map.userData?.asset?.endsWith(albedoAsset)
            && material.bumpMap.userData?.asset?.endsWith(heightAsset)
          ) ready = true;
        });
      });
      return ready;
    };
    const backsplash = scene?.getObjectByName("Counter wall stone backsplash");
    const mirror = scene?.getObjectByName("Counter wall full-height mirror");
    const leftLed = scene?.getObjectByName("Counter wall mirror left LED");
    const rightLed = scene?.getObjectByName("Counter wall mirror right LED");
    const pocketWainscot = scene?.getObjectByName("Counter-marble shower pocket-wall dry-side wainscot");
    const doorwayMolding = scene?.getObjectByName("Counter-marble squared-arch shower doorway molding");
    const baseMolding = scene?.getObjectByName("Bathroom main-room marble base molding");
    const slidingDoor = scene?.getObjectByName("Bathroom pocket sliding shower door");
    const slidingGlass = scene?.getObjectByName("Pocket sliding squared-arch shower glass leaf");
    const doorHangers = [
      scene?.getObjectByName("Concealed pocket shower door hanger 1"),
      scene?.getObjectByName("Concealed pocket shower door hanger 2"),
    ];
    const doorHeadTrack = scene?.getObjectByName("Recessed pocket shower door head track");
    const floorJoints = scene?.getObjectByName("Bathroom floor joint layout");
    const vanityView = api?.views?.vanity;
    const showerFixturesView = api?.views?.showerfixtures;
    const showerBenchView = api?.views?.showerbench;
    const showerFeatures = scene?.getObjectByName("Bathroom shower marble niches and solid prism bench");
    const northNiche = scene?.getObjectByName("Recessed counter-marble shower niche — north");
    const southNiche = scene?.getObjectByName("Recessed counter-marble shower niche — south");
    const showerBench = scene?.getObjectByName("Solid counter-marble elongated rectangular-prism shower bench");
    const showerFixtures = scene?.getObjectByName("Bathroom shower fixture set");
    const northNicheLiner = scene?.getObjectByName("Shower north waterproof liner with niche aperture");
    const southNicheLiner = scene?.getObjectByName("Shower south waterproof liner with niche aperture");
    const showerDrain = scene?.getObjectByName("Shower recessed linear drain body");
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
      && scene?.getObjectByName("Bathroom vanity countertop")?.userData?.sourceAsset
        === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png"
      && scene?.getObjectByName("Counter wall stone backsplash")?.userData?.sourceAsset
        === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png"
      && scene?.getObjectByName("Counter wall stone pier")?.userData?.sourceAsset
        === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png"
      && JSON.stringify(backsplash?.userData?.quarterRound) === JSON.stringify({ corner: "top-right", centerInches: [116, 40], radiusInches: 4, arcStartDegrees: 0, arcEndDegrees: 90 })
      && backsplash?.userData?.physicallyModeled === true
      && hasMappedFinish("Counter wall dark-oak column", 1024, 1536)
      && scene?.getObjectByName("Counter wall dark-oak column")?.userData?.sourceAsset
        === "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png"
      && hasMappedFinish("Floor-standing dark-oak vanity carcass", 1024, 1536)
      && scene?.getObjectByName("Floor-standing dark-oak vanity carcass")?.userData?.floorStanding === true
      && scene?.getObjectByName("Floor-standing dark-oak vanity carcass")?.userData?.sourceAsset
        === "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png"
      && hasMappedFinish("Dark-oak vanity top cap", 1024, 1536)
      && scene?.getObjectByName("Dark-oak vanity top cap")?.userData?.sourceAsset
        === "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png"
      && scene?.getObjectByName("Dark-oak vanity top cap")?.userData?.grainDirection === "vertical"
      && vanityFronts.length === 2
      && vanityFronts.every((front) => (
        front.userData?.grainDirection === "vertical"
        && front.userData?.sharedContinuousVeneerAcrossFronts === true
        && front.userData?.sourceAsset === "assets/textures/bathroom-counter-wall-dark-oak-v2-albedo.png"
        && front.geometry?.userData?.oakUv?.sharedAcrossCabinetFronts === true
      ))
      && JSON.stringify(mirror?.userData?.dimensionsInches) === JSON.stringify([40, 60])
      && JSON.stringify(mirror?.userData?.elevationBoundsInches) === JSON.stringify({ y: [36, 96] })
      && mirror?.userData?.visibleImmediatelyRightOfQuarterRound === true
      && [leftLed, rightLed].every((led) => (
        JSON.stringify(led?.userData?.dimensionsInches) === JSON.stringify([0.3, 60, 0.14])
        && led.userData?.warmEmissive === true
      ))
      && hasMappedPbrFinish(
        "Bathroom main ceiling",
        "Bathroom reference warm mineral architectural wall v3",
        "assets/textures/bathroom-reference-warm-mineral-wall-v3-albedo.png",
        "assets/textures/bathroom-reference-warm-mineral-wall-v3-height.png",
      )
      && hasMappedPbrFinish(
        "Bathroom continuous floor",
        "Bathroom reference warm mineral seamless floor v3",
        "assets/textures/bathroom-reference-warm-mineral-floor-v3-albedo.png",
        "assets/textures/bathroom-reference-warm-mineral-floor-v3-height.png",
      )
      && hasMappedPbrFinish(
        "Counter-marble squared-arch shower doorway molding",
        "Counter wall dark brown-black reference breccia v2",
        "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
        "assets/textures/bathroom-counter-wall-breccia-dark-v2-height.png",
      )
      && hasMappedPbrFinish(
        "Counter-marble shower pocket-wall dry-side wainscot",
        "Counter wall dark brown-black reference breccia v2",
        "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
        "assets/textures/bathroom-counter-wall-breccia-dark-v2-height.png",
      )
      && hasMappedPbrFinish(
        "Bathroom main-room marble base molding",
        "Counter wall dark brown-black reference breccia v2",
        "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png",
        "assets/textures/bathroom-counter-wall-breccia-dark-v2-height.png",
      )
      && doorwayMolding?.userData?.moldingWidthInches === 2.5
      && doorwayMolding?.userData?.moldingDepthInches === 0.875
      && doorwayMolding?.userData?.profiled === true
      && doorwayMolding?.userData?.physicallyProfiled === true
      && doorwayMolding?.geometry?.type === "BufferGeometry"
      && doorwayMolding?.geometry?.parameters?.options === undefined
      && doorwayMolding?.geometry?.userData?.customProfiledBufferGeometry === true
      && doorwayMolding?.geometry?.userData?.trueCove === true
      && doorwayMolding?.userData?.profileType === "ornate stepped and coved architrave"
      && doorwayMolding?.userData?.profilePointsInches?.length === 19
      && Math.max(...doorwayMolding.userData.profilePointsInches.map((point) => point[1])) === 0.875
      && doorwayMolding?.userData?.profileStepCount === 3
      && doorwayMolding?.userData?.coveCount === 1
      && doorwayMolding?.userData?.raisedInnerBead === true
      && doorwayMolding?.userData?.artifactFreeApertureEdge === true
      && doorwayMolding?.userData?.innerClearOpening?.crownTopInches === 83
      && doorwayMolding?.userData?.innerClearOpening?.widthInches === 27.5
      && JSON.stringify(doorwayMolding?.userData?.innerClearOpening?.boundsZInches) === JSON.stringify([35, 62.5])
      && doorwayMolding?.userData?.outerProfile?.widthInches === 32.5
      && JSON.stringify(doorwayMolding?.userData?.planBoundsInches?.z) === JSON.stringify([32.5, 65])
      && JSON.stringify(doorwayMolding?.userData?.centeredWithinRegionInches) === JSON.stringify([32.5, 65])
      && doorwayMolding?.userData?.centerZInches === 48.75
      && doorwayMolding?.userData?.equalBayMarginsInches === 0
      && doorwayMolding?.userData?.outerProfile?.crownTopInches === 85.5
      && doorwayMolding?.userData?.outerProfile?.shoulderRadiusInches === 11.5
      && doorwayMolding?.userData?.noSill === true
      && doorwayMolding?.userData?.sourceAsset === "assets/textures/bathroom-counter-wall-breccia-dark-v2-albedo.png"
      && JSON.stringify(pocketWainscot?.userData?.planBoundsInches) === JSON.stringify({ x: [39.25, 40], z: [0, 32.5] })
      && JSON.stringify(pocketWainscot?.userData?.elevationBoundsInches) === JSON.stringify({ y: [0, 36] })
      && pocketWainscot?.userData?.counterTopAligned === true
      && pocketWainscot?.userData?.drySideOnly === true
      && pocketWainscot?.userData?.physicallyModeled === true
      && pocketWainscot?.userData?.worldScaledUv === true
      && pocketWainscot?.userData?.reachesDoorwayMolding === true
      && pocketWainscot?.userData?.meetsDoorwayMoldingAtZInches === 32.5
      && pocketWainscot?.userData?.doorwayJambExtensionInches === 0
      && pocketWainscot?.userData?.exactPocketMouthButtJoint === true
      && baseMolding?.userData?.heightInches === 4.5
      && baseMolding?.userData?.projectionInches === 0.625
      && Math.abs(baseMolding?.userData?.reliefTileFinishBuildUpInches - 0.56) < 0.02
      && baseMolding?.userData?.runCount === 5
      && baseMolding?.userData?.noEntryThreshold === true
      && baseMolding?.userData?.noShowerThreshold === true
      && baseMolding?.children?.filter((child) => child.userData?.baseMoldingRun === true).length === 5
      && scene?.getObjectByName("Bathroom squared-arch shower doorway separated substrate skins")?.userData?.cavityWidthInches === 3
      && scene?.getObjectByName("Bathroom squared-arch shower doorway separated substrate skins")?.userData?.drySkinNotchedForMarbleWainscotExtension === false
      && scene?.getObjectByName("Bathroom squared-arch shower doorway separated substrate skins")?.userData?.wainscotAbutsCasingAtPocketMouth === true
      && scene?.getObjectByName("Squared-arch shower doorway dry-side substrate skin")?.userData?.notchedForMarbleWainscotExtension === false
      && scene?.getObjectByName("Squared-arch shower doorway dry-side substrate skin")?.userData?.wainscotAbutsCasingAtPocketMouth === true
      && slidingGlass?.geometry?.type === "ExtrudeGeometry"
      && slidingGlass?.userData?.physicallyShapedGlass === true
      && slidingGlass?.userData?.crownTopInches === 83
      && slidingDoor?.userData?.hinged === false
      && slidingDoor?.userData?.travelAxis === "negative Z"
      && JSON.stringify(slidingGlass?.userData?.dimensionsInches) === JSON.stringify([0.375, 82.5, 32])
      && slidingGlass?.material?.transmission === 0.96
      && slidingGlass?.material?.opacity === 0.09
      && slidingGlass?.material?.thickness === 0.018
      && slidingGlass?.material?.ior === 1.5
      && slidingDoor?.userData?.travelInches === 32.25
      && floorJoints?.visible === false
      && floorJoints?.userData?.visibleJointCount === 0
      && wetFinishSystem?.userData?.fieldCount === 4
      && wetFinishSystem?.userData?.wainscotCount === 4
      && wetFinishSystem?.userData?.creamTileCount === 232
      && wetFinishSystem?.userData?.physicalCreamTilePieceCount === 232
      && wetFinishSystem?.userData?.nominalCreamTileGridCellCount === 230
      && wetFinishSystem?.userData?.installedCreamTileModuleCount === 224
      && wetFinishSystem?.userData?.nicheBoundaryClippedModuleCount === 24
      && wetFinishSystem?.userData?.referenceRichCream === true
      && JSON.stringify(wetFinishSystem?.userData?.creamPaletteHex)
        === JSON.stringify(["#b7a274", "#b9a477", "#b5a070", "#baa77a"])
      && wetFinishSystem?.userData?.creamGroutHex === "#927d59"
      && JSON.stringify(wetFinishSystem?.userData?.nicheAperturesInches) === JSON.stringify({
        north: { x: [9.5, 25.5], y: [43, 67] },
        south: { x: [12, 28], y: [43, 67] },
      })
      && wetFinishSystem?.userData?.nicheAperturesUsePhysicalTileClipping === true
      && wetFinishSystem?.userData?.finishBreakYInches === 36
      && wetFinishSystem?.userData?.flatWainscotNoPanelJoints === true
      && wetFinishSystem?.userData?.oldFourFootStonePanelsRemoved === true
      && wetFinishSystem?.userData?.dippedCeramicTilesRemoved === true
      && wetFields.every((field, index) => (
        field?.userData?.fieldId === wetFieldIds[index]
        && field.userData?.finishBreakYInches === 36
        && field.userData?.wainscotCount === 1
      ))
      && wetWainscots.every((wainscot, index) => (
        wainscot?.userData?.fieldId === wetFieldIds[index]
        && wainscot.userData?.finishBreakYInches === 36
        && wainscot.userData?.physicalDepthInches === 0.5
        && wainscot.userData?.flatContinuousSlab === true
        && wainscot.userData?.panelJoints === false
      ))
      && wetTileFields.every((field) => (
        field?.userData?.balancedEndCuts === true
        && field.userData?.orientation === "vertical"
        && JSON.stringify(field.userData?.courseHeightsInches) === JSON.stringify([12, 12, 12, 12, 12])
        && Math.abs(field.userData.columnWidthsInches[0] - field.userData.columnWidthsInches.at(-1)) < 0.0001
      ))
      && doorwayWetFinish?.userData?.marbleSegmentCount === 2
      && doorwayWetFinish?.userData?.creamTileCount === 27
      && doorwayWetFinish?.userData?.groutBackingCount === 1
      && doorwayWetFinish?.userData?.apertureReturnCount === 5
      && doorwayWetFinish?.userData?.clippedAroundClearSquaredArch === true
      && doorwayWetFinish?.userData?.boundaryClippedTileCount === 12
      && doorwayWetFinish?.userData?.physicalBoundaryClipping === true
      && doorwayWetFinish?.userData?.rawSubstrateVisibleAtAperture === false
      && fasciaTiles.length === 27
      && fasciaTiles.every((tile) => (
        tile.geometry?.type === "BufferGeometry"
        && tile.userData?.boundaryClipped === true
        && tile.userData?.physicalClip === true
        && tile.userData?.neverBridgesOpening === true
        && tile.geometry?.userData?.boundaryClipped === true
        && tile.geometry?.userData?.physicalClip === true
        && tile.geometry?.userData?.neverBridgesOpening === true
      ))
      && fasciaGrout?.userData?.doorwayFasciaGroutBacking === true
      && fasciaGrout?.userData?.clippedAroundClearSquaredArch === true
      && fasciaMarble.every((slab) => slab?.userData?.wetDoorwayFasciaWainscot === true)
      && fasciaMarbleReturns.every((returnMesh) => returnMesh?.userData?.finishZone === "lower marble")
      && fasciaCreamReturns.every((returnMesh) => returnMesh?.userData?.finishZone === "upper cream tile edge")
      && fasciaCurvedCreamReturn?.userData?.finishZone === "upper cream tile edge"
      && fasciaCurvedCreamReturn?.userData?.followsSquaredArchProfile === true
      && JSON.stringify(fasciaCurvedCreamReturn?.userData?.elevationBoundsInches) === JSON.stringify({ y: [74, 83] })
      && doorHangers.every((hanger) => (
        JSON.stringify(hanger?.userData?.dimensionsInches) === JSON.stringify([0.18, 0.24, 0.32])
        && hanger.userData?.concealedAboveCrown === true
        && hanger.userData?.recessedBehindDoorwayHead === true
        && hanger.visible === false
      ))
      && doorHeadTrack?.visible === false
      && doorHeadTrack?.userData?.concealedAboveDoorwayCrown === true
      && doorHeadTrack?.userData?.nonVisibleHardware === true
      && mappedWetMarbleMaterials.length > 0
      && mappedWetMarbleMaterials.every((material) => material.map.image?.width > 0)
      && obsoleteShowerPanelArtifact === false
      && scene?.getObjectByName("Bathroom shower rear-half opaque pocket partition")
      && scene?.getObjectByName("Bathroom pocket sliding shower door")
      && !scene?.getObjectByName("Bathroom entry door")
      && !scene?.getObjectByName("Open bathroom entry door leaf")
      && !scene?.getObjectByName("Bathroom door handle")
      && JSON.stringify(api?.bathroom?.root?.userData?.dimensionsInches?.entryOpening)
        === JSON.stringify({ x: 50, width: 32, height: 84, doorInstalled: false })
      && JSON.stringify(api?.bathroom?.root?.userData?.dimensionsInches?.showerWetWallWainscot) === JSON.stringify([0.5, 36])
      && JSON.stringify(api?.bathroom?.root?.userData?.dimensionsInches?.showerFrontMarbleWainscot) === JSON.stringify([0.75, 32.5, 36])
      && JSON.stringify(api?.bathroom?.root?.userData?.dimensionsInches?.showerCreamTile) === JSON.stringify([4, 12, 0.375])
      && api?.bathroom?.root?.userData?.showerFinish?.primaryWetFieldCount === 4
      && api?.bathroom?.root?.userData?.showerFinish?.primaryWainscotCount === 4
      && api?.bathroom?.root?.userData?.showerFinish?.primaryCreamTileCount === 232
      && api?.bathroom?.root?.userData?.showerFinish?.nominalCreamTileGridCellCount === 230
      && api?.bathroom?.root?.userData?.showerFinish?.installedCreamTileModuleCount === 224
      && api?.bathroom?.root?.userData?.showerFinish?.nicheBoundaryClippedModuleCount === 24
      && api?.bathroom?.root?.userData?.showerFinish?.doorwayFasciaIncluded === true
      && JSON.stringify(api?.bathroom?.root?.userData?.dimensionsInches?.showerRecessedNiche) === JSON.stringify([16, 24, 3.5])
      && JSON.stringify(api?.bathroom?.root?.userData?.dimensionsInches?.showerSolidPrismBench) === JSON.stringify([22, 17, 15])
      && showerFeatures?.userData?.nicheCount === 2
      && JSON.stringify(showerFeatures?.userData?.nicheIds) === JSON.stringify(["north", "south"])
      && northNiche?.userData?.physicallyRecessed === true
      && southNiche?.userData?.physicallyRecessed === true
      && JSON.stringify(northNiche?.userData?.outerBoundsInches) === JSON.stringify({ x: [9.5, 25.5], y: [43, 67] })
      && JSON.stringify(southNiche?.userData?.outerBoundsInches) === JSON.stringify({ x: [12, 28], y: [43, 67] })
      && [northNiche, southNiche].every((niche) => (
        JSON.stringify(niche.userData?.dimensionsInches) === JSON.stringify([16, 24, 3.5])
        && niche.userData?.shelfYInches === 55
        && niche.userData?.compartmentCount === 2
        && niche.userData?.counterMarbleLined === true
        && niche.userData?.worldScaledUv === true
      ))
      && JSON.stringify(showerBench?.userData?.dimensionsInches) === JSON.stringify([22, 17, 15])
      && JSON.stringify(showerBench?.userData?.planBoundsInches) === JSON.stringify({ x: [6.5, 28.5], z: [0.65, 15.65] })
      && JSON.stringify(showerBench?.userData?.elevationBoundsInches) === JSON.stringify({ y: [0, 17] })
      && showerBench?.userData?.geometryType === "solid rectangular prism"
      && showerBench?.userData?.elongatedCube === true
      && showerBench?.userData?.pedestalOrBenchShape === false
      && showerBench?.userData?.solidMarble === true
      && showerFixtures?.userData?.wall === "south doorway-side fixture wall"
      && showerFixtures?.userData?.wallStationZInches === 65
      && showerFixtures?.userData?.riserAndControlXInches === 9.5
      && showerFixtures?.userData?.rainHeadCenterXInches === 20
      && showerFixtures?.userData?.fixtureRailBesideNiche === true
      && showerFixtures?.userData?.rainHeadCenteredOverShower === true
      && [northNicheLiner, southNicheLiner].every((liner) => (
        liner?.userData?.physicallyNotchedForNiche === true
        && liner.userData?.segmentCount === 4
      ))
      && showerDrain?.userData?.stationZInches === 20
      && showerDrain?.userData?.clearOfNorthBench === true
      && showerFixturesView?.position?.distanceTo(new showerFixturesView.position.constructor(-3.708, 5.17, -0.15)) < 0.0001
      && showerFixturesView?.target?.distanceTo(new showerFixturesView.target.constructor(-3.708, 5.28, 2.632)) < 0.0001
      && showerFixturesView?.fov === 82
      && showerFixturesView?.referenceElevation === true
      && showerBenchView?.position?.distanceTo(new showerBenchView.position.constructor(-3.9, 3.75, 2.142)) < 0.0001
      && showerBenchView?.target?.distanceTo(new showerBenchView.target.constructor(-3.9, 3, -2.542)) < 0.0001
      && showerBenchView?.fov === 82
      && showerBenchView?.referenceElevation === true
      && api?.bathroom?.root?.userData?.relationships?.showerFrontMarbleWainscotReachesDoorwayMolding === true
      && api?.bathroom?.root?.userData?.vanityElevationCutaway === (expectedView === "vanity")
      && (expectedView !== "vanity" || (
        vanityView?.referenceElevation === true
        && vanityView?.fov === 61
        && vanityView.position?.x === 1.667
        && vanityView.position?.y === 4
        && vanityView.position?.z === 7.458
        && vanityView.target?.x === 1.667
        && vanityView.target?.y === 4
        && vanityView.target?.z === -2.712
      ))
      && api?.camera?.position?.distanceTo(api?.views?.[expectedView]?.position) < 0.01;
  }, view, { timeout: 90_000 });
  await page.waitForTimeout(750);

  const framingAudit = await page.evaluate(({ expectedView, expectedWidth, expectedHeight }) => {
    const api = window.__BATHROOM__;
    const root = (api?.bathroom || api)?.root;
    const assert = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    if (expectedView === "showerdoor") {
      const molding = root?.getObjectByName("Counter-marble squared-arch shower doorway molding");
      const wainscot = root?.getObjectByName("Counter-marble shower pocket-wall dry-side wainscot");
      const baseMolding = root?.getObjectByName("Bathroom main-room marble base molding");
      const glassLeaf = root?.getObjectByName("Pocket sliding squared-arch shower glass leaf");
      const wetFinishSystem = root?.getObjectByName("Bathroom two-zone shower wet-wall finish system");
      const doorwayWetFinish = root?.getObjectByName("Two-zone wet finish — squared-arch doorway fascia");
      assert(!root?.getObjectByName("Bathroom entry door"), "Door capture unexpectedly includes the removed bathroom entry door.");
      assert(!root?.getObjectByName("Open bathroom entry door leaf") && !root?.getObjectByName("Bathroom door handle"), "Door capture unexpectedly includes removed entry-door hardware.");
      assert(molding?.visible !== false && glassLeaf?.visible !== false, "Door capture hides the squared-arch casing or glass leaf.");
      assert(wainscot?.visible !== false, "Door capture hides the closed pocket-wall marble wainscot.");
      assert(baseMolding?.visible !== false, "Door capture hides the main-room marble base molding.");
      assert(wetFinishSystem?.visible !== false && doorwayWetFinish?.visible !== false, "Door capture hides the two-zone wet finish or doorway fascia.");
      assert(root.getObjectByName("Bathroom shower rear-half opaque pocket partition")?.visible !== false, "Door capture hides the opaque receiving wall.");
      assert(root.getObjectByName("Bathroom vanity countertop")?.visible !== false, "Door capture hides the counter used as the marble-finish reference.");
      return {
        requestedViewport: [expectedWidth, expectedHeight],
        entryOpening: "unobstructed 32 by 84 inches",
        moldingProfile: molding.userData?.outerProfile,
        moldingPlanBounds: molding.userData?.planBoundsInches,
        centeredWithinRegion: molding.userData?.centeredWithinRegionInches,
        moldingCenterZInches: molding.userData?.centerZInches,
        equalBayMarginsInches: molding.userData?.equalBayMarginsInches,
        moldingDepthInches: molding.userData?.moldingDepthInches,
        moldingCrossSection: {
          profileType: molding.userData?.profileType,
          pointCount: molding.userData?.profilePointsInches?.length,
          maxProjectionInches: Math.max(...(molding.userData?.profilePointsInches || []).map((point) => point[1])),
          stepCount: molding.userData?.profileStepCount,
          coveCount: molding.userData?.coveCount,
          raisedInnerBead: molding.userData?.raisedInnerBead,
        },
        wetFinish: {
          finishBreakYInches: wetFinishSystem.userData?.finishBreakYInches,
          primaryWainscotCount: wetFinishSystem.userData?.wainscotCount,
          primaryCreamTileCount: wetFinishSystem.userData?.creamTileCount,
          doorwayMarbleSegmentCount: doorwayWetFinish.userData?.marbleSegmentCount,
          doorwayCreamTileCount: doorwayWetFinish.userData?.creamTileCount,
          doorwayBoundaryClippedTileCount: doorwayWetFinish.userData?.boundaryClippedTileCount,
          doorwayGroutBackingCount: doorwayWetFinish.userData?.groutBackingCount,
          doorwayApertureReturnCount: doorwayWetFinish.userData?.apertureReturnCount,
          clippedAroundClearSquaredArch: doorwayWetFinish.userData?.clippedAroundClearSquaredArch,
          physicalBoundaryClipping: doorwayWetFinish.userData?.physicalBoundaryClipping,
          rawSubstrateVisibleAtAperture: doorwayWetFinish.userData?.rawSubstrateVisibleAtAperture,
        },
        wainscotBounds: {
          plan: wainscot.userData?.planBoundsInches,
          elevation: wainscot.userData?.elevationBoundsInches,
          reachesDoorwayMolding: wainscot.userData?.reachesDoorwayMolding,
          meetsDoorwayMoldingAtZInches: wainscot.userData?.meetsDoorwayMoldingAtZInches,
          doorwayJambExtensionInches: wainscot.userData?.doorwayJambExtensionInches,
        },
        baseMolding: {
          heightInches: baseMolding.userData?.heightInches,
          projectionInches: baseMolding.userData?.projectionInches,
          runCount: baseMolding.userData?.runCount,
        },
        glassProfile: {
          edgeTopInches: glassLeaf.userData?.edgeTopInches,
          crownTopInches: glassLeaf.userData?.crownTopInches,
          shoulderRadiusInches: glassLeaf.userData?.shoulderRadiusInches,
        },
      };
    }
    if (expectedView === "showerfixtures" || expectedView === "showerbench") {
      const proofView = api?.views?.[expectedView];
      const Vector3 = proofView.position.constructor;
      const proofCamera = api.camera.clone();
      proofCamera.position.copy(proofView.position);
      proofCamera.up.set(0, 1, 0);
      proofCamera.aspect = expectedWidth / expectedHeight;
      proofCamera.fov = proofView.fov;
      proofCamera.lookAt(proofView.target);
      proofCamera.updateProjectionMatrix();
      proofCamera.updateMatrixWorld(true);
      const projectRoomInches = ([x, y, z]) => {
        const point = new Vector3((x - 64.5) / 12, y / 12, (z - 32.5) / 12).project(proofCamera);
        return [point.x, point.y, point.z];
      };
      const roomPoints = expectedView === "showerfixtures"
        ? {
            nicheLowerLeft: [12, 43, 64.34],
            nicheUpperRight: [28, 67, 64.34],
            rainHeadTop: [20, 90, 64.2],
            controlAndHoseBottom: [9.5, 36, 64.2],
          }
        : {
            nicheLowerLeft: [9.5, 43, 0.66],
            nicheUpperRight: [25.5, 67, 0.66],
            benchFloorLeft: [6.5, 0, 15.65],
            benchTopRight: [28.5, 17, 15.65],
            drainClearance: [20, 0.5, 20],
          };
      const projectedPoints = Object.fromEntries(
        Object.entries(roomPoints).map(([name, point]) => [name, projectRoomInches(point)]),
      );
      Object.entries(projectedPoints).forEach(([name, ndc]) => {
        assert(
          Math.abs(ndc[0]) < 1.01
          && Math.abs(ndc[1]) < 1.01
          && ndc[2] > -1
          && ndc[2] < 1,
          `${expectedView} proof point ${name} is outside the requested portrait frame: ${JSON.stringify(ndc)}.`,
        );
      });
      const primarySystem = root.getObjectByName("Bathroom two-zone shower wet-wall finish system");
      const featureGroup = root.getObjectByName("Bathroom shower marble niches and solid prism bench");
      const niche = root.getObjectByName(
        expectedView === "showerfixtures"
          ? "Recessed counter-marble shower niche — south"
          : "Recessed counter-marble shower niche — north",
      );
      const bench = root.getObjectByName("Solid counter-marble elongated rectangular-prism shower bench");
      const fixtures = root.getObjectByName("Bathroom shower fixture set");
      assert(primarySystem?.visible !== false && featureGroup?.visible !== false && niche?.visible !== false, `${expectedView} hides its wet finish or recessed niche.`);
      if (expectedView === "showerfixtures") {
        assert(fixtures?.visible !== false, "Fixture proof view hides the doorway-side shower fixture group.");
      } else {
        assert(bench?.visible !== false, "Bench proof view hides the north-wall solid-prism bench.");
      }
      return {
        requestedViewport: [expectedWidth, expectedHeight],
        view: expectedView,
        camera: {
          position: proofView.position.toArray(),
          target: proofView.target.toArray(),
          fov: proofView.fov,
        },
        projectedPoints,
        richCreamPaletteHex: primarySystem.userData?.creamPaletteHex,
        tileSchedule: {
          physicalPieces: primarySystem.userData?.creamTileCount,
          installedModules: primarySystem.userData?.installedCreamTileModuleCount,
          nominalGridCells: primarySystem.userData?.nominalCreamTileGridCellCount,
          clippedModules: primarySystem.userData?.nicheBoundaryClippedModuleCount,
        },
        niche: niche.userData,
        bench: expectedView === "showerbench" ? bench.userData : undefined,
        fixtures: expectedView === "showerfixtures" ? fixtures.userData : undefined,
      };
    }
    if (expectedView !== "vanity") return null;
    const vanityView = api?.views?.vanity;
    assert(root?.userData?.vanityElevationCutaway === true, "Vanity capture is missing its reference-elevation cutaway.");
    const hiddenNames = [
      "Bathroom east wall",
      "Bathroom south wall west of entry",
      "Bathroom south wall east of entry",
      "Bathroom southeast recess return",
      "Bathroom southeast recess wall",
      "Bathroom entry lintel",
      "Bathroom toilet",
    ];
    hiddenNames.forEach((name) => {
      assert(root.getObjectByName(name)?.visible === false, `Vanity capture leaves foreground occluder visible: ${name}.`);
    });
    const dryReliefFields = [];
    const planCutawayObjects = [];
    root.traverse((object) => {
      if (object.name?.startsWith("Bathroom tile field — ")) dryReliefFields.push(object);
      if (object.userData?.planCutaway) planCutawayObjects.push(object);
    });
    assert(dryReliefFields.length === 5 && dryReliefFields.every((object) => object.visible === false), "Vanity capture leaves a dry relief field visible.");
    assert(planCutawayObjects.length > 0 && planCutawayObjects.every((object) => object.visible === false), "Vanity capture leaves a plan-cutaway object visible.");

    const camera = api.camera.clone();
    camera.position.copy(vanityView.position);
    camera.up.set(0, 1, 0);
    camera.aspect = 600 / 800;
    camera.fov = vanityView.fov;
    camera.lookAt(vanityView.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const Vector3 = vanityView.position.constructor;
    const project = ([x, y, z]) => {
      const point = new Vector3((x - 64.5) / 12, y / 12, (z - 32.5) / 12).project(camera);
      return {
        ndc: [point.x, point.y, point.z],
        pixel: [(point.x + 1) * 300, (1 - point.y) * 400],
      };
    };
    const points = Object.fromEntries(Object.entries({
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
    }).map(([name, point]) => [name, project(point)]));
    ["floorLeft", "floorRight", "ceilingLeft", "ceilingRight"].forEach((name) => {
      const { ndc, pixel } = points[name];
      assert(Math.abs(ndc[0]) < 0.97 && Math.abs(ndc[1]) < 0.68 && ndc[2] > -1 && ndc[2] < 1, `${name} falls outside the canonical 600x800 vanity projection.`);
      assert(pixel[0] >= 8 && pixel[0] <= 592 && pixel[1] >= 120 && pixel[1] <= 680, `${name} loses the required floor/ceiling or side reveal.`);
    });
    ["counterBackLowerLeft", "counterBackLowerRight", "counterBackUpperLeft", "counterBackUpperRight"].forEach((name) => {
      assert(Math.abs(points[name].ndc[0]) < 0.97 && Math.abs(points[name].ndc[1]) < 1, `The full 89-inch counter datum is cropped at ${name}.`);
    });
    const bandCenters = ["glassBandCenter", "oakBandCenter", "mirrorBandCenter"].map((name) => points[name].ndc[0]);
    assert(bandCenters.every((x) => Math.abs(x) < 0.75) && bandCenters[0] < bandCenters[1] && bandCenters[1] < bandCenters[2], "The glass, oak, and mirror bands are not all visible and ordered.");
    if (expectedWidth === 600 && expectedHeight === 800) {
      assert(Math.abs(api.camera.aspect - 0.75) < 0.0001, `Canonical vanity capture camera aspect is ${api.camera.aspect}, not 0.75.`);
    }
    return {
      canonicalViewport: [600, 800],
      requestedViewport: [expectedWidth, expectedHeight],
      camera: {
        position: vanityView.position.toArray(),
        target: vanityView.target.toArray(),
        fov: vanityView.fov,
      },
      points,
    };
  }, { expectedView: view, expectedWidth: width, expectedHeight: height });

  const pixelAudit = await page.evaluate(() => {
    const api = window.__BATHROOM__;
    const renderer = api?.renderer;
    if (!renderer || !api.scene || !api.camera) {
      throw new Error("Bathroom render API is incomplete.");
    }
    renderer.render(api.scene, api.camera);
    const gl = renderer.getContext();
    const drawingWidth = gl.drawingBufferWidth;
    const drawingHeight = gl.drawingBufferHeight;
    const pixels = new Uint8Array(drawingWidth * drawingHeight * 4);
    gl.readPixels(0, 0, drawingWidth, drawingHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    const pixelCount = drawingWidth * drawingHeight;
    const stride = Math.max(1, Math.floor(pixelCount / 60000));
    let samples = 0;
    let mean = 0;
    let m2 = 0;
    let minLuma = 255;
    let maxLuma = 0;
    let opaque = 0;
    const buckets = new Set();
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
      buckets.add(`${red >> 4},${green >> 4},${blue >> 4}`);
    }
    return {
      drawingWidth,
      drawingHeight,
      samples,
      opaqueRatio: opaque / samples,
      lumaRange: maxLuma - minLuma,
      lumaStdDev: Math.sqrt(m2 / Math.max(1, samples - 1)),
      colorBuckets: buckets.size,
    };
  });

  if (pixelAudit.drawingWidth !== width || pixelAudit.drawingHeight !== height) {
    throw new Error(`Unexpected drawing buffer ${pixelAudit.drawingWidth}x${pixelAudit.drawingHeight}.`);
  }
  if (
    pixelAudit.opaqueRatio < 0.95
    || pixelAudit.lumaRange < 18
    || pixelAudit.lumaStdDev < 3
    || pixelAudit.colorBuckets < 12
  ) {
    throw new Error(`Bathroom render failed pixel sanity: ${JSON.stringify(pixelAudit)}`);
  }
  if (browserErrors.length) {
    throw new Error(`Bathroom browser errors:
${browserErrors.join("\n")}`);
  }

  await page.locator("#scene").screenshot({ path: output, type: "png", timeout: 120_000 });
  process.stdout.write(`${output}\n`);
  if (framingAudit) process.stdout.write(`view framing: ${JSON.stringify(framingAudit)}\n`);
  process.stdout.write(`pixel sanity: ${JSON.stringify(pixelAudit)}\n`);
} finally {
  await browser.close();
}
