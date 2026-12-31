import { makeNode, makeScene } from "./compose.ts";
import { validate, type Flow } from "./flow.ts";
export function nextId(p: Flow) {
  const keys = new Set(
    p.scenes.flatMap((s) => [s.id, ...s.targets.map((t) => t.id)]),
  );
  let i = 1;
  while (
    keys.has("edit" + i) ||
    [0, 1, 2, 3].some((j) => keys.has("edit" + i + "n" + j))
  )
    i++;
  return "edit" + i;
}
export function changeScene(
  p: Flow,
  id: string,
  op: "duplicate" | "delete" | "up" | "down" | "add",
  value = "New step",
) {
  const scenes = structuredClone(p.scenes),
    i = scenes.findIndex((x) => x.id === id);
  if (i < 0) throw Error("Select a scene");
  const current = scenes[i];
  if (op === "delete") scenes.splice(i, 1);
  else if (op === "up" || op === "down") {
    const dest = i + (op === "up" ? -1 : 1);
    if (!scenes[dest]) throw Error("Already at the edge");
    scenes.splice(dest, 0, ...scenes.splice(i, 1));
  } else {
    const key = nextId(p);
    const s =
      op === "duplicate" ? structuredClone(current) : makeScene(key, [value]);
    if (s.choice)
      throw Error("Duplicate a branch step instead of the decision.");
    s.condition = current.condition;
    s.id = key;
    s.targets.forEach((n, j) => {
      const id = key + "n" + j;
      s.narration = s.narration.replaceAll("[" + n.id + "]", "[" + id + "]");
      n.id = id;
      n.position = null;
    });
    scenes.splice(i + 1, 0, s);
  }
  return validate({ ...p, scenes });
}
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/^(?:the |a |an |issuing |processing )+/, "")
    .replace(/ (?:step|service)$/, "")
    .replace(/s$/, "")
    .trim();
const number = (s: string) =>
  /^\d+$/.test(s)
    ? +s
    : "zero one two three four five six seven eight nine ten eleven twelve"
        .split(" ")
        .indexOf(s.toLowerCase());
export function editFlow(original: Flow, input: string) {
  const p = structuredClone(original);
  const cmd = input.trim().replace(/[.!]$/, "");
  function find(name: string) {
    const key = norm(name);
    const all = p.scenes.flatMap((s, i) => s.targets.map((n) => ({ s, i, n })));
    const exact = all.filter(({ n }) => norm(n.label) === key);
    const matches = exact.length
      ? exact
      : all.filter(({ n }) => norm(n.label).includes(key));
    if (!key || matches.length !== 1)
      throw Error("Use one unambiguous component label.");
    return matches[0];
  }
  let m;
  if ((m = cmd.match(/^rename (.+?) to (.+)$/i))) {
    const { s, n } = find(m[1]);
    if (s.title === n.label) s.title = m[2];
    if (s.data === n.label) s.data = m[2];
    n.label = m[2];
  } else if ((m = cmd.match(/^extend scene (\w+) to (\w+) seconds?$/i))) {
    const s = p.scenes[number(m[1]) - 1];
    if (!s) throw Error("Scene number out of range");
    s.seconds = number(m[2]);
  } else if ((m = cmd.match(/^highlight (.+)$/i)))
    find(m[1]).s.action = "highlight";
  else if (/^change (the )?flow direction$/i.test(cmd))
    p.direction = p.direction === "horizontal" ? "vertical" : "horizontal";
  else if (/^(?:make|simplify).*beginner/i.test(cmd)) p.depth = "Beginner";
  else if ((m = cmd.match(/^remove (.+)$/i))) {
    const { s, n } = find(m[1]);
    if (s.targets.length === 1) return changeScene(p, s.id, "delete");
    s.targets = s.targets.filter((x) => x !== n);
    if (s.title === n.label) s.title = s.targets[0].label;
    if (s.targets.length === 1 && s.action === "parallel")
      s.action = "transfer";
  } else if ((m = cmd.match(/^add (?:a |an )?parallel (.+?)(?: event)?$/i))) {
    const s = p.scenes.at(-1)!;
    s.targets.push(makeNode(nextId(p), m[1]));
    s.action = "parallel";
  } else if ((m = cmd.match(/^show (?:a )?failure branch after (.+)$/i))) {
    const { s, i } = find(m[1]);
    if (s.choice || s.condition)
      throw Error("Choose a step outside an existing decision");
    s.choice = { yes: "Success", no: "Failure" };
    s.action = "branch";
    if (!p.scenes[i + 1])
      p.scenes.push(makeScene(nextId(p), ["Completion"], "complete"));
    for (const step of p.scenes.slice(i + 1)) {
      if (step.condition || step.choice)
        throw Error("Nested branches are not supported");
      step.condition = { gate: s.id, path: "yes" };
    }
    const failure = makeScene(nextId(p), [s.title + " failure"], "fail");
    failure.condition = { gate: s.id, path: "no" };
    p.scenes.push(failure);
  } else if (
    (m = cmd.match(/^(?:add|insert) (.+?) (before|after|between) (.+)$/i))
  ) {
    const [, name, where, rest] = m;
    const [left, right] = rest.split(/ and /i);
    const { s, i } = find(left);
    if (
      where.toLowerCase() === "between" &&
      (!right || find(right).i !== i + 1)
    )
      throw Error("Choose adjacent components");
    const newScene = makeScene(nextId(p), [name.replace(/ step$/i, "")]);
    newScene.condition = s.condition;
    p.scenes.splice(
      i + (where.toLowerCase() === "before" ? 0 : 1),
      0,
      newScene,
    );
  } else
    throw Error(
      "Try “Add approval before payment” or “Extend scene two to six seconds”.",
    );
  return validate(p);
}
