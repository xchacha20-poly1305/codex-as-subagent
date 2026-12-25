import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { JobManager } from "./jobs.js";
import { loadProfiles } from "./profiles.js";
import { getBackendStatus } from "./runner.js";
import type { DaemonOptions } from "./types.js";
import { PACKAGE_VERSION } from "./version.js";

export interface McpServerDefaults extends DaemonOptions {
  cwd?: string;
  profileDir?: string;
}

export function createMcpServer(
  defaults: McpServerDefaults = {},
  jobManager: JobManager = new JobManager(),
): { server: McpServer; jobManager: JobManager } {
  const server = new McpServer({
    name: "codex-as-subagent",
    version: PACKAGE_VERSION,
  });

  server.registerTool(
    "codex",
    {
      title: "Start Async Codex Subagent Job",
      description:
        "Start a Codex subagent turn asynchronously in the background and return a jobId immediately (or wait up to waitMs milliseconds). Connects to a running Codex daemon first (unless disabled) and automatically falls back to local CLI. Pass threadId to resume an existing conversation, or omit it to start a new thread. Use codex_result to check progress/retrieve the final output, codex_jobs to list jobs, and codex_cancel to abort.",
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
        waitMs: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe(
            "Optional milliseconds to wait before returning (default: 0, returns immediately with a jobId). If the job finishes within waitMs, the final result is returned directly; otherwise returns status='running'.",
          ),
      },
    },
    async (args, extra) => {
      try {
        const started = jobManager.start({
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
        });

        const snapshot =
          args.waitMs && args.waitMs > 0
            ? ((await jobManager.wait(started.jobId, args.waitMs, extra.signal)) ?? started)
            : started;

        return {
          isError: snapshot.status === "failed",
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(snapshot, null, 2),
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
    "codex_result",
    {
      title: "Get Codex Job Result",
      description:
        "Check the status or retrieve the final result of an asynchronous Codex job started by the codex tool. Pass waitMs > 0 to long-poll until completion or timeout.",
      inputSchema: {
        jobId: z.string().min(1).describe("Job ID returned by the codex tool."),
        waitMs: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe(
            "Optional milliseconds to wait for completion before returning (default: 0, immediate status check).",
          ),
      },
    },
    async (args, extra) => {
      const snapshot = await jobManager.wait(args.jobId, args.waitMs ?? 0, extra.signal);
      if (!snapshot) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                { type: "error", message: `Unknown jobId: ${args.jobId}` },
                null,
                2,
              ),
            },
          ],
        };
      }

      return {
        isError: snapshot.status === "failed",
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(snapshot, null, 2),
          },
        ],
      };
    },
  );

  server.registerTool(
    "codex_jobs",
    {
      title: "List Codex Background Jobs",
      description: "List running and recent background Codex jobs in this MCP server session.",
      inputSchema: {
        status: z
          .enum(["all", "running", "completed", "interrupted", "cancelled", "failed"])
          .optional()
          .describe("Filter jobs by status (default: 'all')."),
      },
    },
    async (args) => {
      const jobs = jobManager.list({ status: args.status ?? "all" });
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ jobs }, null, 2),
          },
        ],
      };
    },
  );

  server.registerTool(
    "codex_cancel",
    {
      title: "Cancel Codex Background Job",
      description:
        "Cancel a running asynchronous Codex job by jobId (sends turn/interrupt to Codex).",
      inputSchema: {
        jobId: z.string().min(1).describe("Job ID of the running job to cancel."),
        reason: z.string().optional().describe("Optional cancellation reason."),
      },
    },
    async (args) => {
      const snapshot = await jobManager.cancel(args.jobId, args.reason);
      if (!snapshot) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                { type: "error", message: `Unknown jobId: ${args.jobId}` },
                null,
                2,
              ),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(snapshot, null, 2),
          },
        ],
      };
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

  return { server, jobManager };
}

export async function startMcpServer(defaults: McpServerDefaults = {}): Promise<void> {
  const { server, jobManager } = createMcpServer(defaults);
  const transport = new StdioServerTransport();
  transport.onclose = () => {
    jobManager.cancelAll("MCP transport closed");
  };
  await server.connect(transport);
}
