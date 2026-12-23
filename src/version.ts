import fs from "node:fs";

interface PackageJson {
  version?: string;
}

function readPackageVersion(): string {
  try {
    const raw = fs.readFileSync(new URL("../package.json", import.meta.url), "utf8");
    const parsed = JSON.parse(raw) as PackageJson;
    if (typeof parsed.version === "string" && parsed.version.trim()) {
      return parsed.version.trim();
    }
  } catch {
    // Fall through to fallback
  }
  return "0.0.0";
}

export const PACKAGE_VERSION: string = readPackageVersion();
