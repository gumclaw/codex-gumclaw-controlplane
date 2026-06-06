import type { IconName } from "./Icons";

/* ============================================================
   BRAND CONFIG — the single file a fork edits.
   Everything brand/seed-specific lives here so a customer fork
   (e.g. aescripts) is a clean, reviewable diff against this file.
   ============================================================ */

export type Item = {
  id: number;
  source: "coder" | "ops";
  icon: IconName;
  title: string;
  context: string;
  detail: string;
  risk: "low" | "medium" | "high";
  amount?: string;
  when: string;
  status: "pending" | "approved" | "denied";
  unread: boolean;
};

export type FeedPost = {
  id: number;
  author: string;
  role: string;
  kind: "human" | "ai" | "cron";
  body: string;
  when: string;
  askedAi?: boolean;
};

export type ChatMsg = { id: number; role: "user" | "ops"; body: string; when: string };

type TabKey = "health" | "chat" | "approvals" | "feed" | "settings";

export const BRAND = {
  product: "Gumroad",
  agent: "Gumclaw", // the operations AI
  coder: "Codex", // the SWE agent
  version: "v0.4",
  steerChannel: "Telegram",
  healthSub: "Tuesday, Jun 2 · operational vitals",
  chatSub: "support, risk, payouts, refunds — one ops brain",
  chatReply:
    "On it — I can pull the exact figures and take the action once you approve. (Demo: wire me to the production data + admin API and this becomes a live answer.)",
  feedReply:
    "Picking this up — I can pull the numbers and post them back here. (Demo: connect me to the data layer for a live answer.)",
  backing: {
    health: "Metabase dashboards",
    chat: "Telegram",
    approvals: "GitHub",
    feed: "Crons · Hermes",
    settings: "GitHub · Hermes",
  } as Record<TabKey, string>,
  connections: [
    { name: "Codex", detail: "SWE agent · --full-auto", icon: "command" as IconName },
    { name: "Gumclaw", detail: "ops agent · risk + support", icon: "sparkles" as IconName },
    { name: "Telegram", detail: "@gumclaw_bot · control plane", icon: "send" as IconName },
    { name: "GitHub", detail: "antiwork · PRs + approvals", icon: "github" as IconName },
  ],
  toggles: [
    { label: "Require approval for real-money side-effects", on: true },
    { label: "Auto-hold refunds over $200", on: true },
    { label: "AI may reply in the team feed", on: true },
    { label: "Autonomous suspend on clear-cut fraud", on: false },
  ],
};

export const RINGS = [
  { value: 0.95, color: "var(--accent)", label: "Risk automated", value_label: "95%" },
  { value: 0.78, color: "var(--codex)", label: "Tickets auto-handled", value_label: "78%" },
  { value: 0.42, color: "var(--grn)", label: "Escalated to human", value_label: "6" },
];

export const VITALS: {
  icon: IconName;
  tint: string;
  value: string;
  label: string;
  sub: string;
  opensApprovals?: boolean;
}[] = [
  { icon: "dollar", tint: "var(--accent)", value: "$1.84k", label: "Refunds today", sub: "23 of 24 · 1 held for fraud" },
  { icon: "ticket", tint: "var(--codex)", value: "142", label: "Support tickets", sub: "111 auto-replied · 31 open" },
  { icon: "clock", tint: "var(--amb)", value: "3", label: "Approvals pending", sub: "tap to review", opensApprovals: true },
  { icon: "flag", tint: "var(--red)", value: "1", label: "Fraud holds", sub: "r***@proton.me · review" },
  { icon: "cpu", tint: "var(--grn)", value: "2 / 2", label: "Agents online", sub: "Codex · Gumclaw" },
  { icon: "dollar", tint: "var(--ink)", value: "$20.7M", label: "GMV protected", sub: "2025 · up from $17.8M" },
];

export const SEED_CHAT: ChatMsg[] = [
  { id: 1, role: "ops", body: "Morning. Queue's clean — 31 support tickets open, 3 things waiting on your approval. Ask me anything about risk, payouts, refunds, or a specific seller.", when: "8:00 AM" },
  { id: 2, role: "user", body: "any sellers I should worry about today?", when: "8:01 AM" },
  { id: 3, role: "ops", body: "One: r***@proton.me — 6 disputed charges across 3 accounts in 30 days, chargeback-fraud pattern. I've held their payout and queued a suspend recommendation in Approvals. Everyone else is within normal ranges.", when: "8:01 AM" },
];

