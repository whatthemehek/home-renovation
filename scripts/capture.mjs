import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const baseUrl = process.env.KITCHEN_URL || "http://127.0.0.1:4317";
const view = process.argv[2] || "hero";
const width = Number(process.argv[3] || 1600);
const height = Number(process.argv[4] || 1000);
const time = process.argv[5] === "evening" ? "evening" : "daylight";
const includeInterface = view === "ui";
const outputDir = resolve("renders");
const output = resolve(outputDir, `kitchen-${view}-${time}-${width}x${height}.png`);
const url = includeInterface
  ? `${baseUrl}/?time=${time}`
  : `${baseUrl}/?capture=${encodeURIComponent(view)}&time=${time}`;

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
  colorScheme: "dark",
});

page.on("console", (message) => {
  const type = message.type();
  if (type === "error" || type === "warning") {
    process.stderr.write(`[browser:${type}] ${message.text()}\n`);
  }
});
page.on("pageerror", (error) => {
  process.stderr.write(`[browser:pageerror] ${error.stack || error.message}\n`);
});

try {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForFunction(() => window.__SCENE_READY__ === true, null, {
    timeout: 90_000,
  });
  await page.waitForTimeout(750);
  if (!includeInterface && view !== "plan" && view !== "fullplan") {
    const dataUrl = await page.evaluate(() => document.querySelector("#scene").toDataURL("image/png"));
    const encoded = dataUrl.slice(dataUrl.indexOf(",") + 1);
    await writeFile(output, Buffer.from(encoded, "base64"));
  } else {
    await page.screenshot({ path: output, type: "png", timeout: 120_000 });
  }
  process.stdout.write(`${output}\n`);
} finally {
  await browser.close();
}
