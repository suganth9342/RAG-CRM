const OpenAI = require('openai');

let _client = null;
let _clientKey = null;

function getOllamaBaseUrl() {
  const raw = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  return raw.replace(/\/+$/, '').replace(/\/v1$/, '');
}

function hasValidKey(value, invalidPrefix) {
  if (!value) return false;
  if (invalidPrefix && value.startsWith(invalidPrefix)) return false;
  return value.trim().length > 0;
}

function getAIProvider() {
  if (process.env.MOCK_AI === 'true') return 'mock';

  const configured = (process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  if (configured !== 'auto') {
    if (configured === 'ollama') return 'ollama';
    if (configured === 'gemini' && hasValidKey(process.env.GEMINI_API_KEY)) return 'gemini';
    if (configured === 'groq' && hasValidKey(process.env.GROQ_API_KEY) && process.env.GROQ_API_KEY.startsWith('gsk_')) return 'groq';
    if (configured === 'openai' && hasValidKey(process.env.OPENAI_API_KEY, 'sk-your')) return 'openai';
    return 'mock';
  }

  if (hasValidKey(process.env.OLLAMA_BASE_URL)) return 'ollama';
  if (hasValidKey(process.env.GEMINI_API_KEY)) return 'gemini';
  if (hasValidKey(process.env.GROQ_API_KEY) && process.env.GROQ_API_KEY.startsWith('gsk_')) return 'groq';
  if (hasValidKey(process.env.OPENAI_API_KEY, 'sk-your')) return 'openai';
  return 'mock';
}

function getChatModel() {
  const provider = getAIProvider();
  if (provider === 'ollama') {
    return process.env.OLLAMA_MODEL || 'llama3.2';
  }
  return process.env.OPENAI_MODEL || 'gpt-4o-mini';
}

function getEmbeddingModel() {
  const provider = getAIProvider();
  if (provider === 'ollama') {
    return process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text';
  }
  return process.env.OPENAI_EMBED_MODEL || 'text-embedding-3-small';
}

function getOpenAI() {
  const provider = getAIProvider();
  const cacheKey = `${provider}:${getOllamaBaseUrl()}:${process.env.GEMINI_API_KEY || ''}:${process.env.GROQ_API_KEY || ''}:${process.env.OPENAI_API_KEY || ''}`;

  if (!_client || _clientKey !== cacheKey) {
    _clientKey = cacheKey;
    if (provider === 'ollama') {
      _client = new OpenAI({
        apiKey: process.env.OLLAMA_API_KEY || 'ollama',
        baseURL: `${getOllamaBaseUrl()}/v1`,
      });
    } else if (provider === 'gemini') {
      _client = new OpenAI({
        apiKey: process.env.GEMINI_API_KEY,
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      });
    } else if (provider === 'groq') {
      _client = new OpenAI({
        apiKey: process.env.GROQ_API_KEY,
        baseURL: 'https://api.groq.com/openai/v1',
      });
    } else {
      _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
  }
  return _client;
}

const isMock = () => getAIProvider() === 'mock';

function parseAIJson(raw) {
  if (!raw || typeof raw !== 'string') {
    throw new Error('Empty AI response');
  }
  const trimmed = raw.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences (common with local LLMs like Ollama)
    const fenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try {
      return JSON.parse(fenced);
    } catch {
      const match = fenced.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
      if (match) {
        return JSON.parse(match[1]);
      }
      throw new Error(`Invalid JSON from AI provider: ${trimmed.slice(0, 120)}`);
    }
  }
}

async function chatJsonCompletion({ systemPrompt, userContent, temperature = 0.3, maxTokens = 300 }) {
  const openai = getOpenAI();
  const provider = getAIProvider();

  const params = {
    model: getChatModel(),
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    temperature,
    max_tokens: maxTokens,
  };

  if (provider === 'ollama' || provider === 'openai' || provider === 'groq') {
    params.response_format = { type: 'json_object' };
  }

  let response;
  try {
    response = await openai.chat.completions.create(params);
  } catch (err) {
    // Some local Ollama models/versions reject response_format — retry without it
    if (params.response_format) {
      delete params.response_format;
      response = await openai.chat.completions.create(params);
    } else {
      throw err;
    }
  }
  return parseAIJson(response.choices[0].message.content);
}

async function getOllamaStatus() {
  const baseUrl = getOllamaBaseUrl();
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) {
      return { reachable: false, baseUrl, error: `HTTP ${res.status}`, models: [] };
    }
    const data = await res.json();
    const models = Array.isArray(data.models) ? data.models.map(m => m.name) : [];
    return { reachable: true, baseUrl, models };
  } catch (err) {
    return { reachable: false, baseUrl, error: err.message, models: [] };
  }
}

