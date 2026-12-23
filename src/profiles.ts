import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import YAML from "yaml";
import { normalizeServiceTier } from "./subscription.js";
import type {
  ApprovalPolicy,
  ReasoningEffort,
  SandboxMode,
  SubagentProfile,
} from "./types.js";

const VALID_SANDBOXES = new Set<SandboxMode>([
  "read-only",
  "workspace-write",
  "danger-full-access",
]);

const VALID_APPROVALS = new Set<ApprovalPolicy>(["untrusted", "on-request", "never"]);

const VALID_EFFORTS = new Set<ReasoningEffort>([
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
  "ultra",
  "persistent",
]);

export const BUILTIN_PROFILES: SubagentProfile[] = [
  {
    name: "explore",
    description:
      "Read-only codebase exploration: locate files, trace call paths, and summarize architecture or behavior.",
    sandbox: "read-only",
    effort: "low",
    source: "builtin",
    developerInstructions: [
      "You are operating as a read-only exploration subagent for another engineering agent.",
      "- Focus on answering the concrete question accurately and concisely.",
      "- Cite exact file paths, symbol names, and line numbers where relevant.",
      "- Do not modify files or run mutating commands.",
      "- Report verified facts only; clearly distinguish confirmed findings from assumptions.",
    ].join("\n"),
  },
  {
    name: "implement",
    description:
      "Execute a concrete implementation plan or checklist in the workspace and verify the changes.",
    sandbox: "workspace-write",
    effort: "high",
    source: "builtin",
    developerInstructions: [
      "You are operating as an implementation subagent for another engineering agent.",
      "- Follow the requested plan or specification faithfully and avoid unrelated refactors.",
      "- Verify your changes with build, typecheck, or tests when available.",
      "- Conclude with a concise summary of changed files, verification commands run, and any remaining blockers.",
    ].join("\n"),
  },
];

export function getUserProfilesDir(): string {
  const xdgConfig = process.env.XDG_CONFIG_HOME
    ? process.env.XDG_CONFIG_HOME
    : path.join(os.homedir(), ".config");
  return path.join(xdgConfig, "codex-as-subagent", "profiles");
}

export function getProjectProfilesDir(cwd: string): string {
  return path.join(path.resolve(cwd), ".codex-subagent", "profiles");
}

