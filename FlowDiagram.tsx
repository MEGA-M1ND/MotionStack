import { Hardware } from "./diagram.tsx";
import {
  frame,
  layout,
  registry,
  included,
  type Flow,
  type Choices,
} from "./flow.ts";
import {
  User,
  Database,
  Network,
  Boxes,
  Bot,
  CheckCircle,
  Diamond,
  FileText,
} from "lucide-react";

export function FlowDiagram({
  p,
  t,
  choices,
  select,
  move,
}: {
  p: Flow;
  t: number;
  choices: Choices;
  select: (id: string) => void;
  move?: (id: string, x: number, y: number) => void;
}) {
  const { active, progress: f, states, track } = frame(p, t, choices);
  const { coords, height } = layout(p);
  const iso = p.theme === "Premium isometric";
  const focus = active.scene.action === "focus";
  const center = coords.get(active.scene.targets[0].id)!;
  const zoom = focus ? 1 + 0.35 * Math.sin(Math.PI * f) : 1;
  const edges = p.scenes.flatMap((s, i) => {
    const previous = p.scenes
      .slice(0, i)
      .reverse()
      .find(
        (x) =>
          !x.condition ||
          (x.condition.gate === s.condition?.gate &&
            x.condition.path === s.condition?.path),
      );
    const sources = s.condition
      ? previous
      : track.find((e) => e.scene.id === s.id)?.dependencies.length
        ? track[track.findIndex((e) => e.scene.id === s.id) - 1].scene
        : previous;
    return (sources?.targets ?? []).flatMap((a) =>
      s.targets.map((b) => ({ a, b, s })),
    );
  });
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      id="diagram"
      viewBox={"0 0 1100 " + height}
      style={{
        width: "100%",
        display: "block",
        fontFamily: "Inter Variable,Arial,sans-serif",
        color: "var(--ink,#19253b)",
      }}
    >
      <g
        transform={`translate(${center.x} ${center.y}) scale(${zoom}) translate(${-center.x} ${-center.y})`}
      >
        {edges.map(({ a, b, s }) => {
          const A = coords.get(a.id)!,
            B = coords.get(b.id)!;
          const current = s.id === active.scene.id,
            alt = !included(s, choices);
          const failure =
            s.condition?.path === "no" || ["fail", "reject"].includes(s.action);
          const color = failure
            ? "#e16b57"
            : s.action === "response" || s.action === "approve"
              ? "#0caa84"
              : "#5275f5";
          const dx = B.x - A.x,
            dy = B.y - A.y;
          const around = Math.abs(dx) > 310 && Math.abs(dy) < 80;
          const vertical = Math.abs(dy) > 150;
          const mx = around
            ? 0
            : vertical && Math.abs(dx) < 50
              ? A.x > 550
                ? 91
                : -91
              : 0;
          const my = around ? -83 : 0;
          const x = (u: number) => A.x + dx * u + mx * 4 * u * (1 - u),
            y = (u: number) => A.y + dy * u + my * 4 * u * (1 - u);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          if (
            states[a.id] === "hidden" ||
            states[b.id] === "hidden" ||
            states[b.id] === "disconnected"
          )
            return null;
          const packet = s.action === "retry" ? (f * 2) % 1 : f;
          return (
            <g key={a.id + b.id} opacity={alt ? 0.5 : 1}>
              <path
                d={`M${A.x} ${A.y} Q${x(0.5) + mx} ${y(0.5) + my} ${B.x} ${B.y}`}
                stroke={current || alt ? color : "#9baecb"}
                strokeWidth={current ? 3 : 2}
                strokeDasharray={
                  alt || s.action === "retry" ? "6 6" : undefined
                }
                fill="none"
                pathLength={1}
                style={
                  current && s.action === "connect"
                    ? { strokeDasharray: 1, strokeDashoffset: 1 - f }
                    : {}
                }
              />
              <path
                d="M-6 -5 L3 0 -6 5"
                transform={`translate(${x(0.5)} ${y(0.5)}) rotate(${angle})`}
                stroke={color}
                fill="none"
                strokeWidth={3}
              />
              {current &&
                !["wait", "disconnect", "dim", "disappear"].includes(
                  s.action,
                ) && (
                  <g transform={`translate(${x(packet)} ${y(packet)})`}>
                    <circle r="16" fill={color} opacity=".17" />
                    <circle r="7" fill={color} stroke="white" strokeWidth="2" />
                    {f > 0.26 && f < 0.74 && (
                      <text
                        y="-20"
                        fontWeight="650"
                        fontSize="13"
                        fill={color}
                        stroke="var(--paper,white)"
                        strokeWidth="4"
                        paintOrder="stroke"
                        textAnchor="middle"
                      >
                        {s.data.slice(0, 21)}
                      </text>
                    )}
                  </g>
                )}
            </g>
          );
        })}
        {p.scenes.flatMap((s, i) =>
          s.targets.map((n) => {
            const { x, y } = coords.get(n.id)!,
              r = registry[n.type];
            const live = active.scene.id === s.id;
            const status = states[n.id];
            const faded = !included(s, choices);
            const Icon =
              {
                Actors: User,
                Applications: Boxes,
                Data: Database,
                Infrastructure: Network,
                Business: CheckCircle,
                AI: Bot,
                Generic: FileText,
              }[r.category as "Actors"] ?? Diamond;
            const color =
              s.condition?.path === "no" ||
              ["failed", "rejected"].includes(status)
                ? "#dd6455"
                : live
                  ? "#4066f6"
                  : status === "completed" || status === "approved"
                    ? "#07987f"
                    : "#8293ae";
            const size =
              live && s.action === "pulse"
                ? 1 + 0.12 * Math.sin(f * 4 * Math.PI)
                : live && s.action === "appear"
                  ? 0.75 + 0.25 * f
                  : 1;
            const label =
              n.label.length > 25 ? n.label.slice(0, 24) + "…" : n.label;
            const opacity =
              status === "hidden"
                ? 0
                : faded
                  ? 0.48
                  : live && s.action === "dim"
                    ? 0.45
                    : live && s.action === "disappear"
                      ? 1 - f
                      : 1;
            return (
              <g
                key={n.id}
                transform={`translate(${x} ${y})`}
                opacity={opacity}
                role="button"
                data-component={n.id}
                aria-label={n.label + " · " + r.aria}
                tabIndex={0}
                style={{ cursor: move ? "grab" : "pointer" }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") select(s.id);
                }}
                onPointerDown={(e) => {
                  if (move && e.pointerType === "mouse") {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    e.currentTarget.dataset.start = e.clientX + "," + e.clientY;
                  }
                }}
                onPointerUp={(e) => {
                  const el = e.currentTarget;
                  if (
                    !move ||
                    !el.hasPointerCapture(e.pointerId) ||
                    !el.dataset.start
                  )
                    return;
                  const [a, b] = el.dataset.start.split(",").map(Number);
                  if (Math.hypot(e.clientX - a, e.clientY - b) < 5) return;
                  const pos = new DOMPoint(
                    e.clientX,
                    e.clientY,
                  ).matrixTransform(
                    el.parentElement!.closest("svg")!.getScreenCTM()!.inverse(),
                  );
                  move(n.id, Math.round(pos.x), Math.round(pos.y));
                }}
                onClick={() => select(s.id)}
              >
                <title>
                  {n.label} · {status ?? "Alternate path"} · {r.description}
                </title>
                {live && (
                  <rect
                    x="-112"
                    y="-82"
                    width="224"
                    height="178"
                    rx="22"
                    fill={color}
                    fillOpacity=".07"
                    stroke={color}
                    strokeWidth={s.action === "highlight" ? 4 : 1.5}
                  />
                )}
                <g
                  transform={`translate(${live && s.action === "move" ? 25 * (f - 1) : 0} -14) scale(${size})`}
                >
                  {iso ? (
                    <Hardware role={r.visual} />
                  ) : (
                    <>
                      <circle
                        r="43"
                        fill="var(--paper,white)"
                        strokeWidth="2"
                        stroke={color}
                      />
                      <Icon size={39} x={-19.5} y={-19.5} color={color} />
                    </>
                  )}
                </g>
                <text
                  textAnchor="middle"
                  y="54"
                  fontSize={label.length > 19 ? 14 : 17}
                  fontWeight="650"
                  fill="currentColor"
                >
                  {label}
                </text>
                <text
                  textAnchor="middle"
                  y="78"
                  fontSize="13"
                  fill={color}
                  fontWeight="600"
                >
                  {String(i + 1).padStart(2, "0")} ·{" "}
                  {faded
                    ? "Alternative"
                    : live && s.action === "counter"
                      ? Math.floor(100 * f) + "%"
                      : status}
                  {s.choice ? " · Choice" : ""}
                </text>
              </g>
            );
          }),
        )}
      </g>
    </svg>
  );
}
