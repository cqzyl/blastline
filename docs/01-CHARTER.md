# 01 · Project Charter

## Product
**BlastLine — The phone line for change risk.** A real-time voice AI agent that answers a phone call and speaks the blast radius of a software change before the caller ships it.

## Competition fit
- **Event**: Twilio Voice AI Hackathon (Dec 1, 2026 – Jan 25, 2027, 5:00 PM PT; Devpost).
- **Track**: Track 1 — The Voice AI Agent ("a workflow that starts with a phone call").
- **Required Twilio capability**: Conversation Relay (with signed WebSocket upgrade, TwiML `<Connect><ConversationRelay>`, and `X-Twilio-Signature` verification).

## Problem
Release decisions often happen away from a dashboard — in a standup, on a commute, or minutes before a deploy. Opening Jira, tracing issue links, and checking who owns downstream work is slow and easy to skip. The result is changes shipped without knowing what they break.

## Target users
Engineering managers, release owners, and on-call engineers who need a fast, hands-free answer to "what will this change break?" before approving a deployment.

## Success criteria
1. A judge dials the published number and reaches a working agent within the first 10–15 seconds of the demo video.
2. Asking for an issue key produces a verdict-first, numerically grounded briefing in under 20 seconds of speech.
3. Follow-up questions and interruptions behave naturally (no dead air, no stale audio, no hallucinated numbers).
4. The code is public, MIT-licensed, testable without credentials, and reproducible.

## Scope
**In scope**: deterministic impact engine, four reproducible scenarios, spoken key parsing, voice dialogue state machine, Conversation Relay adapter, optional LLM polish, local simulator, deployment runbook, <3 min demo video.

**Out of scope**: full Jira OAuth integration UI, billing, multi-tenant accounts, non-English voice locales. A Jira graph adapter interface is reserved in `graphResolver` but ship-ready judging uses built-in scenarios so judges need zero setup.

## Constraints & boundaries
- No secrets in the repository; `.env` is gitignored.
- Every number spoken must come from the deterministic engine; the LLM cannot introduce facts.
- All submission materials in English; demo video public on YouTube and under 3 minutes.
