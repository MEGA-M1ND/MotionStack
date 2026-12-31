import { createCanvas } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { z } from "zod";
import { schedule, validateStory } from "./story.ts";
import { draw, sizes } from "./cinema.ts";
const settings = z.strictObject({
  format: z.enum(["mp4", "webm"]),
  aspect: z.enum(["portrait", "landscape", "square"]),
  seconds: z.number().int().min(5).max(180),
  cards: z.boolean(),
  camera: z.boolean(),
  captions: z.boolean(),
});
export async function film(raw, options, signal) {
  const p = validateStory(raw),
    f = settings.parse(options),
    b = schedule(p),
    [w, h] = sizes[f.aspect],
    canvas = createCanvas(w, h),
    ctx = canvas.getContext("2d");
  const dir = await mkdtemp(tmpdir() + "/motion-"),
    out = dir + "/film." + f.format;
  const args =
    f.format === "mp4"
      ? [
          "-c:v",
          "libx264",
          "-preset",
          "ultrafast",
          "-crf",
          "18",
          "-movflags",
          "+faststart",
        ]
      : [
          "-c:v",
          "libvpx-vp9",
          "-deadline",
          "realtime",
          "-cpu-used",
          "8",
          "-row-mt",
          "1",
          "-b:v",
          "4M",
        ];
  const proc = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-s",
      w + "x" + h,
      "-r",
      "30",
      "-i",
      "pipe:0",
      "-an",
      "-threads",
      "3",
      ...args,
      "-pix_fmt",
      "yuv420p",
      out,
    ],
    { stdio: ["pipe", "ignore", "inherit"], signal, timeout: 360000 },
  );
  const finished = once(proc, "close").catch(() => [-1]);
  proc.stdin.on("error", () => {});
  try {
    for (let k = 0; k < f.seconds * 30; k++) {
      signal?.throwIfAborted();
      draw(ctx, p, b, k / 30, f);
      if (proc.stdin.destroyed) throw Error("Encoder unavailable");
      if (!proc.stdin.write(canvas.data()))
        await once(proc.stdin, "drain", { signal: AbortSignal.timeout(15000) });
    }
    proc.stdin.end();
    if ((await finished)[0] !== 0) throw Error("Encoding failed");
    return await readFile(out);
  } finally {
    proc.kill();
    await rm(dir, { recursive: true, force: true });
  }
}
