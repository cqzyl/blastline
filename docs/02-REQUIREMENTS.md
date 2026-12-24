# 02 · Requirements

## Functional requirements

| ID | Requirement | Verification |
|---|---|---|
| F-01 | Answer an inbound phone call via Twilio Conversation Relay | `/twiml` returns schema-valid TwiML; WebSocket `setup` handled |
| F-02 | Parse issue keys from natural speech, including spelled-out forms ("E N G S thirty") and spoken numbers ("PAY four twelve") | `engine.test.js` |
| F-03 | Compute a deterministic blast-radius score, verdict, dependents, depth, cycles, orphan owners, missing ADRs, and downstream bugs | `engine.test.js` (4 scenarios, repeatability) |
| F-04 | Speak a verdict-first briefing in under ~20 seconds of audio | `spokenBriefing()`, simulated call transcript |
| F-05 | Answer follow-ups: dependents, owner risk, score reasons, ADR status, repeat, examples, help | `dialogue.test.js` |
| F-06 | Support DTMF shortcuts (`1` repeat, `2` dependents, `3` why, `4` owners, `5` ADR, `9` goodbye) | `relay.test.js` |
| F-07 | Handle caller barge-in: cancel queued tokens and preempt stale TTS | `interrupt` test in `relay.test.js` |
| F-08 | Validate WebSocket webhook signature with `X-Twilio-Signature` | `validateTwilioSignature` test |
| F-09 | Work fully without an LLM API key; optional polish must not alter any fact | `factsPreserved()` guard + deterministic fallback |
| F-10 | Provide a local text-mode call simulator | `scripts/simulate-call.js` |

## Non-functional requirements

| ID | Requirement | Approach |
|---|---|---|
| N-01 | Low latency | Stream `text` tokens in 3-word chunks; 2.5 s hard timeout on optional LLM call |
| N-02 | Protocol correctness | Outbound messages contain only documented Conversation Relay fields; `last: true` appears exactly once per talk cycle |
| N-03 | Reproducibility | Built-in graphs and pure functions; no hidden state or random scoring |
| N-04 | Security | HMAC-SHA1 signature check with `timingSafeEqual`; no secrets in repo; `.env` ignored |
| N-05 | Testability | Core logic decoupled from `ws`; `node:test` with zero external test dependencies |
| N-06 | Portability | Node >= 20, single runtime dependency (`ws`), deployable to any Node host |

## Hackathon submission checklist mapping

| Submission item | Where it is satisfied |
|---|---|
| Working voice agent built with Conversation Relay | `src/server.js`, `src/relay.js` |
| Text description (what, for whom, how Twilio is used) | `docs/DEVPOST_DRAFT.md`, `README.md` |
| Public repo with open-source license visible at top | `LICENSE` (MIT) at repo root |
| Public YouTube demo under 3 minutes | `docs/07-DELIVERY.md` (script) |
| Judge dial-in number / outbound trigger | Host handoff (`docs/HOST_HANDOFF.md`) |
| Optional architecture write-up | `docs/03-ARCHITECTURE.md` |
