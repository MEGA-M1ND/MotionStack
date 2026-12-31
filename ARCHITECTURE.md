# Architecture

React and strict TypeScript with Vite keep the compiler, player and editor in one process on the client. A small Node HTTP service handles optional provider calls and SQLite publishing. This keeps local development independent of Python services, external databases and paid APIs.

main.tsx routes by pathname and owns playback, inspector and edit state. engine.ts translates prompts into compact versioned projects and compiles them into ordered roles, positions, edges and narration. simulation.ts reconstructs state at the selected clock. diagram.tsx draws SVG paths, hardware and illustrative particles. store.ts manages browser persistence and snapshots. The same project drives previews, Studio, shared playback and static exports.

Local storage holds up to 50 revisions per project, subject to browser quotas. A timestamp check warns about stale tabs but does not provide transactional locking. SQLite stores published copies with independent revocation capabilities.

## Connection authoring

connections.ts supplies the directed template graph, validated changes, stable endpoint lookup and compilation into renderer indexes. engine.ts applies changes through wire and prunes deleted endpoints during structural edits. ConnectionEditor.tsx uses the same update and revision flow as other Studio controls. diagram.tsx evaluates transfer progress from the playback clock and uses the same cubic curve for the path and packet. Default web routes retain their original indexes after edits. simulation.ts treats removed pool inputs and dispatch paths as routing constraints. Additional transfer events have no side effects.

## Workflow extension

projects.ts routes JSON by version at the persistence boundary. Existing engine.ts, connections.ts, simulation.ts and the V1 player continue to own quantitative models. V2 Flow objects pass through compose.ts or workflow-provider.mjs, validation and scheduling in flow.ts, then FlowStudio.tsx and FlowDiagram.tsx. Both paths reuse browser revisions, project listing, import, static downloads and the isometric Hardware illustration component. Workflow events and edges are derived from ordered scenes, conditions and target membership. The diagram is a pure projection of the active route, clock and layout. The editor keeps transient choices and undo stacks in React. See COMPOSITION_ENGINE.md for the data contracts.

## V3 story path

The composer routes Story requests through stories.ts and conditional.ts or the server's structured story-provider.mjs adapter. variants.ts supplies editorial alternatives for short topics. story.ts owns the validated step representation, exhaustive path scheduling, object projection and local quick edits. projects.ts and store.ts reuse versioned imports and local revisions. StoryStudio.tsx renders the selected path through cinema.ts, also used by film.mjs with native canvas and a separate FFmpeg process. See [execution semantics](GRAPH_EXECUTION_MODEL.md) and [privacy and readiness](UPDATED_COMMERCIAL_REVIEW.md).

## V3.1 validation boundary

[The execution diagram](V3_1_VALIDATION_REPORT.md) separates generation, provider validation, playback and export. diagnostic.ts records browser-local timing and provenance independently of exported project schemas. Review.tsx validates imported Story results and masks the method until submission. benchmark.mjs and validation.mjs run the new comparison. The dataset and grading rules are absent from production generation. The standalone server in pilot/server.mjs has a separate read-only asset allowlist and no paid, sharing or rendering endpoints.
