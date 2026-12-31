import { createCanvas } from "@napi-rs/canvas";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { starters, localStory } from "./stories.ts";
import { schedule } from "./story.ts";
import { draw, cues, subtitles, sizes } from "./cinema.ts";
for (const [i, aspect] of Object.keys(sizes).entries()) {
  const project = localStory(starters[i]),
    beats = schedule(project),
    [w, h] = sizes[aspect];
  const f = {
    aspect,
    seconds: i ? 54 : 60,
    camera: true,
    cards: true,
    captions: true,
  };
  const base = "pilot/videos/" + aspect,
    file = base + (i === 2 ? ".webm" : ".mp4");
  assert.equal(
    readFileSync(base + ".srt", "utf8"),
    subtitles(project, beats, f),
  );
  const canvas = createCanvas(w, h),
    c = canvas.getContext("2d");
  const samples = [
    1,
    ...cues(project, beats, f).map((x) => (x.start + x.end) / 2),
    f.seconds - 1,
  ];
  const errors = [];
  for (const t of samples) {
    const time = Math.floor(t * 30) / 30;
    draw(c, project, beats, time, f);
    const ref = canvas.data(),
      decoded = execFileSync(
        "ffmpeg",
        [
          "-v",
          "error",
          "-ss",
          time.toFixed(6),
          "-i",
          file,
          "-frames:v",
          "1",
          "-f",
          "rawvideo",
          "-pix_fmt",
          "rgba",
          "pipe:1",
        ],
        { maxBuffer: 10000000 },
      );
    assert.equal(decoded.length, ref.length);
    let err = 0;
    for (let n = 0; n < ref.length; n += 4)
      for (let ch = n; ch < n + 3; ch++) err += Math.abs(decoded[ch] - ref[ch]);
    errors.push(err / (3 * w * h));
  }
  console.log(
    aspect,
    errors.length,
    "frames, worst RGB channel mean absolute error",
    Math.max(...errors).toFixed(3),
  );
  assert(Math.max(...errors) < 6);
}
