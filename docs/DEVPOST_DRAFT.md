# Devpost Submission Draft (English)

> Track: **Track 1 — The Voice AI Agent**
> Title: **BlastLine — The phone line for change risk**

## Short description / Tagline
Call before you ship. Dial in, say an issue key, and hear what your change breaks — hands-free, in seconds.

## Description (paste into Devpost)

Release decisions often happen away from a dashboard: in a standup, on a commute, or minutes before a deploy. Opening Jira, tracing issue links, and checking who owns downstream work is slow and easy to skip — so teams ship changes without knowing the blast radius.

**BlastLine** is a real-time voice AI agent that answers a real phone call and speaks the blast radius of a software change before you ship it. Callers say an issue key — in compact form ("ENGS-30") or naturally ("E N G S thirty", "PAY four twelve") — and hear a verdict-first briefing in about 15 seconds: score out of 100, GO / CAUTION / BLOCK, direct dependents, depth, and risk flags such as dependency cycles, departed owners, missing ADRs, or downstream bugs. They can interrupt at any time and ask "Who owns the risk?", "Why did the score drop?", "List dependents", or press DTMF shortcuts (`2` repeat dependents, `3` why, `4` owners, `5` ADR, `9` hang up).

**How Twilio powers it:** Twilio Conversation Relay handles speech recognition, text-to-speech, turn-taking, and barge-in on a live PSTN call. Our Node server answers Twilio's `/twiml` webhook with `<Connect><ConversationRelay>`, verifies `X-Twilio-Signature` on the WebSocket upgrade and status callback, receives `setup` / `prompt` / `interrupt` / `dtmf` events, and streams `text` tokens back with `last` / `interruptible` / `preemptible` flags. On an `interrupt` event, queued tokens are cancelled and the next talk cycle preempts stale audio, so the conversation feels immediate rather than robotic.

**Why it is trustworthy:** Every number and verdict comes from a deterministic graph engine (BFS downstream traversal, back-edge cycle detection, transparent deduction weights), never from an LLM guessing. An optional OpenAI-compatible LLM layer may only polish wording; a `factsPreserved()` guard rejects any rewrite that changes a number, issue key, or verdict, and falls back to deterministic text on timeout or error. With no API key, the agent runs fully in deterministic mode.

**Try it:** Dial <JUDGE_PHONE_NUMBER> and say "Analyze ENGS-30", "Check AUTH-209", "Check PAY-412", or "Analyze BILL-88". Say "examples" for the spoken list. Built-in scenarios are labelled `built-in scenario · engine-computed` and require no Jira login. The `graphResolver` interface is ready for a live Jira REST adapter.

## Built With
- Twilio Conversation Relay (STT, TTS, turn-taking, barge-in, DTMF)
- Node.js 22, WebSocket (`ws`), `node:test`
- OpenAI-compatible API (optional, fact-checked wording polish only)
- MIT-licensed open-source repository

## Demo video
`<PUBLIC_YOUTUBE_URL>` — under 3 minutes, opens with a live phone call in the first 10–15 seconds.

## Try-it-out / Testing access
- **Phone number**: `<JUDGE_PHONE_NUMBER>` (inbound dial-in; active throughout judging)
- **Say**: "Analyze ENGS-30" for a clean GO, "Check AUTH-209" for a cycle + departed owner, "Analyze BILL-88" for a BLOCK
- **Repository**: `<PUBLIC_GITHUB_URL>` (MIT)
- **Architecture write-up**: `docs/03-ARCHITECTURE.md` in the repository

## Optional architecture write-up link
`<PUBLIC_GITHUB_URL>/blob/master/docs/03-ARCHITECTURE.md`

## Placeholders to replace before submitting
- `<JUDGE_PHONE_NUMBER>`
- `<PUBLIC_YOUTUBE_URL>`
- `<PUBLIC_GITHUB_URL>`
