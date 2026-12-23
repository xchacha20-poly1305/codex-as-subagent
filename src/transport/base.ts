import type { JsonRpcMessage } from "../protocol.js";

export interface JsonRpcTransport {
  readonly endpoint: string;
  send(message: JsonRpcMessage): void;
  onMessage(handler: (message: JsonRpcMessage) => void): void;
  onClose(handler: (error?: Error) => void): void;
  close(): Promise<void>;
}
