import path from "node:path";
import {
  type ApplyPatchApprovalResponse,
  type CommandExecutionRequestApprovalResponse,
  type ConfigReadParams,
  type ConfigReadResponse,
  type ConfigRequirementsReadResponse,
  type ExecCommandApprovalResponse,
  type FileChangeRequestApprovalResponse,
  type GetAccountParams,
  type GetAccountResponse,
  type InitializeParams,
  type InitializeResponse,
  isJsonRpcNotification,
  isJsonRpcRequest,
  isJsonRpcResponse,
  type ItemCompletedNotification,
  type JsonRpcId,
  type JsonRpcMessage,
  type JsonRpcRequest,
  type JsonValue,
  type McpServerElicitationRequestResponse,
  type PermissionsRequestApprovalResponse,
  type ThreadItem,
  type ThreadResumeParams,
  type ThreadResumeResponse,
  type ThreadStartParams,
  type ThreadStartResponse,
  type ThreadTokenUsage,
  type ThreadTokenUsageUpdatedNotification,
  type ToolRequestUserInputResponse,
  type TurnCompletedNotification,
  type TurnInterruptParams,
  type TurnStartedNotification,
  type TurnStartParams,
  type TurnStartResponse,
  type UserInput,
} from "./protocol.js";
import type { JsonRpcTransport } from "./transport/base.js";
import type {
  ApprovalPolicy,
  DeclinedApprovalRecord,
  FileChangeRecord,
  ReasoningEffort,
  SandboxMode,
  ServiceTier,
  TokenUsageSummary,
} from "./types.js";
import { PACKAGE_VERSION } from "./version.js";

export interface TurnExecutionParams {
  prompt: string;
  threadId?: string;
  cwd?: string;
  model?: string;
  effort?: ReasoningEffort;
  serviceTier?: ServiceTier;
  images?: string[];
  sandbox?: SandboxMode;
  approval?: ApprovalPolicy;
  alwaysApprove?: boolean;
  yolo?: boolean;
  ephemeral?: boolean;
  developerInstructions?: string;
  outputSchema?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface TurnExecutionResult {
  text: string;
  threadId: string;
  turnId: string;
  status: "completed" | "interrupted" | "failed";
  model?: string;
  serviceTier?: ServiceTier;
  durationMs: number;
  usage?: TokenUsageSummary;
  changedFiles?: FileChangeRecord[];
  declinedApprovals?: DeclinedApprovalRecord[];
  error?: string;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer?: NodeJS.Timeout;
}

function summarizeApprovalParams(method: string, params: unknown): string {
  if (!params || typeof params !== "object") return method;
  const record = params as Record<string, unknown>;
  if (typeof record.command === "string") return `command: ${record.command}`;
  if (Array.isArray(record.command)) return `command: ${record.command.join(" ")}`;
  if (typeof record.reason === "string") return record.reason;
  if (typeof record.message === "string") return record.message;
  return method;
}

function buildUserInputs(prompt: string, images: string[] | undefined, cwd: string): UserInput[] {
  const inputs: UserInput[] = [{ type: "text", text: prompt, text_elements: [] }];
  if (!images || images.length === 0) return inputs;
  for (const img of images) {
    if (img.startsWith("http://") || img.startsWith("https://") || img.startsWith("data:")) {
      inputs.push({ type: "image", url: img });
    } else {
      inputs.push({ type: "localImage", path: path.resolve(cwd, img) });
    }
  }
  return inputs;
}

function extractFileChanges(item: ThreadItem): FileChangeRecord[] {
  if (item.type !== "fileChange" || !Array.isArray(item.changes)) return [];
  const results: FileChangeRecord[] = [];
  for (const ch of item.changes) {
    if (typeof ch.path !== "string") continue;
    const rawKind = ch.kind as string | { type?: string } | undefined;
    let kind: string | undefined;
    if (typeof rawKind === "string") kind = rawKind;
    else if (rawKind && typeof rawKind === "object" && typeof rawKind.type === "string") {
      kind = rawKind.type;
    }
    results.push(kind ? { path: ch.path, kind } : { path: ch.path });
  }
  return results;
}

function mapUsage(raw: ThreadTokenUsage): TokenUsageSummary {
  const src = raw.last ?? raw.total;
  return {
    inputTokens: src.inputTokens,
    cachedInputTokens: src.cachedInputTokens,
    cacheWriteInputTokens: src.cacheWriteInputTokens ?? 0,
    outputTokens: src.outputTokens,
    reasoningOutputTokens: src.reasoningOutputTokens ?? 0,
    totalTokens: src.totalTokens,
    modelContextWindow: raw.modelContextWindow ?? null,
  };
}

export class AppServerClient {
  private nextId = 1;
  private readonly pending = new Map<JsonRpcId, PendingRequest>();
  private readonly notificationHandlers = new Set<(method: string, params: unknown) => void>();
  private serverRequestHandler?: (req: JsonRpcRequest) => void;
  private closed = false;
  private closeError?: Error;

