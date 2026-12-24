#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const tsOutDir = path.join(repoRoot, "src", "protocol", "generated");
const schemaOutDir = path.join(repoRoot, "protocol", "schema");

const SCHEMA_BUNDLES = [
  "codex_app_server_protocol.schemas.json",
  "codex_app_server_protocol.v2.schemas.json",
];

function parseArgs(argv) {
  let codexBin = process.env.CODEX_BIN || "codex";
  let experimental = true;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--codex-bin" && argv[i + 1]) {
      codexBin = argv[i + 1];
      i += 1;
    } else if (arg === "--no-experimental") {
      experimental = false;
    } else if (arg === "--experimental") {
      experimental = true;
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node scripts/generate-protocol.mjs [--codex-bin <path>] [--experimental|--no-experimental]",
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { codexBin, experimental };
}

function collectFiles(rootDir, currentDir = rootDir, acc = []) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(rootDir, fullPath, acc);
    } else if (entry.isFile()) {
      acc.push(fullPath);
    }
  }
  return acc;
}

function resolveNodeNextSpecifier(specifier, sourceFilePath) {
  if (!specifier.startsWith(".") || specifier.endsWith(".js")) {
    return specifier;
  }
  const sourceDir = path.dirname(sourceFilePath);
  const candidateTs = path.resolve(sourceDir, `${specifier}.ts`);
  if (fs.existsSync(candidateTs)) {
    return `${specifier}.js`;
  }
  const candidateIndex = path.resolve(sourceDir, specifier, "index.ts");
  if (fs.existsSync(candidateIndex)) {
    return `${specifier}/index.js`;
  }
  return `${specifier}.js`;
}

function rewriteForNodeNextDts(content, sourceFilePath) {
  const lines = content.split("\n");
  const rewritten = lines.map((line) => {
    const normalized = line.startsWith("export * as ")
      ? line.replace(/^export \* as /, "export type * as ")
      : line;

    return normalized.replace(
      /(from\s+["'])(\.[^"']+)(["'])/g,
      (_match, prefix, specifier, suffix) =>
        `${prefix}${resolveNodeNextSpecifier(specifier, sourceFilePath)}${suffix}`,
    );
  });
  return rewritten.join("\n");
}

function schemaToTsType(schema, definitions) {
  if (schema === true) return "unknown";
  if (schema === false) return "never";
  if (!schema || typeof schema !== "object") return "unknown";

  if (typeof schema.$ref === "string") {
    const prefix = "#/definitions/";
    if (schema.$ref.startsWith(prefix)) {
      const refName = schema.$ref.slice(prefix.length);
      const slashIdx = refName.lastIndexOf("/");
      return slashIdx === -1 ? refName : refName.slice(slashIdx + 1);
    }
    return "unknown";
  }

  if (Array.isArray(schema.anyOf)) {
    return schema.anyOf.map((branch) => schemaToTsType(branch, definitions)).join(" | ");
  }

  if (Array.isArray(schema.oneOf)) {
    return schema.oneOf.map((branch) => schemaToTsType(branch, definitions)).join(" | ");
  }

  if (Array.isArray(schema.type)) {
    return schema.type
      .map((t) => schemaToTsType({ ...schema, type: t }, definitions))
      .join(" | ");
  }

  switch (schema.type) {
    case "string":
      return "string";
    case "integer":
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    case "null":
      return "null";
    case "array": {
      const itemType = schema.items ? schemaToTsType(schema.items, definitions) : "unknown";
      return `Array<${itemType}>`;
    }
    case "object": {
      const props = schema.properties ?? {};
      const required = new Set(Array.isArray(schema.required) ? schema.required : []);
      const entries = Object.entries(props).map(([key, propSchema]) => {
        const optional = required.has(key) ? "" : "?";
        const tsType = schemaToTsType(propSchema, definitions);
        return `  ${key}${optional}: ${tsType};`;
      });
      if (entries.length === 0) return "Record<string, unknown>";
      return `{\n${entries.join("\n")}\n}`;
    }
    default:
      return "unknown";
  }
}

