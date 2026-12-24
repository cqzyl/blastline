import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRelayHandler, validateTwilioSignature } from '../src/relay.js';
import { getScenarioGraph } from '../src/scenarios.js';
import { buildTwiML } from '../src/server.js';

function captureHandler(env = {}) {
  const sent = [];
  const events = [];
  const { handleMessage, session } = createRelayHandler({
    send: (m) => sent.push(m),
    graphResolver: getScenarioGraph,
    env,
    onEvent: (event, data) => events.push({ event, data }),
  });
  return { handleMessage, sent, events, session };
}

test('Conversation Relay call flow emits valid text token streams', async () => {
  const { handleMessage, sent } = captureHandler();
  await handleMessage({ type: 'setup', callSid: 'CA123', from: '+15550001111' });
  await handleMessage({ type: 'prompt', voicePrompt: 'Analyze ENGS-30', lang: 'en-US', last: true });

  const texts = sent.filter((m) => m.type === 'text');
  assert.ok(texts.length >= 3);
  assert.equal(texts.filter((m) => m.last === true).length, 1);
  assert.equal(texts[texts.length - 1].last, true);
  assert.ok(texts.every((m) => typeof m.token === 'string' && m.token.length > 0));
  assert.ok(texts.every((m) => m.interruptible === true));
  assert.ok(texts.every((m) => !('foo' in m)));
  assert.match(texts.map((m) => m.token).join(''), /88 out of 100/);
});

test('interim prompts are ignored and interrupts cancel stale tokens', async () => {
  const { handleMessage, sent } = captureHandler();
  await handleMessage({ type: 'setup' });
  await handleMessage({ type: 'prompt', voicePrompt: 'Analyze', last: false });
  assert.equal(sent.length, 0);
  const ack = await handleMessage({ type: 'interrupt', utteranceUntilInterrupt: 'wait' });
  assert.equal(ack.preemptible, true);
  await handleMessage({ type: 'prompt', voicePrompt: 'Check AUTH-209', last: true });
  const texts = sent.filter((m) => m.type === 'text');
  assert.ok(texts.some((m) => m.preemptible === true));
  assert.match(texts.map((m) => m.token).join(''), /54 out of 100/);
});

test('DTMF shortcut and goodbye send end message', async () => {
  const { handleMessage, sent } = captureHandler();
  await handleMessage({ type: 'setup' });
  await handleMessage({ type: 'prompt', voicePrompt: 'ENGS-30', last: true });
  await handleMessage({ type: 'dtmf', digit: '4' });
  const bye = sent.filter((m) => m.type === 'end');
  assert.equal(bye.length, 0);
  await handleMessage({ type: 'dtmf', digit: '9' });
  assert.equal(sent.filter((m) => m.type === 'end').length, 1);
});

test('Twilio signature validation uses HMAC-SHA1', () => {
  const url = 'https://example.com/status';
  const params = { CallSid: 'CA123', CallStatus: 'completed' };
  const token = 'test-token';
  const data = 'CallSidCA123CallStatuscompleted';
  const sig = crypto.createHmac('sha1', token).update(url + data).digest('base64');
  assert.equal(validateTwilioSignature(url, params, sig, token), true);
  assert.equal(validateTwilioSignature(url, params, 'wrong', token), false);
  assert.equal(validateTwilioSignature(url, params, sig, 'other-token'), false);
});

test('TwiML follows ConversationRelay schema', () => {
  const xml = buildTwiML({ wsUrl: 'wss://example.com/ws' });
  assert.match(xml, /<ConversationRelay/);
  assert.match(xml, /url="wss:\/\/example.com\/ws"/);
  assert.match(xml, /welcomeGreetingInterruptible="speech"/);
  assert.match(xml, /dtmfDetection="true"/);
});
