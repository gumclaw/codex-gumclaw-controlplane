import type { IconName } from "./Icons";

/* ============================================================
   BRAND CONFIG — aescripts + aeplugins fork.
   This is the ONLY app file that diverges from main. A customer
   fork re-skins the entire control plane by editing this file +
   the --accent vars in globals.css.

   aescripts+aeplugins = the marketplace for After Effects / Premiere
   scripts & plugins. Third-party AUTHORS sell tools; buyers activate
   via LICENSE KEYS (per-seat / floating). Real-world ops surface:
   license/activation support, piracy & cracked-key detection, author
   royalty payouts, and version-compatibility (AE 2024 breaks plugin X).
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
  product: "aescripts",
  agent: "AEbot", // the operations AI
  coder: "Codex", // the SWE agent
  version: "v0.4",
  steerChannel: "Slack",
  healthSub: "Tuesday, Jun 2 · marketplace vitals",
  chatSub: "licenses, payouts, piracy, version support — one ops brain",
  chatReply:
    "On it — I can pull the activation history and take the action once you approve. (Demo: wire me to the license DB + author payout API and this becomes a live answer.)",
  feedReply:
    "Picking this up — I can pull the activation/sales numbers and post them back here. (Demo: connect me to the data layer for a live answer.)",
  backing: {
    health: "Marketplace dashboards",
    chat: "Slack",
    approvals: "GitHub",
    feed: "Crons · Hermes",
    settings: "GitHub · Hermes",
  } as Record<TabKey, string>,
  connections: [
    { name: "Codex", detail: "SWE agent · plugin + site fixes", icon: "command" as IconName },
    { name: "AEbot", detail: "ops agent · licenses + payouts", icon: "sparkles" as IconName },
    { name: "Slack", detail: "#support · control plane", icon: "send" as IconName },
    { name: "GitHub", detail: "aescripts · PRs + approvals", icon: "github" as IconName },
  ],
  toggles: [
    { label: "Require approval for author payouts", on: true },
    { label: "Auto-revoke keys on confirmed piracy", on: false },
    { label: "AEbot may reply in the author feed", on: true },
    { label: "Auto-reissue keys for verified buyers", on: true },
  ],
};

export const RINGS = [
  { value: 0.93, color: "var(--accent)", label: "License tickets auto-handled", value_label: "93%" },
  { value: 0.71, color: "var(--codex)", label: "Author payouts cleared", value_label: "71%" },
  { value: 0.38, color: "var(--grn)", label: "Escalated to human", value_label: "5" },
];

export const VITALS: {
  icon: IconName;
  tint: string;
  value: string;
  label: string;
  sub: string;
  opensApprovals?: boolean;
}[] = [
  { icon: "ticket", tint: "var(--accent)", value: "57", label: "License tickets", sub: "53 auto-resolved · 4 open" },
  { icon: "send", tint: "var(--codex)", value: "$38.2k", label: "Author payouts due", sub: "112 authors · weekly run" },
  { icon: "clock", tint: "var(--amb)", value: "3", label: "Approvals pending", sub: "tap to review", opensApprovals: true },
  { icon: "flag", tint: "var(--red)", value: "9", label: "Piracy hits", sub: "cracked keys flagged 24h" },
  { icon: "cpu", tint: "var(--grn)", value: "2 / 2", label: "Agents online", sub: "Codex · AEbot" },
  { icon: "dollar", tint: "var(--ink)", value: "$2.1M", label: "Marketplace GMV", sub: "2025 · +14% YoY" },
];

export const SEED_CHAT: ChatMsg[] = [
  { id: 1, role: "ops", body: "Morning. 57 license tickets came in overnight, 53 auto-resolved. 3 things need your approval. Ask me about a key, an author payout, a piracy hit, or AE version compatibility.", when: "8:00 AM" },
  { id: 2, role: "user", body: "anything weird with piracy this week?", when: "8:01 AM" },
  { id: 3, role: "ops", body: "Yes — 9 cracked activations of \"Flow\" traced to one keygen seed shared on a forum. I've queued a bulk key-revoke for your approval and flagged the source URL for a DMCA. Legit Flow sales are unaffected.", when: "8:01 AM" },
];

export const SEED_APPROVALS: Item[] = [
  {
    id: 9001,
    source: "ops",
    icon: "flag",
    title: "Revoke 9 cracked license keys — \"Flow\"",
    context: "piracy · single keygen seed · forum leak",
    detail: "9 activations share one cracked seed posted to a forum. Recommend revoke + DMCA the source URL. Verified-buyer activations of Flow are untouched. Irreversible for those 9 installs.",
    risk: "high",
    when: "3m",
    status: "pending",
    unread: true,
  },
  {
    id: 9002,
    source: "ops",
    icon: "send",
    title: "Run weekly author payouts — $38,210",
    context: "Stripe Connect · 112 authors",
    detail: "Weekly royalty batch to 112 authors. 3 held for missing tax forms (excluded). Real money movement across the marketplace.",
    risk: "high",
    amount: "$38,210.00",
    when: "12m",
    status: "pending",
    unread: true,
  },
  {
    id: 9003,
    source: "coder",
    icon: "github",
    title: "Merge PR #214 — AE 2024 activation fix",
    context: "aescripts/license-manager · CI green",
    detail: "After Effects 2024 changed the host-id format, breaking node-locked activations for ~6 plugins. One-line host-id parser fix + regression test. Unblocks the version-compat ticket spike.",
    risk: "medium",
    when: "26m",
    status: "pending",
    unread: true,
  },
  {
    id: 9004,
    source: "ops",
    icon: "user",
    title: "Reissue floating license — seat conflict",
    context: "support · studio team of 12",
    detail: "Studio hit \"max seats\" after a workstation reimage stranded an activation. Verified purchase + domain match. Reclaim the dead seat and reissue. No refund, no money moved.",
    risk: "low",
    when: "1h",
    status: "pending",
    unread: false,
  },
  {
    id: 9005,
    source: "ops",
    icon: "dollar",
    title: "Refund — duplicate plugin purchase",
    context: "Stripe · bought twice in 2 min",
    detail: "Buyer purchased \"Deep Glow\" twice within 2 minutes (double-click at checkout). Refund the duplicate. Clean history, low risk.",
    risk: "low",
    amount: "$44.00",
    when: "2h",
    status: "pending",
    unread: false,
  },
  {
    id: 9006,
    source: "coder",
    icon: "github",
    title: "Approve deploy — trial-to-paid funnel tweak",
    context: "aescripts/storefront · Buildkite",
    detail: "Adds a one-click 'activate full license' CTA in the 14-day trial nag. Storefront-only, behind a flag. Low blast radius.",
    risk: "low",
    when: "3h",
    status: "approved",
    unread: false,
  },
  {
    id: 9007,
    source: "ops",
    icon: "ticket",
    title: "Auto-reply 14 'key not working in AE 2024' tickets",
    context: "support · version-compat cluster",
    detail: "Batch the standard 'update to license-manager 3.2 + re-activate' reply to 14 buyers hitting the AE 2024 host-id bug. Templated, resolved by PR #214 once shipped.",
    risk: "low",
    when: "5h",
    status: "approved",
    unread: false,
  },
];

export const SEED_FEED: FeedPost[] = [
  { id: 1, author: "piracy-scan", role: "cron · Hermes", kind: "cron", body: "Nightly piracy sweep: 9 cracked 'Flow' activations from one keygen seed; revoke queued for approval.", when: "6:00 AM" },
  { id: 2, author: "Lloyd", role: "Author — Flow", kind: "human", body: "Saw the piracy alert — are my legit sales affected by the revoke? Don't want real customers locked out.", when: "8:12 AM", askedAi: true },
  { id: 3, author: "AEbot", role: "AI · replied", kind: "ai", body: "No — the revoke is scoped to the 9 keys sharing the cracked seed. Your 2,140 legit Flow activations are untouched. I confirmed each against a real purchase before flagging.", when: "8:12 AM" },
  { id: 4, author: "Maria", role: "Support", kind: "human", body: "The AE 2024 activation fix (PR #214) clears the version-compat ticket spike once it ships — 14 tickets auto-close.", when: "8:30 AM" },
];
