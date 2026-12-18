require('dotenv').config();
const http = require('http');
const app = require('./app');
const prisma = require('./lib/prisma');
const { initWebSocket } = require('./lib/websocket');
const logger = require('./lib/logger');
const { connectRedis } = require('./lib/redis');
const { isMock, getAIProvider, getChatModel, getEmbeddingModel } = require('./lib/openai');

const PORT = process.env.PORT || 4000;

async function checkDatabase() {
  try {
    await Promise.race([
      prisma.$connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('connection timed out after 8s')), 8000)),
    ]);
    logger.info('🗄️  Supabase Postgres connected');
    return true;
  } catch (err) {
    const firstLine = String(err.message || err).split('\n')[0];
    logger.error(`Database connection failed: ${firstLine}`);
    logger.warn('Update DATABASE_URL and DIRECT_URL in backend/.env with your Supabase connection strings, then restart.');
    return false;
  }
}

async function bootstrap() {
  try {
    // Redis is optional — only connect when explicitly enabled
    if (process.env.ENABLE_REDIS === 'true') {
      await connectRedis();
    } else {
      logger.info('Redis disabled (optional — not required)');
    }

    await checkDatabase();

    // Create HTTP server
    const server = http.createServer(app);

    // Init WebSocket server
    initWebSocket(server);
    logger.info('WebSocket server initialized at /ws');

    server.listen(PORT, () => {
      const provider = getAIProvider();
      logger.info(`🚀 அறம் AI server running on http://localhost:${PORT}`);
      logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`🤖 AI Mode: ${isMock() ? 'MOCK' : `LIVE (${provider.toUpperCase()} · chat: ${getChatModel()} · embed: ${getEmbeddingModel()})`}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('Shutting down server...');
      server.close(async () => {
        await prisma.$disconnect().catch(() => {});
        process.exit(0);
      });
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

bootstrap();