export function parseProfileMarkdown(
  content: string,
  fallbackName: string,
  source: SubagentProfile["source"],
  filePath?: string,
): SubagentProfile {
  const normalized = content.replaceAll("\r\n", "\n");
  const lines = normalized.split("\n");

  let frontmatter: Record<string, unknown> = {};
  let body = normalized.trim();

  if (lines[0]?.trim() === "---") {
    let closingIndex = -1;
    for (let i = 1; i < lines.length; i++) {
      if (lines[i]?.trim() === "---") {
        closingIndex = i;
        break;
      }
    }
    if (closingIndex !== -1) {
      const yamlBlock = lines.slice(1, closingIndex).join("\n");
      const parsed = YAML.parse(yamlBlock);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        frontmatter = parsed as Record<string, unknown>;
      }
      body = lines.slice(closingIndex + 1).join("\n").trim();
    }
  }

  const name =
    typeof frontmatter.name === "string" && frontmatter.name.trim()
      ? frontmatter.name.trim()
      : fallbackName;

  const profile: SubagentProfile = {
    name,
    source,
    ...(filePath ? { filePath } : {}),
  };

  if (typeof frontmatter.description === "string" && frontmatter.description.trim()) {
    profile.description = frontmatter.description.trim();
  }
  if (typeof frontmatter.model === "string" && frontmatter.model.trim()) {
    profile.model = frontmatter.model.trim();
  }
  if (
    typeof frontmatter.effort === "string" &&
    VALID_EFFORTS.has(frontmatter.effort as ReasoningEffort)
  ) {
    profile.effort = frontmatter.effort as ReasoningEffort;
  }
  const rawServiceTier = frontmatter.serviceTier ?? frontmatter.service_tier;
  if (typeof rawServiceTier === "string") {
    const normalizedTier = normalizeServiceTier(rawServiceTier);
    if (normalizedTier) {
      profile.serviceTier = normalizedTier;
    }
  } else if (typeof frontmatter.fast === "boolean") {
    profile.serviceTier = frontmatter.fast ? "priority" : "default";
  }
  if (
    typeof frontmatter.sandbox === "string" &&
    VALID_SANDBOXES.has(frontmatter.sandbox as SandboxMode)
  ) {
    profile.sandbox = frontmatter.sandbox as SandboxMode;
  }
  if (
    typeof frontmatter.approval === "string" &&
    VALID_APPROVALS.has(frontmatter.approval as ApprovalPolicy)
  ) {
    profile.approval = frontmatter.approval as ApprovalPolicy;
  } else if (
    typeof frontmatter.approvalPolicy === "string" &&
    VALID_APPROVALS.has(frontmatter.approvalPolicy as ApprovalPolicy)
  ) {
    profile.approval = frontmatter.approvalPolicy as ApprovalPolicy;
  }

  const alwaysApprove = frontmatter.alwaysApprove ?? frontmatter.always_approve;
  if (typeof alwaysApprove === "boolean") {
    profile.alwaysApprove = alwaysApprove;
  }

  if (typeof frontmatter.ephemeral === "boolean") {
    profile.ephemeral = frontmatter.ephemeral;
  }

  const frontmatterInstructions =
    typeof frontmatter.developerInstructions === "string"
      ? frontmatter.developerInstructions.trim()
      : typeof frontmatter.systemPrompt === "string"
        ? frontmatter.systemPrompt.trim()
        : "";

  if (body && frontmatterInstructions) {
    profile.developerInstructions = `${frontmatterInstructions}\n\n${body}`;
  } else if (body) {
    profile.developerInstructions = body;
  } else if (frontmatterInstructions) {
    profile.developerInstructions = frontmatterInstructions;
  }

  return profile;
}

function loadProfilesFromDir(
  dirPath: string,
  source: SubagentProfile["source"],
): SubagentProfile[] {
  if (!fs.existsSync(dirPath)) return [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }

  const profiles: SubagentProfile[] = [];
  for (const entry of entries) {
    if (!entry.isFile() && !entry.isSymbolicLink()) continue;
    if (!entry.name.endsWith(".md")) continue;
    const fullPath = path.join(dirPath, entry.name);
    const fallbackName = entry.name.slice(0, -3);
    try {
      const content = fs.readFileSync(fullPath, "utf8");
      profiles.push(parseProfileMarkdown(content, fallbackName, source, fullPath));
    } catch {
      // Skip unreadable profile files
    }
  }
  return profiles;
}

export interface LoadProfilesOptions {
  cwd?: string;
  profileDir?: string;
}

/**
 * Loads profiles with precedence (lowest to highest):
 * builtin < user (~/.config/codex-as-subagent/profiles) < project (.codex-subagent/profiles) < custom (--profile-dir)
 */
export function loadProfiles(options: LoadProfilesOptions = {}): SubagentProfile[] {
  const cwd = options.cwd ? path.resolve(options.cwd) : process.cwd();
  const map = new Map<string, SubagentProfile>();

  for (const p of BUILTIN_PROFILES) {
    map.set(p.name, { ...p });
  }
  for (const p of loadProfilesFromDir(getUserProfilesDir(), "user")) {
    map.set(p.name, p);
  }
  for (const p of loadProfilesFromDir(getProjectProfilesDir(cwd), "project")) {
    map.set(p.name, p);
  }
  if (options.profileDir) {
    for (const p of loadProfilesFromDir(path.resolve(options.profileDir), "custom")) {
      map.set(p.name, p);
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function resolveProfile(
  name: string,
  options: LoadProfilesOptions = {},
): SubagentProfile | undefined {
  const profiles = loadProfiles(options);
  return profiles.find((p) => p.name === name);
}
