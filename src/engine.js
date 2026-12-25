/**
 * BlastLine deterministic dependency impact engine.
 *
 * Pure functions only: given a graph snapshot, the score and spoken briefing
 * are fully reproducible. No LLM is involved in producing any number.
 */

export const VERDICTS = Object.freeze({
  GO: 'GO',
  CAUTION: 'CAUTION',
  BLOCK: 'BLOCK',
});

/** Normalize Jira-style keys so "engs-30", "ENGS_30", "ENGS 30" all become "ENGS-30". */
export function normalizeKey(raw) {
  if (typeof raw !== 'string') return '';
  const upper = raw.trim().toUpperCase();
  const compact = upper.match(/^([A-Z][A-Z0-9]*?)[\s_-]*(\d+)$/);
  if (compact) return `${compact[1]}-${compact[2]}`;
  // Spelled-out prefix: "E N G S 30" -> "ENGS-30"
  const spelled = upper.match(/^((?:[A-Z]\s+){1,5}[A-Z])\s+(\d+)$/);
  if (spelled) return `${spelled[1].replace(/\s+/g, '')}-${spelled[2]}`;
  return '';
}

const NUMBER_WORDS = Object.freeze({
  ZERO: '0', ONE: '1', TWO: '2', THREE: '3', FOUR: '4', FIVE: '5',
  SIX: '6', SEVEN: '7', EIGHT: '8', NINE: '9', TEN: '10',
  ELEVEN: '11', TWELVE: '12', THIRTEEN: '13', FOURTEEN: '14', FIFTEEN: '15',
  SIXTEEN: '16', SEVENTEEN: '17', EIGHTEEN: '18', NINETEEN: '19',
  TWENTY: '20', THIRTY: '30', FORTY: '40', FIFTY: '50', SIXTY: '60',
  SEVENTY: '70', EIGHTY: '80', NINETY: '90',
});

const COMMAND_WORDS = new Set([
  'CHECK', 'ANALYZE', 'ANALYSE', 'BLAST', 'DEPLOY', 'SHIP', 'RELEASE',
  'ISSUE', 'THE', 'FOR', 'AND', 'WITH', 'ABOUT', 'WHAT', 'WHICH', 'WHO',
  'TELL', 'GIVE', 'PLEASE', 'RADIUS', 'IMPACT', 'AFFECTED', 'SCORE',
]);

function spokenNumberToDigits(text) {
  const words = String(text || '').toUpperCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  if (words.length === 1 && /^\d{1,5}$/.test(words[0])) return words[0];
  if (words.every((w) => NUMBER_WORDS[w] && /^[0-9]$/.test(NUMBER_WORDS[w]))) {
    return words.map((w) => NUMBER_WORDS[w]).join(''); // TWO ZERO NINE -> 209
  }
  if (words.length === 2 && NUMBER_WORDS[words[0]] && NUMBER_WORDS[words[1]]) {
    const a = Number(NUMBER_WORDS[words[0]]);
    const b = Number(NUMBER_WORDS[words[1]]);
    if (a >= 20 && a <= 90 && b >= 1 && b <= 9) return String(a + b); // EIGHTY EIGHT -> 88
    if (a >= 2 && a <= 9 && b >= 10 && b <= 99) return `${a}${b}`; // FOUR TWELVE -> 412
  }
  if (words.length === 1 && NUMBER_WORDS[words[0]]) return NUMBER_WORDS[words[0]];
  return '';
}

function keyFromParts(prefix, numberText) {
  if (!prefix || COMMAND_WORDS.has(prefix.toUpperCase())) return '';
  const num = spokenNumberToDigits(numberText);
  if (!num) return '';
  return normalizeKey(`${prefix}-${num}`);
}

/** Extract the most likely issue key from a spoken utterance. */
export function extractKey(utterance) {
  if (typeof utterance !== 'string') return '';
  const tokens = utterance.toUpperCase().match(/[A-Z0-9]+/g) || [];

  // Spelled-out prefix: "E N G S 30", "E N G S thirty", "A U T H two zero nine"
  for (let i = 0; i < tokens.length - 1; i++) {
    let j = i;
    while (j < tokens.length && tokens[j].length === 1 && /^[A-Z]$/.test(tokens[j])) j++;
    if (j - i < 2 || j >= tokens.length) continue;
    const prefix = tokens.slice(i, j).join('');
    for (let len = 1; len <= 3 && j + len <= tokens.length; len++) {
      const key = keyFromParts(prefix, tokens.slice(j, j + len).join(' '));
      if (key) return key;
    }
  }

  // Compact prefix: "ENGS-30", "PAY four twelve", "BILL eighty eight"
  for (let i = 0; i < tokens.length - 1; i++) {
    if (!/^[A-Z][A-Z0-9]*$/.test(tokens[i])) continue;
    for (let len = 1; len <= 3 && i + 1 + len <= tokens.length; len++) {
      const key = keyFromParts(tokens[i], tokens.slice(i + 1, i + 1 + len).join(' '));
      if (key) return key;
    }
  }
  return '';
}

