// GENERATED CODE! DO NOT MODIFY BY HAND!
// Generated from codex-cli 0.180.0 via `npm run generate:protocol`
// Sources: `codex app-server generate-ts --experimental` + `codex app-server generate-json-schema --experimental`

/**
 * A path that is guaranteed to be absolute and normalized (though it is not
 * guaranteed to be canonicalized or exist on the filesystem).
 *
 * IMPORTANT: When deserializing an `AbsolutePathBuf`, a base path must be set
 * using [AbsolutePathBufGuard::new]. If no base path is set, the
 * deserialization will fail unless the path being deserialized is already
 * absolute.
 */
export type AbsolutePathBuf = string;
export type AgentMessageInputContent = { "type": "input_text", text: string, } | { "type": "encrypted_content", encrypted_content: string, };
export type AgentPath = string;
export type ApplyPatchApprovalParams = { conversationId: ThreadId,
/**
 * Use to correlate this with [codex_protocol::protocol::PatchApplyBeginEvent]
 * and [codex_protocol::protocol::PatchApplyEndEvent].
 */
callId: string, fileChanges: { [key in string]?: FileChange },
/**
 * Optional explanatory reason (e.g. request for extra write access).
 */
reason: string | null,
/**
 * When set, the agent is asking the user to allow writes under this root
 * for the remainder of the session (unclear if this is honored today).
 */
grantRoot: string | null, };
export type ApplyPatchApprovalResponse = { decision: ReviewDecision, };
/**
 * Selects which part of the active context is charged against
 * `model_auto_compact_token_limit`.
 */
export type AutoCompactTokenLimitScope = "total" | "body_after_prefix";
export type ClientInfo = { name: string, title: string | null, version: string, };
/**
 * Collaboration mode for a Codex session.
 */
export type CollaborationMode = { mode: ModeKind, settings: Settings, };
/**
 * Reasoning settings interpreted by the backend for the routed model.
 */
export type ConfigurationReasoning = { effort: ReasoningEffort, };
export type ContentItem = { "type": "input_text", text: string, } | { "type": "input_image", detail?: ImageDetail, } & ({ image_url: string, } | { file_id: string, }) | { "type": "input_audio", } & ({ audio_url: string, } | { file_id: string, }) | { "type": "output_text", text: string, annotations?: unknown[], logprobs?: unknown[], };
export type ExecCommandApprovalParams = { conversationId: ThreadId,
/**
 * Use to correlate this with [codex_protocol::protocol::ExecCommandBeginEvent]
 * and [codex_protocol::protocol::ExecCommandEndEvent].
 */
callId: string,
/**
 * Identifier for this specific approval callback.
 */
approvalId: string | null, command: Array<string>, cwd: string, reason: string | null, parsedCmd: Array<ParsedCommand>, };
export type ExecCommandApprovalResponse = { decision: ReviewDecision, };
/**
 * Proposed execpolicy change to allow commands starting with this prefix.
 *
 * The `command` tokens form the prefix that would be added as an execpolicy
 * `prefix_rule(..., decision="allow")`, letting the agent bypass approval for
 * commands that start with this token sequence.
 */
export type ExecPolicyAmendment = Array<string>;
export type FileChange = { "type": "add", content: string, } | { "type": "delete", content: string, } | { "type": "update", unified_diff: string, move_path: string | null, };
export type ForcedLoginMethod = "chatgpt" | "api";
export type FunctionCallOutputBody = string | Array<FunctionCallOutputContentItem>;
/**
 * Responses API compatible content items that can be returned by a tool call.
 * This is a subset of ContentItem with the types we support as function call outputs.
 */
export type FunctionCallOutputContentItem = { "type": "input_text", text: string, } | { "type": "input_image", detail?: ImageDetail, } & ({ image_url: string, } | { file_id: string, }) | { "type": "input_audio", } & ({ audio_url: string, } | { file_id: string, }) | { "type": "encrypted_content", encrypted_content: string, };
export type ImageDetail = "auto" | "low" | "high" | "original";
export type ImageGenerationFailure = { "type": "usageLimitExceeded", limitId: string, resetsAt: number | null, };
/**
 * An image file read for this request, with the path as it appears on the source computer.
 */
export type ImageGenerationInputImage = { path: LegacyAppPathString,
/**
 * Lowercase SHA-256 of the file bytes read before image normalization.
 */
sha256: string, };
export type ImageGenerationItem = { id: string, status: string, revisedPrompt: string | null, transparentBackground?: boolean, failure: ImageGenerationFailure | null, savedPath?: AbsolutePathBuf,
/**
 * Observed file inputs for a completed generation, absent on older items.
 */
inputImages?: Array<ImageGenerationInputImage>,
/**
 * Image generation identifier for the generated image, when provided by the image backend.
 */
generationId: string | null,
/**
 * Per-image metadata selected by the backend for the receiving surface.
 */
imageMetadata?: { [key in string]?: JsonValue }, } & ({ fileId: string, } | { result: string, });
/**
 * Client-declared capabilities negotiated during initialize.
 */
export type InitializeCapabilities = {
/**
 * Present `humanCommand` approvals to a person and return only a one-time decision.
 * Requires `experimentalApi`. Pending requests can be replayed to compatible clients.
 */
requiredHumanApproval?: boolean,
/**
 * Use explicit gateway OAuth login instead of automatic browser authorization.
 * Applies to this app-server's gateway runtime; later connections cannot undo it.
 */
explicitGatewayOauth?: boolean,
/**
 * Opt into receiving experimental API methods and fields.
 */
experimentalApi: boolean,
/**
 * Opt into `attestation/generate` requests for upstream `x-oai-attestation`.
 */
requestAttestation: boolean,
/**
 * Legacy opt-in for the `openai/form` MCP extension.
 *
 * New clients should declare `openai/form` in [`Self::extensions`].
 */
mcpServerOpenaiFormElicitation?: boolean,
/**
 * Exact notification method names that should be suppressed for this
 * connection (for example `thread/started`).
 */
optOutNotificationMethods?: Array<string> | null,
/**
 * MCP extension settings declared by the app-server client.
 */
extensions?: { [key in string]?: JsonValue } | null, };
export type InitializeParams = { clientInfo: ClientInfo, capabilities: InitializeCapabilities | null, };
export type InitializeResponse = { userAgent: string,
/**
 * Absolute path to the server's $CODEX_HOME directory.
 */
codexHome: AbsolutePathBuf,
/**
 * Platform family for the running app-server target, for example
 * `"unix"` or `"windows"`.
 */
platformFamily: string,
/**
 * Operating system for the running app-server target, for example
 * `"macos"`, `"linux"`, or `"windows"`.
 */
platformOs: string, };
/**
 * Internal Responses API passthrough metadata copied into underlying chat messages.
 *
 * Responses API strongly types this payload. Do not modify it without first getting API
 * approval and making the corresponding Responses API change.
 */
export type InternalChatMessageMetadataPassthrough = { turn_id?: string, };
export type JsonValue = number | string | boolean | Array<JsonValue> | { [key in string]?: JsonValue } | null;
/**
 * A UTF-8 path for preserving raw path compatibility at the app-server API
 * boundary while Codex migrates to [`PathUri`].
 *
 * Supports storing arbitrary strings read from the API and converting to and
 * from [`PathUri`] using an explicitly selected native path convention.
 *
 * When converting from [`PathUri`], "native" refers to the supplied
 * [`PathConvention`], which may be foreign to the operating system running
 * this process. The inner string is private so path-producing code must use a
 * path conversion method instead of bypassing the intended conversion
 * boundary. Non-UTF-8 paths are converted to UTF-8 lossily because this API
 * value is serialized as a JSON string.
 *
 * Deserialization and [`Self::from_string`] accept any UTF-8 string without
 * interpreting or validating it. Use [`Self::from_string`] when a caller
 * already owns legacy app-server path text and needs to preserve its wire
 * spelling; use [`Self::from_path`], [`Self::from_abs_path`], or
 * [`Self::from_path_uri`] when converting an actual path value. Relative
 * path text remains valid until an operation such as [`Self::to_path_uri`]
 * requires an absolute path.
 */
export type LegacyAppPathString = string;
export type LocalShellAction = { "type": "exec" } & LocalShellExecAction;
export type LocalShellExecAction = { command: Array<string>, timeout_ms: bigint | null, working_directory: string | null, env: { [key in string]?: string } | null, user: string | null, };
export type LocalShellStatus = "completed" | "in_progress" | "incomplete";
/**
 * Classifies assistant text as commentary, a partial answer, or a terminal answer.
 *
 * Providers do not emit this consistently, so callers must treat `None` as
 * "phase unknown" and keep compatibility behavior for legacy models.
 */
export type MessagePhase = "commentary" | "partial_answer" | "final_answer";
/**
 * Initial collaboration mode to use when the TUI starts.
 */
export type ModeKind = "plan" | "default";
/**
 * Controls the effective multi-agent delegation instructions for a turn. `custom` means the
 * configured mode hint defines the policy instead of a built-in policy.
 */
export type MultiAgentMode = { "custom": string } | "explicitRequestOnly" | "proactive";
export type NetworkPolicyAmendment = { host: string, action: NetworkPolicyRuleAction, };
export type NetworkPolicyRuleAction = "allow" | "deny";
export type ParsedCommand = { "type": "read", cmd: string, name: string,
/**
 * (Best effort) Path to the file being read by the command. When
 * possible, this is an absolute path, though when relative, it should
 * be resolved against the `cwd`` that will be used to run the command
 * to derive the absolute path.
 */
path: string, } | { "type": "list_files", cmd: string, path: string | null, } | { "type": "search", cmd: string, query: string | null, path: string | null, } | { "type": "unknown", cmd: string, };
/**
 * An immutable, cross-platform representation of a `file:` URI.
 *
 * Only the `file:` scheme is currently accepted. Construction validates the
 * URL, and the URI cannot be mutated after construction. [`Self::basename`],
 * [`Self::parent`], and [`Self::join`] operate on URI path segments without
 * interpreting them using the operating system running Codex. Fallback URIs
 * created by [`Self::from_abs_path`] are opaque to these lexical operations.
 *
 * `file:` paths retain their URI spelling so they can be parsed independently
 * of the current host, except that Windows drive letters are canonicalized to
 * uppercase. A local POSIX `file:` URI can also retain percent-encoded non-UTF-8
 * bytes for lossless native round trips.
 *
 * Like [VS Code resources], path operations use `/` URI separators on every
 * host. Lexical path operations preserve a URL authority without interpreting
 * Windows drive or UNC roots from path text. Windows path equality and hashing
 * ignore ASCII case, while POSIX paths remain case-sensitive. Native path
 * normalization, filesystem aliases, symlinks, and Unicode normalization are
 * not resolved.
 *
 * Serde represents a `PathUri` as its canonical URI string. Deserialization
 * accepts only valid `file:` URI strings. These strings round-trip through
 * their canonical URL form, including encoded non-UTF-8 path bytes.
 *
 * [VS Code resources]: https://github.com/microsoft/vscode/blob/main/src/vs/base/common/resources.ts
 */
