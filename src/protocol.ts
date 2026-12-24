import type {
  JSONRPCError,
  JSONRPCErrorError,
  JSONRPCMessage,
  JSONRPCNotification,
  JSONRPCRequest,
  JSONRPCResponse,
} from "./protocol/generated/jsonrpc.js";
import type { RequestId } from "./protocol/generated/RequestId.js";

export type * from "./protocol/generated/index.js";
export type * from "./protocol/generated/jsonrpc.js";
export type { JsonValue } from "./protocol/generated/serde_json/JsonValue.js";
export type {
  Account,
  AskForApproval,
  CommandExecutionRequestApprovalParams,
  CommandExecutionRequestApprovalResponse,
  ConfigReadParams,
  ConfigReadResponse,
  ConfigRequirementsReadResponse,
  FileChangeRequestApprovalParams,
  FileChangeRequestApprovalResponse,
  GetAccountParams,
  GetAccountResponse,
  ItemCompletedNotification,
  McpServerElicitationRequestParams,
  McpServerElicitationRequestResponse,
  PermissionsRequestApprovalParams,
  PermissionsRequestApprovalResponse,
  SandboxMode,
  ThreadItem,
  ThreadResumeParams,
  ThreadResumeResponse,
  ThreadStartParams,
  ThreadStartResponse,
  ThreadTokenUsage,
  ThreadTokenUsageUpdatedNotification,
  TokenUsageBreakdown,
  ToolRequestUserInputParams,
  ToolRequestUserInputResponse,
  Turn,
  TurnCompletedNotification,
  TurnInterruptParams,
  TurnInterruptResponse,
  TurnStartParams,
  TurnStartResponse,
  TurnStartedNotification,
  UserInput,
} from "./protocol/generated/v2/index.js";

/**
 * Codex App-Server uses JSON-RPC without the `"jsonrpc": "2.0"` field.
 * These aliases map directly to the types generated from `codex app-server generate-json-schema`.
 */
export type JsonRpcId = RequestId;
export type JsonRpcRequest = JSONRPCRequest;
export type JsonRpcNotification = JSONRPCNotification;
export type JsonRpcError = JSONRPCErrorError;
export type JsonRpcSuccessResponse = JSONRPCResponse;
export type JsonRpcErrorResponse = JSONRPCError;
export type JsonRpcMessage = JSONRPCMessage;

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
