import type { Step, Job } from "./story.ts";
// A decision tree embedded in a sequence. Operators are reserved words.
export function conditional(
  script: string,
  make: (label: string, id: string) => Job,
) {
  const rows: Step[] = [];
  const tokens = script
    .replace(/\.$/, "")
    .split(/\s*(→|->|\b(?:if|then|else|end)\b)\s*/i)
    .filter(Boolean);
  let cursor = 0;
  const peek = () => tokens[cursor]?.toLowerCase();
  function take(word: string) {
    if (peek() !== word)
      throw Error(
        "Expected " +
          word +
          " near " +
          (tokens[cursor] ?? "the end of the workflow"),
      );
    cursor++;
  }
  function sequence(when: Step["when"], depth: number) {
    if (depth > 6) throw Error("At most six decision levels");
    const first = rows.length;
    while (cursor < tokens.length && !["else", "end"].includes(peek())) {
      const decision = peek() === "if";
      if (decision) cursor++;
      const term = tokens[cursor++];
      if (!term || /^(then|else|if|end|→|->)$/i.test(term))
        throw Error("Expected an action or condition");
      const undo = /^undo (.+)$/i.exec(term);
      const job = make(term, "c" + rows.length);
      if (undo) {
        const matches = rows
          .flatMap((x) => x.jobs)
          .filter((j) => j.label.toLowerCase() === undo[1].toLowerCase());
        if (matches.length !== 1 || decision)
          throw Error("Undo must reference one earlier action");
        job.undo = matches[0].id;
      }
      const label = term.replace(/\?$/, "");
      rows.push({
        kind: decision ? "decision" : "task",
        group: "Workflow / Level " + (depth + 1),
        when,
        jobs: [job],
        state: decision
          ? "Checked " + (rows.length + 1)
          : "Step " + (rows.length + 1) + " complete",
        needsState: null,
        question: decision ? label + "?" : null,
        join: "all",
        subset: [],
        shot: decision ? "branch" : undo ? "compare" : "follow",
        lines: {
          Beginner: decision
            ? "Check whether " + label + " to choose the next action."
            : undo
              ? "Reverse " + undo[1] + " because this path no longer needs it."
              : "Continue with " + label + " on this path.",
          Engineer: decision
            ? "Record one outcome for " + label + " before dispatch."
            : "Write the result of " + label + " against the case identifier.",
          Architect: decision
            ? "A single decision on " + label + " prevents conflicting actions."
            : "Retries of " + label + " must not repeat its side effects.",
          Business: decision
            ? "The answer to “" + label + "?” determines who acts next."
            : "The case owner checks completion of " + label + ".",
        },
      });
      if (decision) {
        take("then");
        sequence([...when, { decision: job.id, yes: true }], depth + 1);
        take("else");
        sequence([...when, { decision: job.id, yes: false }], depth + 1);
        take("end");
      }
      if (!["→", "->"].includes(peek())) break;
      cursor++;
      if (!peek() || ["else", "end"].includes(peek()))
        throw Error("Missing next step");
    }
    if (first === rows.length)
      throw Error("Each branch needs at least one action");
  }
  sequence([], 0);
  if (cursor !== tokens.length)
    throw Error(
      "Unexpected " + tokens[cursor] + ". Use If … then … else … end.",
    );
  const last = rows.at(-1)!;
  // Use a shared terminal so joins after a choice always consume exactly the selected path.
  rows.push({
    ...last,
    when: [],
    jobs: [make("Outcome", "finish")],
    state: "Closed",
    kind: "terminal",
    shot: "overview",
    group: "Workflow / Outcome",
    lines: {
      Beginner: "The case closes once its selected actions are complete.",
      Engineer: "Persist the final result after the selected path completes.",
      Architect:
        "A shared completion event isolates downstream consumers from branch choices.",
      Business: "The case owner receives one final outcome.",
    },
  });
  return rows;
}

// Normalize a narrow subset of prose only when both outcomes are explicit.
// "Originally" closes the outer choice. Without it, a second fallback is ambiguous.
export function proseChoice(text: string) {
  const sentences = text
    .trim()
    .replace(/\.$/, "")
    .split(/[.;]\s+/);
  const first = /^after (.+?),\s*if (.+)$/i.exec(sentences[0]);
  const prefix = first ? first[1] : sentences[0];
  const clauses = first
    ? ["If " + first[2], ...sentences.slice(1)]
    : sentences.slice(1);
  if (
    !prefix ||
    /[+→]|->|\b(?:if|else|then|end)\b/i.test(prefix) ||
    !clauses.length
  )
    return null;
  const action = (v: string) =>
    v.replace(/^(?:run|perform|do|proceed to|start|execute)\s+/i, "");
  const branch = (v: string) =>
    /^if (.+?)(?:,\s*|\s+then\s+|\s+(?=(?:run|perform|do|start|execute|release|cancel)\s+))(.+?)\s*,?\s*(?:otherwise|else)\s+(.+)$/i.exec(
      v,
    );
  const simple = branch(clauses[0]);
  if (clauses.length === 1 && simple) {
    let [, condition, yes, no] = simple;
    const reservation =
      /^(.+?) (?:reserves|holds|books) (?:a |an |the )?(.+)$/i.exec(prefix);
    if (reservation) {
      const compensate = (v: string) => {
        const release = /^(?:release|cancel) (?:a |an |the )?(.+)$/i.exec(v);
        if (!release) return action(v);
        if (release[1].toLowerCase() !== reservation[2].toLowerCase())
          throw Error("Which reservation should be reversed?");
        return "Undo " + prefix;
      };
      yes = compensate(yes);
      no = compensate(no);
    }
    return {
      script:
        prefix +
        " → If " +
        condition +
        " then " +
        action(yes) +
        " else " +
        action(no) +
        " end",
      release: [simple[2], simple[3]].find((v) =>
        /^(release|cancel) /i.test(v),
      ),
    };
  }
  if (clauses.length !== 3) return null;
  const outer =
    /^if (approved|accepted|valid|available|successful)[, ]+(.+)$/i.exec(
      clauses[0],
    );
  const inner = branch(clauses[1]);
  const fallback =
    /^if originally (declined|denied|rejected|invalid|unavailable|unsuccessful)\s+(.+)$/i.exec(
      clauses[2],
    );
  if (!outer || !inner || !fallback) return null;
  const inverse: Record<string, string[]> = {
    approved: ["declined", "denied", "rejected"],
    accepted: ["declined", "rejected"],
    valid: ["invalid"],
    available: ["unavailable"],
    successful: ["unsuccessful"],
  };
  if (!inverse[outer[1].toLowerCase()].includes(fallback[1].toLowerCase()))
    throw Error("The outer condition and fallback do not match.");
  const task = action(outer[2]);
  return {
    script:
      prefix +
      " → If " +
      outer[1] +
      " then " +
      task +
      " → If " +
      inner[1].replace(/^that /i, task + " ") +
      " then " +
      action(inner[2]) +
      " else " +
      action(inner[3]) +
      " end else " +
      action(fallback[2]) +
      " end",
  };
}
