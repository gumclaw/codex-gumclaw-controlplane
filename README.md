# Codex × Gumclaw — Control Plane (prototype)

An interactive UX prototype for a unified **Codex ⇄ Gumclaw** control plane.
One linked thread where **Codex** writes the code and **Gumclaw** makes the
operational/judgment calls — with handoffs as first-class events, side-effects
approved in one place, and the whole thing steerable from Telegram.

> This is a **clickable UX prototype** with a scripted scenario backend. It
> demonstrates the interaction model; it does not wire up the real Codex
> app-server or the Gumclaw backend (those are local/private and unreachable
> from Vercel). See "Productionizing" below for the real wiring.

## The 9 UX ideas, made concrete

| Idea | Where you see it in the demo |
|---|---|
| **"Ask Gumclaw" button inside the Codex thread** | Pink button in the composer; live once the task needs it |
| **Automatic Gumclaw routing before/inside a Codex turn** | Codex recognizes the refund is out of its authority and routes before acting |
| **Handoff as a first-class event, not a buried MCP call** | The gradient `⌘→🦞` / `🦞→⌘` event cards in the thread |
| **Keep Codex & Gumclaw transcripts linked** | `↳ linked #N` tags; hover any linked step to highlight its pair |
| **Gumclaw calls back into Codex on the same thread** | The `🦞→⌘` callback event (add regression test + PR note) |
| **Inject the Gumclaw skill explicitly** | The `🧩 tool injected: ask_gumclaw()` event — Codex doesn't have to "notice" it |
| **`ask_gumclaw` as a dynamic tool only when relevant** | The tool pill is dim until the turn needs it, then goes live |
| **Centralized approvals (Codex cmds + Gumclaw side-effects)** | Right-rail Approvals panel: "one queue · both agents", risk-tagged |
| **Telegram-facing control plane** | Right-rail panel: send a directive mid-run, both agents re-plan |

## Run locally

```bash
pnpm install
pnpm build && pnpm start   # or: pnpm dev
```

## How it's built

- **Next.js 15 (App Router) + React 19**, single client component.
- `app/scenario.ts` — the scripted scenario (a real double-charge bug → fix →
  refund-decision handoff → fraud catch → callback → PR). All steps are typed.
- `app/ControlPlane.tsx` — the thread renderer, dynamic-tool logic, approvals
  queue, and Telegram steering.
- No backend, no secrets. Fully static; safe to host anywhere.

## Productionizing (the real wiring)

The prototype models the contract; the real system would replace the scripted
`SCENARIO` with live events:

1. **Codex app-server** emits turn/tool events over its existing event stream.
   The thread UI subscribes to that stream instead of `SCENARIO`.
2. **`ask_gumclaw`** registers as a dynamic MCP tool on the Codex side, scoped
   to a turn (injected when a classifier flags an operational/side-effect ask),
   so it isn't always-on clutter.
3. **Handoff** is a typed event on the shared thread, not an opaque tool call —
   the UI already treats it as first-class.
4. **Gumclaw callback** posts back into the *same* app-server thread id, so the
   transcript stays linked end-to-end (the `linkedTo` field models this).
5. **Approvals** unify two existing gates — Codex command approvals and
   Gumclaw side-effect approvals — into one queue with a shared risk model.
6. **Telegram control plane** is a thin bridge: inbound directives become
   thread events that both agents observe and re-plan against.

Built by Gumclaw.
