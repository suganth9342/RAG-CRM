const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');

// GET /api/analytics/overview
router.get('/overview', authenticate, asyncHandler(async (req, res) => {
  const [
    totalLeads, wonLeads, lostLeads,
    totalTickets, openTickets, resolvedTickets,
    totalCustomers,
    pipelineValue,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.count({ where: { stage: 'WON' } }),
    prisma.lead.count({ where: { stage: 'LOST' } }),
    prisma.ticket.count(),
    prisma.ticket.count({ where: { status: 'OPEN' } }),
    prisma.ticket.count({ where: { status: 'RESOLVED' } }),
    prisma.customer.count(),
    prisma.lead.aggregate({ _sum: { value: true }, where: { stage: { notIn: ['WON', 'LOST'] } } }),
  ]);

  const conversionRate = totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(1) : 0;

  res.json({
    leads: { total: totalLeads, won: wonLeads, lost: lostLeads, conversionRate: +conversionRate },
    tickets: { total: totalTickets, open: openTickets, resolved: resolvedTickets },
    customers: { total: totalCustomers },
    pipeline: { value: pipelineValue._sum.value || 0 },
  });
}));

// GET /api/analytics/leads-by-stage
router.get('/leads-by-stage', authenticate, asyncHandler(async (req, res) => {
  const stages = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];
  const results = await Promise.all(
    stages.map(async stage => {
      const [count, value] = await Promise.all([
        prisma.lead.count({ where: { stage } }),
        prisma.lead.aggregate({ _sum: { value: true }, where: { stage } }),
      ]);
      return { stage, count, value: value._sum.value || 0 };
    })
  );
  res.json(results);
}));

// GET /api/analytics/leads-over-time
router.get('/leads-over-time', authenticate, asyncHandler(async (req, res) => {
  const { days = 30 } = req.query;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const leads = await prisma.lead.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true, stage: true },
  });

  // Group by date
  const byDate = {};
  leads.forEach(l => {
    const d = l.createdAt.toISOString().split('T')[0];
    byDate[d] = (byDate[d] || 0) + 1;
  });

  const result = Object.entries(byDate)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  res.json(result);
}));

// GET /api/analytics/tickets-by-category
router.get('/tickets-by-category', authenticate, asyncHandler(async (req, res) => {
  const categories = ['BILLING', 'TECHNICAL', 'GENERAL', 'FEATURE_REQUEST', 'BUG_REPORT', 'OTHER'];
  const results = await Promise.all(
    categories.map(async category => ({
      category,
      count: await prisma.ticket.count({ where: { category } }),
    }))
  );
  res.json(results.filter(r => r.count > 0));
}));

// GET /api/analytics/sentiment-distribution
router.get('/sentiment-distribution', authenticate, asyncHandler(async (req, res) => {
  const [positive, neutral, negative] = await Promise.all([
    prisma.ticket.count({ where: { sentiment: 'POSITIVE' } }),
    prisma.ticket.count({ where: { sentiment: 'NEUTRAL' } }),
    prisma.ticket.count({ where: { sentiment: 'NEGATIVE' } }),
  ]);
  res.json({ POSITIVE: positive, NEUTRAL: neutral, NEGATIVE: negative });
}));

// GET /api/analytics/top-performers
router.get('/top-performers', authenticate, asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    include: { _count: { select: { leads: true } } },
    where: { role: { in: ['SALES_EMPLOYEE', 'SALES_MANAGER'] } },
  });

  const performers = await Promise.all(users.map(async u => ({
    id: u.id,
    name: `${u.firstName} ${u.lastName}`,
    totalLeads: u._count.leads,
    wonLeads: await prisma.lead.count({ where: { ownerId: u.id, stage: 'WON' } }),
  })));

  res.json(performers.sort((a, b) => b.wonLeads - a.wonLeads).slice(0, 5));
}));

module.exports = router;
