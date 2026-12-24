# 09 · Public `wss://` Hosting Options (free / low-cost)

Verified 2026-12-24 against first-party provider docs. BlastLine requires a **long-lived Node 20+ process**, inbound **WebSocket upgrade at `wss://<host>/ws`**, and **valid public TLS**, because Twilio Conversation Relay opens a WSS connection to the app during a live call.

## Hard requirements

| Requirement | Why | Consequence if missing |
|---|---|---|
| Long-lived process (not serverless) | Conversation Relay holds one WSS per call | Vercel / Netlify / Cloudflare Workers / GitHub Pages cannot run it |
| Inbound WSS upgrade | `<ConversationRelay url="wss://...">` | 301 or 404 on handshake, call fails |
| Managed TLS | Twilio only dials `wss://` / `https://` | Self-signed cert rejected |
| Cold-start tolerance | Twilio waits only seconds for the WSS handshake | 15-min idle sleep with ~1 min wake-up can drop a judge's call unless warmed |

## Provider comparison (first-party docs, 2026-12)

| Provider | Free / low-cost tier | Inbound WSS | Idle / cold start | Card required | Fit for BlastLine |
|---|---|---|---|---|---|
| **Render Free Web Service** | **750 instance-hours/month, free indefinitely** (512 MB / 0.1 CPU) | ✅ Official WS support, no max connection duration | 15 min idle spin-down, wake ≈ 1 min; WS messages count as inbound traffic | Officially optional; some 2026-11 console flows prompt a Stripe card even for Free | **Primary recommendation** (`render.yaml` included) |
| **Hugging Face Docker Space** | **Free CPU Basic**, 2 vCPU / 16 GB | ✅ Official Docker Space WS examples, container port `7860` | 48 h inactivity sleep, wake ≈ 30 s–2 min | **No card** | **Zero-card fallback** (`deploy/hf/` included) |
| **Google Cloud Run** | Large monthly free tier, then per-use | ✅ WS, request timeout up to 60 min | `min-instances=0` → few-second cold start | Billing account required | Stable low-cost option; no hard spend cap |
| **Koyeb Free** | 1 web service, 512 MB / 0.1 vCPU | ✅ | Scales to zero after 1 h idle | Yes ($29 pre-auth, not charged on free) | Backup only |
| **Northflank Sandbox** | 2 services, never sleeps | ✅ | None | Yes (payment method verification) | Best stability, needs card |
| **Railway** | $5 one-off 30-day trial, then ~$1/month credit | ✅ | No sleep while credit lasts | Trial no card | Short-term only; $1 cannot run 24/7 |
| **Fly.io** | **No free tier** since 2024-10 (trial 2 machine-hours / 7 days) | ✅ | n/a | Yes | Excluded |
| Vercel / Netlify / Cloudflare Workers / GitHub Pages | Free | ❌ Serverless / static, no persistent upgrade | n/a | No | Excluded |

Sources: `render.com/docs/free`, `render.com/docs/websocket`, `huggingface.co/docs/hub/spaces-sdks-docker`, `cloud.google.com/run/docs/triggering/websockets`, `docs.fly.io/about/pricing`, `docs.railway.com/reference/pricing/free-trial`, `northflank.com/pricing`.

## Path A (recommended): Render Free — ¥0 / $0

Included in the repo: `render.yaml` (Blueprint) + `.github/workflows/keepalive.yml`.

1. Push this repo to GitHub (`https://github.com/cqzyl/blastline` already public).
2. Render Dashboard → **New → Blueprint** → connect `cqzyl/blastline`, branch `master`.
3. Render creates a **Free** Web Service in Singapore running `npm install --no-audit --no-fund` → `npm start`, health check `/health`.
4. `RENDER_EXTERNAL_URL` is injected automatically; `src/server.js` derives `wss://<host>/ws` from it, so no manual URL variable is needed. Set `TWILIO_AUTH_TOKEN` (sync: false) once the Twilio account exists.
5. In GitHub repo → **Settings → Secrets and variables → Actions → Variables**, set `BLASTLINE_HEALTH_URL=https://<service>.onrender.com/health`. The workflow pings every 12 minutes, staying under the 15-minute spin-down threshold. One free service running 24/7 consumes ~730 of the 750 monthly instance-hours — within the free allowance.
6. Verify: `curl https://<service>.onrender.com/health` → `{"status":"ok",...}`; `curl https://<service>.onrender.com/twiml` → contains `wss://<service>.onrender.com/ws`.

**Known risks**: Render may prompt for a card during service creation (verification hold, not a charge on Free); if a card is unavailable, use Path B. Free instances can restart at any time and have no SLA. If judging requires guaranteed zero cold-start, upgrade to a paid instance (lowest tier ≈ $7/month) before the judging window.

## Path B (zero-card fallback): Hugging Face Docker Space — ¥0 / $0

Included in the repo: `deploy/hf/Dockerfile` + `deploy/hf/README.md`.

1. Create a **Docker** Space on Hugging Face (no card required).
2. From the repo root, build with `docker build -f deploy/hf/Dockerfile -t blastline .` and push to the Space's git remote; the Space README YAML declares `sdk: docker`, `app_port: 7860`.
3. In Space Settings → Variables/Secrets, set `PUBLIC_HOST=<space-name>.hf.space` and `TWILIO_AUTH_TOKEN`.
4. Public endpoints: `wss://<space-name>.hf.space/ws`, `https://<space-name>.hf.space/twiml`.
5. Keep alive with an external cron ping every 12–24 h to avoid the 48-hour sleep; no custom domain on the free tier.

**Known risks**: wake-up can take 30 s–2 min (too slow for a cold judge call without keepalive), and `*.hf.space` as a Twilio WSS target must be confirmed by a real call.

## Coupling with the Twilio account (important)

A free host alone does **not** make the app judge-dialable. Twilio's official trial terms (2026-12 verified):

- Trial expires **30 days** after sign-up.
- Voice calls are restricted to the **sign-up country** and to **up to 5 verified recipient numbers** (the sign-up phone number is auto-verified).
- Trial numbers are shared Twilio-owned numbers and cannot be kept after upgrade; custom TwiML verbs may be blocked.
- `X-Twilio-Signature` on the WebSocket handshake is supported (Twilio changelog), so `TWILIO_AUTH_TOKEN` validation works once the account is active.

Therefore the minimum viable judging setup is: **upgraded/funded Twilio account (or official hackathon promotional credit) + a dedicated voice-capable Twilio number + a warm public `wss://` host**. Trial is sufficient only for host-side smoke testing with verified numbers.

## Verification checklist after deploy

- [ ] `GET /health` → 200 JSON
- [ ] `GET /twiml` → 200 XML containing the exact `wss://<host>/ws` URL
- [ ] External `wss://<host>/ws` handshake reaches the Node process (server log `[ws] Conversation Relay connected` on a real call)
- [ ] `TWILIO_AUTH_TOKEN` set and `X-Twilio-Signature` validation enabled (no `DEV_MODE=1` in production)
- [ ] Keepalive job configured and green
- [ ] Real dial-in tested on all 4 scenarios + barge-in + DTMF `9`
