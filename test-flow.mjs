import assert from "node:assert/strict";
import { compose, examples, narration } from "./compose.ts";
import {
  frame,
  timeline,
  layout,
  registry,
  validate,
  actions,
  depths,
} from "./flow.ts";
import { changeScene, editFlow } from "./flow-edit.ts";
import { parseProject } from "./projects.ts";
import { requestWorkflow, workflowRequest } from "./workflow-provider.mjs";
import { DatabaseSync } from "node:sqlite";
import { meter } from "./inference.mjs";
import { mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const prompt =
  "A customer submits a product return request. The order service checks eligibility. If approved, a warehouse pickup is scheduled. After inspection, the finance department issues a refund. If rejected, notify the customer with a reason.";
const flow = compose(prompt);
const labels = (p, path = {}) => timeline(p, path).map((e) => e.scene.title);
assert.deepEqual(labels(flow), [
  "Customer",
  "Product return request",
  "Order service",
  "Eligibility decision",
  "Warehouse pickup",
  "Inspection",
  "Finance department",
  "Refund",
]);
const gate = flow.scenes[3].id;
assert.deepEqual(labels(flow, { [gate]: "no" }), [
  ...labels(flow).slice(0, 4),
  "Notification to the customer with a reason",
]);
const edited = editFlow(flow, "Add a manager approval before issuing refunds.");
assert.deepEqual(labels(edited).slice(-3), [
  "Finance department",
  "Manager approval",
  "Refund",
]);
assert.deepEqual(
  labels(edited, { [gate]: "no" }),
  labels(flow, { [gate]: "no" }),
);
assert.deepEqual(
  edited.scenes.filter((s) => flow.scenes.some((x) => x.id === s.id)),
  flow.scenes,
);
assert.deepEqual(parseProject(JSON.parse(JSON.stringify(edited))), edited);
for (const [title, script] of examples) {
  const p = compose(script);
  for (const path of ["yes", "no"]) {
    const options = Object.fromEntries(
      p.scenes.filter((s) => s.choice).map((s) => [s.id, path]),
    );
    const run = timeline(p, options);
    for (const [i, e] of run.entries()) {
      assert.equal(frame(p, e.start, options).active.scene.id, e.scene.id);
      assert.equal(
        frame(p, e.end, options).active.scene.id,
        (run[i + 1] ?? e).scene.id,
      );
      assert.equal(
        e.dependencies.length,
        run[i - 1]?.scene.targets.length ?? 0,
      );
      assert(e.scene.targets.every((n) => registry[n.type]));
      assert(!layout(p).overlap, title);
    }
    const a = frame(p, 2.75, options);
    frame(p, 40, options);
    assert.deepEqual(frame(p, 2.75, options), a);
  }
}
const pipeline = compose("Writer -> Review + Audit -> Release");
assert.equal(timeline(pipeline)[2].edges.length, 2);
assert.equal(
  new Set(
    depths.map((depth) =>
      narration({ ...pipeline, depth }, pipeline.scenes[1], pipeline.scenes[0]),
    ),
  ).size,
  4,
);
for (const action of actions) {
  const p = structuredClone(pipeline);
  p.scenes[0].action = action;
  assert.equal(frame(validate(p), 2).progress, 0.5);
}
const invalid = (fn) => {
  const p = structuredClone(flow);
  fn(p);
  assert.throws(() => validate(p));
};
invalid((p) => (p.scenes[0].id = gate));
invalid((p) => (p.scenes[4].condition.gate = "bad"));
invalid((p) => (p.scenes[2].narration = "Read [unknown]"));
invalid((p) => (p.scenes[0].targets = []));
invalid((p) => (p.scenes[1].seconds = 0));
invalid((p) => (p.scenes[1].targets[0].type = "unknown"));
invalid((p) => (p.scenes[1].targets[0].position = { x: 152.5, y: 100 }));
invalid((p) => p.scenes.pop());
const duplicate = changeScene(flow, "s1", "duplicate");
assert.deepEqual(
  changeScene(duplicate, duplicate.scenes[1].id, "delete"),
  flow,
);
assert.deepEqual(
  changeScene(changeScene(flow, "s2", "down"), "s2", "up"),
  flow,
);
const pinned = compose("Customer -> Inventory service -> Payment -> Shipment");
pinned.scenes[0].targets[0].position = { x: 130, y: 105 };
pinned.scenes[0].narration = "Follow the customer.";
let work = editFlow(pinned, "Rename the inventory service to Stock Manager.");
for (const cmd of [
  "Add an approval step before payment.",
  "Add a notification after shipment.",
  "Make the explanation suitable for beginners.",
  "Extend scene three to eight seconds.",
  "Highlight the payment service.",
  "Change the flow direction.",
])
  work = editFlow(work, cmd);
assert.deepEqual(work.scenes[0], pinned.scenes[0]);
assert.equal(work.scenes[2].seconds, 8);
assert.equal(work.scenes[1].targets[0].label, "Stock Manager");
assert.equal(work.direction, "vertical");
console.log(
  "Workflow composition, timing, branches, scene edits, references and V2 round trip passed",
);

// No HTTP calls. Supply response fixtures at the same boundary used by the server.
assert.equal(
  workflowRequest("Animate", "Advanced").response_format.json_schema.strict,
  true,
);
let calls = 0;
const req = {
  mode: "Animate",
  depth: "Advanced",
  prompt,
  attempt: async () => (++calls === 1 ? "{}" : JSON.stringify(flow)),
};
assert.equal((await requestWorkflow(req)).source, "AI assisted");
assert.equal(calls, 2);
calls = 0;
await assert.rejects(
  requestWorkflow({
    ...req,
    attempt: async () => {
      calls++;
      return "bad";
    },
  }),
);
assert.equal(calls, 2);
assert.deepEqual(
  await requestWorkflow({
    ...req,
    mode: "scene",
    attempt: async () => '{"narration":"One step."}',
  }),
  { narration: "One step." },
);
const dir = mkdtempSync(join(tmpdir(), "motion-")),
  file = join(dir, "meter.sqlite");
let db = new DatabaseSync(file);
assert(meter(db, 1).reserve("day"));
db.close();
db = new DatabaseSync(file);
assert(!meter(db, 1).reserve("day"));
db.close();
unlinkSync(file);
rmdirSync(dir);
console.log("Offline provider repair, scene fixture and SQLite reopen passed");
