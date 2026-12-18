const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../../lib/prisma');
const { asyncHandler, AppError } = require('../../middleware/errorHandler');

function signTokens(user) {
  const access = jwt.sign(
    { sub: user.id, role: user.role, firstName: user.firstName, lastName: user.lastName, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  const refresh = jwt.sign(
    { sub: user.id },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
  );
  return { access, refresh };
}

const register = asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, role } = req.body;

  if (!email || !password || !firstName || !lastName) {
    throw new AppError('Missing required fields', 400);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError('Email already in use', 409);

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { email, passwordHash, firstName, lastName, role: role || 'SALES_EMPLOYEE' },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, createdAt: true },
  });

  const { access, refresh } = signTokens(user);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token: refresh, userId: user.id, expiresAt } });

  res.status(201).json({ user, accessToken: access, refreshToken: refresh });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email and password required', 400);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) throw new AppError('Invalid credentials', 401);

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError('Invalid credentials', 401);

  const { access, refresh } = signTokens(user);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token: refresh, userId: user.id, expiresAt } });

  const { passwordHash, ...safeUser } = user;
  res.json({ user: safeUser, accessToken: access, refreshToken: refresh });
});

const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;
  if (!token) throw new AppError('Refresh token required', 400);

  const stored = await prisma.refreshToken.findUnique({ where: { token }, include: { user: true } });
  if (!stored || stored.expiresAt < new Date()) throw new AppError('Invalid refresh token', 401);

  await prisma.refreshToken.delete({ where: { token } });

  const { access, refresh: newRefresh } = signTokens(stored.user);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token: newRefresh, userId: stored.user.id, expiresAt } });

  res.json({ accessToken: access, refreshToken: newRefresh });
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;
  if (token) {
    await prisma.refreshToken.deleteMany({ where: { token } }).catch(() => {});
  }
  res.json({ message: 'Logged out successfully' });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.sub },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, avatar: true, createdAt: true },
  });
  if (!user) throw new AppError('User not found', 404);
  res.json(user);
});

module.exports = { register, login, refreshToken, logout, getMe };
