# codex-as-subagent

<p align="center">
  <img src="assets/logo.png" alt="codex-as-subagent logo" width="120" height="120">
</p>

Use [Codex](https://github.com/openai/codex) as a **non-interactive subagent** for other AI harnesses (Claude Code, Cursor, Antigravity, scripts, etc.) via **CLI** or **MCP** (`npx codex-as-subagent`).

## Features

- **Daemon-first, CLI fallback**: Connects to a running Codex `app-server` daemon (`$CODEX_HOME/app-server-control/app-server-control.sock` via WebSocket-over-Unix-Socket, or an explicit `unix://` / `ws://` / `wss://` endpoint) using the native v2 JSON-RPC protocol, and automatically falls back to `codex app-server --listen stdio://` if no local daemon is running.
- **Explicit daemon fail-fast**: Passing `--daemon <url>` fails fast if unreachable instead of silently falling back; passing `--no-daemon` skips daemon discovery completely. Never auto-starts a daemon.
- **Never hangs on interactive prompts**: Inherits `~/.codex/config.toml` by default, and automatically declines any interactive approval/user-input/elicitation request from Codex unless `--always-approve`, `--approval never`, or `--yolo` is specified.
- **Multi-turn resumable**: Returns `threadId` in structured JSON; pass `--resume <threadId>` (CLI) or `threadId` (MCP) to continue the same conversation.
- **Custom subagent profiles**: Markdown + YAML frontmatter profiles (built-in `explore` & `implement`, user `~/.config/codex-as-subagent/profiles/*.md`, project `.codex-subagent/profiles/*.md`).
- **Dual interface**: Works as a machine-readable JSON CLI and as a stdio MCP server (`codex-as-subagent mcp`).

## Install as a Plugin

This repository is packaged as a plugin for both **Claude Code** and **Antigravity**, bundling the `codex` MCP server (`npx -y --quiet codex-as-subagent@latest mcp`) and the `codex-subagent` skill ([skills/codex-subagent/SKILL.md](skills/codex-subagent/SKILL.md)).

### Claude Code

If you haven't added [my plugin marketplace](https://github.com/xchacha20-poly1305/agent-plugins) yet, add it first:

```shell
claude plugin marketplace add https://github.com/xchacha20-poly1305/agent-plugins.git
```

Install the plugin:

```shell
claude plugin install codex-as-subagent@anrong-plugins
```

Update the plugin:

```shell
claude plugin update codex-as-subagent@anrong-plugins
```

To test a local checkout for a single session without installing:

```shell
claude --plugin-dir ./codex-as-subagent
```

### Antigravity

Install the plugin:

```shell
agy plugin install https://github.com/xchacha20-poly1305/codex-as-subagent
```

Update the plugin (re-run `install` to pull the latest version):

```shell
agy plugin install https://github.com/xchacha20-poly1305/codex-as-subagent
```

## Quick Start

### CLI

```bash
# Run a new subagent turn (outputs structured JSON by default)
npx codex-as-subagent "Summarize the architecture of src/"

# Use a built-in profile
npx codex-as-subagent --profile explore "Where is the WebSocket handshake implemented?"

# Resume an existing thread
npx codex-as-subagent --resume "<threadId>" "Now check error handling in that file"

# Read prompt from file or stdin
npx codex-as-subagent --prompt-file /tmp/plan.md --profile implement --always-approve
cat prompt.txt | npx codex-as-subagent --model luna --text

# Daemon control
npx codex-as-subagent --no-daemon "Skip daemon and use local CLI"
npx codex-as-subagent --daemon ws://127.0.0.1:4500 --daemon-token-env CODEX_DAEMON_TOKEN "Use remote daemon"

# Inspect backend status, subscription plan, Fast mode recommendation & available profiles
npx codex-as-subagent status
npx codex-as-subagent profiles

# Control Fast mode (service tier)
npx codex-as-subagent --fast "Run with Fast mode (serviceTier: priority)"
npx codex-as-subagent --no-fast "Force standard speed (serviceTier: default)"
npx codex-as-subagent --service-tier flex "Run with Flex tier"
```

### MCP Server Mode

Add to your harness's MCP configuration (e.g. Claude Code `.mcp.json` / `~/.claude.json`):

```json
{
  "mcpServers": {
    "codex-subagent": {
      "command": "npx",
      "args": ["-y", "codex-as-subagent", "mcp"]
    }
  }
}
```

Optional MCP server flags:
- `--no-daemon`: always use local CLI fallback
- `--daemon <url>`: connect to a specific daemon (`unix://...`, `ws://...`, `wss://...`)
- `--daemon-token-env <VAR>`: read bearer token from an environment variable
- `--profile-dir <dir>`: add a custom directory of `*.md` profiles

Exposed MCP tools (async job-based):
- `codex`: start a new turn or resume an existing `threadId` asynchronously in the background and return a `jobId` immediately (supports `fast` / `serviceTier` and optional `waitMs` to wait briefly before returning)
- `codex_result`: check status or retrieve the final result of a job by `jobId` (supports optional `waitMs` long-polling)
- `codex_jobs`: list active and recent background jobs in the current MCP session
- `codex_cancel`: cancel a running background job by `jobId` (sends `turn/interrupt` to Codex)
- `codex_status`: check daemon & local `codex` CLI availability, account subscription (`planType`, `planDisplayName`, `isBusiness`, `isEnterprise`), and Fast mode availability/recommendation
- `codex_profiles`: list available subagent profiles

## Subagent Profiles

Create Markdown files with YAML frontmatter in `.codex-subagent/profiles/<name>.md` (project) or `~/.config/codex-as-subagent/profiles/<name>.md` (user):

```markdown
---
description: Careful security-focused code reviewer
model: luna
effort: medium
sandbox: read-only
---

Review the specified files for security issues, race conditions, and edge cases.
Cite exact file paths and line numbers. Do not modify any files.
```

Precedence (highest to lowest):
1. Explicit CLI flags / MCP tool arguments
2. `--profile-dir` custom directory
3. Project `.codex-subagent/profiles/*.md`
4. User `~/.config/codex-as-subagent/profiles/*.md`
5. Built-in profiles (`explore`, `implement`)
6. `~/.codex/config.toml` defaults

## Harness Skill Reference

See [skills/codex-subagent/SKILL.md](skills/codex-subagent/SKILL.md) for a ready-to-adapt skill guide for delegating work from another agent harness.

## License

[MIT](./LICENSE)

Icon inspired by [ko](https://aicubby.app/zh/resources/stickers/ko)
