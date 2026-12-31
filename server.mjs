import { requestWorkflow } from "./workflow-provider.mjs";
import { meter, parsePlan } from "./inference.mjs";
import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { schema } from "./engine.ts";
import sirv from "sirv";
const server = http.createServer();
const previews = sirv("pilot/videos");
const serve = process.argv.includes("--production")
  ? sirv("dist", { single: true })
  : (
      await (
        await import("vite")
      ).createServer({ server: { middlewareMode: true, hmr: { server } } })
    ).middlewares;
const db = new DatabaseSync(process.env.SHARE_DB || "../motionstack.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS shares (id TEXT PRIMARY KEY, token TEXT NOT NULL, data TEXT NOT NULL)",
);
const daily = Number(process.env.AI_DAILY_LIMIT ?? 50);
const usage = meter(db, daily);
let shares = 0;
async function read(req, limit = 16000) {
  if (req.headers["content-type"] !== "application/json") throw Error();
  let data = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    data += chunk;
    if (data.length > limit) throw Error();
  }
  return JSON.parse(data);
}
import { controls, requestStory } from "./story-provider.mjs";
import { readFileSync } from "node:fs";
import { estimate, prices } from "./validation.mjs";
const cfg = controls.parse(process.env);
const price = process.env.AI_PRICING_FILE
  ? prices.parse(JSON.parse(readFileSync(process.env.AI_PRICING_FILE)))
  : null;
if (price && price.model !== cfg.AI_MODEL)
  throw Error("Price does not match selected model");
let encoding = false,
  inflight = 0,
  films = 0;
const key = process.env.ENABLE_PAID_AI === "yes" && process.env.OPENAI_API_KEY;
let start = Date.now(),
  requests = 0;
server
  .on("request", async (req, res) => {
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (!req.url.startsWith("/embed/"))
      res.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
    if (
      /^\/pilot\/videos\/(landscape\.mp4|portrait\.mp4|square\.webm)$/.test(
        req.url,
      )
    ) {
      req.url = req.url.slice(13);
      return previews(req, res);
    }
    if (!req.url.startsWith("/api/")) return serve(req, res);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    try {
      if (Date.now() - start > 60000) {
        start = Date.now();
        requests = 0;
        shares = 0;
        films = 0;
      }
      if (req.url.startsWith("/api/shares")) {
        const id = req.url.split("/")[3];
        if (req.method === "POST" && !id && ++shares <= 20) {
          const p = schema.parse(await read(req));
          const key = randomUUID(),
            token = randomUUID();
          db.prepare("INSERT INTO shares VALUES (?,?,?)").run(
            key,
            token,
            JSON.stringify({ ...p, prompt: "" }),
          );
          return res.end(JSON.stringify({ id: key, token }));
        }
        if (id && req.method === "GET") {
          const row = db.prepare("SELECT data FROM shares WHERE id=?").get(id);
          if (!row) res.statusCode = 404;
          return res.end(row?.data || "{}");
        }
        if (id && req.method === "DELETE") {
          const result = db
            .prepare("DELETE FROM shares WHERE id=? AND token=?")
            .run(id, req.headers.authorization || "");
          if (!result.changes) res.statusCode = 403;
          return res.end("{}");
        }
        throw Error();
      }
      if (req.url === "/api/film" && req.method === "POST") {
        if (encoding || ++films > 4) {
          res.statusCode = 429;
          throw Error();
        }
        encoding = true;
        const controller = new AbortController();
        res.on("close", () => controller.abort());
        try {
          const { project, options } = await read(req, 524288);
          const { film } = await import("./film.mjs");
          const data = await film(project, options, controller.signal);
          res.setHeader("Content-Type", "video/" + options.format);
          return res.end(data);
        } finally {
          encoding = false;
        }
      }
      if (req.url !== "/api/generate") throw Error();
      if (req.method === "GET")
        return res.end(JSON.stringify({ enabled: Boolean(key) && daily > 0 }));
      if (
        !key ||
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        throw Error();

      const { prompt, mode, depth = "Beginner" } = await read(req);
      if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 1500)
        throw Error();
      if (inflight >= cfg.AI_CONCURRENCY) {
        res.statusCode = 429;
        throw Error();
      }
      inflight++;
      const attempts = [];
      function metadata() {
        res.setHeader(
          "X-Generation",
          JSON.stringify({
            model: cfg.AI_MODEL,
            attempts,
            pricingDate: price?.date,
            pricingSource: price?.source,
          }),
        );
      }
      try {
        const signal = AbortSignal.timeout(cfg.AI_TIMEOUT_MS);
        const attempt = async (params) => {
          const day = new Date().toISOString().slice(0, 10);
          if (++requests > cfg.AI_PER_MINUTE || !usage.reserve(day)) {
            res.statusCode = 429;
            throw Error("Quota exhausted");
          }
          const at = Date.now(),
            entry = { input: null, output: null, estimatedINR: null, ms: 0 };
          attempts.push(entry);
          try {
            const result = await fetch(
              "https://api.openai.com/v1/chat/completions",
              {
                method: "POST",
                signal,
                headers: {
                  Authorization: "Bearer " + key,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  model: cfg.AI_MODEL,
                  ...params,
                  max_tokens: Math.min(params.max_tokens, cfg.AI_MAX_TOKENS),
                }),
              },
            );
            if (!result.ok) throw Error();
            const payload = await result.json();
            usage.record(day, payload.usage);
            entry.input = payload.usage?.prompt_tokens ?? null;
            entry.output = payload.usage?.completion_tokens ?? null;
            entry.estimatedINR = estimate(price, entry.input, entry.output);
            const content = payload.choices?.[0]?.message?.content;
            if (typeof content !== "string") throw Error("No provider output");
            return content;
          } finally {
            entry.ms = Date.now() - at;
            metadata();
          }
        };
        const result =
          mode === "Story"
            ? await requestStory({
                prompt,
                depth,
                attempt,
                retries: cfg.AI_RETRIES,
              })
            : mode
              ? await requestWorkflow({ mode, depth, prompt, attempt })
              : parsePlan(
                  await attempt({
                    max_tokens: 350,
                    response_format: { type: "json_object" },
                    messages: [
                      {
                        role: "system",
                        content:
                          "Translate the description to JSON with kind (web,load,queue,cache,rag,agent), title, count (1-12 workers), rate (1-100 requests/sec), capacity (1-500 buffer), db (boolean), offline (array of 1-based worker indexes), duration (1-300 seconds). Return {} if unsupported.",
                      },
                      { role: "user", content: prompt },
                    ],
                  }),
                );
        res.end(JSON.stringify(result));
      } finally {
        inflight--;
      }
    } catch {
      res.writeHead(res.statusCode === 429 ? 429 : 400);
      res.end("{}");
    }
  })
  .listen(Number(process.env.PORT || 5173), "0.0.0.0");
