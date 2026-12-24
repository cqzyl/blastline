# 06 · Deployment Runbook

## Prerequisites (host-owned identity actions)

1. **Twilio account** — registered and verified by the host. The official hackathon page states a trial account is free and that some functions require promotional credit; Conversation Relay / Agent Connect availability on a trial account must be verified live. Apply for any available promo credit or upgrade a funded account if needed.
2. **Twilio phone number** with voice capability, pointing to the deployed `/twiml` webhook.
3. **Public HTTPS host** for the Node server (WebSocket `wss://` upgrade must work).
4. **Devpost account** for final submission.

No Twilio secret, phone number, or LLM key is committed to this repository. Copy `.env.example` to `.env` on the host; `.env` is gitignored.

## Deploy steps

```bash
pnpm install
PORT=3000 HOST=0.0.0.0 \
PUBLIC_WS_URL=wss://<your-host>/ws \
TWILIO_AUTH_TOKEN=<from Twilio console> \
node src/server.js
```

Recommended host: **Render Free** via the included `render.yaml` Blueprint (¥0, official WSS support, 750 instance-hours/month), with **Hugging Face Docker Space** (`deploy/hf/`) as a zero-card fallback. Full 2026-12 first-party comparison, cold-start mitigation, and keepalive setup: `docs/09-HOSTING-OPTIONS.md`. Set the health check to `GET /health`.

Quick start on Render: New → Blueprint → connect `cqzyl/blastline` → Free plan in Singapore. `RENDER_EXTERNAL_URL` is injected automatically; `src/server.js` derives `PUBLIC_WS_URL` from it. Add `TWILIO_AUTH_TOKEN` as a secret, and set GitHub Actions variable `BLASTLINE_HEALTH_URL` to keep the free service warm (12-minute ping).

### Twilio console configuration

1. **Voice → TwiML Apps / Phone Number → Voice & Fax → A call comes in**: Webhook, `https://<your-host>/twiml` (HTTP GET).
2. **Call status changes**: `https://<your-host>/status` (HTTP POST).
3. Ensure `PUBLIC_WS_URL` is the exact `wss://` URL Twilio should connect to (scheme, host, and `/ws` path).
4. Verify `TWILIO_AUTH_TOKEN` matches the account owning the number; otherwise `X-Twilio-Signature` validation rejects the WebSocket upgrade with 403.
5. For an outbound-trigger entry instead of inbound dial-in, expose a host-authenticated `/call` endpoint using Twilio REST to place a call to the judge's number; this is an optional convenience, not required if a dial-in number is published.

## Judge dial-in readiness

- The number must stay online throughout the judging window (official judging: 2027-02-04 ~ 02-16 Beijing times per aggregated schedule; official announcement 2027-02-19).
- Keep `welcomeGreeting` in `/twiml` short and interruptible (`welcomeGreetingInterruptible="speech"`) so callers can talk immediately.
- `hints` in TwiML should contain the callable project prefixes (`E N G S`, `PAY`, `AUTH`, `BILL`) to improve STT accuracy for issue keys.

## Local development & verification

```bash
pnpm test                                   # 17 unit/protocol/HTTP tests
pnpm simulate -- --script ENGS-30           # dialogue check without Twilio
DEV_MODE=1 pnpm dev                         # local HTTP + WS, signature check skipped
curl http://127.0.0.1:3000/health
curl http://127.0.0.1:3000/twiml
```

For a signed WebSocket test, set `TWILIO_AUTH_TOKEN`, unset `DEV_MODE`, and dial the Twilio number; the server logs `[ws] signature validation failed` on mismatch.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| 403 on WebSocket upgrade | `TWILIO_AUTH_TOKEN` mismatch or `PUBLIC_WS_URL` host mismatch | Verify token and `X-Twilio-Signature`; check `req.headers.host` |
| Call connects but no audio | `PUBLIC_WS_URL` not reachable over `wss://` or TLS misconfigured | Test `wss://` upgrade externally; check host firewall |
| Twilio error 64107 | Unknown outbound field | Outbound payload builder only emits documented fields; see `src/relay.js` |
| Issue key not recognised | STT mis-hears prefix | Use `hints` in TwiML; caller can spell letters ("E N G S thirty") |
| Caller cannot barge in | `interruptible` or `welcomeGreetingInterruptible` disabled | Check TwiML attributes and `emitText()` options |