export type PathUri = string;
/**
 * Deprecated: `friendly` and `pragmatic` no longer select a style.
 */
export type Personality = "none" | "friendly" | "pragmatic";
export type PlanType = "free" | "go" | "plus" | "pro" | "prolite" | "promax" | "team" | "self_serve_business_prolite" | "self_serve_business_usage_based" | "business" | "ent26" | "hc_consumption" | "law" | "finserv" | "enterprise_cbp_automation" | "enterprise_cbp_usage_based" | "enterprise" | "edu" | "edu_plus" | "edu_pro" | "sci" | "sci_plus" | "unknown";
/**
 * See https://platform.openai.com/docs/guides/reasoning?api-mode=responses#get-started-with-reasoning
 */
export type ReasoningEffort = string;
export type ReasoningItemContent = { "type": "reasoning_text", text: string, } | { "type": "text", text: string, };
export type ReasoningItemReasoningSummary = { "type": "summary_text", text: string, };
/**
 * A summary of the reasoning performed by the model. This can be useful for
 * debugging and understanding the model's reasoning process.
 * See https://platform.openai.com/docs/guides/reasoning?api-mode=responses#reasoning-summaries
 */
export type ReasoningSummary = "auto" | "concise" | "detailed" | "none";
export type RequestId = string | number;
export type ResponseItem = { "type": "additional_tools", id?: ResponseItemId, role: string, tools: unknown[], } | { "type": "message", encrypted_content?: string, status?: string, id?: ResponseItemId, role: string, content: Array<ContentItem>, phase?: MessagePhase, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "agent_message", id?: ResponseItemId, author: string, recipient: string, content: Array<AgentMessageInputContent>, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "reasoning", id?: ResponseItemId, summary: Array<ReasoningItemReasoningSummary>, content?: Array<ReasoningItemContent>, encrypted_content: string | null, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "local_shell_call", encrypted_content?: string,
/**
 * Legacy id field retained for compatibility with older payloads.
 */
id?: ResponseItemId,
/**
 * Set when using the Responses API.
 */
call_id: string | null, status: LocalShellStatus, action: LocalShellAction, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "function_call", encrypted_content?: string, status?: string, id?: ResponseItemId, name: string, namespace?: string, arguments: string, encrypted_function_args?: Array<string>, call_id: string, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "tool_search_call", encrypted_content?: string, id?: ResponseItemId, call_id: string | null, status?: string, execution: string, arguments: unknown, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "function_call_output", id?: ResponseItemId, call_id?: string, name?: string, namespace?: string, output: FunctionCallOutputBody, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "custom_tool_call", encrypted_content?: string, id?: ResponseItemId, status?: string, call_id: string, name: string, namespace?: string, input: string, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "custom_tool_call_output", id?: ResponseItemId, call_id: string, name?: string, output: FunctionCallOutputBody, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "tool_search_output", id?: ResponseItemId, call_id: string | null, status: string, execution: string, tools: unknown[], internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "web_search_call", encrypted_content?: string, id?: ResponseItemId, status?: string, action?: WebSearchAction, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "image_generation_call", encrypted_content?: string, id?: ResponseItemId, status: string, revised_prompt?: string, result: string, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "compaction", id?: ResponseItemId, encrypted_content: string, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "configuration_update", reasoning: ConfigurationReasoning, } | { "type": "compaction_trigger", } | { "type": "context_compaction", id?: ResponseItemId, encrypted_content?: string, internal_chat_message_metadata_passthrough?: InternalChatMessageMetadataPassthrough, } | { "type": "other" };
/**
 * A Responses API item ID. New IDs require an explicit prefix; deserialization
 * remains permissive so legacy rollouts can still be read.
 */
export type ResponseItemId = string;
/**
 * User's decision in response to an ExecApprovalRequest.
 */
export type ReviewDecision = "approved" | { "approved_execpolicy_amendment": { proposed_execpolicy_amendment: ExecPolicyAmendment, } } | "approved_for_session" | "approved_mcp_policy_amendment" | { "network_policy_amendment": { network_policy_amendment: NetworkPolicyAmendment, } } | { "denied": { rejection: string, } } | "timed_out" | "abort";
/**
 * Settings for a collaboration mode.
 */
export type Settings = { model: string, reasoning_effort: ReasoningEffort | null, developer_instructions: string | null, };
/**
 * Display item emitted by the interruptible `clock.sleep` tool.
 */
export type SleepItem = { id: string, durationMs: number, };
export type SubAgentSource = "review" | "compact" | { "thread_spawn": { parent_thread_id: ThreadId, depth: number, agent_path: AgentPath | null, agent_nickname: string | null, agent_role: string | null, } } | "memory_consolidation" | { "other": string };
/**
 * Identifier for a Codex thread.
 *
 * Codex-generated thread IDs are UUIDv7, and some use cases rely on that.
 */
export type ThreadId = string;
/**
 * A model-facing surface on which a tool can be exposed.
 */
export type ToolExposureSurface = "code_mode" | "deferred" | "direct";
/**
 * Controls output length/detail on GPT-5 models via the Responses API.
 * Serialized with lowercase values to match the OpenAI API.
 */
export type Verbosity = "low" | "medium" | "high";
export type WebSearchAction = { "type": "search", query?: string, queries?: Array<string>, } | { "type": "open_page", url?: string, } | { "type": "find_in_page", url?: string, pattern?: string, } | { "type": "other" };
export type WebSearchContextSize = "low" | "medium" | "high";
export type WebSearchItem = { id: string, query: string, action: v2.WebSearchAction | null,
/**
 * Structured search results returned out-of-band by standalone web search.
 *
 * These stay as opaque JSON at the extension/app-server boundary so new
 * result fields and result types can pass through without a Codex release.
 */
results: Array<JsonValue> | null, };
export type WebSearchLocation = { country: string | null, region: string | null, city: string | null, timezone: string | null, };
export type WebSearchMode = "disabled" | "cached" | "indexed" | "live";
export type WebSearchToolConfig = { context_size: WebSearchContextSize | null, allowed_domains: Array<string> | null, location: WebSearchLocation | null, };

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

