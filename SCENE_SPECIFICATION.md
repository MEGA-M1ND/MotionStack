# Scene format v1

The authoritative runtime schema is schema in engine.ts. Run the command below to print its JSON Schema representation (additional refinement checks run in Zod).

```sh
node --input-type=module -e "import {schema} from './engine.ts';import {z} from 'zod';console.log(JSON.stringify(z.toJSONSchema(schema),null,2))"
```

Example project

```json
{"version":1,"kind":"load","title":"Pool","prompt":"four servers","count":4,"rate":6,"speed":3,"capacity":10,"offline":[2],"db":false,"duration":30,"technical":true,"enabled":true,"ttl":5,"query":"A","retry":true,"approval":true,"labels":{},"source":"Local"}
```

The kind selects web, load, queue, cache, rag or agent. Component types and descriptions live in library. Node IDs are zero-based array indexes. Label and position overrides use n followed by the ID, with n14 reserved for the optional pool database. Offline workers use one-based IDs. Coordinates are SVG units. The compiler derives directed edges and equal-duration tuples of node ID, title and explanation. Playback supports inspection, seeking and parameter changes. Arbitrary scripts and custom event graphs are unsupported. Version mismatches fail validation.

## Optional v1 connection changes

Legacy imports default to an empty connections array. Up to 40 changes may be recorded, with at most one change per ordered pair. Each endpoint must name an existing distinct node. Only default links can be removed, and only absent links can be added. Reconnecting a default link clears its removal. Removing a custom link clears its addition.

```json
{"connections":[
  {"action":"remove","from":"n1","to":"n2"},
  {"action":"add","from":"n3","to":"n0","label":"Response","start":25,"end":80}
]}
```

The example is a fragment for a pool of at least two workers. A transfer label contains 1–24 trimmed characters. Start and end are integer percentages of the whole timeline with 0 ≤ start < end ≤ 100. Changing duration scales the window. Changing worker count or removing the database prunes only edits whose endpoints disappear. Undo restores the previous state.

## Version 2 workflow format

flowShape in flow.ts defines the strict Zod shape used for structured output. flowSchema adds reference checks. validate applies geometry constraints. projects.ts selects this validator for version 2 and preserves version 1 parsing for legacy projects. The new version models a separate capability and does not migrate existing simulations.

A Flow stores version, title, domain, prompt, source, mode, depth, theme, direction, objective, assumption, synthetic example, summary and scenes. A scene stores its ID, title, narration, duration in seconds, action, annotation, data label, targets, optional binary choice and optional path condition. A target contains its own stable ID, label, registered type and nullable SVG position. Each target is local to its scene and receives an event by construction. The schema accepts 2–32 scenes, 1–4 targets per scene, 40 targets overall and 1–45 seconds per scene. The timeline uses half-open intervals with the final endpoint clamped to the last scene.

A choice is an object with distinct yes and no labels. A conditional scene has a gate ID and path of yes or no. The gate must precede the contiguous group of its outcomes. Both paths require a scene. Nested decisions are rejected. Square-bracket references in authored narration must identify a local target. The compiler derives directed edges, dependencies and state changes from the chosen route. The checked-in registry supplies category, visual, state vocabulary, ports, actions, editable fields, description, accessibility and related model metadata.

Generate a complete importable example on Node 24.

```sh
node --input-type=module -e "import {compose} from './compose.ts'; console.log(JSON.stringify(compose('Client -> API -> Database'),null,2))"
```
