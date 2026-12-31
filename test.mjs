import assert from "node:assert/strict";
import { generate, compile, edit, schema } from "./engine.ts";
import { simulate } from "./simulation.ts";
const cases = [];
for (const [kind, topic] of Object.entries({
  load: "application servers",
  queue: "consumers in a queue",
  web: "browser DNS lookup",
  rag: "RAG retrieval",
  agent: "agent tool calls",
  cache: "entries in a cache",
})) {
  for (let i = 1; i <= 12; i++) {
    const prompt =
      (i % 2 ? "Explain " : "Visualize ") +
      (i % 3 ? "" : "advanced ") +
      i +
      " " +
      topic +
      " in " +
      i * 5 +
      " seconds";
    cases.push({ prompt, kind, i });
  }
}
const start = performance.now();
for (const { prompt, kind, i } of cases) {
  const p = schema.parse(generate(prompt));
  assert.equal(p.kind, kind, prompt);
  assert.equal(p.technical, i % 3 === 0);
  assert.equal(p.duration, i * 5);
  const { nodes, edges, steps } = compile(p);
  assert.equal(edges.length, nodes.length - 1);
  for (const [a, b] of edges) assert(nodes[a] && nodes[b] && a !== b);
  for (const [n, title, desc] of steps) assert(nodes[n] && title && desc);
  for (const a of nodes)
    for (const b of nodes)
      if (a !== b)
        assert(Math.abs(a.x - b.x) >= 135 || Math.abs(a.y - b.y) >= 135);
  if (kind === "web") assert.equal(steps.length, 14);
  if (kind === "cache") assert.equal(p.capacity, i);
  if (["load", "queue"].includes(kind)) {
    assert.equal(nodes.filter((n) => n.worker).length, i);
    const q = edit(edit(p, "disable server 1"), "change rate to 40");
    assert.equal(q.duration, p.duration);
    assert.deepEqual(q.offline, [1]);
    for (const t of [0, 1, 3.2, 8]) {
      const result = simulate(q, t);
      assert.deepEqual(result, simulate(q, t));
      const { Received, Completed, Active, Rejected, Pending } = result.metrics;
      assert.equal(Received, Math.floor(t * 40));
      assert.equal(Received, Completed + Active + Rejected + Pending);
      assert.equal(result.assigned[0], 0);
    }
  }
}
for (const prompt of [
  "draw a cat",
  "explain a thing",
  "0 servers",
  "13 servers",
  "1000 entries in cache",
  "queue with -3 consumers",
])
  assert.throws(() => generate(prompt));
const p = generate("show four application servers behind a load balancer");
assert.equal(p.count, 4);
assert.equal(generate("show six servers").count, 6);
assert.deepEqual(generate("show two unavailable servers").offline, [1, 2]);
assert.equal(edit(edit(p, "add another server"), "add a database").count, 5);
assert.equal(compile(edit(p, "add a database")).nodes.at(-1).role, "Database");
assert.equal(
  simulate({ ...p, offline: [1, 2, 3, 4] }, 10).metrics.Rejected,
  60,
);
assert.deepEqual(simulate(p, 4).assigned, [6, 6, 6, 6]);
assert.equal(
  simulate({ ...generate("cache"), rate: 1, ttl: 2 }, 4).metrics.Hits,
  2,
);
assert.equal(simulate(generate("rag"), 1).metrics["Keyword matches"], 1);
assert(
  simulate(
    { ...generate("agent"), enabled: false, retry: false },
    3,
  ).log.includes("Stopped"),
);
console.log(
  cases.length,
  "valid generations, 6 expected rejections and regression checks passed in",
  Math.round(performance.now() - start),
  "ms",
);
const internet = generate("internet");
assert.equal(compile({ ...internet, warm: true }).steps.length, 4);
assert.equal(
  simulate({ ...internet, edge: true }, 5).metrics["Origin requests"],
  0,
);
assert.equal(simulate({ ...internet, dns: true }, 5).metrics["DNS lookups"], 0);
const labeled = { ...p, db: true, labels: { n14: "Orders" } };
assert.equal(
  compile(edit(labeled, "add a server")).nodes.at(-1).label,
  "Orders",
);

const legacy = JSON.parse(JSON.stringify(p));
delete legacy.connections;
assert.deepEqual(compile(schema.parse(legacy)), compile(p));
const cut = edit(p, "disconnect n1 from n2");
assert.deepEqual(simulate(cut, 4).assigned, [0, 8, 8, 8]);
assert.deepEqual(edit(cut, "connect n1 to n2"), p);
assert.equal(
  simulate(edit(cut, "disconnect n0 from n1"), 4).metrics.Rejected,
  24,
);
const waiting = edit(
  generate("queue with one consumer"),
  "disconnect n1 from n2",
);
assert.equal(simulate(waiting, 1).metrics.Pending, 6);
const extra = edit(labeled, "connect n14 to n0");
const larger = edit(extra, "add another server");
assert.deepEqual(compile(larger).edges.at(-1), [7, 0]);
assert.deepEqual(edit(larger, "remove database").connections, []);
assert.deepEqual(schema.parse(JSON.parse(JSON.stringify(extra))), extra);
assert.throws(() => edit(p, "connect n0 to n1"));
assert.throws(() => edit(cut, "disconnect n1 from n2"));
assert.throws(() => edit(p, "disconnect n0 from n3"));
assert.throws(() => edit(p, "connect n0 to n0"));
assert.throws(() => edit(p, "connect n10 to n3"));
const evt = extra.connections[0];
for (const connections of [
  [evt, evt],
  [{ ...evt, end: 0 }],
  [{ ...evt, start: 80, end: 30 }],
  [{ ...evt, label: " " }],
  [{ ...evt, from: "missing" }],
  [{ ...evt, action: "execute" }],
  Array(41).fill(evt),
])
  assert(!schema.safeParse({ ...extra, connections }).success);
assert.deepEqual(
  compile(edit(internet, "disconnect n0 from n1")).links.map((c) => c.index),
  [1, 2, 3, 4],
);
console.log(
  "Connection validation, routing, legacy defaults and topology edits passed",
);
assert.throws(() => edit(p, "add 99999999 servers"));
assert.equal(schema.safeParse({ ...p, count: 99999999 }).success, false);
