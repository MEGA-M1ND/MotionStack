# Generation Engine V2 delivery

MotionStack now builds editable, illustrative workflows from explicit steps and controlled English. The existing numerical simulations remain available. The product is suitable for evaluation with synthetic data. A commercial launch is still premature.

| Area | Before | V2 |
|---|---|---|
| Generation | Six registered model families | Same models plus a generic sequence, parallel and conditional workflow compiler |
| Authoring | Model settings, labels and connections | Scene add, delete, copy, reorder, annotation, duration, narration, transition, component replacement and local graph commands |
| Playback | Model-specific clock and narration | Deterministic route projection, decision pause, selection, replay, reset and isolated scene preview |
| Education | Fixed explanations | Four audience settings, synthetic case references, objective, definitions, glossary and takeaway |
| Visuals | Shared hardware illustrations | Premium isometric and minimal technical rendering with direction changes and manual positioning |
| Provider | Parameter plans | Additional structured workflow and scene-text contracts, with one bounded correction attempt |

## Evidence

The customer-return acceptance case produced nine components. Approval follows the warehouse, inspection, finance and refund path. Rejection skips those steps and reaches the reason notification. Inserting manager approval before refund preserved all original scene IDs and the other branch. An independent example, “An order service reserves inventory, requests payment and creates a shipment if payment succeeds”, compiles into an order service, inventory, payment decision and shipment with an alternative review path. See [the ten demonstration compositions](COMPOSITION_ENGINE.md).

[Return workflow](screenshots/v2-return.png) · [Workflow gallery](screenshots/v2-gallery.png) · [Minimal technical](screenshots/v2-minimal.png) · [Mobile](screenshots/v2-mobile.png) · [Lesson editor](screenshots/v2-explain.png)

| Category | First pass | After corrections |
|---|---:|---:|
| Software architecture | 18/20 | 20/20 |
| Business workflows | 14/15 | 15/15 |
| AI workflows | 15/15 | 15/15 |
| Data engineering | 10/10 | 10/10 |
| Networking | 9/10 | 9/10 |
| Conditions | 10/10 | 10/10 |
| Sequential edits | 10/10 | 10/10 |
| Unsupported requests | 9/10 | 10/10 |
| Total | 95/100 | 99/100 |

The first run exposed subject/verb ambiguity, unrecognized path wording, a missing verb, a decimal that split into clauses and an unsupported TCP topic. General parsing corrections addressed the first four. The remaining failure asks for TCP slow start without explicit steps. The engine declined rather than inventing a protocol lesson.

Of 89 generated outputs on the final run, the harness counted eight graph signatures, 76 distinct type sets, two branch signatures and zero exact typed topology matches with the ten supplied demonstrations. Linear workflows still dominate. The first run had nine graph signatures and 71 type sets. The final local p95 was approximately 0.60 ms including assertions on this machine. It excludes browser rendering. The checks are deterministic proxies and the corrected score uses known prompts. See [methodology](EVALUATION_METHODOLOGY.md), [original results](evaluation/first-pass.json) and [final regression results](evaluation/offline.json).

## Operations and next steps

No paid requests, purchases, publication or billing activation occurred. Local mode requires no paid API. No real inference cost was measured. For future trials sum input and output tokens across all attempts at the provider's then-current prices. Include correction attempts, hosting, storage and unmeasured failures separately. SQLite records provider-reported aggregate usage. The baseline low-traffic hosting assumption remains USD 6–25 per month with backups, excluding inference and labor. This is a planning assumption, not measured spend.

Next, independently annotate unseen workflows, improve semantic identity and dependency editing, test inaccessible or crowded diagrams, and verify live provider schema compatibility only with approval. Review [known limitations](KNOWN_LIMITATIONS.md) before a pilot.
