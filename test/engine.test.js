import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeBlastRadius,
  normalizeKey,
  extractKey,
  spokenBriefing,
  spokenFollowup,
  VERDICTS,
} from '../src/engine.js';
import { SCENARIOS, SCENARIO_KEYS } from '../src/scenarios.js';

test('normalizeKey normalizes Jira key spellings', () => {
  assert.equal(normalizeKey('engs-30'), 'ENGS-30');
  assert.equal(normalizeKey('ENGS_30'), 'ENGS-30');
  assert.equal(normalizeKey(' ENGS 30 '), 'ENGS-30');
  assert.equal(normalizeKey('E N G S 30'), 'ENGS-30');
  assert.equal(normalizeKey('garbage'), '');
});

test('extractKey reads spoken issue keys', () => {
  assert.equal(extractKey('Analyze ENGS-30 please'), 'ENGS-30');
  assert.equal(extractKey('check E N G S 30'), 'ENGS-30');
  assert.equal(extractKey('what breaks on PAY_412'), 'PAY-412');
  assert.equal(extractKey('hello there'), '');
});

test('scenario scores are deterministic and reproducible', () => {
  const expected = {
    'ENGS-30': { score: 88, verdict: VERDICTS.GO, depth: 1, dependents: 2, cycles: 0, orphans: 0 },
    'AUTH-209': { score: 54, verdict: VERDICTS.CAUTION, depth: 2, dependents: 5, cycles: 1, orphans: 1 },
    'BILL-88': { score: 14, verdict: VERDICTS.BLOCK, depth: 2, dependents: 10, cycles: 1, orphans: 2 },
    'PAY-412': { score: 72, verdict: VERDICTS.CAUTION, depth: 1, dependents: 3, cycles: 0, orphans: 1 },
  };
  for (const key of SCENARIO_KEYS) {
    const r = analyzeBlastRadius(SCENARIOS[key], key);
    const e = expected[key];
    assert.equal(r.found, true, key);
    assert.equal(r.score, e.score, `${key} score`);
    assert.equal(r.verdict, e.verdict, `${key} verdict`);
    assert.equal(r.depth, e.depth, `${key} depth`);
    assert.equal(r.dependents.length, e.dependents, `${key} dependents`);
    assert.equal(r.cycles.length, e.cycles, `${key} cycles`);
    assert.equal(r.orphanOwners.length, e.orphans, `${key} orphans`);
    // Repeated analysis must produce identical output.
    assert.deepEqual(r, analyzeBlastRadius(SCENARIOS[key], key));
  }
});

test('missing issue returns a safe not-found result', () => {
  const r = analyzeBlastRadius(SCENARIOS['ENGS-30'], 'NOPE-1');
  assert.equal(r.found, false);
  assert.match(spokenBriefing(r), /could not find/i);
});

test('cross-branch DAG edges are not reported as cycles', () => {
  const graph = {
    issues: {
      'ENG-1': { owner: 'x', ownerActive: true, hasAdr: true },
      'ENG-2': { owner: 'x', ownerActive: true, hasAdr: true },
      'ENG-3': { owner: 'x', ownerActive: true, hasAdr: true },
    },
    links: [
      { source: 'ENG-1', target: 'ENG-2' },
      { source: 'ENG-1', target: 'ENG-3' },
      { source: 'ENG-2', target: 'ENG-3' },
    ],
  };
  const r = analyzeBlastRadius(graph, 'ENG-1');
  assert.deepEqual(r.cycles, []);
  assert.equal(r.score, 88);
  assert.equal(r.verdict, VERDICTS.GO);
});

test('multiple independent cycles are all detected and listed in reasons', () => {
  const keys = ['ENG-1', 'ENG-2', 'ENG-3', 'ENG-4', 'ENG-5'];
  const issues = Object.fromEntries(
    keys.map((k) => [k, { owner: 'x', ownerActive: true, hasAdr: true }])
  );
  const graph = {
    issues,
    links: [
      { source: 'ENG-1', target: 'ENG-2' },
      { source: 'ENG-2', target: 'ENG-3' },
      { source: 'ENG-3', target: 'ENG-2' },
      { source: 'ENG-1', target: 'ENG-4' },
      { source: 'ENG-4', target: 'ENG-5' },
      { source: 'ENG-5', target: 'ENG-4' },
    ],
  };
  const r = analyzeBlastRadius(graph, 'ENG-1');
  assert.equal(r.cycles.length, 2);
  const reason = r.reasons.find((x) => x.startsWith('cyclic dependency'));
  assert.match(reason, /ENG-2 > ENG-3 > ENG-2/);
  assert.match(reason, /ENG-4 > ENG-5 > ENG-4/);
});

test('spoken briefing is verdict-first and TTS friendly', () => {
  const r = analyzeBlastRadius(SCENARIOS['ENGS-30'], 'ENGS-30');
  const speech = spokenBriefing(r);
  assert.match(speech, /^Blast radius for ENGS-30: 88 out of 100\. Verdict: GO\./);
  assert.match(speech, /2 direct dependents/);
  assert.doesNotMatch(speech, /[()*#]/);
});

test('followups answer from deterministic facts', () => {
  const r = analyzeBlastRadius(SCENARIOS['AUTH-209'], 'AUTH-209');
  assert.match(spokenFollowup(r, 'owner_risk'), /AUTH-210/);
  assert.match(spokenFollowup(r, 'why_score'), /54/);
  assert.match(spokenFollowup(r, 'list_dependents'), /AUTH-210/);
  const clean = analyzeBlastRadius(SCENARIOS['ENGS-30'], 'ENGS-30');
  assert.match(spokenFollowup(clean, 'owner_risk'), /No owner risk/);
});
