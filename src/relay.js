/**
 * Twilio Conversation Relay protocol adapter.
 *
 * Inbound:  setup | prompt | interrupt | dtmf | error | info
 * Outbound: text | play | sendDigits | language | config | hints | end
 * Only documented fields are emitted so Twilio never rejects a message (64107).
 */

import crypto from 'node:crypto';
import { createSession, respond, markInterrupted, splitTokens } from './dialogue.js';
import { polishReply } from './llm.js';

/** Validate X-Twilio-Signature for a WebSocket upgrade or webhook request. */
export function validateTwilioSignature(url, params, signature, authToken) {
  if (!signature || !authToken) return false;
  const keys = Object.keys(params || {}).sort();
  const data = keys.reduce((acc, k) => `${acc}${k}${params[k]}`, url);
  const expected = crypto.createHmac('sha1', authToken).update(data).digest('base64');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Create a per-call message handler.
 * send(payload) delivers one JSON message to Twilio.
 */
export function createRelayHandler({ send, graphResolver, env = process.env, onEvent = () => {} }) {
  const session = createSession();
  let streamGeneration = 0;

  const emitText = (text, { preemptible = false, interruptible = true } = {}) => {
    const generation = ++streamGeneration;
    const tokens = splitTokens(text);
    tokens.forEach((token, i) => {
      // Interrupt or a newer talk cycle cancels stale tokens.
      if (generation !== streamGeneration) return;
      send({
        type: 'text',
        token,
        last: i === tokens.length - 1,
        interruptible,
        preemptible,
      });
    });
  };

  const handleMessage = async (message) => {
    const msg = message || {};
    onEvent('inbound', msg);

    switch (msg.type) {
      case 'setup': {
        session.callSid = msg.callSid || '';
        session.from = msg.from || '';
        session.state = 'READY';
        onEvent('call-start', { callSid: session.callSid, from: session.from });
        return;
      }
      case 'prompt': {
        if (msg.last === false) return; // Interim transcript; wait for final.
        const reply = respond(session, { utterance: msg.voicePrompt || '' }, graphResolver);
        const wasInterrupted = session.interrupted;
        session.interrupted = false;
        const polished = await polishReply(reply.text, env);
        emitText(polished.text, { preemptible: wasInterrupted });
        onEvent('turn', { intent: reply.intent, key: reply.key, score: session.lastResult?.score ?? null, llm: polished.used });
        if (reply.end) {
          send({ type: 'end', handoffData: JSON.stringify({ reason: 'caller-goodbye', turns: session.turns }) });
          onEvent('call-end', { reason: 'caller-goodbye' });
        }
        return;
      }
      case 'dtmf': {
        const reply = respond(session, { dtmf: msg.digit }, graphResolver);
        emitText(reply.text, { preemptible: session.interrupted });
        onEvent('turn', { intent: reply.intent, dtmf: msg.digit });
        if (reply.end) {
          send({ type: 'end', handoffData: JSON.stringify({ reason: 'dtmf-goodbye' }) });
          onEvent('call-end', { reason: 'dtmf-goodbye' });
        }
        return;
      }
      case 'interrupt': {
        streamGeneration += 1; // Cancel queued tokens from the interrupted talk cycle.
        const ack = markInterrupted(session, msg.utteranceUntilInterrupt || '');
        onEvent('interrupt', { utteranceUntilInterrupt: msg.utteranceUntilInterrupt || '' });
        return ack;
      }
      case 'error': {
        onEvent('error', { description: msg.description || '' });
        return;
      }
      case 'info': {
        onEvent('info', { name: msg.name || '' });
        return;
      }
      default: {
        onEvent('unknown', { type: msg.type });
        return;
      }
    }
  };

  return { handleMessage, session };
}
