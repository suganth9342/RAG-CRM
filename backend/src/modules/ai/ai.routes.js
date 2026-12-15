const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const { scoreSingleLead, scoreLeads } = require('./leadScoring');
const { generateEmail, analyzeChurnRisk, getSalesRecommendations } = require('./aiServices');
const { analyzeSentiment } = require('./sentiment');

// POST /api/ai/lead-score/:leadId
router.post('/lead-score/:leadId', authenticate, asyncHandler(async (req, res) => {
  const results = await scoreSingleLead(req.params.leadId);
  res.json(results[0]);
}));

// POST /api/ai/lead-score/batch
router.post('/lead-score/batch', authenticate, asyncHandler(async (req, res) => {
  const { leadIds } = req.body;
  if (!leadIds?.length) throw new AppError('leadIds array required', 400);
  const results = await scoreLeads(leadIds);
  res.json(results);
}));

// POST /api/ai/email/generate
router.post('/email/generate', authenticate, asyncHandler(async (req, res) => {
  const email = await generateEmail({ ...req.body, senderName: `${req.user.firstName || 'Sales Team'}` });
  res.json(email);
}));

// POST /api/ai/churn-risk/:customerId
router.post('/churn-risk/:customerId', authenticate, asyncHandler(async (req, res) => {
  const result = await analyzeChurnRisk(req.params.customerId);
  res.json(result);
}));

// GET /api/ai/sales-recommendations
router.get('/sales-recommendations', authenticate, asyncHandler(async (req, res) => {
  const recommendations = await getSalesRecommendations(req.user.sub);
  res.json(recommendations);
}));

// POST /api/ai/sentiment
router.post('/sentiment', authenticate, asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) throw new AppError('Text required', 400);
  const result = await analyzeSentiment(text);
  res.json(result);
}));

// GET /api/ai/mode
router.get('/mode', (req, res) => {
  const { isMock, getAIProvider, getChatModel, getEmbeddingModel, getOllamaBaseUrl } = require('../../lib/openai');
  const provider = getAIProvider();
  res.json({
    mode: isMock() ? 'mock' : 'live',
    provider,
    model: getChatModel(),
    embeddingModel: getEmbeddingModel(),
    ...(provider === 'ollama' && { baseUrl: getOllamaBaseUrl() }),
  });
});

// GET /api/ai/ollama/status
router.get('/ollama/status', asyncHandler(async (req, res) => {
  const { getOllamaStatus } = require('../../lib/openai');
  const status = await getOllamaStatus();
  res.json(status);
}));

module.exports = router;
