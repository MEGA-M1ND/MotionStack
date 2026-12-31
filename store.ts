import { created, measure } from "./diagnostic.ts";
import { parseProject, type AnyProject as Project } from "./projects.ts";
export type Revision = { p: Project; action: string; date: number };
// Do not let one damaged project break the library or silently overwrite it.
export function read(id: string): Revision[] {
  const raw = localStorage.getItem("ms:" + id);
  if (raw === null) return [];
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows) || !rows.length || rows.length > 50)
    throw Error("Invalid history");
  return rows.map((row) => {
    if (!row || !Number.isFinite(row.date) || typeof row.action !== "string")
      throw Error("Invalid revision");
    return { date: row.date, action: row.action, p: parseProject(row.p) };
  });
}
export function libraryIndex() {
  const projects: (Revision & { key: string })[] = [],
    damaged: string[] = [];
  for (const name of Object.keys(localStorage)) {
    if (!name.startsWith("ms:")) continue;
    const key = name.slice(3);
    try {
      const latest = read(key).at(-1);
      if (latest) projects.push({ ...latest, key });
    } catch {
      damaged.push(key);
    }
  }
  return { projects: projects.sort((a, b) => b.date - a.date), damaged };
}
export function save(id: string, p: Project, action: string) {
  const at = Date.now();
  const past = read(id);
  const next = [
    ...past,
    {
      p: parseProject(p),
      action,
      date: Math.max(Date.now(), (past.at(-1)?.date ?? 0) + 1),
    },
  ].slice(-50);
  localStorage.setItem("ms:" + id, JSON.stringify(next));
  if (past.length)
    measure(
      action === "Regenerate narration" ? "save generated narration" : "edit",
      Date.now() - at,
      id,
    );
  return next;
}
export function create(p: Project, action = "Generated") {
  const id = crypto.randomUUID();
  save(id, p, action);
  created(id, p, action);
  location.href = "/studio/" + id;
}
export function snapshot(p: Project) {
  return btoa(
    Array.from(new TextEncoder().encode(JSON.stringify(p)), (b) =>
      String.fromCharCode(b),
    ).join(""),
  );
}
export function decode() {
  return parseProject(
    JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(location.hash.slice(1)), (c) => c.charCodeAt(0)),
      ),
    ),
  );
}
export async function download(p: Project, format: string) {
  const at = Date.now();
  try {
    await saveFile(p, format);
    measure("export", Date.now() - at);
  } catch (e) {
    measure("failure", Date.now() - at);
    throw e;
  }
}
async function saveFile(p: Project, format: string) {
  const a = document.createElement("a");
  let blob = new Blob([JSON.stringify(p, null, 2)], {
    type: "application/json",
  });
  if (format !== "json") {
    const svg = document
      .querySelector("#diagram")!
      .cloneNode(true) as SVGSVGElement;
    svg.style.color = "#18223c";
    svg.setAttribute("width", String(svg.viewBox.baseVal.width));
    svg.setAttribute("height", String(svg.viewBox.baseVal.height));
    blob = new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    });
    if (format === "png") {
      const img = new Image();
      img.src = URL.createObjectURL(blob);
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 2200, canvas.height);
      ctx.drawImage(img, 0, 0, 2200, canvas.height);
      URL.revokeObjectURL(img.src);
      blob = await new Promise<Blob>((yes, no) =>
        canvas.toBlob((b) => (b ? yes(b) : no())),
      );
    }
  }
  a.download = p.title + "." + format;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
