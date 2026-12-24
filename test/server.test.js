import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';

test('HTTP endpoints: health, TwiML via GET/POST, signed status callback', async () => {
  const { server } = createServer({
    PORT: '0',
    HOST: '127.0.0.1',
    DEV_MODE: '0',
    TWILIO_AUTH_TOKEN: 'secret-token',
    PUBLIC_WS_URL: 'wss://example.com/ws',
    PUBLIC_BASE_URL: 'http://127.0.0.1:9999',
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).service, 'blastline');

    for (const method of ['GET', 'POST']) {
      const twiml = await fetch(`${base}/twiml`, { method });
      assert.equal(twiml.status, 200);
      assert.match(await twiml.text(), /url="wss:\/\/example.com\/ws"/);
    }

    const unsigned = await fetch(`${base}/status`, {
      method: 'POST',
      body: 'CallSid=CA123&CallStatus=completed',
    });
    assert.equal(unsigned.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
