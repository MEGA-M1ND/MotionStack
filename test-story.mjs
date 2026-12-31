import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { execFileSync } from "node:child_process";
import { localStory, starters } from "./stories.ts";
import { schedule, inspect, validateStory, editStory } from "./story.ts";
import { parseProject } from "./projects.ts";
import { compose, examples } from "./compose.ts";
import { generate } from "./engine.ts";
import { requestStory, budget, controls } from "./story-provider.mjs";
import { subtitles, cues } from "./cinema.ts";
import { film } from "./film.mjs";
const tree = localStory(
  "Reserve → If paid then If ready then Ship else Wait end else Undo Reserve end → Notify",
);
const route = (p, negative) =>
  schedule(p, negative).flatMap((x) => x.step.jobs.map((j) => j.label));
assert.deepEqual(route(tree, ["c1"]), [
  "Reserve",
  "paid",
  "Undo Reserve",
  "Notify",
  "Outcome",
]);
assert.deepEqual(route(tree, ["c2"]), [
  "Reserve",
  "paid",
  "ready",
  "Wait",
  "Notify",
  "Outcome",
]);
assert(route(tree, []).includes("Ship"));
assert.throws(() => localStory("Reserve → If paid then Ship end"), /else/);
assert.throws(
  () => localStory("A → If ready then B else C end → Undo B"),
  /compensate/,
);
const independent = localStory(
  "If high then Raise else Lower end → If paid then Release else Hold end",
);
assert(route(independent, ["c0"]).includes("Release"));
const [food, code, order] = starters.map((s) => localStory(s));
for (const p of [
  food,
  code,
  order,
  tree,
  generate("", "web"),
  compose(examples[0][1]),
]) {
  const restored = parseProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(restored, p);
  if (p.version !== 3) continue;
  const beats = schedule(p);
  for (const t of [0, 1, 4.99, 5, 14, 31, 12, 4, 1, 100]) {
    const view = inspect(p, beats, t);
    assert.deepEqual(view, inspect(restored, schedule(restored), t));
    assert.equal(view.id, p.object.id);
    assert(view.history.every((r) => r.time <= t));
  }
}
assert(!route(order, ["n3"]).includes("Release reservation"));
assert.equal(route(order, ["n5"]).at(-1), "Release reservation");
assert.equal(route(food, ["n6"]).at(-1), "Courier unavailable");
assert.equal(route(code, ["n7"]).at(-1), "Test failure");
const invalid = (p, change, pattern) => {
  const q = structuredClone(p);
  change(q.steps);
  assert.throws(() => validateStory(q), pattern);
};
invalid(order, (s) => (s[0].jobs[0].requires = ["n4"]), /Cycle/);
invalid(order, (s) => (s[0].jobs[0].requires = ["unknown"]), /Unknown/);
invalid(order, (s) => (s[0].jobs[0].id = "n2"), /Duplicate/);
invalid(order, (s) => (s[0].jobs[0].retries = 100), /Too big/);
invalid(order, (s) => (s[1].needsState = "Already shipped"), /Requires/);
invalid(order, (s) => s.pop(), /terminal/);
invalid(food, (s) => s.splice(10, 1), /Missing/);
invalid(food, (s) => (s[1].kind = "terminal"), /Unreachable/);
invalid(food, (s) => (s[1].jobs[0].undo = "n2"), /Cycle/);
const race = localStory(
  "Source → Decode + Scan + Read → Store (first result wins)",
);
const subset = localStory(
  "Start → Decode + Scan + Read → Store (wait only for Scan and Read)",
);
assert.deepEqual(schedule(race)[1].cancelled, ["j1_0", "j1_1"]);
assert.deepEqual(schedule(subset)[1].cancelled, ["j1_0"]);
invalid(race, (s) => (s[2].jobs[0].requires = ["j1_0"]), /Missing required/);
invalid(subset, (s) => (s[1].subset = ["no"]), /Impossible join/);
const q = localStory("Fetch → Display");
Object.assign(q.steps[0].jobs[0], { retries: 2, timeout: 5 });
assert.deepEqual(
  schedule(validateStory(q))[0].events.map((e) => e.result),
  ["timeout", "timeout", "done"],
);
const changed = editStory(
  editStory(q, "Rename Display to Reader"),
  "Set Reader to 9 seconds",
);
assert.equal(schedule(changed).at(-1).end, 24);
assert.deepEqual(changed.steps[0], q.steps[0]);
assert.throws(() => editStory(q, "Rename Fetch to "), /Try/);
const settings = {
  aspect: "square",
  format: "mp4",
  seconds: 5,
  captions: true,
  cards: true,
  camera: false,
};
const b = schedule(changed);
changed.steps[0].lines.Beginner = "Show the fetch attempt.";
assert.match(
  subtitles(changed, b, settings),
  /00:00:00,400.*\nShow the fetch attempt/,
);
assert(Math.abs(cues(changed, b, settings).at(-1).end - 4.6) < 1e-6);
const { version, prompt, choices, source, audience, ...answer } = food;
answer.unsupported = [];
assert.equal(version, 3);
assert.equal(source, "Local story");
assert.deepEqual(choices, []);
let calls = 0;
const args = {
  prompt,
  depth: audience,
  attempt: async () => (++calls === 1 ? "{}" : JSON.stringify(answer)),
};
assert.equal((await requestStory(args)).source, "AI story");
assert.equal(calls, 2);
await assert.rejects(
  requestStory({
    ...args,
    attempt: async () => {
      throw Error("timeout");
    },
  }),
  /timeout/,
);
calls = 0;
await assert.rejects(
  requestStory({
    ...args,
    attempt: async () => {
      calls++;
      return "bad";
    },
  }),
);
assert.equal(calls, 2);
const db = new DatabaseSync(":memory:"),
  reserve = budget(db, 0.002, 1);
