const WebSocket = require('ws');
const { getRedis } = require('./redis');
const logger = require('./logger');

let wss;

function initWebSocket(server) {
  wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const sessionId = new URL(req.url, 'http://localhost').searchParams.get('sessionId') || 'anonymous';
    logger.info(`WS connected: ${sessionId}`);
    ws.sessionId = sessionId;

    ws.on('message', async (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        // Route message to appropriate handler
        if (data.type === 'chat') {
          const { handleChatMessage } = require('../modules/ai/chatbot');
          await handleChatMessage(ws, data, sessionId);
        }
      } catch (err) {
        logger.error('WS message error:', err);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', () => logger.info(`WS disconnected: ${sessionId}`));
    ws.on('error', (err) => logger.error('WS error:', err));

    // Send welcome
    ws.send(JSON.stringify({ type: 'connected', message: 'Connected to அறம் AI' }));
  });

  return wss;
}

function getWSS() { return wss; }

module.exports = { initWebSocket, getWSS };
