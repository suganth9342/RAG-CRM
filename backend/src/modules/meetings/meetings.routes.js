const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const where = {};
  if (from) where.startTime = { gte: new Date(from) };
  if (to) where.startTime = { ...where.startTime, lte: new Date(to) };

  const meetings = await prisma.meeting.findMany({
    where,
    include: {
      attendees: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
      lead: { select: { id: true, firstName: true, lastName: true, company: true } },
    },
    orderBy: { startTime: 'asc' },
  });
  res.json(meetings);
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const meeting = await prisma.meeting.findUnique({
    where: { id: req.params.id },
    include: {
      attendees: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } },
      lead: true,
    },
  });
  if (!meeting) throw new AppError('Meeting not found', 404);
  res.json(meeting);
}));

router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { title, description, startTime, endTime, location, meetingUrl, leadId, attendeeIds = [] } = req.body;
  if (!title || !startTime || !endTime) throw new AppError('Title, startTime, and endTime required', 400);

  const meeting = await prisma.meeting.create({
    data: {
      title, description,
      startTime: new Date(startTime), endTime: new Date(endTime),
      location, meetingUrl,
      leadId: leadId || null,
      attendees: {
        create: [...new Set([req.user.sub, ...attendeeIds])].map(userId => ({ userId })),
      },
    },
    include: {
      attendees: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
      lead: { select: { id: true, firstName: true, lastName: true } },
    },
  });
  res.status(201).json(meeting);
}));

router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const { attendeeIds, leadId, startTime, endTime, ...rest } = req.body;
  const data = { ...rest };
  if (startTime) data.startTime = new Date(startTime);
  if (endTime) data.endTime = new Date(endTime);
  if (leadId !== undefined) data.leadId = leadId || null;
  const meeting = await prisma.meeting.update({
    where: { id: req.params.id },
    data,
    include: { attendees: { include: { user: { select: { id: true, firstName: true, lastName: true } } } } },
  });
  res.json(meeting);
}));

router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  await prisma.meeting.delete({ where: { id: req.params.id } });
  res.json({ message: 'Meeting deleted' });
}));

module.exports = router;
