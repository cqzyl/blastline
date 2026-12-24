/**
 * Local text-mode call simulator. Exercises the exact same dialogue engine
 * used by the Twilio WebSocket handler, without needing a phone number.
 *
 * Usage:
 *   node scripts/simulate-call.js --script ENGS-30
 *   node scripts/simulate-call.js --json --script ENGS-30
 *   node scripts/simulate-call.js            (interactive)
 */

import readline from 'node:readline';
import { createSession, respond, WELCOME } from '../src/dialogue.js';
import { getScenarioGraph } from '../src/scenarios.js';

const PRESET = {
  'ENGS-30': [
    'Analyze ENGS-30',
    'Which issues are affected?',
    'Who owns the risk?',
    'Why did the score drop?',
    'Goodbye',
  ],
  'AUTH-209': [
    'Check AUTH-209',
    'Who owns the risk?',
    'Why did the score drop?',
    'Goodbye',
  ],
};

function runScript(key, json = false) {
  const lines = PRESET[key] || PRESET['ENGS-30'];
  const session = createSession();
  const transcript = [{ speaker: 'BlastLine', text: WELCOME }];
  if (!json) console.log(`BlastLine: ${WELCOME}\n`);

  for (const line of lines) {
    const reply = respond(session, { utterance: line }, getScenarioGraph);
    transcript.push({ speaker: 'Caller', text: line, intent: reply.intent });
    transcript.push({ speaker: 'BlastLine', text: reply.text, score: session.lastResult?.score ?? null });
    if (!json) {
      console.log(`Caller: ${line}  [intent=${reply.intent}]`);
      console.log(`BlastLine: ${reply.text}\n`);
    }
    if (reply.end) break;
  }
  if (json) console.log(JSON.stringify(transcript, null, 2));
}

if (process.argv.includes('--script')) {
  const idx = process.argv.indexOf('--script');
  runScript(process.argv[idx + 1] || 'ENGS-30', process.argv.includes('--json'));
} else {
  const session = createSession();
  console.log(`BlastLine: ${WELCOME}\n`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'Caller: ' });
  rl.prompt();
  rl.on('line', async (line) => {
    const reply = respond(session, { utterance: line }, getScenarioGraph);
    console.log(`BlastLine [${reply.intent}]: ${reply.text}\n`);
    if (reply.end) {
      rl.close();
      return;
    }
    rl.prompt();
  });
  rl.on('close', () => process.exit(0));
}
