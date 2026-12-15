const { isMock, chatJsonCompletion, MOCK_RESPONSES } = require('../../lib/openai');

async function analyzeSentiment(text) {
  if (isMock()) {
    return MOCK_RESPONSES.sentiment();
  }

  return chatJsonCompletion({
    systemPrompt: `You are a sentiment analysis engine. Analyze the given text and return a JSON object with:
- label: "POSITIVE", "NEUTRAL", or "NEGATIVE"
- score: confidence between 0 and 1
- explanation: brief one-line reason
Return ONLY valid JSON, no markdown.`,
    userContent: text,
    temperature: 0,
    maxTokens: 150,
  });
}

module.exports = { analyzeSentiment };
