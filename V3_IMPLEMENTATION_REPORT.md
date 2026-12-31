# MotionStack V3 implementation report

**Decision** — suitable for an offline pilot with curated examples. General prompt understanding and a paid launch remain unproven.

## What the V2 audit found

Before changing generation I ran the existing tests, traced compose.ts, flow.ts, FlowDiagram.tsx and evaluate-v2.mjs, and opened the sample dinner flow in Chromium with both themes. The [original screen](screenshots/v3-before.png) shows the entire graph before the kitchen starts.

* V2 counts a sequence of pairs. Each pair contains the number of targets and either null or a gate scene position with an outcome. Renaming components and changing their roles leave that score unchanged. The separate typed comparison uses ordered types. Neither comparison accounts for individual data dependencies, camera movement, verbs or narration.
* The V2 regression file reports eight signatures among 89 generated outputs in 100 cases. A four-stage straight handoff should look structurally like another four-stage handoff. The real problem arises when a request needs different semantics. All-to-all transfers between adjacent active stages and a single level of binary guards cannot express a race, a partial barrier or a nested rollback. The historical comparison found only two branch signatures. The old expectations do not define an exact graph per prompt, so an exact expected signature count cannot be reconstructed honestly.
* Sample scripts use the same compiler as typed workflows. I found authored examples, keyword classifications, ordered phrase rules and stock purposes. The data pipeline produced an appearance and four transfers. Dinner used appearance, two transfers, parallel work, merge and transfer. Named actions share motion and many edges look alike. Business copy often adds a generic purpose and advanced copy exposes event and clock details. The minimal theme substitutes line icons for isometric hardware while preserving the same layout.
* V2 remains useful for explicit sequences, editing and existing projects. Its typed catalog and deterministic timing are reusable. Historical evidence remains in evaluation/first-pass.json and evaluation/offline.json.

## What shipped locally

**Story** adds a versioned compiler, common scheduler, canvas preview and export, and a React editor using the existing project library. V1 and V2 stay on their existing schemas and players. The three main stories and seven short lessons are authored domain data compiled into the same representation as controlled text. These are recognizable local topic examples. They do not demonstrate that a model inferred the examples.

* [Dinner](screenshots/v3-dinner.png) covers selection through receipt, parallel cooking and dispatch, payment refusal, restaurant rejection and rider shortage.
* [Coding](screenshots/v3-coding.png) follows Jo's filter change, project context, scope, proposed patch, tests, validation, review and pull request preparation. It illustrates visible work and performs no repository operations.
* [Shopping](screenshots/v3-online.png) covers variants, stock, parallel payment and address checks, release after decline, packing and delivery. The example assumes a valid address.

The inspector reconstructs a single synthetic record and transition history. Audience, branch, shot, scene copy, component and duration edits save locally. Quick edit supports rename and duration commands. The advanced editor validates declarative steps including hidden paths before writing a revision. It does not provide visual edge drawing for Story projects. Human approval and incoming messages are illustrated events. No external transaction takes place.

## Evidence and boundaries

See [execution](GRAPH_EXECUTION_MODEL.md), [visual design](VISUAL_STORYTELLING_GUIDE.md), [evaluation protocol](AI_EVALUATION_PROTOCOL.md), [results](V3_EVALUATION_RESULTS.md), [video checks](EXPORT_VERIFICATION.md), [test report](TEST_REPORT.md) and [commercial assessment](UPDATED_COMMERCIAL_REVIEW.md). No paid calls, billing activation, publication or deployment took place. External customer review and live provider performance remain outstanding.