export namespace v2 {
  export type Account = { "type": "apiKey", } | { "type": "chatgpt", email: string | null, planType: PlanType,
  /**
   * Display name of the selected ChatGPT workspace, when available.
   */
  workspaceName: string | null, } | { "type": "amazonBedrock", usesCodexManagedCredentials: boolean, } | { "type": "gcp", };
  /**
   * Backend routing policy. Wire values match the accounts/check contract.
   */
  export type AccountRoutingOverride = "NO_CONSTRAINT" | "us" | "us_cr";
  export type ActivePermissionProfile = {
  /**
   * Identifier from `default_permissions` or the implicit built-in default,
   * such as `:workspace` or a user-defined `[permissions.<id>]` profile.
   */
  id: string,
  /**
   * Parent profile identifier from the selected permissions profile's
   * `extends` setting, when present.
   */
  extends: string | null, };
  export type AdditionalContextEntry = { value: string, kind: AdditionalContextKind,
  /**
   * Optional name for untrusted context, used to label its tool output.
   */
  name?: string | null, };
  export type AdditionalContextKind = "untrusted" | "application";
  export type AdditionalFileSystemPermissions = {
  /**
   * This will be removed in favor of `entries`.
   */
  read: Array<LegacyAppPathString> | null,
  /**
   * This will be removed in favor of `entries`.
   */
  write: Array<LegacyAppPathString> | null, globScanMaxDepth?: number, entries?: Array<FileSystemSandboxEntry>, };
  export type AdditionalNetworkPermissions = { enabled: boolean | null, };
  export type AdditionalPermissionProfile = {
  /**
   * Partial overlay used for per-command permission requests.
   */
  network: AdditionalNetworkPermissions | null, fileSystem: AdditionalFileSystemPermissions | null, };
  export type AgentMessageDelivery = "async";
  /**
   * How Chat should present a recovered answer.
   */
  export type AgentMessageDisplay = { "mode": "show", version: 1, annotation?: AnswerAnnotation, trustedContacts: TrustedContacts, } | { "mode": "hide", version: 1, replacement: AnswerReplacement, } | { "mode": "block", version: 1, reason: BlockReason, };
  export type AgentMessageModeration = { promptWellbeingResults: Array<PromptWellbeingResult> | null, moderated: boolean, display: AgentMessageDisplay | null, };
  export type AllowDenyRequirement = "allow" | "deny";
  export type AnalyticsConfig = { enabled: boolean | null, } & ({ [key in string]?: number | string | boolean | Array<JsonValue> | { [key in string]?: JsonValue } | null });
  export type AnswerAnnotation = { "kind": "wellbeingHelpline", subject: HelplineSubject, };
  export type AnswerReplacement = { "kind": "wellbeingPromptHelpline", };
  export type ApplicationNetworkRequirements = {
  /**
   * When enabled, only explicitly allowed exact domains may be contacted.
   */
  enabled: boolean, domains: { [key in string]?: NetworkDomainPermission }, };
  export type ApplicationRequirements = { network: ApplicationNetworkRequirements | null, storage: ApplicationStorageRequirements | null, };
  /**
   * Managed storage settings for new Desktop workspaces, not filesystem access restrictions.
   */
  export type ApplicationStorageRequirements = { defaultProjectParent: LegacyAppPathString | null, projectlessWorkspaceRoot: LegacyAppPathString | null, };
  /**
   * Account settings for a single app.
   */
  export type AppLinksConfig = { [key in string]?: { approvals_reviewer: ApprovalsReviewer | null, default_tools_approval_mode: AppToolApproval | null, } };
  /**
   * Configures who approval requests are routed to for review. Examples
   * include sandbox escapes, blocked network access, MCP approval prompts, and
   * ARC escalations. Eligible OpenAI sessions default to `auto_review`. `user`
   * requests manual review. `auto_review` uses a carefully prompted subagent
   * to gather relevant context and apply a risk-based decision framework before
   * approving or denying the request.
   */
  export type ApprovalsReviewer = "user" | "auto_review" | "guardian_subagent";
  export type AppsConfig = { _default: AppsDefaultConfig | null, } & ({ [key in string]?: { enabled: boolean,
  /**
   * Additional model-facing surfaces omitted for this connector's tools.
   */
  omit_tools_from: Array<ToolExposureSurface> | null, approvals_reviewer: ApprovalsReviewer | null, destructive_enabled: boolean | null, open_world_enabled: boolean | null, default_tools_approval_mode: AppToolApproval | null, default_tools_enabled: boolean | null, tools: AppToolsConfig | null,
  /**
   * Per-account approval settings keyed by link ID.
   */
  links: AppLinksConfig | null, } });
  export type AppsDefaultConfig = { enabled: boolean, approvals_reviewer: ApprovalsReviewer | null, destructive_enabled: boolean, open_world_enabled: boolean, default_tools_approval_mode: AppToolApproval | null, };
  export type AppToolApproval = "auto" | "prompt" | "writes" | "approve";
  export type AppToolsConfig = { [key in string]?: { enabled: boolean | null, approval_mode: AppToolApproval | null, approvals_reviewer: ApprovalsReviewer | null, } };
  export type AskForApproval = "untrusted" | "on-request" | { "granular": { sandbox_approval: boolean, rules: boolean, skill_approval: boolean, request_permissions: boolean, mcp_elicitations: boolean, } } | "never";
  export type AsyncUserInputQuestion = { title: string, options: Array<string> | null, };
  export type AutoReviewRequirements = { requiredOnModels: Array<string> | null, ignoreRules: Array<string> | null, };
  export type BlockReason = { "kind": "protection",
  /**
   * Identifies the same moderation row that Chat writes on the live path.
   */
  protectionType: string, } | { "kind": "cyber", trustedAccess?: boolean, };
  export type BrowserUseAccessApprovalLifetime = "turn" | "thread";
  export type BrowserUseConfig = { allow_history_access: boolean | null, default_origin_policy: BrowserUseOriginPolicyConfig | null, origins: { [key in string]?: BrowserUseOriginPolicyConfig } | null, };
  export type BrowserUseExtensionRequirements = { requestHeaders: Array<RequestHeader> | null, };
  export type BrowserUseOriginPolicy = { access: AllowDenyRequirement | null, downloads: AllowDenyRequirement | null, uploads: AllowDenyRequirement | null, fullCdpAccess: AllowDenyRequirement | null, autoReview: AllowDenyRequirement | null, persistentApproval: boolean | null, accessApprovalLifetime: BrowserUseAccessApprovalLifetime | null, };
  export type BrowserUseOriginPolicyConfig = { access: AllowDenyRequirement | null, downloads: AllowDenyRequirement | null, uploads: AllowDenyRequirement | null, full_cdp_access: AllowDenyRequirement | null, };
  export type BrowserUseRequirements = { extension: BrowserUseExtensionRequirements | null, allowWebmcp: boolean | null, allowHistoryAccess: boolean | null, disableAutoReview: boolean | null, allowGlobalPersistentApproval: boolean | null, defaultOriginPolicy: BrowserUseOriginPolicy | null, origins: { [key in string]?: BrowserUseOriginPolicy } | null, };
  export type ByteRange = { start: number, end: number, };
  /**
   * Location used to resolve a selected capability root.
   */
  export type CapabilityRootLocation = { "type": "environment", environmentId: string,
  /**
   * Absolute path for the root in the selected environment.
   */
  path: string, };
  export type CliAuthCredentialsStoreMode = "file" | "keyring" | "auto" | "ephemeral";
  /**
   * This translation layer make sure that we expose codex error code in camel case.
   *
   * When an upstream HTTP status is available (for example, from the Responses API or a provider),
   * it is forwarded in `httpStatusCode` on the relevant `codexErrorInfo` variant.
   */
  export type CodexErrorInfo = "contextWindowExceeded" | "sessionBudgetExceeded" | "usageLimitExceeded" | "apiKeySpendLimitExceeded" | "projectSpendLimitExceeded" | "organizationSpendLimitExceeded" | "gatewaySpendLimitExceeded" | "rateLimitExceeded" | "flexUnavailable" | "serverOverloaded" | "modelNotFound" | "policyCapacityUnavailable" | "inferenceHookDenied" | "cyberPolicy" | "bioPolicy" | "misalignmentPolicyViolation" | "tooManyDenials" | { "httpConnectionFailed": { httpStatusCode: number | null, } } | { "responseStreamConnectionFailed": { httpStatusCode: number | null, } } | "internalServerError" | "unauthorized" | "badRequest" | "threadRollbackFailed" | "sandboxError" | { "responseStreamDisconnected": { httpStatusCode: number | null, } } | { "responseTooManyFailedAttempts": { httpStatusCode: number | null, } } | { "activeTurnNotSteerable": { turnKind: NonSteerableTurnKind, } } | "other" | string | { [key: string]: unknown };
  export type CollabAgentState = { status: CollabAgentStatus, message: string | null, };
  export type CollabAgentStatus = "pendingInit" | "running" | "interrupted" | "completed" | "errored" | "shutdown" | "notFound";
  export type CollabAgentTool = "spawnAgent" | "sendInput" | "resumeAgent" | "wait" | "closeAgent" | "sendMessage" | "followupTask" | "interruptAgent" | "listAgents";
  export type CollabAgentToolCallStatus = "inProgress" | "completed" | "failed" | "interrupted";
  export type CommandAction = { "type": "read", command: string, name: string, path: LegacyAppPathString, } | { "type": "listFiles", command: string, path: string | null, } | { "type": "search", command: string, query: string | null, path: string | null, } | { "type": "unknown", command: string, };
  export type CommandExecutionApprovalDecision = "accept" | "acceptForSession" | { "acceptWithExecpolicyAmendment": { execpolicy_amendment: ExecPolicyAmendment, } } | { "applyNetworkPolicyAmendment": { network_policy_amendment: NetworkPolicyAmendment, } } | "decline" | "cancel";
  /**
   * Distinguishes a command approval from input sent to an existing terminal.
   */
  export type CommandExecutionApprovalKind = "command" | "humanCommand" | "writeStdin";
  export type CommandExecutionRequestApprovalParams = {
  /**
   * Kind of action under review. Defaults to `command` for older servers.
   */
  kind: CommandExecutionApprovalKind, threadId: string, turnId: string, itemId: string,
  /**
   * Unix timestamp (in milliseconds) when this approval request started.
   */
  startedAtMs: number,
  /**
   * Unique identifier for this specific approval callback.
   *
   * A regular initial command approval uses null. A sandbox retry keeps
   * the same `itemId` and gets its own opaque `approvalId`.
   *
   * For zsh-exec-bridge subcommand approvals, multiple callbacks can belong to
   * one parent `itemId`, so `approvalId` is a distinct opaque callback id
   * (a UUID) used to disambiguate routing.
   * Stdin approvals also use a distinct callback id; inspect `kind` to distinguish them.
   */
  approvalId?: string | null,
  /**
   * Environment in which the command will run.
   */
  environmentId: string | null,
  /**
   * Optional explanatory reason (e.g. request for network access).
   */
  reason?: string | null,
  /**
   * Optional context for a managed-network approval prompt.
   */
  networkApprovalContext?: NetworkApprovalContext | null,
  /**
   * The command to be executed.
   */
  command?: string | null,
  /**
   * The command's working directory.
   */
  cwd?: LegacyAppPathString | null,
  /**
   * Best-effort parsed command actions for friendly display.
   */
  commandActions?: Array<CommandAction> | null,
  /**
   * Optional additional permissions requested for this command.
   */
  additionalPermissions?: AdditionalPermissionProfile | null,
  /**
   * Optional proposed execpolicy amendment to allow similar commands without prompting.
   */
  proposedExecpolicyAmendment?: ExecPolicyAmendment | null,
  /**
   * Optional proposed network policy amendments (allow/deny host) for future requests.
   */
  proposedNetworkPolicyAmendments?: Array<NetworkPolicyAmendment> | null,
  /**
   * Ordered list of decisions the client may present for this prompt.
   */
  availableDecisions?: Array<CommandExecutionApprovalDecision> | null, };
  export type CommandExecutionRequestApprovalResponse = { decision: CommandExecutionApprovalDecision, };
  export type CommandExecutionSource = "agent" | "userShell" | "unifiedExecStartup" | "unifiedExecInteraction";
  export type CommandExecutionStatus = "inProgress" | "completed" | "failed" | "declined";
  export type ComputerUseConfig = { default_app_access: AllowDenyRequirement | null, macos: ComputerUseMacosConfig | null, windows: ComputerUseWindowsConfig | null, };
  export type ComputerUseMacosConfig = { bundle_ids: { [key in string]?: AllowDenyRequirement } | null, };
  export type ComputerUseMacosRequirements = { bundleIds: { [key in string]?: AllowDenyRequirement } | null, };
  export type ComputerUseRequirements = { allowLockedComputerUse: boolean | null, allowPersistentApproval: boolean | null, defaultAppAccess: AllowDenyRequirement | null, macos: ComputerUseMacosRequirements | null, windows: ComputerUseWindowsRequirements | null, };
  export type ComputerUseWindowsConfig = { aumids: { [key in string]?: AllowDenyRequirement } | null, exes: Array<ComputerUseWindowsExeConfig> | null, };
  export type ComputerUseWindowsExeConfig = { publisher_name: string, product_name: string, binary_name: string | null, access: AllowDenyRequirement, };
  export type ComputerUseWindowsExeRequirement = { publisherName: string, productName: string, binaryName: string | null, access: AllowDenyRequirement, };
  export type ComputerUseWindowsRequirements = { aumids: { [key in string]?: AllowDenyRequirement } | null, exes: Array<ComputerUseWindowsExeRequirement> | null, };
  export type Config = { model: string | null, review_model: string | null, model_context_window: bigint | null, model_auto_compact_token_limit: bigint | null, model_auto_compact_token_limit_scope: AutoCompactTokenLimitScope | null, model_provider: string | null, approval_policy: AskForApproval | null,
  /**
   * [UNSTABLE] Optional default for where approval requests are routed for
   * review.
   */
  approvals_reviewer: ApprovalsReviewer | null, sandbox_mode: SandboxMode | null, sandbox_workspace_write: SandboxWorkspaceWrite | null, forced_chatgpt_workspace_id: ForcedChatgptWorkspaceIds | null, forced_login_method: ForcedLoginMethod | null, web_search: WebSearchMode | null, tools: ToolsV2 | null, instructions: string | null, developer_instructions: string | null, compact_prompt: string | null, model_reasoning_effort: ReasoningEffort | null, model_reasoning_summary: ReasoningSummary | null, model_verbosity: Verbosity | null, service_tier: string | null, analytics: AnalyticsConfig | null, apps: AppsConfig | null, browser_use: BrowserUseConfig | null, computer_use: ComputerUseConfig | null, desktop: { [key in string]?: JsonValue } | null, } & ({ [key in string]?: number | string | boolean | Array<JsonValue> | { [key in string]?: JsonValue } | null });
  export type ConfigLayer = { name: ConfigLayerSource, version: string, config: JsonValue, disabledReason: string | null, };
  export type ConfigLayerMetadata = { name: ConfigLayerSource, version: string, };
  export type ConfigLayerSource = { "type": "packagedDefaults",
  /**
   * Path to the packaged default configuration file.
   */
  file: AbsolutePathBuf, } | { "type": "mdm", domain: string, key: string, } | { "type": "system",
  /**
   * This is the path to the system config.toml file, though it is not
   * guaranteed to exist.
   */
  file: AbsolutePathBuf, } | { "type": "enterpriseManaged",
  /**
   * Stable identifier for the delivered layer.
   */
  id: string,
  /**
   * Admin-facing name for the delivered layer. This is surfaced in
   * diagnostics so users know which cloud layer needs administrator
   * attention.
   */
  name: string, } | { "type": "user",
  /**
   * This is the path to the user's config.toml file, though it is not
   * guaranteed to exist.
   */
  file: AbsolutePathBuf,
  /**
   * Name of the selected profile-v2 config layered on top of the base
   * user config, when this layer represents one.
   */
  profile: string | null, } | { "type": "project", dotCodexFolder: AbsolutePathBuf, } | { "type": "sessionFlags" } | { "type": "legacyManagedConfigTomlFromFile", file: AbsolutePathBuf, } | { "type": "legacyManagedConfigTomlFromMdm" };
  export type ConfigReadParams = { includeLayers?: boolean,
  /**
   * Return an empty `origins` map when only the configuration values are needed.
   */
  excludeOrigins?: boolean | null,
  /**
   * Optional working directory to resolve project config layers. If specified,
   * return the effective config as seen from that directory (i.e., including any
   * project layers between `cwd` and the project/repo root).
   */
  cwd?: string | null, };
  export type ConfigReadResponse = { config: Config, origins: { [key in string]?: ConfigLayerMetadata }, layers: Array<ConfigLayer> | null, };
  export type ConfigRequirements = {
  /**
   * Exact provider selection required by managed policy.
   */
  modelProvider: string | null,
  /**
   * Permitted inference provider IDs. An empty list permits no inference.
   */
  allowedModelProviders: Array<string> | null,
  /**
   * Complete required provider definitions, using config.toml field names.
   */
  modelProviders: { [key in string]?: JsonValue } | null,
  /**
   * Effective login methods after managed, forced-login, and workspace restrictions.
   * An empty list permits no login method. Older servers may omit this field.
   */
  allowedLoginMethods: Array<ForcedLoginMethod> | null, cliAuthCredentialsStore: CliAuthCredentialsStoreMode | null, chatgptBaseUrl: string | null, additionalDeveloperInstructions: string | null,
  /**
   * Managed workspace announcements in display order.
   */
  workspaceAnnouncements: Array<WorkspaceAnnouncement> | null, allowedApprovalPolicies: Array<AskForApproval> | null, allowedApprovalsReviewers: Array<ApprovalsReviewer> | null, allowedSandboxModes: Array<SandboxMode> | null, allowedWindowsSandboxImplementations: Array<WindowsSandboxImplementation> | null, allowedPermissionProfiles: { [key in string]?: boolean } | null, defaultPermissions: string | null, allowedWebSearchModes: Array<WebSearchMode> | null, allowManagedHooksOnly: boolean | null, allowBrowserAndComputerUse: boolean | null, allowAppshots: boolean | null, allowRemoteControl: boolean | null,
  /**
   * Whether managed requirements allow local Codex sessions. Defaults to true,
   * including when an older server omits this field.
   */
  allowLocal?: boolean, computerUse: ComputerUseRequirements | null, browserUse: BrowserUseRequirements | null, inAppBrowser: InAppBrowserRequirements | null, featureRequirements: { [key in string]?: boolean } | null, hooks: ManagedHooksRequirements | null, enforceResidency: ResidencyRequirement | null, network: NetworkRequirements | null, application: ApplicationRequirements | null, autoReview: AutoReviewRequirements | null, models: ModelsRequirements | null, sqliteHome: PathUri | null, logDir: PathUri | null, modelCatalogJson: PathUri | null, checkForUpdateOnStartup: boolean | null, allowLoginShell: boolean | null, feedback: FeedbackRequirements | null, otel: OtelRequirements | null, };
  export type ConfigRequirementsReadResponse = {
  /**
   * Whether Fast and Ultra Fast requirements are enforced independently.
   * Older servers omit this field and use Fast mode as a shared speed gate.
   */
  supportsIndependentSpeedModes: boolean | null,
  /**
   * Null if no requirements are configured (e.g. no requirements.toml/MDM entries).
   */
  requirements: ConfigRequirements | null, };
  export type ConfiguredHookFailurePolicy = "continue" | "block";
  export type ConfiguredHookHandler = { "type": "command", command: string, commandWindows: string | null, timeoutSec: bigint | null, async: boolean, statusMessage: string | null, onFailure: ConfiguredHookFailurePolicy | null,
  /**
   * Request authoritative workspace roots in supported hook events.
   */
  includeWorkspaceRoots?: boolean,
  /**
   * Approximate token threshold for spilling this hook's `additionalContext` to disk.
   * `null` uses 2,500 tokens; `0` disables spilling for this hook. The threshold is
   * evaluated against the original context; a spilled preview also includes recovery
   * metadata.
   */
  additionalContextLimit: number | null, } | { "type": "mcp_tool", server: string, tool: string, input: { [key in string]?: JsonValue }, timeoutSec: bigint | null, statusMessage: string | null, onFailure: ConfiguredHookFailurePolicy | null,
  /**
   * Request authoritative workspace roots in supported hook events.
   */
  includeWorkspaceRoots?: boolean,
  /**
   * Approximate token threshold for spilling plaintext `additionalContext` to disk.
   * Defaults to 2,500. For MCP hooks, `0` and values above 10,000
   * trigger a warning and use 10,000. Command hooks can disable spilling
   * with `0` or set a higher threshold. The MCP ceiling mirrors the
   * current default tool-output budget and may change in the future.
   * Encrypted hook output has a separate byte limit.
   */
  additionalContextLimit: number | null, } | { "type": "prompt", } | { "type": "agent", };
  export type ConfiguredHookMatcherGroup = { matcher: string | null, hooks: Array<ConfiguredHookHandler>, };
  /**
   * Requested cyber treatment for an OpenAI model turn.
   * Authorization and model-tier restrictions remain server-owned.
   */
  export type CyberAccessProgram = "standard" | "daybreakBlue" | "daybreakRed";
  export type DynamicToolCallOutputContentItem = { "type": "inputText", text: string, } | { "type": "inputImage", imageUrl: string, } | { "type": "inputAudio", audioUrl: string, };
  export type DynamicToolCallStatus = "inProgress" | "completed" | "failed";
  export type DynamicToolFunctionSpec = { name: string, description: string, inputSchema: JsonValue,
  /**
   * JSON Schema for the `structuredContent` payload. Supply this for tools
   * that return `structuredContent` on success and `errorMessage` on failure in Code Mode.
   */
  outputSchema?: JsonValue, deferLoading?: boolean, };
  export type DynamicToolNamespaceSpec = { name: string, description: string, tools: Array<DynamicToolNamespaceTool>, };
  export type DynamicToolNamespaceTool = { "type": "function" } & DynamicToolFunctionSpec;
  export type DynamicToolSpec = { "type": "function" } & DynamicToolFunctionSpec | { "type": "namespace" } & DynamicToolNamespaceSpec;
  export type ExecPolicyAmendment = Array<string>;
  export type FeedbackRequirements = { enabled: boolean | null, };
  export type FileChangeApprovalDecision = "accept" | "acceptForSession" | "decline" | "cancel";
  export type FileChangeRequestApprovalParams = { threadId: string, turnId: string, itemId: string,
  /**
   * Unix timestamp (in milliseconds) when this approval request started.
   */
  startedAtMs: number,
  /**
   * Optional explanatory reason (e.g. request for extra write access).
   */
  reason?: string | null,
  /**
   * [UNSTABLE] When set, the agent is asking the user to allow writes under this root
   * for the remainder of the session (unclear if this is honored today).
   */
  grantRoot?: string | null, };
  export type FileChangeRequestApprovalResponse = { decision: FileChangeApprovalDecision, };
  export type FileSystemAccessMode = "read" | "write" | "deny";
  export type FileSystemPath = { "type": "path", path: LegacyAppPathString, } | { "type": "glob_pattern", pattern: string, } | { "type": "special", value: FileSystemSpecialPath, };
  export type FileSystemSandboxEntry = { path: FileSystemPath, access: FileSystemAccessMode, };
  export type FileSystemSpecialPath = { "kind": "root" } | { "kind": "minimal" } | { "kind": "project_roots", subpath: LegacyAppPathString | null, } | { "kind": "tmpdir" } | { "kind": "slash_tmp" } | { "kind": "unknown", path: string, subpath: LegacyAppPathString | null, };
  export type FileUpdateChange = { path: string, kind: PatchChangeKind, diff: string, };
  /**
   * Backward-compatible API shape for ChatGPT workspace login restrictions.
   */
  export type ForcedChatgptWorkspaceIds = string | Array<string>;
  /**
   * How the sender classifies a tool output for display. This grants no authority.
   */
  export type FunctionCallOutputKind = "toolResult" | "delegation" | "automation";
  export type GetAccountParams = {
  /**
   * When `true`, requests a proactive token refresh before returning.
   *
   * In managed auth mode this triggers the normal refresh-token flow. In
   * external auth mode this flag is ignored. Clients should refresh tokens
   * themselves and call `account/login/start` with `chatgptAuthTokens`.
   */
  refreshToken?: boolean, };
  export type GetAccountResponse = { account: Account | null,
  /**
   * ChatGPT user ID belonging to this account response, when available.
   */
  userId: string | null, requiresOpenaiAuth: boolean, workspaceRouting: WorkspaceRouting | null, };
  export type GitInfo = { sha: string | null, branch: string | null, originUrl: string | null, };
  export type GrantedPermissionProfile = { network?: AdditionalNetworkPermissions, fileSystem?: AdditionalFileSystemPermissions, };
  export type HelplineSubject = "answer" | "prompt";
  export type HookPromptFragment = { text: string, hookRunId: string, };
  export type InAppBrowserRequirements = { allowExternalBrowserSettingsImport: boolean | null, };
  export type ItemCompletedNotification = { item: ThreadItem, threadId: string, turnId: string,
  /**
   * Native content tokens for the completed assistant message, including a sampled footer.
   * Null when unavailable. Completion telemetry is not part of the stored thread item.
   */
  contentTokenCount?: number | null,
  /**
   * Unix timestamp (in milliseconds) when this item lifecycle completed.
   */
  completedAtMs: number, };
  export type ManagedHooksRequirements = { PreModelRequest: Array<ConfiguredHookMatcherGroup>, PostModelRequest: Array<ConfiguredHookMatcherGroup>, managedDir: string | null, windowsManagedDir: string | null, PreToolUse: Array<ConfiguredHookMatcherGroup>, PermissionRequest: Array<ConfiguredHookMatcherGroup>, PostToolUse: Array<ConfiguredHookMatcherGroup>, PreCompact: Array<ConfiguredHookMatcherGroup>, PostCompact: Array<ConfiguredHookMatcherGroup>, SessionStart: Array<ConfiguredHookMatcherGroup>, SessionEnd: Array<ConfiguredHookMatcherGroup>, UserPromptSubmit: Array<ConfiguredHookMatcherGroup>, SubagentStart: Array<ConfiguredHookMatcherGroup>, SubagentStop: Array<ConfiguredHookMatcherGroup>, Stop: Array<ConfiguredHookMatcherGroup>, Interrupt: Array<ConfiguredHookMatcherGroup>, };
  export type McpAppDisplayMode = "inline" | "fullscreen";
  /**
   * UI resource and display preference for model invocations, captured from the tool descriptor.
   */
  export type McpAppUi = { resourceUri: string, preferredModelDisplayMode: McpAppDisplayMode, };
  export type McpElicitationArrayType = "array";
  export type McpElicitationBooleanSchema = { type: McpElicitationBooleanType, title?: string, description?: string, default?: boolean, };
  export type McpElicitationBooleanType = "boolean";
  export type McpElicitationConstOption = { const: string, title: string, };
  export type McpElicitationEnumSchema = McpElicitationSingleSelectEnumSchema | McpElicitationMultiSelectEnumSchema | McpElicitationLegacyTitledEnumSchema;
  export type McpElicitationLegacyTitledEnumSchema = { type: McpElicitationStringType, title?: string, description?: string, enum: Array<string>, enumNames?: Array<string>, default?: string, };
  export type McpElicitationMultiSelectEnumSchema = McpElicitationUntitledMultiSelectEnumSchema | McpElicitationTitledMultiSelectEnumSchema;
  export type McpElicitationNumberSchema = { type: McpElicitationNumberType, title?: string, description?: string, minimum?: number, maximum?: number, default?: number, };
  export type McpElicitationNumberType = "number" | "integer";
  export type McpElicitationObjectType = "object";
  export type McpElicitationPrimitiveSchema = McpElicitationEnumSchema | McpElicitationStringSchema | McpElicitationNumberSchema | McpElicitationBooleanSchema;
  /**
   * Typed form schema for MCP `elicitation/create` requests.
   *
   * This matches the `requestedSchema` shape from the MCP 2025-11-25
   * `ElicitRequestFormParams` schema.
   */
  export type McpElicitationSchema = { $schema?: string, type: McpElicitationObjectType, properties: { [key in string]?: McpElicitationPrimitiveSchema }, required?: Array<string>, };
  export type McpElicitationSingleSelectEnumSchema = McpElicitationUntitledSingleSelectEnumSchema | McpElicitationTitledSingleSelectEnumSchema;
  export type McpElicitationStringFormat = "email" | "uri" | "date" | "date-time";
  export type McpElicitationStringSchema = { type: McpElicitationStringType, title?: string, description?: string, minLength?: number, maxLength?: number, format?: McpElicitationStringFormat, default?: string, };
  export type McpElicitationStringType = "string";
  export type McpElicitationTitledEnumItems = { anyOf: Array<McpElicitationConstOption>, };
  export type McpElicitationTitledMultiSelectEnumSchema = { type: McpElicitationArrayType, title?: string, description?: string, minItems?: bigint, maxItems?: bigint, items: McpElicitationTitledEnumItems, default?: Array<string>, };
  export type McpElicitationTitledSingleSelectEnumSchema = { type: McpElicitationStringType, title?: string, description?: string, oneOf: Array<McpElicitationConstOption>, default?: string, };
  export type McpElicitationUntitledEnumItems = { type: McpElicitationStringType, enum: Array<string>, };
  export type McpElicitationUntitledMultiSelectEnumSchema = { type: McpElicitationArrayType, title?: string, description?: string, minItems?: bigint, maxItems?: bigint, items: McpElicitationUntitledEnumItems, default?: Array<string>, };
  export type McpElicitationUntitledSingleSelectEnumSchema = { type: McpElicitationStringType, title?: string, description?: string, enum: Array<string>, default?: string, };
  export type McpServerElicitationAction = "accept" | "decline" | "cancel";
  export type McpServerElicitationRequestParams = { threadId: string,
  /**
   * Active Codex turn when this elicitation was observed, if app-server could correlate one.
   *
   * This is nullable because MCP models elicitation as a standalone server-to-client request
   * identified by the MCP server request id. It may be triggered during a turn, but turn
   * context is app-server correlation rather than part of the protocol identity of the
   * elicitation itself.
   */
  turnId: string | null, serverName: string,
  /**
   * Registration scope, not necessarily the server's execution environment.
   */
  environmentId: string | null, } & ({ "mode": "openai/userVerification", _meta: JsonValue | null, title: string, description: string, challenge: string, } | { "mode": "form", _meta: JsonValue | null, message: string, requestedSchema: McpElicitationSchema, } | { "mode": "openai/form", _meta: JsonValue | null, message: string, requestedSchema: JsonValue, } | { "mode": "openaiForm", _meta: JsonValue | null, message: string, requestedSchema: JsonValue, } | { "mode": "url", _meta: JsonValue | null, message: string, url: string, elicitationId: string, });
  export type McpServerElicitationRequestResponse = { action: McpServerElicitationAction,
  /**
   * Structured user input for accepted elicitations, mirroring RMCP `CreateElicitationResult`.
   *
   * This is nullable because decline/cancel responses have no content.
   */
  content: JsonValue | null,
  /**
   * Optional client metadata for form-mode action handling.
   */
  _meta: JsonValue | null, };
  export type McpToolCallAppContext = { connectorId: string, linkId: string | null, resourceUri: string | null, appName: string | null, actionName: string | null, };
  export type McpToolCallError = { message: string, };
  export type McpToolCallResult = { content: Array<JsonValue>, structuredContent: JsonValue | null, _meta: JsonValue | null, };
  export type McpToolCallStatus = "inProgress" | "completed" | "failed";
  export type MemoryCitation = { entries: Array<MemoryCitationEntry>, threadIds: Array<string>, };
  export type MemoryCitationEntry = { path: string, lineStart: number, lineEnd: number, note: string, };
  /**
   * Environment selected for resolving file links when an assistant message was written.
   * These paths describe the originating computer and confer no access to its files.
   */
  export type MessageFileEnvironment = { environmentId: string,
  /**
   * Working directory of the originating step, used to resolve relative links.
   * Earlier messages may contain only workspace roots.
   */
  cwd: LegacyAppPathString | null,
  /**
   * Absolute workspace roots in the originating computer's native path format.
   */
  workspaceRoots: Array<LegacyAppPathString>, };
  export type MisalignmentErrorDetails = {
  /**
   * Open-ended classification; clients must accept categories added by Responses.
   */
  errorType: string | null,
  /**
   * A substantive localized explanation is required before offering continuation.
   */
  detailedExplanation: string | null,
  /**
   * Instruction to submit as the next turn's user input if continuation is confirmed.
   */
  steer: MisalignmentSteer | null,
  /**
   * Opaque server-issued block target. Presence alone does not enable target-based continuation.
   */
  reviewTarget?: string | null, };
  export type MisalignmentSteer = { message: string, };
  export type ModelsRequirements = { newThread: NewThreadModelDefaults | null, };
  export type NetworkAccess = "restricted" | "enabled";
  export type NetworkApprovalContext = { host: string, protocol: NetworkApprovalProtocol, };
  export type NetworkApprovalProtocol = "http" | "https" | "socks5Tcp" | "socks5Udp";
  export type NetworkDomainPermission = "allow" | "deny";
  export type NetworkPolicyAmendment = { host: string, action: NetworkPolicyRuleAction, };
  export type NetworkPolicyRuleAction = "allow" | "deny";
  export type NetworkRequirements = { enabled: boolean | null, httpPort: number | null, socksPort: number | null, allowUpstreamProxy: boolean | null, dangerouslyAllowNonLoopbackProxy: boolean | null, dangerouslyAllowAllUnixSockets: boolean | null,
  /**
   * Canonical managed network permission map.
   */
  domains: { [key in string]?: NetworkDomainPermission } | null,
  /**
   * Host patterns routed to network approval before ordinary allow rules.
   */
  reviewDomains: Array<string> | null,
  /**
   * When true, only managed allowlist entries are respected while managed
   * network enforcement is active.
   */
  managedAllowedDomainsOnly: boolean | null,
  /**
   * Legacy compatibility view derived from `domains`.
   */
  allowedDomains: Array<string> | null,
  /**
   * Legacy compatibility view derived from `domains`.
   */
  deniedDomains: Array<string> | null,
  /**
   * Canonical managed unix socket permission map.
   */
  unixSockets: { [key in string]?: NetworkUnixSocketPermission } | null,
  /**
   * Legacy compatibility view derived from `unix_sockets`.
   */
  allowUnixSockets: Array<string> | null, allowLocalBinding: boolean | null, };
  export type NetworkUnixSocketPermission = "allow" | "deny";
  export type NewThreadModelDefaults = { model: string | null, modelReasoningEffort: ReasoningEffort | null, serviceTier: string | null, };
  export type NonSteerableTurnKind = "review" | "compact";
  export type OtelExporter = "none" | "gateway" | "statsig" | { "otlp-http": { endpoint: string,
  /**
   * Header names are retained; values are redacted by the server.
   */
  headers: { [key in string]?: string }, protocol: OtelHttpProtocol, tls: OtelTlsConfig | null, } } | { "otlp-grpc": { endpoint: string,
  /**
   * Header names are retained; values are redacted by the server.
   */
  headers: { [key in string]?: string }, tls: OtelTlsConfig | null, } };
  export type OtelHttpProtocol = "binary" | "json";
  export type OtelRequirements = { headers_helper: string | null, headers_helper_refresh_interval_ms: bigint | null, tool_result: OtelToolResultLogConfig | null, log_sse_deltas: boolean | null, log_user_prompt: boolean | null, log_agent_responses: boolean | null, log_guardian_assessments: boolean | null, environment: string | null, exporter: OtelExporter | null, trace_exporter: OtelExporter | null, metrics_exporter: OtelExporter | null, span_attributes: { [key in string]?: string } | null, resource_attributes: { [key in string]?: string } | null, tracestate: { [key in string]?: { [key in string]?: string } } | null, };
  export type OtelTlsConfig = { "ca-certificate": string | null, "client-certificate": string | null, "client-private-key": string | null, };
  export type OtelToolResultLogConfig = { max_bytes: number, };
  export type PatchApplyStatus = "inProgress" | "completed" | "failed" | "declined";
  export type PatchChangeKind = { "type": "add" } | { "type": "delete" } | { "type": "update", move_path: string | null, };
  export type PermissionGrantScope = "turn" | "session";
  export type PermissionsRequestApprovalParams = { threadId: string, turnId: string, itemId: string, environmentId: string | null,
  /**
   * Unix timestamp (in milliseconds) when this approval request started.
   */
  startedAtMs: number, cwd: LegacyAppPathString, reason: string | null, permissions: RequestPermissionProfile, };
  export type PermissionsRequestApprovalResponse = { permissions: GrantedPermissionProfile, scope: PermissionGrantScope,
  /**
   * Review every subsequent command in this turn before normal sandboxed execution.
   */
  strictAutoReview?: boolean, };
  /**
   * Wellbeing results for a single scored input item.
   */
  export type PromptWellbeingResult = { inputItemId: string, scores: Record<string, number>, labels: Array<string>, };
  export type RequestHeader = { name: string, value: string, };
  export type RequestPermissionProfile = { network: AdditionalNetworkPermissions | null, fileSystem: AdditionalFileSystemPermissions | null, };
  export type ResidencyRequirement = "us";
  export type SandboxMode = "read-only" | "workspace-write" | "danger-full-access";
  export type SandboxPolicy = { "type": "dangerFullAccess" } | { "type": "readOnly", networkAccess: boolean, } | { "type": "externalSandbox", networkAccess: NetworkAccess, } | { "type": "workspaceWrite", writableRoots: Array<AbsolutePathBuf>, networkAccess: boolean, excludeTmpdirEnvVar: boolean, excludeSlashTmp: boolean, };
  export type SandboxWorkspaceWrite = { writable_roots: Array<string>, network_access: boolean, exclude_tmpdir_env_var: boolean, exclude_slash_tmp: boolean, };
  /**
   * A user-selected root that can expose one or more runtime capabilities.
   */
  export type SelectedCapabilityRoot = {
  /**
   * Stable identifier supplied by the capability selection platform.
   */
  id: string,
  /**
   * Where the selected root can be resolved.
   */
  location: CapabilityRootLocation, };
  export type SessionSource = "cli" | "vscode" | "exec" | "appServer" | { "custom": string } | { "subAgent": SubAgentSource } | "unknown";
  export type SortDirection = "asc" | "desc";
  export type SubAgentActivityKind = "started" | "interacted" | "interrupted" | "completed";
  export type TextElement = {
  /**
   * Byte range in the parent `text` buffer that this element occupies.
   */
  byteRange: ByteRange,
  /**
   * Optional human-readable placeholder for the element, displayed in the UI.
   */
  placeholder: string | null, };
  export type Thread = {
  /**
   * Identifier for this thread. Codex-generated thread IDs are UUIDv7.
   */
  id: string,
  /**
   * Current environments for a loaded thread. Only a sole selection is the default.
   * `null` means the thread is not loaded or the server does not expose its selection.
   * An empty list means no environments are selected. This does not report connection status.
   */
  environments: Array<ThreadEnvironment> | null,
  /**
   * Optional implementation-specific thread data.
   */
  extra: ThreadExtra | null,
  /**
   * Session id shared by threads that belong to the same session tree.
   */
  sessionId: string,
  /**
   * Source thread id when this thread was created by forking another thread.
   */
  forkedFromId: string | null,
  /**
   * Parent that owns this persisted attached thread, independent of fork or spawn lineage.
   */
  attachedToThreadId: string | null,
  /**
   * The ID of the parent thread. This will only be set if this thread is a subagent.
   */
  parentThreadId: string | null,
  /**
   * Usually the first user message in the thread, if available.
   */
  preview: string,
  /**
   * Whether the thread is ephemeral and should not be materialized on disk.
   */
  ephemeral: boolean,
  /**
   * The independently persisted section selected for this thread, if any.
   */
  section: ThreadSection | null,
  /**
   * Unix timestamp in seconds when the thread entered its current section.
   */
  sectionEnteredAt: number | null,
  /**
   * Canonical project assignment owned by app-server, if any.
   */
  projectId: string | null,
  /**
   * Persisted thread history contract selected when this thread was created.
   */
  historyMode: ThreadHistoryMode,
  /**
   * Model provider used for this thread (for example, 'openai').
   */
  modelProvider: string,
  /**
   * Current configured model when loaded, otherwise the latest persisted model.
   * Null when unavailable. This is not per-turn execution telemetry.
   */
  model: string | null,
  /**
   * Current configured reasoning effort when loaded, otherwise the latest persisted effort.
   * Null when unset or unavailable. This is not per-turn execution telemetry.
   */
  reasoningEffort: ReasoningEffort | null,
  /**
   * Unix timestamp (in seconds) when the thread was created.
   */
  createdAt: number,
  /**
   * Unix timestamp (in seconds) when the thread was last updated.
   */
  updatedAt: number,
  /**
   * Unix timestamp (in seconds) used for thread recency ordering.
   */
  recencyAt: number | null,
  /**
   * Current runtime status for the thread.
   */
  status: ThreadStatus,
  /**
   * [UNSTABLE] Path to the thread on disk.
   */
  path: string | null,
  /**
   * Working directory captured for the thread.
   */
  cwd: AbsolutePathBuf,
  /**
   * Version of the CLI that created the thread.
   */
  cliVersion: string,
  /**
   * Originator recorded when the thread was created, independent of its current client or executor.
   * Null when the recorded originator is unavailable.
   */
  originator: string | null,
  /**
   * Origin of the thread (CLI, VSCode, codex exec, codex app-server, etc.).
   */
  source: SessionSource,
  /**
   * Whether the app server accepts direct turn input for this loaded thread.
   * `None` means the capability is unavailable, such as for an unloaded stored thread.
   */
  canAcceptDirectInput: boolean | null,
  /**
   * Optional analytics source classification for this thread.
   */
  threadSource: ThreadSource | null,
  /**
   * Optional random unique nickname assigned to an AgentControl-spawned sub-agent.
   */
  agentNickname: string | null,
  /**
   * Optional role (agent_role) assigned to an AgentControl-spawned sub-agent.
   */
  agentRole: string | null,
  /**
   * Optional Git metadata captured when the thread was created.
   */
  gitInfo: GitInfo | null,
  /**
   * Optional user-facing thread title.
   */
  name: string | null,
  /**
   * Saved Daybreak choice, independent of turn execution. Null if unset.
   */
  daybreakEnabled: boolean | null,
  /**
   * For older clients, whether Daybreak propagation was enabled at session startup.
   * Null when only stored metadata is available. Older servers can omit this field.
   */
  daybreakProgramPropagationEnrolled: boolean | null,
  /**
   * Only populated on `thread/resume`, `thread/fork`, and `thread/read`
   * (when `includeTurns` is true) responses.
   * For all other responses and notifications returning a Thread,
   * the turns field will be an empty list.
   */
  turns: Array<Turn>, };
  export type ThreadActiveFlag = "waitingOnApproval" | "waitingOnUserInput";
  /**
   * An environment selected by a loaded thread, independent of connection status.
   */
  export type ThreadEnvironment = { environmentId: string, cwd: LegacyAppPathString, runtimeWorkspaceRoots: Array<LegacyAppPathString>, };
  /**
   * Extra app-server data for a thread.
   */
  export type ThreadExtra = Record<string, never>;
  export type ThreadHistoryMode = "legacy" | "paginated";
  /**
   * A thread item and its recorded lifecycle times. The payload stays flat on the wire.
   */
  export type ThreadItem = {
  /**
   * Unix timestamp in milliseconds when the item started, if recorded.
   */
  startedAtMs?: number | null,
  /**
   * Unix timestamp in milliseconds when the item completed, if recorded.
   */
  completedAtMs?: number | null, } & ({ "type": "userMessage", id: string, clientId: string | null, content: Array<UserInput>, } | { "type": "hookPrompt", id: string, fragments: Array<HookPromptFragment>, } | { "type": "agentMessage", moderation: AgentMessageModeration | null, id: string, text: string, phase: MessagePhase | null, memoryCitation: MemoryCitation | null, delivery: AgentMessageDelivery | null, questions: Array<AsyncUserInputQuestion> | null,
  /**
   * File location captured with this message. Older history may lack this information.
   */
  fileEnvironment: MessageFileEnvironment | null, } | { "type": "functionCallOutput", id: string, name: string, namespace: string | null,
  /**
   * Sender-provided classification. Absent or null for unclassified outputs.
   */
  kind?: FunctionCallOutputKind | null,
  /**
   * A delivery to an active turn can be a prompt, but cannot open its summary.
   */
  isSteer?: boolean, output: FunctionCallOutputBody, } | { "type": "plan", id: string, text: string, } | { "type": "reasoning", id: string, summary: Array<string>, content: Array<string>, } | { "type": "commandExecution", id: string,
  /**
   * Trusted first-party plugin id when this command resolves to one plugin script.
   */
  pluginId: string | null,
  /**
   * Safe plugin-relative path when this command resolves to one plugin script.
   */
  scriptPath: string | null,
  /**
   * The command to be executed.
   */
  command: string,
  /**
   * The command's working directory.
   */
  cwd: LegacyAppPathString,
  /**
   * Identifier for the underlying PTY process (when available).
   */
  processId: string | null, source: CommandExecutionSource, status: CommandExecutionStatus,
  /**
   * A best-effort parsing of the command to understand the action(s) it will perform.
   * This returns a list of CommandAction objects because a single shell command may
   * be composed of many commands piped together.
   */
  commandActions: Array<CommandAction>,
  /**
   * The command's output, aggregated from stdout and stderr.
   */
  aggregatedOutput: string | null,
  /**
   * The command's exit code.
   */
  exitCode: number | null,
  /**
   * The duration of the command execution in milliseconds.
   */
  durationMs: number | null, } | { "type": "fileChange", id: string, changes: Array<FileUpdateChange>, status: PatchApplyStatus, } | { "type": "mcpToolCall", id: string, server: string,
  /**
   * Registration scope, not necessarily the server's execution environment.
   */
  environmentId: string | null, tool: string, status: McpToolCallStatus, arguments: JsonValue, appContext: McpToolCallAppContext | null,
  /**
   * Legacy compatibility field; prefer `mcpAppUi.resourceUri` when available.
   */
  mcpAppResourceUri?: string,
  /**
   * Presentation captured from the invoked descriptor; absent in older history.
   */
  mcpAppUi: McpAppUi | null, pluginId: string | null, readOnlyHint: boolean | null, result: McpToolCallResult | null, error: McpToolCallError | null,
  /**
   * The duration of the MCP tool call in milliseconds.
   */
  durationMs: number | null, } | { "type": "dynamicToolCall", id: string, namespace: string | null, tool: string, arguments: JsonValue, status: DynamicToolCallStatus, contentItems: Array<DynamicToolCallOutputContentItem> | null, success: boolean | null,
  /**
   * The duration of the dynamic tool call in milliseconds.
   */
  durationMs: number | null, } | { "type": "collabAgentToolCall",
  /**
   * Unique identifier for this collab tool call.
   */
  id: string,
  /**
   * Name of the collab tool that was invoked.
   */
  tool: CollabAgentTool,
  /**
   * Current status of the collab tool call.
   */
  status: CollabAgentToolCallStatus,
  /**
   * Thread ID of the agent issuing the collab request.
   */
  senderThreadId: string,
  /**
   * Thread ID of the receiving agent, when applicable. In case of spawn operation,
   * this corresponds to the newly spawned agent.
   */
  receiverThreadIds: Array<string>,
  /**
   * Prompt text sent as part of the collab tool call, when available.
   */
  prompt: string | null,
  /**
   * Model requested for the spawned agent, when applicable.
   */
  model: string | null,
  /**
   * Reasoning effort requested for the spawned agent, when applicable.
   */
  reasoningEffort: ReasoningEffort | null,
  /**
   * Last known status of the target agents, when available.
   */
  agentsStates: { [key in string]?: CollabAgentState }, } | { "type": "subAgentActivity",
  /**
   * Resolved model at sub-agent creation; absent from older records and other activities.
   */
  model: string | null,
  /**
   * Resolved reasoning effort at sub-agent creation, when known.
   */
  reasoningEffort: ReasoningEffort | null, id: string, kind: SubAgentActivityKind, agentThreadId: string, agentPath: string, } | { "type": "webSearch" } & WebSearchItem | { "type": "imageView", id: string, path: LegacyAppPathString, } | { "type": "sleep" } & SleepItem | { "type": "imageGeneration" } & ImageGenerationItem | { "type": "enteredReviewMode", id: string, review: string, } | { "type": "exitedReviewMode", id: string, review: string, } | { "type": "contextCompaction", id: string, });
  export type ThreadResumeInitialTurnsPageParams = {
  /**
   * Optional turn page size.
   */
  limit?: number | null,
  /**
   * Optional turn pagination direction; defaults to descending.
   */
  sortDirection?: SortDirection | null,
  /**
   * How much item detail to include for each returned turn; defaults to summary.
   */
  itemsView?: TurnItemsView | null, };
  /**
   * There are three ways to resume a thread:
   * 1. By thread_id: load the thread from disk by thread_id and resume it.
   * 2. By history: instantiate the thread from memory and resume it.
   * 3. By path: load the thread from disk by path and resume it.
   *
   * For non-running threads, the precedence is: history > non-empty path > thread_id.
   * If using history or a non-empty path for a non-running thread, the thread_id
   * param will be ignored.
   *
   * If thread_id identifies a running thread, app-server rejoins that thread and
   * treats a non-empty path as a consistency check against the active rollout path.
   * Empty string path values are treated as absent.
   *
   * Prefer using thread_id whenever possible.
   */
  export type ThreadResumeParams = {
  /**
   * Select MCP with true or native web search with false.
   * If Apps is unavailable or managed settings require standalone search,
   * Core uses native routing, including its existing hosted fallback.
   * Omit to use existing routing.
   */
  useSearchMcp?: boolean | null, threadId: string,
  /**
   * [UNSTABLE] FOR CODEX CLOUD - DO NOT USE.
   * If specified, the thread will be resumed with the provided history
   * instead of loaded from disk.
   */
  history?: Array<ResponseItem> | null,
  /**
   * [UNSTABLE] Specify the rollout path to resume from.
   * If specified for a non-running thread, the thread_id param will be ignored.
   * If thread_id identifies a running thread, the path must match the active
   * rollout path.
   */
  path?: string | null,
  /**
   * Configuration overrides for the resumed thread, if any.
   */
  model?: string | null, modelProvider?: string | null, serviceTier?: string | null | null, cwd?: string | null,
  /**
   * Replace the thread's runtime workspace roots. Paths must be absolute.
   */
  runtimeWorkspaceRoots?: Array<AbsolutePathBuf> | null, approvalPolicy?: AskForApproval | null,
  /**
   * Override where approval requests are routed for review on this thread
   * and subsequent turns.
   */
  approvalsReviewer?: ApprovalsReviewer | null, sandbox?: SandboxMode | null,
  /**
   * Named profile id for the resumed thread. Cannot be combined with
   * `sandbox`.
   */
  permissions?: string | null, config?: { [key in string]?: JsonValue } | null, baseInstructions?: string | null, developerInstructions?: string | null,
  /**
   * @deprecated `friendly` and `pragmatic` no longer select a style.
   * Changing this does not rewrite the thread's existing instructions.
   */
  personality?: Personality | null,
  /**
   * When true, return only thread metadata and live-resume state without
   * populating `thread.turns`. This is useful when the client plans to call
   * `thread/turns/list` immediately after resuming. Full-history hydration
   * is deprecated for paginated threads; use this with `thread/turns/list`
   * and `thread/items/list` instead.
   */
  excludeTurns?: boolean,
  /**
   * When present, include a `thread/turns/list` page in the resume response
   * so clients can bootstrap recent turns without a second request.
   */
  initialTurnsPage?: ThreadResumeInitialTurnsPageParams | null, };
  export type ThreadResumeResponse = { thread: Thread, model: string, modelProvider: string, serviceTier: string | null,
  /**
   * Saved list of disabled plugin IDs. Does not yet filter plugin capabilities.
   */
  disabledPluginIds: Array<string>, cwd: AbsolutePathBuf,
  /**
   * Thread-scoped runtime workspace roots used to materialize
   * `:workspace_roots`.
   */
  runtimeWorkspaceRoots: Array<AbsolutePathBuf>,
  /**
   * Environment-native paths to instruction source files currently loaded for this thread.
   */
  instructionSources: Array<LegacyAppPathString>, approvalPolicy: AskForApproval,
  /**
   * Reviewer currently used for approval requests on this thread.
   */
  approvalsReviewer: ApprovalsReviewer,
  /**
   * Legacy sandbox policy retained for compatibility. Experimental clients
   * should prefer `activePermissionProfile` for profile provenance.
   */
  sandbox: SandboxPolicy,
  /**
   * Named or implicit built-in profile that produced the active
   * permissions, when known.
   */
  activePermissionProfile: ActivePermissionProfile | null, reasoningEffort: ReasoningEffort | null,
  /**
   * Effective collaboration mode. Absent when resuming from an older server.
   */
  collaborationMode: CollaborationMode | null,
  /**
   * @deprecated Always `explicitRequestOnly`. Use `reasoningEffort` for Ultra behavior.
   */
  multiAgentMode: MultiAgentMode,
  /**
   * `thread/turns/list` page returned when requested by `initialTurnsPage`.
   */
  initialTurnsPage: TurnsPage | null,
  /**
   * Opaque cursor for hydrating paginated turns backwards.
   *
   * Pass this as `cursor` to `thread/turns/list` with
   * `sortDirection: "desc"`. The first page includes the turn identified by the cursor.
   */
  turnsBackwardsCursor: string | null,
  /**
   * Opaque cursor for hydrating paginated items backwards.
   *
   * Pass this as `cursor` to `thread/items/list` with
   * `sortDirection: "desc"`. The first page includes the item identified by the cursor.
   */
  itemsBackwardsCursor: string | null,
  /**
   * Opaque revision of the thread's persisted items.
   *
   * See `thread/turns/list` for when you can reuse item pages across resume.
   */
  itemsRevision?: string | null, };
  /**
   * An independently persisted, user-visible thread section.
   */
  export type ThreadSection = {
  /**
   * Opaque UUIDv7 identity that remains stable when the section is renamed.
   */
  id: string,
  /**
   * The current user-visible section name.
   */
  name: string,
  /**
   * Optional appearance synchronized across clients.
   */
  appearance: ThreadSectionAppearance | null, };
  /**
   * Extensible visual presentation for a custom thread section.
   */
  export type ThreadSectionAppearance = { icon: string | null, color: string | null, };
  export type ThreadSource = string;
  export type ThreadStartParams = {
  /**
   * Select MCP with true or native web search with false.
   * If Apps is unavailable or managed settings require standalone search,
   * Core uses native routing, including its existing hosted fallback.
   * Omit to use existing routing.
   */
  useSearchMcp?: boolean | null, model?: string | null, modelProvider?: string | null,
  /**
   * Allow a provider with an authoritative static model catalog to replace an unavailable
   * requested model with its default.
   */
  allowProviderModelFallback?: boolean, serviceTier?: string | null | null, cwd?: string | null,
  /**
   * Replace the thread's runtime workspace roots. Paths must be absolute.
   */
  runtimeWorkspaceRoots?: Array<AbsolutePathBuf> | null, approvalPolicy?: AskForApproval | null,
  /**
   * Override where approval requests are routed for review on this thread
   * and subsequent turns.
   */
  approvalsReviewer?: ApprovalsReviewer | null, sandbox?: SandboxMode | null,
  /**
   * Named profile id for this thread. Cannot be combined with `sandbox`.
   */
  permissions?: string | null, config?: { [key in string]?: JsonValue } | null, serviceName?: string | null, baseInstructions?: string | null, developerInstructions?: string | null,
  /**
   * @deprecated `friendly` and `pragmatic` no longer select a style.
   */
  personality?: Personality | null,
  /**
   * @deprecated Ignored. Use Ultra reasoning effort for proactive multi-agent behavior.
   */
  multiAgentMode?: MultiAgentMode | null, ephemeral?: boolean | null,
  /**
   * Persisted thread history contract to use for this new thread.
   */
  historyMode?: ThreadHistoryMode | null, sessionStartSource?: ThreadStartSource | null,
  /**
   * Optional client-supplied analytics source classification for this thread.
   */
  threadSource?: ThreadSource | null,
  /**
   * Optional project identity for this new thread. Durable threads persist
   * the assignment; ephemeral threads expose it only in live responses.
   */
  projectId?: string | null,
  /**
   * Initial Daybreak choice for this persistent thread. Omitted or null
   * leaves it unset. This does not select a turn's `cyberAccessProgram`
   * or grant access. Not supported for ephemeral threads.
   */
  daybreakEnabled?: boolean | null,
  /**
   * Ignored for compatibility with older clients. The configured propagation setting applies.
   */
  daybreakProgramPropagationEnrolled?: boolean | null,
  /**
   * Optional sticky environments for this thread.
   *
   * Omitted selects the default environment when environment access is
   * enabled. Empty disables environment access for turns that do not
   * provide a turn override. Only a sole selection is the default.
   */
  environments?: Array<TurnEnvironmentParams> | null,
  /**
   * Start a fresh ephemeral thread without inherited instructions, MCP or built-in tools.
   */
  isolatedDynamicTools?: boolean, dynamicTools?: Array<DynamicToolSpec> | null,
  /**
   * Capability roots selected for this thread by the hosting platform.
   */
  selectedCapabilityRoots?: Array<SelectedCapabilityRoot> | null,
  /**
   * Test-only experimental field used to validate experimental gating and
   * schema filtering behavior in a stable way.
   */
  mockExperimentalField?: string | null,
  /**
   * If true, opt into emitting raw Responses API items on the event stream.
   * This is for internal use only (e.g. Codex Cloud).
   */
  experimentalRawEvents?: boolean, };
  export type ThreadStartResponse = {
  /**
   * True only when the host applied the requested dynamic-only startup policy.
   */
  isolatedDynamicTools?: boolean, thread: Thread, model: string, modelProvider: string, serviceTier: string | null,
  /**
   * Saved list of disabled plugin IDs. Does not yet filter plugin capabilities.
   */
  disabledPluginIds: Array<string>, cwd: AbsolutePathBuf,
  /**
   * Thread-scoped runtime workspace roots used to materialize
   * `:workspace_roots`.
   */
  runtimeWorkspaceRoots: Array<AbsolutePathBuf>,
  /**
   * Environment-native paths to instruction source files currently loaded for this thread.
   */
  instructionSources: Array<LegacyAppPathString>, approvalPolicy: AskForApproval,
  /**
   * Reviewer currently used for approval requests on this thread.
   */
  approvalsReviewer: ApprovalsReviewer,
  /**
   * Legacy sandbox policy retained for compatibility. Experimental clients
   * should prefer `activePermissionProfile` for profile provenance.
   */
  sandbox: SandboxPolicy,
  /**
   * Named or implicit built-in profile that produced the active
   * permissions, when known.
   */
  activePermissionProfile: ActivePermissionProfile | null, reasoningEffort: ReasoningEffort | null,
  /**
   * @deprecated Always `explicitRequestOnly`. Use `reasoningEffort` for Ultra behavior.
   */
  multiAgentMode: MultiAgentMode, };
  export type ThreadStartSource = "startup" | "clear";
  export type ThreadStatus = { "type": "notLoaded" } | { "type": "idle" } | { "type": "systemError" } | { "type": "active", activeFlags: Array<ThreadActiveFlag>, };
  export type ThreadTokenUsage = { total: TokenUsageBreakdown, last: TokenUsageBreakdown, modelContextWindow: number | null, };
  export type ThreadTokenUsageUpdatedNotification = { threadId: string, turnId: string, tokenUsage: ThreadTokenUsage, };
  export type TokenUsageBreakdown = { totalTokens: number, inputTokens: number, cachedInputTokens: number, cacheWriteInputTokens: number, outputTokens: number, reasoningOutputTokens: number, };
  /**
   * EXPERIMENTAL. Captures a user's answer to a request_user_input question.
   */
  export type ToolRequestUserInputAnswer = { answers: Array<string>, };
  /**
   * EXPERIMENTAL. Defines a single selectable option for request_user_input.
   */
  export type ToolRequestUserInputOption = { label: string, description: string, };
  /**
   * EXPERIMENTAL. Params sent with a request_user_input event.
   */
  export type ToolRequestUserInputParams = { threadId: string, turnId: string, itemId: string, questions: Array<ToolRequestUserInputQuestion>, isBlocking: boolean,
  /**
   * @deprecated Use `isBlocking` to decide whether the request should block.
   */
  autoResolutionMs: number | null, };
  /**
   * EXPERIMENTAL. Represents one request_user_input question and its required options.
   */
  export type ToolRequestUserInputQuestion = { id: string, header: string, question: string, isOther: boolean, isSecret: boolean, options: Array<ToolRequestUserInputOption> | null, };
  /**
   * EXPERIMENTAL. Response payload mapping question ids to answers.
   */
  export type ToolRequestUserInputResponse = { answers: { [key in string]?: ToolRequestUserInputAnswer }, };
  export type ToolsV2 = { web_search: WebSearchToolConfig | null, };
  export type TrustedContacts = "check" | "skip";
  export type Turn = {
  /**
   * Identifier for this turn. Codex-generated turn IDs are UUIDv7.
   */
  id: string,
  /**
   * Opaque identifier supplied by the caller when starting this turn, if any.
   */
  clientTurnId: string | null,
  /**
   * ID of the first turn in the chain of work that led to this turn.
   * Pass this as `rootTurnId` when starting work on behalf of this turn.
   * May be null in older history or a `review/start` response.
   */
  rootTurnId: string | null,
  /**
   * Thread items currently included in this turn payload.
   */
  items: Array<ThreadItem>,
  /**
   * Describes how much of `items` has been loaded for this turn.
   */
  itemsView: TurnItemsView, status: TurnStatus,
  /**
   * Error associated with a failed or interrupted turn.
   */
  error: TurnError | null,
  /**
   * Unix timestamp (in seconds) when the turn started.
   */
  startedAt: number | null,
  /**
   * Unix timestamp (in seconds) when the turn completed.
   */
  completedAt: number | null,
  /**
   * Duration between turn start and completion in milliseconds, if known.
   */
  durationMs: number | null, };
  export type TurnCompletedNotification = { threadId: string, turn: Turn, };
  export type TurnEnvironmentParams = { environmentId: string, cwd: LegacyAppPathString,
  /**
   * Environment-native runtime workspace roots. Omitted defaults to `cwd`.
   */
  runtimeWorkspaceRoots?: Array<LegacyAppPathString> | null, };
  export type TurnError = { message: string, codexErrorInfo: CodexErrorInfo | null, additionalDetails: string | null,
  /**
   * Optional public explanation and continuation instruction for a misalignment block.
   */
  misalignment: MisalignmentErrorDetails | null, };
  export type TurnInterruptParams = { threadId: string, turnId: string, };
  export type TurnInterruptResponse = Record<string, never>;
  export type TurnItemsView = "notLoaded" | "summary" | "full";
  export type TurnsPage = { data: Array<Turn>, nextCursor: string | null, backwardsCursor: string | null, };
  export type TurnStartedNotification = { threadId: string, turn: Turn, };
  export type TurnStartParams = { threadId: string,
  /**
   * Replace this thread's disabled plugin IDs.
   * Omitted/null preserves the list; [] clears it.
   */
  disabledPluginIds?: Array<string> | null, clientUserMessageId?: string | null, input: Array<UserInput>,
  /**
   * Optional source classification for the caller that starts this turn.
   * Ignored when this request steers an already-active turn.
   */
  turnTrigger?: string | null,
  /**
   * ID of the turn that caused this new turn to start.
   *
   * Set this when starting work on behalf of another turn, such as delegated
   * work in a different thread. Leave unset for work started directly by the
   * user. Ignored when this request adds input to an active turn.
   */
  parentTurnId?: string | null,
  /**
   * ID of the first turn in the chain of work that led to this new turn.
   *
   * When setting `parentTurnId`, set this to the parent turn's `rootTurnId`
   * when known. This keeps descendant work attributed to the original turn.
   * If omitted, the new turn becomes its own root. Ignored when this request
   * adds input to an active turn.
   */
  rootTurnId?: string | null, toolOutput?: TurnToolOutput | null,
  /**
   * Optional metadata to enrich Codex's ResponsesAPI turn metadata.
   * Replaces unprotected client-provided entries when supplied; an empty map clears them.
   *
   * Ordinary entries are flattened into the JSON string sent as
   * `client_metadata["x-codex-turn-metadata"]` on Responses API HTTP and WebSocket requests.
   * Reserved keys such as `session_id`, `thread_id`, `turn_id`, and `window_id` cannot be overridden.
   *
   * `ws_request_header_oai_client_session` supplies client-session attribution when this request
   * starts a turn. Core forwards it as a top-level `client_metadata` entry on eligible Responses
   * API WebSocket requests. If both metadata maps supply the key, the patch value wins.
   */
  responsesapiClientMetadata?: { [key in string]?: string } | null,
  /**
   * Merge entries into the ResponsesAPI turn metadata without removing existing entries.
   * Applied after `responsesapiClientMetadata` if both are provided.
   * The same reserved-key rules and turn-start session attribution exception apply.
   */
  responsesapiClientMetadataPatch?: { [key in string]?: string } | null,
  /**
   * Client-provided context fragments keyed by an opaque source identifier.
   * Omit this field or pass `null` to keep the current set. Pass a map to
   * replace the set when the input is delivered, or `{}` to clear it.
   * Clearing the set leaves previously recorded messages in the conversation history.
   */
  additionalContext?: { [key in string]?: AdditionalContextEntry } | null,
  /**
   * Optional environments for this turn and subsequent turns.
   *
   * Omitted uses the thread sticky environments. Empty disables
   * environment access for this turn. Only a sole selection is the default.
   */
  environments?: Array<TurnEnvironmentParams> | null,
  /**
   * Override the working directory for this turn and subsequent turns.
   */
  cwd?: string | null,
  /**
   * Replace the thread's runtime workspace roots for this turn and
   * subsequent turns. Paths must be absolute.
   */
  runtimeWorkspaceRoots?: Array<AbsolutePathBuf> | null,
  /**
   * Override the approval policy for this turn and subsequent turns.
   */
  approvalPolicy?: AskForApproval | null,
  /**
   * Override where approval requests are routed for review on this turn and
   * subsequent turns.
   */
  approvalsReviewer?: ApprovalsReviewer | null,
  /**
   * Override the sandbox policy for this turn and subsequent turns.
   */
  sandboxPolicy?: SandboxPolicy | null,
  /**
   * Select a named permissions profile id for this turn and subsequent
   * turns. Cannot be combined with `sandboxPolicy`.
   */
  permissions?: string | null,
  /**
   * Override the model for this turn and subsequent turns.
   */
  model?: string | null,
  /**
   * Override the service tier for this turn and subsequent turns.
   */
  serviceTier?: string | null | null,
  /**
   * Override the service tier only when this request starts a new turn.
   * Use "default" for standard speed. Omitted or null inherits the thread's tier.
   * Does not change the thread's tier or a turn being steered.
   */
  serviceTierForTurn?: string | null,
  /**
   * Override the reasoning effort for this turn and subsequent turns.
   */
  effort?: ReasoningEffort | null,
  /**
   * Override the reasoning summary for this turn and subsequent turns.
   */
  summary?: ReasoningSummary | null,
  /**
   * @deprecated `friendly` and `pragmatic` no longer select a style.
   * Changing this does not rewrite the thread's existing instructions.
   */
  personality?: Personality | null,
  /**
   * Optional JSON Schema used to constrain the final assistant message for
   * this turn.
   */
  outputSchema?: JsonValue | null,
  /**
   * EXPERIMENTAL - Set a pre-set collaboration mode.
   * Takes precedence over model, reasoning_effort, and developer instructions if set.
   *
   * For `collaboration_mode.settings.developer_instructions`, `null` means
   * "use the built-in instructions for the selected mode".
   */
  collaborationMode?: CollaborationMode | null,
  /**
   * @deprecated Ignored. Use `effort: "ultra"` for proactive multi-agent behavior.
   */
  multiAgentMode?: MultiAgentMode | null,
  /**
   * EXPERIMENTAL - Request an authorized cyber program for this
   * turn. Omission preserves automatic behavior. This does not grant access.
   */
  cyberAccessProgram?: CyberAccessProgram | null, };
  export type TurnStartResponse = { turn: Turn, };
  export type TurnStatus = "completed" | "interrupted" | "failed" | "inProgress";
  export type TurnToolOutput = { name: string, namespace: string | null, output: FunctionCallOutputBody,
  /**
   * Delegation and automation prompts require string output. Only an opening
   * prompt can appear in a turn summary. Omit or pass null for legacy detection.
   */
  kind?: FunctionCallOutputKind | null,
  /**
   * Requests retention of this output in the thread's model history.
   */
  retain?: boolean, };
  export type UserInput = { "type": "text", text: string,
  /**
   * UI-defined spans within `text` used to render or persist special elements.
   */
  text_elements: Array<TextElement>, } | { "type": "image", detail?: ImageDetail, } & ({ url: string, } | { fileId: string, }) | { "type": "localImage", detail?: ImageDetail, path: string, } | { "type": "audio", } & ({ url: string, } | { fileId: string, }) | { "type": "localAudio", path: string, } | { "type": "skill", name: string, path: string, } | { "type": "mention", name: string, path: string, };
  export type WebSearchAction = { "type": "search", query: string | null, queries: Array<string> | null, } | { "type": "openPage", url: string | null, } | { "type": "findInPage", url: string | null, pattern: string | null, } | { "type": "other" };
  export type WindowsSandboxImplementation = "elevated" | "unelevated" | "mxc";
  export type WorkspaceAnnouncement = { id: string, message: string, title: string | null, buttonLabel: string | null, };
  export type WorkspaceRouting = { chatgptAccountId: string, backendOrigin: string, accountRoutingOverride: AccountRoutingOverride, };
}
