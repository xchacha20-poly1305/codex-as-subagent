import { AppServerClient } from "../client.js";
import type { BackendKind, DaemonOptions } from "../types.js";
import { openStdioTransport } from "./stdio.js";
import { getDefaultDaemonSocketPath, openWebSocketTransport } from "./websocket.js";

export class DaemonConnectionError extends Error {
  readonly code = "DAEMON_CONNECTION_FAILED";
  constructor(
    public readonly endpoint: string,
    cause: unknown,
  ) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    super(`Failed to connect to specified Codex daemon (${endpoint}): ${detail}`);
    this.name = "DaemonConnectionError";
  }
}

export interface ConnectedBackend {
  client: AppServerClient;
  backend: BackendKind;
  endpoint: string;
  userAgent?: string;
  fallbackReason?: string;
}

export function resolveDaemonToken(explicitToken?: string): string | undefined {
  return explicitToken || process.env.CODEX_DAEMON_TOKEN || undefined;
}

export function resolveExplicitDaemon(explicitDaemon?: string): string | undefined {
  return explicitDaemon || process.env.CODEX_SUBAGENT_DAEMON || undefined;
}

export function resolveNoDaemon(explicitNoDaemon?: boolean): boolean {
  if (explicitNoDaemon !== undefined) return explicitNoDaemon;
  const envVal = process.env.CODEX_SUBAGENT_NO_DAEMON;
  return envVal === "1" || envVal === "true";
}

export async function connectBackend(
  options: DaemonOptions & { cwd?: string } = {},
): Promise<ConnectedBackend> {
  const noDaemon = resolveNoDaemon(options.noDaemon);
  const explicitDaemon = resolveExplicitDaemon(options.daemon);
  const token = resolveDaemonToken(options.daemonToken);
  const connectTimeoutMs = options.connectTimeoutMs ?? 2500;

  if (noDaemon) {
    return connectStdio(options.codexBin, options.cwd);
  }

  if (explicitDaemon) {
    try {
      return await connectDaemon(explicitDaemon, token, connectTimeoutMs);
    } catch (err) {
      throw new DaemonConnectionError(explicitDaemon, err);
    }
  }

  // Auto-discovery: try default local daemon socket first, fall back to stdio CLI on connect/handshake failure.
  const defaultEndpoint = `unix://${getDefaultDaemonSocketPath()}`;
  try {
    return await connectDaemon(defaultEndpoint, token, connectTimeoutMs);
  } catch (err) {
    const fallbackReason = err instanceof Error ? err.message : String(err);
    const stdioConn = await connectStdio(options.codexBin, options.cwd);
    return {
      ...stdioConn,
      fallbackReason,
    };
  }
}

export async function connectDaemon(
  endpoint: string,
  token?: string,
  connectTimeoutMs = 2500,
): Promise<ConnectedBackend> {
  const transport = await openWebSocketTransport({
    endpoint,
    token,
    connectTimeoutMs,
  });
  const client = new AppServerClient(transport);
  try {
    const init = await client.initialize(connectTimeoutMs);
    return {
      client,
      backend: "daemon",
      endpoint: transport.endpoint,
      userAgent: init.userAgent,
    };
  } catch (err) {
    await client.close();
    throw err;
  }
}

async function connectStdio(codexBin?: string, cwd?: string): Promise<ConnectedBackend> {
  const transport = await openStdioTransport({ codexBin, cwd });
  const client = new AppServerClient(transport);
  try {
    const init = await client.initialize(10_000);
    return {
      client,
      backend: "stdio",
      endpoint: transport.endpoint,
      userAgent: init.userAgent,
    };
  } catch (err) {
    await client.close();
    throw err;
  }
}
