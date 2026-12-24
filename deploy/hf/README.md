---
title: BlastLine
emoji: 📞
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
---

# BlastLine - the phone line for change risk

Twilio Conversation Relay voice agent that speaks a deterministic Jira blast-radius briefing.

Set `TWILIO_AUTH_TOKEN` and `PUBLIC_HOST=<your-space>.hf.space` in Space Settings -> Secrets/Variables.
Public endpoint: `wss://<your-space>.hf.space/ws`, TwiML: `https://<your-space>.hf.space/twiml`.

Source: https://github.com/cqzyl/blastline
