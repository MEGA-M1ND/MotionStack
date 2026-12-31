import fs from "node:fs";
import { createHash } from "node:crypto";
import { compose, examples, narration } from "./compose.ts";
import { editFlow } from "./flow-edit.ts";
import { layout, timeline, validate } from "./flow.ts";
const source = fs.readFileSync("evaluation/holdout.txt", "utf8");
const digest = createHash("sha256").update(source).digest("hex");
if (!fs.readFileSync("evaluation/holdout.sha256", "utf8").startsWith(digest))
  throw Error("Frozen set changed");
const live = process.argv.includes("--live");
if (live && process.env.RUN_LIVE !== "yes")
  throw Error("Paid evaluation disabled");
const results = [],
  graphs = new Set(),
  types = new Set(),
  branches = new Set();
function structure(p, semantic = false) {
  return JSON.stringify(
    p.scenes.map((s) => [
      semantic ? s.targets.map((n) => n.type) : s.targets.length,
      s.condition
        ? [
            p.scenes.findIndex((x) => x.id === s.condition.gate),
            s.condition.path,
          ]
        : null,
    ]),
  );
}
const templates = new Set(examples.map((e) => structure(compose(e[1]), true)));
let category = "",
  matches = 0,
  outputs = 0;
for (const line of source.trim().split("\n")) {
  if (line.startsWith("# ")) {
    category = line.slice(2);
    continue;
  }
  const [prompt, expected, flags] = line.split("|");
  const start = performance.now();
  const row = { category, prompt, issues: [] };
  try {
    let p;
    if (live) {
      if (category === "editing" || category === "unsupported") continue;
      const r = await fetch(
        (process.env.BASE_URL || "http://localhost:5173") + "/api/generate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, mode: "Animate", depth: "Beginner" }),
        },
      );
      if (!r.ok) throw Error("provider HTTP " + r.status);
      p = validate(await r.json());
    } else p = compose(prompt);
    if (category === "unsupported") {
      row.issues.push("unexpected acceptance");
    } else {
      if (category === "editing") {
        const original = p;
        for (const cmd of expected.split(";")) p = editFlow(p, cmd);
        const value =
          p.scenes
            .map(
              (s) =>
                s.targets.map((n) => n.label).join(" ") +
                " " +
                s.seconds +
                " " +
                s.action,
            )
            .join(" ")
            .toLowerCase() +
          " " +
          p.direction +
          " " +
          p.depth.toLowerCase();
        for (const term of flags.split(","))
          if (
            term.startsWith("!")
              ? value.includes(term.slice(1))
              : !value.includes(term)
          )
            row.issues.push("edit " + term);
        if (
          !original.scenes
            .filter(
              (s) =>
                !expected
                  .toLowerCase()
                  .includes("remove the " + s.title.toLowerCase()),
            )
            .every((s) => p.scenes.some((x) => x.id === s.id))
        )
          row.issues.push("lost ID");
      } else {
        let index = -1;
        const labels = p.scenes.flatMap((s) =>
          s.targets.map((n) => n.label.toLowerCase()),
        );
        for (const term of expected.split(",")) {
          const found = labels.findIndex(
            (l, i) => i > index && l.includes(term),
          );
          if (found < 0) row.issues.push("missing or out of order " + term);
          else index = found;
        }
        if (flags === "branch" && !p.scenes.some((x) => x.choice))
          row.issues.push("missing branch");
        if (flags === "parallel" && !p.scenes.some((x) => x.targets.length > 1))
          row.issues.push("missing parallel");
      }
      outputs++;
      graphs.add(structure(p));
      types.add(
        JSON.stringify(
          [
            ...new Set(p.scenes.flatMap((s) => s.targets.map((n) => n.type))),
          ].sort(),
        ),
      );
      if (templates.has(structure(p, true))) matches++;
      if (p.scenes.some((s) => s.choice)) branches.add(structure(p));
      if (layout(p).overlap) row.issues.push("overlap");
      for (const path of ["yes", "no"]) {
        const track = timeline(
          p,
          Object.fromEntries(
            p.scenes.filter((s) => s.choice).map((s) => [s.id, path]),
          ),
        );
        track.forEach(({ scene, edges, start, end }, i) => {
          if (!narration(p, scene, track[i - 1]?.scene).trim())
            row.issues.push("missing text");
          if (
            end <= start ||
            (i &&
              (!edges.length ||
                edges.some(
                  (e) =>
                    !track[i - 1].scene.targets.find((n) => n.id === e.from) ||
                    !scene.targets.find((n) => n.id === e.to),
                )))
          )
            row.issues.push("relationship");
        });
      }
    }
  } catch (e) {
    if (category !== "unsupported") row.issues.push(e.message);
  }
  row.ms = performance.now() - start;
  results.push(row);
}
const groups = Object.fromEntries(
  [...new Set(results.map((r) => r.category))].map((k) => {
    const rows = results.filter((r) => r.category === k);
    return [k, [rows.filter((r) => !r.issues.length).length, rows.length]];
  }),
);
const report = {
  digest,
  live,
  groups,
  outputs,
  uniqueGraphs: graphs.size,
  uniqueComponentSets: types.size,
  uniqueBranchStructures: branches.size,
  matches,
  p95: results.map((r) => r.ms).sort((a, b) => a - b)[
    Math.ceil(results.length * 0.95) - 1
  ],
  failures: results.filter((r) => r.issues.length),
};
console.log(JSON.stringify(report, null, 2));
fs.writeFileSync(
  "evaluation/" + (live ? "live" : "offline") + ".json",
  JSON.stringify({ report, results }, null, 2),
);
