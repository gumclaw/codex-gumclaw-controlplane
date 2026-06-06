"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  SCENARIO,
  TELEGRAM_STEER,
  TELEGRAM_STEER_ACK,
  type Step,
} from "./scenario";
import { Icon, type IconName } from "./Icons";

type Approval = {
  stepId: number;
  label: string;
  detail: string;
  risk: "low" | "medium" | "high";
  source: "codex" | "gumclaw";
  status: "pending" | "approved" | "denied";
};

type Tab = "health" | "chat" | "approvals" | "feed" | "settings";

// Each tab is a thin native skin over a system we already run.
const TAB_BACKING: Record<Tab, string> = {
  health: "Metabase dashboards",
  chat: "Telegram",
  approvals: "GitHub",
  feed: "Crons · Hermes",
  settings: "GitHub · Hermes",
};

const TAB_ICON: Record<Tab, IconName> = {
  health: "heart",
  chat: "message",
  approvals: "seal-check",
  feed: "feed",
  settings: "gear",
};

const ACTOR_META: Record<
  string,
  { name: string; color: string; bg: string; icon: IconName }
> = {
  codex: { name: "Codex", color: "var(--codex)", bg: "var(--codex-bg)", icon: "command" },
  gumclaw: { name: "Gumclaw", color: "var(--gumclaw)", bg: "var(--gumclaw-bg)", icon: "sparkles" },
  user: { name: "You", color: "var(--ink)", bg: "var(--panel3)", icon: "user" },
  system: { name: "System", color: "var(--mut)", bg: "var(--panel2)", icon: "wrench" },
};

export default function ControlPlane() {
  const [tab, setTab] = useState<Tab>("health");

  // ---- chat demo state (lifted to the shell so it survives tab switches) ----
  const [steps, setSteps] = useState<Step[]>([]);
  const [cursor, setCursor] = useState(0);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [playing, setPlaying] = useState(false);
  const [toolAvailable, setToolAvailable] = useState(false);
  const [steered, setSteered] = useState(false);
  const [highlightLink, setHighlightLink] = useState<number | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  const total = SCENARIO.length;

  const pushStep = useCallback((s: Step) => {
    setSteps((prev) => [...prev, s]);
    if (s.kind === "tool_register") setToolAvailable(true);
    if (s.approval) {
      setApprovals((prev) => [
        ...prev,
        {
          stepId: s.id,
          label: s.approval!.label,
          detail: s.approval!.detail,
          risk: s.approval!.risk,
          source: s.approval!.source,
          status: "pending",
        },
      ]);
    }
  }, []);

  const advance = useCallback(() => {
    setCursor((c) => {
      if (c >= total) return c;
      pushStep(SCENARIO[c]);
      return c + 1;
    });
  }, [pushStep, total]);

  // autoplay
  useEffect(() => {
    if (!playing) return;
    if (cursor >= total) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(advance, 1300);
    return () => clearTimeout(t);
  }, [playing, cursor, total, advance]);

  // autoscroll the thread to the latest step
  useEffect(() => {
    if (tab !== "chat") return;
    const el = threadRef.current;
    if (!el) return;
    const last = el.lastElementChild as HTMLElement | null;
    last?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [steps, tab]);

  const resolveApproval = (stepId: number, status: "approved" | "denied") =>
    setApprovals((prev) =>
      prev.map((a) => (a.stepId === stepId ? { ...a, status } : a)),
    );

  const reset = () => {
    setSteps([]);
    setCursor(0);
    setApprovals([]);
    setPlaying(false);
    setToolAvailable(false);
    setSteered(false);
    setHighlightLink(null);
  };

  const askGumclaw = () => {
    if (cursor < 6) {
      const upto = SCENARIO.slice(cursor, 6);
      upto.forEach(pushStep);
      setCursor(6);
    } else {
      advance();
    }
  };

  const fireTelegramSteer = () => {
    if (steered) return;
    setSteered(true);
    pushStep(TELEGRAM_STEER);
    setTimeout(() => pushStep(TELEGRAM_STEER_ACK), 700);
  };

  const pendingCount = approvals.filter((a) => a.status === "pending").length;
  const started = steps.length > 0;
  const done = cursor >= total;

  const titles: Record<Tab, string> = {
    health: "Health",
    chat: "Codex × Gumclaw",
    approvals: "Approvals",
    feed: "Feed",
    settings: "Settings",
  };

  return (
    <div className="cp-phone">
      {/* status / title bar */}
      <header className="cp-appbar">
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {tab === "chat" ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 800, fontSize: 17 }}>
                <Icon name="command" size={17} color="var(--codex)" />
                <span style={{ color: "var(--dim)", fontWeight: 500 }}>×</span>
                <Icon name="sparkles" size={17} color="var(--gumclaw)" />
              </span>
            ) : (
              <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: "-0.02em" }}>
                {titles[tab]}
              </span>
            )}
          </div>
          <span className="mono" style={{ fontSize: 10, color: "var(--dim)" }}>
            backed by {TAB_BACKING[tab]}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Pill on={toolAvailable} label="ask_gumclaw" onColor="var(--gumclaw)" dimLabel="tool" />
          {pendingCount > 0 && (
            <span className="cp-badge" style={{ background: "var(--amb)", color: "#221a0a" }}>
              {pendingCount}
            </span>
          )}
        </div>
      </header>

      {/* scrollable content */}
      <main className="cp-content">
        {tab === "health" && (
          <HealthTab
            pendingCount={pendingCount}
            progress={cursor}
            total={total}
            onOpenChat={() => setTab("chat")}
            onOpenApprovals={() => setTab("approvals")}
          />
        )}

        {tab === "chat" && (
          <ChatTab
            steps={steps}
            started={started}
            done={done}
            playing={playing}
            toolAvailable={toolAvailable}
            threadRef={threadRef}
            highlightLink={highlightLink}
            setHighlightLink={setHighlightLink}
            onStart={advance}
            onAdvance={advance}
            onTogglePlay={() => setPlaying((p) => !p)}
            onAskGumclaw={askGumclaw}
            onReset={reset}
          />
        )}

        {tab === "approvals" && (
          <ApprovalsTab
            approvals={approvals}
            onResolve={resolveApproval}
            onHoverLink={setHighlightLink}
            onSteer={fireTelegramSteer}
            steered={steered}
            started={started}
          />
        )}

        {tab === "feed" && <FeedTab steps={steps} />}

        {tab === "settings" && <SettingsTab onReset={reset} />}
      </main>

      {/* bottom tab bar */}
      <nav className="cp-tabbar">
        <TabButton tab="health" active={tab} onClick={setTab} label="Health" />
        <TabButton tab="chat" active={tab} onClick={setTab} label="Chat" />
        <TabButton tab="approvals" active={tab} onClick={setTab} label="Approvals" badge={pendingCount} />
        <TabButton tab="feed" active={tab} onClick={setTab} label="Feed" />
        <TabButton tab="settings" active={tab} onClick={setTab} label="Settings" />
      </nav>
    </div>
  );
}

