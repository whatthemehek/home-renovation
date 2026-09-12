import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const dimensions = Object.freeze({
  roomWidth: 129,
  mainDepth: 65,
  toiletPocketDepth: 19,
  overallDepth: 84,
  ceilingHeight: 96,
  showerWidth: 40,
  showerDepth: 65,
  windowWidth: 24,
  wallAfterWindow: 65,
  toiletPocketWidth: 36,
  toiletCenterX: 111,
  toiletCenterZ: 73,
});

if (
  dimensions.showerWidth + dimensions.windowWidth + dimensions.wallAfterWindow
    !== dimensions.roomWidth
  || dimensions.mainDepth + dimensions.toiletPocketDepth !== dimensions.overallDepth
) {
  throw new Error("Bathroom measurement chain is internally inconsistent.");
}

const outputDirectory = resolve("renders");
const outputPath = resolve(outputDirectory, "bathroom-measured-overhead-1800x1350.svg");
const pngPath = resolve(outputDirectory, "bathroom-measured-overhead-1800x1350.png");
await mkdir(outputDirectory, { recursive: true });

const scale = 8.3;
const planX = 300;
const planY = 250;
const pxX = (inches) => planX + inches * scale;
const pxY = (inches) => planY + inches * scale;
const mainBottom = pxY(dimensions.mainDepth);
const pocketLeft = pxX(dimensions.roomWidth - dimensions.toiletPocketWidth);