const WEIGHTS = Object.freeze({
  depth1: 6,
  depth2: 3,
  depthDeep: 1,
  cycle: 12,
  orphan: 10,
  rootOrphan: 10,
  rootMissingAdr: 6,
  depth1MissingAdr: 6,
  depth1Bug: 5,
});

/**
 * Analyze blast radius of `rootKey` in `graph`.
 * graph = { issues: { [key]: issue }, links: [{ source, target }] }
 * A link source -> target means source BLOCKS target (target is downstream).
 */
export function analyzeBlastRadius(graph, rootKey) {
  const root = normalizeKey(rootKey);
  const issues = (graph && graph.issues) || {};
  const links = (graph && graph.links) || [];

  if (!root || !issues[root]) {
    return {
      key: root,
      found: false,
      score: 0,
      verdict: VERDICTS.BLOCK,
      dependents: [],
      depth: 0,
      cycles: [],
      orphanOwners: [],
      missingAdr: [],
      bugs: [],
      reasons: ['Issue not found'],
      dataSource: 'unknown',
    };
  }

  // Build adjacency of downstream dependencies.
  const adjacency = new Map();
  for (const link of links) {
    const from = normalizeKey(link.source);
    const to = normalizeKey(link.target);
    if (!from || !to || from === to) continue;
    if (!adjacency.has(from)) adjacency.set(from, []);
    adjacency.get(from).push(to);
  }

  // BFS from root for deterministic depth assignment.
  const visited = new Map(); // key -> depth
  const cycles = [];
  const queue = [root];
  visited.set(root, 0);

  while (queue.length) {
    const current = queue.shift();
    for (const next of adjacency.get(current) || []) {
      if (visited.has(next)) continue;
      visited.set(next, visited.get(current) + 1);
      queue.push(next);
    }
  }

  // Detect real cycles with DFS over the reachable subgraph: an edge is a cycle
  // only when its target is an ancestor on the current DFS path (gray/black DFS).
  // Cross-branch edges in a DAG are never treated as cycles.
  const state = new Map(); // key -> 1 (on DFS stack), 2 (fully explored)
  const stack = [];
  const seenCycles = new Set();
  const canonicalCycle = (path) => {
    const nodes = path.slice(0, -1); // path ends with the repeated ancestor
    let min = 0;
    for (let i = 1; i < nodes.length; i++) if (nodes[i] < nodes[min]) min = i;
    const rotated = [...nodes.slice(min), ...nodes.slice(0, min)];
    return [...rotated, rotated[0]];
  };
  const dfs = (node) => {
    state.set(node, 1);
    stack.push(node);
    for (const next of adjacency.get(node) || []) {
      if (state.get(next) === 1) {
        const cycle = canonicalCycle([...stack.slice(stack.indexOf(next)), next]);
        const sig = cycle.join('>');
        if (!seenCycles.has(sig)) {
          seenCycles.add(sig);
          cycles.push(cycle);
        }
      } else if (!state.has(next)) {
        dfs(next);
      }
    }
    stack.pop();
    state.set(node, 2);
  };
  for (const key of [...visited.keys()].sort()) {
    if (!state.has(key)) dfs(key);
  }

  const dependents = [...visited.entries()]
    .filter(([key]) => key !== root)
    .map(([key, depth]) => ({ key, depth, ...(issues[key] || {}) }))
    .sort((a, b) => a.depth - b.depth || a.key.localeCompare(b.key));

  const maxDepth = dependents.reduce((m, d) => Math.max(m, d.depth), 0);

  const isOrphan = (issue) =>
    !issue || !issue.owner || issue.owner === 'unassigned' || issue.ownerActive === false;

  const orphanOwners = dependents.filter(isOrphan).map((d) => d.key);
  const missingAdr = dependents.filter((d) => d.depth === 1 && !d.hasAdr).map((d) => d.key);
  const bugs = dependents.filter((d) => d.depth === 1 && (d.bugCount || 0) > 0).map((d) => d.key);

  let score = 100;
  const reasons = [];
  const deduct = (points, label) => {
    if (points <= 0) return;
    score -= points;
    reasons.push(label);
  };

  for (const dep of dependents) {
    const w = dep.depth === 1 ? WEIGHTS.depth1 : dep.depth === 2 ? WEIGHTS.depth2 : WEIGHTS.depthDeep;
    deduct(w, `${dep.key} (depth ${dep.depth})`);
  }
  deduct(cycles.length * WEIGHTS.cycle, cycles.length ? `cyclic dependency: ${cycles.map((c) => c.join(' > ')).join('; ')}` : '');
  deduct(orphanOwners.length * WEIGHTS.orphan, orphanOwners.length ? `departed or unassigned owner: ${orphanOwners.join(', ')}` : '');
  deduct(missingAdr.length * WEIGHTS.depth1MissingAdr, missingAdr.length ? `missing ADR: ${missingAdr.join(', ')}` : '');
  deduct(bugs.length * WEIGHTS.depth1Bug, bugs.length ? `open bug downstream: ${bugs.join(', ')}` : '');
  if (isOrphan(issues[root])) deduct(WEIGHTS.rootOrphan, 'issue owner unassigned or departed');
  if (!issues[root].hasAdr) deduct(WEIGHTS.rootMissingAdr, 'issue has no ADR');

  score = Math.max(0, Math.min(100, score));
  const verdict = score >= 80 ? VERDICTS.GO : score >= 50 ? VERDICTS.CAUTION : VERDICTS.BLOCK;

  return {
    key: root,
    found: true,
    summary: issues[root].summary || '',
    score,
    verdict,
    dependents,
    depth: maxDepth,
    cycles,
    orphanOwners,
    missingAdr,
    bugs,
    reasons,
    dataSource: graph.dataSource || 'built-in scenario',
  };
}

