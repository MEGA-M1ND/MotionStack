# MotionStack commercial review

**Decision — hold paid launch.** The current product can support a supervised local pilot for explaining load balancing and queues with synthetic data. A demanding team cannot yet rely on it for private architecture work or a recurring content production workflow.

This assessment combines source inspection, new offline probes, production-build browser runs and visual review. No product was published, no share created, no paid provider contacted and no billing activated. Findings about willingness to pay are product hypotheses. No customer interviews or pricing experiments were conducted.

## Release risks by severity

| Severity | Finding | Disposition |
|---|---|---|
| Critical | No authenticated workspace, owner checks for private projects, account recovery or server backup of drafts. Anyone using the same browser profile can open projects. | Open. Require authenticated ownership, deletion, restore and isolation tests before taking confidential designs. |
| High | The planner accepts calls without per-customer authorization if enabled. One caller can consume shared quotas. Provider quality, latency and margins are unknown. | Partial. Added strict plan validation, daily SQLite reservations and token accounting. Keep paid provider access behind trusted infrastructure until individual quotas and spend alerts exist. |
| High | An unsupported rename silently reduced a six-server pool to four. Other broad matches changed unrelated settings. | Fixed for reproduced cases. Anchored single-command grammar, actual rename, invalid-command rejection and preservation tests. |
| High | At 100 arrivals/s, a 0.09 s seek showed zero arrivals. Cache lookup count at 0.29 s was 28 instead of 29. | Fixed. Exact playback clock, bounded floating-point tolerances and integer cache expiration ticks. |
| High | One malformed local record blanked the library. A stale save could consume undo history. | Fixed for reproduced paths. Isolate corrupt records, retain original bytes, guard undo and redo. Browser quota loss and simultaneous writes remain risks. |
| High | The promise of technical generation exceeds the six supported models. Partial prompt matches can still silently omit requirements. | Partial. Stronger intent matching, richer parameter parsing and unsupported-case messages. Add a reviewable interpretation before creation and evaluate held-out customer tasks. |
| Medium | Diagram packets can suggest traffic unrelated to model events. Dense scenes overlap or scroll. Controls were ineffective at narrow widths. | Partial. Removed premature web traffic, added visible model caveats, technical explanations and width fitting. Packet motion remains illustrative. |

## Answers to the 18 review questions

1. **Reuse.** engine.ts, connections.ts and diagram.tsx share one compiler, graph resolver and SVG player across generated projects, demos and imports. Extending the domain still requires code in several files.
2. **Structural variety.** Varying counts changes nodes and edges, a database adds a branch per worker, and cache choices change the web lesson sequence. Most non-pool prompts within a topic reuse the same topology.
3. **Hardcoding.** The web narration, ordered routes, six role templates, four retrieval texts and agent outcomes are hand-authored. Found no prerecorded animation or whole-prompt lookup. The demo uses the real compiler.
4. **Determinism.** Identical projects and times reproduce graph state. Browser frame delivery and provider responses can vary. A custom connection is a timed illustration.
5. **Seeking.** Forward and backward comparisons passed, including exact SVG markup after scrubbing away and back. Edits recalculate from zero. RAG and agent outputs are previewed immediately, so there is no evolving retrieval or tool state to restore.
6. **Mathematics.** Pool arrivals balance against completions, active, waiting and rejected work. All 50 saturated single-worker rates matched the analytical completion count. Cache is FIFO with fixed TTL. Busy percentage is instantaneous. Assigned latency includes future completion. These are educational models with no empirical calibration.
7. **Editing.** A six-command sequence preserved an offline worker, custom transfer, database and label through resizing and timing changes. The grammar rejects ambiguous indexed removal. Removing endpoints intentionally drops their links.
8. **AI.** server.mjs contains a real OpenAI Chat Completions request for a JSON plan. Rendering remains deterministic. The provider was disabled during review. Offline fixtures tested validation and accounting only. No evidence yet establishes live output quality.
9. **Unsupported topics.** Before fixes, “a drag race”, “curling stones”, “a stool” and “a balance sheet” generated unrelated projects. All now reject. Recognized nouns can still hide unsupported detail. Category selection explicitly forces a model.
10. **Controls.** Exercised playback, timeline, fullscreen, speed selection, theme, technical detail, drag, reset, connections, revisions through undo/redo, storage, exports and mobile fit. Publication, revocation, provider-only controls and every combination were not exercised. No blanket pass.
11. **Creative quality.** Strong readable desktop icons and consistent styling. Equal-duration story steps, fixed role sets, no keyframe editor and limited routing put it below premium authoring tools. Mobile fit trades legibility for overview.
12. **Onboarding.** Added six prompt shortcuts, a parameterized example, edit suggestions and the original prompt. The workflow is discoverable in inspection. First-time comprehension still needs observed user testing.
13. **Exports.** JSON reimported, Chromium decoded a standalone 1100-pixel-wide SVG, and Pillow decoded a nonblank 2200-pixel-wide PNG. Images capture only the diagram. JSON includes the original prompt. No video or guaranteed third-party editor fidelity.
14. **Persistence.** Reload, malformed-record isolation and stale-tab detection passed. localStorage holds up to 50 revisions. Moving origin, device or profile loses access without a backup. Timestamp checks do not serialize concurrent writes.
15. **Privacy.** A fresh browser context could not access the original local URL. Same-profile access remains unrestricted. Published copies are designed for anyone with the link. Review of sharing code only. The client now strips the source prompt before sending a snapshot. Other labels, questions and simulation inputs may still be sensitive.
16. **Cost.** Five attempts per minute per process, 350 output tokens per request, 25-second timeout, and now 50 daily attempts by default per database. Aggregate reported token totals enable estimates using provider prices. Unmeasured attempts, discounts and per-user costs need reconciliation. No actual invoice was measured.
17. **Performance.** Baseline single-process full replays at 300 s and 100 arrivals/s averaged 9.3 ms for 12 servers and 16.3 ms for a ten-key cache over ten runs. The final 30 incremental ticks from 299 to 300 s averaged under 0.01 ms each in this environment. These measure different operations, excluding React and painting. Backward seeks still replay. Large graphs, synchronous storage and rendering remain profiling targets.
18. **$15/month.** A user who needs one of six lessons can already export it locally. Recurring value needs faster repeat authoring, trustworthy private storage and reliable delivery to other tools. Test an instructor or solutions engineer creating two distinct real lessons, revising one a week later and exporting for an actual presentation. Measure time saved, manual corrections and repeat use before setting a price.

## Evidence and next decision

See [test results](TEST_REPORT.md), [desktop](screenshots/studio.png), [dark Studio](screenshots/audit-dark.png) and [mobile fit](screenshots/audit-mobile.png). The original 72 cases are generated from six phrase families. They demonstrate regression coverage and cannot estimate accuracy on arbitrary prompts.

Before a paid pilot, require isolation and recovery tests, evaluated live plans with a measured cost distribution, and independent customers completing repeat tasks without engineering help. Keep private data out of the local pilot.

## Post-review evidence from Generation Engine V2

The original six-family ceiling has been partially addressed. A separate compositional interpreter now builds workflows and lessons across domains. The ten sample projects use the same interpreter as new prompts. Studio supports editable narration, timing, component replacement, alternative routes and concurrent groups. The numerical models remain deliberately bounded.

The first 100-case run passed 95 checks. The revised implementation passed 99 against the same now-seen set. Eight structural signatures and two branching signatures indicate that grammar breadth remains a real limit. Controlled English, synthetic data and educational diagrams require customer validation. This work leaves the account, privacy, recovery, live provider performance and cost risks open. The recommendation to hold commercial release stands.
