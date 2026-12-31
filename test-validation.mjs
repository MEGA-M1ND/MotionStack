import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { compare, ledger, prices, stats } from "./validation.mjs";
import { localStory, starters } from "./stories.ts";
const data = JSON.parse(readFileSync("BENCHMARK_DATASET.json"));
assert.equal(new Set(data.map((i) => i.prompt)).size, 50);
for (const category of new Set(data.map((i) => i.category)))
  assert.equal(data.filter((i) => i.category === category).length, 10);
const price = prices.parse({
  model: "fixture",
  date: "2025-01-01",
  source: "https://example.invalid/",
  inputINR: 10,
  outputINR: 20,
});
const db = new DatabaseSync(":memory:");
const book = ledger(db, { price, budget: 1, requests: 2 });
book.reserve(1, "{}", 1000);
assert.throws(
  () => ledger(db, { price, budget: 0.05, requests: 3 }).reserve(1, "{}", 100),
  /Limit/,
);
book.reserve(2, "{}", 100);
assert.throws(() => book.reserve(1, "{}", 1), /Limit/);
assert.throws(() => ledger(db, { price, budget: 1001, requests: 1 }));
const fixture = localStory(starters[0]);
for (const k of ["version", "audience", "source", "choices", "prompt"])
  delete fixture[k];
fixture.unsupported = [];
let sent = 0;
const fresh = () =>
  ledger(new DatabaseSync(":memory:"), { price, budget: 20, requests: 3 });
const args = {
  price,
  limits: { tokens: 6000, retries: 1, timeout: 500 },
  book: fresh(),
  send: async () => ({
    usage: { prompt_tokens: 20, completion_tokens: 10 },
    choices: [
      { message: { content: sent++ === 0 ? "{}" : JSON.stringify(fixture) } },
    ],
  }),
};
const { rows } = await compare(data[0], args);
assert.equal(sent, 2);
assert.equal(rows[0].project, undefined);
assert.equal(rows[1].project.version, 3);
assert.equal(rows[1].tokens, 60);
assert.equal(stats([rows[1]]).repaired, 1);
assert.equal(args.book.totals().requests, 2);
const failed = await compare(data[0], {
  ...args,
  send: async () => {
    throw Error("No network");
  },
});
assert.equal(failed.rows[1].estimatedINR, null);
assert.equal(args.book.totals().requests, 3);
assert((await compare(data[0], args)).blocked);
const run = (...flags) =>
  spawnSync(process.execPath, ["benchmark.mjs", ...flags], {
    encoding: "utf8",
    env: { PATH: process.env.PATH },
  });
assert.equal(run("--dry-run", "--smoke").status, 0);
assert.notEqual(run("--live", "--smoke").status, 0);
assert.notEqual(run("--budget", "1001").status, 0);
console.log(
  "Benchmark selection, disabled live path, hard limits, failed calls, comparison and repair passed",
);
