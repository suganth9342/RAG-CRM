const { isMock, chatJsonCompletion, MOCK_RESPONSES } = require('../../lib/openai');

async function categorizeTicket(subject, description) {
  if (isMock()) {
    return MOCK_RESPONSES.ticketCategory();
  }

  return chatJsonCompletion({
    systemPrompt: `You are a support ticket categorization AI. Given a ticket subject and description, return a JSON object with:
- category: one of "BILLING", "TECHNICAL", "GENERAL", "FEATURE_REQUEST", "BUG_REPORT", "OTHER"
- priority: one of "LOW", "MEDIUM", "HIGH", "URGENT"
- summary: a one-line summary of the ticket issue
Return ONLY valid JSON, no markdown.`,
    userContent: `Subject: ${subject}\n\nDescription: ${description}`,
    temperature: 0,
    maxTokens: 200,
  });
}

module.exports = { categorizeTicket };
