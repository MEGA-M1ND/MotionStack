import { createCanvas } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { draw, sizes } from "./cinema.ts";
import { localStory } from "./stories.ts";
import { schedule, editStory, validateStory } from "./story.ts";
const scope = process.argv[2];
if (scope && !["local", "live", "live-smoke"].includes(scope))
  throw Error("Expected local, live or live-smoke");
const cases = scope
  ? JSON.parse(
      readFileSync("evaluation/v31/" + scope + ".json", "utf8"),
    ).rows.filter((r) => r.project)
  : JSON.parse(readFileSync("evaluation/v3/holdout.json", "utf8"));
const output = [];
for (const [aspect, [width, height]] of Object.entries(sizes)) {
  const c = createCanvas(width, height).getContext("2d");
  let boxes = [];
  const measured = new Proxy(c, {
    get(o, k) {
      if (k === "fillText")
        return (text, x, y, max) => {
          const m = o.getTransform(),
            font = Number(o.font.match(/([.\d]+)px/)[1]),
            w = Math.min(o.measureText(text).width, max),
            left =
              x -
              (o.textAlign === "center"
                ? w / 2
                : o.textAlign === "right"
                  ? w
                  : 0);
          const corners = [left, left + w].flatMap((u) =>
            [y - font / 2, y + font / 2].map((v) => [
              u * m.a + v * m.c + m.e,
              u * m.b + v * m.d + m.f,
            ]),
          );
          const bx = corners.map((p) => p[0]),
            by = corners.map((p) => p[1]);
          boxes.push({
            left: Math.min(...bx),
            right: Math.max(...bx),
            top: Math.min(...by),
            bottom: Math.max(...by),
            text,
          });
        };
      return typeof o[k] === "function" ? o[k].bind(o) : o[k];
    },
    set(o, k, v) {
      o[k] = v;
      return true;
    },
  });
  for (const [i, { prompt, edits }] of cases.entries()) {
    let p;
    try {
      p = scope ? validateStory(cases[i].project) : localStory(prompt);
      for (const e of edits ?? []) p = editStory(p, e);
    } catch {
      continue;
    }
    const beats = schedule(p),
      issues = [];
    for (const b of beats) {
      boxes = [];
      draw(measured, p, beats, (b.start + b.end) / 2, {
        aspect,
        camera: true,
        captions: true,
        cards: false,
        seconds: beats.at(-1).end,
      });
      for (const [k, r] of boxes.entries()) {
        if (r.left < 0 || r.top < 0 || r.right > width || r.bottom > height)
          issues.push(["bounds", r.text]);
        for (const s of boxes.slice(k + 1))
          if (
            r.right > s.left &&
            r.left < s.right &&
            r.top < s.bottom &&
            r.bottom > s.top
          )
            issues.push([r.text, s.text]);
      }
    }
    output.push({
      i,
      id: cases[i].id,
      method: cases[i].method,
      aspect,
      frames: beats.length,
      issues,
    });
  }
}
writeFileSync(
  scope
    ? "evaluation/v31/" + scope + "-layout.json"
    : "evaluation/v3/layout.json",
  JSON.stringify(output, null, 2),
);
console.log(
  output.length,
  output.reduce((n, x) => n + x.frames, 0),
  output.filter((x) => x.issues.length).length,
  output.find((x) => x.issues.length),
);
