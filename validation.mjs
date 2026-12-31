import { z } from "zod";
import { validateStory, schedule } from "./story.ts";
import { localStory, topic } from "./stories.ts";
import { requestStory } from "./story-provider.mjs";

export const prices = z.strictObject({
  model: z.string().min(1),
  date: z.iso.date(),
  source: z.string().url(),
  inputINR: z.number().positive(),
  outputINR: z.number().positive(),
});
export function estimate(price, input, output) {
  if (
    !price ||
    ![input, output].every((v) => Number.isSafeInteger(v) && v >= 0)
  )
    return null;
  return (input * price.inputINR + output * price.outputINR) / 1e6;
}
export function ledger(db, { budget, requests, price }) {
  prices.parse(price);
  if (
    !Number.isFinite(budget) ||
    budget <= 0 ||
    budget > 1000 ||
    !Number.isSafeInteger(requests) ||
    requests < 1
  )
    throw Error("Invalid ceilings");
  db.exec(
    "CREATE TABLE IF NOT EXISTS attempts(id INTEGER PRIMARY KEY,caseId INTEGER,reserved INTEGER,details TEXT)",
  );
  const totals = () =>
    db
      .prepare(
        "SELECT count(*) AS requests,coalesce(sum(reserved),0)/1000000.0 AS reservedINR FROM attempts",
      )
      .get();
  return {
    totals,
    reserve(caseId, body, tokens) {
      const input = Buffer.byteLength(body) + 2048;
      const amount = Math.ceil(
        (input + tokens) * Math.max(price.inputINR, price.outputINR),
      );
      if (!Number.isSafeInteger(amount) || amount <= 0)
        throw Error("Invalid reservation");
      const row = db
        .prepare(
          "INSERT INTO attempts(caseId,reserved) SELECT ?,? WHERE (SELECT COUNT(*) FROM attempts) < ? AND (SELECT COALESCE(SUM(reserved),0) FROM attempts)<=?",
        )
        .run(caseId, amount, requests, Math.floor(1e6 * budget) - amount);
      if (!row.changes) throw Error("Limit reached");
      return { id: row.lastInsertRowid, reservedINR: amount / 1e6 };
    },
    finish(rec) {
      db.prepare("UPDATE attempts SET details=? WHERE id=?").run(
        JSON.stringify(rec),
        rec.id,
      );
    },
  };
}

