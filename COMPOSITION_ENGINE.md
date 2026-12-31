# Composition engine

## Contracts and execution

1. The composer distinguishes Explain, Animate and Simulate. Select a mode to override the initial suggestion. Simulate calls the existing version 1 generator and registered educational models. The other modes produce a version 2 Flow.
2. In compose.ts the local interpreter normalizes clauses, extracts actors, verbs and objects into Clause records, and classifies each label against the registry. makeNode and makeScene assign deterministic instance IDs. A repeated role can have multiple instances.
3. Clause order gives dependencies. The conditional parser attaches a choice to its predecessor, then assigns each guarded scene a decision ID and path. A scene can carry concurrent targets. Its successor receives all their outputs. This is a restricted workflow language.
4. flow.ts validates untrusted inputs, unique IDs, references, conditional scope and component geometry. Invalid projects fail before autosave. The same validator runs on provider plans and imports. An event cannot name a missing target because it contains its targets directly.
5. timeline resolves a choice map and emits timed records with start, end, dependencies and directed edges. frame calculates the active interval, progress, and per-component states at a supplied clock. Seeking uses the same function as playback. The view draws the alternative path faintly even when it is absent from the active schedule.
6. layout assigns alternating row directions with up to four columns or one vertical column. It keeps parallel groups on one row where practical and honors pinned positions. Overlapping centers outside the clearance rule cause an edit rejection. FlowDiagram.tsx evaluates quadratic paths, interpolation, camera focus and state styling, reusing the existing SVG Hardware renderer. Minimal technical uses line icons. The presentation clock drives motion. Counter is progress, and retry is an illustrated repeat.
7. FlowStudio.tsx edits immutable project copies through flow-edit.ts or typed patches. Accepted operations validate, save a revision and reset playback to the affected scene. The browser owns the temporary branch selection. Reopening defaults to the first outcome. Export JSON retains all outcomes.
8. Component metadata includes a related model binding where available. The lesson guide links to the existing model separately. Selecting a branch never runs an unregistered numerical model.

## Local language

Use ordered steps such as `Device → Gateway → Storage` or `Device -> Gateway -> Storage`. Use a plus sign for concurrent targets. Sentences such as `A buyer submits a claim. A reviewer checks eligibility. If approved, issue a credit. Otherwise notify the buyer.` use supported subject-verb-object patterns. Single-topic requests often need an explicit breakdown. Only one decision pair can be inferred locally. Imported projects can contain successive independent decisions.

The editor accepts one operation at a time. Examples include `Insert a cache between the API and database`, `Rename the inventory service to Stock Manager`, `Show a failure branch after payment`, `Extend scene three to eight seconds` and `Change the flow direction`. An ambiguous component match fails. A duplicate receives new IDs. Reordering modifies implied dependencies, so review downstream text. Adding a parallel event targets the last scene.

## Sample compositions

Each entry in compose.ts is a title and the same controlled language available to customers. The gallery calls the shared compiler. The ten samples have no conditional dispatch by demo title.

| Example | Composition |
|---|---|
| E-commerce | Order, inventory reservation, payment choice, shipment or notification |
| Food delivery | Restaurant dispatches preparation and courier assignment concurrently before delivery |
| Invoice | Finance checks a document, then pays or requests a correction |
| Loan | Identity verification and credit review converge on an agreement decision |
| Data | Stream, object storage, processing, warehouse, dashboard |
| AI coding | Agent requests retrieval and a tool together, then a model and code review lead to patch or revisions |
| Support | Triage leads to a message or specialist |
| Deployment | Build, concurrent checks, human approval, deploy or notify |
| Remediation | Risk review, remediation task, verification and closure or review |
| Distributed request | Gateway fans out to catalog and pricing before response assembly |
