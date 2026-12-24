# 07 · Delivery & Demo Script

## Submission requirements (official)

| Item | Status | Owner |
|---|---|---|
| Working voice agent using Conversation Relay / Agent Connect / Media Streams / Elastic SIP | Code complete; live PSTN pending deployment | Host deploys + dials |
| Text description (what, for whom, how Twilio is used) | `docs/DEVPOST_DRAFT.md` ready | Host pastes on Devpost |
| Public code repo with open-source license visible at repo top | MIT `LICENSE` at root; push pending | Abu pushes |
| Public YouTube demo video **under 3 minutes** | Script below; recording pending host Twilio number | Host records / Abu edits |
| Judge dial-in phone number or outbound trigger | Pending host Twilio number | Host provides |
| Optional architecture write-up | `docs/03-ARCHITECTURE.md` ready | Host links |

## <3 minute demo video script (target 2:25)

Official guidance: **show a live call working in the first 10–15 seconds**, cut setup/loading/dead air, save team story for the written description.

| Time | Visual | Spoken / caption |
|---|---|---|
| 0:00–0:18 | **Live phone call on screen**, speakerphone, agent already talking | Agent: "Blast radius for ENGS-30: 88 out of 100. Verdict: GO. Two direct dependents, at depth one…" —Caller interrupts: "Who owns the risk?" —Agent: "Every downstream owner is active and assigned. No owner risk." |
| 0:18–0:40 | Caller + phone still visible, then title card **BlastLine — Call before you ship** | "That was a real phone call. I asked whether a Jira change was safe to ship, and BlastLine answered in seconds, hands-free." |
| 0:40–1:10 | Split screen: call + live terminal log showing `prompt` / `text` tokens | "Twilio Conversation Relay handles speech recognition, text to speech, turn taking, and barge in. BlastLine handles the reasoning: a deterministic dependency graph engine, not a chatbot guessing answers." |
| 1:10–1:40 | Call #2: "Check AUTH-209" → 54 CAUTION, cycle + departed owner | "A risky change sounds different. AUTH-209 scores fifty four, caution: a dependency cycle and a departed owner on AUTH-210. Ask who owns the risk, and it names the person." |
| 1:40–2:05 | Call #3: "Analyze BILL-88" → 14 BLOCK; DTMF `9` to end | "And BILL-88 scores fourteen, block: ten dependents, a cycle, two orphan owners, and a missing A D R. Press nine to hang up." |
| 2:05–2:25 | Architecture diagram + dial-in number overlay + GitHub/Devpost link | "Every number comes from pure graph functions, so the answer is reproducible. Optional L M M polish is fact checked and can be turned off. Call the number on screen before your next deploy. BlastLine — the phone line for change risk." |

## Red lines for the video

- Must show a **real live call** in the first 10–15 seconds; do not substitute a text-only simulation.
- No fabricated caller or fake transcript; no claim of live Jira integration (built-in scenarios are clearly labelled `built-in scenario · engine-computed`).
- No third-party trademarks or copyrighted music (official rule).
- Public on YouTube, under 3 minutes, English audio or captions.
- Do not claim the app is a Rovo/Forge app; this is a Twilio Voice AI project.

## Pre-recording checklist

- [ ] Twilio number live and reachable; `/health` returns `ok`
- [ ] `GET /twiml` returns valid ConversationRelay XML with `wss://` URL
- [ ] `pnpm test` passes 17/17
- [ ] ENGS-30 → 88 GO, AUTH-209 → 54 CAUTION, BILL-88 → 14 BLOCK verified on a real phone
- [ ] Barge-in verified: interrupt mid-sentence and ask a follow-up
- [ ] DTMF `9` ends the call cleanly
- [ ] Camera/phone audio captured in English; duration < 3:00
