# 03 · Architecture (optional Twilio write-up)

## System diagram

```mermaid
flowchart LR
  Caller["Caller<br/>(PSTN)"] -->|audio| TR["Twilio Conversation Relay<br/>STT · TTS · turn-taking · barge-in"]
  TR <-->|"WSS /ws<br/>X-Twilio-Signature"| S["BlastLine Node server<br/>src/server.js · src/relay.js"]
  S --> D["Dialogue state machine<br/>src/dialogue.js"]
  D --> E["Deterministic impact engine<br/>src/engine.js"]
  E --> G["Graph resolver<br/>src/scenarios.js (or Jira adapter)"]
  D -.->|optional wording only| L["LLM polish<br/>src/llm.js + factsPreserved()"]
  TR -->|status callback| S
```

## Call lifecycle

1. **Inbound call** hits the Twilio number; voice webhook `GET /twiml` returns:
   ```xml
   <Response><Connect>
     <ConversationRelay url="wss://…/ws"
       welcomeGreeting="…" welcomeGreetingInterruptible="speech"
       language="en-US" interruptSensitivity="medium" speechTimeout="auto"
       ignoreBackchannel="true" echoPromptFiltering="true" dtmfDetection="true"
       hints="BlastLine, blast radius, E N G S, PAY, AUTH, BILL, …"/>
   </Connect></Response>
   ```
2. **WebSocket upgrade**: `X-Twilio-Signature` is verified against HMAC-SHA1 of the full URL + sorted POST params using `TWILIO_AUTH_TOKEN`. Both `https://` and `wss://` URL forms are accepted to cover Twilio's signature conventions. `DEV_MODE=1` bypasses verification for local development.
3. **`setup`**: session state created, `callSid` and caller number recorded.
4. **`prompt`**: interim transcripts (`last: false`) are ignored. Final transcripts go to `respond()`, which returns a short spoken string and 3-word token chunks. Each chunk is sent as `{"type":"text","token":"…","last":false|true,"interruptible":true,"preemptible":…}` — only the last chunk carries `last: true`.
5. **`interrupt`**: increments a stream generation counter so queued tokens from the interrupted talk cycle are dropped; the next talk cycle sets `preemptible: true` so any remaining TTS is replaced immediately.
6. **`dtmf`**: routed through the same dialogue engine as shortcut intents.
7. **`end`**: on goodbye, the app sends `{"type":"end","handoffData":"…"}` and returns control to Twilio.

## Why the engine is deterministic

`analyzeBlastRadius(graph, key)` is a pure function:
- BFS over `source -> target` ("source blocks target") edges computes downstream dependents and depth.
- Back edges to a node at equal or smaller depth are reconstructed into cycles via parent links.
- Score starts at 100 and deducts by depth (`6 / 3 / 1`), cycles (`12`), orphan owners (`10`), missing ADRs (`6`), and downstream bugs (`5`); verdicts are `GO ≥ 80`, `CAUTION ≥ 50`, `BLOCK < 50`.
- `spokenBriefing()` and `spokenFollowup()` render these facts into short, TTS-safe sentences.

No LLM is in the scoring path. `src/llm.js` is optional and only rephrases the already-computed text; `factsPreserved()` rejects any output that changes a number, issue key, or verdict, falling back to the deterministic text (also on timeout or network error).

## Voice-experience design decisions

- **Verdict first**: the caller hears "88 out of 100, verdict GO" within the first 3 seconds.
- **Short turns**: ~40–60 words per briefing; follow-ups are one or two sentences.
- **TTS hygiene**: `sanitizeForSpeech()` strips markdown/brackets and normalizes spacing so spoken number sequences and ADR are pronounced cleanly.
- **Barge-in**: `interruptible: true` on all text tokens plus generation-cancelled streaming and `preemptible` on post-interrupt replies.
- **No dead air**: welcome greeting is configured directly in TwiML, so the caller speaks during the first second of the call.

## Extending to live Jira data

`respond(session, input, graphResolver)` accepts any resolver returning `{ issues, links, dataSource }` in the same shape as `src/scenarios.js`. A Jira REST adapter can map `fields.issuelinks` (`outwardIssue` = blocks, `inwardIssue` = depends-on) into `links` without changing the engine, dialogue, or relay layers. Judging uses built-in scenarios so no Jira credentials are required to dial in.
