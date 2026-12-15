const { isMock, chatJsonCompletion, MOCK_RESPONSES } = require('../../lib/openai');
const prisma = require('../../lib/prisma');

async function generateEmail(context) {
  if (isMock()) {
    return MOCK_RESPONSES.emailGenerate(context);
  }

  const { leadName, company, templateType, senderName, additionalContext } = context;

  const templateInstructions = {
    FOLLOW_UP: 'Write a warm, professional follow-up email after an initial meeting or call.',
    PROPOSAL: 'Write a compelling proposal email that highlights value and includes a call-to-action.',
    THANK_YOU: 'Write a sincere thank-you email after a successful deal or meeting.',
    REJECTION: 'Write a polite, professional rejection email that leaves the door open for future opportunities.',
    INTRODUCTION: 'Write a concise, engaging cold outreach introduction email.',
  };

  const instruction = templateInstructions[templateType] || 'Write a professional business email.';

  return chatJsonCompletion({
    systemPrompt: `You are an expert sales email writer. ${instruction}
Return JSON: { "subject": "<email subject>", "body": "<email body with proper line breaks>" }
Return ONLY valid JSON.`,
    userContent: `Lead name: ${leadName}\nCompany: ${company || 'their company'}\nSender: ${senderName}\nContext: ${additionalContext || ''}`,
    temperature: 0.7,
    maxTokens: 600,
  });
}

async function analyzeChurnRisk(customerId) {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      tickets: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { sentiment: true, createdAt: true, status: true },
      },
    },
  });

  if (!customer) throw new Error('Customer not found');

  if (isMock()) {
    const result = MOCK_RESPONSES.churnRisk(customer);
    await prisma.customer.update({
      where: { id: customerId },
      data: { churnRisk: result.risk, churnScore: result.score },
    });
    return result;
  }

  const result = await chatJsonCompletion({
    systemPrompt: `You are a customer churn risk AI. Analyze the customer data and return:
{ "score": <0-100>, "risk": "LOW"|"MEDIUM"|"HIGH", "factors": ["<factor1>", "<factor2>"], "recommendation": "<action>" }
Return ONLY valid JSON.`,
    userContent: JSON.stringify({
      customer: { name: customer.name, lastContact: customer.lastContact, industry: customer.industry },
      recentTickets: customer.tickets,
    }),
    temperature: 0.3,
    maxTokens: 300,
  });
  await prisma.customer.update({
    where: { id: customerId },
    data: { churnRisk: result.risk, churnScore: result.score },
  });
  return result;
}

async function getSalesRecommendations(userId) {
  const leads = await prisma.lead.findMany({
    where: {
      ownerId: userId,
      stage: { notIn: ['WON', 'LOST'] },
    },
    orderBy: [{ aiScore: 'desc' }, { updatedAt: 'asc' }],
    take: 10,
    select: {
      id: true, firstName: true, lastName: true, company: true,
      stage: true, aiScore: true, lastContactAt: true, value: true,
    },
  });

  return MOCK_RESPONSES.salesRecommendations(leads);
}

module.exports = { generateEmail, analyzeChurnRisk, getSalesRecommendations };
