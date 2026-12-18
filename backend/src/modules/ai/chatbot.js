const prisma = require('../../lib/prisma');
const { getOpenAI, isMock, getChatModel, MOCK_RESPONSES } = require('../../lib/openai');

async function handleChatMessage(ws, data, sessionId) {
  const { message } = data;

  // Get or create session
  let session = await prisma.chatSession.findUnique({ where: { sessionId } });
  if (!session) {
    session = await prisma.chatSession.create({ data: { sessionId } });
  }

  // Store user message
  await prisma.chatMessage.create({
    data: { role: 'user', content: message, sessionId: session.id },
  });

  // Get recent history
  const history = await prisma.chatMessage.findMany({
    where: { sessionId: session.id },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });

  let assistantContent;

  if (isMock()) {
    // Simulate typing delay
    await new Promise(r => setTimeout(r, 800));
    assistantContent = MOCK_RESPONSES.chat(message).content;
  } else {
    try {
      const openai = getOpenAI();
      const completion = await openai.chat.completions.create({
        model: getChatModel(),
        messages: [
          {
            role: 'system',
            content: `You are the அறம் AI assistant helping sales and support teams. You can answer questions about:
- Lead management and sales pipeline strategies
- Customer relationship best practices
- Support ticket handling
- Sales analytics and reporting
Be concise, professional, and helpful.`,
          },
          ...history.map(m => ({ role: m.role, content: m.content })),
        ],
        temperature: 0.7,
        max_tokens: 500,
      });
      assistantContent = completion.choices[0].message.content;
    } catch (err) {
      assistantContent = 'Sorry, I encountered an error. Please try again.';
    }
  }

  // Store assistant response
  await prisma.chatMessage.create({
    data: { role: 'assistant', content: assistantContent, sessionId: session.id },
  });

  // Send response over WebSocket
  ws.send(JSON.stringify({
    type: 'chat_response',
    message: assistantContent,
    sessionId,
  }));
}

module.exports = { handleChatMessage };
