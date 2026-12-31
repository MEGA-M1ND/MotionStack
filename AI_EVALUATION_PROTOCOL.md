# AI evaluation protocol

## Architecture and disclosure

The browser sends the prompt to the server only when the user selects the provider. V3 requests a strict JSON plan from the OpenAI chat completions endpoint. The original prompt is retained separately from the illustrative title, objective, record, missing information, assumptions and steps. No provider-supplied source label or ownership claim is trusted. The model is instructed to avoid proprietary facts. Source verification and extraction of independently verified claims are outside this release.

Objective, audience, entities, relationships, missing inputs, assumptions, architecture, dependencies, shots and explanations are fields or instructions in one planning request. The client selects the audience. Zod parses the plan, the server attaches trusted metadata, and the scheduler compiles and checks every path. A narrative check rejects duplicate selected narration and obvious placeholders. The planner gets bounded correction opportunities for malformed content. Transport failures return an error. The renderer only consumes typed data. The AI cannot run code or add a simulation rule. Six original models remain separate under Simulate.

This is one structured generation plus deterministic checks. It does not independently validate the domain claims, prove that the prose matches a state change, or have a dialogue manager for missing facts. A schema accepted locally may still be rejected by a specific model. Confirm provider compatibility in a separately authorized trial.

## Controls

Paid requests default off, even with a key present. Keep OPENAI_API_KEY server-side. ENABLE_PAID_AI must equal yes to enable the server. Restrict the service to trusted users before doing so.

| Environment variable | Default | Scope |
| --- | --- | --- |
| AI_MODEL | gpt-4o-mini | Server and V3 evaluator |
| AI_DAILY_LIMIT | 50 | SQLite attempts per UTC day, separate application and evaluation ledgers |
| AI_PER_MINUTE | 5 | Process window on server, spacing in V3 evaluator |
| AI_CONCURRENCY | 1 | Concurrent server generations, evaluator runs serially |
| AI_TIMEOUT_MS | 60000 | Server generation deadline, evaluator per attempt |
| AI_MAX_TOKENS | 8000 | Output ceiling, subject to each mode's own cap |
| AI_RETRIES | 1 | V3 content repair, range 0–2 |
| AI_EVAL_USD | required for live | Cumulative evaluation reservation ceiling |
| AI_MAX_PRICE_PER_MILLION | required for live | Conservative dollar ceiling for either token direction |

For offline verification run `npm run evaluate:v3` and `node evaluate-layout.mjs`. Check the checksum before inspecting results. Preserve first-pass.json.

**Only after explicit spend authorization**, provide a verified upper price, approved total and key through the environment. The prepared command is `ENABLE_PAID_AI=yes RUN_LIVE=yes node evaluate-story.mjs --live`. It writes per-case outcomes in evaluation/v3/live.json. Review the daily limit and remaining budget before a run. The default daily limit does not cover 100 cases. Keep the same working directory and persist ../evaluation-v3.sqlite across runs. The V2 historical harness is separate and has no V3 budget protection.

The evaluator reserves a conservative dollar amount atomically before each attempt, including repairs. It uses serialized request bytes plus 1,024 overhead tokens plus the output cap, multiplied by the configured ceiling per million. Failed reservations cannot send requests. No refunds are assumed. Token usage from responses is counted separately. This is a local estimate conditional on the operator's pricing and token assumptions. It cannot guarantee the vendor invoice. Set a provider-side hard cap as well. Normal interactive server use has request and token limits but no dollar ledger.

## Review procedure

Record provider, model version, settings, consented budget, attempts, first-pass validity, repaired validity, unmeasured usage, response latency and error class. Rate-limit waits count in evaluator elapsed time. Review generated projects against the request and reference materials without seeing the generation mode. Score incorrect additions separately from useful illustrative assumptions. Check first and final states, every alternate route, entity continuity, jargon and title readability. Use a fresh external sample before making accuracy or commercial claims.
