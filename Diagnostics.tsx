import { useState, useEffect } from "react";
import { diagnostic, measure } from "./diagnostic.ts";
export function Diagnostics({ id }: { id: string }) {
  const [report, set] = useState(() => diagnostic(id));
  useEffect(() => {
    const update = () => set(diagnostic(id));
    window.addEventListener("measurement", update);
    const frame = requestAnimationFrame(() => {
      if (document.querySelector("canvas,#diagram")) measure("preview", 0, id);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("measurement", update);
    };
  }, [id]);
  if (!import.meta.env.DEV) return null;
  return (
    <details
      style={{
        position: "fixed",
        bottom: 6,
        right: 8,
        maxWidth: "90vw",
        maxHeight: "60vh",
        overflow: "auto",
        background: "var(--paper)",
        padding: 8,
        zIndex: 100,
        border: "1px solid var(--line)",
        borderRadius: 10,
      }}
    >
      <summary style={{ cursor: "pointer" }}>Local diagnostics</summary>
      {report && id !== "lastFailure" && (
        <button onClick={() => measure("acceptable", 0, id)}>
          Mark acceptable
        </button>
      )}
      <pre style={{ whiteSpace: "pre-wrap" }}>
        {report
          ? JSON.stringify(report, null, 2)
          : "No recorded generation for this project."}
      </pre>
    </details>
  );
}
