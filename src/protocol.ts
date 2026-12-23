export type JsonRpcId = number | string;

/**
 * Codex App-Server uses JSON-RPC without the `"jsonrpc": "2.0"` field.
 */
export interface JsonRpcRequest {
  id: JsonRpcId;
  method: string;
  params?: unknown;
}

export interface JsonRpcNotification {
  method: string;
  params?: unknown;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcSuccessResponse {
  id: JsonRpcId;
  result: unknown;
}

export interface JsonRpcErrorResponse {
  id: JsonRpcId;
  error: JsonRpcError;
}

export type JsonRpcMessage =
  | JsonRpcRequest
  | JsonRpcNotification
  | JsonRpcSuccessResponse
  | JsonRpcErrorResponse;

export function isJsonRpcResponse(
  msg: JsonRpcMessage,
): msg is JsonRpcSuccessResponse | JsonRpcErrorResponse {
  return "id" in msg && !("method" in msg);
}

export function isJsonRpcRequest(msg: JsonRpcMessage): msg is JsonRpcRequest {
  return "id" in msg && "method" in msg;
}

export function isJsonRpcNotification(msg: JsonRpcMessage): msg is JsonRpcNotification {
  return !("id" in msg) && "method" in msg;
}

export interface InitializeResponse {
  userAgent?: string;
  [key: string]: unknown;
}

export interface ThreadStartResponse {
  thread: {
    id: string;
    [key: string]: unknown;
  };
  model?: string;
  cwd?: string;
  [key: string]: unknown;
}

export interface TurnStartResponse {
  turn: {
    id: string;
    status?: string;
    [key: string]: unknown;
  };
}

export type UserInput =
  | { type: "text"; text: string; text_elements: unknown[] }
  | { type: "localImage"; path: string }
  | { type: "image"; url: string };

export interface WireTokenUsageBreakdown {
  totalTokens: number;
  inputTokens: number;
  cachedInputTokens: number;
  cacheWriteInputTokens?: number;
  outputTokens: number;
  reasoningOutputTokens?: number;
}

export interface WireThreadTokenUsage {
  total: WireTokenUsageBreakdown;
  last: WireTokenUsageBreakdown;
  modelContextWindow?: number | null;
}

export interface WireThreadItem {
  type: string;
  id?: string;
  text?: string;
  phase?: string | null;
  changes?: Array<{
    path?: string;
    kind?: string | { type?: string };
  }>;
  [key: string]: unknown;
}

export interface WireTurn {
  id: string;
  status: "completed" | "interrupted" | "failed" | "inProgress";
  items?: WireThreadItem[];
  error?: { message?: string; [key: string]: unknown } | null;
  durationMs?: number | null;
}

export interface GetAccountResponse {
  account: {
    type: string;
    email?: string | null;
    planType?: string | null;
    workspaceName?: string | null;
  } | null;
  userId?: string | null;
  requiresOpenaiAuth?: boolean;
}

export interface ConfigReadResponse {
  config?: {
    model?: string | null;
    service_tier?: string | null;
    features?: Record<string, unknown> | null;
    [key: string]: unknown;
  };
}

export interface ConfigRequirementsReadResponse {
  supportsIndependentSpeedModes?: boolean;
  requirements?: {
    featureRequirements?: Record<string, boolean> | null;
    [key: string]: unknown;
  } | null;
}
