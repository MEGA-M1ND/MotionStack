import { inspect, type Beat, type Story, type Job } from "./story.ts";
export type Film = {
  aspect: "landscape" | "portrait" | "square";
  seconds: number;
  captions: boolean;
  cards: boolean;
  format: "mp4" | "webm";
  camera: boolean;
};
export const sizes = {
  landscape: [1920, 1080],
  portrait: [1080, 1920],
  square: [1080, 1080],
};
export function cues(p: Story, b: Beat[], f: Film) {
  const pad = f.cards ? f.seconds * 0.08 : 0,
    scale = (f.seconds - pad * 2) / b.at(-1)!.end;
  return b.map((x) => ({
    start: pad + x.start * scale,
    end: pad + x.end * scale,
    text: x.step.lines[p.audience],
  }));
}
export function subtitles(p: Story, b: Beat[], f: Film) {
  const stamp = (s: number) =>
    new Date(Math.round(s * 1000))
      .toISOString()
      .slice(11, 23)
      .replace(".", ",");
  return cues(p, b, f)
    .map((c, i) =>
      [i + 1, stamp(c.start) + " --> " + stamp(c.end), c.text, ""].join("\n"),
    )
    .join("\n");
}
const ink = "#f3f7ff",
  mint = "#68f1cd",
  blue = "#75abff",
  amber = "#ffbc73",
  muted = "#a7bada";
