import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.resolve(here, "..");
const srcFile = path.resolve(mobileRoot, "..", "server", "src", "domain", "types.ts");
const outFile = path.resolve(mobileRoot, "src", "api", "types.ts");

const raw = fs.readFileSync(srcFile, "utf8").replace(/\r\n/g, "\n");
const banner = '// AUTO-SYNCED from server/src/domain/types.ts via "npm run sync-types". Do not edit manually.\n';

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, banner + raw, "utf8");
console.log(`Synced ${path.relative(mobileRoot, outFile)} from ${path.relative(mobileRoot, srcFile)}`);