function generateJsonRpcDtsFromSchema(bundlePath) {
  const bundle = JSON.parse(fs.readFileSync(bundlePath, "utf8"));
  const definitions = bundle.definitions ?? {};
  const requiredNames = [
    "W3cTraceContext",
    "JSONRPCErrorError",
    "JSONRPCRequest",
    "JSONRPCNotification",
    "JSONRPCResponse",
    "JSONRPCError",
    "JSONRPCMessage",
  ];

  for (const name of requiredNames) {
    if (!definitions[name]) {
      throw new Error(`Expected definition "${name}" in ${path.basename(bundlePath)}`);
    }
  }

  const parts = [
    "// GENERATED CODE! DO NOT MODIFY BY HAND!",
    "// Generated from codex app-server generate-json-schema (codex_app_server_protocol.schemas.json).",
    "",
    'import type { RequestId } from "./RequestId.js";',
    "",
  ];

  for (const name of requiredNames) {
    const def = definitions[name];
    if (typeof def.description === "string" && def.description.trim()) {
      parts.push(`/** ${def.description.trim()} */`);
    }
    parts.push(`export type ${name} = ${schemaToTsType(def, definitions)};`);
    parts.push("");
  }

  return parts.join("\n");
}

function main() {
  const { codexBin, experimental } = parseArgs(process.argv.slice(2));
  const codexVersion = execFileSync(codexBin, ["--version"], { encoding: "utf8" }).trim();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codex-protocol-gen-"));

  try {
    const tmpTsDir = path.join(tmpDir, "ts");
    const tmpSchemaDir = path.join(tmpDir, "schema");
    fs.mkdirSync(tmpTsDir, { recursive: true });
    fs.mkdirSync(tmpSchemaDir, { recursive: true });

    const expArgs = experimental ? ["--experimental"] : [];

    execFileSync(
      codexBin,
      ["app-server", "generate-ts", ...expArgs, "--out", tmpTsDir],
      { stdio: "inherit" },
    );
    execFileSync(
      codexBin,
      ["app-server", "generate-json-schema", ...expArgs, "--out", tmpSchemaDir],
      { stdio: "inherit" },
    );

    // 1. Copy and normalize TypeScript bindings as .d.ts files for NodeNext ESM.
    fs.rmSync(tsOutDir, { recursive: true, force: true });
    fs.mkdirSync(tsOutDir, { recursive: true });

    const tsFiles = collectFiles(tmpTsDir).filter((file) => file.endsWith(".ts"));
    for (const srcFile of tsFiles) {
      const rel = path.relative(tmpTsDir, srcFile);
      const destRel = rel.endsWith(".d.ts") ? rel : `${rel.slice(0, -3)}.d.ts`;
      const destFile = path.join(tsOutDir, destRel);
      fs.mkdirSync(path.dirname(destFile), { recursive: true });
      const raw = fs.readFileSync(srcFile, "utf8");
      const rewritten = rewriteForNodeNextDts(raw, srcFile);
      fs.writeFileSync(destFile, rewritten, "utf8");
    }

    // 2. Copy self-contained JSON Schema bundles and emit JSON-RPC envelope types from schema.
    fs.rmSync(schemaOutDir, { recursive: true, force: true });
    fs.mkdirSync(schemaOutDir, { recursive: true });

    for (const bundleName of SCHEMA_BUNDLES) {
      const srcBundle = path.join(tmpSchemaDir, bundleName);
      if (!fs.existsSync(srcBundle)) {
        throw new Error(`Expected JSON Schema bundle not found: ${srcBundle}`);
      }
      fs.copyFileSync(srcBundle, path.join(schemaOutDir, bundleName));
    }

    const jsonRpcDts = generateJsonRpcDtsFromSchema(
      path.join(schemaOutDir, "codex_app_server_protocol.schemas.json"),
    );
    fs.writeFileSync(path.join(tsOutDir, "jsonrpc.d.ts"), jsonRpcDts, "utf8");

    fs.writeFileSync(
      path.join(schemaOutDir, "metadata.json"),
      JSON.stringify(
        {
          codexVersion,
          experimental,
          generatedBy: "scripts/generate-protocol.mjs",
          bundles: SCHEMA_BUNDLES,
        },
        null,
        2,
      ) + "\n",
      "utf8",
    );

    console.log(
      `Generated ${tsFiles.length + 1} TypeScript declaration files and ${SCHEMA_BUNDLES.length} JSON Schema bundles from ${codexVersion}.`,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
