# MotionStack V3.1 validation report

**Decision — hold commercial launch.** The local product is useful for a curated demonstration. It did not reliably turn unfamiliar customer questions into faithful explanations. Live AI and willingness to pay remain unevaluated. No publication, billing activation, customer contact, infrastructure purchase or provider request occurred.

## Generation audit

```mermaid
flowchart TD
  Input[User prompt and explicit or suggested mode] --> Choice{Send to provider?}
  Choice -->|No| Local{Local mode}
  Local -->|Simulate| Simulation[Registered V1 model and defaults]
  Local -->|Explain or Animate| Flow[V2 parser and role catalog]
  Local -->|Story| Match{Recognized topic or grammar?}
  Match -->|Topic| Lesson[Authored lesson and illustrative assumptions]
  Match -->|Grammar| Rules[Local parser and generated copy]
  Match -->|Neither| Stop[Visible error or unsupported request]
  Choice -->|Yes| Gate[Server activation, request and concurrency limits]
  Gate --> Model[AI structured response]
  Model -->|V1 settings| Simulation
  Model -->|V2 workflow or scene| Check[Schema and mode validation]
  Model -->|V3 learning objective, assumptions, jobs, shots and copy| Check
  Check -->|Invalid content, repair available| Model
  Check -->|Failure or exhausted| Stop
  Check -->|Valid| Store[Versioned local project and diagnostics]
  Simulation --> Store
  Flow --> Store
  Lesson --> Graph[Validate every outcome]
  Rules --> Graph
  Graph --> Store
  Store --> Player[Deterministic simulation, timeline or Story schedule]
  Player --> Render[SVG or canvas browser preview]
  Player -->|Story video| Film[Server canvas to FFmpeg]
```

The diagram separates provider planning from deterministic composition. main.tsx selects the mode. In V1, server.mjs and inference.mjs validate AI settings against a registered model. The browser fills in authored defaults including a sample retrieval query when no question is supplied. V2 local composition uses compose.ts. workflow-provider.mjs can request a full typed workflow or regenerate a scene. V2 applies deterministic validation and has one content retry. V3 localStory uses controlled condition and arrow parsing or authored topic data including variants. The choice of a topic can replace details the user supplied.

V3 provider generation uses story-provider.mjs. The model proposes a typed plan, including missing information and illustrative assumptions. It receives no sample story text. The server applies planSchema, validates all graph paths and checks basic narrative uniqueness and placeholders. Only invalid content receives bounded correction prompts. Request failures surface as errors, with no switch to a demonstration. V1 has no content repair. A valid model response does not prove factual accuracy. The actual effect of AI versus authored lessons remains unknown. Code from responses is never executed.

## Frozen test

[BENCHMARK_DATASET.json](BENCHMARK_DATASET.json) has 50 new questions, 10 per category. Expected ordered concepts and a required meaning were declared before the run. No exact V2 or V3 holdout prompt was reused. This is an internally written test, not independent customer input. Fixtures are read by the evaluator only. SHA-256 is `7af11279289e30bd0e235b702434adc3fb05e74ea542cdf871d1b63e013277b6`. The original V3 results and video hashes were preserved.

| Category | A valid / attempted | B first AI | C validated AI |
| --- | --- | --- | --- |
| Everyday | 2/10 | Pending | Pending |
| Architecture | 1/10 | Pending | Pending |
| AI and agents | 2/10 | Pending | Pending |
| Business | 2/10 | Pending | Pending |
| Cross-domain engineering | 1/10 | Pending | Pending |

A uses local Story directly so the comparison holds the output format constant. This is not a test of every automatic route or the separate V1 and V2 compilers. B measures the first provider response before repair. Untrusted responses must pass safety and structural checks to be rendered. C reuses that request and applies the normal validation and repair chain. No duplicate provider baseline is purchased. Neither AI method has live observations.

### Verified local results

* 8/50 returned renderable projects on the first and final attempt, with 42 failures and zero repairs. All eight reused authored material. The mean local elapsed time across all cases was about 0.82 ms including checks, excluding page rendering.
* Among the eight valid projects, average concept substring coverage was 95.8% and ordered adjacent concept coverage 89.6%. These measures aggregate all branches and accept terms in one stage. They do not verify logical relationships or factual correctness. All eight had unique beginner lines. Text rectangle checks found no intersection or out-of-bounds boxes over 144 default-path midpoints and three aspect ratios. This does not measure professional visual quality.
* Review of the actual case outputs found significant differences despite those high conditional metrics. Case 5 asked for a kettle and got a lamp. Case 11 asked about signup emails and got a printer. Case 21 requested a bug fix and received a new filter. Case 46 used a report of sales instead of river measurements. These four substitutions make the renderable count a poor measure of usefulness.
* Case 24 contains the guest alternative but starts with history available. Case 31 shows the dispute after a negative approval and ends before resolution. Case 37 ends at rematching without a completed second offer. Case 10 does show an order, pickup and tracking, based on illustrative updates. These are engineering observations. A factual error rate and independent reviewer scores remain unknown.
* Local provider tokens and total inference cost were zero. There were no API attempts, so per-call cost is undefined. Local inference cost per returned project was ₹0, excluding computing, labor and rendering. Live first-attempt and final acceptance, technical quality, latency, usage, repair frequency and unit economics are all pending.

[Machine results and outputs](evaluation/v31/local.json) · [Layout](evaluation/v31/local-layout.json) · [Cost model](GENERATION_COST_MODEL.md) · [Live commands](LIVE_AI_EVALUATION_GUIDE.md)

## Workflow and privacy

Development mode exposes Local diagnostics in Studio. New local projects receive a browser-only side record keyed by project identifier. It captures source, provider and model when available, local prompt contract label, stage list, validation result, authored reuse, fallback, token counts, estimates, timings and repair attempts. Legacy and imported projects may lack provenance. Copies cannot reconstruct their original provider usage. V1 query defaults are a recorded content fallback. Local lesson reuse is recorded separately from failed provider fallback. This is local instrumentation, not an independently attested log.

Time starts on first prompt input or submission for a prefilled example. Preview is the first scheduled browser frame with a mounted diagram. Mark acceptable records a deliberate click. Total processing sums instrumented generation, save and export intervals. It excludes user thinking time, continuous playback and disk-flush time. Manual edits count saved revisions including branch choices. Regenerations include repeated identical submissions in the same composer and V2 scene generation. Download timing ends when the browser receives the file. Diagnostics do not follow an individual across projects or tabs. Missing usage is unknown. No analytics endpoint, third-party tracker or account service was added.

The [automated workflow fixture](evaluation/v31/workflow.json) verifies event capture including one edit and JSON export. Its scripted acceptance click measures the button only. There is no human time-to-acceptance measurement. Scores remain in the review tab until exported. Developer tools, source files and underlying content can reveal a method. The workspace masks labels until submission and does not claim double blinding.

## Evidence and blockers

Node checks, real encoding, type checking, lint, production build, five Chromium suites, the extracted pilot and video inspection are documented in [TEST_REPORT.md](TEST_REPORT.md). The customer study, human ratings and paid provider trial remain pending. The principal blockers are prompt fidelity outside curated domains, unverified inference cost and quality, local-profile privacy, limited render capacity, unresolved commercial codec review and no evidence of purchase intent. A polished example alone cannot establish subscription value.

[Reviewer guide](HUMAN_REVIEW_GUIDE.md) · [Video review](VIDEO_QUALITY_REVIEW.md) · [Pilot instructions](CUSTOMER_PILOT_GUIDE.md) · [Build the offline archive](pilot/README.md)