  constructor(private readonly transport: JsonRpcTransport) {
    this.transport.onMessage((msg) => this.handleMessage(msg));
    this.transport.onClose((err) => {
      this.closed = true;
      this.closeError = err;
      const reason = err ?? new Error("App-server connection closed");
      for (const [, p] of this.pending) {
        if (p.timer) clearTimeout(p.timer);
        p.reject(reason);
      }
      this.pending.clear();
    });
  }

  private handleMessage(msg: JsonRpcMessage): void {
    if (isJsonRpcResponse(msg)) {
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (entry.timer) clearTimeout(entry.timer);
      if ("error" in msg) {
        entry.reject(new Error(`RPC error (${msg.error.code}): ${msg.error.message}`));
      } else {
        entry.resolve(msg.result);
      }
      return;
    }

    if (isJsonRpcRequest(msg)) {
      if (this.serverRequestHandler) {
        this.serverRequestHandler(msg);
      } else {
        this.sendError(msg.id, -32601, `Unhandled server request: ${msg.method}`);
      }
      return;
    }

    if (isJsonRpcNotification(msg)) {
      for (const handler of this.notificationHandlers) {
        handler(msg.method, msg.params);
      }
    }
  }

  request<T = unknown>(method: string, params?: unknown, timeoutMs?: number): Promise<T> {
    if (this.closed) {
      return Promise.reject(this.closeError ?? new Error("App-server transport is closed"));
    }
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      let timer: NodeJS.Timeout | undefined;
      if (timeoutMs && timeoutMs > 0) {
        timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error(`RPC request "${method}" timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        timer.unref();
      }
      this.pending.set(id, {
        resolve: (v) => resolve(v as T),
        reject,
        timer,
      });
      try {
        this.transport.send({ id, method, params });
      } catch (err) {
        this.pending.delete(id);
        if (timer) clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  notify(method: string, params?: unknown): void {
    if (this.closed) return;
    this.transport.send(params === undefined ? { method } : { method, params });
  }

  private sendResult(id: JsonRpcId, result: unknown): void {
    if (this.closed) return;
    this.transport.send({ id, result });
  }

  private sendError(id: JsonRpcId, code: number, message: string): void {
    if (this.closed) return;
    this.transport.send({ id, error: { code, message } });
  }

  async initialize(timeoutMs = 5000): Promise<InitializeResponse> {
    const params: InitializeParams = {
      clientInfo: {
        name: "codex-as-subagent",
        title: "Codex as Subagent",
        version: PACKAGE_VERSION,
      },
      capabilities: {
        experimentalApi: true,
        requestAttestation: false,
      },
    };
    const res = await this.request<InitializeResponse>("initialize", params, timeoutMs);
    this.notify("initialized");
    return res;
  }

  async getAccount(timeoutMs = 5000): Promise<GetAccountResponse> {
    const params: GetAccountParams = { refreshToken: false };
    return await this.request<GetAccountResponse>("account/read", params, timeoutMs);
  }

  async getConfig(timeoutMs = 5000): Promise<ConfigReadResponse> {
    const params: ConfigReadParams = {};
    return await this.request<ConfigReadResponse>("config/read", params, timeoutMs);
  }

  async getConfigRequirements(timeoutMs = 5000): Promise<ConfigRequirementsReadResponse> {
    return await this.request<ConfigRequirementsReadResponse>(
      "configRequirements/read",
      {},
      timeoutMs,
    );
  }

  async runTurn(params: TurnExecutionParams): Promise<TurnExecutionResult> {
    const startedAt = Date.now();
    const cwd = params.cwd ? path.resolve(params.cwd) : process.cwd();
    const effectiveAlwaysApprove = Boolean(params.alwaysApprove || params.yolo);
    const effectiveSandbox: SandboxMode | undefined = params.yolo
      ? "danger-full-access"
      : params.sandbox;
    const effectiveApproval: ApprovalPolicy | undefined =
      params.approval ?? (effectiveAlwaysApprove ? "never" : undefined);

    const declinedApprovals: DeclinedApprovalRecord[] = [];

    // Register non-interactive server request handler so the turn can NEVER hang waiting for user input.
    this.serverRequestHandler = (req) => {
      switch (req.method) {
        case "item/commandExecution/requestApproval": {
          if (effectiveAlwaysApprove) {
            const response: CommandExecutionRequestApprovalResponse = { decision: "accept" };
            this.sendResult(req.id, response);
          } else {
            declinedApprovals.push({
              method: req.method,
              summary: summarizeApprovalParams(req.method, req.params),
            });
            const response: CommandExecutionRequestApprovalResponse = { decision: "decline" };
            this.sendResult(req.id, response);
          }
          break;
        }
        case "item/fileChange/requestApproval": {
          if (effectiveAlwaysApprove) {
            const response: FileChangeRequestApprovalResponse = { decision: "accept" };
            this.sendResult(req.id, response);
          } else {
            declinedApprovals.push({
              method: req.method,
              summary: summarizeApprovalParams(req.method, req.params),
            });
            const response: FileChangeRequestApprovalResponse = { decision: "decline" };
            this.sendResult(req.id, response);
          }
          break;
        }
        case "item/permissions/requestApproval": {
          declinedApprovals.push({
            method: req.method,
            summary: summarizeApprovalParams(req.method, req.params),
          });
          const response: PermissionsRequestApprovalResponse = { permissions: {}, scope: "turn" };
          this.sendResult(req.id, response);
          break;
        }
        case "item/tool/requestUserInput": {
          declinedApprovals.push({
            method: req.method,
            summary: "tool requested interactive user input",
          });
          const response: ToolRequestUserInputResponse = { answers: {} };
          this.sendResult(req.id, response);
          break;
        }
        case "mcpServer/elicitation/request": {
          declinedApprovals.push({
            method: req.method,
            summary: "MCP server requested interactive elicitation",
          });
          const response: McpServerElicitationRequestResponse = {
            action: "decline",
            content: null,
            _meta: null,
          };
          this.sendResult(req.id, response);
          break;
        }
        case "execCommandApproval": {
          if (effectiveAlwaysApprove) {
            const response: ExecCommandApprovalResponse = { decision: "approved" };
            this.sendResult(req.id, response);
          } else {
            declinedApprovals.push({
              method: req.method,
              summary: summarizeApprovalParams(req.method, req.params),
            });
            const response: ExecCommandApprovalResponse = {
              decision: {
                denied: { rejection: "Declined in non-interactive subagent mode" },
              },
            };
            this.sendResult(req.id, response);
          }
          break;
        }
        case "applyPatchApproval": {
          if (effectiveAlwaysApprove) {
            const response: ApplyPatchApprovalResponse = { decision: "approved" };
            this.sendResult(req.id, response);
          } else {
            declinedApprovals.push({
              method: req.method,
              summary: summarizeApprovalParams(req.method, req.params),
            });
            const response: ApplyPatchApprovalResponse = {
              decision: {
                denied: { rejection: "Declined in non-interactive subagent mode" },
              },
            };
            this.sendResult(req.id, response);
          }
          break;
        }
        default: {
          this.sendError(
            req.id,
            -32601,
            `Unsupported interactive server request in non-interactive subagent mode: ${req.method}`,
          );
        }
      }
    };

    // Start or resume thread. Omit optional overrides so ~/.codex/config.toml defaults are inherited.
    let threadRes: ThreadStartResponse | ThreadResumeResponse;
    if (params.threadId) {
      const resumeParams: ThreadResumeParams = {
        threadId: params.threadId,
        cwd,
        excludeTurns: true,
      };
      if (params.model !== undefined) resumeParams.model = params.model;
      if (params.serviceTier !== undefined) resumeParams.serviceTier = params.serviceTier;
      if (effectiveSandbox !== undefined) resumeParams.sandbox = effectiveSandbox;
      if (effectiveApproval !== undefined) resumeParams.approvalPolicy = effectiveApproval;
      if (params.developerInstructions !== undefined) {
        resumeParams.developerInstructions = params.developerInstructions;
      }
      threadRes = await this.request<ThreadResumeResponse>("thread/resume", resumeParams);
    } else {
      const startParams: ThreadStartParams = { cwd };
      if (params.model !== undefined) startParams.model = params.model;
      if (params.serviceTier !== undefined) startParams.serviceTier = params.serviceTier;
      if (effectiveSandbox !== undefined) startParams.sandbox = effectiveSandbox;
      if (effectiveApproval !== undefined) startParams.approvalPolicy = effectiveApproval;
      if (params.developerInstructions !== undefined) {
        startParams.developerInstructions = params.developerInstructions;
      }
      if (params.ephemeral !== undefined) startParams.ephemeral = params.ephemeral;
      threadRes = await this.request<ThreadStartResponse>("thread/start", startParams);
    }

    const threadId = threadRes.thread?.id;
    if (!threadId) {
      throw new Error("App-server returned a thread response without thread.id");
    }
    const resolvedModel = threadRes.model ?? params.model;

    let activeTurnId: string | undefined;
    let finalAnswerText = "";
    let latestAgentText = "";
    let usage: TokenUsageSummary | undefined;
    const changedFiles: FileChangeRecord[] = [];
    const seenFiles = new Set<string>();

    const recordChanges = (item: ThreadItem) => {
      for (const ch of extractFileChanges(item)) {
        const key = `${ch.kind ?? ""}:${ch.path}`;
        if (!seenFiles.has(key)) {
          seenFiles.add(key);
          changedFiles.push(ch);
        }
      }
    };

    const recordAgentMessage = (item: ThreadItem) => {
      if (item.type !== "agentMessage" || typeof item.text !== "string") return;
      latestAgentText = item.text;
      if (item.phase === "final_answer") {
        finalAnswerText = item.text;
      }
    };

    return await new Promise<TurnExecutionResult>((resolve, reject) => {
      let settled = false;
      let timeoutHandle: NodeJS.Timeout | undefined;

      const cleanup = () => {
        this.notificationHandlers.delete(onNotification);
        if (timeoutHandle) clearTimeout(timeoutHandle);
        params.signal?.removeEventListener("abort", onAbort);
      };

      const finishResolve = (result: TurnExecutionResult) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(result);
      };

      const finishReject = (err: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      };

      const interruptTurn = async (reason: string) => {
        if (activeTurnId && !this.closed) {
          try {
            const interruptParams: TurnInterruptParams = { threadId, turnId: activeTurnId };
            await this.request("turn/interrupt", interruptParams, 2000);
          } catch {
            // Best-effort interrupt
          }
        }
        finishReject(new Error(reason));
      };

      const onAbort = () => {
        const msg =
          params.signal?.reason instanceof Error
            ? params.signal.reason.message
            : "Turn aborted by caller";
        void interruptTurn(msg);
      };

      if (params.signal) {
        if (params.signal.aborted) {
          onAbort();
          return;
        }
        params.signal.addEventListener("abort", onAbort, { once: true });
      }

      if (params.timeoutMs && params.timeoutMs > 0) {
        timeoutHandle = setTimeout(() => {
          void interruptTurn(`Turn timed out after ${params.timeoutMs}ms`);
        }, params.timeoutMs);
        timeoutHandle.unref();
      }

      const onNotification = (method: string, notifParams: unknown) => {
        if (!notifParams || typeof notifParams !== "object") return;
        const p = notifParams as Record<string, unknown>;
        if (p.threadId !== threadId) return;

        if (method === "turn/started") {
          const { turn } = notifParams as TurnStartedNotification;
          if (turn?.id && !activeTurnId) activeTurnId = turn.id;
          return;
        }

        if (method === "item/completed") {
          const { item } = notifParams as ItemCompletedNotification;
          if (!item) return;
          recordAgentMessage(item);
          recordChanges(item);
          return;
        }

        if (method === "thread/tokenUsage/updated") {
          const { tokenUsage } = notifParams as ThreadTokenUsageUpdatedNotification;
          if (tokenUsage) usage = mapUsage(tokenUsage);
          return;
        }

        if (method === "turn/completed") {
          const { turn } = notifParams as TurnCompletedNotification;
          if (!turn) return;
          if (activeTurnId && turn.id !== activeTurnId) return;
          activeTurnId = turn.id;

          if (Array.isArray(turn.items)) {
            for (const item of turn.items) {
              recordAgentMessage(item);
              recordChanges(item);
            }
          }

          const status: "completed" | "interrupted" | "failed" =
            turn.status === "completed" || turn.status === "interrupted"
              ? turn.status
              : "failed";

          const text = finalAnswerText || latestAgentText;
          const durationMs =
            typeof turn.durationMs === "number" ? turn.durationMs : Date.now() - startedAt;

          const result: TurnExecutionResult = {
            text,
            threadId,
            turnId: turn.id,
            status,
            model: resolvedModel,
            ...(params.serviceTier ? { serviceTier: params.serviceTier } : {}),
            durationMs,
            ...(usage ? { usage } : {}),
            ...(changedFiles.length > 0 ? { changedFiles } : {}),
            ...(declinedApprovals.length > 0 ? { declinedApprovals } : {}),
            ...(turn.error?.message ? { error: turn.error.message } : {}),
          };
          finishResolve(result);
        }
      };

      this.notificationHandlers.add(onNotification);

      // Register close listener in case the server drops mid-turn.
      this.transport.onClose((err) => {
        if (!settled) {
          finishReject(err ?? new Error("App-server disconnected before turn completed"));
        }
      });

      const turnStartParams: TurnStartParams = {
        threadId,
        input: buildUserInputs(params.prompt, params.images, cwd),
        cwd,
      };
      if (params.model !== undefined) turnStartParams.model = params.model;
      if (params.effort !== undefined) turnStartParams.effort = params.effort;
      if (params.serviceTier !== undefined) turnStartParams.serviceTier = params.serviceTier;
      if (effectiveApproval !== undefined) turnStartParams.approvalPolicy = effectiveApproval;
      if (params.outputSchema !== undefined) {
        turnStartParams.outputSchema = params.outputSchema as JsonValue;
      }

      this.request<TurnStartResponse>("turn/start", turnStartParams)
        .then((turnRes) => {
          if (turnRes?.turn?.id && !activeTurnId) {
            activeTurnId = turnRes.turn.id;
          }
        })
        .catch((err) => {
          finishReject(err instanceof Error ? err : new Error(String(err)));
        });
    });
  }

  async close(): Promise<void> {
    await this.transport.close();
  }
}
