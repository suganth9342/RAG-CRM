const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');
const { analyzeSentiment } = require('../ai/sentiment');
const { categorizeTicket } = require('../ai/ticketAI');

// GET /api/tickets
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { status, priority, category, search, page = 1, limit = 20 } = req.query;
  const where = {};
  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (category) where.category = category;
  if (search) {
    where.OR = [
      { subject: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: +limit,
    }),
    prisma.ticket.count({ where }),
  ]);

  res.json({ tickets, total, page: +page, pages: Math.ceil(total / limit) });
}));

// GET /api/tickets/:id
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const ticket = await prisma.ticket.findUnique({
    where: { id: req.params.id },
    include: {
      customer: true,
      assignee: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!ticket) throw new AppError('Ticket not found', 404);
  res.json(ticket);
}));

// POST /api/tickets
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { subject, description, customerId, assigneeId } = req.body;
  if (!subject || !description) throw new AppError('Subject and description required', 400);

  // AI categorization + sentiment (async, non-blocking)
  const [aiCategory, sentiment] = await Promise.all([
    categorizeTicket(subject, description).catch(() => ({ category: 'GENERAL', priority: 'MEDIUM', summary: '' })),
    analyzeSentiment(description).catch(() => ({ label: 'NEUTRAL', score: 0.5 })),
  ]);

  const ticket = await prisma.ticket.create({
    data: {
      subject, description,
      customerId: customerId || null,
      assigneeId: assigneeId || null,
      category: aiCategory.category,
      priority: aiCategory.priority,
      sentiment: sentiment.label,
      sentimentScore: sentiment.score,
      aiSummary: aiCategory.summary,
    },
    include: {
      customer: { select: { id: true, name: true } },
      assignee: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  res.status(201).json(ticket);
}));

// PUT /api/tickets/:id
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const ticket = await prisma.ticket.update({
    where: { id: req.params.id },
    data: {
      ...req.body,
      ...(req.body.status === 'RESOLVED' && { resolvedAt: new Date() }),
    },
    include: { customer: true, assignee: { select: { id: true, firstName: true, lastName: true } } },
  });
  res.json(ticket);
}));

// POST /api/tickets/:id/messages
router.post('/:id/messages', authenticate, asyncHandler(async (req, res) => {
  const { content, isFromCustomer = false, authorName } = req.body;
  if (!content) throw new AppError('Message content required', 400);

  // Analyze sentiment of new message
  const sentiment = await analyzeSentiment(content).catch(() => ({ label: 'NEUTRAL', score: 0.5 }));

  const message = await prisma.ticketMessage.create({
    data: {
      content, isFromCustomer, authorName,
      ticketId: req.params.id,
      sentiment: sentiment.label,
      sentimentScore: sentiment.score,
    },
  });

  // Update ticket's last sentiment
  await prisma.ticket.update({
    where: { id: req.params.id },
    data: { sentiment: sentiment.label, sentimentScore: sentiment.score, updatedAt: new Date() },
  });

  res.status(201).json(message);
}));

module.exports = router;
