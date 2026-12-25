import crypto from "node:crypto";
import { resolveProfile } from "./profiles.js";
import { runSubagent } from "./runner.js";
import type { JobSnapshot, JobStatus, RunOptions, RunResult } from "./types.js";

export type SubagentRunner = (options: RunOptions) => Promise<RunResult>;

export interface JobManagerOptions {
  runner?: SubagentRunner;
  maxRetainedFinished?: number;
}

interface ManagedJob {
  jobId: string;
  status: JobStatus;
  startedAtMs: number;
  finishedAtMs?: number;
  promptPreview: string;
  profile?: string;
  threadId?: string;
  cwd?: string;
  result?: RunResult;
  error?: string;
  cancelRequested: boolean;
  controller: AbortController;
  done: Promise<void>;
}

const DEFAULT_MAX_RETAINED_FINISHED = 100;
const PROMPT_PREVIEW_LIMIT = 120;

function makePromptPreview(prompt: string): string {
  const parts: string[] = [];
  let inSpace = true;
  for (const ch of prompt.trim()) {
    const isSpace = ch === " " || ch === "\n" || ch === "\r" || ch === "\t";
    if (isSpace) {
      if (!inSpace) {
        parts.push(" ");
        inSpace = true;
      }
    } else {
      parts.push(ch);
      inSpace = false;
    }
  }
  const normalized = parts.join("");
  if (normalized.length <= PROMPT_PREVIEW_LIMIT) {
    return normalized;
  }
  return `${normalized.slice(0, PROMPT_PREVIEW_LIMIT - 1)}…`;
}

function toSnapshot(job: ManagedJob): JobSnapshot {
  const endMs = job.finishedAtMs ?? Date.now();
  return {
    jobId: job.jobId,
    status: job.status,
    startedAt: new Date(job.startedAtMs).toISOString(),
    ...(job.finishedAtMs !== undefined
      ? { finishedAt: new Date(job.finishedAtMs).toISOString() }
      : {}),
    elapsedMs: Math.max(0, endMs - job.startedAtMs),
    promptPreview: job.promptPreview,
    ...(job.profile ? { profile: job.profile } : {}),
    ...(job.threadId ? { threadId: job.threadId } : {}),
    ...(job.cwd ? { cwd: job.cwd } : {}),
    ...(job.result ? { result: job.result } : {}),
    ...(job.error ? { error: job.error } : {}),
  };
}

function waitForDelayOrAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0 || signal?.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export class JobManager {
  private readonly runner: SubagentRunner;
  private readonly maxRetainedFinished: number;
  private readonly jobs = new Map<string, ManagedJob>();

  constructor(options: JobManagerOptions = {}) {
    this.runner = options.runner ?? runSubagent;
    this.maxRetainedFinished = options.maxRetainedFinished ?? DEFAULT_MAX_RETAINED_FINISHED;
  }

  start(options: RunOptions): JobSnapshot {
    if (!options.prompt || !options.prompt.trim()) {
      throw new Error("Prompt must not be empty");
    }

    if (options.profile) {
      const profileDef = resolveProfile(options.profile, {
        cwd: options.cwd,
        profileDir: options.profileDir,
      });
      if (!profileDef) {
        throw new Error(
          `Unknown profile "${options.profile}". Run "codex-as-subagent profiles" to see available profiles.`,
        );
      }
    }

    const jobId = crypto.randomUUID();
    const controller = new AbortController();

    if (options.signal) {
      if (options.signal.aborted) {
        controller.abort(options.signal.reason);
      } else {
        options.signal.addEventListener(
          "abort",
          () => controller.abort(options.signal?.reason),
          { once: true },
        );
      }
    }

    let resolveDone!: () => void;
    const done = new Promise<void>((resolve) => {
      resolveDone = resolve;
    });

    const job: ManagedJob = {
      jobId,
      status: "running",
      startedAtMs: Date.now(),
      promptPreview: makePromptPreview(options.prompt),
      profile: options.profile,
      threadId: options.threadId,
      cwd: options.cwd,
      cancelRequested: false,
      controller,
      done,
    };

    this.jobs.set(jobId, job);

    const runOptions: RunOptions = {
      ...options,
      signal: controller.signal,
    };

    let runnerPromise: Promise<RunResult>;
    try {
      runnerPromise = Promise.resolve(this.runner(runOptions));
    } catch (err) {
      runnerPromise = Promise.reject(err);
    }

    void runnerPromise
      .then((result) => {
        job.result = result;
        if (result.threadId) {
          job.threadId = result.threadId;
        }
        if (job.cancelRequested) {
          job.status = "cancelled";
          if (result.error) job.error = result.error;
        } else if (result.status === "completed") {
          job.status = "completed";
        } else if (result.status === "interrupted") {
          job.status = "interrupted";
          if (result.error) job.error = result.error;
        } else {
          job.status = "failed";
          job.error = result.error ?? "Codex turn failed";
        }
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        if (job.cancelRequested) {
          job.status = "cancelled";
          job.error = message;
        } else {
          job.status = "failed";
          job.error = message;
        }
      })
      .finally(() => {
        if (job.finishedAtMs === undefined) {
          job.finishedAtMs = Date.now();
        }
        resolveDone();
        this.pruneFinishedJobs();
      });

    return toSnapshot(job);
  }

  get(jobId: string): JobSnapshot | undefined {
    const job = this.jobs.get(jobId);
    return job ? toSnapshot(job) : undefined;
  }

  async wait(jobId: string, waitMs = 0, signal?: AbortSignal): Promise<JobSnapshot | undefined> {
    const job = this.jobs.get(jobId);
    if (!job) return undefined;

    if (job.status === "running" && waitMs > 0 && !signal?.aborted) {
      await Promise.race([job.done, waitForDelayOrAbort(waitMs, signal)]);
    }

    return toSnapshot(job);
  }

  list(filter: { status?: JobStatus | "all" } = {}): JobSnapshot[] {
    const status = filter.status ?? "all";
    const items: ManagedJob[] = [];
    for (const job of this.jobs.values()) {
      if (status === "all" || job.status === status) {
        items.push(job);
      }
    }
    items.sort((a, b) => b.startedAtMs - a.startedAtMs);
    return items.map(toSnapshot);
  }

  async cancel(jobId: string, reason = "Job cancelled by caller"): Promise<JobSnapshot | undefined> {
    const job = this.jobs.get(jobId);
    if (!job) return undefined;

    if (job.status !== "running") {
      return toSnapshot(job);
    }

    job.cancelRequested = true;
    job.controller.abort(new Error(reason));

    // Give the runner a short window to finish turn/interrupt cleanup cleanly.
    await Promise.race([job.done, waitForDelayOrAbort(3000)]);

    if (job.status === "running") {
      job.status = "cancelled";
      job.error = reason;
      job.finishedAtMs = Date.now();
    }

    return toSnapshot(job);
  }

  cancelAll(reason = "MCP server shutting down"): void {
    for (const job of this.jobs.values()) {
      if (job.status === "running") {
        job.cancelRequested = true;
        job.controller.abort(new Error(reason));
      }
    }
  }

  private pruneFinishedJobs(): void {
    const finished: ManagedJob[] = [];
    for (const job of this.jobs.values()) {
      if (job.status !== "running") {
        finished.push(job);
      }
    }
    if (finished.length <= this.maxRetainedFinished) {
      return;
    }
    finished.sort((a, b) => (a.finishedAtMs ?? a.startedAtMs) - (b.finishedAtMs ?? b.startedAtMs));
    const excess = finished.length - this.maxRetainedFinished;
    for (let i = 0; i < excess; i++) {
      const target = finished[i];
      if (target) {
        this.jobs.delete(target.jobId);
      }
    }
  }
}
