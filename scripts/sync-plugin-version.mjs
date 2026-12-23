#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(resolve(rootDir, "package.json"), "utf8"));
const version = pkg.version;

if (!version || typeof version !== "string") {
  console.error("Failed to read version from package.json");
  process.exit(1);
}

const manifestPaths = [
  ".antigravity-plugin/plugin.json",
  ".claude-plugin/plugin.json",
];

for (const relPath of manifestPaths) {
  const fullPath = resolve(rootDir, relPath);
  const data = JSON.parse(readFileSync(fullPath, "utf8"));
  data.version = version;
  writeFileSync(fullPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(`Updated ${relPath} -> ${version}`);
}
