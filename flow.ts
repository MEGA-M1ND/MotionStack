import { z } from "zod";

export const groups = {
  Actors: "Customer|Employee|User|Administrator|Reviewer|External organization",
  Applications:
    "Web application|Mobile application|Backend application|API|Microservice|External service|Processing engine",
  Infrastructure:
    "Server|Container|Cloud environment|Network|Load balancer|API gateway",
  Data: "Database|Cache|Document|Object storage|Queue|Event stream|Data warehouse",
  Business:
    "Approval|Decision|Payment|Notification|Task|Verification|Record|Business process",
  AI: "AI agent|Language model|Tool|Retriever|Embedding model|Knowledge base|Evaluator|Human approval",
  Generic: "Custom|Group|Boundary|Annotation|Data object",
};
export const actions = [
  "appear",
  "disappear",
  "move",
  "highlight",
  "dim",
  "pulse",
  "connect",
  "disconnect",
  "transfer",
  "request",
  "response",
  "wait",
  "process",
  "complete",
  "fail",
  "retry",
  "approve",
  "reject",
  "branch",
  "merge",
  "parallel",
  "state change",
  "counter",
  "focus",
  "annotation",
] as const;
export const depths = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Business",
] as const;
const descriptions: Record<string, string> = {
  Actors: "Initiates a case or takes responsibility for the next action.",
  Applications:
    "Accepts input and produces the result used by the next operation.",
  Infrastructure: "Provides a place to run work or route information.",
  Data: "Keeps information available for a later operation.",
  Business: "Records a business action and its outcome.",
  AI: "Produces or checks information that may need human review.",
  Generic: "Represents a named step or artifact in this workflow.",
  Approval: "A reviewer authorizes the next step or returns the case.",
  Payment: "Requests authorization before money changes hands.",
  Cache: "Keeps a temporary copy to avoid repeated reads from a slower store.",
  Database: "Stores durable records so later requests can find them.",
  Queue: "Buffers work until a consumer is ready.",
  Decision: "Selects an outcome based on a stated condition.",
  Notification: "Sends a status update to a person or application.",
  Verification: "Checks the submitted evidence before committing a change.",
  API: "Defines the operations and data a client can request.",
  "AI agent": "Plans actions and delegates a bounded task to a tool.",
  "Language model":
    "Generates text from supplied context. Its output needs verification.",
  Retriever: "Finds candidate evidence for a question.",
  "Embedding model":
    "Maps input into numeric vectors for similarity comparisons.",
};
const visuals: Record<string, string> = {
  Actors: "Clients",
  Applications: "CDN",
  Infrastructure: "Server",
  Data: "Database",
  Business: "Review",
  AI: "Planner",
  Generic: "Context",
};
export const registry = Object.fromEntries(
  Object.entries(groups).flatMap(([category, names]) =>
    names.split("|").map((type) => [
      type,
      {
        type,
        category,
        visual:
          (
            {
              Queue: "Queue",
              Cache: "Cache",
              "AI agent": "Tool",
              Document: "Context",
              Notification: "Queue",
              Approval: "Result",
              Decision: "Index",
              Payment: "Payment",
              Verification: "Tokens",
              Task: "Task",
              Record: "Database",
              "Load balancer": "Balancer",
            } as Record<string, string>
          )[type] ?? visuals[category],
        states: [
          "waiting",
          "active",
          "completed",
          "failed",
          "approved",
          "rejected",
          "retrying",
          "disconnected",
          "hidden",
        ],
        inputs: ["in"],
        outputs: ["out"],
        actions,
        editable: ["label", "position", "type"],
        description: descriptions[type] ?? descriptions[category],
        aria: category + " · " + type,
        binding:
          (
            {
              Queue: "queue",
              Cache: "cache",
              "Load balancer": "load",
              "AI agent": "agent",
              Retriever: "rag",
              Network: "web",
            } as Record<string, string>
          )[type] ?? null,
      },
    ]),
  ),
);
export const types = Object.keys(registry);
export const glossary: Record<string, string> = {
  API: "Application programming interface",
  AI: "Artificial intelligence",
  LLM: "Large language model",
  DNS: "Domain name system",
  CDN: "Content delivery network",
  CSV: "Comma-separated values",
  SQL: "Structured query language",
  PDF: "Portable document format",
  VPN: "Virtual private network",
  DHCP: "Dynamic host configuration protocol",
  SSH: "Secure shell",
  ISP: "Internet service provider",
  CRM: "Customer relationship management",
  BI: "Business intelligence",
  CDC: "Change data capture",
  RAG: "Retrieval-augmented generation",
  TCP: "Transmission control protocol",
  SKU: "Stock keeping unit",
  ID: "Identifier",
  HTTP: "Hypertext transfer protocol",
};
export const expand = (text: string) =>
  text.replace(/\b[A-Z]{2,}\b/g, (k) =>
    glossary[k] ? glossary[k] + " (" + k + ")" : k,
  );
