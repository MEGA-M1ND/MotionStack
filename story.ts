import { z } from "zod";
export const audiences = [
  "Beginner",
  "Engineer",
  "Architect",
  "Business",
] as const;
const text = z.string().trim().min(1).max(180),
  name = text.max(38),
  id = z.string().regex(/^[a-zA-Z][\w-]{0,23}$/);
const job = z.strictObject({
  id,
  label: name,
  seconds: z.number().int().min(1).max(15),
  role: z.enum([
    "person",
    "store",
    "service",
    "document",
    "payment",
    "vehicle",
    "code",
    "message",
  ]),
  undo: id.nullable(),
  requires: id.array().max(8),
  retries: z.number().int().min(0).max(3),
  timeout: z.number().int().min(1).max(60).nullable(),
});
export const shots = [
  "establish",
  "reveal",
  "focus",
  "pan",
  "zoom",
  "follow",
  "split",
  "compare",
  "branch",
  "slow",
  "detail",
  "progress",
  "overview",
] as const;
const step = z.strictObject({
  group: name,
  jobs: job.array().min(1).max(4),
  join: z.enum(["all", "any", "subset"]),
  subset: id.array().max(3),
  when: z.strictObject({ decision: id, yes: z.boolean() }).array().max(6),
  needsState: name.nullable(),
  state: name,
  kind: z.enum([
    "task",
    "approval",
    "decision",
    "async",
    "optional",
    "terminal",
  ]),
  question: name.nullable(),
  shot: z.enum(shots),
  lines: z.strictObject({
    Beginner: text,
    Engineer: text,
    Architect: text,
    Business: text,
  }),
});
export const planSchema = z.strictObject({
  title: text.max(65),
  objective: text,
  missing: text.array().max(6),
  assumptions: text.array().min(1).max(6),
  unsupported: text.array().max(5),
  object: z.strictObject({
    id: name,
    name,
    fields: z.strictObject({ key: name, value: name }).array().min(1).max(6),
  }),
  steps: step.array().min(2).max(32),
});
const schema = planSchema.extend({
  steps: step.extend({ ifState: name.optional() }).array().min(2).max(32),
  version: z.literal(3),
  source: z.enum(["Local story", "AI story"]),
  prompt: z.string().min(1).max(1500),
  audience: z.enum(audiences),
  choices: z.array(id).max(6),
});
export type Story = z.infer<typeof schema>;
export type Step = Story["steps"][number];
export type Job = Step["jobs"][number];
export type Beat = {
  step: Step;
  start: number;
  end: number;
  before: string;
  completed: string[];
  cancelled: string[];
  events: { job: Job; start: number; end: number; result: string }[];
  yes: boolean;
  inputs: string[];
};
export function gate(s: Step) {
  return ["approval", "decision", "optional"].includes(s.kind);
}
function fail(s: Step, msg: string): never {
  throw Error(s.jobs[0].label + " [" + s.jobs[0].id + "]: " + msg);
}
// Each row consumes the previous active barrier. Extra hard dependencies may span rows.
export function schedule(p: Story, negative = p.choices) {
  const done = new Set<string>(),
    reversed = new Set<string>(),
    visited = new Set<string>(),
    beats: Beat[] = [];
  let start = 0,
    state = "New",
    terminal = false,
    inputs: string[] = [];
  for (const s of p.steps) {
    if (s.ifState && state !== s.ifState) continue;
    if (
      !s.when.every(
        (w) =>
          visited.has(w.decision) && negative.includes(w.decision) !== w.yes,
      )
    )
      continue;
    if (terminal)
      fail(
        s,
        "Unreachable after a terminal outcome. Check the branch conditions.",
      );
    if (s.needsState !== null && s.needsState !== state)
      fail(s, "Requires " + s.needsState + " but received " + state);
    const durations = s.jobs.map((j) => j.seconds * (1 + j.retries));
    const span =
      s.join === "all"
        ? Math.max(...durations)
        : s.join === "any"
          ? Math.min(...durations)
          : Math.max(
              ...durations.filter((_, i) => s.subset.includes(s.jobs[i].id)),
            );
    const beat: Beat = {
      step: s,
      start,
      end: start + span,
      before: state,
      completed: [],
      cancelled: [],
      events: [],
      yes: !negative.includes(s.jobs[0].id),
      inputs,
    };
    for (const [i, j] of s.jobs.entries()) {
      for (const ref of j.requires)
        if (!done.has(ref) || reversed.has(ref))
          fail(s, "Missing required input " + ref);
      const cancelled = durations[i] > span;
      if (j.undo) {
        if (!done.has(j.undo) || reversed.has(j.undo) || cancelled)
          fail(s, "Cannot compensate " + j.undo + " on this path");
        reversed.add(j.undo);
      }
      for (let k = 0; k <= j.retries && k * j.seconds < span; k++) {
        const limit = (k + 1) * j.seconds;
        beat.events.push({
          job: j,
          start: start + k * j.seconds,
          end: start + Math.min(span, limit),
          result:
            limit > span
              ? "cancelled"
              : k < j.retries
                ? j.timeout
                  ? "timeout"
                  : "retry"
                : j.undo
                  ? "reversed"
                  : "done",
        });
      }
      (cancelled ? beat.cancelled : beat.completed).push(j.id);
    }
    beat.completed.forEach((x) => done.add(x));
    inputs = beat.completed;
    if (gate(s)) visited.add(s.jobs[0].id);
    beats.push(beat);
    start += span;
    state = s.state;
    terminal = s.kind === "terminal";
  }
  if (!terminal)
    throw Error(
      "Missing terminal outcome for " + (negative.join(", ") || "default path"),
    );
  return beats;
}
export function validateStory(raw: unknown) {
  const p = schema.parse(raw),
    ids = new Map<string, number>(),
    gates: string[] = [];
  for (const [i, s] of p.steps.entries()) {
    for (const j of s.jobs) {
      if (ids.has(j.id)) fail(s, "Duplicate execution of " + j.id);
      ids.set(j.id, i);
      if (j.timeout !== null && (!j.retries || j.seconds !== j.timeout))
        fail(
          s,
          "Timeout must match the attempt duration and have a bounded retry",
        );
    }
    if (gate(s)) {
      if (!s.question || s.jobs.length !== 1)
        fail(s, "A decision needs one component and a question");
      gates.push(s.jobs[0].id);
    } else if (s.question) fail(s, "Question requires a decision");
    if (
      s.join === "subset"
        ? s.subset.length === 0 ||
          new Set(s.subset).size !== s.subset.length ||
          s.subset.length >= s.jobs.length ||
          s.subset.some((x) => !s.jobs.some((j) => j.id === x))
        : s.subset.length > 0
    )
      fail(s, "Impossible join. Select a proper subset of this fork.");
    if (s.jobs.length === 1 && s.join !== "all")
      fail(s, "Join requires a fork");
    if (new Set(s.when.map((w) => w.decision)).size !== s.when.length)
      fail(s, "Duplicate or contradictory conditions");
    if (new Set(Object.values(s.lines)).size !== 4)
      fail(s, "Explain each audience separately");
  }
  if (
    gates.length > 6 ||
    p.choices.some((x) => !gates.includes(x)) ||
    new Set(p.choices).size !== p.choices.length
  )
    throw Error("Choose valid outcomes for at most six decisions");
  for (const [i, s] of p.steps.entries()) {
    for (const w of s.when)
      if (!gates.includes(w.decision) || ids.get(w.decision)! >= i)
        fail(s, "Missing or later decision " + w.decision);
    for (const j of s.jobs) {
      for (const ref of [...j.requires, ...(j.undo ? [j.undo] : [])]) {
        if (!ids.has(ref)) fail(s, "Unknown component " + ref);
        if (ids.get(ref)! >= i)
          fail(s, "Cycle or invalid dependency order at " + ref);
      }
      if (
        j.undo &&
        (s.jobs.length > 1 ||
          p.steps[ids.get(j.undo)!].jobs.find((x) => x.id === j.undo)?.undo)
      )
        fail(s, "Compensation must be a separate step for an original action");
    }
  }
  for (const g of gates)
    for (const yes of [true, false])
      if (
        !p.steps.some((s) =>
          s.when.some((w) => w.decision === g && w.yes === yes),
        )
      )
        throw Error("Missing " + (yes ? "yes" : "no") + " outcome for " + g);
  const reached = new Set<Step>();
  for (let n = 0; n < 2 ** gates.length; n++) {
    const path = schedule(
      p,
      gates.filter((_, i) => n & (1 << i)),
    );
    path.forEach((b) => reached.add(b.step));
    for (const b of path)
      if (
        gate(b.step) &&
        !path.some((x) =>
          x.step.when.some((w) => w.decision === b.step.jobs[0].id),
        )
      )
        fail(b.step, "Outcome has no active destination");
  }
  for (const s of p.steps) if (!reached.has(s)) fail(s, "Unreachable step");
  return p;
}
export function inspect(p: Story, beats: Beat[], time: number) {
  const active = beats.find((b) => time < b.end) ?? beats.at(-1)!;
  const history = beats
    .filter((b) => time >= b.end)
    .map((b) => ({
      time: b.end,
      state: b.step.state,
      location: b.step.jobs
        .filter((j) => b.completed.includes(j.id))
        .map((j) => j.label)
        .join(" + "),
    }));
  return {
    ...p.object,
    history,
    state: history.at(-1)?.state ?? "New",
    location:
      time >= active.end
        ? history.at(-1)!.location
        : active.step.jobs.map((j) => j.label).join(" + "),
    active,
  };
}
export function editStory(p: Story, command: string) {
  const q = structuredClone(p),
    rename = /^rename (.+?) to (.+)$/i.exec(command.trim()),
    timing = /^set (.+?) to (\d+) seconds?$/i.exec(command.trim()),
    match = rename || timing;
  if (!match) throw Error("Try Rename A to B or Set A to 5 seconds.");
  const jobs = q.steps
    .flatMap((s) => s.jobs)
    .filter((j) => j.label.toLowerCase() === match[1].toLowerCase());
  if (jobs.length !== 1) throw Error("Select a unique component name.");
  if (rename) {
    const old = jobs[0].label;
    jobs[0].label = match[2];
    // Update explicit mentions in generated copy, preserving the original request and independent wording.
    const mention = new RegExp(
      "(?<![\\p{L}\\p{N}])" +
        old.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
        "(?![\\p{L}\\p{N}])",
      "gu",
    );
    for (const s of q.steps)
      for (const audience of audiences)
        s.lines[audience] = s.lines[audience].replace(mention, () => match[2]);
  } else jobs[0].seconds = Number(match[2]);
  return validateStory(q);
}

export function subprocesses(beats: Beat[]) {
  const groups = new Map<string, { start: number; end: number }>();
  for (const beat of beats) {
    const names = beat.step.group.split(" / ");
    for (let depth = 1; depth <= names.length; depth++) {
      const path = names.slice(0, depth).join(" / ");
      groups.set(path, {
        start: groups.get(path)?.start ?? beat.start,
        end: beat.end,
      });
    }
  }
  return groups;
}