/** Short, TTS-friendly summary. Always states the verdict first. */
export function spokenBriefing(result) {
  if (!result.found) {
    return `I could not find issue ${result.key}. Say an issue key like E N G S thirty, or say examples for a list of issues I can analyze.`;
  }

  const parts = [];
  parts.push(`Blast radius for ${result.key}: ${result.score} out of 100. Verdict: ${result.verdict}.`);

  const direct = result.dependents.filter((d) => d.depth === 1);
  const indirect = result.dependents.filter((d) => d.depth > 1);
  if (direct.length === 0) {
    parts.push('No direct downstream dependents.');
  } else {
    parts.push(`${direct.length} direct dependent${direct.length === 1 ? '' : 's'}, at depth one.`);
  }
  if (indirect.length > 0) {
    parts.push(`${indirect.length} more further downstream, down to depth ${result.depth}.`);
  }

  const risks = [];
  if (result.cycles.length) risks.push('a dependency cycle');
  if (result.orphanOwners.length) risks.push('a departed or unassigned owner');
  if (result.missingAdr.length) risks.push('a missing architecture decision record');
  if (result.bugs.length) risks.push('an open bug downstream');
  parts.push(risks.length ? `Risk flags: ${risks.join(', ')}.` : 'No cycle, no orphan owner, no missing A D R.');

  if (result.verdict === VERDICTS.GO) {
    parts.push('Safe to ship. Notify the downstream owners before you deploy.');
  } else if (result.verdict === VERDICTS.CAUTION) {
    parts.push('Pause and review the flagged risks before shipping. Ask me who owns them or why the score dropped.');
  } else {
    parts.push('Do not ship yet. This change has critical downstream risk. Ask me for the owner list or the reasons.');
  }
  return parts.join(' ');
}

/** Concise follow-up answers, tailored for a phone call (short, spoken, actionable). */
export function spokenFollowup(result, intent) {
  if (!result || !result.found) return 'First, give me an issue key to analyze.';
  switch (intent) {
    case 'list_dependents': {
      const direct = result.dependents.filter((d) => d.depth === 1).map((d) => d.key);
      if (!direct.length) return `There are no direct dependents for ${result.key}.`;
      return `Direct dependents: ${direct.join(', ')}. ${direct.length === 1 ? 'It is' : 'They are'} at depth one.`;
    }
    case 'owner_risk': {
      if (!result.orphanOwners.length) return 'Every downstream owner is active and assigned. No owner risk.';
      return `Owner risk on ${result.orphanOwners.join(', ')}. Those owners are departed or unassigned, so nobody is on point to verify the change.`;
    }
    case 'why_score': {
      if (!result.reasons.length) return 'There were no deductions. The score is a clean one hundred.';
      const top = result.reasons
        .slice(0, 3)
        .map((r) => r.replace(/\s*\(([^)]+)\)/g, ', $1'))
        .join('; ');
      return `Starting from one hundred, the deductions are: ${top}. Final score: ${result.score}.`;
    }
    case 'adr': {
      if (!result.missingAdr.length) return 'All direct dependents have an architecture decision record.';
      return `Missing architecture decision records on ${result.missingAdr.join(', ')}. Ask those teams to confirm the contract before release.`;
    }
    case 'reasons':
      return spokenBriefing(result);
    default:
      return spokenBriefing(result);
  }
}
