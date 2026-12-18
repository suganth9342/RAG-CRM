const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');
const logger = require('../../lib/logger');

const FROM_FALLBACK = 'அறம் AI <no-reply@aram.ai>';

function isSmtpConfigured() {
  const mode = (process.env.EMAIL_DELIVERY || 'auto').toLowerCase();
  if (mode === 'mock') return false;
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass } = process.env;
  if (!host || !user || !pass) return false;
  // Ignore placeholder values from .env.example
  const placeholder = /^(your_|changeme|xxx|replace)/i;
  if (placeholder.test(user) || placeholder.test(pass) || user.length < 4) return false;
  return true;
}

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
      from: process.env.SMTP_FROM || FROM_FALLBACK,
      status: 'DRAFT', templateType, isAiGenerated,
      userId: req.user.sub,
    },
  });
  res.status(201).json(email);
}));

router.put('/:id/send', authenticate, asyncHandler(async (req, res) => {
  const existing = await prisma.email.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('Email not found', 404);

  if (isSmtpConfigured()) {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || FROM_FALLBACK,
        to: existing.to,
        subject: existing.subject,
        text: existing.body,
      });
    } catch (err) {
      await prisma.email.update({ where: { id: existing.id }, data: { status: 'FAILED' } });
      logger.error(`SMTP send failed: ${err.message}`);
      throw new AppError('SMTP delivery failed. Check your SMTP settings in backend/.env', 502);
    }
  } else {
    logger.info(`Email ${existing.id} marked SENT in simulated delivery mode (SMTP not configured)`);
  }

  const email = await prisma.email.update({
    where: { id: existing.id },
    data: { status: 'SENT', sentAt: new Date() },
  });
  res.json({
    ...email,
    message: isSmtpConfigured() ? 'Email sent successfully via SMTP' : 'Email marked as sent (simulated — configure SMTP in backend/.env for real delivery)',
  });
}));

module.exports = router;