/* ===================== TAB BAR ===================== */

function TabButton({
  tab,
  active,
  onClick,
  label,
  badge,
}: {
  tab: Tab;
  active: Tab;
  onClick: (t: Tab) => void;
  label: string;
  badge?: number;
}) {
  const on = active === tab;
  return (
    <button
      onClick={() => onClick(tab)}
      className="cp-tabbtn"
      style={{ color: on ? "var(--codex)" : "var(--dim)" }}
    >
      <span style={{ position: "relative", lineHeight: 1 }}>
        <Icon name={TAB_ICON[tab]} size={22} strokeWidth={on ? 2 : 1.7} fill={on ? "currentColor" : "none"} />
        {badge && badge > 0 ? <span className="cp-badge cp-badge-float">{badge}</span> : null}
      </span>
      <span style={{ fontSize: 10.5, fontWeight: on ? 700 : 500 }}>{label}</span>
    </button>
  );
}

/* ===================== HEALTH TAB ===================== */

function HealthTab({
  pendingCount,
  progress,
  total,
  onOpenChat,
  onOpenApprovals,
}: {
  pendingCount: number;
  progress: number;
  total: number;
  onOpenChat: () => void;
  onOpenApprovals: () => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingBottom: 8 }}>
      <div className="mono" style={{ fontSize: 11, color: "var(--dim)", marginTop: 2 }}>
        Tuesday, Jun 2 · operational vitals
      </div>

      {/* activity rings hero */}
      <Card>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <ActivityRings
            rings={[
              { value: 0.95, color: "var(--gumclaw)" },
              { value: 0.78, color: "var(--codex)" },
              { value: 0.42, color: "var(--grn)" },
            ]}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            <RingLegend color="var(--gumclaw)" label="Risk automated" value="95%" />
            <RingLegend color="var(--codex)" label="Tickets auto-handled" value="78%" />
            <RingLegend color="var(--grn)" label="Escalated to human" value="6" />
          </div>
        </div>
      </Card>

      {/* vitals grid */}
      <div className="cp-vitals">
        <Vital icon="shield" tint="var(--gumclaw)" value="$1.84k" label="Refunds today" sub="23 of 24 · 1 held for fraud" />
        <Vital icon="ticket" tint="var(--codex)" value="142" label="Support tickets" sub="111 auto-replied · 31 open" />
        <Vital
          icon="clock"
          tint={pendingCount > 0 ? "var(--amb)" : "var(--grn)"}
          value={String(pendingCount)}
          label="Approvals pending"
          sub={pendingCount > 0 ? "tap to review" : "all clear"}
          onClick={onOpenApprovals}
        />
        <Vital icon="flag" tint="var(--red)" value="1" label="Fraud holds" sub="r***@proton.me · review" />
        <Vital icon="cpu" tint="var(--grn)" value="2 / 2" label="Agents online" sub="Codex · Gumclaw" />
        <Vital icon="dollar" tint="var(--ink)" value="$20.7M" label="GMV protected" sub="2025 · up from $17.8M" />
      </div>

      {/* active task strip */}
      <Card onClick={onOpenChat}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ display: "flex", color: "var(--codex)" }}>
            <Icon name="message" size={22} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Active thread · GUMROAD-2271</div>
            <div className="mono" style={{ fontSize: 11, color: "var(--mut)" }}>
              duplicate-charge fix · Codex / Gumclaw handoff
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--codex)" }}>
              {progress}/{total}
            </span>
            <Icon name="chevron-right" size={16} color="var(--dim)" />
          </div>
        </div>
      </Card>

      <div className="mono" style={{ fontSize: 10.5, color: "var(--dim)", textAlign: "center", paddingTop: 2 }}>
        prototype · numbers illustrative
      </div>
    </div>
  );
}

