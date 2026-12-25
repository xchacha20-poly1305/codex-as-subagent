---
name: codex-subagent
description: |-
  Delegate codebase exploration, concrete plan implementation, or focused code review
  to Codex via `codex-as-subagent` (CLI or MCP). Uses a running Codex daemon when
  available and falls back to local Codex CLI automatically.
user-invocable: true
---

Use `codex-as-subagent` to delegate focused engineering tasks to Codex without interactive hangs.

## When to Delegate

- **Codebase exploration (`--profile explore`)**: locating symbols, tracing call paths, mapping unfamiliar modules.
- **Implementing an existing plan (`--profile implement`)**: executing a concrete design doc, checklist, or bug fix plan.
- **Targeted review / verification**: second-opinion review of a diff or module.

Do **not** delegate ambiguous product decisions or open-ended "figure out what to build" tasks.

## Choosing `--model` & `--effort` (Latest Models)

Pick the model by task type (based on Codex's model definitions):

| Model (`--model`) | Positioning | Context Window | Input Modalities | Supported `--effort` | Best Used For |
|-------------------|-------------|----------------|------------------|----------------------|---------------|
| `gpt-6.3-astra` | Flagship, most capable & intuitive | 272k (max 872k) | text, image, **audio** | `low` (default), `medium`, `high`, `xhigh`, `max`, `ultra`, **`persistent`** | Hardest debugging, complex multi-step implementation, deep reasoning, long-running tasks (`persistent`), audio inputs |
| `gpt-6.2-sol` | Fast go-to coding & everyday work | **500k** (max 872k) | text, image | `low`, `medium`, `high`, `xhigh`, `max`, `ultra` | Default workhorse for implementation, refactoring, and large-context codebase work |
| `gpt-6.1-terra` | Efficient visual understanding & computer use | **500k** (max 872k) | text, image | `low` (default), `medium`, `high`, `xhigh`, `max`, `ultra` | Screenshot/UI analysis, frontend visual debugging, computer-use / GUI tasks, efficient large-context reads |
| `gpt-6-luna` | Fast & affordable for easier tasks (defaults to `priority` Fast tier) | 272k (max 872k) | text, image | `low`, `medium` (default), `high`, `xhigh`, `max` | Quick codebase exploration, symbol lookup, simple summaries, mechanical edits, smoke tests |

Notes on `--effort`:
- `low` / `medium`: fast exploration, concrete lookups, small edits.
- `high` / `xhigh` / `max`: complex implementation, non-trivial debugging, thorough review.
- `ultra` (`gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`): maximum reasoning with automatic internal task delegation.
- `persistent` (`gpt-6.3-astra` only): keep working continuously on long-running tasks.
- `gpt-6.3-astra` and `gpt-6.2-sol` also support internal `multi_agent_v2_in_code_mode` delegation and `literature_search_query`; `gpt-6-luna` does not support `ultra`/`persistent` or automatic multi-agent delegation.

## Fast Mode (`--fast` / `serviceTier`)

Check `codex_status` (MCP) or `codex-as-subagent status` (CLI) to inspect `account` (`planType`, `planDisplayName`, `isBusiness`, `isEnterprise`) and `fastMode` (`allowed`, `recommended`, `requiresUserConfirmation`, `freePromoUntil`):

- **Before `2027-01-01` on Business / Enterprise plans** (`fastMode.recommended === true`): Fast mode (`priority`) has **no extra cost** during the promotion — **recommended** to enable (`fast: true` / `serviceTier: "priority"` in MCP, or `--fast` in CLI).
- **Otherwise** (non-Business/Enterprise plans, on/after `2027-01-01`, or when `fastMode.requiresUserConfirmation === true`): Fast mode incurs extra usage/cost — **only** enable it after explicit user confirmation. Use `fast: false` / `--no-fast` (`serviceTier: "default"`) if you need to force standard speed.

## Choosing MCP vs. CLI

- **MCP Mode** is **asynchronous**: `codex` starts a background job and returns a `jobId` immediately (or waits up to `waitMs`), and you retrieve results with `codex_result`.
- **If your harness is too trash to run MCP tools in the background** (e.g., its MCP tool runner is strictly synchronous/blocking with no background execution or push completion notifications, forcing you to burn turns polling `codex_result`), **stop fighting MCP and just go use the CLI** via your shell/command tool's background execution instead — that way your harness automatically notifies you when Codex finishes.

## Using MCP Mode (Async)

The MCP server runs Codex turns asynchronously in the background:

- **Start a new session**: call `codex` with `{ "prompt": "...", "profile": "explore" }` → returns `{ "jobId": "...", "status": "running", ... }` immediately (pass `"waitMs": 5000` if you want to wait briefly for fast turns).
- **Continue a session**: call `codex` with `{ "prompt": "...", "threadId": "<previous-threadId>" }`
- **Check / wait for result**: call `codex_result` with `{ "jobId": "<jobId>", "waitMs": 30000 }` (omit `waitMs` for an immediate non-blocking status check). When `status === "completed"`, read `result.text` and `result.threadId`.
- **List jobs**: call `codex_jobs` (optional `{ "status": "running" }`)
- **Cancel a running job**: call `codex_cancel` with `{ "jobId": "<jobId>" }`
- **Check backend**: call `codex_status`
- **Discover profiles**: call `codex_profiles`

## Using CLI Mode

CLI outputs structured JSON by default. For large replies, redirect stdout to a temp file and extract fields with `jq`:

```bash
OUT="$(mktemp "${TMPDIR:-/tmp}/codex-subagent.XXXXXX.json")"

npx -y codex-as-subagent --profile explore \
  "Trace how authentication tokens are refreshed" >"$OUT"
status=$?

if [[ $status -ne 0 ]] || jq -e '.type == "error"' "$OUT" >/dev/null 2>&1; then
  jq -r '.message // .error // .' "$OUT" >&2
  exit "${status:-1}"
fi

THREAD_ID=$(jq -r '.threadId' "$OUT")
jq -r '.text' "$OUT"
```

### Multi-turn Resume

Pass `--resume "$THREAD_ID"` to continue the same Codex thread:

```bash
npx -y codex-as-subagent --resume "$THREAD_ID" \
  "Check whether expired tokens trigger a retry loop" >"$OUT"
```

### Rules

- Prefer **new threads** for unrelated tasks; only `--resume` when continuing closely coupled work.
- For multi-line prompts, write to a temp file and pass `--prompt-file /path/to/prompt.txt`.
- If `declinedApprovals` is non-empty in the JSON output, Codex attempted an action that required approval under `~/.codex/config.toml`; re-run with `--always-approve` or an explicit `--sandbox` / `--approval` override if appropriate.
- Always review Codex's edits (`git diff`) and verification output before reporting completion.
