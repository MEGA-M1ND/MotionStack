import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { meter, parsePlan } from "./inference.mjs";
import { generate, compile, edit } from "./engine.ts";
import { simulate, createPlayback } from "./simulation.ts";
const p = generate(
  "Show five web servers at 37 rps with two offline and no database for 48 seconds",
);
assert.deepEqual(
  [p.kind, p.count, p.rate, p.offline, p.db, p.duration],
  ["load", 5, 37, [1, 2], false, 48],
);
const q = generate("A queue with 7 workers at 42 messages/s, capacity 19");
assert.deepEqual([q.count, q.rate, q.capacity], [7, 42, 19]);
const cache = generate("cache TTL 4 seconds and 23 entries for 60 seconds");
assert.deepEqual([cache.ttl, cache.capacity, cache.duration], [4, 23, 60]);
assert.equal(
  generate('Illustrate a RAG workflow, top 2, question "What is DNS?"').query,
  "What is DNS?",
);
assert.equal(generate("Show a weather agent").query, "Weather");
for (const prompt of [
  "a balance sheet",
  "a drag race",
  "curling stones",
  "a stool",
  "2.5 servers",
  "thirteen servers",
  "weighted load balancing",
  "queue with zero consumers",
  "five servers and six offline",
  "7 or 8 servers with 3 servers",
])
  assert.throws(() => generate(prompt), prompt);
let work = generate("Six servers with a database");
for (const command of [
  "disable server 3",
  "connect n2 to n0",
  "rename server 4 Green",
  "change rate to 55",
  "add two servers",
  "duration 40 seconds",
])
  work = edit(work, command);
assert.deepEqual(
  [
    work.offline,
    work.count,
    work.rate,
    work.duration,
    work.db,
    work.connections.length,
    compile(work).nodes[5].label,
  ],
  [[3], 8, 55, 40, true, 1, "Green"],
);
for (const cmd of [
  "remove server 2",
  "disable caching",
  "increase rate",
  "add -2 servers",
  "set 2.5 servers",
  "disable server 11",
  "disable server 1 and add 4 servers",
])
  assert.throws(() => edit(work, cmd), cmd);
assert.equal(edit(work, "restore all servers").offline.length, 0);
assert.equal(simulate({ ...cache, rate: 100 }, 0.29).metrics.Lookups, 29);
assert.equal(simulate({ ...cache, rate: 7, ttl: 1 }, 5).metrics.Misses, 5);
assert.equal(simulate({ ...work, rate: 100 }, 0.09).metrics.Received, 9);
let comparisons = 0;
for (const project of [
  work,
  q,
  cache,
  generate("DNS"),
  generate("RAG"),
  generate("agent"),
  edit(q, "disable all"),
  edit(p, "disable all"),
  edit(q, "disconnect n0 from n1"),
]) {
  const playback = createPlayback(project);
  for (const t of [
    0, 0.01, 0.09, 0.29, 0.333333333, 1, 2.5, 9, 9, 1.4, 0, 13, 17.01, 30,
  ]) {
    const state = playback(t);
    assert.deepEqual(state, simulate(project, t));
    const { Received, Rejected, Completed, Pending, Active } = state.metrics;
    if (Received !== undefined) {
      assert.equal(Received, Math.floor(t * project.rate + 1e-9));
      assert.equal(Received, Rejected + Completed + Pending + Active);
      assert.equal(
        state.assigned.reduce((a, b) => a + b, 0),
        Active + Completed,
      );
      assert(Pending <= project.capacity);
    }
    comparisons++;
  }
}
const db = new DatabaseSync(":memory:");
const day = "2026-01-01";
const usage = meter(db, 2);
assert(usage.reserve(day));
usage.record(day, { prompt_tokens: 42, completion_tokens: 6 });
assert(usage.reserve(day));
assert(!meter(db, 2).reserve(day));
assert(!meter(db, 0).reserve("next"));
assert(usage.reserve("next"));
assert.deepEqual(
  { ...db.prepare("SELECT * FROM ai_usage WHERE day=?").get(day) },
  { day, attempts: 2, measured: 1, input_tokens: 42, output_tokens: 6 },
);
const plan = {
  kind: "load",
  count: 3,
  rate: 5,
  db: true,
  capacity: 5,
  offline: [1],
  title: "Test",
  duration: 15,
};
assert.deepEqual(parsePlan(JSON.stringify(plan)), plan);
for (const invalid of [
  {},
  { ...plan, rate: 0 },
  { ...plan, offline: [7] },
  { ...plan, script: "ignored" },
])
  assert.throws(() => parsePlan(JSON.stringify(invalid)));
console.log(
  "Audit passed:",
  comparisons,
  "seek comparisons, generation, editing, conservation, offline planner validation and metering",
);
for (const base of [generate("12 servers"), generate("cache")]) {
  const heavy = {
    ...base,
    rate: 100,
    speed: 10,
    duration: 300,
    query: "a,b,c,d,e,f,g,h,i,j",
  };
  const run = createPlayback(heavy);
  run(299);
  const start = performance.now();
  for (let i = 1; i <= 30; i++) run(299 + i / 30);
  console.log(
    base.kind,
    "mean incremental ms",
    ((performance.now() - start) / 30).toFixed(3),
  );
  assert.deepEqual(run(300), simulate(heavy, 300));
}
assert.deepEqual(
  generate("Show six servers with server 4 offline").offline,
  [4],
);
assert.notEqual(
  compile({ ...p, technical: true }).steps[0][2],
  compile(p).steps[0][2],
);
// With the first arrival at 0.01 s and a saturated single worker,
// completed service intervals are independent of the event implementation.
for (let speed = 1; speed <= 50; speed++) {
  const overloaded = {
    ...generate("1 server"),
    speed,
    rate: 100,
    duration: 300,
    capacity: 500,
  };
  const stats = simulate(overloaded, 300).metrics;
  assert.equal(stats.Completed, Math.floor(299.99 * speed));
  assert.equal(
    stats.Received,
    stats.Completed + stats.Active + stats.Pending + stats.Rejected,
  );
}
console.log("50 sustained overload checks passed");
