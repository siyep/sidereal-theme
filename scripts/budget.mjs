import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";

const bytes = { entry: 0, charts: 0, css: 0, totalGzip: 0 };
for (const name of readdirSync("dist", {
  recursive: true,
  encoding: "utf8",
  withFileTypes: true,
})) {
  if (!name.isFile()) continue;
  const content = readFileSync(name.parentPath + "/" + name.name);
  const compressed = gzipSync(content).length;
  bytes.totalGzip += compressed;
  if (name.name.endsWith(".css")) bytes.css += content.length;
  if (name.name.endsWith(".js"))
    bytes[name.name === "records.js" ? "charts" : "entry"] += compressed;
}
console.log(bytes);
for (const [key, max] of Object.entries({
  entry: 85000,
  charts: 60000,
  css: 16000,
})) {
  assert(
    bytes[key] > 0 && bytes[key] <= max,
    key + " exceeds budget or is missing",
  );
}
