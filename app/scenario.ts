// Scripted demo scenario for the Codex × Gumclaw control plane.
// A single linked thread: Codex works a task, hands off to Gumclaw for a
// judgment call, Gumclaw answers + calls back into Codex, approvals are
// centralized, and a Telegram control plane can steer the whole thing.

export type Actor = "codex" | "gumclaw" | "user" | "system";

export type StepKind =
  | "user" // a human message in the thread
  | "codex" // codex assistant text
  | "codex_tool" // codex runs a tool/command (may need approval)
  | "handoff" // first-class Gumclaw handoff event (not a buried MCP call)
  | "gumclaw" // gumclaw assistant text
  | "gumclaw_action" // gumclaw side-effect (needs approval)
  | "callback" // gumclaw calls back into Codex on the same thread
  | "tool_register" // dynamic ask_gumclaw tool becomes available
  | "telegram"; // a message arriving from the Telegram control plane

export interface Step {
  id: number;
  kind: StepKind;
  actor: Actor;
  title?: string;
  body?: string;
  // for tool/command/action steps that require approval:
  approval?: {
    label: string;
    detail: string;
    risk: "low" | "medium" | "high";
    source: "codex" | "gumclaw";
  };
  // link this step back to another step id (transcript linking)
  linkedTo?: number;
  // small meta tag shown in the corner
  meta?: string;
}

export const SCENARIO: Step[] = [
  {
    id: 1,
    kind: "user",
    actor: "user",
    body: "Ship the fix for the duplicate-charge bug on checkout (GUMROAD-2271). Refund any buyers double-charged in the last 24h.",
    meta: "thread opened",
  },
  {
    id: 2,
    kind: "codex",
    actor: "codex",
    body: "On it. I'll locate the double-charge path, patch it, and open a PR. The refund part touches real money and customer records — that's a Gumclaw call, not mine. Loading repo context…",
  },
  {
    id: 3,
    kind: "codex_tool",
    actor: "codex",
    title: "rg -n 'charge!' app/services/checkout",
    body: "Searching for the charge entry point in the checkout service.",
    approval: {
      label: "Run command",
      detail: "rg -n 'charge!' app/services/checkout  (read-only, repo grep)",
      risk: "low",
      source: "codex",
    },
  },
  {
    id: 4,
    kind: "codex",
    actor: "codex",
    body: "Found it: `ChargeService#charge!` retries on a Stripe timeout without an idempotency key, so a slow response charges twice. Fix is a one-line idempotency key on the PaymentIntent. Patching now.",
  },
  {
    id: 5,
    kind: "tool_register",
    actor: "system",
    title: "ask_gumclaw",
    body: "Refunding buyers is an operational side-effect outside Codex's authority. The ask_gumclaw tool has been injected into this turn so Codex can hand off cleanly — it's only present because the task needs it.",
    meta: "dynamic tool · scoped to this turn",
  },
  {
    id: 6,
    kind: "handoff",
    actor: "codex",
    title: "Codex → Gumclaw",
    body: "Handing off the refund decision. Question: 24 buyers were double-charged in the last 24h on GUMROAD-2271. Should we auto-refund the duplicate charge for all of them, and is there a policy/risk angle I'm missing?",
    meta: "first-class handoff event",
  },
  {
    id: 7,
    kind: "gumclaw",
    actor: "gumclaw",
    body: "Picking this up. Pulling the 24 affected purchases from production and checking each against refund policy + fraud signals before I touch any money.",
    linkedTo: 6,
  },
  {
    id: 8,
    kind: "gumclaw_action",
    actor: "gumclaw",
    title: "Query production: affected purchases",
    body: "SELECT * FROM purchases WHERE bug_ref='GUMROAD-2271' AND created_at > NOW() - INTERVAL 24 HOUR",
    approval: {
      label: "Read production data",
      detail:
        "Read-only query against Gumroad production replica. Returns 24 purchase records with buyer + charge metadata.",
      risk: "low",
      source: "gumclaw",
    },
    linkedTo: 6,
  },
  {
    id: 9,
    kind: "gumclaw",
    actor: "gumclaw",
    body: "23 of 24 are clean duplicate charges — same buyer, same product, two PaymentIntents seconds apart. 1 is different: buyer `r***@proton.me` has 6 disputed charges across 3 accounts in 30 days. That one's a chargeback-fraud pattern, not our bug. Recommendation: auto-refund the 23, hold the 1 for manual review, and don't refund it blind.",
    linkedTo: 6,
  },
  {
    id: 10,
    kind: "gumclaw_action",
    actor: "gumclaw",
    title: "Refund 23 duplicate charges ($1,847.12)",
    body: "Issue idempotent refunds for the 23 confirmed duplicates. Skips the flagged fraud account.",
    approval: {
      label: "Issue refunds (real money)",
      detail:
        "23 Stripe refunds totalling $1,847.12. Side-effect on real customer funds. The 1 flagged account is excluded and routed to manual review.",
      risk: "high",
      source: "gumclaw",
    },
    linkedTo: 6,
  },
  {
    id: 11,
    kind: "callback",
    actor: "gumclaw",
    title: "Gumclaw → Codex",
    body: "Refunds handled. Calling back into Codex on the same thread: please add a regression test asserting `charge!` passes an idempotency key, and note in the PR that 1 buyer was withheld for fraud review so support has the context.",
    meta: "callback · same thread",
    linkedTo: 6,
  },
  {
    id: 12,
    kind: "codex",
    actor: "codex",
    body: "Got it. Adding `spec/services/charge_service_spec.rb` with an idempotency-key assertion, and appending the fraud-hold note to the PR body so the transcript stays linked end to end.",
    linkedTo: 11,
  },
  {
    id: 13,
    kind: "codex_tool",
    actor: "codex",
    title: "git commit + push → PR #5431",
    body: "Commit the fix + regression test and open the PR.",
    approval: {
      label: "Push branch & open PR",
      detail:
        "git push origin fix/charge-idempotency-2271 && gh pr create. Writes to the repo + GitHub.",
      risk: "medium",
      source: "codex",
    },
    linkedTo: 1,
  },
  {
    id: 14,
    kind: "codex",
    actor: "codex",
    body: "Done. PR #5431 is open with the one-line fix + regression test. Gumclaw refunded 23 buyers ($1,847.12); 1 account held for fraud review. Full handoff is captured in this thread.",
    meta: "task complete",
    linkedTo: 1,
  },
];

// A canned Telegram-steering interjection the user can fire mid-demo to show
// the "you talk here, it steers Codex there" control plane.
export const TELEGRAM_STEER: Step = {
  id: 99,
  kind: "telegram",
  actor: "user",
  title: "via Telegram control plane",
  body: "actually hold all refunds over $200 for my eyes — just queue them",
  meta: "steering Codex remotely",
};

export const TELEGRAM_STEER_ACK: Step = {
  id: 100,
  kind: "gumclaw",
  actor: "gumclaw",
  body: "Steering received from Telegram. Re-segmenting: 19 refunds under $200 will proceed on approval; 4 over $200 ($1,204.50) are now queued for your explicit sign-off. Updated the approval below.",
  linkedTo: 99,
};
