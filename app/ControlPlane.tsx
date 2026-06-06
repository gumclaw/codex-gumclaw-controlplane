"use client";

import { useState, useEffect, useRef } from "react";
import { Icon, type IconName } from "./Icons";
import { BRAND, SEED_APPROVALS, SEED_FEED, SEED_CHAT, VITALS, RINGS, type Item, type FeedPost, type ChatMsg } from "./brand";

type Tab = "health" | "chat" | "approvals" | "feed" | "settings";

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
  coder: { name: BRAND.coder, color: "var(--codex)", bg: "var(--codex-bg)", icon: "command" },
  ops: { name: BRAND.agent, color: "var(--accent)", bg: "var(--accent-bg)", icon: "sparkles" },
  user: { name: "You", color: "var(--ink)", bg: "var(--panel3)", icon: "user" },
};

const SEED_UNREAD_COUNT = SEED_APPROVALS.filter((i) => i.unread && i.status === "pending").length;

export default function ControlPlane() {
  const [tab, setTab] = useState<Tab>("approvals");
  const inboxBadge = SEED_UNREAD_COUNT;

  const titles: Record<Tab, string> = {
    health: "Health",
    chat: BRAND.agent,
    approvals: "Approvals",
    feed: "Feed",
    settings: "Settings",
  };

  return (
    <div className="cp-phone">
      <header className="cp-appbar">
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {tab === "chat" ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 800, fontSize: 17 }}>
                <Icon name="sparkles" size={17} color="var(--accent)" />
                {BRAND.agent}
              </span>
            ) : (
              <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: "-0.02em" }}>{titles[tab]}</span>
            )}
          </div>
          <span className="mono" style={{ fontSize: 10, color: "var(--dim)" }}>
            backed by {BRAND.backing[tab]}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Pill on label={BRAND.product} onColor="var(--accent)" dimLabel={BRAND.product} />
          {inboxBadge > 0 && (
            <span className="cp-badge" style={{ background: "var(--amb)", color: "#221a0a" }}>
              {inboxBadge}
            </span>
          )}
        </div>
      </header>

      <main className="cp-content">
        {tab === "health" && <HealthTab onOpenChat={() => setTab("chat")} onOpenApprovals={() => setTab("approvals")} />}
        {tab === "chat" && <ChatTab />}
        {tab === "approvals" && <ApprovalsTab />}
        {tab === "feed" && <FeedTab />}
        {tab === "settings" && <SettingsTab />}
      </main>

      <nav className="cp-tabbar">
        <TabButton tab="health" active={tab} onClick={setTab} label="Health" />
        <TabButton tab="chat" active={tab} onClick={setTab} label={BRAND.agent} />
        <TabButton tab="approvals" active={tab} onClick={setTab} label="Approvals" badge={inboxBadge} />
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
    <button onClick={() => onClick(tab)} className="cp-tabbtn" style={{ color: on ? "var(--accent)" : "var(--dim)" }}>
      <span style={{ position: "relative", lineHeight: 1 }}>
        <Icon name={TAB_ICON[tab]} size={22} strokeWidth={on ? 2 : 1.7} fill={on ? "currentColor" : "none"} />
        {badge && badge > 0 ? <span className="cp-badge cp-badge-float">{badge}</span> : null}
      </span>
      <span style={{ fontSize: 10, fontWeight: on ? 700 : 500, whiteSpace: "nowrap" }}>{label}</span>
    </button>
  );
}

/* ===================== HEALTH TAB ===================== */

function HealthTab({ onOpenChat, onOpenApprovals }: { onOpenChat: () => void; onOpenApprovals: () => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingBottom: 8 }}>
      <div className="mono" style={{ fontSize: 11, color: "var(--dim)", marginTop: 2 }}>
        {BRAND.healthSub}
      </div>

      <Card>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <ActivityRings rings={RINGS.map((r) => ({ value: r.value, color: r.color }))} />
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {RINGS.map((r) => (
              <RingLegend key={r.label} color={r.color} label={r.label} value={r.value_label} />
            ))}
          </div>
        </div>
      </Card>

      <div className="cp-vitals">
        {VITALS.map((v) => (
          <Vital
            key={v.label}
            icon={v.icon}
            tint={v.tint}
            value={v.value}
            label={v.label}
            sub={v.sub}
            onClick={v.opensApprovals ? onOpenApprovals : undefined}
          />
        ))}
      </div>

      <Card onClick={onOpenChat}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ display: "flex", color: "var(--accent)" }}>
            <Icon name="sparkles" size={22} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Ask {BRAND.agent}</div>
            <div className="mono" style={{ fontSize: 11, color: "var(--mut)" }}>
              {BRAND.chatSub}
            </div>
          </div>
          <Icon name="chevron-right" size={16} color="var(--dim)" />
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

