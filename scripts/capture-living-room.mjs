import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const viewAliases = new Map([
  ["hero", "hero"],
  ["fireplace", "fireplace"],
  ["fireplaceangle", "fireplaceangle"],
  ["fireplaceangleeast", "fireplaceangleeast"],
  ["westbookcase", "westbookcase"],
  ["westbookcaseangle", "westbookcaseangle"],
  ["westbookcasedetail", "westbookcasedetail"],
  ["westbookcasebase", "westbookcasebase"],
  ["window", "window"],
  ["doors", "doors"],
  ["opening", "opening"],
  ["kitchen", "opening"],
  ["plan", "plan"],
]);
const baseUrl = process.env.LIVING_ROOM_URL || "http://127.0.0.1:4317";
const requestedView = (process.argv[2] || "hero").toLowerCase();
const view = viewAliases.get(requestedView);
const width = Number(process.argv[3] || 1600);
const height = Number(process.argv[4] || 1000);
const time = (process.argv[5] || "daylight").toLowerCase();
const requestedBookcaseFinish = (process.argv[6] || "").toLowerCase();
const bookcaseFinishIds = new Set(["burl-open", "grey-brass", "brass-burl-open"]);

if (!view) {
  throw new Error(`Unknown living-room view "${requestedView}". Use: ${[...viewAliases.keys()].join(", ")}`);
}
if (!Number.isInteger(width) || !Number.isInteger(height) || width < 320 || height < 240) {
  throw new Error("Living-room capture dimensions must be integer pixels of at least 320 by 240.");
}
if (!new Set(["daylight", "evening"]).has(time)) {
  throw new Error('Living-room capture time must be "daylight" or "evening".');
}
if (requestedBookcaseFinish && !bookcaseFinishIds.has(requestedBookcaseFinish)) {
  throw new Error(`Unknown bookcase finish "${requestedBookcaseFinish}". Use: ${[...bookcaseFinishIds].join(", ")}`);
}
if (process.argv.length > 7) {
  throw new Error("Living-room capture accepts only: view, width, height, time, bookcase-finish.");
}

function livingRoomPageUrl(value) {
  const url = new URL(value);
  url.pathname = "/living-room/";
  url.search = "";
  url.searchParams.set("capture", view);
  url.searchParams.set("time", time);
  if (requestedBookcaseFinish) url.searchParams.set("bookcase", requestedBookcaseFinish);
  return url.href;
}

const outputDir = resolve("renders");
const bookcaseFinishSuffix = requestedBookcaseFinish ? `-${requestedBookcaseFinish}` : "";
const output = resolve(outputDir, `living-room-${view}${bookcaseFinishSuffix}-${time}-${width}x${height}.png`);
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
  colorScheme: time === "evening" ? "dark" : "light",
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

try {
  await page.goto(livingRoomPageUrl(baseUrl), {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForFunction((expectedBookcaseFinish) => {
    const api = window.__LIVING_ROOM__;
    return window.__SCENE_READY__ === true
      && api?.scene?.isScene
      && api?.camera?.isCamera
      && api?.views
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
      && api?.room?.materials?.builtInHorizontal?.map?.userData?.loaded === true
      && api.room.materials.builtInHorizontal.map.image?.complete === true
      && api.room.materials.builtInHorizontal.map.image?.naturalWidth === 1254
      && api.room.materials.builtInHorizontal.map.image?.naturalHeight === 1254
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
      && api.room.materials.fireplacePatinatedBrass.metalnessMap?.userData?.loaded === true
      && api.room.materials.fireplacePatinatedBrass.metalnessMap.image?.complete === true
      && api?.bookcaseFinish === expectedBookcaseFinish
      && typeof api.applyView === "function";
  }, requestedBookcaseFinish || "burl-open", { timeout: 90_000 });
  await page.evaluate((normalizedView) => {
    const api = window.__LIVING_ROOM__;
    const runtimeView = api.views[normalizedView]
      ? normalizedView
      : normalizedView === "opening" && api.views.kitchen
        ? "kitchen"
        : null;
    if (!runtimeView) throw new Error(`Living-room runtime is missing view: ${normalizedView}`);
    api.applyView(runtimeView, true);
    api.renderOnce();
  }, view);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__LIVING_ROOM__.renderOnce());
  await page.waitForTimeout(100);

  if (failedRequests.length) {
    throw new Error(`Living-room request failures:\n${failedRequests.join("\n")}`);
  }
  if (browserErrors.length) {
    throw new Error(`Living-room browser errors:\n${browserErrors.join("\n")}`);
  }
  await page.locator("#scene").screenshot({ path: output, type: "png", timeout: 120_000 });
  process.stdout.write(`${output}\n`);
} finally {
  await browser.close();
}
