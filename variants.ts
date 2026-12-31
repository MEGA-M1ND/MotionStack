// Domain constraints for short lessons. The same decision expansion is used across topics.
export const variants: Record<
  string,
  {
    at: number;
    question: string;
    fallback: [string, string, string];
    contract: string[];
    tradeoff: string[];
    owner: string[];
  }
> = {
  Ticket: {
    at: 2,
    question: "Policy found?",
    fallback: [
      "Escalation",
      "Needs specialist",
      "No matching policy appears. Route the question to a specialist so the customer never receives a guessed policy.",
    ],
    contract: [
      "Keep the customer's original wording",
      "Fetch a policy with its version",
      "Attach the matching policy to the draft",
      "Require a reviewer signature",
      "Forward the unanswered ticket",
    ],
    tradeoff: [
      "Removing private details reduces exposure but can hide relevant context",
      "A cached policy can miss recent changes",
      "Citations help reviewers check the draft but do not guarantee accuracy",
      "Manual review limits throughput during a surge",
      "A dedicated fallback queue prevents lost questions",
    ],
    owner: [
      "Support owns the initial response",
      "The policy team supplies approved guidance",
      "A draft reduces typing time for agents",
      "An agent remains responsible for the promise",
      "A specialist resolves exceptions",
    ],
  },
  Message: {
    at: 3,
    question: "Print complete?",
    fallback: [
      "Redelivery",
      "Pending retry",
      "A paper jam stops printing. Without confirmation the queue makes the job available again.",
    ],
    contract: [
      "Assign a stable job key",
      "Persist the job before replying",
      "Lease one job to a printer",
      "Acknowledge the lease",
      "Requeue the original job key",
    ],
    tradeoff: [
      "A fast handoff adds a second point of failure",
      "A bounded queue absorbs bursts but can still fill up",
      "A short lease can expire during a large print job",
      "A lost acknowledgment can cause duplicate printing",
      "A retry limit prevents one broken job from monopolizing a printer",
    ],
    owner: [
      "The sender can return to work",
      "Operations can see the backlog",
      "The printer owns the current attempt",
      "The operator sees the job leave the backlog",
      "Staff can address the jam without losing the request",
    ],
  },
  Invoice: {
    at: 3,
    question: "Expense approved?",
    fallback: [
      "Invoice dispute",
      "Payment on hold",
      "The budget owner flags an unexpected charge. Accounts staff ask the supplier to correct the invoice before payment.",
    ],
    contract: [
      "Index the bill by supplier and invoice number",
      "Match each billed quantity to a received quantity",
      "Bind approval to this invoice version",
      "Send one transfer per approved bill",
      "Store the dispute against the invoice",
    ],
    tradeoff: [
      "Duplicate detection may flag legitimate recurring bills",
      "Partial deliveries need item-level reconciliation",
      "Separate approval reduces fraud risk but adds waiting time",
      "Repeating a transfer without checking status can double payment",
      "Manual reconciliation costs time but protects cash",
    ],
    owner: [
      "Accounts staff register the liability",
      "Purchasing verifies the delivery",
      "The budget owner authorizes spending",
      "Treasury settles the bill",
      "The supplier can correct the charge",
    ],
  },
  Suggestion: {
    at: 1,
    question: "Enough viewing history?",
    fallback: [
      "Popular movies",
      "Starter shelf",
      "A new viewer has no history. Show popular titles and invite a first choice to start learning preferences.",
    ],
    contract: [
      "Read consented viewing events",
      "Retrieve movies with similar tags",
      "Score candidates against watched genres",
      "Return the highest ranked titles",
      "Read a regional popularity list",
    ],
    tradeoff: [
      "Long histories improve coverage at a privacy cost",
      "A narrow candidate list is cheaper but can miss surprising matches",
      "Optimizing clicks can reduce variety",
      "A cached shelf loads quickly but changes slowly",
      "Popularity solves the cold start at the expense of personalization",
    ],
    owner: [
      "The viewer controls what is remembered",
      "The catalog team defines available choices",
      "Ranking affects which films gain attention",
      "The viewer spends less time searching",
      "First-time viewers can browse immediately",
    ],
  },
  Trip: {
    at: 3,
    question: "Driver accepted?",
    fallback: [
      "Rematch",
      "Searching again",
      "The driver declines. Release the offer before contacting another driver to avoid duplicate bookings.",
    ],
    contract: [
      "Read a pickup coordinate",
      "Rank drivers by estimated travel time",
      "Issue one time-limited offer",
      "Bind rider and driver to the trip",
      "Expire the previous offer",
    ],
    tradeoff: [
      "Precise coordinates improve pickup accuracy but need protection",
      "A larger search radius increases waiting distance",
      "Exclusive offers reduce duplicates but slow matching",
      "Late changes can invalidate a pickup estimate",
      "Repeated offers can keep a rider waiting",
    ],
    owner: [
      "The rider checks the meeting point",
      "Dispatch balances travel time and availability",
      "The driver decides whether to accept",
      "Both parties receive a pickup commitment",
      "Dispatch owns the delay",
    ],
  },
  Event: {
    at: 2,
    question: "Corrections still open?",
    fallback: [
      "Reconciliation",
      "Filed for review",
      "The report is locked. Record the missing sale separately so the accounts team can reconcile it.",
    ],
    contract: [
      "Extract the original sale time",
      "Find the hourly bucket containing that time",
      "Deduplicate by sale key before updating",
      "Publish a new revision of the total",
      "Append the late sale to the adjustment ledger",
    ],
    tradeoff: [
      "Device clock errors can misplace sales",
      "Longer correction periods require more storage",
      "Concurrent updates need atomic increments",
      "Readers need a consistent revision of the report",
      "Closed periods protect published totals but require adjustments",
    ],
    owner: [
      "The shop records the actual sale",
      "Finance sets the correction period",
      "Analysts receive a revised total",
      "Readers see the amended figure",
      "Accounts staff resolve the discrepancy",
    ],
  },
  Update: {
    at: 3,
    question: "Crash rate stable?",
    fallback: [
      "Rollback",
      "Previous build restored",
      "Crashes rise. Pause the rollout and restore the previous build on affected devices.",
    ],
    contract: [
      "Install the signed build on test devices",
      "Advance one device group at a time",
      "Compare failure counts per launch",
      "Record the installed release per device",
      "Restore the previous compatible package",
    ],
    tradeoff: [
      "A small trial can miss rare devices",
      "Small waves limit failures but extend deployment",
      "Low traffic makes early comparisons noisy",
      "An inventory snapshot can become stale",
      "Restoring old code may require compatible data formats",
    ],
    owner: [
      "Testers check core tasks",
      "Operations limits downtime",
      "Support watches for customer impact",
      "Administrators can audit release coverage",
      "Operations restores service before resuming deployment",
    ],
  },
};