export function assess(item, raw) {
  const project = validateStory(raw),
    path = schedule(project);
  const text = project.steps.map((s) =>
    [...s.jobs.map((j) => j.label), s.state, s.lines.Beginner]
      .join(" ")
      .toLowerCase(),
  );
  const positions = item.orderedConcepts.map((term) =>
    text.findIndex((line) => line.includes(term)),
  );
  const links = positions
    .slice(1)
    .map((n, i) => positions[i] >= 0 && n >= positions[i]);
  return {
    project,
    graphValid: true,
    coverage: positions.filter((n) => n >= 0).length / positions.length,
    orderedPairs: links.filter(Boolean).length / links.length,
    narrativeUnique:
      new Set(path.map((b) => b.step.lines.Beginner)).size === path.length,
    layoutRisk: path.some(
      (b) =>
        b.step.jobs.map((j) => j.label).join(" + ").length > 45 ||
        b.step.lines.Beginner.length > 130,
    ),
    unsupportedAssumptions: null,
    technicalInaccuracies: null,
  };
}
export function offline(item) {
  const start = performance.now();
  let outcome;
  try {
    outcome = assess(item, localStory(item.prompt));
  } catch {
    outcome = { error: "Local Story did not produce a validated project" };
  }
  return {
    id: item.id,
    method: "A",
    prompt: item.prompt,
    ...outcome,
    authored: !!outcome.project && topic(item.prompt),
    latencyMs: performance.now() - start,
    repairs: 0,
    attempts: [],
    estimatedINR: 0,
    tokens: 0,
  };
}
export async function compare(item, { price, limits, book, send }) {
  const start = performance.now(),
    attempts = [];
  let first = {},
    final = {},
    blocked = false;
  async function attempt(params) {
    const body = JSON.stringify({
      ...params,
      model: price.model,
      max_tokens: limits.tokens,
    });
    let record;
    try {
      record = book.reserve(item.id, body, limits.tokens);
    } catch {
      blocked = true;
      throw Error("Limit reached");
    }
    attempts.push(record);
    const at = performance.now();
    try {
      const reply = await send(body, AbortSignal.timeout(limits.timeout));
      record.input = reply.usage?.prompt_tokens ?? null;
      record.output = reply.usage?.completion_tokens ?? null;
      record.estimatedINR = estimate(price, record.input, record.output);
      const content = reply.choices?.[0]?.message?.content;
      if (typeof content !== "string") throw Error("No content");
      record.response = true;
      if (attempts.length === 1) {
        try {
          const raw = JSON.parse(content);
          if (!Array.isArray(raw.unsupported) || raw.unsupported.length)
            throw Error();
          first = assess(item, {
            ...raw,
            version: 3,
            prompt: item.prompt,
            audience: "Beginner",
            choices: [],
            source: "AI story",
          });
        } catch {
          first = { error: "First response not renderable or unsupported" };
        }
      }
      return content;
    } finally {
      record.latencyMs = performance.now() - at;
      book.finish(record);
    }
  }
  try {
    final = assess(
      item,
      await requestStory({
        prompt: item.prompt,
        depth: "Beginner",
        retries: limits.retries,
        attempt,
      }),
    );
  } catch {
    final = {
      error: blocked ? "Limit reached" : "Provider or validation failure",
    };
  }
  const wrap = (method, result, list, ms) => ({
    id: item.id,
    prompt: item.prompt,
    method,
    ...result,
    latencyMs: ms,
    attempts: list,
    repairs: Math.max(0, list.length - 1),
    authored: false,
    estimatedINR:
      list.length && list.every((a) => a.estimatedINR != null)
        ? list.reduce((n, a) => n + a.estimatedINR, 0)
        : null,
    tokens:
      list.length && list.every((a) => a.estimatedINR != null)
        ? list.reduce((n, a) => n + a.input + a.output, 0)
        : null,
  });
  return {
    blocked,
    rows: [
      wrap(
        "B",
        first.project ? first : { error: first.error || "No first output" },
        attempts.slice(0, 1),
        attempts[0]?.latencyMs ?? 0,
      ),
      wrap("C", final, attempts, performance.now() - start),
    ],
  };
}
export function stats(rows) {
  const ok = rows.filter((r) => r.project),
    avg = (set, key) =>
      set.length
        ? set.reduce((n, x) => n + Number(x[key]), 0) / set.length
        : null;
  const calls = rows.flatMap((r) => r.attempts);
  const total =
    rows.length && rows.every((r) => r.estimatedINR != null)
      ? rows.reduce((n, r) => n + r.estimatedINR, 0)
      : null;
  return {
    evaluated: rows.length,
    accepted: ok.length,
    firstAttempt: ok.filter((r) => !r.repairs).length,
    repaired: rows.filter((r) => r.repairs).length,
    meanCoverage: avg(ok, "coverage"),
    orderedPairs: avg(ok, "orderedPairs"),
    uniqueNarration: avg(ok, "narrativeUnique"),
    layoutRisk: avg(ok, "layoutRisk"),
    meanMs: avg(rows, "latencyMs"),
    estimatedINR: total,
    tokens: rows.every((r) => r.tokens != null)
      ? rows.reduce((n, r) => n + r.tokens, 0)
      : null,
    perAttemptINR: total != null && calls.length ? total / calls.length : null,
    perAcceptedINR: total != null && ok.length ? total / ok.length : null,
  };
}
