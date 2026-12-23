#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { Command } from "commander";
import { startMcpServer } from "./mcp.js";
import { loadProfiles } from "./profiles.js";
import { getBackendStatus, runSubagent } from "./runner.js";
import { DaemonConnectionError } from "./transport/connect.js";
import { PACKAGE_VERSION } from "./version.js";
import type {
  ApprovalPolicy,
  ErrorOutput,
  ReasoningEffort,
  SandboxMode,
  ServiceTierInput,
} from "./types.js";

function collectList(value: string, previous: string[]): string[] {
  return [...previous, value];
}

function resolveToken(token?: string, tokenEnv?: string): string | undefined {
  if (token) return token;
  if (tokenEnv) return process.env[tokenEnv];
  return undefined;
}

async function readStdinIfPiped(): Promise<string> {
  if (process.stdin.isTTY) return "";
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function parsePositiveInt(value: string, label: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`${label} must be a positive integer, got "${value}"`);
  }
  return num;
}

function writeError(err: unknown, rawTextMode: boolean): void {
  const message = err instanceof Error ? err.message : String(err);
  if (rawTextMode) {
    process.stderr.write(`Error: ${message}\n`);
    return;
  }
  const payload: ErrorOutput = {
    type: "error",
    message,
    ...(err instanceof DaemonConnectionError ? { code: err.code } : {}),
  };
  process.stdout.write(JSON.stringify(payload, null, 2) + "\n");
}

