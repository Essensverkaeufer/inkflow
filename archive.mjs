import {
  readFileSync,
  writeFileSync,
  readdirSync,
  statSync,
  existsSync,
} from "node:fs";
import { zipSync } from "fflate";
const entries = {};
function add(path) {
  if (statSync(path).isDirectory())
    for (const item of readdirSync(path)) add(path + "/" + item);
  else if (!path.endsWith(".zip") && !path.endsWith(".pyc"))
    entries[path] = readFileSync(path);
}
for (const path of [
  "src",
  "public",
  "docs",
  "research",
  "tests",
  "dist",
  "package.json",
  "package-lock.json",
  "index.html",
  "tsconfig.json",
  "README.md",
  "archive.mjs",
  "cache.mjs",
  "demo.py",
])
  if (existsSync(path)) add(path);
writeFileSync("dist/InkFlow.zip", zipSync(entries));
