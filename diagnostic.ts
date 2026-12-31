import type { AnyProject } from "./projects.ts";
import { topic } from "./stories.ts";
type Attempt = {
  input: number | null;
  output: number | null;
  estimatedINR: number | null;
  ms: number;
};
type Provider = {
  model: string;
  attempts: Attempt[];
  pricingDate?: string;
  pricingSource?: string;
};
type Report = {
  started: number;
  source: string;
  stages: string[];
  promptVersion: string;
  authored: boolean | null;
  fallback: boolean | null;
  validation: string;
  provider: string | null;
  model: string | null;
  attempts: Attempt[];
  latencyMs: number;
  repairs: number;
  manualEdits: number;
  regenerations: number;
  failures: number;
  processingMs: number;
  previewMs: number | null;
  acceptableMs: number | null;
  exportsMs: number[];
  events: string[];
  pricingDate?: string;
  pricingSource?: string;
};
const active = () => location.pathname.match(/^\/studio\/([^/]+)/)?.[1];
const key = (id: string) => "diagnostic:" + id;
function persist(id: string, report: Report) {
  try {
    localStorage.setItem(key(id), JSON.stringify(report));
    window.dispatchEvent(new Event("measurement"));
  } catch {
    /* Measurement cannot block a project save. */
  }
}
export function reportFor(id: string): Report | null {
  try {
    return JSON.parse(localStorage.getItem(key(id)) || "null");
  } catch {
    return null;
  }
}
let last: Report | undefined,
  pending: Report | undefined,
  submitted = 0,
  entered = 0,
  previous = "",
  runs = 0;
export function enter() {
  if (!entered) entered = Date.now();
}
export function begin(prompt: string, mode: string, ai: boolean) {
  if (previous === prompt) runs++;
  else runs = 0;
  previous = prompt;
  submitted = Date.now();
  const authored = mode === "Story" && !ai && topic(prompt);
  pending = {
    started: entered || submitted,
    source: ai
      ? "AI " + mode
      : authored
        ? "Authored local lesson"
        : mode === "Story"
          ? "Controlled local story"
          : "Local " + mode,
    stages: [
      "prompt",
      ai
        ? "provider plan"
        : authored
          ? "topic match"
          : mode === "Simulate"
            ? "registered model"
            : "local parser",
    ],
    promptVersion: mode + "-3.1",
    authored: authored || mode === "Simulate" || (!ai && mode !== "Story"),
    fallback: false,
    validation: "pending",
    provider: ai ? "OpenAI" : null,
    model: null,
    attempts: [],
    latencyMs: 0,
    repairs: 0,
    manualEdits: 0,
    regenerations: runs,
    failures: 0,
    processingMs: 0,
    previewMs: null,
    acceptableMs: null,
    exportsMs: [],
    events: ["generate"],
  };
  if (runs && last) {
    pending.failures = last.failures;
    pending.attempts = [...last.attempts];
    pending.repairs = last.repairs;
    pending.processingMs = last.processingMs;
    pending.events = [...last.events, "retry generation"];
    if (last.provider && !pending.provider) {
      pending.provider = last.provider;
      pending.model = last.model;
    }
  }
}
export async function generateRequest(url: string, init: RequestInit) {
  const start = Date.now(),
    response = await fetch(url, init);
  const info = JSON.parse(
    response.headers.get("X-Generation") || "null",
  ) as Provider | null;
  const id = active();
  const r = pending ?? (id && reportFor(id));
  if (r && info) {
    r.provider = "OpenAI";
    r.model = info.model;
    r.attempts.push(...info.attempts);
    r.pricingDate = info.pricingDate;
    r.pricingSource = info.pricingSource;
    r.repairs += Math.max(0, info.attempts.length - 1);
    if (id && !pending) {
      r.regenerations++;
      r.processingMs += Date.now() - start;
      r.events.push(response.ok ? "regenerate" : "provider failed");
      if (!response.ok) r.failures++;
      persist(id, r);
    }
  }
  return response;
}
export function failed() {
  if (!pending) return;
  pending.validation = "failed";
  pending.failures++;
  pending.latencyMs = Date.now() - submitted;
  pending.processingMs += pending.latencyMs;
  last = pending;
  persist("lastFailure", pending);
  pending = undefined;
}
export function created(id: string, p: AnyProject, action: string) {
  const measured = !!pending;
  if (!pending) {
    previous = "";
    last = undefined;
    begin(
      "",
      p.version === 3 ? "Story" : p.version === 2 ? "Animate" : "Simulate",
      false,
    );
  }
  const r = pending!;
  if (!measured) {
    r.source = action;
    r.authored = action === "Sample" ? true : null;
    r.fallback = null;
    r.regenerations = 0;
    r.started = Date.now();
    r.promptVersion = "unknown";
  }
  if (
    p.version === 1 &&
    p.kind === "rag" &&
    p.query === "How does a cache work?" &&
    !p.prompt.includes(p.query)
  )
    r.fallback = true;
  if (p.version === 1)
    r.stages.push("registered simulation and authored instructional copy");
  if (p.version === 2)
    r.stages.push("typed components and authored explanation rules");
  if (p.version === 3) r.stages.push("storyboard", "object and execution plan");
  r.stages.push(
    "schema",
    p.version === 3
      ? "path validation"
      : p.version === 2
        ? "workflow validation"
        : "simulation settings",
  );
  r.validation = "passed";
  r.latencyMs = Date.now() - submitted;
  r.processingMs += r.latencyMs;
  last = undefined;
  persist(id, r);
  pending = undefined;
  entered = 0;
}
export function measure(event: string, ms = 0, id = active()) {
  if (!id) return;
  const r = reportFor(id);
  if (!r) return;
  if (event === "preview") {
    if (r.previewMs !== null) return;
    r.previewMs = Date.now() - r.started;
    r.stages.push("render");
  }
  if (event === "acceptable") r.acceptableMs ??= Date.now() - r.started;
  if (event === "edit") r.manualEdits++;
  if (event === "export") r.exportsMs.push(ms);
  if (event === "failure") r.failures++;
  r.processingMs += ms;
  r.events.push(event);
  persist(id, r);
}
export function diagnostic(id: string) {
  const r = reportFor(id);
  if (!r) return null;
  const known =
    r.promptVersion !== "unknown" &&
    (r.provider === null || r.attempts.length > 0);
  return {
    ...r,
    tokens:
      known && r.attempts.every((a) => a.input != null && a.output != null)
        ? r.attempts.reduce((n, a) => n + a.input! + a.output!, 0)
        : null,
    estimatedINR:
      known && r.attempts.every((a) => a.estimatedINR != null)
        ? r.attempts.reduce((n, a) => n + a.estimatedINR!, 0)
        : null,
  };
}
