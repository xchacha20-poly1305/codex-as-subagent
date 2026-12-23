import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { JsonRpcMessage } from "../protocol.js";
import type { JsonRpcTransport } from "./base.js";

export interface StdioTransportOptions {
  codexBin?: string;
  cwd?: string;
}

export async function openStdioTransport(
  options: StdioTransportOptions = {},
): Promise<JsonRpcTransport> {
  const bin = options.codexBin || process.env.CODEX_BIN || "codex";
  const child = spawn(bin, ["app-server", "--listen", "stdio://"], {
    cwd: options.cwd || process.cwd(),
    stdio: ["pipe", "pipe", "pipe"],
    env: process.env,
  });

  let stderrTail = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    stderrTail = (stderrTail + chunk).slice(-4096);
  });

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    child.once("spawn", () => {
      if (settled) return;
      settled = true;
      resolve();
    });
    child.once("error", (err) => {
      if (settled) return;
      settled = true;
      reject(
        new Error(
          `Failed to spawn "${bin} app-server --listen stdio://": ${err.message}`,
        ),
      );
    });
  });

  const messageHandlers: Array<(msg: JsonRpcMessage) => void> = [];
  const closeHandlers: Array<(err?: Error) => void> = [];
  let closed = false;
  let intentionalClose = false;

  const notifyClose = (err?: Error) => {
    if (closed) return;
    closed = true;
    for (const h of closeHandlers) h(err);
  };

  const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const parsed = JSON.parse(trimmed) as JsonRpcMessage;
      for (const h of messageHandlers) h(parsed);
    } catch {
      // Ignore non-JSON lines on stdout
    }
  });

  child.once("error", (err) => {
    notifyClose(err);
  });

  child.once("close", (code, signal) => {
    rl.close();
    if (intentionalClose) {
      notifyClose();
      return;
    }
    const detail = stderrTail.trim() ? `: ${stderrTail.trim()}` : "";
    notifyClose(
      new Error(
        `codex app-server exited unexpectedly (code=${code ?? "null"}, signal=${signal ?? "null"})${detail}`,
      ),
    );
  });

  return {
    endpoint: `stdio://${bin}`,
    send(message: JsonRpcMessage) {
      if (closed || !child.stdin.writable) {
        throw new Error("codex app-server stdio transport is closed");
      }
      child.stdin.write(JSON.stringify(message) + "\n");
    },
    onMessage(handler) {
      messageHandlers.push(handler);
    },
    onClose(handler) {
      closeHandlers.push(handler);
    },
    async close() {
      if (closed) return;
      intentionalClose = true;
      rl.close();
      if (child.stdin.writable) {
        child.stdin.end();
      }
      await new Promise<void>((resolve) => {
        if (child.exitCode !== null || child.signalCode !== null) {
          notifyClose();
          resolve();
          return;
        }
        const killTimer = setTimeout(() => {
          child.kill("SIGKILL");
        }, 2000);
        killTimer.unref();
        child.once("close", () => {
          clearTimeout(killTimer);
          notifyClose();
          resolve();
        });
      });
    },
  };
}
