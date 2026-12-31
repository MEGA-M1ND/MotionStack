# Evaluating MotionStack

Run commands from the repository root after `npm ci`. The historical files use different populations and success criteria. Compare runs within a generation mode.

| Evidence | Dataset | Results |
| --- | --- | --- |
| V2 controlled workflows | [Holdout](holdout.txt) | [First pass](first-pass.json) and [regression](offline.json) |
| V3 Story | [100 cases](v3/holdout.json) | [First pass](v3/first-pass.json) and [analysis](../V3_EVALUATION_RESULTS.md) |
| V3.1 local Story | [50 cases](../BENCHMARK_DATASET.json) | [Local output](v31/local.json) and [findings](../V3_1_VALIDATION_REPORT.md) |

## Offline checks

```sh
node benchmark.mjs --dry-run
node benchmark.mjs --offline --id 10
node benchmark.mjs --offline --category business
node benchmark.mjs --offline
node evaluate-layout.mjs local
```

Dry runs print the selection. Offline runs write JSON to `evaluation/v31/`. Existing output files can be replaced. Use `--resume` to reuse results for a matching selection. The layout check measures text rectangles at default scene midpoints. It does not establish visual or technical accuracy.

The legacy commands `npm run evaluate` and `npm run evaluate:v3` rewrite the V2 and V3 regression files. Preserve first-pass evidence. Do not add private prompts, reviewer feedback, credentials or raw provider responses to Git.

## Live evaluation status

The [targeted smoke preflight](../LIVE_AI_SMOKE_TEST_REPORT.md) stopped before any paid request. Its recorded IDs differ from the general CLI smoke selection. The [general evaluation guide](../LIVE_AI_EVALUATION_GUIDE.md) describes a separate protocol. Neither document grants spending authorization. Check the exact selection, [budget policy](../GENERATION_COST_MODEL.md) and provider pricing before any authorized trial.
