# 05 · Test Report

**Date**: 2026-12-25 (v1.0.2 regression pass) · **Command**: `npm test` (`node --test test/*.test.js`) · **Result**: 19/19 pass, 0 fail, ~0.71 s.

## Coverage by file

| File | Tests | What is verified |
|---|---|---|
| `test/engine.test.js` | 8 | Key normalization (incl. spelled-out prefixes), spoken key extraction (compact, spelled, number words), deterministic scores for all 4 scenarios with repeatability, not-found handling, cross-branch DAG without false cycles, multiple independent cycles all reported in `reasons`, verdict-first TTS-safe briefing, follow-up facts |
| `test/dialogue.test.js` | 5 | Intent classification (analysis, follow-ups, DTMF, goodbye, examples), full multi-turn conversation, follow-up before analysis, token chunking (`last` on final chunk only), speech sanitization and interrupt state |
| `test/relay.test.js` | 5 | Conversation Relay call flow and valid streamed `text` schema, interim prompt ignoring + interrupt cancellation + `preemptible`, DTMF shortcut and `end` message, HMAC-SHA1 signature validation, TwiML schema |
| `test/server.test.js` | 1 | HTTP `/health`, `/twiml` via GET and POST, `/status` signature enforcement (403 on unsigned) |

## Scenario score regression table

| Scenario | Score | Verdict | Depth | Dependents | Cycles | Orphan owners |
|---|---|---|---|---|---|---|
| ENGS-30 | 88 | GO | 1 | 2 | 0 | 0 |
| PAY-412 | 72 | CAUTION | 1 | 3 | 0 | 1 |
| AUTH-209 | 54 | CAUTION | 2 | 5 | 1 | 1 |
| BILL-88 | 14 | BLOCK | 2 | 10 | 1 | 2 |

Scores are computed by `analyzeBlastRadius()` on every call and asserted against these values; no score is hardcoded in the engine or scenarios.

## Simulated call transcripts

`node scripts/simulate-call.js --script ENGS-30` and `--script AUTH-209` both produce coherent verdict-first briefings, accurate follow-ups, and a clean goodbye. Example (ENGS-30):

> **BlastLine**: Blast radius for ENGS-30: 88 out of 100. Verdict: GO. 2 direct dependents, at depth one. No cycle, no orphan owner, no missing A D R. Safe to ship. Notify the downstream owners before you deploy.
> **Caller**: Which issues are affected?
> **BlastLine**: Direct dependents: ENGS-28, ENGS-29. They are at depth one.

## Not yet covered (requires host-owned resources)

- End-to-end PSTN dial-in and live barge-in audio: needs a Twilio number with Conversation Relay access (promo credit or funded account), a public `wss://` host, and a real phone.
- `X-Twilio-Signature` validation against real Twilio-signed upgrade requests (unit tested with HMAC-SHA1 fixtures).
- YouTube demo video and Devpost submission (host identity actions).
