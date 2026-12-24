# 04 · Implementation Notes

## Stack
- Node.js 22 (ESM), zero framework, single runtime dependency `ws`.
- `node:test` + `node:assert/strict` for tests; no test framework dependency.
- Optional OpenAI-compatible LLM endpoint via built-in `fetch`.

## Module responsibilities

| Module | Lines of concern |
|---|---|
| `engine.js` | `normalizeKey`, `extractKey`, `analyzeBlastRadius`, `spokenBriefing`, `spokenFollowup` |
| `scenarios.js` | Four reproducible graphs, `SCENARIO_KEYS`, `spokenScenarioList` |
| `dialogue.js` | `WELCOME`, `createSession`, `classifyIntent`, `respond`, `splitTokens`, `sanitizeForSpeech`, `markInterrupted` |
| `relay.js` | `validateTwilioSignature`, `createRelayHandler`, token streaming with generation cancellation |
| `server.js` | `buildTwiML`, `/health`, `/twiml`, `/status`, `/ws` upgrade with signature check |
| `llm.js` | `isLlmEnabled`, `polishReply`, `factsPreserved` |

## Notable implementation decisions

1. **Spoken key parsing**: naive single-regex matching failed on phrases like "Analyze ENGS-30 please" because an earlier false match consumed the real key. Implemented token-based scanning that tries spelled-out single-letter prefixes (`E N G S 30`) first, then compact prefixes (`ENGS-30`), with number-word decoding (`THIRTY` → 30, `FOUR TWELVE` → 412, `TWO ZERO NINE` → 209, `EIGHTY EIGHT` → 88) and a command-word denylist (`CHECK`, `ANALYZE`, …).
2. **Cycle detection**: a BFS path array is unreliable when multiple queue entries share it. Replaced with a parent map plus back-edge detection (`depth[v] <= depth[u]`), reconstructing deterministic cycle chains.
3. **Interrupt safety**: a `streamGeneration` counter is incremented on `interrupt`; stale queued `text` messages are skipped, and `preemptible: true` is set on the next talk cycle so new audio replaces any remaining TTS.
4. **Fact preservation**: `factsPreserved()` checks sorted numbers, verdicts, and issue keys between the deterministic text and the LLM candidate. Any mismatch, non-200 response, or 2.5 s timeout falls back to the deterministic text.
5. **Protocol strictness**: outbound payloads only use documented fields (`type`, `token`, `last`, `interruptible`, `preemptible`, `handoffData`), avoiding Twilio validation error 64107.

## Known limitations (honest disclosure)

- A live Twilio phone number and Conversation Relay–capable account are required for real PSTN dial-in; the host must supply these (see `HOST_HANDOFF.md`).
- Built-in scenarios are synthetic graphs; they are labelled `built-in scenario · engine-computed` and are not represented as live Jira data.
- The LLM polish layer is optional; the shipped default configuration is deterministic and requires no third-party AI key.
- Spoken key parsing recognises English number words and the project prefixes in the built-in scenarios; arbitrary custom Jira project keys can always be given in compact form (`ABC-123`).
