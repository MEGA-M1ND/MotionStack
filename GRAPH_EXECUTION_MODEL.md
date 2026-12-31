# Execution model

The V3 project stores the original prompt, source, objective, missing facts, assumptions, capability limits, object fields, audience, selected negative outcomes and ordered steps. projects.ts dispatches by version. Reopening older projects does not migrate their meaning.

## Authoring

Choose Story. Each line below is a separate input.

```text
Register → Inspect + Quote → Dispatch (wait for both)
Start → East + West → Finish (first result wins)
Start → Check + Quote + Audit → Finish (wait only for Check and Quote)
Reserve → If paid then If ready then Ship else Hold end else Undo Reserve end → Notify
```

Use a unique action label after Undo. A limited prose normalizer handles explicit opposing outcomes, references to a prior decision and release of a named reservation. When the grammar cannot identify scope, write the condition explicitly. Arrow forks and conditional blocks can be combined in the advanced editor. The local text input supports them separately.

## Timing and invariants

1. One step launches one to four jobs together. The previous active barrier feeds the next active stage. Additional requires edges name strictly earlier, completed, unreversed jobs. Forward, cyclic, sibling and missing references fail validation. Positions provide a topological order.
2. An all join completes at the maximum finish time. Any completes at the minimum. Subset takes the maximum over its named proper nonempty subset. Jobs finishing at or before the barrier commit together, including ties. Remaining attempts are cancelled and cannot satisfy later inputs. There is no detached background work.
3. Each job takes 1–15 illustrative seconds per attempt. Up to three failed attempts precede one success. Setting timeout to the attempt duration marks each failed attempt as a timeout. Failed attempts do not commit. These scripted timelines do not sample network latency.
4. A decision, optional gate or human approval has one job and a yes/no question. Its identifier in choices means no. All guards must match a visited decision. A skipped parent cannot activate a child. Independent decisions can reconverge on unguarded steps. Each reachable decision must have a guarded destination on each path. The validator explores at most 64 combinations across six gates and 32 steps.
5. State begins at New. Optional ifState skips a row unless the current state matches. needsState asserts a mandatory input state. State changes only at the barrier. For compensation, undo names a committed prior job. A separate serial operation reverses it once. The scheduler cannot reverse another reversal or a cancelled or skipped operation. A real external side effect would need its own recovery contract.
6. Exactly one terminal must close every path. Unreachable rows, execution after termination, contradictory guards and duplicate identifiers are errors. Error messages identify the offending component where possible. The editor outlines that row when visible. Invalid input leaves the saved project intact.
7. Groups use slash-separated paths with spaces around the slash. Explore subprocesses indexes their first and last active times. Subprocesses are flattened into the parent timeline and share the record. There are no callable graphs with private memory. Async marks an illustrative arrival on that timeline.

Seeking uses the first interval whose end is greater than the playhead. History includes only completed barriers. At the exact end the final scene stays visible with its committed state. The renderer, inspector and subtitles consume the same schedule. Editing the graph can change an active path, so playback pauses and the time is clamped. Changing a branch jumps to the selected successor.