export const SEED_APPROVALS: Item[] = [
  {
    id: 9001,
    source: "ops",
    icon: "dollar",
    title: "Issue 23 refunds — $1,847.12",
    context: "risk · GUMROAD-2271 · duplicate charge",
    detail: "23 confirmed duplicate charges, idempotent refund. 1 account (r***@proton.me) excluded → fraud review. Real money movement.",
    risk: "high",
    amount: "$1,847.12",
    when: "2m",
    status: "pending",
    unread: true,
  },
  {
    id: 9002,
    source: "coder",
    icon: "github",
    title: "Merge PR #5431 — charge idempotency key",
    context: "antiwork/gumroad · CI green · Bugbot ✓",
    detail: "One-line fix + regression test. 70/70 checks pass. Adds an idempotency key to ChargeService#charge! so a Stripe timeout can't double-charge.",
    risk: "medium",
    when: "4m",
    status: "pending",
    unread: true,
  },
  {
    id: 9003,
    source: "ops",
    icon: "flag",
    title: "Suspend seller — counterfeit listings",
    context: "risk queue · 4 chargebacks / 30d",
    detail: "Seller resold licensed stock as their own; 4 disputes, $612 at risk. Recommend suspend + refund affected buyers. Balance $0 (nothing to claw back).",
    risk: "high",
    when: "31m",
    status: "pending",
    unread: true,
  },
  {
    id: 9004,
    source: "ops",
    icon: "send",
    title: "Release held payout — $4,210",
    context: "Stripe · seller cleared KYC",
    detail: "Payout was auto-held pending identity verification. KYC now complete, Radar score low, 0 open disputes. Safe to release the batch.",
    risk: "medium",
    amount: "$4,210.00",
    when: "1h",
    status: "pending",
    unread: false,
  },
  {
    id: 9005,
    source: "coder",
    icon: "github",
    title: "Approve deploy — risk-queue cron change",
    context: "antiwork/gumroad · Buildkite #2291",
    detail: "Shifts the daily risk sweep 30m earlier to dodge the balance-stats DB contention window. Schedule-only; no code path touched.",
    risk: "low",
    when: "2h",
    status: "pending",
    unread: false,
  },
  {
    id: 9006,
    source: "ops",
    icon: "ticket",
    title: "Auto-reply 8 KYC remediation tickets",
    context: "Helper · compliance queue",
    detail: "Batch the standard Stripe identity-doc reupload reply to 8 verified-pending sellers. Templated, no funds moved. Low blast radius.",
    risk: "low",
    when: "3h",
    status: "approved",
    unread: false,
  },
  {
    id: 9007,
    source: "coder",
    icon: "github",
    title: "Merge PR #5430 — hide empty cover",
    context: "antiwork/gumroad · before/after attached",
    detail: "UI-only guard: public product page hides the cover strip when a product has zero previews. Screenshots posted on the PR.",
    risk: "low",
    when: "5h",
    status: "approved",
    unread: false,
  },
];

export const SEED_FEED: FeedPost[] = [
  { id: 1, author: "risk-queue-review", role: "cron · Hermes", kind: "cron", body: "Daily risk sweep: 31 sellers triaged, 1 flagged for manual review.", when: "6:00 AM" },
  { id: 2, author: "Steven", role: "Finance", kind: "human", body: "Are the duplicate-charge refunds from this morning going to hit the June numbers or July?", when: "8:12 AM", askedAi: true },
  { id: 3, author: "Gumclaw", role: "AI · replied", kind: "ai", body: "June. All 23 refunds settled today (Jun 2) totalling $1,847.12, so they net against June GMV. The 1 held fraud case isn't refunded, so it won't move either month.", when: "8:12 AM" },
  { id: 4, author: "Ershad", role: "Eng", kind: "human", body: "Nice. Shipping the idempotency-key fix behind PR #5431 — once it merges this class of bug is gone.", when: "8:30 AM" },
];
