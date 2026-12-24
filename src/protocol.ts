import type {
  JSONRPCError,
  JSONRPCErrorError,
  JSONRPCMessage,
  JSONRPCNotification,
  JSONRPCRequest,
  JSONRPCResponse,
  RequestId,
  v2,
} from "./protocol/generated.js";

export type * from "./protocol/generated.js";

export type Account = v2.Account;
export type AskForApproval = v2.AskForApproval;
export type CommandExecutionRequestApprovalParams = v2.CommandExecutionRequestApprovalParams;
export type CommandExecutionRequestApprovalResponse = v2.CommandExecutionRequestApprovalResponse;
export type ConfigReadParams = v2.ConfigReadParams;
export type ConfigReadResponse = v2.ConfigReadResponse;
export type ConfigRequirementsReadResponse = v2.ConfigRequirementsReadResponse;
export type FileChangeRequestApprovalParams = v2.FileChangeRequestApprovalParams;
export type FileChangeRequestApprovalResponse = v2.FileChangeRequestApprovalResponse;
export type GetAccountParams = v2.GetAccountParams;
export type GetAccountResponse = v2.GetAccountResponse;
export type ItemCompletedNotification = v2.ItemCompletedNotification;
export type McpServerElicitationRequestParams = v2.McpServerElicitationRequestParams;
export type McpServerElicitationRequestResponse = v2.McpServerElicitationRequestResponse;
export type PermissionsRequestApprovalParams = v2.PermissionsRequestApprovalParams;
export type PermissionsRequestApprovalResponse = v2.PermissionsRequestApprovalResponse;
export type SandboxMode = v2.SandboxMode;
export type ThreadItem = v2.ThreadItem;
export type ThreadResumeParams = v2.ThreadResumeParams;
export type ThreadResumeResponse = v2.ThreadResumeResponse;
export type ThreadStartParams = v2.ThreadStartParams;
export type ThreadStartResponse = v2.ThreadStartResponse;
export type ThreadTokenUsage = v2.ThreadTokenUsage;
export type ThreadTokenUsageUpdatedNotification = v2.ThreadTokenUsageUpdatedNotification;
export type TokenUsageBreakdown = v2.TokenUsageBreakdown;
export type ToolRequestUserInputParams = v2.ToolRequestUserInputParams;
export type ToolRequestUserInputResponse = v2.ToolRequestUserInputResponse;
export type Turn = v2.Turn;
export type TurnCompletedNotification = v2.TurnCompletedNotification;
export type TurnInterruptParams = v2.TurnInterruptParams;
export type TurnInterruptResponse = v2.TurnInterruptResponse;
export type TurnStartParams = v2.TurnStartParams;
export type TurnStartResponse = v2.TurnStartResponse;
export type TurnStartedNotification = v2.TurnStartedNotification;
export type UserInput = v2.UserInput;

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