const key = z.string().regex(/^[a-zA-Z][\w-]{0,35}$/);
const short = z.string().trim().min(1).max(58);
const text = z.string().trim().min(1).max(650);
const component = z.strictObject({
  id: key,
  label: short,
  type: z.enum(types),
  position: z
    .strictObject({
      x: z.number().min(80).max(1020),
      y: z.number().min(72).max(7500),
    })
    .nullable(),
});
const scene = z.strictObject({
  id: key,
  title: short,
  narration: z.string().max(650),
  seconds: z.number().min(1).max(45),
  action: z.enum(actions),
  annotation: z.string().max(130),
  data: short,
  targets: z.array(component).min(1).max(4),
  choice: z.strictObject({ yes: short, no: short }).nullable(),
  condition: z
    .strictObject({ gate: key, path: z.enum(["yes", "no"]) })
    .nullable(),
});
export const flowShape = z.strictObject({
  version: z.literal(2),
  title: z.string().trim().min(1).max(90),
  domain: short,
  prompt: z.string().max(1500),
  source: z.enum(["Sample", "Local", "AI assisted"]),
  mode: z.enum(["Explain", "Animate"]),
  depth: z.enum(depths),
  theme: z.enum(["Minimal technical", "Premium isometric"]),
  direction: z.enum(["horizontal", "vertical"]),
  objective: text,
  assumption: text,
  example: short,
  summary: text,
  scenes: z.array(scene).min(2).max(32),
});
export type Flow = z.infer<typeof flowShape>;
export type Scene = Flow["scenes"][number];
export type Node = Scene["targets"][number];
export type Choices = Record<string, "yes" | "no">;
export const flowSchema = flowShape.superRefine((p, ctx) => {
  const ids = new Set<string>(),
    gates = new Set<string>();
  let open: string | null = null;
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  for (const s of p.scenes) {
    for (const { id } of [s, ...s.targets]) {
      if (ids.has(id) || Object.hasOwn(Object.prototype, id))
        fail("Duplicate or reserved identifier");
      ids.add(id);
    }
    if (
      s.condition &&
      (!gates.has(s.condition.gate) || open !== s.condition.gate)
    )
      fail("A decision must precede its outcomes");
    if (!s.condition) open = s.choice ? s.id : null;
    if (s.choice) {
      if (s.choice.yes === s.choice.no || s.condition)
        fail("Use distinct outcomes and one decision level");
      gates.add(s.id);
      for (const path of ["yes", "no"])
        if (
          !p.scenes.some(
            (x) => x.condition?.gate === s.id && x.condition.path === path,
          )
        )
          fail("Both decision paths need a scene");
    }
    const references = [...s.narration.matchAll(/\[([\w-]+)\]/g)];
    if (references.some((m) => !s.targets.some((x) => x.id === m[1])))
      fail("Narration references a missing target");
  }
  if (p.scenes.reduce((n, s) => n + s.targets.length, 0) > 40)
    fail("Keep workflows to 40 components");
});
export const included = (s: Scene, choices: Choices) =>
  !s.condition || (choices[s.condition.gate] ?? "yes") === s.condition.path;
export function timeline(p: Flow, choices: Choices = {}) {
  let time = 0;
  return p.scenes
    .filter((s) => included(s, choices))
    .map((s, i, all) => {
      const start = time;
      time += s.seconds;
      const prev = all[i - 1];
      return {
        scene: s,
        start,
        end: time,
        dependencies: prev?.targets.map((t) => t.id) ?? [],
        edges: (prev?.targets ?? []).flatMap((a) =>
          s.targets.map((b) => ({
            from: a.id,
            to: b.id,
            data: s.data,
            action: s.action,
          })),
        ),
      };
    });
}
export function frame(p: Flow, clock: number, choices: Choices = {}) {
  const track = timeline(p, choices);
  const duration = track.at(-1)!.end;
  const t = Math.min(duration, Math.max(0, clock));
  const active = track.find((e) => e.end > t) ?? track.at(-1)!;
  const progress = (t - active.start) / active.scene.seconds;
  const states: Record<string, string> = {};
  for (const e of track)
    for (const n of e.scene.targets) {
      const a = e.scene.action;
      states[n.id] =
        t < e.start
          ? "waiting"
          : e === active && progress < 1
            ? a === "retry"
              ? "retrying"
              : a === "wait"
                ? "waiting"
                : "active"
            : ((
                {
                  fail: "failed",
                  reject: "rejected",
                  approve: "approved",
                  disconnect: "disconnected",
                  disappear: "hidden",
                  branch:
                    e.scene.choice?.[choices[e.scene.id] ?? "yes"] ??
                    "completed",
                } as Record<string, string>
              )[a] ?? "completed");
    }
  return { active, duration, t, progress, states, track };
}
export function layout(p: Flow) {
  const coords = new Map<string, { x: number; y: number }>();
  const columns = p.direction === "vertical" ? 1 : 4;
  let cursor = 0;
  for (const s of p.scenes) {
    if ((cursor % columns) + s.targets.length > columns && columns > 1)
      cursor += columns - (cursor % columns);
    for (const n of s.targets) {
      const row = Math.floor(cursor / columns),
        col = row % 2 ? columns - 1 - (cursor % columns) : cursor % columns;
      const point = {
        x: 550 + (col - (columns - 1) / 2) * 265,
        y: 100 + row * 195,
      };
      coords.set(n.id, n.position ?? point);
      cursor++;
    }
  }
  const values = [...coords.values()];
  const overlap = values.some((a, i) =>
    values
      .slice(i + 1)
      .some((b) => Math.abs(a.x - b.x) < 196 && Math.abs(a.y - b.y) < 165),
  );
  return {
    coords,
    overlap,
    height: Math.max(240, ...values.map((v) => v.y + 112)),
  };
}
export function validate(p: Flow) {
  const result = flowSchema.safeParse(p);
  if (!result.success) throw Error(result.error.issues[0].message);
  if (layout(result.data).overlap)
    throw Error(
      "Components overlap. Move the pinned component or reset layout.",
    );
  return result.data;
}
