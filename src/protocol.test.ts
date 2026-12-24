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
const snapshotPath = path.resolve(__dirname, "..", "protocol", "schema", "snapshot.json");

interface ProtocolSchemaSnapshot {
  codexVersion: string;
  experimental: boolean;
  generatedBy: string;
  jsonRpcDefinitions: string[];
  clientRequests: string[];
  clientNotifications: string[];
  serverRequests: string[];
  serverNotifications: string[];
  planTypes: string[];
  sandboxModes: string[];
}

function loadSnapshot(): ProtocolSchemaSnapshot {
  return JSON.parse(fs.readFileSync(snapshotPath, "utf8")) as ProtocolSchemaSnapshot;
}

describe("generated protocol JSON schema snapshot", () => {
  const snapshot = loadSnapshot();

  it("includes metadata and JSON-RPC envelope definitions", () => {
    assert.ok(snapshot.codexVersion.length > 0);
    const defs = new Set(snapshot.jsonRpcDefinitions);
    for (const defName of [
      "JSONRPCMessage",
      "JSONRPCRequest",
      "JSONRPCNotification",
      "JSONRPCResponse",
      "JSONRPCError",
      "JSONRPCErrorError",
    ]) {
      assert.ok(defs.has(defName), `Missing ${defName} in JSON-RPC definitions`);
    }
  });

  it("covers all client requests and notifications used by AppServerClient", () => {
    const clientRequests = new Set(snapshot.clientRequests);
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

    const clientNotifications = new Set(snapshot.clientNotifications);
    assert.ok(clientNotifications.has("initialized"));
  });

  it("covers all server requests and notifications handled by AppServerClient", () => {
    const serverRequests = new Set(snapshot.serverRequests);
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

    const serverNotifications = new Set(snapshot.serverNotifications);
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
    assert.ok(snapshot.planTypes.length > 0, "Expected non-empty PlanType enum in snapshot");
    for (const plan of snapshot.planTypes) {
      assert.ok(
        plan in PLAN_DISPLAY_NAMES,
        `PLAN_DISPLAY_NAMES missing PlanType "${plan}"`,
      );
    }
  });

  it("matches SandboxMode values", () => {
    assert.deepEqual(snapshot.sandboxModes, [
      "danger-full-access",
      "read-only",
      "workspace-write",
    ]);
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