function ActivityRings({ rings }: { rings: { value: number; color: string }[] }) {
  const size = 116;
  const stroke = 11;
  const gap = 5;
  const cx = size / 2;
  const cy = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
      {rings.map((r, i) => {
        const radius = cx - stroke / 2 - i * (stroke + gap);
        const circ = 2 * Math.PI * radius;
        return (
          <g key={i} transform={`rotate(-90 ${cx} ${cy})`}>
            <circle cx={cx} cy={cy} r={radius} fill="none" stroke="var(--line)" strokeWidth={stroke} />
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={r.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - r.value)}
            />
          </g>
        );
      })}
    </svg>
  );
}

function RingLegend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ width: 9, height: 9, borderRadius: 999, background: color, flexShrink: 0 }} />
      <span style={{ fontSize: 12.5, color: "var(--mut)" }}>{label}</span>
      <span style={{ fontSize: 13.5, fontWeight: 800, color }}>{value}</span>
    </div>
  );
}

function Vital({
  icon,
  tint,
  value,
  label,
  sub,
  onClick,
}: {
  icon: IconName;
  tint: string;
  value: string;
  label: string;
  sub: string;
  onClick?: () => void;
}) {
  return (
    <div onClick={onClick} className="cp-vital" style={{ cursor: onClick ? "pointer" : "default" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 7 }}>
        <Icon name={icon} size={15} color={tint} />
        <span className="mono" style={{ fontSize: 10.5, color: "var(--mut)", textTransform: "uppercase", letterSpacing: ".03em" }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: 23, fontWeight: 800, color: tint, letterSpacing: "-0.02em" }}>{value}</div>
      <div className="mono" style={{ fontSize: 10.5, color: "var(--dim)", marginTop: 3 }}>
        {sub}
      </div>
    </div>
  );
}

/* ===================== CHAT TAB ===================== */

