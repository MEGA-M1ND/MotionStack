import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { meter } from "./inference.mjs";
import { DatabaseSync } from "node:sqlite";
import { localStory } from "./stories.ts";
import { gate, editStory, validateStory, schedule } from "./story.ts";
import { budget, controls, requestStory } from "./story-provider.mjs";
const dir = "evaluation/v3/",
  file = readFileSync(dir + "holdout.json");
if (
  !readFileSync(dir + "frozen.sha256", "utf8").startsWith(
    createHash("sha256").update(file).digest("hex"),
  )
)
  throw Error("Holdout changed");
const live = process.argv.includes("--live"),
  env = process.env,
  cfg = controls.parse(env);
if (
  live &&
  (!env.OPENAI_API_KEY ||
    env.ENABLE_PAID_AI !== "yes" ||
    env.RUN_LIVE !== "yes")
)
  throw Error("Live evaluation disabled");
const evaluationDb = live ? new DatabaseSync("../evaluation-v3.sqlite") : null;
const ledger = live && meter(evaluationDb, Number(env.AI_DAILY_LIMIT ?? 50));
let nextAllowed = 0;
const reserve =
  live &&
  budget(
    evaluationDb,
    Number(env.AI_EVAL_USD),
    Number(env.AI_MAX_PRICE_PER_MILLION),
  );