/* ===================== CHAT TAB (real usage surface) ===================== */

function ChatTab() {
  const [msgs, setMsgs] = useState<ChatMsg[]>(SEED_CHAT);
  const [draft, setDraft] = useState("");
  const nextId = useRef(500);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const id = nextId.current++;
    setMsgs((m) => [...m, { id, role: "user", body: text, when: "now" }]);
    setDraft("");
    const replyId = nextId.current++;
    setTimeout(() => {
      setMsgs((m) => [
        ...m,
        {
          id: replyId,
          role: "ops",
          body: BRAND.chatReply,
          when: "now",
        },
      ]);
    }, 700);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
        {msgs.map((m) => (
          <ChatBubble key={m.id} msg={m} />
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="cp-composer">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={`Ask ${BRAND.agent}…`}
          className="cp-input"
        />
        <button onClick={send} style={{ ...btnPrimary, display: "inline-flex", alignItems: "center", gap: 6 }} disabled={!draft.trim()}>
          <Icon name="send" size={15} />
        </button>
      </div>
    </div>
  );
}

function ChatBubble({ msg }: { msg: ChatMsg }) {
  const mine = msg.role === "user";
  const a = ACTOR_META[mine ? "user" : "ops"];
  return (
    <div style={{ display: "flex", gap: 9, alignItems: "flex-start", flexDirection: mine ? "row-reverse" : "row", animation: "slidein .3s ease" }}>
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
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
      <div style={{ maxWidth: "78%" }}>
        <div
          style={{
            fontSize: 13.5,
            color: "var(--ink)",
            background: mine ? "var(--panel3)" : "var(--accent-bg)",
            border: `1px solid ${mine ? "var(--line2)" : "var(--accent)"}`,
            borderRadius: 13,
            padding: "9px 12px",
            lineHeight: 1.5,
          }}
        >
          {msg.body}
        </div>
      </div>
    </div>
  );
}

/* ===================== APPROVALS TAB ===================== */

function ApprovalsTab() {
  const [seed, setSeed] = useState<Item[]>(SEED_APPROVALS);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [openId, setOpenId] = useState<number | null>(null);

  const unreadCount = seed.filter((i) => i.unread && i.status === "pending").length;
  const pendingCount = seed.filter((i) => i.status === "pending").length;
  const shown = filter === "unread" ? seed.filter((i) => i.unread) : seed;

  const resolve = (item: Item, status: "approved" | "denied") =>
    setSeed((prev) => prev.map((i) => (i.id === item.id ? { ...i, status, unread: false } : i)));
  const markRead = (item: Item) => setSeed((prev) => prev.map((i) => (i.id === item.id ? { ...i, unread: false } : i)));
  const markAllRead = () => setSeed((prev) => prev.map((i) => ({ ...i, unread: false })));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Icon name="github" size={22} color="var(--ink)" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Review inbox</div>
            <div className="mono" style={{ fontSize: 11, color: "var(--mut)" }}>
              {pendingCount} pending · {unreadCount} unread
            </div>
          </div>
          <button onClick={markAllRead} style={{ ...btnTiny, color: "var(--mut)", display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Icon name="check" size={12} /> Mark read
          </button>
        </div>
      </Card>

      <div className="cp-segment">
        <button className={filter === "all" ? "cp-seg on" : "cp-seg"} onClick={() => setFilter("all")}>
          All <span className="cp-seg-count">{seed.length}</span>
        </button>
        <button className={filter === "unread" ? "cp-seg on" : "cp-seg"} onClick={() => setFilter("unread")}>
          Unread <span className="cp-seg-count">{seed.filter((i) => i.unread).length}</span>
        </button>
      </div>

      <div className="cp-inbox">
        {shown.length === 0 && (
          <div style={{ fontSize: 12.5, color: "var(--dim)", textAlign: "center", padding: "22px 4px" }}>
            {filter === "unread" ? "Nothing unread — you're caught up." : "No items in the queue."}
          </div>
        )}
        {shown.map((item) => (
          <InboxRow
            key={item.id}
            item={item}
            open={openId === item.id}
            onToggle={() => {
              const next = openId === item.id ? null : item.id;
              setOpenId(next);
              if (next != null) markRead(item);
            }}
            onResolve={(s) => resolve(item, s)}
          />
        ))}
      </div>

      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <Icon name="send" size={18} color="var(--tg)" />
          <div style={{ flex: 1, fontSize: 12.5, color: "var(--mut)" }}>
            Steer mid-review from {BRAND.steerChannel}. Everything here also lands in your phone.
          </div>
        </div>
      </Card>
    </div>
  );
}

function InboxRow({
  item,
  open,
  onToggle,
  onResolve,
}: {
  item: Item;
  open: boolean;
  onToggle: () => void;
  onResolve: (s: "approved" | "denied") => void;
}) {
  const riskColor = item.risk === "high" ? "var(--red)" : item.risk === "medium" ? "var(--amb)" : "var(--grn)";
  const src = ACTOR_META[item.source];
  const resolved = item.status !== "pending";
  return (
    <div className="cp-inbox-row" style={{ opacity: resolved && !open ? 0.62 : 1 }}>
      <button className="cp-inbox-head" onClick={onToggle}>
        <span style={{ width: 8, height: 8, borderRadius: 999, flexShrink: 0, background: item.unread && !resolved ? "var(--accent)" : "transparent" }} />
        <span style={{ display: "flex", color: src.color, flexShrink: 0 }}>
          <Icon name={item.icon} size={16} />
        </span>
        <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
          <span
            style={{
              display: "block",
              fontSize: 13,
              fontWeight: item.unread && !resolved ? 700 : 600,
              color: "var(--ink)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {item.title}
          </span>
          <span className="mono" style={{ display: "block", fontSize: 10.5, color: "var(--mut)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {item.context}
          </span>
        </span>
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
          {resolved ? (
            <span className="mono" style={{ fontSize: 10, color: item.status === "approved" ? "var(--grn)" : "var(--red)", display: "inline-flex", alignItems: "center", gap: 3 }}>
              <Icon name={item.status === "approved" ? "check" : "x"} size={11} />
              {item.status}
            </span>
          ) : (
            <span style={{ width: 7, height: 7, borderRadius: 999, background: riskColor }} title={`${item.risk} risk`} />
          )}
          <span className="mono" style={{ fontSize: 10, color: "var(--dim)" }}>{item.when}</span>
        </span>
      </button>

      {open && (
        <div className="cp-inbox-body">
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <span className="mono" style={{ fontSize: 10, color: src.color, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Icon name={src.icon} size={11} /> {src.name}
            </span>
            <span className="mono" style={{ fontSize: 9.5, color: riskColor, border: `1px solid ${riskColor}`, borderRadius: 999, padding: "1px 6px", textTransform: "uppercase" }}>
              {item.risk}
            </span>
            {item.amount && (
              <span className="mono" style={{ fontSize: 9.5, color: "var(--ink)", border: "1px solid var(--line2)", borderRadius: 999, padding: "1px 6px" }}>
                {item.amount}
              </span>
            )}
          </div>
          <div style={{ fontSize: 12.5, color: "var(--mut)", marginBottom: 11, lineHeight: 1.5 }}>{item.detail}</div>
          {!resolved && (
            <div style={{ display: "flex", gap: 7 }}>
              <button onClick={() => onResolve("approved")} style={{ ...btnTiny, color: "var(--grn)", borderColor: "var(--grn)", flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                <Icon name="check" size={13} /> Approve
              </button>
              <button onClick={() => onResolve("denied")} style={{ ...btnTiny, color: "var(--red)", borderColor: "var(--line2)", flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                <Icon name="x" size={13} /> Deny
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ===================== FEED TAB ===================== */

function FeedTab() {
  const [posts, setPosts] = useState<FeedPost[]>(SEED_FEED);
  const [draft, setDraft] = useState("");
  const [askAi, setAskAi] = useState(true);
  const nextId = useRef(300);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [posts]);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    const id = nextId.current++;
    setPosts((p) => [...p, { id, author: "You", role: "Team", kind: "human", body: text, when: "now", askedAi: askAi }]);
    setDraft("");
    if (askAi) {
      const replyId = nextId.current++;
      setTimeout(() => {
        setPosts((p) => [
          ...p,
          { id: replyId, author: BRAND.agent, role: "AI · replied", kind: "ai", body: BRAND.feedReply, when: "now" },
        ]);
      }, 900);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
        <div className="mono" style={{ fontSize: 11, color: "var(--dim)", marginTop: 2 }}>
          Team feed · everyone posts, the AI listens — and answers when asked
        </div>
        {posts.map((p) => (
          <FeedItem key={p.id} post={p} />
        ))}
        <div ref={bottomRef} />
      </div>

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
          style={{ display: "inline-flex", alignItems: "center", gap: 7, alignSelf: "flex-start", background: "transparent", border: "none", color: askAi ? "var(--accent)" : "var(--dim)", fontSize: 12, padding: "2px 0" }}
        >
          <span className="cp-mini-toggle" style={{ background: askAi ? "var(--accent)" : "var(--line2)" }}>
            <span className="cp-mini-knob" style={{ left: askAi ? 15 : 3 }} />
          </span>
          <Icon name="sparkles" size={13} />
          {askAi ? `${BRAND.agent} will respond to this post` : "AI stays quiet — team only"}
        </button>
      </div>
    </div>
  );
}

function FeedItem({ post }: { post: FeedPost }) {
  const tint = post.kind === "ai" ? "var(--accent)" : post.kind === "cron" ? "var(--grn)" : "var(--codex)";
  const icon: IconName = post.kind === "ai" ? "sparkles" : post.kind === "cron" ? "repeat" : "user";
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", animation: "slidein .3s ease" }}>
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 9,
          background: post.kind === "ai" ? "var(--accent-bg)" : "var(--panel3)",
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
            background: post.kind === "ai" ? "var(--accent-bg)" : "var(--panel)",
            border: `1px solid ${post.kind === "ai" ? "var(--accent)" : "var(--line)"}`,
            borderRadius: 12,
            padding: "9px 12px",
          }}
        >
          {post.body}
          {post.kind === "human" && (
            <div className="mono" style={{ fontSize: 10, color: post.askedAi ? "var(--accent)" : "var(--dim)", marginTop: 6, display: "inline-flex", alignItems: "center", gap: 5 }}>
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

function SettingsTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SectionLabel>Connected</SectionLabel>
      <Card>
        {BRAND.connections.map((c, i) => (
          <div key={c.name}>
            {i > 0 && <Divider />}
            <SettingRow icon={c.icon} name={c.name} detail={c.detail} />
          </div>
        ))}
      </Card>

      <SectionLabel>Automation</SectionLabel>
      <Card>
        {BRAND.toggles.map((t, i) => (
          <div key={t.label}>
            {i > 0 && <Divider />}
            <ToggleRow label={t.label} on={t.on} />
          </div>
        ))}
      </Card>

      <div className="mono" style={{ fontSize: 10.5, color: "var(--dim)", textAlign: "center" }}>
        {BRAND.product} control plane · prototype {BRAND.version}
      </div>
    </div>
  );
}

function SettingRow({ icon, name, detail }: { icon: IconName; name: string; detail: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "4px 0" }}>
      <Icon name={icon} size={18} color="var(--mut)" />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{name}</div>
        <div className="mono" style={{ fontSize: 11, color: "var(--mut)" }}>{detail}</div>
      </div>
      <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <span style={{ width: 7, height: 7, borderRadius: 999, background: "var(--grn)" }} />
        <span className="mono" style={{ fontSize: 10.5, color: "var(--grn)" }}>online</span>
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
        style={{ width: 42, height: 25, borderRadius: 999, border: "none", background: v ? "var(--grn)" : "var(--line2)", position: "relative", transition: "background .15s", flexShrink: 0 }}
      >
        <span style={{ position: "absolute", top: 3, left: v ? 20 : 3, width: 19, height: 19, borderRadius: 999, background: "#fff", transition: "left .15s" }} />
      </button>
    </div>
  );
}

/* ===================== SHARED PRIMITIVES ===================== */

function Card({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 16, padding: 14, cursor: onClick ? "pointer" : "default" }}
    >
      {children}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mono" style={{ fontSize: 11, color: "var(--mut)", textTransform: "uppercase", letterSpacing: ".05em", marginTop: 2 }}>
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
      <span style={{ width: 6, height: 6, borderRadius: 999, background: on ? onColor : "var(--dim)" }} />
      {on ? label : dimLabel}
    </span>
  );
}

/* ---------- button styles ---------- */
const btnBase: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  borderRadius: 10,
  padding: "10px 14px",
  border: "1px solid var(--line2)",
  transition: "transform .1s, background .15s",
};
const btnPrimary: React.CSSProperties = { ...btnBase, background: "var(--accent)", color: "var(--accent-ink)", border: "1px solid var(--accent)" };
const btnTiny: React.CSSProperties = { fontSize: 11.5, fontWeight: 700, borderRadius: 8, padding: "7px 11px", border: "1px solid var(--line2)", background: "var(--panel3)" };
