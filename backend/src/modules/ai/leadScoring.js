const { isMock, chatJsonCompletion, MOCK_RESPONSES } = require('../../lib/openai');
const prisma = require('../../lib/prisma');

async function scoreLeads(leadIds) {
  const leads = await prisma.lead.findMany({
    where: { id: { in: leadIds } },
    select: { id: true, firstName: true, lastName: true, industry: true, companySize: true, source: true, stage: true, value: true },
  });

  const results = await Promise.all(leads.map(async (lead) => {
    let score;
    if (isMock()) {
      score = MOCK_RESPONSES.leadScore(lead);
    } else {
      score = await chatJsonCompletion({
        systemPrompt: `You are a lead scoring AI. Based on the lead profile, estimate conversion probability.
Return JSON: { "score": <0-100>, "label": "<Low|Medium|High> Potential", "reasoning": "<1 sentence>" }
Return ONLY valid JSON.`,
        userContent: JSON.stringify(lead),
        temperature: 0.3,
        maxTokens: 150,
      });
    }

    // Persist to DB
    await prisma.lead.update({
      where: { id: lead.id },
      data: { aiScore: score.score, aiScoreLabel: score.label },
    });

    return { leadId: lead.id, ...score };
  }));

  return results;
}

async function scoreSingleLead(leadId) {
  return scoreLeads([leadId]);
}

module.exports = { scoreLeads, scoreSingleLead };
