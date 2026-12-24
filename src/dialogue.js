/**
 * Voice-first dialogue state machine.
 * Short turns, explicit confirmations, DTMF shortcuts, and interrupt recovery.
 */

import { analyzeBlastRadius, extractKey, normalizeKey, spokenBriefing, spokenFollowup } from './engine.js';
import { SCENARIO_KEYS, spokenScenarioList, getScenarioGraph } from './scenarios.js';

export const WELCOME =
  'Welcome to BlastLine, the phone line for change risk. Tell me an issue key, like E N G S thirty, to hear what your change breaks. Say examples for a list, or press one for help.';

const HELP =
  'I speak the blast radius of a Jira issue before you ship. Say an issue key, then ask who owns the risk, why the score dropped, or which issues are affected. Press two to repeat, three for dependents, four for owner risk, nine to hang up.';

const DTMF_INTENTS = Object.freeze({
  '1': 'repeat',
  '2': 'list_dependents',
  '3': 'why_score',
  '4': 'owner_risk',
  '5': 'adr',
  '9': 'goodbye',
});

export function createSession() {
  return {
    state: 'GREETING',
    currentKey: null,
    lastResult: null,
    interrupted: false,
    turns: 0,
    dataSource: 'built-in scenario · engine-computed',
  };
}

export function classifyIntent(utterance = '', dtmf = null) {
  if (dtmf && DTMF_INTENTS[dtmf]) return { intent: DTMF_INTENTS[dtmf], key: '' };
  const text = String(utterance || '').toLowerCase();
  const key = extractKey(utterance);

  if (/\b(bye|goodbye|hang ?up|that'?s all|i'?m done|done|stop|end call|no thanks|later)\b/.test(text)) {
    return { intent: 'goodbye', key };
  }
  if (/\b(help|what can you do|how does this work|instructions|options|menu)\b/.test(text)) {
    return { intent: 'help', key };
  }
  if (/\b(example|examples|demo|what can i try|scenarios|list of issues|sample)\b/.test(text)) {
    return { intent: 'examples', key };
  }
  if (/\b(repeat|say again|say that again|one more time|read it again)\b/.test(text)) {
    return { intent: 'repeat', key };
  }
  if (/\b(owner|owners|who owns|departed|assigned|unassigned|on point|left the team)\b/.test(text)) {
    return { intent: 'owner_risk', key };
  }
  if (/\b(why|score|reason|reasons|deduct|dropped|explain|how did you get)\b/.test(text)) {
    return { intent: 'why_score', key };
  }
  if (/\b(a ?d ?r|architecture decision|documentation|docs|design doc)\b/.test(text)) {
    return { intent: 'adr', key };
  }
  if (/\b(list|which issues|dependents|downstream|affected|what breaks|what will.*break|who is blocked)\b/.test(text)) {
    return { intent: 'list_dependents', key };
  }
  if (key) return { intent: 'analyze', key };
  if (/\b(hi|hello|hey|good morning|good afternoon)\b/.test(text)) return { intent: 'greeting', key: '' };
  if (/\b(analyze|analyse|check|blast radius|release|deploy|ship)\b/.test(text)) {
    return { intent: 'ask_key', key: '' };
  }
  return { intent: 'fallback', key: '' };
}

/**
 * Produce the next spoken turn.
 * graphResolver(key) may return a graph synchronously; default uses built-in scenarios.
 */
export function respond(session, input = {}, graphResolver = getScenarioGraph) {
  const utterance = typeof input === 'string' ? input : input.utterance || '';
  const dtmf = typeof input === 'object' ? input.dtmf || null : null;
  const { intent, key } = classifyIntent(utterance, dtmf);
  session.turns += 1;
  let end = false;
  let text = '';

  const followupIntents = new Set(['repeat', 'list_dependents', 'why_score', 'owner_risk', 'adr']);

  if (intent === 'analyze' || (key && key !== session.currentKey)) {
    const graph = graphResolver(key);
    if (graph) {
      const result = analyzeBlastRadius(graph, key);
      session.currentKey = result.key;
      session.lastResult = result;
      session.dataSource = graph.dataSource || 'unknown';
      session.state = 'BRIEFING';
      text = spokenBriefing(result);
    } else {
      text = `I do not have a dependency graph for ${key}. ${spokenScenarioList()}`;
      session.state = 'READY';
    }
  } else if (followupIntents.has(intent)) {
    if (!session.lastResult) {
      text = intent === 'repeat'
        ? WELCOME
        : 'First tell me an issue key to analyze, then I can answer that.';
    } else if (intent === 'repeat') {
      text = spokenBriefing(session.lastResult);
    } else {
      text = spokenFollowup(session.lastResult, intent);
    }
    session.state = 'FOLLOWUP';
  } else if (intent === 'examples') {
    text = spokenScenarioList();
    session.state = 'READY';
  } else if (intent === 'help' || intent === 'greeting') {
    text = HELP;
    session.state = 'READY';
  } else if (intent === 'ask_key') {
    text = `Which issue key? For example, ${spokenScenarioList()}`;
    session.state = 'READY';
  } else if (intent === 'goodbye') {
    text = `Safe shipping. Goodbye.`;
    session.state = 'GOODBYE';
    end = true;
  } else {
    text = session.lastResult
      ? `You can ask for dependents, owner risk, the score reason, or the A D R status. Say examples for demo issues.`
      : `Give me an issue key like E N G S thirty, or say examples for demo issues.`;
    session.state = 'READY';
  }

  // Spoken strings must not contain punctuation that confuses TTS or bracketed notes.
  text = sanitizeForSpeech(text);
  return { text, tokens: splitTokens(text), intent, key: key || session.currentKey, session, end };
}

/** Split speech into streamable chunks. Each chunk keeps trailing spaces for TTS. */
export function splitTokens(text, wordsPerChunk = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const chunks = [];
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    const chunk = words.slice(i, i + wordsPerChunk).join(' ');
    chunks.push(i + wordsPerChunk < words.length ? `${chunk} ` : chunk);
  }
  return chunks.length ? chunks : [text];
}

/** Remove characters that some TTS engines read aloud or stumble on. */
export function sanitizeForSpeech(text) {
  return String(text || '')
    .replace(/[*_`>#\[\]()/]/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/;\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Mark a caller interruption so the next talk cycle preempts stale TTS. */
export function markInterrupted(session, utterance = '') {
  session.interrupted = true;
  session.state = 'INTERRUPTED';
  return {
    text: utterance ? 'Got it. What would you like to check?' : 'Go ahead.',
    preemptible: true,
  };
}

export { normalizeKey, SCENARIO_KEYS };
