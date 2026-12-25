import type { SandboxMode } from "./protocol.js";

export type { SandboxMode };

export type ApprovalPolicy = "untrusted" | "on-request" | "never";

export type ReasoningEffort =
  | "none"
  | "minimal"
  | "low"
  | "medium"
  | "high"
  | "xhigh"
  | "max"
  | "ultra"
  | "persistent";

export type ServiceTier = "priority" | "default" | "flex";

export type ServiceTierInput = ServiceTier | "fast";

export type BackendKind = "daemon" | "stdio";

export interface DaemonOptions {
  /** Explicit daemon URL: unix://[path], ws://host:port, or wss://host:port */
  daemon?: string;
  /** Disable daemon completely and go straight to local CLI stdio fallback */
  noDaemon?: boolean;
  /** Optional bearer/capability token for remote ws:// or wss:// daemons */
  daemonToken?: string;
  /** Path or command name of the codex binary (default: "codex") */
  codexBin?: string;
  /** Timeout in ms for daemon connect + initialize handshake (default: 2500) */
  connectTimeoutMs?: number;
}

export interface SubagentProfile {
  name: string;
  description?: string;
  model?: string;
  effort?: ReasoningEffort;
  serviceTier?: ServiceTier;
  sandbox?: SandboxMode;
  approval?: ApprovalPolicy;
  alwaysApprove?: boolean;
  ephemeral?: boolean;
  developerInstructions?: string;
  source: "builtin" | "user" | "project" | "custom";
  filePath?: string;
}

export interface RunOptions extends DaemonOptions {
  prompt: string;
  threadId?: string;
  profile?: string;
  profileDir?: string;
  cwd?: string;
  model?: string;
  effort?: ReasoningEffort;
  serviceTier?: ServiceTierInput;
  fast?: boolean;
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

export interface TokenUsageSummary {
  inputTokens: number;
  cachedInputTokens: number;
  cacheWriteInputTokens: number;
  outputTokens: number;
  reasoningOutputTokens: number;
  totalTokens: number;
  modelContextWindow?: number | null;
}

export interface DeclinedApprovalRecord {
  method: string;
  summary: string;
}

export interface FileChangeRecord {
  path: string;
  kind?: string;
}

export interface RunResult {
  text: string;
  threadId: string;
  turnId: string;
  status: "completed" | "interrupted" | "failed";
  backend: BackendKind;
  endpoint: string;
  fallbackReason?: string;
  model?: string;
  serviceTier?: ServiceTier;
  profile?: string;
  durationMs: number;
  usage?: TokenUsageSummary;
  changedFiles?: FileChangeRecord[];
  declinedApprovals?: DeclinedApprovalRecord[];
  error?: string;
}

export interface ErrorOutput {
  type: "error";
  message: string;
  code?: string;
  backend?: BackendKind;
  threadId?: string;
}

export interface AccountStatus {
  type: string;
  email?: string;
  planType?: string;
  planDisplayName?: string;
  isBusiness: boolean;
  isEnterprise: boolean;
  workspaceName?: string;
}

export interface FastModeStatus {
  configuredServiceTier: string | null;
  enabledByDefault: boolean;
  allowed: boolean;
  recommended: boolean;
  requiresUserConfirmation: boolean;
  promoActive: boolean;
  freePromoUntil: string;
  reason: string;
}

export interface BackendStatus {
  daemon: {
    endpoint: string;
    available: boolean;
    version?: string;
    userAgent?: string;
    error?: string;
  };
  cli: {
    bin: string;
    available: boolean;
    version?: string;
    error?: string;
  };
  account?: AccountStatus;
  fastMode?: FastModeStatus;
}

export type JobStatus = "running" | "completed" | "interrupted" | "cancelled" | "failed";

export interface JobSnapshot {
  jobId: string;
  status: JobStatus;
  startedAt: string;
  finishedAt?: string;
  elapsedMs: number;
  promptPreview: string;
  profile?: string;
  threadId?: string;
  cwd?: string;
  result?: RunResult;
  error?: string;
}
