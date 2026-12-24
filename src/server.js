/**
 * BlastLine HTTP + Conversation Relay WebSocket server.
 * Zero framework: Node http + ws.
 */

import http from 'node:http';
import { WebSocketServer } from 'ws';
import { WELCOME } from './dialogue.js';
import { createRelayHandler, validateTwilioSignature } from './relay.js';
import { getScenarioGraph } from './scenarios.js';

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildTwiML({ wsUrl, greeting = WELCOME }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay
      url="${escapeXml(wsUrl)}"
      welcomeGreeting="${escapeXml(greeting)}"
      welcomeGreetingInterruptible="speech"
      language="en-US"
      interruptSensitivity="medium"
      speechTimeout="auto"
      ignoreBackchannel="true"
      echoPromptFiltering="true"
      dtmfDetection="true"
      hints="BlastLine, blast radius, E N G S, PAY, AUTH, BILL, GO, CAUTION, BLOCK, A D R, who owns the risk">
    </ConversationRelay>
  </Connect>
</Response>`;
}

export function createServer(env = process.env) {
  const port = Number(env.PORT || 3000);
  // Bind all interfaces by default so PaaS/containers (Render, HF Spaces, Fly.io)
  // can reach the process; set HOST=127.0.0.1 for local-only runs.
  const host = env.HOST || '0.0.0.0';
  const devMode = env.DEV_MODE === '1';
  const authToken = env.TWILIO_AUTH_TOKEN || '';
  // Render injects RENDER_EXTERNAL_URL automatically (e.g. https://blastline.onrender.com).
  // Derive the public wss:// endpoint from it so deployment needs zero manual URL config.
  const externalHost = env.PUBLIC_HOST ||
    (env.RENDER_EXTERNAL_URL ? new URL(env.RENDER_EXTERNAL_URL).host : '');
  const publicWsUrl = env.PUBLIC_WS_URL || `wss://${externalHost || 'example.com'}/ws`;
  const publicBaseUrl = env.PUBLIC_BASE_URL ||
    env.RENDER_EXTERNAL_URL ||
    `https://${externalHost || 'example.com'}`;

  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'blastline', devMode }));
      return;
    }

    if (url.pathname === '/twiml' && (req.method === 'GET' || req.method === 'POST')) {
      res.writeHead(200, { 'Content-Type': 'application/xml' });
      res.end(buildTwiML({ wsUrl: publicWsUrl }));
      return;
    }

    if (url.pathname === '/status' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        if (!devMode && authToken) {
          const params = Object.fromEntries(new URLSearchParams(body).entries());
          const signature = req.headers['x-twilio-signature'];
          const fullUrl = `${publicBaseUrl}/status`;
          if (!validateTwilioSignature(fullUrl, params, signature, authToken)) {
            console.warn('[status] signature validation failed');
            res.writeHead(403, { 'Content-Type': 'text/plain' });
            res.end('Forbidden');
            return;
          }
        }
        console.log('[call-status]', body.slice(0, 500));
        res.writeHead(200, { 'Content-Type': 'application/xml' });
        res.end('<Response/>');
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });

  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname !== '/ws') {
      socket.destroy();
      return;
    }

    if (!devMode && authToken) {
      const signature = req.headers['x-twilio-signature'];
      const params = Object.fromEntries(url.searchParams.entries());
      const httpsUrl = `https://${req.headers.host}${req.url}`;
      const wssUrl = `wss://${req.headers.host}${req.url}`;
      const valid =
        validateTwilioSignature(httpsUrl, params, signature, authToken) ||
        validateTwilioSignature(wssUrl, params, signature, authToken);
      if (!valid) {
        console.warn('[ws] signature validation failed');
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws) => {
    console.log('[ws] Conversation Relay connected');
    const send = (payload) => {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(payload));
    };
    const { handleMessage } = createRelayHandler({
      send,
      graphResolver: getScenarioGraph,
      env,
      onEvent: (event, data) => console.log('[relay]', event, JSON.stringify(data)),
    });

    ws.on('message', async (raw) => {
      try {
        await handleMessage(JSON.parse(raw.toString()));
      } catch (err) {
        console.error('[ws] message error', err.message);
      }
    });
    ws.on('close', () => console.log('[ws] disconnected'));
  });

  return { server, wss, port, host };
}

// Run directly when invoked as main module.
if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  const { server, port, host, wss } = createServer();
  server.listen(port, host, () => {
    console.log(`BlastLine listening on http://${host}:${port} (TwiML: /twiml, WS: /ws)`);
  });
  process.on('SIGINT', () => {
    wss.close();
    server.close(() => process.exit(0));
  });
}
