# Changelog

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