export function draw(
  c: CanvasRenderingContext2D,
  p: Story,
  b: Beat[],
  t: number,
  f: Film,
  reduced = false,
) {
  const [w, h] = sizes[f.aspect],
    mid = w / 2,
    tall = h > w,
    wide = w > h;
  const pad = f.cards ? f.seconds * 0.08 : 0,
    total = b.at(-1)!.end,
    time = Math.max(
      0,
      Math.min(total, ((t - pad) * total) / (f.seconds - 2 * pad)),
    );
  const { active: a } = inspect(p, b, time),
    i = b.indexOf(a),
    s = a.step,
    shot = s.shot,
    part = reduced ? 1 : (time - a.start) / (a.end - a.start),
    ease = (u: number) =>
      0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u))),
    move = ease(shot === "slow" ? part : part * 1.6),
    accent = a.yes ? mint : amber;
  const gradient = c.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, "#152950");
  gradient.addColorStop(0.54, "#0c1834");
  gradient.addColorStop(1, "#10102a");
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  function box(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    r = 0,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, width, height, r);
    c.fill();
  }
  function line(
    x: number,
    y: number,
    X: number,
    Y: number,
    color: string,
    size = 3,
  ) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke();
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
  }
  function label(
    str: string,
    x: number,
    y: number,
    font: number,
    color = ink,
    width = w - 120,
    bold = true,
    align: CanvasTextAlign = "center",
  ) {
    c.font = (bold ? "bold " : "") + font + "px DejaVu Sans, sans-serif";
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, x, y, width);
  }
  function wrap(
    str: string,
    y: number,
    size: number,
    width: number,
    lines: number,
  ) {
    let out: string[] = [];
    do {
      c.font = size + "px DejaVu Sans, sans-serif";
      out = [""];
      for (const word of str.split(/\s+/)) {
        let row = out.at(-1)!;
        if (row && c.measureText(row + " " + word).width > width)
          out.push(word);
        else out[out.length - 1] = (row + " " + word).trim();
      }
      if (out.length <= lines) break;
      size -= 2;
    } while (size > 18);
    out.forEach((l, j) =>
      label(
        l,
        mid,
        y + (j - (out.length - 1) / 2) * size * 1.32,
        size,
        ink,
        width,
        false,
      ),
    );
  }
  function poly(color: string, ...v: number[]) {
    c.beginPath();
    for (let n = 0; n < v.length; n += 2) c.lineTo(v[n], v[n + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function tile(job: Job, x: number, y: number, scale: number, color: string) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    function slab(
      Y: number,
      r: number,
      d: number,
      top: string,
      left: string,
      right: string,
    ) {
      const k = r * 0.48;
      poly(left, -r, Y, 0, Y + k, 0, Y + k + d, -r, Y + d);
      poly(right, 0, Y + k, r, Y, r, Y + d, 0, Y + k + d);
      poly(top, -r, Y, 0, Y - k, r, Y, 0, Y + k);
      line(-r, Y, 0, Y + k, "#ffffff77", 2);
      line(0, Y + k, r, Y, "#ffffff55", 2);
    }
    slab(38, 145, 26, "#263c68", "#18294a", "#091433");
    slab(28, 145, 6, color, color, color);
    slab(14, 145, 14, "#3c5684", "#344978", "#213867");
    const dark = "#162546";
    switch (job.role) {
      case "store":
        slab(-65, 92, 89, ink, "#dde6fd", "#9bb7ea");
        slab(-76, 106, 16, color, "#3e61c4", "#29448e");
        for (let k = 0; k < 5; k++) {
          const X = -90 + k * 18,
            Y = -63 + k * 8.64;
          poly(
            k % 2 ? ink : color,
            X,
            Y,
            X + 18,
            Y + 8.64,
            X + 18,
            Y + 32,
            X,
            Y + 23,
          );
        }
        poly(dark, -64, -6, -28, 11, -28, 50, -64, 33);
        break;
      case "person":
        for (const u of [-1, 1]) {
          dot(u * 60, -12, 31, "#5776bf");
          dot(u * 60, -62, 21, blue);
        }
        box(-49, -36, 98, 78, color, 34);
        dot(0, -79, 38, ink);
        break;
      case "vehicle":
        slab(-63, 85, 76, color, "#5784da", "#35538d");
        c.translate(64, 23);
        slab(-36, 45, 49, ink, "#7399c9", "#adcfff");
        c.translate(-64, -23);
        for (const X of [-51, 15, 78]) {
          dot(X, X === 78 ? 41 : 25 + X * 0.48, 22, dark);
          dot(X, X === 78 ? 41 : 25 + X * 0.48, 10, ink);
        }
        break;
      case "service":
        for (let k = 0; k < 3; k++) {
          slab(
            -5 - 44 * k,
            89,
            32,
            k === 2 ? color : "#7c9eeb",
            "#5179ca",
            "#284c9c",
          );
          dot(-65, 26 - 44 * k, 5, mint);
          dot(-50, 33 - 44 * k, 5, ink);
        }
        break;
      default:
        c.transform(1, 0.32, 0, 1, 0, -34);
        box(-84, -67, 168, 131, "#486bad", 13);
        box(-78, -73, 168, 131, ink, 13);
        box(-66, -61, 144, 107, job.role === "document" ? color : dark, 7);
        if (job.role === "message") {
          line(-60, -51, 6, 2, color, 7);
          line(6, 2, 72, -51, color, 7);
        } else if (job.role === "code") label("</>", 5, -7, 49, color);
        else if (job.role === "payment") {
          box(-66, -41, 144, 22, color);
          box(-48, 3, 28, 20, amber, 5);
          box(0, 13, 56, 5, ink);
        } else
          for (let k = 0; k < 3; k++)
            box(-45, -39 + k * 25, k === 2 ? 53 : 97, 7, dark);
    }
    c.restore();
  }
  const card = t < pad || t > f.seconds - pad;
  if (card) {
    label(
      t < pad
        ? "MOTIONSTACK   /   FIELD GUIDE"
        : "OUTCOME   /   " + p.object.id,
      mid,
      h * 0.28,
      32,
      mint,
    );
    label(t < pad ? p.title : b.at(-1)!.step.state, mid, h * 0.44, 74);
    wrap(
      t < pad ? p.objective : b.at(-1)!.step.lines[p.audience],
      h * 0.63,
      40,
      w * 0.8,
      5,
    );
    return;
  }
  const base = tall ? h * 0.45 : h * 0.48;
  for (let x = -h; x < w + h; x += 88) {
    line(x, base - 218, x + 872, base + 218, "#81a5fc0d", 2);
    line(x, base + 218, x + 872, base - 218, "#81a5fc0d", 2);
  }
  label(
    p.object.name.toUpperCase() + "   /   " + p.object.id,
    62,
    66,
    29,
    accent,
    w * 0.52,
    true,
    "left",
  );
  label(
    String(i + 1).padStart(2, "0") + "   /   " + b.length,
    w - 62,
    66,
    29,
    muted,
    w * 0.32,
    true,
    "right",
  );
  label(
    s.jobs.map((j) => j.label).join("   +   "),
    mid,
    tall ? 238 : 158,
    wide ? 63 : 50,
  );
  label(
    s.question ? s.question + "   ·   " + (a.yes ? "Yes" : "No") : s.group,
    mid,
    tall ? 325 : 222,
    30,
    muted,
  );
  c.save();
  if (f.camera && !reduced) {
    const z =
      1 +
      (shot === "zoom" || shot === "detail"
        ? 0.13
        : shot === "establish" || shot === "reveal"
          ? 0.07
          : 0.025) *
        (move - 1);
    c.translate(
      mid + (shot === "pan" || shot === "follow" ? (move - 0.5) * 100 : 0),
      base,
    );
    c.scale(z, z);
    c.translate(-mid, -base);
  }
  if (shot === "overview" || shot === "progress") {
    const list = b.slice(0, i + 1).flatMap((q) => q.step.jobs),
      cols = Math.min(list.length, wide ? 6 : tall ? 3 : 4),
      rows = Math.ceil(list.length / cols),
      dx = (w - 100) / cols,
      dy = Math.min(tall ? 250 : 202, (tall ? 820 : 418) / rows);
    list.forEach((j, k) => {
      const rowSize = Math.min(cols, list.length - Math.floor(k / cols) * cols),
        x = 50 + dx * ((k % cols) + 0.5 + (cols - rowSize) / 2),
        y = base + (Math.floor(k / cols) - (rows - 1) / 2) * dy;
      tile(
        j,
        x,
        y - 12,
        Math.min(dx / 320, dy / 335),
        s.jobs.includes(j) ? accent : blue,
      );
      label(
        j.label,
        x,
        y + dy * 0.36,
        Math.min(31, dy * 0.17),
        s.jobs.includes(j) ? accent : ink,
        dx - 34,
      );
    });
  } else {
    const prev =
        b[i - 1]?.step.jobs.filter((j) => a.inputs.includes(j.id)) ?? [],
      single =
        !prev.length ||
        ["detail", "establish", "reveal", "zoom", "compare"].includes(shot),
      x = single ? mid : w * 0.25,
      X = single ? mid : w * 0.72;
    const place = (jobs: Job[], left: boolean) =>
      jobs.map((j, k) => {
        const amount = jobs.length,
          dy = Math.min(tall ? 265 : 210, (tall ? 895 : 436) / amount),
          y = base + (k - (amount - 1) / 2) * dy;
        return {
          j,
          x:
            (left ? x : X) +
            (single ? ((k - (amount - 1) / 2) * w) / amount : 0),
          y: single ? base : y,
          scale: single
            ? Math.min(1.44, w / amount / 340)
            : amount === 1
              ? wide
                ? 1.17
                : 0.96
              : dy / 340,
        };
      });
    const from = single ? [] : place(prev, true),
      to = place(s.jobs, false);
    for (const u of from)
      for (const v of to) {
        line(u.x, u.y, v.x, v.y, "#416290", 6);
        const progress = shot === "focus" ? ease(part * 3) : move;
        const px = u.x + (v.x - u.x) * progress,
          py = u.y + (v.y - u.y) * progress;
        line(u.x, u.y, px, py, accent, 5);
        dot(px, py, 29, accent + "33");
        dot(px, py, 14, accent);
        dot(px, py, 6, ink);
      }
    for (const v of [...from, ...to]) {
      const current = to.includes(v),
        color = current ? accent : blue;
      const lift = current && !reduced ? (1 - ease(part * 4)) * 35 : 0;
      tile(v.j, v.x, v.y + lift, v.scale, color);
      const event = a.events.find((e) => e.job === v.j && e.end > time);
      const latest = a.events
        .filter((e) => e.job === v.j && e.end <= time)
        .at(-1);
      const status = current
        ? (!event && latest
            ? latest.result + " · "
            : latest
              ? "Retry · "
              : "") + v.j.label
        : v.j.label;
      label(
        status,
        v.x,
        v.y + v.scale * 151 + lift,
        Math.min(33, 23 + v.scale * 7),
        color,
        single ? w / s.jobs.length - 40 : w * 0.4,
      );
    }
  }
  c.restore();
  if (shot === "branch" && s.question) {
    const key = s.jobs[0].id;
    for (const yes of [true, false]) {
      const target = p.steps.find(
        (row) =>
          row.when.some((g) => g.decision === key && g.yes === yes) &&
          row.when.every(
            (g) =>
              g.decision === key ||
              b.some(
                (beat) =>
                  beat.step.jobs[0].id === g.decision && beat.yes === g.yes,
              ),
          ),
      );
      label(
        (yes ? "Yes" : "No") +
          "   /   " +
          (target?.jobs[0].label ?? "Continue"),
        w * (yes ? 0.26 : 0.74),
        h * 0.75,
        wide ? 31 : 25,
        yes === a.yes ? accent : muted,
        w * 0.43,
      );
    }
  } else if (shot === "compare") {
    label(a.before, mid * 0.55, h * 0.75, 32, muted, w * 0.41);
    label("→", mid, h * 0.75, 36);
    label(s.state, mid * 1.45, h * 0.75, 32, accent, w * 0.41);
  } else
    label(
      a.before + "    →    " + s.state,
      mid,
      tall ? h * 0.743 : h * 0.75,
      wide ? 36 : 30,
      accent,
    );
  if (f.captions)
    wrap(
      s.lines[p.audience],
      tall ? h * 0.863 : h * 0.874,
      wide ? 39 : 34,
      w * 0.88,
      tall ? 6 : 4,
    );
  box(0, h - 10, w, 10, "#263857");
  box(0, h - 10, (w * time) / total, 10, accent);
}
