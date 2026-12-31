import { schema, generate } from "./engine.ts";
import { z } from "zod";

// Only permit fields requested by the planner. The client never executes model output.
const plan = z
  .object({
    kind: z.enum(["web", "load", "queue", "cache", "rag", "agent"]),
    title: z.string(),
    count: z.number(),
    rate: z.number(),
    capacity: z.number(),
    db: z.boolean(),
    offline: z.array(z.number()),
    duration: z.number(),
  })
  .strict();
export function parsePlan(content) {
  const result = plan.parse(JSON.parse(content));
  schema.parse({ ...generate("", result.kind), ...result });
  return result;
}

// One atomic reservation per attempted provider call. Persist only aggregate counts.
export function meter(db, limit = 50) {
  if (!Number.isSafeInteger(limit) || limit < 0)
    throw Error("AI_DAILY_LIMIT must be a nonnegative integer");
  db.exec(
    "CREATE TABLE IF NOT EXISTS ai_usage(day TEXT PRIMARY KEY, attempts INTEGER DEFAULT 0, measured INTEGER DEFAULT 0, input_tokens INTEGER DEFAULT 0, output_tokens INTEGER DEFAULT 0)",
  );
  const charge = db.prepare(
    "INSERT INTO ai_usage(day,attempts) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET attempts=attempts+1 WHERE attempts<?",
  );
  const record = db.prepare(
    "UPDATE ai_usage SET measured=measured+1,input_tokens=input_tokens+?,output_tokens=output_tokens+? WHERE day=?",
  );
  return {
    reserve(day) {
      return limit > 0 && charge.run(day, limit).changes === 1;
    },
    record(day, usage) {
      const input = usage?.prompt_tokens,
        output = usage?.completion_tokens;
      if ([input, output].every((n) => Number.isSafeInteger(n) && n >= 0))
        record.run(input, output, day);
    },
  };
}
