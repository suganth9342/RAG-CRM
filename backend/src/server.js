require('dotenv').config();
const http = require('http');
const app = require('./app');
const { initWebSocket } = require('./lib/websocket');
const logger = require('./lib/logger');
const { connectRedis } = require('./lib/redis');
const { isMock, getAIProvider, getChatModel, getEmbeddingModel } = require('./lib/openai');

const PORT = process.env.PORT || 4000;

async function bootstrap() {
  try {
    // Connect Redis
    await connectRedis();

    // Create HTTP server
    const server = http.createServer(app);

    // Init WebSocket server
    initWebSocket(server);
    logger.info('WebSocket server initialized');

    server.listen(PORT, () => {
      const provider = getAIProvider();
      logger.info(`🚀 AI CRM Server running on http://localhost:${PORT}`);
      logger.info(`📊 Environment: ${process.env.NODE_ENV}`);
      logger.info(`🤖 AI Mode: ${isMock() ? 'MOCK' : `LIVE (${provider.toUpperCase()} · chat: ${getChatModel()} · embed: ${getEmbeddingModel()})`}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('Shutting down server...');
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

bootstrap();
