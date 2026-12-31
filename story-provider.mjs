import { z } from "zod";
import { planSchema, validateStory, audiences } from "./story.ts";
export const controls = z.object({
  AI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  AI_CONCURRENCY: z.coerce.number().int().min(1).max(12).default(1),
  AI_PER_MINUTE: z.coerce.number().int().nonnegative().default(5),
  AI_TIMEOUT_MS: z.coerce.number().int().min(100).max(180000).default(60000),
  AI_MAX_TOKENS: z.coerce.number().int().min(1).max(32000).default(8000),
  AI_RETRIES: z.coerce.number().int().min(0).max(2).default(1),
});
export async function requestStory({ prompt, depth, attempt, retries = 1 }) {
  const audience = z.enum(audiences).parse(depth);
  const schema = z.toJSONSchema(planSchema, { target: "draft-7" });
  delete schema.$schema;
  const messages = [
    {
      role: "system",
      content:
        "Interpret the learning objective for a " +
        audience +
        " audience. Identify missing information and disclose illustrative assumptions. Never claim proprietary facts. Use only synthetic objects. If impossible, declare unsupported capabilities. Create 3–12 ordered steps, one to four parallel jobs per step with unique ids. Each step follows the previous active barrier. Use all with empty subset by default. requires lists earlier job ids. No retries or timeout by default. Use decision, approval or optional with one job, a question and later when guards referencing that job id for BOTH yes and no. Include parent guards on nested paths. End every path with one terminal step. Use null for absent values. Choose a meaningful camera shot. Explain observable state changes, causes and consequences for each audience. Beginner uses plain language, Engineer interfaces, Architect tradeoffs and Business ownership. No code.",
    },
    { role: "user", content: prompt },
  ];
  for (let i = 0; ; i++) {
    const answer = await attempt({
      max_tokens: 8000,
      response_format: {
        type: "json_schema",
        json_schema: { name: "story", strict: true, schema },
      },
      messages,
    });
    try {
      const raw = planSchema.parse(JSON.parse(answer));
      if (raw.unsupported.length) throw Error("Unsupported capability");
      const story = validateStory({
        ...raw,
        prompt,
        version: 3,
        source: "AI story",
        audience,
        choices: [],
      });
      const lines = story.steps.map((s) => s.lines[audience]);
      if (
        new Set(lines).size !== lines.length ||
        lines.some((l) => /\b(?:TODO|undefined|placeholder)\b/i.test(l))
      )
        throw Error(
          "Replace repeated or placeholder narration with a specific explanation",
        );
      return story;
    } catch (e) {
      if (i >= retries) throw e;
      messages.push(
        { role: "assistant", content: answer.slice(0, 20000) },
        {
          role: "user",
          content: "Repair the plan. " + e.message.slice(0, 500),
        },
      );
    }
  }
}
// Price ceiling per million tokens must cover both token directions. Reserve before network I/O.
export function budget(db, dollars, ceiling) {
  if (![dollars, ceiling].every((n) => Number.isFinite(n) && n > 0))
    throw Error("Set a positive budget and maximum token price");
  db.exec(
    "CREATE TABLE IF NOT EXISTS v3_budget(id INTEGER PRIMARY KEY, micros INTEGER); INSERT OR IGNORE INTO v3_budget VALUES (1,0)",
  );
  return (body, max) => {
    const amount = Math.ceil((Buffer.byteLength(body) + 1024 + max) * ceiling);
    if (
      db
        .prepare(
          "UPDATE v3_budget SET micros=micros+? WHERE id=1 AND micros+?<=?",
        )
        .run(amount, amount, Math.floor(dollars * 1e6)).changes !== 1
    )
      throw Error("Evaluation budget exhausted");
    return amount;
  };
}
