import { variants } from "./variants.ts";
import { conditional, proseChoice } from "./conditional.ts";
import { validateStory, type Story, type Step, type Job } from "./story.ts";
export const starters = [
  "Explain how a food delivery app works.",
  "How does a coding assistant turn a feature request into a pull request?",
  "What happens when I buy something online?",
];
// Authored domain lessons. Every line supplies observable behavior and its design rationale.
const lessons: [RegExp, string, string, string, string, string][] = [
  [
    /food delivery|meal delivery|takeaway|deliver.*dinner/i,
    "Dinner at Maya’s door",
    "Maya wants a hot dinner. Follow her noodles from menu to doorstep and see why a payment hold can disappear.",
    "Order",
    "Noodles for Maya",
    `
Restaurant selection|Menu chosen|Maya picks Lantern Kitchen because it delivers to her street.|Filter menus by delivery zone|Cached menus can show unavailable items|The restaurant sets its delivery area
Order placement|Order created|Maya sends her noodles and address together so the kitchen knows what to make.|Save the basket under one order key|A stable key prevents duplicate dinners on retry|The app owns the quoted price
Payment authorization|Hold checked|The bank checks whether it can set money aside before the kitchen starts.|Request a reversible hold|Charging later reduces refunds but requires expiry handling|Finance avoids collecting for an unavailable meal|Hold accepted?
Restaurant confirmation|Kitchen replied|Lantern checks its ingredients before promising dinner.|Record acceptance against the hold|A reply deadline limits stale reservations|The kitchen owns the promise|Meal accepted?|3
Food preparation + Courier assignment|Dispatch checked|The chef starts cooking while dispatch looks for a nearby rider.|Join the kitchen update and match result|Concurrent dispatch saves time but risks wasted food|Dispatch balances wait time against kitchen waste||3 4
Courier availability|Match reviewed|A rider must accept the trip before Maya can expect a pickup.|Verify the assignment token|A lease prevents two riders claiming the trip|Dispatch checks coverage|Rider available?|3 4
Pickup|Collected|Sam, the rider, checks the order number so Maya gets the correct bag.|Match the pickup code to the order|Scanning adds friction but reduces swaps|Custody moves to the courier||3 4 6
Live tracking|On the road|Sam sends location updates so Maya can meet the rider outside.|Apply only newer location samples|Sparse updates save battery at the cost of accuracy|Maya can plan her handoff||3 4 6
Delivery|Delivered|Maya takes the bag and Sam confirms the handoff so the app can settle payment.|Persist proof before capture|Separate settlement needs reconciliation|The restaurant can now be paid||3 4 6
Notification|Receipt sent|Maya gets a receipt showing that this dinner is complete.|Send the receipt once per order|A delayed receipt need not block delivery|Support can reference one receipt|!|3 4 6
Payment failure|Declined|The bank declines the hold so the app asks Maya for another card.|Stop before dispatch|Early rejection saves kitchen capacity|Maya owes nothing|!|-3
Restaurant rejection|Hold released|The kitchen is out of noodles so the app releases the bank hold.|Void the original authorization|Release may lag behind the response|Maya can choose a different meal|!|3 -4|3
Courier unavailable|Cancelled|No rider accepts. Dispatch stops preparation and releases the hold.|Void the hold and notify the kitchen|Prepared food cannot be rolled back|Operations handles any wasted food|!|3 4 -6|3`,
  ],
  [
    /coding assistant|feature request.*pull request|code assistant/i,
    "From a request to a pull request",
    "Jo wants a search filter. See how a proposed change becomes something a teammate can safely review.",
    "Feature",
    "Filter search results",
    `
User request|Requested|Jo asks for a filter that hides sold items so shoppers can focus on available stock.|Capture an acceptance example|A narrow scope limits unintended edits|Jo defines the expected shopping behavior
Repository context|Context loaded|The assistant reads the project instructions to learn how this shop runs tests.|Read the checked-out revision|Local context improves relevance but must respect access boundaries|The team controls which files may be read
Task planning|Plan recorded|A visible checklist pairs a filter control with a test for sold items.|Store a task list alongside the request|Small tasks simplify review but add coordination|Jo can spot scope changes early
File selection|Scope narrowed|The assistant locates the results view and its tests so unrelated pages stay untouched.|Select files by symbol references|A small context can miss indirect dependencies|Reviewers see a focused change
Proposed changes|Draft ready|A draft adds the switch and a check that sold items disappear.|Produce a patch against the base revision|An isolated workspace protects unrelated changes|The draft has no effect on shoppers
Test execution|Results captured|A separate copy runs the test with one sold item and one available item.|Collect test output and exit status|Isolation costs time but limits side effects|Testing reduces avoidable review work
Validation|Evidence checked|The assistant checks the result against Jo’s example before asking for review.|Require a passing filter test|A passing example cannot prove every case|Failures return to the author|Checks passed?
Human review|Review recorded|Jo checks the screen and the changed lines to decide whether the proposal fits.|Bind approval to the reviewed revision|Manual review adds latency but catches intent errors|Jo owns the release decision|Jo approved?|7
Pull request|Ready for discussion|Jo opens a pull request so teammates can review the change and test result.|Attach the patch and test evidence|Review remains separate from deployment|The team can decide when to ship|!|7 8
Test failure|Blocked|The example still shows sold items so the draft stays private.|Preserve the failing fixture|Stopping here reduces review noise|Shoppers never see this faulty draft|!|-7
Changes requested|Needs revision|Jo asks for clearer wording and keeps the draft open.|Attach feedback to the patch|Review comments may become stale|Jo retains control of wording|!|7 -8`,
  ],
  [
    /online (order|purchase|shopping)|buy.*online|e-?commerce|online checkout/i,
    "One parcel, from cart to doorstep",
    "Lee buys a blue lamp. Follow one order to see how a store avoids selling the last lamp twice.",
    "Order",
    "Blue lamp for Lee",
    `
Product selection|Selected|Lee chooses the blue lamp so the shop knows which color to check.|Resolve the selected variant|A quick catalog read may show stale stock|Merchandising owns the listing
Cart|Cart saved|The cart records one lamp and its price. The lamp is still available to others.|Snapshot the quoted price|Holding stock in carts can starve other shoppers|Lee sees the total before committing
Inventory reservation|Stock checked|The shop tries to set one lamp aside so another shopper cannot buy it.|Reserve one unit atomically|Short holds limit abandoned stock but can expire during checkout|Stock control prevents overselling|Stock reserved?
Payment authorization + Address check|Checks returned|The bank checks Lee’s card while the shop verifies the delivery address.|Wait for both responses|Parallel checks save time but both must finish|Finance and fulfillment share responsibility||3
Payment result|Payment checked|With a valid address, the shop checks whether the bank approved the amount.|Read the payment result for this order|An unknown bank response requires reconciliation|Finance decides whether packing may begin|Payment approved?|3
Order confirmation|Confirmed|The shop confirms the sale because both stock and payment are available.|Commit the reservation|Confirmation must survive a messaging outage|Lee can rely on the promise||3 5
Warehouse processing|Packed|A picker scans the blue lamp before sealing the parcel to avoid a color mix-up.|Match the scan to the reserved variant|Scanning trades packing speed for accuracy|The warehouse owns packing quality||3 5
Shipping|Shipped|The carrier scans the parcel so Lee can follow its progress.|Attach the tracking reference|Carrier updates can arrive out of order|Custody passes to the carrier||3 5
Delivery|Delivered|Lee receives the lamp. The carrier sends proof so the shop can close the order.|Record the delivery receipt|Late scans must not reopen delivered orders|Support has evidence of delivery|!|3 5
Inventory failure|Out of stock|Someone else got the last lamp. Lee sees a restock option without a card hold.|Reject before payment|A single stock authority prevents double allocation|Lee avoids an unnecessary charge|!|-3
Payment failure|Cancelled|The bank declines so the shop cancels packing before it starts.|Block warehouse dispatch|A declined payment differs from a network timeout|No parcel leaves unpaid||3 -5
Release reservation|Stock restored|The shop puts the lamp back on sale so another shopper can order it.|Release the original hold once|A compensating write needs its own retry policy|Stock returns to sale|!|3 -5|3`,
  ],
];
const shorter: [RegExp, string, string, string][] = [
  [
    /support tickets?|help desk/i,
    "Assisted support",
    "Ticket",
    "Ticket intake:Record the question to preserve the customer’s words;Knowledge search:Find the return policy to ground the answer;Answer draft:Use artificial intelligence to suggest a reply based on the policy;Human review:Check the draft before sending it to avoid a false promise",
  ],
  [
    /message queue/i,
    "Absorbing a burst",
    "Message",
    "Producer:Send a print job without waiting for paper;Message queue:Keep the job until a printer is free so a rush need not block the sender;Printer worker:Take one job and print the pages;Acknowledgment:Confirm success so the queue can remove the job",
  ],
  [
    /invoice/i,
    "Paying a supplier",
    "Invoice",
    "Invoice intake:Read the supplier and total to identify the bill;Purchase match:Compare the bill with goods received to catch errors;Manager approval:Ask the budget owner to confirm the expense;Payment:Send funds once to avoid paying twice",
  ],
  [
    /recommendation|suggest.*movie/i,
    "Choosing a movie",
    "Suggestion",
    "Viewing history:Collect recent choices to learn a viewer’s taste;Candidates:Find similar movies to narrow the catalog;Ranking:Sort the matches by likely interest;Movie shelf:Show a short list to reduce browsing time",
  ],
  [
    /ride[- ]booking|find a driver/i,
    "Finding a ride",
    "Trip",
    "Pickup location:Locate the rider to define the search area;Driver search:Compare nearby drivers by travel time;Acceptance:Ask one driver to accept to prevent duplicate pickups;Ride confirmation:Share the meeting point so both people can find each other",
  ],
  [
    /late[- ]arriv|late events/i,
    "Counting late events",
    "Event",
    "Event time:Read when the sale happened to avoid using its arrival time;Window lookup:Find the correct hour for the sale;Update total:Revise that hour while corrections are allowed;Report:Publish the corrected total so reports agree",
  ],
  [
    /software updates?|software rollout/i,
    "A staged rollout",
    "Update",
    "Test devices:Try the software on a small group to catch breakage;Deployment:Install the approved build in waves to limit disruption;Monitoring:Compare crashes to the previous version to detect regressions;Release record:Record installed versions so support can identify affected devices",
  ],
];
export function topic(prompt: string) {
  return (
    [...lessons, ...shorter].some(([r]) => r.test(prompt)) &&
    !/→|->|[.;]\s+\w|\b(if|without|instead|except|only|skip|exclude|exactly|consumers?|per second|servers?|simulate)\b/i.test(
      prompt,
    )
  );
}
function role(label: string): Job["role"] {
  if (/payment|bank|cart/i.test(label)) return "payment";
  if (/courier|pickup|deliver|shipping|driver/i.test(label)) return "vehicle";
  if (/approv|review|user|manager/i.test(label)) return "person";
  if (/store|warehouse|restaurant|inventory|kitchen/i.test(label))
    return "store";
  if (/test|code|repository|file|validation/i.test(label)) return "code";
  if (/notif|message|receipt|answer/i.test(label)) return "message";
  if (/invoice|order|request|plan/i.test(label)) return "document";
  return "service";
}
function make(label: string, id: string, seconds = 5): Job {
  return {
    id,
    label,
    seconds,
    role: role(label),
    undo: null,
    requires: [],
    timeout: null,
    retries: 0,
  };
}
export function localStory(
  prompt: string,
  audience: Story["audience"] = "Beginner",
) {
  let title = "Workflow study",
    objective =
      "Follow one example through the supplied operations and check when each handoff can proceed.",
    name = "Case",
    value = "Sample record",
    steps: Step[] = [];
  const choices: string[] = [];
  const lesson = lessons.find(([r]) => r.test(prompt)),
    short = shorter.find(([r]) => r.test(prompt));
  const choice = proseChoice(prompt);
  if (choice) {
    steps = conditional(choice.script, make);
    if (choice.release) {
      const reversal = steps.find((s) => s.jobs[0].undo);
      if (reversal) reversal.jobs[0].label = choice.release;
    }
  } else if (topic(prompt) && (lesson || short)) {
    let script = "";
    if (lesson) [, title, objective, name, value, script] = lesson;
    else if (short) {
      [, title, name, script] = short;
      value = title;
      objective =
        title +
        ". Follow one " +
        name.toLowerCase() +
        " through a typical successful case.";
      const v = variants[name];
      const rows = script.split(";").map((part) => part.split(":"));
      const [fallback, state, reason] = v.fallback;
      rows.push([fallback, reason.slice(0, -1)]);
      script = rows
        .map(([label, why], i) => {
          const alt = i === rows.length - 1;
          const test =
            i + 1 === v.at ? v.question : i >= rows.length - 2 ? "!" : "";
          return [
            label,
            alt ? state : label + " complete",
            why + ".",
            v.contract[i],
            v.tradeoff[i],
            v.owner[i],
            test,
            alt ? -v.at : i >= v.at ? v.at : "",
          ].join("|");
        })
        .join("\n");
    }
    if (value === "Blue lamp for Lee") {
      const product =
        /\b(?:buy|buying|purchase|purchasing|order|ordering)\s+(?:a |an |some )?([a-z][a-z -]{0,26}?)\s+online\b/i
          .exec(prompt)?.[1]
          ?.trim();
      if (
        product &&
        !/^(?:something|anything|it|things?|items?|products?)$/i.test(product)
      ) {
        value = product + " for Lee";
        objective =
          "Lee orders " +
          product +
          ". Follow the parcel to see why the shop checks stock before confirming a sale.";
        script = script
          .replace(
            "Lee chooses the blue lamp so the shop knows which color to check.",
            "Lee selects " +
              product +
              " so the store can check the right item.",
          )
          .replace(
            "A picker scans the blue lamp before sealing the parcel to avoid a color mix-up.",
            "A picker scans the item to check it matches Lee’s order before sealing the parcel.",
          )
          .replace(/lamp/g, "item");
      }
    }
    if (
      name === "Suggestion" &&
      /\b(?:new viewer|new user|no (?:viewing )?history|first.time viewer)\b/i.test(
        prompt,
      )
    )
      choices.push("n1");
    steps = script
      .trim()
      .split("\n")
      .map((line, i) => {
        const [
          labels,
          state,
          Beginner,
          engineering,
          design,
          business,
          test,
          guards,
          undo,
        ] = line.split("|");
        const jobs = labels
          .split(" + ")
          .map((l, k) => make(l, "n" + (i + 1) + (k ? "b" : ""), k ? 4 : 5));
        if (undo) jobs[0].undo = "n" + undo;
        const question = test && test !== "!" ? test : null;
        return {
          jobs,
          group:
            name +
            " / " +
            (i < 2 ? "Intake" : test === "!" ? "Outcome" : "Execution"),
          state,
          kind:
            test === "!"
              ? "terminal"
              : question
                ? /Human review|Manager approval/i.test(labels)
                  ? "approval"
                  : "decision"
                : /tracking|notification/i.test(labels)
                  ? "async"
                  : "task",
          question,
          when: guards
            ? guards
                .split(" ")
                .map((g) => ({ decision: "n" + Math.abs(+g), yes: +g > 0 }))
            : [],
          join: "all",
          subset: [],
          needsState: null,
          shot:
            i === 0
              ? "establish"
              : jobs.length > 1
                ? "split"
                : question
                  ? "branch"
                  : undo
                    ? "compare"
                    : test === "!"
                      ? "overview"
                      : (
                          [
                            "follow",
                            "reveal",
                            "detail",
                            "pan",
                            "zoom",
                            "slow",
                            "focus",
                            "progress",
                          ] as const
                        )[(i - 1) % 8],
          lines: {
            Beginner,
            Engineer:
              engineering +
              ". Write “" +
              state +
              "” to the " +
              name.toLowerCase() +
              " record.",
            Architect: design + ".",
            Business: business + ".",
          },
        };
      });
  } else if (/\bif\b/i.test(prompt) && /\bthen\b/i.test(prompt)) {
    steps = conditional(prompt, make);
  } else {
    const match =
      /\s*\((wait for both|first result wins|wait only for (.+))\)\s*$/i.exec(
        prompt,
      );
    if (/\b(then|else|undo|after|before|unless)\b/i.test(prompt))
      throw Error("Use ordered arrows or If … then … else … end.");
    const rows = prompt
      .slice(0, match?.index ?? prompt.length)
      .split(/→|->/)
      .map((l) => l.trim());
    if (
      rows.length < 2 ||
      rows.some(
        (r) => !r || /\b(if|unless|otherwise|repeat|retry)\b|[();]/i.test(r),
      )
    )
      throw Error(
        "Which steps should happen in order? Try Request → Review + Pricing → Reply. Local stories use the listed topics or arrows.",
      );
    let forks = 0;
    steps = rows.map((row, i) => {
      const jobs = row
        .split(/\s*\+\s*/)
        .map((l, k) => make(l, "j" + i + "_" + k, 5 - k));
      const parallel = jobs.length > 1;
      if (parallel) forks++;
      const join =
        parallel && match
          ? match[2]
            ? "subset"
            : /^first/i.test(match[1])
              ? "any"
              : "all"
          : "all";
      const subset =
        join === "subset"
          ? match![2]
              .split(/ and /i)
              .map((x) => jobs.find((j) => j.label === x)?.id ?? "missing")
          : [];
      const rule =
        join === "subset"
          ? "wait only for " + match![2]
          : join === "any"
            ? "take the first result"
            : "wait for all results";
      return {
        jobs,
        join,
        subset,
        group: "Workflow",
        state: "Stage " + (i + 1) + " complete",
        when: [],
        question: null,
        kind: i === rows.length - 1 ? "terminal" : "task",
        needsState: null,
        shot: parallel
          ? "split"
          : i === 0
            ? "establish"
            : i === rows.length - 1
              ? "overview"
              : "follow",
        lines: {
          Beginner: parallel
            ? "Start " + row + " together and " + rule + "."
            : "Pass the case to " +
              row +
              (i ? " after the previous handoff." : " to begin."),
          Engineer: "At " + row + ", " + rule + " before advancing.",
          Architect: parallel
            ? "To " +
              rule +
              " is to set the cancellation boundary for this fork."
            : "If " + row + " is unavailable, this sequence stalls.",
          Business: row + " owns the next milestone for this case.",
        },
      };
    });
    if (
      match &&
      /both/i.test(match[1]) &&
      !steps.some((s) => s.jobs.length === 2)
    )
      throw Error("Both requires two inputs.");
    if (match && forks !== 1)
      throw Error("Name one parallel stage for this join rule.");
  }
  return validateStory({
    version: 3,
    title,
    objective,
    prompt,
    source: "Local story",
    audience,
    choices,
    missing: ["Real implementation and timing"],
    assumptions: [
      "Illustrative example. Names, fields and timings are fictional. No company internals are verified.",
      ...(name === "Order" && title.startsWith("One parcel")
        ? ["The shipping address is valid."]
        : []),
    ],
    unsupported: ["No live transactions or measured simulation."],
    object: {
      id: name.slice(0, 3).toUpperCase() + "-1042",
      name,
      fields: [{ key: "Example", value }],
    },
    steps,
  });
}
