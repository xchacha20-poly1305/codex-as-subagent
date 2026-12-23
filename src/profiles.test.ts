import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { loadProfiles, parseProfileMarkdown } from "./profiles.js";

describe("profiles", () => {
  it("parses Markdown + YAML frontmatter into a SubagentProfile", () => {
    const md = `---
name: reviewer
description: Strict code reviewer
model: luna
effort: medium
sandbox: read-only
approval: never
alwaysApprove: true
ephemeral: true
---

Focus on correctness, edge cases, and security.
`;
    const parsed = parseProfileMarkdown(md, "fallback", "project", "/tmp/reviewer.md");
    assert.equal(parsed.name, "reviewer");
    assert.equal(parsed.description, "Strict code reviewer");
    assert.equal(parsed.model, "luna");
    assert.equal(parsed.effort, "medium");
    assert.equal(parsed.sandbox, "read-only");
    assert.equal(parsed.approval, "never");
    assert.equal(parsed.alwaysApprove, true);
    assert.equal(parsed.ephemeral, true);
    assert.equal(parsed.developerInstructions, "Focus on correctness, edge cases, and security.");
    assert.equal(parsed.source, "project");
  });

  it("loads project profiles overriding builtin profiles by name", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cas-profiles-"));
    try {
      const profilesDir = path.join(tmpDir, ".codex-subagent", "profiles");
      fs.mkdirSync(profilesDir, { recursive: true });
      fs.writeFileSync(
        path.join(profilesDir, "explore.md"),
        `---
description: Custom explore
effort: medium
---
Custom exploration instructions.
`,
        "utf8",
      );

      const loaded = loadProfiles({ cwd: tmpDir });
      const explore = loaded.find((p) => p.name === "explore");
      assert.ok(explore);
      assert.equal(explore.source, "project");
      assert.equal(explore.description, "Custom explore");
      assert.equal(explore.effort, "medium");
      assert.equal(explore.developerInstructions, "Custom exploration instructions.");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
