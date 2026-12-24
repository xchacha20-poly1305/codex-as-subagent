// GENERATED CODE! DO NOT MODIFY BY HAND!
// Generated from codex app-server generate-json-schema (codex_app_server_protocol.schemas.json).

import type { RequestId } from "./RequestId.js";

export type W3cTraceContext = {
  traceparent?: string | null;
  tracestate?: string | null;
};

export type JSONRPCErrorError = {
  code: number;
  data?: unknown;
  message: string;
};

/** A request that expects a response. */
export type JSONRPCRequest = {
  id: RequestId;
  method: string;
  params?: unknown;
  trace?: W3cTraceContext | null;
};

/** A notification which does not expect a response. */
export type JSONRPCNotification = {
  method: string;
  params?: unknown;
};

/** A successful (non-error) response to a request. */
export type JSONRPCResponse = {
  id: RequestId;
  result: unknown;
};

/** A response to a request that indicates an error occurred. */
export type JSONRPCError = {
  error: JSONRPCErrorError;
  id: RequestId;
};

/** Refers to any valid JSON-RPC object that can be decoded off the wire, or encoded to be sent. */
export type JSONRPCMessage = JSONRPCRequest | JSONRPCNotification | JSONRPCResponse | JSONRPCError;
