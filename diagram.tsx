import { useMemo } from "react";
import { compile, type Project } from "./engine.ts";
import {
  Globe,
  ArrowLeftRight,
  CreditCard,
  Package,
  BrainCircuit,
  Boxes,
  Search,
  FileText,
  Bot,
  Check,
  Layers,
  Users,
  MessagesSquare,
} from "lucide-react";
export function Hardware({ role: r }: { role: string }) {
  const blue = ["Browser", "Clients", "Producer", "Question", "Goal"].includes(
    r,
  );
  const color = blue
    ? "#406dfa"
    : /DNS|Queue|Tokens|Planner/.test(r)
      ? "#8657ea"
      : /Database|Answer|Result/.test(r)
        ? "#0ca88a"
        : /CDN|Cache|Context|Review/.test(r)
          ? "#ec9133"
          : "#4376ed";
  const Icon =
    r === "Payment"
      ? CreditCard
      : r === "Task"
        ? Package
        : blue
          ? r === "Clients"
            ? Users
            : Globe
          : r === "Balancer"
            ? ArrowLeftRight
            : r === "Tool"
              ? Bot
              : r === "Queue"
                ? MessagesSquare
                : r === "Context"
                  ? FileText
                  : r === "Result"
                    ? Check
                    : r === "Tokens"
                      ? Search
                      : r === "Planner"
                        ? BrainCircuit
                        : r === "Index"
                          ? Layers
                          : r === "CDN"
                            ? Boxes
                            : Globe;
  const rack = r === "Server",
    db = r === "Database";
  return (
    <g strokeLinejoin="round">
      <ellipse cy="40" rx="50" ry="12" fill="#526699" opacity=".11" />
      {db ? (
        [16, -2, -20].map((y) => (
          <g
            key={y}
            transform={"translate(0 " + y + ")"}
            stroke="#087968"
            strokeWidth="1.4"
          >
            <path fill="#29c4a6" d="M-33 0v17a33 12 0 0 0 66 0V0" />
            <path fill="#058471" stroke="none" d="M8 10v18q25-2 25-12V0Z" />
            <ellipse rx="33" ry="12" fill="#99f5d7" />
            <circle cx="-18" cy="17" r="2" fill="white" stroke="none" />
          </g>
        ))
      ) : blue ? (
        <g stroke="#254792" strokeWidth="1.6">
          <path fill="#acc6ff" d="M-44 16L-13 1 51 26 20 43-44 22Z" />
          <path fill="#e4edff" d="M-44 16L-13 0 51 25 20 39Z" />
          <path fill="#6c92ec" d="M-30 16L-13 7 29 23 12 31Z" />
          <g transform="matrix(1 .36 0 1 -21 -51)">
            <rect width="71" height="55" rx="5" fill="#8aabff" />
            <rect x="-4" y="3" width="71" height="55" rx="5" fill="#273f73" />
            <rect x="0" y="7" width="63" height="46" rx="2" fill={color} />
            <Icon x="15" y="14" size="33" color="white" />
          </g>
        </g>
      ) : (
        <>
          {(rack ? [19, 0, -19] : [15, 0]).map((y, i) => (
            <g
              key={y}
              transform={"translate(0 " + y + ")"}
              stroke={rack ? "#516387" : color}
              strokeWidth="1.4"
            >
              <path
                d="M-43 0L0 20 43 0V14L0 34-43 14Z"
                fill={rack ? "#ced9ed" : color}
              />
              <path d="M0 20 43 0V14L0 34Z" fill="#17295c" opacity=".42" />
              <path
                d="M-43 0 0-20 43 0 0 20Z"
                fill={rack ? "#f3f7ff" : "white"}
              />
              <path
                d="M-35 10l18 8"
                stroke={rack ? "#4b5875" : "white"}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="32" cy="12" r="2.7" stroke="none" fill="#72ffd6" />
              {!rack && i === 1 && (
                <Icon
                  color={color}
                  strokeWidth="2.4"
                  x="-18"
                  y="-18"
                  size="36"
                  transform="matrix(.85 .38 -.85 .38 0 0)"
                />
              )}
            </g>
          ))}
        </>
      )}
    </g>
  );
}
export function Diagram({
  p,
  t,
  target,
  select,
  selected,
  move,
}: {
  p: Project;
  t: number;
  target: number;
  select: (i: number) => void;
  selected: number;
  move?: (i: number, x: number, y: number) => void;
}) {
  const { nodes, edges, links, height, steps, order } = useMemo(
    () => compile(p),
    [p],
  );
  const current = Math.min(
    steps.length - 1,
    Math.floor((t / p.duration) * steps.length),
  );
  const step = order[current];
  return (
    <svg
      id="diagram"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={"0 0 1100 " + height}
      style={{
        fontFamily: "Inter Variable,Arial,sans-serif",
        color: "var(--ink,#18223c)",
      }}
    >
      {edges.map(([a, b], i) => {
        const { event, index } = links[i];
        const A = nodes[a],
          B = nodes[b],
          mid = (A.x + B.x) / 2;
        const arc = p.kind === "web" && index === 1;
        const vertical = Math.abs(A.x - B.x) < 130;
        const bow = vertical ? (A.x > 550 ? -115 : 115) : 0;
        const bend = event
          ? (A.y + B.y) / 2 +
            (A.y + B.y >= height ? -1 : 1) * Math.min(195, height * 0.42)
          : 0;
        const x1 = event
            ? vertical
              ? A.x + bow
              : A.x + (B.x - A.x) * 0.28
            : arc
              ? A.x
              : mid,
          x2 = event
            ? vertical
              ? B.x + bow
              : B.x + (A.x - B.x) * 0.28
            : arc
              ? B.x
              : mid;
        const y1 = event ? (vertical ? A.y : bend) : arc ? 25 : A.y,
          y2 = event ? (vertical ? B.y : bend) : arc ? 25 : B.y;
        const path = `M${A.x} ${A.y} C${x1} ${y1} ${x2} ${y2} ${B.x} ${B.y}`;
        const bez = (
          start: number,
          c1: number,
          c2: number,
          end: number,
          f: number,
        ) =>
          (1 - f) ** 3 * start +
          3 * (1 - f) ** 2 * f * c1 +
          3 * (1 - f) * f * f * c2 +
          f ** 3 * end;
        const px = (f: number) => bez(A.x, x1, x2, B.x, f),
          py = (f: number) => bez(A.y, y1, y2, B.y, f);
        const angle =
          (Math.atan2(py(0.51) - py(0.49), px(0.51) - px(0.49)) * 180) /
          Math.PI;
        // DNS lookup, connection, origin request, then the reverse response path.
        const route = [
          [],
          [],
          [],
          [0],
          [1],
          [1],
          [1],
          [1],
          [2],
          [3],
          [4],
          [4],
          p.edge ? [1] : [3, 2, 1],
          [],
        ][step];
        const reverse =
          p.kind === "web" &&
          (step >= 11 ||
            (step === 3 &&
              t % (p.duration / steps.length) >
                p.duration / (2 * steps.length)));
        const percent = (100 * t) / p.duration;
        const live = event
          ? percent >= event.start && percent <= event.end && !A.off && !B.off
          : (p.kind !== "web" || route.includes(index)) &&
            (!(p.kind === "load" || p.kind === "queue") ||
              links.some((c) => c.index === 0)) &&
            !A.off &&
            !B.off &&
            (!B.worker || target === b) &&
            (!A.worker || target === a) &&
            (p.kind !== "cache" || b === 1 || target === 2);
        const progress =
          p.kind === "web" && step >= 3
            ? ((((t * steps.length) / p.duration) % 1) * (step === 3 ? 2 : 1)) %
              1
            : (t * 0.65 + i * 0.27) % 1;
        const f = event
          ? Math.max(
              0,
              Math.min(1, (percent - event.start) / (event.end - event.start)),
            )
          : reverse
            ? 1 - progress
            : progress;
        const x = px(f),
          y = py(f);
        return (
          <g key={i} data-link={A.key + "-" + B.key} data-live={live}>
            <title>
              {A.label} → {B.label}
              {event && " · " + event.label}
            </title>
            <path
              d={path}
              stroke={
                event
                  ? live
                    ? "#9764ef"
                    : "#a293bb"
                  : live
                    ? "#477aff"
                    : p.kind === "web"
                      ? "#93adfa"
                      : "#9daac0"
              }
              strokeWidth="2"
              strokeDasharray={event ? "" : "6 5"}
              fill="none"
            />
            <path
              d="M-5 -4 L4 0 -5 4"
              transform={`translate(${px(0.5)} ${py(0.5)}) rotate(${angle + (reverse && !event ? 180 : 0)})`}
              stroke={event ? "#9764ef" : live ? "#477aff" : "#9daac0"}
              strokeWidth="2"
              fill="none"
            />
            {event && (
              <text
                textAnchor="middle"
                x={px(0.5)}
                y={py(0.5) - 10}
                fontSize="13"
                fontWeight="600"
                fill="currentColor"
              >
                {event.label}
              </text>
            )}
            {live && (
              <g>
                <circle cx={x} cy={y} r="11" fill="#477aff" opacity=".18" />
                <circle
                  cx={x}
                  cy={y}
                  r="6"
                  fill="#4576ff"
                  stroke="white"
                  strokeWidth="2"
                />
              </g>
            )}
          </g>
        );
      })}
      {nodes.map((n) => (
        <g
          key={n.id}
          role="button"
          tabIndex={0}
          aria-label={n.label + (n.worker ? " " + (n.id - 1) : "")}
          onKeyDown={(e) => {
            if (e.key === "Enter") select(n.id);
          }}
          onPointerDown={(e) => {
            if (move && e.pointerType === "mouse") {
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.dataset.start = e.clientX + "," + e.clientY;
            }
          }}
          onPointerMove={(e) => {
            if (
              e.currentTarget.hasPointerCapture(e.pointerId) &&
              move &&
              e.buttons === 1
            ) {
              const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                e.currentTarget.ownerSVGElement!.getScreenCTM()!.inverse(),
              );
              e.currentTarget.style.translate =
                point.x - n.x + "px " + (point.y - n.y) + "px";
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
            el.style.translate = "";
            const [x, y] = el.dataset.start.split(",").map(Number);
            if (Math.hypot(x - e.clientX, y - e.clientY) < 6) return;
            const end = new DOMPoint(e.clientX, e.clientY).matrixTransform(
              el.ownerSVGElement!.getScreenCTM()!.inverse(),
            );
            move(n.id, Math.round(end.x), Math.round(end.y));
          }}
          onClick={() => select(n.id)}
          transform={`translate(${n.x} ${n.y - 9})`}
          style={{ cursor: "pointer" }}
          opacity={n.off ? 0.43 : 1}
        >
          {(selected === n.id || steps[current][0] === n.id) && (
            <rect
              x="-68"
              y="-60"
              width="136"
              height="124"
              rx="24"
              fill="#5683ff"
              fillOpacity=".09"
              stroke="#769afa"
              strokeDasharray="4 4"
            />
          )}
          <Hardware role={n.role} />
          <text
            textAnchor="middle"
            y={n.worker ? 69 : 88}
            fill="currentColor"
            fontWeight="600"
            fontSize={n.label.length > 16 ? 11 : 16}
          >
            {n.label}
            {n.worker ? " " + (n.id - 1) : ""}
            {n.unwired ? " · Unlinked" : n.off ? " · Off" : ""}
          </text>
        </g>
      ))}
    </svg>
  );
}
