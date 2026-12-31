# Offline evaluation results

The [100-case set](evaluation/v3/holdout.json) and [checksum](evaluation/v3/frozen.sha256) were prepared before changing the V3 generator. No exact V2 prompt was reused. The author also implemented the product, so this is independent of the earlier dataset but lacks independent human authorship. The 70 structured prompts repeat seven patterns across ten domains. Scores are especially sensitive to those grammar choices.

| Mode | Frozen first pass | After changes |
| --- | --- | --- |
| Everyday deterministic Story | 12/20, Wilson 95% interval 39–78% | 13/20, 43–82% |
| Ambiguous or unsupported Story | 10/10 declined, 72–100% | 10/10 declined |
| Structured Story | 50/70, 60–81% | 70/70, 95–100% |
| Live AI | No requests | No estimate |
| Independent human visual review | No participants | No estimate |

Wilson intervals describe binomial uncertainty only. Repeated patterns violate independence. The corrected run is a regression result with known prompts. Do not use it to predict novel prompt accuracy.

## Interpretation

* Local generation returned 13 valid projects for 20 everyday inputs on both runs. The first pass missed the decision needed for a new movie viewer. The short lessons now include alternatives. Seven topics outside the catalog still fail, including baggage tracing, syrup bottling and museum loans. The refusal check only tests the Story compiler. Auto-routing can select a different mode.
* Structured generation initially accepted 50. All 20 linear and edit cases and all 30 explicit fork cases passed. Both the ten nested decisions and ten conditional compensation requests failed. After inspecting these failures I added controlled prose normalization, explicit scoped decisions and releases. The rerun passed these ten pairs. Ten two-command edit sequences retained job identifiers and applied the requested name and duration. No local repair calls occurred. Retries during provider fixture tests do not count as live repairs.
* Required label coverage was 40/54 for everyday cases and 200/290 for structured cases initially. It reached 290/290 on the structured rerun. Unmatched additional labels numbered 44 and 0 initially and 50 and 30 on rerun, respectively. Many are decisions, completions or explanatory roles. Extra labels are candidates for inspection, not necessarily mistakes. A semantic error found during review was that a request about buying shoes received the illustrative lamp story. The automatic check accepted it because the required operations were present. Local generation now carries a short product phrase into the object and defaults a new viewer to the no-history path. These are narrow corrections. Other modifiers may still be lost.
* The harness checks ordered required labels, gate and compensation presence, parallel stage location, join type and subset, validated execution, selected edit invariants and unique beginner narration. No all-capital acronym was flagged in beginner copy. The uniqueness and capitalization checks do not establish educational quality. The evaluator checks for required patterns, allowing additional paths. It can miss a wrong edge or a false domain claim.
* Canonical signatures replace IDs with ordinal references and use stage kind, join policy, per-job subset membership, compensation, required inputs, retry count, timeout presence and sorted guards. Names, arbitrary identifiers and role labels are ignored. Stage and job order are meaningful here. This is not a general unordered graph isomorphism test. Structured expectations require seven structural families including the two different linear lengths. Five appeared initially and seven after changes. Everyday requirements specify partial shapes including linear chains, forks and a decision, not complete reference graphs. Four signatures initially and seven after changes cannot establish better quality by themselves.
* The [post-change metrics](evaluation/v3/evidence/metrics.txt) include elapsed milliseconds for compilation and checks. First-pass medians including declines were 0.091 ms for deterministic and 0.138 ms for structured. Browser startup and rendering are excluded. Both local runs used zero provider tokens and incurred zero inference fees.
* The [layout pass](evaluation/v3/layout.json) measured text rectangles at the midpoint of each default-path scene on all three aspect ratios for 83 returned projects. It found zero text-to-text overlaps or out-of-frame boxes across 1,011 frames. Eight structured projects triggered a long-copy heuristic. Text compression, component collisions, alternate paths and intermediate animation still require visual review.

[Original outputs and failures](evaluation/v3/first-pass.json) · [Regression outputs](evaluation/v3/offline.json) · [Protocol](AI_EVALUATION_PROTOCOL.md)
