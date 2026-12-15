const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const where = { userId: req.user.sub };
  if (status) where.status = status;

  const [emails, total] = await Promise.all([
    prisma.email.findMany({
      where, orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit, take: +limit,
    }),
    prisma.email.count({ where }),
  ]);
  res.json({ emails, total, page: +page, pages: Math.ceil(total / limit) });
}));

router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { subject, body, to, templateType, isAiGenerated = false } = req.body;
  if (!subject || !body || !to) throw new AppError('Subject, body, and to are required', 400);

  const email = await prisma.email.create({
    data: {
      subject, body, to,
      from: process.env.SMTP_FROM || 'crm@aicrm.local',
      status: 'DRAFT', templateType, isAiGenerated,
      userId: req.user.sub,
    },
  });
  res.status(201).json(email);
}));

router.put('/:id/send', authenticate, asyncHandler(async (req, res) => {
  const email = await prisma.email.update({
    where: { id: req.params.id },
    data: { status: 'SENT', sentAt: new Date() },
  });
  // Trigger Nodemailer send here
  const nodemailer = require('nodemailer');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_PORT == 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'crm@aicrm.local',
      to: email.to,
      subject: email.subject,
      text: email.body,
    });
    res.json({ ...email, message: 'Email sent successfully via SMTP' });
  } catch (error) {
    console.error('SMTP Error:', error);
    res.status(500).json({ error: 'Failed to send email via SMTP. Please check your .env credentials.' });
  }
}));

module.exports = router;
