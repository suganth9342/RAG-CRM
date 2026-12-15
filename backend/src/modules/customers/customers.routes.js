const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');
const prisma = require('../../lib/prisma');

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { search, page = 1, limit = 20 } = req.query;
  const where = search ? {
    OR: [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { company: { contains: search, mode: 'insensitive' } },
    ],
  } : {};

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: +limit,
      include: { _count: { select: { tickets: true, leads: true } } },
    }),
    prisma.customer.count({ where }),
  ]);

  res.json({ customers, total, page: +page, pages: Math.ceil(total / limit) });
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const customer = await prisma.customer.findUnique({
    where: { id: req.params.id },
    include: {
      tickets: { orderBy: { createdAt: 'desc' }, take: 10 },
      leads: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  });
  if (!customer) throw new AppError('Customer not found', 404);
  res.json(customer);
}));

router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { name, email, phone, company, industry, website, address } = req.body;
  if (!name || !email) throw new AppError('Name and email required', 400);

  const customer = await prisma.customer.create({
    data: { name, email, phone, company, industry, website, address },
  });
  res.status(201).json(customer);
}));

router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const customer = await prisma.customer.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(customer);
}));

router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  await prisma.customer.delete({ where: { id: req.params.id } });
  res.json({ message: 'Customer deleted' });
}));

module.exports = router;
