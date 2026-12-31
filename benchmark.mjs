import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import { prices, offline, compare, stats, ledger } from "./validation.mjs";
const dir = "evaluation/v31/";
const raw = readFileSync("BENCHMARK_DATASET.json");
const hash = createHash("sha256").update(raw).digest("hex");
if (hash !== readFileSync(dir + "frozen.sha256", "utf8").split(" ")[0])
  throw Error("Benchmark changed");
const data = JSON.parse(raw);
const { values: v } = parseArgs({
  options: Object.fromEntries(
    [
      "dry-run",
      "offline",
      "live",
      "smoke",
      "resume",
      "approve-smoke",
      "id",
      "category",
      "budget",
      "requests",
      "retries",
      "tokens",
      "timeout",
      "concurrency",
      "pricing",
    ].map((name, i) => [name, { type: i < 6 ? "boolean" : "string" }]),
  ),
});
const live = v.live === true;
if (
  [live, v.offline, v["dry-run"]].filter(Boolean).length > 1 ||
  [v.id, v.category, v.smoke].filter(Boolean).length > 1
)
  throw Error("Conflicting options");
const limits = {
  budget: 1000,
  requests: 100,
  retries: 1,
  tokens: 8000,
  timeout: 60000,
  concurrency: 1,
};
for (const key of Object.keys(limits)) {
  const n = Number(v[key] ?? limits[key]);
  if (
    !Number.isSafeInteger(n) ||
    n < (key === "retries" ? 0 : 1) ||
    n >
      {
        budget: 1000,
        requests: 300,
        retries: 2,
        tokens: 8000,
        timeout: 180000,
        concurrency: 4,
      }[key]
  )
    throw Error("Invalid " + key);
  limits[key] = n;
}
const price = v.pricing
  ? prices.parse(JSON.parse(readFileSync(v.pricing)))
  : null;
const ordered = [...data].sort((a, b) => ((a.id - 1) % 10) - ((b.id - 1) % 10));
const smoke = ordered.slice(0, 5);
const selected = ordered.filter((i) =>
  v.smoke
    ? smoke.includes(i)
    : v.id
      ? i.id === Number(v.id)
      : v.category
        ? i.category === v.category
        : true,
);
if (!selected.length) throw Error("Empty selection");
if (!live && !v.offline) {
  console.log({
    dryRun: true,
    ids: selected.map((x) => x.id),
    hash,
    limits,
    pricing: price,
    network: false,
  });
  process.exit(0);
}
const file =
  dir +
  (live ? "live" : "local") +
  (v.id
    ? "-" + Number(v.id)
    : v.category
      ? "-" + v.category
      : v.smoke
        ? "-smoke"
        : "") +
  ".json";
function write(rows, totals = null) {
  const summary = Object.fromEntries(
    (live ? ["B", "C"] : ["A"]).map((m) => [
      m,
      stats(rows.filter((r) => r.method === m)),
    ]),
  );
  writeFileSync(
    file + ".tmp",
    JSON.stringify(
      { hash, price: live ? price : null, limits, summary, totals, rows },
      null,
      2,
    ),
  );
  renameSync(file + ".tmp", file);
  return summary;
}
if (!live) {
  const old =
    v.resume && existsSync(file) ? JSON.parse(readFileSync(file)) : null;
  if (old && old.hash !== hash) throw Error("Dataset mismatch");
  console.log(
    write(
      selected.map(
        (item) => old?.rows.find((x) => x.id === item.id) ?? offline(item),
      ),
    ),
  );
  process.exit(0);
}
const env = process.env;
if (
  env.ENABLE_PAID_AI !== "yes" ||
  env.RUN_LIVE !== "yes" ||
  !env.OPENAI_API_KEY ||
  !price
)
  throw Error("Live evaluation disabled or missing documented pricing");
const db = new DatabaseSync("../motionstack-v31.sqlite");
db.exec(
  "PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY,rows TEXT); CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY,value TEXT)",
);
const config = JSON.stringify({
  hash,
  price,
  tokens: limits.tokens,
  retries: limits.retries,
});
db.prepare("INSERT OR IGNORE INTO config VALUES(1,?)").run(config);
if (db.prepare("SELECT value FROM config").get().value !== config)
  throw Error("Resume requires the original pricing, model and token settings");
const book = ledger(db, { ...limits, price });
const saved = (i) =>
  JSON.parse(
    db.prepare("SELECT rows FROM results WHERE id=?").get(i.id)?.rows ?? "[]",
  );
const report = () => write(selected.flatMap(saved), book.totals());
if (!v.smoke) {
  if (!v["approve-smoke"] || !smoke.every((i) => saved(i)[1]?.project))
    throw Error(
      "Review five valid smoke results and explicitly approve them first",
    );
}
if (!v.resume && selected.some((i) => saved(i).length))
  throw Error("Existing run. Use --resume");
const todo = selected.filter((i) => !saved(i).length);
let stop = false;
async function worker() {
  while (todo.length && !stop) {
    const item = todo.shift();
    const { blocked, rows } = await compare(item, {
      price,
      limits,
      book,
      send: async (body, signal) => {
        const r = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          redirect: "error",
          signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + env.OPENAI_API_KEY,
          },
          body,
        });
        if (!r.ok) throw Error("Provider rejected request");
        return r.json();
      },
    });
    if (blocked) stop = true;
    if (rows[1].attempts.length)
      db.prepare("INSERT INTO results VALUES(?,?)").run(
        item.id,
        JSON.stringify(rows),
      );
    report();
    if (!rows[1].attempts.at(-1)?.response) stop = true;
  }
}
await Promise.all(Array.from({ length: limits.concurrency }, worker));
console.log(report(), book.totals());
if (stop) {
  console.log(
    "Stopped at limit or transport failure. Review the ledger before resuming.",
  );
  process.exitCode = 2;
}
