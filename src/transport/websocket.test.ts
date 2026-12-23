import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getDefaultDaemonSocketPath, parseDaemonEndpoint } from "./websocket.js";

describe("parseDaemonEndpoint", () => {
  it("resolves unix:// to default socket path", () => {
    const parsed = parseDaemonEndpoint("unix://");
    assert.equal(parsed.kind, "unix");
    assert.equal(parsed.socketPath, getDefaultDaemonSocketPath());
    assert.equal(parsed.normalized, `unix://${getDefaultDaemonSocketPath()}`);
  });

  it("parses explicit unix:///tmp/codex.sock", () => {
    const parsed = parseDaemonEndpoint("unix:///tmp/codex.sock");
    assert.equal(parsed.kind, "unix");
    assert.equal(parsed.socketPath, "/tmp/codex.sock");
    assert.equal(parsed.normalized, "unix:///tmp/codex.sock");
  });

  it("parses ws:// and wss:// endpoints", () => {
    assert.deepEqual(parseDaemonEndpoint("ws://127.0.0.1:4500"), {
      kind: "ws",
      normalized: "ws://127.0.0.1:4500",
      url: "ws://127.0.0.1:4500",
    });
    assert.deepEqual(parseDaemonEndpoint("wss://codex.example.com:8443"), {
      kind: "ws",
      normalized: "wss://codex.example.com:8443",
      url: "wss://codex.example.com:8443",
    });
  });

  it("rejects unsupported schemes", () => {
    assert.throws(() => parseDaemonEndpoint("http://127.0.0.1:4500"));
  });
});