const dimensionLine = ({ x1, y1, x2, y2, label, labelX, labelY, rotate = 0 }) => `
  <g class="dimension">
    <path d="M ${x1} ${y1} L ${x2} ${y2}" marker-start="url(#arrow)" marker-end="url(#arrow)" />
    <text x="${labelX}" y="${labelY}" transform="rotate(${rotate} ${labelX} ${labelY})">${label}</text>
  </g>`;

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1350" viewBox="0 0 1800 1350">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2eee7"/><stop offset="1" stop-color="#ded7cc"/></linearGradient>
    <linearGradient id="marble" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#362923"/><stop offset=".38" stop-color="#725b50"/><stop offset=".55" stop-color="#d6cec1"/><stop offset=".72" stop-color="#493831"/><stop offset="1" stop-color="#211b18"/></linearGradient>
    <pattern id="glassBlocks" width="54" height="28" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="50" height="24" rx="4" fill="#c9e1df" fill-opacity=".78" stroke="#54726f" stroke-width="1.5"/><path d="M 8 14 Q 18 6 28 14 T 48 14" fill="none" stroke="#f9ffff" stroke-opacity=".75" stroke-width="2"/></pattern>
    <pattern id="stone" width="100" height="75" patternUnits="userSpaceOnUse"><rect width="100" height="75" fill="#d9dad6"/><path d="M -10 60 C 20 15 55 85 110 20" fill="none" stroke="#a9a7a0" stroke-width="4"/><path d="M -15 18 C 35 52 62 1 115 44" fill="none" stroke="#eeeae2" stroke-width="7"/></pattern>
    <pattern id="oak" width="32" height="80" patternUnits="userSpaceOnUse"><rect width="32" height="80" fill="#49342b"/><path d="M 8 0 C 17 20 1 40 12 80 M 23 0 C 12 23 31 53 20 80" fill="none" stroke="#765548" stroke-width="2" opacity=".65"/></pattern>
    <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M 0 4 L 8 0 L 8 8 Z" fill="#242321"/></marker>
    <style>
      text{font-family:Inter,Helvetica,Arial,sans-serif;fill:#242321}.title{font-size:42px;font-weight:620;letter-spacing:.08em}.subtitle{font-size:18px;letter-spacing:.16em;fill:#69635c}.wall{fill:none;stroke:#242321;stroke-width:12;stroke-linejoin:miter}.thin-wall{fill:none;stroke:#242321;stroke-width:5}.zone-label{font-size:18px;font-weight:650;letter-spacing:.08em;text-anchor:middle}.zone-note{font-size:14px;letter-spacing:.08em;text-anchor:middle;fill:#5e5851}.dimension path{fill:none;stroke:#242321;stroke-width:2}.dimension text{font-size:22px;font-weight:700;text-anchor:middle;paint-order:stroke;stroke:#eee9e1;stroke-width:8px;stroke-linejoin:round}.extension{stroke:#77716a;stroke-width:1.5;stroke-dasharray:7 7}.datum{font-size:15px;letter-spacing:.1em;fill:#6f6961}.badge-value{font-size:38px;font-weight:700;fill:#f5f0e9;text-anchor:middle}.badge-label{font-size:13px;letter-spacing:.18em;fill:#cfc7bc;text-anchor:middle}
    </style>
  </defs>
  <rect width="1800" height="1350" fill="url(#paper)"/>
  <text x="110" y="78" class="title">MEASURED BATHROOM OVERHEAD</text>
  <text x="112" y="116" class="subtitle">MODEL-DRIVEN PLAN · SUPPLIED DIMENSIONS</text>
  <g aria-label="96 inch ceiling height"><rect x="1450" y="55" width="240" height="104" rx="8" fill="#242321"/><text x="1570" y="105" class="badge-value">96″</text><text x="1570" y="137" class="badge-label">CEILING HEIGHT</text></g>

  <path class="extension" d="M ${pxX(0)} ${planY} L ${pxX(0)} 132 M ${pxX(40)} ${planY} L ${pxX(40)} 188 M ${pxX(64)} ${planY} L ${pxX(64)} 188 M ${pxX(129)} ${planY} L ${pxX(129)} 132"/>
  ${dimensionLine({ x1: pxX(0), y1: 205, x2: pxX(40), y2: 205, label: "40″ SHOWER", labelX: (pxX(0) + pxX(40)) / 2, labelY: 191 })}
  ${dimensionLine({ x1: pxX(40), y1: 205, x2: pxX(64), y2: 205, label: "24″ WINDOW", labelX: (pxX(40) + pxX(64)) / 2, labelY: 191 })}
  ${dimensionLine({ x1: pxX(64), y1: 205, x2: pxX(129), y2: 205, label: "65″ WALL", labelX: (pxX(64) + pxX(129)) / 2, labelY: 191 })}
  ${dimensionLine({ x1: pxX(0), y1: 145, x2: pxX(129), y2: 145, label: "129″ OVERALL WIDTH", labelX: (pxX(0) + pxX(129)) / 2, labelY: 137 })}

  <path d="M ${pxX(0)} ${pxY(0)} H ${pxX(129)} V ${pxY(84)} H ${pocketLeft} V ${pxY(65)} H ${pxX(0)} Z" fill="#c9c0b3" fill-opacity=".42"/>
  <rect x="${pxX(0)}" y="${pxY(0)}" width="${40 * scale}" height="${65 * scale}" fill="url(#stone)" opacity=".93"/>
  <rect x="${pxX(40)}" y="${pxY(0)}" width="${24 * scale}" height="18" fill="url(#glassBlocks)"/>
  <rect x="${pxX(64)}" y="${pxY(0)}" width="${24 * scale}" height="10" fill="url(#oak)"/>
  <rect x="${pxX(40)}" y="${pxY(0) + 18}" width="${89 * scale}" height="${18 * scale - 18}" fill="url(#marble)" opacity=".9" stroke="#171412" stroke-width="2"/>
  <text x="${(pxX(40) + pxX(129)) / 2}" y="${pxY(10)}" class="zone-label" fill="#f7f2eb">89″ EXTENDED STONE COUNTER</text>

  <rect x="${pxX(40) - 4.5 * scale}" y="${pxY(0)}" width="${4.5 * scale}" height="${32.5 * scale}" fill="#d9d2c8" stroke="#242321" stroke-width="3"/>
  <line x1="${pxX(40) - 2.25 * scale}" y1="${pxY(32.75)}" x2="${pxX(40) - 2.25 * scale}" y2="${pxY(64.75)}" stroke="#537a7b" stroke-width="7"/>
  <path d="M ${pxX(40) - 2.25 * scale} ${pxY(48.75)} L ${pxX(40) - 2.25 * scale} ${pxY(16.5)}" stroke="#537a7b" stroke-width="3" stroke-dasharray="10 8" marker-end="url(#arrow)"/>
  <text x="${pxX(20)}" y="${pxY(29)}" class="zone-label">40″ × 65″ SHOWER</text>
  <text x="${pxX(20)}" y="${pxY(33)}" class="zone-note">32.5″ POCKET + 32.5″ DOOR / MOLDING</text>

  <rect x="${pxX(64)}" y="${pxY(0) + 18}" width="${24 * scale}" height="${18 * scale - 18}" fill="url(#marble)" stroke="#171412" stroke-width="2"/>
  <rect x="${pxX(88)}" y="${pxY(0) + 18}" width="${41 * scale}" height="${17 * scale - 18}" fill="url(#oak)" stroke="#171412" stroke-width="2"/>
  <ellipse cx="${pxX(108.5)}" cy="${pxY(10.5)}" rx="63" ry="38" fill="#e9e4dc" stroke="#3b3935" stroke-width="3"/>
  <text x="${pxX(52)}" y="${pxY(24)}" class="zone-label">GLASS BLOCKS</text>
  <text x="${pxX(76)}" y="${pxY(24)}" class="zone-label" fill="#f7f2eb">STONE PIER</text>
  <text x="${pxX(108.5)}" y="${pxY(24)}" class="zone-label" fill="#f7f2eb">VANITY / MIRROR</text>

  <rect x="${pocketLeft}" y="${mainBottom}" width="${36 * scale}" height="${19 * scale}" fill="#bdb3a5" fill-opacity=".58"/>
  <ellipse cx="${pxX(dimensions.toiletCenterX)}" cy="${pxY(dimensions.toiletCenterZ)}" rx="70" ry="105" fill="#eeeae3" stroke="#3a3834" stroke-width="4"/>
  <text x="${pxX(111)}" y="${pxY(78.5)}" class="zone-label">TOILET POCKET</text>
  <text x="${pxX(111)}" y="${pxY(81)}" class="zone-note">36″ × 19″ EXTENSION</text>

  <path class="wall" d="M ${pxX(0)} ${pxY(0)} H ${pxX(40)} M ${pxX(64)} ${pxY(0)} H ${pxX(129)} V ${pxY(84)} H ${pocketLeft} V ${pxY(65)} H ${pxX(82)} M ${pxX(50)} ${pxY(65)} H ${pxX(0)} V ${pxY(0)}"/>
  <path class="thin-wall" d="M ${pxX(40)} ${pxY(0)} H ${pxX(64)}" opacity=".55"/>
  <path class="extension" d="M ${pxX(50)} ${pxY(65)} V ${pxY(69)} M ${pxX(82)} ${pxY(65)} V ${pxY(69)}"/>
  <text x="${pxX(66)}" y="${pxY(68.2)}" class="zone-label">32″ OPEN ENTRY</text>

  <path class="extension" d="M ${pxX(0)} ${pxY(0)} L 205 ${pxY(0)} M ${pxX(0)} ${pxY(65)} L 205 ${pxY(65)} M ${pxX(129)} ${pxY(0)} L 1470 ${pxY(0)} M ${pxX(129)} ${pxY(65)} L 1470 ${pxY(65)} M ${pxX(129)} ${pxY(84)} L 1470 ${pxY(84)}"/>
  ${dimensionLine({ x1: 235, y1: pxY(0), x2: 235, y2: pxY(65), label: "65″ SHOWER LONG WALL / MAIN DEPTH", labelX: 210, labelY: (pxY(0) + pxY(65)) / 2, rotate: -90 })}
  ${dimensionLine({ x1: 1435, y1: pxY(0), x2: 1435, y2: pxY(65), label: "65″ MAIN", labelX: 1463, labelY: (pxY(0) + pxY(65)) / 2, rotate: 90 })}
  ${dimensionLine({ x1: 1435, y1: pxY(65), x2: 1435, y2: pxY(84), label: "+ 19″ POCKET", labelX: 1463, labelY: (pxY(65) + pxY(84)) / 2, rotate: 90 })}
  ${dimensionLine({ x1: 1520, y1: pxY(0), x2: 1520, y2: pxY(84), label: "84″ MAX DEPTH", labelX: 1550, labelY: (pxY(0) + pxY(84)) / 2, rotate: 90 })}

  <g transform="translate(300 1150)"><text x="0" y="0" class="datum">MEASURED DATUM</text><text x="0" y="34" style="font-size:20px;font-weight:650">40″ + 24″ + 65″ = 129″</text><text x="0" y="68" style="font-size:18px;fill:#5e5851">Main depth 65″; retained toilet projection adds 19″ for an 84″ maximum depth.</text><text x="0" y="98" style="font-size:16px;fill:#746d65">The shower door and molding occupy the full 32.5″ front half of the 65″ wall.</text></g>
</svg>`;

await writeFile(outputPath, svg, "utf8");
const browser = await chromium.launch({
  headless: true,
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1800, height: 1350 },
    deviceScaleFactor: 1,
  });
  await page.goto(pathToFileURL(outputPath).href, { waitUntil: "load" });
  await page.screenshot({ path: pngPath, type: "png" });
} finally {
  await browser.close();
}
process.stdout.write(`${outputPath}\n${pngPath}\n`);
