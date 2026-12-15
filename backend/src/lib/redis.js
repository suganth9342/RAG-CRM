const Redis = require('ioredis');
const logger = require('./logger');

let redisClient;
let loggedConnError = false;

async function connectRedis() {
  redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times) => Math.min(times * 1000, 10000),
  });

  redisClient.on('error', (err) => {
    if (err?.code === 'ECONNREFUSED') {
      if (!loggedConnError) {
        loggedConnError = true;
        logger.warn(`Redis unavailable (${process.env.REDIS_URL || 'redis://localhost:6379'}). Retrying in background...`);
      }
      return;
    }
    logger.error('Redis error:', err);
  });

  redisClient.on('connect', () => {
    loggedConnError = false;
    logger.info('Redis connected');
  });

  return redisClient;
}

function getRedis() {
  if (!redisClient) throw new Error('Redis not connected');
  return redisClient;
}

module.exports = { connectRedis, getRedis };
