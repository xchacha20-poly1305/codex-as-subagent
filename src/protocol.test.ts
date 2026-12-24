import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  isJsonRpcNotification,
  isJsonRpcRequest,
  isJsonRpcResponse,
  type JsonRpcMessage,
} from "./protocol.js";
import { PLAN_DISPLAY_NAMES } from "./subscription.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaDir = path.resolve(__dirname, "..", "protocol", "schema");

interface SchemaBranch {
  properties?: {
    method?: {
      enum?: string[];
      const?: string;
    };
  };
}

interface SchemaDefinition {
  oneOf?: SchemaBranch[];
  anyOf?: SchemaBranch[];
  enum?: string[];
}

interface SchemaBundle {
  definitions: Record<string, SchemaDefinition>;
}

function loadSchemaBundle(filename: string): SchemaBundle {
  const fullPath = path.join(schemaDir, filename);
  return JSON.parse(fs.readFileSync(fullPath, "utf8")) as SchemaBundle;
}

function extractMethods(bundle: SchemaBundle, definitionName: string): Set<string> {
  const def = bundle.definitions[definitionName];
  assert.ok(def, `Expected schema definition "${definitionName}"`);
  const branches = def.oneOf ?? def.anyOf ?? [];
  const methods = new Set<string>();
  for (const branch of branches) {
    const methodProp = branch.properties?.method;
    const method = methodProp?.const ?? methodProp?.enum?.[0];
    if (typeof method === "string") {
      methods.add(method);
    }
  }
  return methods;
}

describe("generated protocol JSON schemas", () => {
  const rootSchema = loadSchemaBundle("codex_app_server_protocol.schemas.json");
  const v2Schema = loadSchemaBundle("codex_app_server_protocol.v2.schemas.json");

  it("includes metadata and JSON-RPC envelope definitions", () => {
    const metadataPath = path.join(schemaDir, "metadata.json");
    const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf8")) as {
      codexVersion: string;
      bundles: string[];
    };
    assert.ok(metadata.codexVersion.length > 0);
    assert.deepEqual(metadata.bundles, [
      "codex_app_server_protocol.schemas.json",
      "codex_app_server_protocol.v2.schemas.json",
    ]);

    for (const defName of [
      "JSONRPCMessage",
      "JSONRPCRequest",
      "JSONRPCNotification",
      "JSONRPCResponse",
      "JSONRPCError",
      "JSONRPCErrorError",
    ]) {
      assert.ok(rootSchema.definitions[defName], `Missing ${defName} in root schema`);
    }
  });

  it("covers all client requests and notifications used by AppServerClient", () => {
    const clientRequests = extractMethods(rootSchema, "ClientRequest");
    for (const method of [
      "initialize",
      "account/read",
      "config/read",
      "configRequirements/read",
      "thread/start",
      "thread/resume",
      "turn/start",
      "turn/interrupt",
    ]) {
      assert.ok(clientRequests.has(method), `ClientRequest schema missing "${method}"`);
    }

    const clientNotifications = extractMethods(rootSchema, "ClientNotification");
    assert.ok(clientNotifications.has("initialized"));
  });

  it("covers all server requests and notifications handled by AppServerClient", () => {
    const serverRequests = extractMethods(rootSchema, "ServerRequest");
    for (const method of [
      "item/commandExecution/requestApproval",
      "item/fileChange/requestApproval",
      "item/permissions/requestApproval",
      "item/tool/requestUserInput",
      "mcpServer/elicitation/request",
      "execCommandApproval",
      "applyPatchApproval",
    ]) {
      assert.ok(serverRequests.has(method), `ServerRequest schema missing "${method}"`);
    }

    const serverNotifications = extractMethods(rootSchema, "ServerNotification");
    for (const method of [
      "turn/started",
      "item/completed",
      "thread/tokenUsage/updated",
      "turn/completed",
    ]) {
      assert.ok(serverNotifications.has(method), `ServerNotification schema missing "${method}"`);
    }
  });

  it("maps every PlanType enum value from the v2 schema in PLAN_DISPLAY_NAMES", () => {
    const planEnum = v2Schema.definitions.PlanType?.enum ?? [];
    assert.ok(planEnum.length > 0, "Expected non-empty PlanType enum in v2 schema");
    for (const plan of planEnum) {
      assert.ok(
        plan in PLAN_DISPLAY_NAMES,
        `PLAN_DISPLAY_NAMES missing PlanType "${plan}"`,
      );
    }
  });
});

describe("JSON-RPC message type guards", () => {
  it("distinguishes request, notification, success response, and error response", () => {
    const req: JsonRpcMessage = { id: 1, method: "initialize", params: {} };
    const notif: JsonRpcMessage = { method: "initialized" };
    const ok: JsonRpcMessage = { id: 1, result: {} };
    const err: JsonRpcMessage = { id: 1, error: { code: -32601, message: "Not found" } };

    assert.equal(isJsonRpcRequest(req), true);
    assert.equal(isJsonRpcNotification(req), false);
    assert.equal(isJsonRpcResponse(req), false);

    assert.equal(isJsonRpcNotification(notif), true);
    assert.equal(isJsonRpcRequest(notif), false);
    assert.equal(isJsonRpcResponse(notif), false);

    assert.equal(isJsonRpcResponse(ok), true);
    assert.equal(isJsonRpcResponse(err), true);
    assert.equal(isJsonRpcRequest(ok), false);
    assert.equal(isJsonRpcNotification(err), false);
  });
});
