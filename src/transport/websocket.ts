import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import type { JsonRpcMessage } from "../protocol.js";
import type { JsonRpcTransport } from "./base.js";

export interface WebSocketTransportOptions {
  endpoint: string;
  token?: string;
  connectTimeoutMs?: number;
}

function expandHome(filePath: string): string {
  if (filePath === "~") return os.homedir();
  if (filePath.startsWith("~/")) {
    return path.join(os.homedir(), filePath.slice(2));
  }
  return filePath;
}

export function getDefaultDaemonSocketPath(): string {
  const codexHome = process.env.CODEX_HOME
    ? expandHome(process.env.CODEX_HOME)
    : path.join(os.homedir(), ".codex");
  return path.join(codexHome, "app-server-control", "app-server-control.sock");
}

export interface ParsedDaemonEndpoint {
  kind: "unix" | "ws";
  normalized: string;
  socketPath?: string;
  url?: string;
}

export function parseDaemonEndpoint(raw: string): ParsedDaemonEndpoint {
  const trimmed = raw.trim();
  if (trimmed === "unix://" || trimmed === "unix:") {
    const socketPath = getDefaultDaemonSocketPath();
    return { kind: "unix", normalized: `unix://${socketPath}`, socketPath };
  }
  if (trimmed.startsWith("unix://")) {
    const rawPath = trimmed.slice("unix://".length);
    const socketPath = rawPath ? expandHome(rawPath) : getDefaultDaemonSocketPath();
    return { kind: "unix", normalized: `unix://${socketPath}`, socketPath };
  }
  if (trimmed.startsWith("ws://") || trimmed.startsWith("wss://")) {
    return { kind: "ws", normalized: trimmed, url: trimmed };
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("~/")) {
    const socketPath = expandHome(trimmed);
    return { kind: "unix", normalized: `unix://${socketPath}`, socketPath };
  }
  throw new Error(
    `Unsupported daemon endpoint "${raw}". Expected unix://[path], ws://host:port, wss://host:port, or an absolute socket path.`,
  );
}

export async function openWebSocketTransport(
  options: WebSocketTransportOptions,
): Promise<JsonRpcTransport> {
  const parsed = parseDaemonEndpoint(options.endpoint);
  const timeoutMs = options.connectTimeoutMs ?? 2500;
  const headers: Record<string, string> = {};
  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }

  let unixAgent: http.Agent | undefined;
  let ws: WebSocket;

  if (parsed.kind === "unix" && parsed.socketPath) {
    const socketPath = parsed.socketPath;
    unixAgent = new http.Agent();
    // Override createConnection so ws upgrades HTTP over the Unix domain socket
    // using ws://localhost/ (matching codex-rs/app-server-daemon/src/client.rs).
    (unixAgent as unknown as { createConnection: () => net.Socket }).createConnection = () =>
      net.createConnection(socketPath);
    ws = new WebSocket("ws://localhost/", {
      agent: unixAgent,
      headers,
      handshakeTimeout: timeoutMs,
    });
  } else {
    ws = new WebSocket(parsed.url!, {
      headers,
      handshakeTimeout: timeoutMs,
    });
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      ws.terminate();
      unixAgent?.destroy();
      reject(new Error(`Timed out connecting to daemon at ${parsed.normalized}`));
    }, timeoutMs);
    timer.unref();

    ws.once("open", () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    });

    ws.once("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unixAgent?.destroy();
      reject(err instanceof Error ? err : new Error(String(err)));
    });
  });

  const messageHandlers: Array<(msg: JsonRpcMessage) => void> = [];
  const closeHandlers: Array<(err?: Error) => void> = [];
  let closed = false;

  const notifyClose = (err?: Error) => {
    if (closed) return;
    closed = true;
    unixAgent?.destroy();
    for (const h of closeHandlers) h(err);
  };

  ws.on("message", (data, isBinary) => {
    if (isBinary) return;
    const raw = typeof data === "string" ? data : data.toString("utf8");
    try {
      const parsedMsg = JSON.parse(raw) as JsonRpcMessage;
      for (const h of messageHandlers) h(parsedMsg);
    } catch {
      // Ignore malformed frames
    }
  });

  ws.on("error", (err) => {
    notifyClose(err instanceof Error ? err : new Error(String(err)));
  });

  ws.on("close", () => {
    notifyClose();
  });

  return {
    endpoint: parsed.normalized,
    send(message: JsonRpcMessage) {
      if (closed || ws.readyState !== WebSocket.OPEN) {
        throw new Error(`Daemon WebSocket is not open (${parsed.normalized})`);
      }
      ws.send(JSON.stringify(message));
    },
    onMessage(handler) {
      messageHandlers.push(handler);
    },
    onClose(handler) {
      closeHandlers.push(handler);
    },
    async close() {
      if (closed) return;
      await new Promise<void>((resolve) => {
        const done = () => {
          notifyClose();
          resolve();
        };
        if (ws.readyState === WebSocket.CLOSED) {
          done();
          return;
        }
        const timer = setTimeout(() => {
          ws.terminate();
          done();
        }, 1000);
        timer.unref();
        ws.once("close", () => {
          clearTimeout(timer);
          done();
        });
        ws.close();
      });
    },
  };
}