// ─── Mock Responses ───────────────────────────────────────────────────────────

const MOCK_RESPONSES = {
  sentiment: () => ({
    label: ['POSITIVE', 'NEUTRAL', 'NEGATIVE'][Math.floor(Math.random() * 3)],
    score: +(Math.random() * 0.4 + 0.6).toFixed(2),
    explanation: 'Mock sentiment analysis result.',
  }),

  leadScore: (lead) => ({
    score: Math.floor(Math.random() * 40 + 55),
    label: Math.random() > 0.5 ? 'High Potential' : 'Medium Potential',
    reasoning: `Based on ${lead.industry || 'industry'} and ${lead.companySize || 'company size'}, this lead shows moderate conversion potential.`,
  }),

  chat: (message) => ({
    content: `I'm the அறம் AI assistant (demo mode). You said: "${message}". In production, I'll use your configured AI model to give smart answers about your customers, leads, and tickets!`,
  }),

  emailGenerate: (context) => ({
    subject: `Follow-up: ${context.leadName || 'Our Conversation'}`,
    body: `Hi ${context.leadName || 'there'},\n\nThank you for your interest. I wanted to follow up on our recent discussion and see if you have any questions.\n\nBest regards,\n${context.senderName || 'The Sales Team'}`,
  }),

  churnRisk: (customer) => {
    const scores = [15, 45, 80];
    const score = scores[Math.floor(Math.random() * 3)];
    return {
      score,
      risk: score < 30 ? 'LOW' : score < 60 ? 'MEDIUM' : 'HIGH',
      factors: [
        'Low ticket frequency in the last 30 days',
        'Positive sentiment trend',
        'Regular login activity',
      ],
      recommendation: 'Schedule a quarterly check-in call.',
    };
  },

  ticketCategory: () => ({
    category: ['BILLING', 'TECHNICAL', 'GENERAL', 'BUG_REPORT'][Math.floor(Math.random() * 4)],
    priority: ['LOW', 'MEDIUM', 'HIGH'][Math.floor(Math.random() * 3)],
    summary: 'Mock AI ticket categorization.',
  }),

  ragAnswer: (question) => ({
    answer: `This is a mock RAG response for: "${question}". In production, the AI will search your uploaded documents and provide accurate, cited answers.`,
    sources: ['Sample Document.pdf (p.3)'],
  }),

  salesRecommendations: (leads) => leads.slice(0, 5).map((l, i) => ({
    leadId: l.id,
    leadName: `${l.firstName} ${l.lastName}`,
    reason: ['High score + 3 days since last contact', 'Proposal stage — close window!', 'Replied to last email'][i % 3],
    action: ['Send follow-up email', 'Schedule demo call', 'Send pricing proposal'][i % 3],
    priority: i + 1,
  })),
};

module.exports = {
  getOpenAI,
  isMock,
  getAIProvider,
  getChatModel,
  getEmbeddingModel,
  getOllamaBaseUrl,
  getOllamaStatus,
  parseAIJson,
  chatJsonCompletion,
  MOCK_RESPONSES,
};
