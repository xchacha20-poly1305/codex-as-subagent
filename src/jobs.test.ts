import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { JobManager } from "./jobs.js";
import { createMcpServer } from "./mcp.js";
import type { RunOptions, RunResult } from "./types.js";

function makeResult(overrides: Partial<RunResult> = {}): RunResult {
  return {
    text: "ok",
    threadId: "thread-1",
    turnId: "turn-1",
    status: "completed",
    backend: "daemon",
    endpoint: "unix:///tmp/codex.sock",
    durationMs: 10,
    ...overrides,
  };
}

describe("JobManager", () => {
  it("starts a job asynchronously and resolves when waited", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });

    const manager = new JobManager({
      runner: async () => {
        await gate;
        return makeResult({ text: "hello async", threadId: "thr_async" });
      },
    });

    const started = manager.start({ prompt: "  hello\n   world  " });
    assert.equal(started.status, "running");
    assert.equal(started.promptPreview, "hello world");
    assert.ok(started.jobId);

    // Short wait while still running should return running
    const stillRunning = await manager.wait(started.jobId, 20);
    assert.equal(stillRunning?.status, "running");

    // Release and wait for completion
    release();
    const done = await manager.wait(started.jobId, 1000);
    assert.equal(done?.status, "completed");
    assert.equal(done?.threadId, "thr_async");
    assert.equal(done?.result?.text, "hello async");
    assert.ok(done?.finishedAt);
  });

  it("cancels a running job via AbortSignal", async () => {
    let aborted = false;
    const manager = new JobManager({
      runner: async (opts: RunOptions) =>
        new Promise<RunResult>((resolve) => {
          opts.signal?.addEventListener("abort", () => {
            aborted = true;
            resolve(makeResult({ status: "interrupted", error: "interrupted" }));
          });
        }),
    });

    const started = manager.start({ prompt: "long task" });
    const cancelled = await manager.cancel(started.jobId, "user cancelled");
    assert.equal(aborted, true);
    assert.equal(cancelled?.status, "cancelled");
  });

  it("records thrown runner errors as failed", async () => {
    const manager = new JobManager({
      runner: async () => {
        throw new Error("boom");
      },
    });

    const started = manager.start({ prompt: "fail me" });
    const done = await manager.wait(started.jobId, 1000);
    assert.equal(done?.status, "failed");
    assert.equal(done?.error, "boom");
  });

  it("validates prompt and profile synchronously before starting", () => {
    const manager = new JobManager({
      runner: async () => makeResult(),
    });

    assert.throws(() => manager.start({ prompt: "   " }), /Prompt must not be empty/);
    assert.throws(
      () => manager.start({ prompt: "hi", profile: "nonexistent-profile-xyz" }),
      /Unknown profile/,
    );
    assert.equal(manager.list().length, 0);
  });

  it("prunes oldest finished jobs beyond maxRetainedFinished", async () => {
    const manager = new JobManager({
      runner: async () => makeResult(),
      maxRetainedFinished: 2,
    });

    const j1 = manager.start({ prompt: "job 1" });
    await manager.wait(j1.jobId, 1000);
    const j2 = manager.start({ prompt: "job 2" });
    await manager.wait(j2.jobId, 1000);
    const j3 = manager.start({ prompt: "job 3" });
    await manager.wait(j3.jobId, 1000);

    const remaining = manager.list();
    assert.equal(remaining.length, 2);
    assert.equal(manager.get(j1.jobId), undefined);
    assert.ok(manager.get(j2.jobId));
    assert.ok(manager.get(j3.jobId));
  });
});

describe("MCP async tools", () => {
  it("supports codex -> codex_jobs -> codex_result -> codex_cancel flow", async () => {
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((r) => {
      releaseFirst = r;
    });

    const manager = new JobManager({
      runner: async (opts: RunOptions) => {
        if (opts.prompt === "first") {
          await firstGate;
          return makeResult({ text: "first done", threadId: "thr_1" });
        }
        return new Promise<RunResult>((resolve) => {
          opts.signal?.addEventListener("abort", () => {
            resolve(makeResult({ status: "interrupted", error: "cancelled" }));
          });
        });
      },
    });

    const { server } = createMcpServer({}, manager);
    const client = new Client({ name: "test-client", version: "0.0.1" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    try {
      const startRes = await client.callTool({
        name: "codex",
        arguments: { prompt: "first" },
      });
      assert.notEqual(startRes.isError, true);
      const startContent = startRes.content as Array<{ type: string; text: string }>;
      const startJson = JSON.parse(startContent[0]!.text);
      assert.equal(startJson.status, "running");
      assert.ok(startJson.jobId);

      // List running jobs
      const listRes = await client.callTool({
        name: "codex_jobs",
        arguments: { status: "running" },
      });
      const listJson = JSON.parse(
        (listRes.content as Array<{ type: string; text: string }>)[0]!.text,
      );
      assert.equal(listJson.jobs.length, 1);
      assert.equal(listJson.jobs[0].jobId, startJson.jobId);

      // Release and retrieve via codex_result with waitMs
      releaseFirst();
      const resultRes = await client.callTool({
        name: "codex_result",
        arguments: { jobId: startJson.jobId, waitMs: 2000 },
      });
      assert.notEqual(resultRes.isError, true);
      const resultJson = JSON.parse(
        (resultRes.content as Array<{ type: string; text: string }>)[0]!.text,
      );
      assert.equal(resultJson.status, "completed");
      assert.equal(resultJson.result.text, "first done");

      // Start second job and cancel it
      const secondRes = await client.callTool({
        name: "codex",
        arguments: { prompt: "second" },
      });
      const secondJson = JSON.parse(
        (secondRes.content as Array<{ type: string; text: string }>)[0]!.text,
      );
      const cancelRes = await client.callTool({
        name: "codex_cancel",
        arguments: { jobId: secondJson.jobId },
      });
      const cancelJson = JSON.parse(
        (cancelRes.content as Array<{ type: string; text: string }>)[0]!.text,
      );
      assert.equal(cancelJson.status, "cancelled");
    } finally {
      manager.cancelAll();
      await client.close();
      await server.close();
    }
  });
});