reserve("{}", 100);
assert.throws(() => budget(db, 0.002, 1)("{}", 100), /budget/);
assert.throws(() => controls.parse({ AI_RETRIES: 3 }));
await assert.rejects(film(q, { ...settings, seconds: 1000 }));
if (process.env.TEST_VIDEO === "yes") {
  const data = await film(changed, settings);
  const meta = JSON.parse(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-of",
        "json",
        "-count_frames",
        "-show_streams",
        "pipe:0",
      ],
      { input: data },
    ),
  ).streams[0];
  assert.deepEqual(
    [
      meta.width,
      meta.height,
      meta.r_frame_rate,
      meta.codec_name,
      meta.nb_frames,
    ],
    [1080, 1080, "30/1", "h264", "150"],
  );
}
console.log(
  "V3 graph, seek, object, migration, edit, subtitle, provider and budget checks passed",
);
const room = localStory(
  "The host holds a table. If the deposit fails release the table, else confirm dinner.",
);
assert.equal(room.steps[2].jobs[0].undo, room.steps[0].jobs[0].id);
assert(!route(room, ["c1"]).includes("release the table"));
assert.throws(
  () =>
    localStory(
      "The host holds a table. If the deposit fails release the booth, else confirm dinner.",
    ),
  /reservation/,
);
const dual = localStory(
  "After screening, if valid perform weighing. If that passes do load, otherwise set aside. If originally invalid do reject.",
);
assert(route(dual, ["c3"]).includes("set aside"));
assert(!route(dual, ["c1"]).includes("weighing"));
for (const prompt of [
  "Explain how a company uses AI to answer support tickets.",
  "Explain why we need a message queue.",
  "Explain how an invoice gets processed in a large company.",
  "Show me how a recommendation system suggests movies.",
  "How does a ride-booking application find a driver?",
  "Explain how a data pipeline handles late-arriving events.",
  "Visualize how an enterprise manages software updates.",
]) {
  const p = localStory(prompt),
    key = p.steps.find((s) => s.question).jobs[0].id;
  assert.notEqual(route(p, []).at(-1), route(p, [key]).at(-1));
}
const stateful = localStory(
  "If chosen then Reserve else Decline end → Confirm",
);
stateful.steps[3].ifState = stateful.steps[1].state;
assert(route(validateStory(stateful), []).includes("Confirm"));
assert(!route(validateStory(stateful), ["c0"]).includes("Confirm"));
const customized = localStory("How does buying a violin online work?");
assert.match(customized.object.fields[0].value, /violin/);
assert(!JSON.stringify(customized).includes("lamp"));
const cold = localStory(
  "How does a recommendation system work with no history?",
);
assert.equal(schedule(cold).at(-1).step.state, "Starter shelf");
