import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AppServerClient } from "./client.js";
import { resolveProfile } from "./profiles.js";
import {
  buildAccountStatus,
  evaluateFastModeStatus,
  resolveServiceTierOption,
} from "./subscription.js";
import {
  connectBackend,
  connectDaemon,
  resolveDaemonToken,
  resolveExplicitDaemon,
} from "./transport/connect.js";
import { getDefaultDaemonSocketPath } from "./transport/websocket.js";
import type {
  AccountStatus,
  BackendStatus,
  DaemonOptions,
  FastModeStatus,
  RunOptions,
  RunResult,
} from "./types.js";

const execFileAsync = promisify(execFile);

function parseVersionFromUserAgent(userAgent?: string): string | undefined {
  if (!userAgent) return undefined;
  const slashIdx = userAgent.indexOf("/");
  if (slashIdx === -1) return undefined;
  const rest = userAgent.slice(slashIdx + 1);
  const version = rest.split(" ")[0]?.trim();
  return version || undefined;
}

export async function runSubagent(options: RunOptions): Promise<RunResult> {
  if (!options.prompt || !options.prompt.trim()) {
    throw new Error("Prompt must not be empty");
  }

  let profileDef = undefined;
  if (options.profile) {
    profileDef = resolveProfile(options.profile, {
      cwd: options.cwd,
      profileDir: options.profileDir,
    });
    if (!profileDef) {
      throw new Error(
        `Unknown profile "${options.profile}". Run "codex-as-subagent profiles" to see available profiles.`,
      );
    }
  }

  // Merge precedence: explicit options > profile > ~/.codex/config.toml (omitted)
  const model = options.model ?? profileDef?.model;
  const effort = options.effort ?? profileDef?.effort;
  const serviceTier =
    resolveServiceTierOption(options.serviceTier, options.fast) ?? profileDef?.serviceTier;
  const sandbox = options.sandbox ?? profileDef?.sandbox;
  const approval = options.approval ?? profileDef?.approval;
  const alwaysApprove = options.alwaysApprove ?? profileDef?.alwaysApprove;
  const ephemeral = options.ephemeral ?? profileDef?.ephemeral;
  const developerInstructions =
    options.developerInstructions ?? profileDef?.developerInstructions;

  const conn = await connectBackend({
    daemon: options.daemon,
    noDaemon: options.noDaemon,
    daemonToken: options.daemonToken,
    codexBin: options.codexBin,
    connectTimeoutMs: options.connectTimeoutMs,
    cwd: options.cwd,
  });

  try {
    const turnResult = await conn.client.runTurn({
      prompt: options.prompt,
      threadId: options.threadId,
      cwd: options.cwd,
      model,
      effort,
      serviceTier,
      images: options.images,
      sandbox,
      approval,
      alwaysApprove,
      yolo: options.yolo,
      ephemeral,
      developerInstructions,
      outputSchema: options.outputSchema,
      timeoutMs: options.timeoutMs,
      signal: options.signal,
    });

    return {
      text: turnResult.text,
      threadId: turnResult.threadId,
      turnId: turnResult.turnId,
      status: turnResult.status,
      backend: conn.backend,
      endpoint: conn.endpoint,
      ...(conn.fallbackReason ? { fallbackReason: conn.fallbackReason } : {}),
      ...(turnResult.model ? { model: turnResult.model } : {}),
      ...(turnResult.serviceTier ? { serviceTier: turnResult.serviceTier } : {}),
      ...(profileDef ? { profile: profileDef.name } : {}),
      durationMs: turnResult.durationMs,
      ...(turnResult.usage ? { usage: turnResult.usage } : {}),
      ...(turnResult.changedFiles ? { changedFiles: turnResult.changedFiles } : {}),
      ...(turnResult.declinedApprovals
        ? { declinedApprovals: turnResult.declinedApprovals }
        : {}),
      ...(turnResult.error ? { error: turnResult.error } : {}),
    };
  } finally {
    await conn.client.close();
  }
}

async function probeAccountAndFastMode(
  client: AppServerClient,
): Promise<{ account?: AccountStatus; fastMode?: FastModeStatus }> {
  const [accountRes, configRes, reqRes] = await Promise.allSettled([
    client.getAccount(5000),
    client.getConfig(5000),
    client.getConfigRequirements(5000),
  ]);

  const rawAccount = accountRes.status === "fulfilled" ? accountRes.value.account : undefined;
  const account = buildAccountStatus(rawAccount);

  const configuredServiceTier =
    configRes.status === "fulfilled" ? (configRes.value.config?.service_tier ?? null) : null;
  const featureReqs =
    reqRes.status === "fulfilled"
      ? reqRes.value.requirements?.featureRequirements
      : undefined;
  const fastModeAllowed = featureReqs?.fast_mode !== false;

  const fastMode =
    accountRes.status === "fulfilled" ||
    configRes.status === "fulfilled" ||
    reqRes.status === "fulfilled"
      ? evaluateFastModeStatus({
          planType: account?.planType,
          configuredServiceTier,
          allowed: fastModeAllowed,
        })
      : undefined;

  return {
    ...(account ? { account } : {}),
    ...(fastMode ? { fastMode } : {}),
  };
}

export async function getBackendStatus(options: DaemonOptions = {}): Promise<BackendStatus> {
  const endpoint =
    resolveExplicitDaemon(options.daemon) ?? `unix://${getDefaultDaemonSocketPath()}`;
  const token = resolveDaemonToken(options.daemonToken);
  const bin = options.codexBin || process.env.CODEX_BIN || "codex";

  let probed: { account?: AccountStatus; fastMode?: FastModeStatus } = {};

  const [daemonStatus, cliStatus] = await Promise.all([
    (async () => {
      if (options.noDaemon) {
        return {
          endpoint,
          available: false,
          error: "Daemon disabled via --no-daemon",
        };
      }
      try {
        const conn = await connectDaemon(endpoint, token, options.connectTimeoutMs ?? 2500);
        const userAgent = conn.userAgent;
        const resolvedEndpoint = conn.endpoint;
        try {
          probed = await probeAccountAndFastMode(conn.client);
        } finally {
          await conn.client.close();
        }
        return {
          endpoint: resolvedEndpoint,
          available: true,
          ...(userAgent ? { userAgent } : {}),
          ...(parseVersionFromUserAgent(userAgent)
            ? { version: parseVersionFromUserAgent(userAgent) }
            : {}),
        };
      } catch (err) {
        return {
          endpoint,
          available: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    })(),
    (async () => {
      try {
        const { stdout } = await execFileAsync(bin, ["--version"], { timeout: 5000 });
        return {
          bin,
          available: true,
          version: stdout.trim(),
        };
      } catch (err) {
        return {
          bin,
          available: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    })(),
  ]);

  if (!daemonStatus.available && cliStatus.available && !probed.account && !probed.fastMode) {
    try {
      const conn = await connectBackend({
        noDaemon: true,
        codexBin: bin,
        connectTimeoutMs: options.connectTimeoutMs ?? 5000,
      });
      try {
        probed = await probeAccountAndFastMode(conn.client);
      } finally {
        await conn.client.close();
      }
    } catch {
      // Best-effort probe; keep basic backend status
    }
  }

  return {
    daemon: daemonStatus,
    cli: cliStatus,
    ...(probed.account ? { account: probed.account } : {}),
    ...(probed.fastMode ? { fastMode: probed.fastMode } : {}),
  };
}
