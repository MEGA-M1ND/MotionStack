import { z } from "zod";
import type { Project, Kind } from "./engine.ts";

const endpoint = z.string().regex(/^n(?:[0-9]|1[0-4])$/);
const pair = z.object({ from: endpoint, to: endpoint });
export const changes = z
  .array(
    z.discriminatedUnion("action", [
      pair.extend({ action: z.literal("remove") }).strict(),
      pair
        .extend({
          action: z.literal("add"),
          label: z.string().trim().min(1).max(24),
          start: z.number().int().min(0).max(99),
          end: z.number().int().min(1).max(100),
        })
        .strict(),
    ]),
  )
  .max(40)
  .default([]);
export type Change = z.infer<typeof changes>[number];
type Pair = z.infer<typeof pair>;
type Topology = { kind: Kind; count: number; db: boolean };
export const same = (a: Pair, b: Pair) => a.from === b.from && a.to === b.to;
export function topology(p: Topology) {
  if (!Number.isInteger(p.count) || p.count < 1 || p.count > 12)
    throw Error("Expected 1–12 components in the pool");
  const pool = p.kind === "load" || p.kind === "queue";
  const size = pool
    ? p.count + 2
    : p.kind === "web"
      ? 6
      : p.kind === "cache"
        ? 3
        : 5;
  const keys = Array.from({ length: size }, (_, i) => "n" + i);
  const base: Pair[] = [];
  if (pool) {
    base.push({ from: "n0", to: "n1" });
    for (const key of keys.slice(2)) {
      base.push({ from: "n1", to: key });
      if (p.db) base.push({ from: key, to: "n14" });
    }
    if (p.db) keys.push("n14");
  } else
    for (let i = 1; i < size; i++)
      base.push({
        from: "n" + (p.kind === "web" && i === 2 ? 0 : i - 1),
        to: keys[i],
      });
  return { keys, base };
}
export function validateConnections(
  p: Topology & { connections: Change[] },
  ctx: z.RefinementCtx,
) {
  if (p.count < 1 || p.count > 12 || p.connections.length > 40) return;
  const { keys, base } = topology(p);
  p.connections.forEach((c, i) => {
    let message = "";
    if (!keys.includes(c.from) || !keys.includes(c.to))
      message = "Missing component";
    else if (c.from === c.to) message = "Choose two different components";
    else if (p.connections.slice(0, i).some((x) => same(x, c)))
      message = "Duplicate connection";
    else if (base.some((x) => same(x, c)) !== (c.action === "remove"))
      message = "Invalid default connection override";
    else if (c.action === "add" && c.start >= c.end)
      message = "Transfer must end after it starts";
    if (message)
      ctx.addIssue({ code: "custom", path: ["connections", i], message });
  });
}
export function resolve(p: Project) {
  const { base, keys } = topology(p);
  const links = base
    .map((c, index) => ({
      ...c,
      index,
      event: undefined as Extract<Change, { action: "add" }> | undefined,
    }))
    .filter((c) => !p.connections.some((x) => same(x, c)));
  for (const c of p.connections)
    if (c.action === "add")
      links.push({ from: c.from, to: c.to, index: -1, event: c });
  return {
    links,
    edges: links.map((c) => [keys.indexOf(c.from), keys.indexOf(c.to)]),
  };
}
// Count or database edits remove only overrides whose endpoints disappeared.
export function resize(p: Project) {
  const { keys } = topology(p);
  return {
    ...p,
    connections: p.connections.filter(
      (c) => keys.includes(c.from) && keys.includes(c.to),
    ),
  };
}
export function disconnected(p: Project, i: number) {
  return p.connections.some(
    (c) => c.action === "remove" && c.from === "n1" && c.to === "n" + (i + 1),
  );
}
