import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.resolve(here, "..");
const distDir = path.resolve(mobileRoot, "node_modules", "maplibre-gl", "dist");
const jsPath = path.join(distDir, "maplibre-gl.js");
const cssPath = path.join(distDir, "maplibre-gl.css");
const outFile = path.resolve(mobileRoot, "src", "map", "maplibre-bundle.ts");

if (!fs.existsSync(jsPath) || !fs.existsSync(cssPath)) {
  throw new Error(`Missing maplibre-gl dist assets in ${distDir}. Run npm install first.`);
}

const jsMtime = Math.max(fs.statSync(jsPath).mtimeMs, fs.statSync(cssPath).mtimeMs);
if (fs.existsSync(outFile) && fs.statSync(outFile).mtimeMs >= jsMtime) {
  process.exit(0);
}

// Escape '</script' so inline <script> tag inside HTML cannot terminate prematurely.
const js = fs.readFileSync(jsPath, "utf8").replace(/<\/script/gi, "<\\/script");
const css = fs.readFileSync(cssPath, "utf8").replace(/<\/style/gi, "<\\/style");

const content =
  "// AUTO-GENERATED from node_modules/maplibre-gl/dist via \"npm run bundle-maplibre\". Do not edit manually.\n" +
  `export const MAPLIBRE_JS: string = ${JSON.stringify(js)};\n` +
  `export const MAPLIBRE_CSS: string = ${JSON.stringify(css)};\n`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, content, "utf8");
console.log(`Bundled local MapLibre GL JS (${Math.round(js.length / 1024)} KB) into src/map/maplibre-bundle.ts`);