function ChatTab({
  steps,
  started,
  done,
  playing,
  toolAvailable,
  threadRef,
  highlightLink,
  setHighlightLink,
  onStart,
  onAdvance,
  onTogglePlay,
  onAskGumclaw,
  onReset,
}: {
  steps: Step[];
  started: boolean;
  done: boolean;
  playing: boolean;
  toolAvailable: boolean;
  threadRef: React.RefObject<HTMLDivElement | null>;
  highlightLink: number | null;
  setHighlightLink: (id: number | null) => void;
  onStart: () => void;
  onAdvance: () => void;
  onTogglePlay: () => void;
  onAskGumclaw: () => void;
  onReset: () => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div ref={threadRef} style={{ flex: 1 }}>
        {!started && <EmptyState onStart={onStart} />}
        {steps.map((s) => (
          <ThreadItem key={`${s.id}-${s.kind}`} step={s} highlightLink={highlightLink} onHoverLink={setHighlightLink} />
        ))}
      </div>

      {/* sticky composer */}
      <div className="cp-composer">
        {!started ? (
          <button onClick={onStart} style={{ ...btnPrimary, flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
            <Icon name="play" size={15} fill="currentColor" /> Start demo
          </button>
        ) : (
          <>
            <button onClick={onTogglePlay} style={{ ...(playing ? btnGhost : btnPrimary), display: "inline-flex", alignItems: "center", gap: 6 }} disabled={done}>
              <Icon name={playing ? "pause" : done ? "check" : "play"} size={15} fill={done ? "none" : "currentColor"} />
            </button>
            <button onClick={onAdvance} style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }} disabled={done || playing}>
              Step <Icon name="arrow-right" size={14} />
            </button>
          </>
        )}
        <button onClick={onAskGumclaw} style={{ ...(toolAvailable ? btnGumclaw : btnGumclawDim), display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Icon name="sparkles" size={14} /> Ask
        </button>
        <div style={{ flex: 1 }} />
        <button onClick={onReset} style={{ ...btnText, display: "inline-flex", alignItems: "center" }} title="Reset">
          <Icon name="reset" size={16} />
        </button>
      </div>
    </div>
  );
}

/* ===================== APPROVALS TAB (backed by GitHub) ===================== */

function ApprovalsTab({
  approvals,
  onResolve,
  onHoverLink,
  onSteer,
  steered,
  started,
}: {
  approvals: Approval[];
  onResolve: (id: number, s: "approved" | "denied") => void;
  onHoverLink: (id: number | null) => void;
  onSteer: () => void;
  steered: boolean;
  started: boolean;
}) {
  const pending = approvals.filter((a) => a.status === "pending").length;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Icon name="github" size={22} color="var(--ink)" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>GitHub review queue</div>
            <div className="mono" style={{ fontSize: 11, color: "var(--mut)" }}>
              PR sign-offs + side-effect approvals · one inbox
            </div>
          </div>
          <span
            className="cp-badge"
            style={{ background: pending > 0 ? "var(--amb)" : "var(--line2)", color: pending > 0 ? "#221a0a" : "var(--dim)" }}
          >
            {pending}
          </span>
        </div>
      </Card>

      <SectionLabel>Pending · both agents</SectionLabel>
      <ApprovalsPanel approvals={approvals} onResolve={onResolve} onHoverLink={onHoverLink} />

      <SectionLabel>Steer mid-review · Telegram</SectionLabel>
      <TelegramPanel onSteer={onSteer} steered={steered} started={started} />
    </div>
  );
}

/* ===================== FEED TAB (team space; AI may or may not chime in) ===================== */

type FeedPost = {
  id: number;
  author: string;
  role: string;
  kind: "human" | "ai" | "cron";
  body: string;
  when: string;
  askedAi?: boolean;
};

const SEED_FEED: FeedPost[] = [
  {
    id: 1,
    author: "risk-queue-review",
    role: "cron · Hermes",
    kind: "cron",
    body: "Daily risk sweep: 31 sellers triaged, 1 flagged for manual review.",
    when: "6:00 AM",
  },
  {
    id: 2,
    author: "Steven",
    role: "Finance",
    kind: "human",
    body: "Are the duplicate-charge refunds from this morning going to hit the June numbers or July?",
    when: "8:12 AM",
    askedAi: true,
  },
  {
    id: 3,
    author: "Gumclaw",
    role: "AI · replied",
    kind: "ai",
    body: "June. All 23 refunds settled today (Jun 2) totalling $1,847.12, so they net against June GMV. The 1 held fraud case isn't refunded, so it won't move either month.",
    when: "8:12 AM",
  },
  {
    id: 4,
    author: "Ershad",
    role: "Eng",
    kind: "human",
    body: "Nice. Shipping the idempotency-key fix behind PR #5431 — once it merges this class of bug is gone.",
    when: "8:30 AM",
  },
];

function FeedTab({ steps }: { steps: Step[] }) {
  const [posts, setPosts] = useState<FeedPost[]>(SEED_FEED);
  const [draft, setDraft] = useState("");
  const [askAi, setAskAi] = useState(true);
  const nextId = useRef(100);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [posts]);

  // surface live demo events into the feed as system posts
  const liveEvents = steps
    .filter((s) => s.kind === "handoff" || s.kind === "callback")
    .slice(-2)
    .map<FeedPost>((s) => ({
      id: 1000 + s.id,
      author: s.title ?? "thread",
      role: "thread event",
      kind: "cron",
      body: s.body ?? "",
      when: "now",
    }));

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    const id = nextId.current++;
    setPosts((p) => [
      ...p,
      { id, author: "You", role: "Team", kind: "human", body: text, when: "now", askedAi: askAi },
    ]);
    setDraft("");
    if (askAi) {
      const replyId = nextId.current++;
      setTimeout(() => {
        setPosts((p) => [
          ...p,
          {
            id: replyId,
            author: "Gumclaw",
            role: "AI · replied",
            kind: "ai",
            body: "Picking this up — I can pull the exact figures and post them back here. (Demo: wire me to the real data layer and this becomes a live answer.)",
            when: "now",
          },
        ]);
      }, 900);
    }
  };

  const all = [...posts, ...liveEvents];

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
        <div className="mono" style={{ fontSize: 11, color: "var(--dim)", marginTop: 2 }}>
          Team feed · everyone posts, the AI listens — and answers when asked
        </div>
        {all.map((p) => (
          <FeedItem key={p.id} post={p} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* composer with AI-respond toggle */}
      <div className="cp-composer" style={{ flexDirection: "column", alignItems: "stretch", gap: 9 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Post to the team…"
            className="cp-input"
          />
          <button onClick={submit} style={{ ...btnPrimary, display: "inline-flex", alignItems: "center", gap: 6 }} disabled={!draft.trim()}>
            <Icon name="send" size={15} />
          </button>
        </div>
        <button
          onClick={() => setAskAi((v) => !v)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            alignSelf: "flex-start",
            background: "transparent",
            border: "none",
            color: askAi ? "var(--gumclaw)" : "var(--dim)",
            fontSize: 12,
            padding: "2px 0",
          }}
        >
          <span className="cp-mini-toggle" style={{ background: askAi ? "var(--gumclaw)" : "var(--line2)" }}>
            <span className="cp-mini-knob" style={{ left: askAi ? 15 : 3 }} />
          </span>
          <Icon name="sparkles" size={13} />
          {askAi ? "AI will respond to this post" : "AI stays quiet — team only"}
        </button>
      </div>
    </div>
  );
}

function FeedItem({ post }: { post: FeedPost }) {
  const tint =
    post.kind === "ai" ? "var(--gumclaw)" : post.kind === "cron" ? "var(--grn)" : "var(--codex)";
  const icon: IconName = post.kind === "ai" ? "sparkles" : post.kind === "cron" ? "repeat" : "user";
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", animation: "slidein .3s ease" }}>
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 9,
          background: post.kind === "ai" ? "var(--gumclaw-bg)" : "var(--panel3)",
          border: `1px solid ${tint}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          color: tint,
        }}
      >
        <Icon name={icon} size={15} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2 }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: tint }}>{post.author}</span>
          <span className="mono" style={{ fontSize: 10, color: "var(--dim)" }}>{post.role}</span>
          <div style={{ flex: 1 }} />
          <span className="mono" style={{ fontSize: 10, color: "var(--dim)" }}>{post.when}</span>
        </div>
        <div
          style={{
            fontSize: 13,
            color: "var(--ink)",
            background: post.kind === "ai" ? "var(--gumclaw-bg)" : "var(--panel)",
            border: `1px solid ${post.kind === "ai" ? "var(--gumclaw)" : "var(--line)"}`,
            borderRadius: 12,
            padding: "9px 12px",
          }}
        >
          {post.body}
          {post.kind === "human" && (
            <div className="mono" style={{ fontSize: 10, color: post.askedAi ? "var(--gumclaw)" : "var(--dim)", marginTop: 6, display: "inline-flex", alignItems: "center", gap: 5 }}>
              <Icon name="sparkles" size={11} />
              {post.askedAi ? "asked the AI" : "team only"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ===================== SETTINGS TAB ===================== */

function SettingsTab({ onReset }: { onReset: () => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SectionLabel>Connected</SectionLabel>
      <Card>
        <SettingRow icon="command" name="Codex" detail="SWE agent · --full-auto" status="online" />
        <Divider />
        <SettingRow icon="sparkles" name="Gumclaw" detail="ops agent · risk + support" status="online" />
        <Divider />
        <SettingRow icon="send" name="Telegram" detail="@gumclaw_bot · control plane" status="online" />
        <Divider />
        <SettingRow icon="github" name="GitHub" detail="antiwork · PRs + approvals" status="online" />
      </Card>

      <SectionLabel>Automation</SectionLabel>
      <Card>
        <ToggleRow label="Require approval for real-money side-effects" on />
        <Divider />
        <ToggleRow label="Auto-hold refunds over $200" on />
        <Divider />
        <ToggleRow label="AI may reply in the team feed" on />
        <Divider />
        <ToggleRow label="Autoplay demo scenario" on={false} />
      </Card>

      <SectionLabel>Demo</SectionLabel>
      <Card>
        <button onClick={onReset} style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "transparent", border: "none", color: "var(--red)", width: "100%", textAlign: "left", padding: "4px 0", fontSize: 13, fontWeight: 600 }}>
          <Icon name="reset" size={15} /> Reset scenario
        </button>
      </Card>

      <div className="mono" style={{ fontSize: 10.5, color: "var(--dim)", textAlign: "center" }}>
        Codex × Gumclaw control plane · prototype v0.3
      </div>
    </div>
  );
}

function SettingRow({ icon, name, detail, status }: { icon: IconName; name: string; detail: string; status: "online" | "off" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "4px 0" }}>
      <Icon name={icon} size={18} color="var(--mut)" />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{name}</div>
        <div className="mono" style={{ fontSize: 11, color: "var(--mut)" }}>{detail}</div>
      </div>
      <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <span style={{ width: 7, height: 7, borderRadius: 999, background: status === "online" ? "var(--grn)" : "var(--dim)" }} />
        <span className="mono" style={{ fontSize: 10.5, color: status === "online" ? "var(--grn)" : "var(--dim)" }}>
          {status}
        </span>
      </span>
    </div>
  );
}

function ToggleRow({ label, on }: { label: string; on: boolean }) {
  const [v, setV] = useState(on);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "4px 0" }}>
      <div style={{ flex: 1, fontSize: 13 }}>{label}</div>
      <button
        onClick={() => setV((x) => !x)}
        style={{
          width: 42,
          height: 25,
          borderRadius: 999,
          border: "none",
          background: v ? "var(--grn)" : "var(--line2)",
          position: "relative",
          transition: "background .15s",
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 3,
            left: v ? 20 : 3,
            width: 19,
            height: 19,
            borderRadius: 999,
            background: "#fff",
            transition: "left .15s",
          }}
        />
      </button>
    </div>
  );
}

/* ===================== SHARED PRIMITIVES ===================== */

function Card({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 16,
        padding: 14,
        cursor: onClick ? "pointer" : "default",
      }}
    >
      {children}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="mono"
      style={{ fontSize: 11, color: "var(--mut)", textTransform: "uppercase", letterSpacing: ".05em", marginTop: 2 }}
    >
      {children}
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: "var(--line)", margin: "8px 0" }} />;
}

function Pill({ on, label, onColor, dimLabel }: { on: boolean; label: string; onColor: string; dimLabel: string }) {
  return (
    <span
      className="mono"
      style={{
        fontSize: 10.5,
        padding: "3px 8px",
        borderRadius: 999,
        border: "1px solid var(--line2)",
        color: on ? onColor : "var(--dim)",
        background: on ? "var(--panel3)" : "transparent",
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: 999,
          background: on ? onColor : "var(--dim)",
          animation: on ? "pulse 1.8s infinite" : "none",
        }}
      />
      {on ? label : dimLabel}
    </span>
  );
}

function EmptyState({ onStart }: { onStart: () => void }) {
  return (
    <div
      style={{
        minHeight: 380,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        color: "var(--mut)",
        gap: 14,
        padding: "0 6px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Icon name="command" size={30} color="var(--codex)" />
        <Icon name="swap" size={22} color="var(--dim)" />
        <Icon name="sparkles" size={30} color="var(--gumclaw)" />
      </div>
      <div style={{ maxWidth: 320, fontSize: 14 }}>
        One linked thread. Codex writes the code; Gumclaw makes the operational
        calls. Handoffs are first-class events and side-effects are approved in
        the Approvals tab.
      </div>
      <button onClick={onStart} style={{ ...btnPrimary, fontSize: 15, padding: "12px 26px", marginTop: 4, display: "inline-flex", alignItems: "center", gap: 8 }}>
        <Icon name="play" size={15} fill="currentColor" /> Start demo
      </button>
    </div>
  );
}

function ThreadItem({
  step,
  highlightLink,
  onHoverLink,
}: {
  step: Step;
  highlightLink: number | null;
  onHoverLink: (id: number | null) => void;
}) {
  const isLinkHot = highlightLink != null && (step.id === highlightLink || step.linkedTo === highlightLink);

  if (step.kind === "handoff" || step.kind === "callback") {
    const toGumclaw = step.kind === "handoff";
    return (
      <div style={{ animation: "slidein .3s ease", margin: "14px 0" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 14px",
            borderRadius: 12,
            border: `1px solid ${toGumclaw ? "var(--gumclaw)" : "var(--codex)"}`,
            background: `linear-gradient(100deg, ${
              toGumclaw ? "var(--codex-bg)" : "var(--gumclaw-bg)"
            }, ${toGumclaw ? "var(--gumclaw-bg)" : "var(--codex-bg)"})`,
          }}
        >
          <span style={{ display: "flex", color: toGumclaw ? "var(--gumclaw)" : "var(--codex)" }}>
            <Icon name="swap" size={18} />
          </span>
          <div style={{ flex: 1 }}>
            <div
              className="mono"
              style={{
                fontSize: 11,
                color: toGumclaw ? "var(--gumclaw)" : "var(--codex)",
                marginBottom: 3,
                letterSpacing: ".04em",
                textTransform: "uppercase",
              }}
            >
              {step.title} · {step.meta}
            </div>
            <div style={{ fontSize: 13.5, color: "var(--ink)" }}>{step.body}</div>
          </div>
        </div>
      </div>
    );
  }

  if (step.kind === "tool_register") {
    return (
      <div
        style={{
          animation: "slidein .3s ease",
          margin: "12px 0",
          display: "flex",
          gap: 10,
          alignItems: "flex-start",
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px dashed var(--gumclaw)",
          background: "var(--gumclaw-bg)",
        }}
      >
        <span style={{ display: "flex", color: "var(--gumclaw)", marginTop: 1 }}>
          <Icon name="plus" size={15} />
        </span>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--gumclaw)", marginBottom: 2 }}>
            tool injected: {step.title}() · {step.meta}
          </div>
          <div style={{ fontSize: 13, color: "var(--mut)" }}>{step.body}</div>
        </div>
      </div>
    );
  }

  if (step.kind === "telegram") {
    return (
      <div style={{ animation: "slidein .3s ease", margin: "12px 0" }}>
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
            padding: "11px 13px",
            borderRadius: 10,
            border: "1px solid var(--tg)",
            background: "#0d1a22",
          }}
        >
          <span style={{ display: "flex", color: "var(--tg)", marginTop: 1 }}>
            <Icon name="send" size={16} />
          </span>
          <div style={{ flex: 1 }}>
            <div className="mono" style={{ fontSize: 11, color: "var(--tg)", marginBottom: 3 }}>
              {step.title}
            </div>
            <div style={{ fontSize: 13.5, color: "var(--ink)" }}>“{step.body}”</div>
            <div className="mono" style={{ fontSize: 10, color: "var(--dim)", marginTop: 4 }}>
              {step.meta}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isTool = step.kind === "codex_tool" || step.kind === "gumclaw_action";
  const a = ACTOR_META[step.actor];
  return (
    <div
      onMouseEnter={() => step.linkedTo && onHoverLink(step.linkedTo)}
      onMouseLeave={() => onHoverLink(null)}
      style={{
        animation: "slidein .3s ease",
        margin: "12px 0",
        display: "flex",
        gap: 10,
        outline: isLinkHot ? "1px solid var(--amb)" : "none",
        outlineOffset: 4,
        borderRadius: 8,
      }}
    >
      <div
        style={{
          width: 26,
          height: 26,
          borderRadius: 7,
          background: a.bg,
          border: `1px solid ${a.color}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          color: a.color,
        }}
      >
        <Icon name={a.icon} size={14} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: a.color }}>{a.name}</span>
          {step.linkedTo && (
            <span className="mono" style={{ fontSize: 10, color: "var(--amb)", display: "inline-flex", alignItems: "center", gap: 3 }} title="linked transcript reference">
              <Icon name="link" size={10} /> #{step.linkedTo}
            </span>
          )}
          {step.meta && !step.linkedTo && (
            <span className="mono" style={{ fontSize: 10, color: "var(--dim)" }}>
              {step.meta}
            </span>
          )}
        </div>
        {isTool ? (
          <div
            className="mono"
            style={{
              fontSize: 12.5,
              background: "var(--bg)",
              border: "1px solid var(--line2)",
              borderRadius: 8,
              padding: "8px 10px",
              color: step.actor === "gumclaw" ? "var(--gumclaw)" : "var(--codex)",
              overflowX: "auto",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "var(--dim)" }}>
              <Icon name={step.actor === "gumclaw" ? "sparkles" : "command"} size={12} />
              {step.actor === "gumclaw" ? "action" : "exec"}
            </span>{" "}
            {step.title}
            {step.body && <div style={{ color: "var(--mut)", marginTop: 5, fontSize: 12 }}>{step.body}</div>}
            {step.approval && (
              <div style={{ color: "var(--amb)", marginTop: 6, fontSize: 11, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Icon name="clock" size={12} /> waiting on approval (Approvals tab)
              </div>
            )}
          </div>
        ) : (
          <div style={{ fontSize: 13.5, color: "var(--ink)" }}>{step.body}</div>
        )}
      </div>
    </div>
  );
}

