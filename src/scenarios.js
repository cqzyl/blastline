/**
 * Reproducible built-in scenarios for judge dial-in testing.
 * Every score is computed by the deterministic engine from these graphs,
 * never hardcoded. No Jira credentials are needed to call in.
 */

const DATA_SOURCE = 'built-in scenario · engine-computed';

function issue(key, summary, owner, opts = {}) {
  return {
    key,
    summary,
    owner,
    ownerActive: opts.ownerActive !== false,
    hasAdr: opts.hasAdr !== false,
    bugCount: opts.bugCount || 0,
    status: opts.status || 'In Progress',
  };
}

function link(source, target) {
  return { source, target };
}

const ENGS30 = {
  dataSource: DATA_SOURCE,
  issues: {
    'ENGS-30': issue('ENGS-30', 'Introduce unified release flag', 'alice'),
    'ENGS-28': issue('ENGS-28', 'Deployment pipeline v2', 'bob'),
    'ENGS-29': issue('ENGS-29', 'Audit log writer', 'carol'),
  },
  links: [link('ENGS-30', 'ENGS-28'), link('ENGS-30', 'ENGS-29')],
};

const AUTH209 = {
  dataSource: DATA_SOURCE,
  issues: {
    'AUTH-209': issue('AUTH-209', 'Rotate session signing key', 'erin'),
    'AUTH-210': issue('AUTH-210', 'Legacy SSO bridge', 'dave', { ownerActive: false }),
    'AUTH-211': issue('AUTH-211', 'Token refresh worker', 'frank'),
    'AUTH-212': issue('AUTH-212', 'Mobile auth client', 'grace'),
    'AUTH-213': issue('AUTH-213', 'Directory sync job', 'heidi'),
    'AUTH-214': issue('AUTH-214', 'API gateway auth filter', 'ivan'),
  },
  links: [
    link('AUTH-209', 'AUTH-210'),
    link('AUTH-209', 'AUTH-211'),
    link('AUTH-209', 'AUTH-212'),
    link('AUTH-210', 'AUTH-213'),
    link('AUTH-211', 'AUTH-214'),
    link('AUTH-211', 'AUTH-209'), // cycle
  ],
};

const BILL88 = {
  dataSource: DATA_SOURCE,
  issues: {
    'BILL-88': issue('BILL-88', 'Change invoice rounding rules', 'mallory', { hasAdr: false }),
    'BILL-89': issue('BILL-89', 'Monthly invoice generator', 'nina'),
    'BILL-90': issue('BILL-90', 'Tax calculation service', 'oscar'),
    'BILL-91': issue('BILL-91', 'Legacy billing export', 'paul', { ownerActive: false }),
    'BILL-92': issue('BILL-92', 'Payment reconciliation', 'quinn'),
    'BILL-93': issue('BILL-93', 'Customer credit memo', 'rita'),
    'BILL-94': issue('BILL-94', 'Usage metering pipeline', 'unassigned'),
    'BILL-95': issue('BILL-95', 'Invoice PDF renderer', 'sam'),
    'BILL-96': issue('BILL-96', 'VAT reporting job', 'tina'),
    'BILL-97': issue('BILL-97', 'Ledger writer', 'uma'),
    'BILL-98': issue('BILL-98', 'Dunning reminder worker', 'victor'),
  },
  links: [
    link('BILL-88', 'BILL-89'),
    link('BILL-88', 'BILL-90'),
    link('BILL-88', 'BILL-91'),
    link('BILL-88', 'BILL-92'),
    link('BILL-88', 'BILL-93'),
    link('BILL-88', 'BILL-94'),
    link('BILL-89', 'BILL-95'),
    link('BILL-90', 'BILL-96'),
    link('BILL-92', 'BILL-97'),
    link('BILL-93', 'BILL-98'),
    link('BILL-92', 'BILL-88'), // cycle
  ],
};

const PAY412 = {
  dataSource: DATA_SOURCE,
  issues: {
    'PAY-412': issue('PAY-412', 'Switch card settlement provider', 'wendy'),
    'PAY-413': issue('PAY-413', 'Checkout authorization flow', 'xavier'),
    'PAY-414': issue('PAY-414', 'Fraud scoring webhook', 'yara', { ownerActive: false }),
    'PAY-415': issue('PAY-415', 'Refund dispatch queue', 'zane'),
  },
  links: [
    link('PAY-412', 'PAY-413'),
    link('PAY-412', 'PAY-414'),
    link('PAY-412', 'PAY-415'),
  ],
};

export const SCENARIOS = Object.freeze({
  'ENGS-30': ENGS30,
  'AUTH-209': AUTH209,
  'BILL-88': BILL88,
  'PAY-412': PAY412,
});

export const SCENARIO_KEYS = Object.freeze(Object.keys(SCENARIOS));

/** Resolve a graph for a key: built-in scenario, or a single-issue lookup. */
export function getScenarioGraph(key) {
  return SCENARIOS[key] || null;
}

/** Spoken list of callable demo scenarios. */
export function spokenScenarioList() {
  return `Try E N G S thirty for a clean change, PAY four twelve for a cautious one, AUTH two zero nine for a cycle and departed owner, or BILL eighty eight for a blocked release.`;
}
