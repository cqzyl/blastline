import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, respond, classifyIntent, splitTokens, sanitizeForSpeech, markInterrupted } from '../src/dialogue.js';
import { getScenarioGraph } from '../src/scenarios.js';

test('classifyIntent handles analysis, followups, DTMF and goodbye', () => {
  assert.equal(classifyIntent('Analyze ENGS-30').intent, 'analyze');
  assert.equal(classifyIntent('who owns the risk?').intent, 'owner_risk');
  assert.equal(classifyIntent('why did the score drop').intent, 'why_score');
  assert.equal(classifyIntent('list dependents').intent, 'list_dependents');
  assert.equal(classifyIntent('', '4').intent, 'owner_risk');
  assert.equal(classifyIntent('', '9').intent, 'goodbye');
  assert.equal(classifyIntent('goodbye now').intent, 'goodbye');
  assert.equal(classifyIntent('say examples').intent, 'examples');
});

test('a full phone conversation stays coherent', () => {
  const s = createSession();
  const welcome = respond(s, { utterance: 'hello' }, getScenarioGraph);
  assert.equal(welcome.intent, 'greeting');

  const first = respond(s, { utterance: 'Analyze ENGS-30' }, getScenarioGraph);
  assert.equal(first.intent, 'analyze');
  assert.match(first.text, /88 out of 100/);
  assert.equal(s.state, 'BRIEFING');

  const owners = respond(s, { utterance: 'Who owns the risk?' }, getScenarioGraph);
  assert.equal(owners.intent, 'owner_risk');
  assert.match(owners.text, /No owner risk/);

  const dtmf = respond(s, { dtmf: '3' }, getScenarioGraph);
  assert.equal(dtmf.intent, 'why_score');
  assert.match(dtmf.text, /54|88|one hundred|ENGS-28/);

  const bye = respond(s, { utterance: 'That is all, goodbye' }, getScenarioGraph);
  assert.equal(bye.intent, 'goodbye');
  assert.equal(bye.end, true);
  assert.equal(s.state, 'GOODBYE');
});

test('followups before any analysis ask for a key', () => {
  const s = createSession();
  const r = respond(s, { utterance: 'why did the score drop' }, getScenarioGraph);
  assert.match(r.text, /First tell me an issue key/);
});

test('splitTokens keeps only the final chunk marked last', () => {
  const chunks = splitTokens('Blast radius for ENGS-30 is 88 out of 100.');
  assert.ok(chunks.length > 1);
  assert.equal(chunks.join('').trim(), 'Blast radius for ENGS-30 is 88 out of 100.');
  assert.ok(chunks.slice(0, -1).every((c) => c.endsWith(' ')));
});

test('sanitizeForSpeech and interrupt recovery', () => {
  assert.equal(sanitizeForSpeech('**[GO]** (depth 1)'), 'GO depth 1');
  const s = createSession();
  markInterrupted(s, 'wait');
  assert.equal(s.interrupted, true);
  assert.equal(s.state, 'INTERRUPTED');
});
