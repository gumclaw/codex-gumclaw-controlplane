"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  SCENARIO,
  TELEGRAM_STEER,
  TELEGRAM_STEER_ACK,
  type Step,
} from "./scenario";

type Approval = {
  stepId: number;
  label: string;
  detail: string;
  risk: "low" | "medium" | "high";
  source: "codex" | "gumclaw";
  status: "pending" | "approved" | "denied";
};

const ACTOR_META: Record<
  string,
  { name: string; color: string; bg: string; glyph: string }
> = {
  codex: { name: "Codex", color: "var(--codex)", bg: "var(--codex-bg)", glyph: "⌘" },
  gumclaw: { name: "Gumclaw", color: "var(--gumclaw)", bg: "var(--gumclaw-bg)", glyph: "🦞" },
  user: { name: "You", color: "var(--ink)", bg: "var(--panel3)", glyph: "›" },
  system: { name: "System", color: "var(--mut)", bg: "var(--panel2)", glyph: "•" },
};

export default function ControlPlane() {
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

  // autoscroll — scroll the inner box on desktop, the page on mobile
  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    const isMobile =
      typeof window !== "undefined" && window.innerWidth <= 860;
    if (isMobile) {
      // inner box overflows visibly on mobile; bring the latest step into view
      const last = el.lastElementChild as HTMLElement | null;
      last?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [steps]);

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
    // Fast-forward the demo to the first-class handoff event (id 6).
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

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <TopBar
        pendingCount={pendingCount}
        toolAvailable={toolAvailable}
        progress={cursor}
        total={total}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0,1fr) 360px",
          gap: 16,
          padding: 16,
          flex: 1,
          maxWidth: 1280,
          width: "100%",
          margin: "0 auto",
        }}
        className="cp-grid"
      >
        {/* THREAD */}
        <section
          className="cp-section"
          style={{
            background: "var(--panel)",
            border: "1px solid var(--line)",
            borderRadius: 14,
            display: "flex",
            flexDirection: "column",
            minHeight: 520,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid var(--line)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "var(--panel2)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="mono" style={{ fontSize: 13, color: "var(--mut)" }}>
                thread
              </span>
              <span className="mono" style={{ fontSize: 12, color: "var(--dim)" }}>
                #checkout-dup-charge · linked
              </span>
            </div>
            <span
              style={{
                fontSize: 11,
                color: "var(--codex)",
                background: "var(--codex-bg)",
                border: "1px solid var(--line2)",
                borderRadius: 999,
                padding: "3px 9px",
              }}
              className="mono"
            >
              ⌘ Codex ⇄ 🦞 Gumclaw
            </span>
          </div>

          <div
            ref={threadRef}
            className="cp-thread"
            style={{ flex: 1, overflowY: "auto", padding: 16, maxHeight: "62vh" }}
          >
            {!started && <EmptyState onStart={advance} />}
            {steps.map((s) => (
              <ThreadItem
                key={`${s.id}-${s.kind}`}
                step={s}
                highlightLink={highlightLink}
                onHoverLink={setHighlightLink}
              />
            ))}
          </div>

          {/* composer / controls */}
          <div
            style={{
              borderTop: "1px solid var(--line)",
              padding: 12,
              background: "var(--panel2)",
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            {!started ? (
              <button onClick={advance} style={btnPrimary}>
                ▶ Start demo
              </button>
            ) : (
              <>
                <button
                  onClick={() => setPlaying((p) => !p)}
                  style={playing ? btnGhost : btnPrimary}
                  disabled={done}
                >
                  {playing ? "⏸ Pause" : done ? "✓ Complete" : "▶ Autoplay"}
                </button>
                <button onClick={advance} style={btnGhost} disabled={done || playing}>
                  Step →
                </button>
              </>
            )}

            <button
              onClick={askGumclaw}
              style={toolAvailable ? btnGumclaw : btnGumclawDim}
              title={
                toolAvailable
                  ? "ask_gumclaw is live for this turn"
                  : "becomes a real tool when the task needs it"
              }
            >
              🦞 Ask Gumclaw
              {toolAvailable && (
                <span style={{ marginLeft: 6, fontSize: 10, opacity: 0.8 }}>
                  ● tool live
                </span>
              )}
            </button>

            <div style={{ flex: 1 }} />
            <button onClick={reset} style={btnText}>
              ↺ Reset
            </button>
          </div>
        </section>

        {/* RIGHT RAIL */}
        <aside style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <ApprovalsPanel
            approvals={approvals}
            onResolve={resolveApproval}
            onHoverLink={setHighlightLink}
          />
          <TelegramPanel
            onSteer={fireTelegramSteer}
            steered={steered}
            started={started}
          />
        </aside>
      </div>
    </div>
  );
}

/* ---------- sub-components ---------- */

function TopBar({
  pendingCount,
  toolAvailable,
  progress,
  total,
}: {
  pendingCount: number;
  toolAvailable: boolean;
  progress: number;
  total: number;
}) {
  return (
    <header
      className="cp-topbar"
      style={{
        borderBottom: "1px solid var(--line)",
        background: "var(--panel)",
        padding: "12px 18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        position: "sticky",
        top: 0,
        zIndex: 20,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontWeight: 800, letterSpacing: "-0.01em", fontSize: 16 }}>
          ⌘ Codex <span style={{ color: "var(--dim)" }}>×</span>{" "}
          <span style={{ color: "var(--gumclaw)" }}>🦞 Gumclaw</span>
        </span>
        <span
          className="mono"
          style={{ fontSize: 11, color: "var(--dim)", paddingTop: 2 }}
        >
          control plane · prototype
        </span>
      </div>
      <div className="cp-topbar-pills" style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Pill
          on={toolAvailable}
          label="ask_gumclaw"
          onColor="var(--gumclaw)"
          dimLabel="dynamic tool"
        />
        <Pill
          on={pendingCount > 0}
          label={`${pendingCount} approval${pendingCount === 1 ? "" : "s"}`}
          onColor="var(--amb)"
          dimLabel="approvals"
        />
        <span className="mono" style={{ fontSize: 11, color: "var(--dim)" }}>
          {progress}/{total}
        </span>
      </div>
    </header>
  );
}

function Pill({
  on,
  label,
  onColor,
  dimLabel,
}: {
  on: boolean;
  label: string;
  onColor: string;
  dimLabel: string;
}) {
  return (
    <span
      className="mono"
      style={{
        fontSize: 11,
        padding: "3px 9px",
        borderRadius: 999,
        border: "1px solid var(--line2)",
        color: on ? onColor : "var(--dim)",
        background: on ? "var(--panel3)" : "transparent",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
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
        height: "100%",
        minHeight: 360,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        color: "var(--mut)",
        gap: 14,
      }}
    >
      <div style={{ fontSize: 34 }}>⌘ ⇄ 🦞</div>
      <div style={{ maxWidth: 420, fontSize: 14 }}>
        One linked thread. Codex writes the code; Gumclaw makes the operational
        calls. Handoffs are first-class events, side-effects are approved in one
        place, and you can steer it all from Telegram.
      </div>
      <button
        onClick={onStart}
        style={{
          ...btnPrimary,
          fontSize: 15,
          padding: "12px 26px",
          marginTop: 4,
        }}
      >
        ▶ Start demo
      </button>
      <div className="mono" style={{ fontSize: 12, color: "var(--dim)" }}>
        walks a real scenario end to end
      </div>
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
  const isLinkHot =
    highlightLink != null &&
    (step.id === highlightLink || step.linkedTo === highlightLink);

  // special event renderers
  if (step.kind === "handoff" || step.kind === "callback") {
    const toGumclaw = step.kind === "handoff";
    return (
      <div style={{ animation: "slidein .3s ease", margin: "14px 0" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 14px",
            borderRadius: 12,
            border: `1px solid ${toGumclaw ? "var(--gumclaw)" : "var(--codex)"}`,
            background: `linear-gradient(100deg, ${
              toGumclaw ? "var(--codex-bg)" : "var(--gumclaw-bg)"
            }, ${toGumclaw ? "var(--gumclaw-bg)" : "var(--codex-bg)"})`,
          }}
        >
          <span style={{ fontSize: 18 }}>{toGumclaw ? "⌘→🦞" : "🦞→⌘"}</span>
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
        <span style={{ fontSize: 15 }}>🧩</span>
        <div>
          <div
            className="mono"
            style={{ fontSize: 11, color: "var(--gumclaw)", marginBottom: 2 }}
          >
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
          <span style={{ fontSize: 16 }}>✈️</span>
          <div style={{ flex: 1 }}>
            <div
              className="mono"
              style={{ fontSize: 11, color: "var(--tg)", marginBottom: 3 }}
            >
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

  // standard chat bubble (user / codex / gumclaw / codex_tool / gumclaw_action)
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
          fontSize: 13,
          flexShrink: 0,
        }}
      >
        {a.glyph}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 3,
          }}
        >
          <span style={{ fontSize: 12.5, fontWeight: 700, color: a.color }}>
            {a.name}
          </span>
          {step.linkedTo && (
            <span
              className="mono"
              style={{ fontSize: 10, color: "var(--amb)" }}
              title="linked transcript reference"
            >
              ↳ linked #{step.linkedTo}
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
            <span style={{ color: "var(--dim)" }}>
              {step.actor === "gumclaw" ? "🦞 action ›" : "⌘ exec ›"}{" "}
            </span>
            {step.title}
            {step.body && (
              <div style={{ color: "var(--mut)", marginTop: 5, fontSize: 12 }}>
                {step.body}
              </div>
            )}
            {step.approval && (
              <div style={{ color: "var(--amb)", marginTop: 6, fontSize: 11 }}>
                ⏳ waiting on approval (see right rail)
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
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 14,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "12px 14px",
          borderBottom: "1px solid var(--line)",
          background: "var(--panel2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontWeight: 700, fontSize: 13 }}>Approvals</span>
        <span className="mono" style={{ fontSize: 11, color: "var(--dim)" }}>
          one queue · both agents
        </span>
      </div>
      <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
        {approvals.length === 0 && (
          <div style={{ fontSize: 12.5, color: "var(--dim)", padding: "16px 4px", textAlign: "center" }}>
            No approvals yet. Codex commands and Gumclaw side-effects both land
            here.
          </div>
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
                borderRadius: 10,
                padding: 11,
                background: "var(--panel2)",
                opacity: a.status === "pending" ? 1 : 0.6,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 6,
                }}
              >
                <span
                  className="mono"
                  style={{ fontSize: 10, color: src.color, fontWeight: 700 }}
                >
                  {src.glyph} {src.name}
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
                    style={{
                      fontSize: 10,
                      color: a.status === "approved" ? "var(--grn)" : "var(--red)",
                    }}
                  >
                    {a.status === "approved" ? "✓ approved" : "✕ denied"}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3 }}>
                {a.label}
              </div>
              <div className="mono" style={{ fontSize: 11, color: "var(--mut)", marginBottom: 9 }}>
                {a.detail}
              </div>
              {a.status === "pending" && (
                <div style={{ display: "flex", gap: 7 }}>
                  <button
                    onClick={() => onResolve(a.stepId, "approved")}
                    style={{
                      ...btnTiny,
                      color: "var(--grn)",
                      borderColor: "var(--grn)",
                    }}
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => onResolve(a.stepId, "denied")}
                    style={{
                      ...btnTiny,
                      color: "var(--red)",
                      borderColor: "var(--line2)",
                    }}
                  >
                    Deny
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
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
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 14,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "12px 14px",
          borderBottom: "1px solid var(--line)",
          background: "var(--panel2)",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 14 }}>✈️</span>
        <span style={{ fontWeight: 700, fontSize: 13 }}>Telegram control plane</span>
      </div>
      <div style={{ padding: 13 }}>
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
          }}
        >
          {steered ? "✓ steering applied" : "✈️ Send & steer Codex"}
        </button>
      </div>
    </div>
  );
}

/* ---------- styles ---------- */
const btnBase: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  borderRadius: 9,
  padding: "9px 14px",
  border: "1px solid var(--line2)",
  transition: "transform .1s, background .15s",
};
const btnPrimary: React.CSSProperties = {
  ...btnBase,
  background: "var(--codex)",
  color: "#06101f",
  border: "1px solid var(--codex)",
};
const btnGhost: React.CSSProperties = {
  ...btnBase,
  background: "var(--panel3)",
  color: "var(--ink)",
};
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
  borderRadius: 7,
  padding: "5px 11px",
  border: "1px solid var(--line2)",
  background: "var(--panel3)",
};
const btnTg: React.CSSProperties = {
  ...btnBase,
  background: "var(--tg)",
  color: "#04121a",
  border: "1px solid var(--tg)",
};