async function main(): Promise<void> {
  const program = new Command();

  program
    .name("codex-as-subagent")
    .description(
      "Run Codex as a non-interactive subagent (daemon-first with automatic CLI fallback) or start an MCP server.",
    )
    .version(PACKAGE_VERSION)
    .enablePositionalOptions();

  // Default command: run a Codex turn
  program
    .argument("[prompt]", "Prompt text (or pass -p / --prompt-file / piped stdin)")
    .option("-p, --prompt <text>", "Prompt text")
    .option("--prompt-file <path>", "Read prompt verbatim from a file")
    .option("-r, --resume <threadId>", "Resume an existing Codex thread by ID")
    .option("--profile <name>", "Use a named subagent profile")
    .option("--profile-dir <dir>", "Additional directory containing *.md subagent profiles")
    .option("-C, --cwd <dir>", "Working directory for Codex")
    .option("-m, --model <model>", "Override Codex model")
    .option(
      "--effort <level>",
      "Reasoning effort: none | minimal | low | medium | high | xhigh | max | ultra | persistent",
    )
    .option(
      "--service-tier <tier>",
      "Service tier override: priority | fast | default | flex",
    )
    .option("--fast", "Enable Fast mode (shorthand for --service-tier priority)")
    .option("--no-fast", "Disable Fast mode (shorthand for --service-tier default)")
    .option("-i, --image <pathOrUrl>", "Attach image path or URL (repeatable)", collectList, [])
    .option(
      "-s, --sandbox <mode>",
      "Override sandbox mode: read-only | workspace-write | danger-full-access",
    )
    .option("--approval <policy>", "Override approval policy: untrusted | on-request | never")
    .option("--always-approve", "Auto-approve tool/command requests without hanging")
    .option("--yolo", "Bypass approvals and sandbox (danger-full-access + never)")
    .option("--ephemeral", "Run an ephemeral thread (not persisted for future resume)")
    .option("--instructions <text>", "Override developer/system instructions")
    .option("--instructions-file <path>", "Read developer/system instructions from a file")
    .option("--output-schema <path>", "Path to a JSON Schema file constraining the final reply")
    .option(
      "--daemon <url>",
      "Explicit Codex daemon endpoint (unix://[path], ws://host:port, wss://host:port)",
    )
    .option("--no-daemon", "Disable daemon lookup and use local CLI directly")
    .option("--daemon-token <token>", "Bearer/capability token for remote ws:// or wss:// daemon")
    .option("--daemon-token-env <var>", "Environment variable holding the daemon auth token")
    .option("--codex-bin <path>", "Path or command name of the codex binary")
    .option("--timeout <ms>", "Optional turn timeout in milliseconds")
    .option("--text", "Output only the final assistant text instead of structured JSON")
    .option("--raw", "Alias for --text")
    .action(async (positionalPrompt: string | undefined, opts: Record<string, unknown>) => {
      const rawTextMode = Boolean(opts.text || opts.raw);
      const controller = new AbortController();
      const onSignal = (sig: NodeJS.Signals) => {
        controller.abort(new Error(`Interrupted by ${sig}`));
      };
      process.once("SIGINT", onSignal);
      process.once("SIGTERM", onSignal);

      try {
        let prompt = "";
        if (typeof opts.promptFile === "string") {
          prompt = fs.readFileSync(path.resolve(opts.promptFile), "utf8");
        } else if (typeof opts.prompt === "string") {
          prompt = opts.prompt;
        } else if (positionalPrompt && positionalPrompt !== "-") {
          prompt = positionalPrompt;
        }

        const stdinText = await readStdinIfPiped();
        if (!prompt && stdinText) {
          prompt = stdinText;
        } else if (prompt && stdinText.trim()) {
          prompt = `${prompt}\n\n<stdin>\n${stdinText}\n</stdin>`;
        }

        if (!prompt.trim()) {
          throw new Error(
            "No prompt provided. Pass a prompt argument, -p, --prompt-file, or pipe input on stdin.",
          );
        }

        let developerInstructions: string | undefined;
        if (typeof opts.instructionsFile === "string") {
          developerInstructions = fs.readFileSync(path.resolve(opts.instructionsFile), "utf8");
        } else if (typeof opts.instructions === "string") {
          developerInstructions = opts.instructions;
        }

        let outputSchema: unknown;
        if (typeof opts.outputSchema === "string") {
          outputSchema = JSON.parse(fs.readFileSync(path.resolve(opts.outputSchema), "utf8"));
        }

        const timeoutMs =
          typeof opts.timeout === "string"
            ? parsePositiveInt(opts.timeout, "--timeout")
            : undefined;

        const noDaemon = opts.daemon === false ? true : undefined;
        const explicitDaemon = typeof opts.daemon === "string" ? opts.daemon : undefined;
        const fastFlag = typeof opts.fast === "boolean" ? opts.fast : undefined;

        const result = await runSubagent({
          prompt,
          threadId: typeof opts.resume === "string" ? opts.resume : undefined,
          profile: typeof opts.profile === "string" ? opts.profile : undefined,
          profileDir: typeof opts.profileDir === "string" ? opts.profileDir : undefined,
          cwd: typeof opts.cwd === "string" ? opts.cwd : undefined,
          model: typeof opts.model === "string" ? opts.model : undefined,
          effort: opts.effort as ReasoningEffort | undefined,
          serviceTier: opts.serviceTier as ServiceTierInput | undefined,
          fast: fastFlag,
          images: Array.isArray(opts.image) && opts.image.length > 0 ? opts.image : undefined,
          sandbox: opts.sandbox as SandboxMode | undefined,
          approval: opts.approval as ApprovalPolicy | undefined,
          alwaysApprove: opts.alwaysApprove ? true : undefined,
          yolo: opts.yolo ? true : undefined,
          ephemeral: opts.ephemeral ? true : undefined,
          developerInstructions,
          outputSchema,
          daemon: explicitDaemon,
          noDaemon,
          daemonToken: resolveToken(
            typeof opts.daemonToken === "string" ? opts.daemonToken : undefined,
            typeof opts.daemonTokenEnv === "string" ? opts.daemonTokenEnv : undefined,
          ),
          codexBin: typeof opts.codexBin === "string" ? opts.codexBin : undefined,
          timeoutMs,
          signal: controller.signal,
        });

        if (rawTextMode) {
          process.stdout.write(result.text.endsWith("\n") ? result.text : `${result.text}\n`);
        } else {
          process.stdout.write(JSON.stringify(result, null, 2) + "\n");
        }

        if (result.status !== "completed") {
          process.exitCode = 1;
        }
      } catch (err) {
        writeError(err, rawTextMode);
        process.exitCode = 1;
      } finally {
        process.removeListener("SIGINT", onSignal);
        process.removeListener("SIGTERM", onSignal);
      }
    });

  // Subcommand: mcp
  program
    .command("mcp")
    .description("Start an MCP server over stdio exposing Codex as a subagent")
    .option("--daemon <url>", "Default Codex daemon endpoint")
    .option("--no-daemon", "Disable daemon lookup by default")
    .option("--daemon-token <token>", "Bearer/capability token for remote daemon")
    .option("--daemon-token-env <var>", "Environment variable holding the daemon auth token")
    .option("--codex-bin <path>", "Path or command name of the codex binary")
    .option("--profile-dir <dir>", "Additional directory containing *.md subagent profiles")
    .option("-C, --cwd <dir>", "Default working directory for Codex")
    .action(async (opts: Record<string, unknown>) => {
      const noDaemon = opts.daemon === false ? true : undefined;
      const explicitDaemon = typeof opts.daemon === "string" ? opts.daemon : undefined;
      await startMcpServer({
        daemon: explicitDaemon,
        noDaemon,
        daemonToken: resolveToken(
          typeof opts.daemonToken === "string" ? opts.daemonToken : undefined,
          typeof opts.daemonTokenEnv === "string" ? opts.daemonTokenEnv : undefined,
        ),
        codexBin: typeof opts.codexBin === "string" ? opts.codexBin : undefined,
        profileDir: typeof opts.profileDir === "string" ? opts.profileDir : undefined,
        cwd: typeof opts.cwd === "string" ? opts.cwd : undefined,
      });
    });

  // Subcommand: status
  program
    .command("status")
    .description("Check Codex daemon and local CLI backend availability")
    .option("--daemon <url>", "Explicit Codex daemon endpoint to probe")
    .option("--no-daemon", "Skip probing the daemon")
    .option("--daemon-token <token>", "Bearer/capability token for remote daemon")
    .option("--daemon-token-env <var>", "Environment variable holding the daemon auth token")
    .option("--codex-bin <path>", "Path or command name of the codex binary")
    .action(async (opts: Record<string, unknown>) => {
      const noDaemon = opts.daemon === false ? true : undefined;
      const explicitDaemon = typeof opts.daemon === "string" ? opts.daemon : undefined;
      const status = await getBackendStatus({
        daemon: explicitDaemon,
        noDaemon,
        daemonToken: resolveToken(
          typeof opts.daemonToken === "string" ? opts.daemonToken : undefined,
          typeof opts.daemonTokenEnv === "string" ? opts.daemonTokenEnv : undefined,
        ),
        codexBin: typeof opts.codexBin === "string" ? opts.codexBin : undefined,
      });
      process.stdout.write(JSON.stringify(status, null, 2) + "\n");
      if (!status.daemon.available && !status.cli.available) {
        process.exitCode = 1;
      }
    });

  // Subcommand: profiles
  program
    .command("profiles")
    .description("List available subagent profiles")
    .option("-C, --cwd <dir>", "Project directory to scan for .codex-subagent/profiles/*.md")
    .option("--profile-dir <dir>", "Additional directory containing *.md profiles")
    .action((opts: Record<string, unknown>) => {
      const profiles = loadProfiles({
        cwd: typeof opts.cwd === "string" ? opts.cwd : undefined,
        profileDir: typeof opts.profileDir === "string" ? opts.profileDir : undefined,
      });
      process.stdout.write(JSON.stringify(profiles, null, 2) + "\n");
    });

  await program.parseAsync(process.argv);
}

main().catch((err) => {
  writeError(err, false);
  process.exitCode = 1;
});
