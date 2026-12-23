import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadProfiles } from "./profiles.js";
import { getBackendStatus, runSubagent } from "./runner.js";
import type { DaemonOptions } from "./types.js";
import { PACKAGE_VERSION } from "./version.js";

export interface McpServerDefaults extends DaemonOptions {
  cwd?: string;
  profileDir?: string;
}

export async function startMcpServer(defaults: McpServerDefaults = {}): Promise<void> {
  const server = new McpServer({
    name: "codex-as-subagent",
    version: PACKAGE_VERSION,
  });

  server.registerTool(
    "codex",
    {
      title: "Run Codex Subagent",
      description:
        "Invoke Codex as a non-interactive subagent. Connects to a running Codex daemon first (unless disabled) and automatically falls back to local CLI. Pass threadId to resume an existing conversation, or omit it to start a new thread.",
      inputSchema: {
        prompt: z.string().min(1).describe("Instruction or question for Codex."),
        threadId: z
          .string()
          .optional()
          .describe("Existing Codex threadId to resume. Omit to start a new thread."),
        profile: z
          .string()
          .optional()
          .describe("Subagent profile name (use codex_profiles to list available profiles)."),
        cwd: z
          .string()
          .optional()
          .describe("Working directory for Codex. Defaults to the server's cwd."),
        model: z.string().optional().describe("Override Codex model."),
        effort: z
          .enum(["none", "minimal", "low", "medium", "high", "xhigh", "max", "ultra", "persistent"])
          .optional()
          .describe("Reasoning effort level."),
        serviceTier: z
          .enum(["priority", "fast", "default", "flex"])
          .optional()
          .describe(
            "Service tier override: 'priority'/'fast' enables Fast mode, 'default' forces standard speed, 'flex' uses Flex tier. Omit to inherit ~/.codex/config.toml.",
          ),
        fast: z
          .boolean()
          .optional()
          .describe(
            "Shorthand for Fast mode: true maps to serviceTier='priority', false maps to serviceTier='default'. Check codex_status first: recommended on Business/Enterprise plans before 2027-01-01 (free promo); otherwise enable only with explicit user confirmation.",
          ),
        images: z
          .array(z.string())
          .optional()
          .describe("Optional list of local image paths or image URLs."),
        sandbox: z
          .enum(["read-only", "workspace-write", "danger-full-access"])
          .optional()
          .describe("Override sandbox mode (inherits ~/.codex/config.toml when omitted)."),
        approval: z
          .enum(["untrusted", "on-request", "never"])
          .optional()
          .describe("Override approval policy (inherits ~/.codex/config.toml when omitted)."),
        alwaysApprove: z
          .boolean()
          .optional()
          .describe("Auto-approve tool/command requests without hanging."),
        yolo: z
          .boolean()
          .optional()
          .describe("Bypass approvals and sandbox (danger-full-access + never)."),
        ephemeral: z
          .boolean()
          .optional()
          .describe("Run as an ephemeral thread (not persisted for future resume)."),
        developerInstructions: z
          .string()
          .optional()
          .describe("Additional system/developer instructions for this thread."),
        outputSchema: z
          .record(z.string(), z.unknown())
          .optional()
          .describe("Optional JSON Schema constraining the final assistant response."),
        daemon: z
          .string()
          .optional()
          .describe("Explicit daemon URL (unix://[path], ws://host:port, wss://host:port)."),
        noDaemon: z
          .boolean()
          .optional()
          .describe("Skip daemon completely and use local CLI fallback."),
        timeoutMs: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Optional turn timeout in milliseconds."),
      },
    },
    async (args, extra) => {
      try {
        const result = await runSubagent({
          prompt: args.prompt,
          threadId: args.threadId,
          profile: args.profile,
          profileDir: defaults.profileDir,
          cwd: args.cwd ?? defaults.cwd,
          model: args.model,
          effort: args.effort,
          serviceTier: args.serviceTier,
          fast: args.fast,
          images: args.images,
          sandbox: args.sandbox,
          approval: args.approval,
          alwaysApprove: args.alwaysApprove,
          yolo: args.yolo,
          ephemeral: args.ephemeral,
          developerInstructions: args.developerInstructions,
          outputSchema: args.outputSchema,
          daemon: args.daemon ?? defaults.daemon,
          noDaemon: args.noDaemon ?? defaults.noDaemon,
          daemonToken: defaults.daemonToken,
          codexBin: defaults.codexBin,
          connectTimeoutMs: defaults.connectTimeoutMs,
          timeoutMs: args.timeoutMs,
          signal: extra.signal,
        });

        return {
          isError: result.status === "failed",
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ type: "error", message }, null, 2),
            },
          ],
        };
      }
    },
  );

  server.registerTool(
    "codex_status",
    {
      title: "Check Codex Backend Status",
      description:
        "Check Codex daemon and local CLI reachability, current account subscription (planType, planDisplayName, isBusiness, isEnterprise), and Fast mode availability/recommendation.",
      inputSchema: {
        daemon: z
          .string()
          .optional()
          .describe("Optional explicit daemon endpoint to probe."),
        noDaemon: z
          .boolean()
          .optional()
          .describe("Report daemon as disabled."),
      },
    },
    async (args) => {
      const status = await getBackendStatus({
        daemon: args.daemon ?? defaults.daemon,
        noDaemon: args.noDaemon ?? defaults.noDaemon,
        daemonToken: defaults.daemonToken,
        codexBin: defaults.codexBin,
        connectTimeoutMs: defaults.connectTimeoutMs,
      });
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(status, null, 2),
          },
        ],
      };
    },
  );

  server.registerTool(
    "codex_profiles",
    {
      title: "List Codex Subagent Profiles",
      description:
        "List available Codex subagent profiles from built-in defaults, user config, and project .codex-subagent/profiles.",
      inputSchema: {
        cwd: z
          .string()
          .optional()
          .describe("Project directory to inspect for .codex-subagent/profiles/*.md."),
      },
    },
    async (args) => {
      const profiles = loadProfiles({
        cwd: args.cwd ?? defaults.cwd,
        profileDir: defaults.profileDir,
      });
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(profiles, null, 2),
          },
        ],
      };
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