function ApprovalsPanel({
  approvals,
  onResolve,
  onHoverLink,
}: {
  approvals: Approval[];
  onResolve: (id: number, s: "approved" | "denied") => void;
  onHoverLink: (id: number | null) => void;
}) {
  const riskColor = (r: string) =>
    r === "high" ? "var(--red)" : r === "medium" ? "var(--amb)" : "var(--grn)";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {approvals.length === 0 && (
        <Card>
          <div style={{ fontSize: 12.5, color: "var(--dim)", padding: "10px 4px", textAlign: "center" }}>
            No approvals yet. Codex commands and Gumclaw side-effects both land here.
          </div>
        </Card>
      )}
      {approvals.map((a) => {
        const src = ACTOR_META[a.source];
        return (
          <div
            key={a.stepId}
            onMouseEnter={() => onHoverLink(a.stepId)}
            onMouseLeave={() => onHoverLink(null)}
            style={{
              border: "1px solid var(--line2)",
              borderRadius: 12,
              padding: 12,
              background: "var(--panel)",
              opacity: a.status === "pending" ? 1 : 0.6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <span className="mono" style={{ fontSize: 10, color: src.color, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Icon name={src.icon} size={11} /> {src.name}
              </span>
              <span
                className="mono"
                style={{
                  fontSize: 9.5,
                  color: riskColor(a.risk),
                  border: `1px solid ${riskColor(a.risk)}`,
                  borderRadius: 999,
                  padding: "1px 6px",
                  textTransform: "uppercase",
                }}
              >
                {a.risk}
              </span>
              <div style={{ flex: 1 }} />
              {a.status !== "pending" && (
                <span
                  className="mono"
                  style={{ fontSize: 10, color: a.status === "approved" ? "var(--grn)" : "var(--red)", display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <Icon name={a.status === "approved" ? "check" : "x"} size={11} />
                  {a.status === "approved" ? "approved" : "denied"}
                </span>
              )}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3 }}>{a.label}</div>
            <div className="mono" style={{ fontSize: 11, color: "var(--mut)", marginBottom: 9 }}>
              {a.detail}
            </div>
            {a.status === "pending" && (
              <div style={{ display: "flex", gap: 7 }}>
                <button
                  onClick={() => onResolve(a.stepId, "approved")}
                  style={{ ...btnTiny, color: "var(--grn)", borderColor: "var(--grn)", flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5 }}
                >
                  <Icon name="check" size={13} /> Approve
                </button>
                <button
                  onClick={() => onResolve(a.stepId, "denied")}
                  style={{ ...btnTiny, color: "var(--red)", borderColor: "var(--line2)", flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5 }}
                >
                  <Icon name="x" size={13} /> Deny
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TelegramPanel({
  onSteer,
  steered,
  started,
}: {
  onSteer: () => void;
  steered: boolean;
  started: boolean;
}) {
  return (
    <Card>
      <div style={{ fontSize: 12.5, color: "var(--mut)", marginBottom: 12 }}>
        You talk here, it steers Codex there. Send a directive mid-run and both
        agents re-plan on the same thread.
      </div>
      <div
        style={{
          background: "#0d1a22",
          border: "1px solid var(--line2)",
          borderRadius: 10,
          padding: 10,
          marginBottom: 11,
        }}
      >
        <div className="mono" style={{ fontSize: 10, color: "var(--tg)", marginBottom: 4 }}>
          @gumclaw_bot
        </div>
        <div style={{ fontSize: 12.5, color: steered ? "var(--ink)" : "var(--dim)" }}>
          {steered
            ? "“hold all refunds over $200 for my eyes — just queue them”"
            : "draft: hold all refunds over $200 for my eyes…"}
        </div>
      </div>
      <button
        onClick={onSteer}
        disabled={!started || steered}
        style={{
          ...btnTg,
          opacity: !started || steered ? 0.5 : 1,
          cursor: !started || steered ? "default" : "pointer",
          width: "100%",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 7,
        }}
      >
        <Icon name={steered ? "check" : "send"} size={15} />
        {steered ? "steering applied" : "Send & steer Codex"}
      </button>
    </Card>
  );
}

/* ---------- styles ---------- */
const btnBase: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  borderRadius: 10,
  padding: "10px 14px",
  border: "1px solid var(--line2)",
  transition: "transform .1s, background .15s",
};
const btnPrimary: React.CSSProperties = {
  ...btnBase,
  background: "var(--codex)",
  color: "#06101f",
  border: "1px solid var(--codex)",
};
const btnGhost: React.CSSProperties = { ...btnBase, background: "var(--panel3)", color: "var(--ink)" };
const btnGumclaw: React.CSSProperties = {
  ...btnBase,
  background: "var(--gumclaw)",
  color: "#1a0a17",
  border: "1px solid var(--gumclaw)",
};
const btnGumclawDim: React.CSSProperties = {
  ...btnBase,
  background: "transparent",
  color: "var(--dim)",
  border: "1px dashed var(--line2)",
};
const btnText: React.CSSProperties = {
  ...btnBase,
  background: "transparent",
  color: "var(--mut)",
  border: "1px solid transparent",
};
const btnTiny: React.CSSProperties = {
  fontSize: 11.5,
  fontWeight: 700,
  borderRadius: 8,
  padding: "7px 11px",
  border: "1px solid var(--line2)",
  background: "var(--panel3)",
};
const btnTg: React.CSSProperties = {
  ...btnBase,
  background: "var(--tg)",
  color: "#04121a",
  border: "1px solid var(--tg)",
};
