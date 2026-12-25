# Changelog

## 1.0.2 — 2026-12-25

- Fix cycle detection in `src/engine.js`: replace BFS depth-based back-edge heuristic with gray/black DFS ancestor-edge detection plus canonical cycle deduplication. Cross-branch edges in an acyclic DAG no longer produce false cycles (e.g. `ENG-1→ENG-2, ENG-1→ENG-3, ENG-2→ENG-3` now yields `cycles: []`, 88 GO instead of 76 CAUTION).
- List every detected cycle in `reasons` instead of only the first.
- Add 2 regression tests (cross-branch DAG, multiple independent cycles); full suite 19/19 PASS. Built-in scenario scores unchanged.

## 1.0.1 — 2026-12-24

- Bind `0.0.0.0` by default for PaaS/container hosting; derive `PUBLIC_WS_URL` from Render's `RENDER_EXTERNAL_URL` automatically.
- Add `render.yaml` (Render Free Blueprint), `.github/workflows/keepalive.yml` (12-minute wake ping), and `deploy/hf/` zero-card Hugging Face Docker Space fallback.
- Add `docs/09-HOSTING-OPTIONS.md` with first-party 2026-12 pricing/WSS verification and Twilio trial-vs-upgrade constraints.

## 1.0.0 — 2026-12-24

- Initial release for Twilio Voice AI Hackathon (Track 1: The Voice AI Agent).
- Deterministic dependency impact engine: BFS downstream traversal, cycle detection, orphan owner / missing ADR / downstream bug scoring, GO / CAUTION / BLOCK verdicts, spoken briefings and follow-ups.
- Four reproducible built-in scenarios (ENGS-30=88 GO, PAY-412=72 CAUTION, AUTH-209=54 CAUTION, BILL-88=14 BLOCK).
- Voice-first dialogue state machine: spoken issue-key parsing (including spelled-out prefixes and spoken number words), intent routing, DTMF shortcuts, interrupt recovery.
- Twilio Conversation Relay adapter: `setup` / `prompt` / `interrupt` / `dtmf` / `error` / `info` inbound, streamed `text` tokens and `end` outbound, HMAC-SHA1 `X-Twilio-Signature` validation.
- Optional fact-checked LLM polish layer with deterministic fallback (no API key required).
- Local text-mode call simulator, 17 unit/protocol/HTTP tests, full SDLC documentation.
