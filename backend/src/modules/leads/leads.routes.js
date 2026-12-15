const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');

// GET /api/leads
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { stage, search, ownerId, page = 1, limit = 20, sortBy = 'createdAt', order = 'desc' } = req.query;
  const where = {};
  if (stage) where.stage = stage;
  if (ownerId) where.ownerId = ownerId;
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { company: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: { owner: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
      orderBy: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: +limit,
    }),
    prisma.lead.count({ where }),
  ]);

  res.json({ leads, total, page: +page, pages: Math.ceil(total / limit) });
}));

// GET /api/leads/kanban
router.get('/kanban', authenticate, asyncHandler(async (req, res) => {
  const stages = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];
  const results = await Promise.all(
    stages.map(stage =>
      prisma.lead.findMany({
        where: { stage },
        include: { owner: { select: { id: true, firstName: true, lastName: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      })
    )
  );
  const kanban = {};
  stages.forEach((s, i) => kanban[s] = results[i]);
  res.json(kanban);
}));

// GET /api/leads/:id
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const lead = await prisma.lead.findUnique({
    where: { id: req.params.id },
    include: {
      owner: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      activities: { orderBy: { createdAt: 'desc' }, take: 20 },
      meetings: { orderBy: { startTime: 'asc' } },
      customer: true,
    },
  });
  if (!lead) throw new AppError('Lead not found', 404);
  res.json(lead);
}));

// POST /api/leads
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { title, firstName, lastName, email, phone, company, industry, companySize, source, stage, value, notes } = req.body;
  if (!firstName || !lastName || !email) throw new AppError('First name, last name, and email are required', 400);

  const lead = await prisma.lead.create({
    data: {
      title: title || `${firstName} ${lastName}`,
      firstName, lastName, email, phone, company, industry,
      companySize, source, stage, value: value ? +value : null, notes,
      ownerId: req.user.sub,
    },
    include: { owner: { select: { id: true, firstName: true, lastName: true } } },
  });

  // Log activity
  await prisma.activity.create({
    data: { type: 'note', content: 'Lead created', leadId: lead.id, userId: req.user.sub },
  });

  res.status(201).json(lead);
}));

// PUT /api/leads/:id
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('Lead not found', 404);

  const { stage, ...rest } = req.body;
  const updateData = { ...rest };
  if (stage && stage !== existing.stage) {
    updateData.stage = stage;
    if (stage === 'WON' || stage === 'LOST') updateData.closedAt = new Date();
    await prisma.activity.create({
      data: {
        type: 'stage_change',
        content: `Stage changed from ${existing.stage} to ${stage}`,
        leadId: req.params.id,
        userId: req.user.sub,
      },
    });
  }

  const lead = await prisma.lead.update({
    where: { id: req.params.id },
    data: updateData,
    include: { owner: { select: { id: true, firstName: true, lastName: true } } },
  });
  res.json(lead);
}));

// DELETE /api/leads/:id
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  await prisma.lead.delete({ where: { id: req.params.id } });
  res.json({ message: 'Lead deleted' });
}));

// POST /api/leads/:id/activities
router.post('/:id/activities', authenticate, asyncHandler(async (req, res) => {
  const { type, content } = req.body;
  const activity = await prisma.activity.create({
    data: { type, content, leadId: req.params.id, userId: req.user.sub },
    include: { user: { select: { firstName: true, lastName: true } } },
  });
  res.status(201).json(activity);
}));

module.exports = router;
