# BlastLine — The phone line for change risk

> **Call before you ship.** Dial in, say an issue key, and hear a deterministic blast-radius briefing in seconds — hands-free, on a real phone call.

Built for the **Twilio Voice AI Hackathon (Track 1: The Voice AI Agent)**.

BlastLine turns a software change's dependency graph into a natural spoken conversation. Every score, verdict, and risk flag comes from a deterministic graph engine — never invented by an LLM. Twilio Conversation Relay handles live speech recognition, text-to-speech, turn-taking, and barge-in; BlastLine handles the reasoning and the voice-first dialogue.

## Try it on a live call

Once deployed (or via the judge dial-in number provided on Devpost):

| Say | What you hear |
|---|---|
| "Analyze ENGS-30" | **88/100 · GO** — 2 direct dependents, depth 1, no risk flags |
| "Check PAY-412" | **72/100 · CAUTION** — 3 direct dependents, departed owner |
| "Check AUTH-209" | **54/100 · CAUTION** — dependency cycle + departed owner |
| "Analyze BILL-88" | **14/100 · BLOCK** — 10 dependents, cycle, 2 orphan owners, missing ADR |
| "Who owns the risk?" / "Why did the score drop?" / "List dependents" | Follow-up answers grounded in the same graph |
| "Examples" | Spoken list of callable demo issues |
| Press `2` / `3` / `4` / `5` / `9` | DTMF shortcuts: repeat / dependents / owner risk / ADR / hang up |

You can interrupt the agent mid-sentence; Conversation Relay's `interrupt` event cancels queued tokens and the next talk cycle preempts stale audio.

## Architecture

```
Caller (PSTN)
   │
   ▼
Twilio Conversation Relay  ── STT / TTS / turn-taking / barge-in
   │  WebSocket (X-Twilio-Signature verified)
   │  inbound: setup | prompt | interrupt | dtmf
   │  outbound: text tokens | end
   ▼
BlastLine server (src/server.js, src/relay.js)
   ├── Dialogue state machine (src/dialogue.js)
   │     ├── spoken key parsing ("E N G S thirty", "PAY four twelve")
   │     ├── intent routing + DTMF shortcuts + interrupt recovery
   │     └── short, TTS-friendly turns
   ├── Deterministic impact engine (src/engine.js)
   │     ├── BFS downstream traversal, cycle detection
   │     ├── orphan owner / missing ADR / downstream bug scoring
   │     └── GO / CAUTION / BLOCK verdict, spoken briefing
   ├── Scenario graphs (src/scenarios.js)  ← zero-config judge dial-in
   └── Optional LLM polish (src/llm.js)    ← wording only, fact-checked
```

See [`docs/03-ARCHITECTURE.md`](docs/03-ARCHITECTURE.md) for the full diagram and protocol details.

## Why it is different

- **Deterministic core, not a chatbot.** The LLM (optional) may only rephrase; a `factsPreserved()` guard rejects any rewrite that changes a number, issue key, or verdict. The app works with **no API key at all**.
- **Built for the ear, not the screen.** Verdict-first briefings, ~15–20 seconds per turn, no markdown or symbol soup, DTMF shortcuts, and explicit barge-in handling.
- **Auditable by a stranger.** Built-in scenarios are reproducible and scored by visible pure functions; a Jira REST adapter can supply live graphs without changing the dialogue or scoring layers.
- **Safe by default.** WebSocket signature validation, typed outbound messages that match the Conversation Relay schema, and an optional 2.5 s LLM timeout with deterministic fallback.

## Quick start

```bash
pnpm install
pnpm test              # 17 tests, zero external services
pnpm simulate -- --script ENGS-30   # text-mode call simulator
pnpm dev               # local server on http://127.0.0.1:3000
```

For a real phone call, see [`docs/06-DEPLOYMENT.md`](docs/06-DEPLOYMENT.md) and [`docs/09-HOSTING-OPTIONS.md`](docs/09-HOSTING-OPTIONS.md). Free public hosting is one-click via the included `render.yaml` Blueprint (Render Free, ¥0, official WSS support, `RENDER_EXTERNAL_URL` auto-detected), with a zero-card Hugging Face Docker Space fallback in `deploy/hf/`. Set `TWILIO_AUTH_TOKEN` for `X-Twilio-Signature` verification and point your Twilio number's voice webhook at `https://<host>/twiml`.

## Repository layout

| Path | Purpose |
|---|---|
| `src/engine.js` | Pure deterministic impact analysis + spoken summaries |
| `src/scenarios.js` | Reproducible judge-testable graphs |
| `src/dialogue.js` | Voice-first dialogue state machine |
| `src/relay.js` | Conversation Relay protocol adapter + signature validation |
| `src/server.js` | HTTP/TwiML/WebSocket server |
| `src/llm.js` | Optional fact-checked LLM polish layer |
| `scripts/simulate-call.js` | Local text-mode call simulator |
| `test/` | 17 unit, protocol and HTTP endpoint tests (`node:test`) |
| `docs/` | Full SDLC documentation, deployment, demo script, judge review |

## Documentation index

- [`docs/01-CHARTER.md`](docs/01-CHARTER.md) · Charter & scope
- [`docs/02-REQUIREMENTS.md`](docs/02-REQUIREMENTS.md) · Functional & non-functional requirements
- [`docs/03-ARCHITECTURE.md`](docs/03-ARCHITECTURE.md) · Architecture & protocol
- [`docs/04-IMPLEMENTATION.md`](docs/04-IMPLEMENTATION.md) · Implementation notes
- [`docs/05-TEST-REPORT.md`](docs/05-TEST-REPORT.md) · Test report
- [`docs/06-DEPLOYMENT.md`](docs/06-DEPLOYMENT.md) · Twilio deployment runbook
- [`docs/07-DELIVERY.md`](docs/07-DELIVERY.md) · Demo script, submission checklist
- [`docs/08-JUDGE-REVIEW.md`](docs/08-JUDGE-REVIEW.md) · Simulated judge review against all 5 criteria
- [`docs/09-HOSTING-OPTIONS.md`](docs/09-HOSTING-OPTIONS.md) · Free / low-cost public `wss://` hosting comparison & deploy steps
- [`docs/DEVPOST_DRAFT.md`](docs/DEVPOST_DRAFT.md) · English submission copy
- [`docs/HOST_HANDOFF.md`](docs/HOST_HANDOFF.md) · Host-only identity/account actions (中文)

## License

MIT — see [`LICENSE`](LICENSE).