const results = [];
function fingerprint(p) {
  const order = p.steps.flatMap((s) => s.jobs.map((j) => j.id));
  const index = (x) => order.indexOf(x);
  return JSON.stringify(
    p.steps.map((s) => [
      s.kind,
      s.join,
      s.jobs.map((j) => [
        s.subset.includes(j.id),
        index(j.undo),
        j.requires.map(index).sort(),
        j.retries,
        j.timeout !== null,
      ]),
      s.when.map((w) => [index(w.decision), w.yes]).sort(),
    ]),
  );
}
for (const [i, item] of JSON.parse(file).entries()) {
  const { prompt, requiredInOrder: req, shape, edits } = item;
  const mode = live
    ? "live"
    : prompt.includes("→") ||
        prompt.startsWith("After ") ||
        prompt.includes("reserves a slot")
      ? "structured"
      : "deterministic";
  const r = {
      i,
      mode,
      shape,
      attempts: 0,
      usdReserved: 0,
      tokens: live ? null : 0,
      success: false,
    },
    start = performance.now();
  async function attempt(params) {
    if (!cfg.AI_PER_MINUTE || r.attempts >= cfg.AI_RETRIES + 1)
      throw Error("Attempt limit");
    if (nextAllowed > Date.now())
      await new Promise((resolve) =>
        setTimeout(resolve, nextAllowed - Date.now()),
      );
    const day = new Date().toISOString().slice(0, 10);
    if (!ledger.reserve(day)) throw Error("Daily evaluation limit");
    const max_tokens = Math.min(params.max_tokens, cfg.AI_MAX_TOKENS);
    const body = JSON.stringify({ ...params, max_tokens, model: cfg.AI_MODEL });
    r.usdReserved += reserve(body, max_tokens) / 1e6;
    nextAllowed = Date.now() + Math.ceil(60000 / cfg.AI_PER_MINUTE);
    r.attempts++;
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.OPENAI_API_KEY,
        "Content-Type": "application/json",
      },
      body,
      signal: AbortSignal.timeout(cfg.AI_TIMEOUT_MS),
    });
    if (!res.ok) throw Error("Provider status " + res.status);
    const data = await res.json();
    ledger.record(day, data.usage);
    if (data.usage) {
      r.usdEstimatedCeiling =
        (r.usdEstimatedCeiling ?? 0) +
        (data.usage.total_tokens * Number(env.AI_MAX_PRICE_PER_MILLION)) / 1e6;
      r.tokens = (r.tokens ?? 0) + data.usage.total_tokens;
    }
    return data.choices[0].message.content;
  }
  try {
    let p = live
      ? await requestStory({
          prompt,
          depth: "Beginner",
          attempt,
          retries: cfg.AI_RETRIES,
        })
      : localStory(prompt);
    r.accepted = true;
    const original = p.steps.flatMap((s) => s.jobs).map((j) => j.id);
    for (const edit of edits) p = editStory(p, edit);
    const jobs = p.steps.flatMap((s) => s.jobs),
      labels = jobs.map((j) => j.label.toLowerCase());
    const pos = req.map((e) =>
      labels.findIndex((l) => l.includes(e.toLowerCase())),
    );
    r.edit = edits.length
      ? JSON.stringify(original) === JSON.stringify(jobs.map((j) => j.id)) &&
        jobs.at(-1).seconds === 7 &&
        pos[1] === 1
      : null;
    r.covered = pos.filter((x) => x >= 0).length;
    r.extras = labels.filter(
      (l) => !req.some((e) => l.includes(e.toLowerCase())),
    );
    r.ordered = pos.every((x, k) => x >= 0 && (!k || x > pos[k - 1]));
    r.valid = schedule(validateStory(p)).length > 0;
    r.structure = fingerprint(p);
    r.branch =
      shape === "nested"
        ? p.steps.some((s) => gate(s) && s.when.length)
        : shape === "compensate"
          ? jobs.some((j) => j.undo)
          : shape === "decision"
            ? p.steps.some(gate)
            : true;
    const fork = p.steps.find((s) => s.jobs.length > 1);
    r.dependency = ["all", "any", "subset", "fork"].includes(shape)
      ? !!fork &&
        (shape === "fork" || fork.join === shape) &&
        (!prompt.includes("→") ||
          (p.steps.indexOf(fork) === 1 &&
            fork.jobs.length === req.length - 2 &&
            (shape !== "subset" ||
              fork.subset.join() ===
                fork.jobs
                  .slice(0, 2)
                  .map((j) => j.id)
                  .join())))
      : true;
    r.narrative =
      new Set(p.steps.map((s) => s.lines.Beginner)).size === p.steps.length;
    r.terminology = p.steps.flatMap(
      (s) => s.lines.Beginner.match(/\b[A-Z]{2,}\b/g) ?? [],
    );
    r.layoutRisk = p.steps.some(
      (s) =>
        s.jobs.map((j) => j.label).join(" + ").length > 45 ||
        s.lines.Beginner.length > 130,
    );
    r.success =
      shape !== "abstain" &&
      r.valid &&
      r.ordered &&
      r.branch &&
      r.dependency &&
      r.edit !== false &&
      r.narrative;
    if (i < 3 || i === 23 || !r.success) r.output = p;
  } catch (e) {
    r.failure = e.message.slice(0, 350);
    r.success =
      shape === "abstain" &&
      !r.accepted &&
      (live
        ? r.failure === "Unsupported capability"
        : r.failure.startsWith("Which steps"));
  }
  r.repaired = r.attempts > 1 && !!r.accepted;
  r.firstPass = !!r.accepted && r.attempts <= 1;
  r.ms = +(performance.now() - start).toFixed(3);
  results.push(r);
  if (live) writeFileSync(dir + "live.json", JSON.stringify(results, null, 2));
}
if (!live)
  writeFileSync(dir + "offline.json", JSON.stringify(results, null, 2));
for (const mode of new Set(results.map((r) => r.mode))) {
  const group = results.filter((r) => r.mode === mode);
  for (const shape of new Set(["all cases", ...group.map((r) => r.shape)])) {
    const g = group.filter((r) => shape === "all cases" || shape === r.shape),
      n = g.length,
      k = g.filter((r) => r.success).length,
      z = 1.96,
      d = n + z * z,
      h = (z * Math.sqrt(k * (1 - k / n) + (z * z) / 4)) / d,
      c = (k + (z * z) / 2) / d;
    console.log(
      mode,
      shape,
      n,
      k,
      [c - h, c + h].map((x) => x.toFixed(3)),
      {
        accepted: g.filter((r) => r.accepted).length,
        graphs: new Set(g.map((r) => r.structure).filter(Boolean)).size,
        ms: g.map((r) => r.ms).sort((a, b) => a - b)[Math.floor(n / 2)],
      },
    );
  }
}
