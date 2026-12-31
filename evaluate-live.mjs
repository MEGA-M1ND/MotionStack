// Explicit opt-in. Each request may incur provider costs.
import { schema, generate } from "./engine.ts";
const base = process.env.BASE_URL || "http://localhost:5173";
if (
  process.env.RUN_LIVE !== "yes" ||
  !(await (await fetch(base + "/api/generate")).json()).enabled
)
  throw Error("Set RUN_LIVE=yes and configure the server provider");
for (const [prompt, kind, count] of [
  ["Route traffic among four servers", "load", 4],
  ["Create a queue with three consumers", "queue", 3],
  ["Show DNS for a browser", "web"],
]) {
  const start = performance.now();
  const r = await fetch(base + "/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  const plan = await r.json();
  const p = schema.parse({ ...generate(prompt), ...plan });
  if (!r.ok || plan.kind !== kind || (count && p.count !== count))
    throw Error("Failed " + kind);
  console.log(kind, Math.round(performance.now() - start), "ms");
}
