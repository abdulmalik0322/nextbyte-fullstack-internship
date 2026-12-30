import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../utils/token.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

// Week 6 — authentication routes.
//
//   POST /api/auth/register  { name, email, password, shopName? }
//                            -> 201 { token, user }
//   POST /api/auth/login     { email, password }
//                            -> 200 { token, user }
//   GET  /api/auth/me        (Bearer token) -> 200 { user }
//
// Passwords are hashed with bcrypt (10 salt rounds) before storage
// and are never stored or returned in plain text. Login failures
// return the same generic 401 for "unknown email" and "wrong
// password" so the endpoint does not reveal which emails exist.

const router = Router();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function validateCredentials(body, { requireName = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object');
  }
  const data = {};

  if (requireName) {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      throw new ApiError(400, 'name is required and must be a non-empty string');
    }
    data.name = body.name.trim();
    if (body.shopName !== undefined && typeof body.shopName !== 'string') {
      throw new ApiError(400, 'shopName must be a string');
    }
    data.shopName = (body.shopName ?? '').trim();
  }

  if (typeof body.email !== 'string' || !EMAIL_PATTERN.test(body.email.trim())) {
    throw new ApiError(400, 'A valid email address is required');
  }
  data.email = body.email.trim().toLowerCase();

  if (typeof body.password !== 'string' || body.password.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      400,
      `password is required and must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }
  data.password = body.password;

  return data;
}

// POST /api/auth/register — create the shop owner's account.
// Duplicate email -> 409, same convention as duplicate SKU/category.
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = validateCredentials(req.body, { requireName: true });

    const existing = await User.findOne({ email: data.email });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      shopName: data.shopName,
    });

    res.status(201).json({ token: signToken(user), user: user.toJSON() });
  }),
);

// POST /api/auth/login — verify credentials, return a fresh token.
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = req.body ?? {};
    if (typeof body.email !== 'string' || typeof body.password !== 'string') {
      throw new ApiError(400, 'email and password are required');
    }

    const user = await User.findOne({ email: body.email.trim().toLowerCase() });
    const passwordMatches =
      user !== null && (await bcrypt.compare(body.password, user.passwordHash));
    if (!passwordMatches) {
      throw new ApiError(401, 'Invalid email or password');
    }

    res.json({ token: signToken(user), user: user.toJSON() });
  }),
);

// GET /api/auth/me — who the Bearer token belongs to. The frontend
// calls this on load to restore the session after a page refresh.
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toJSON() });
  }),
);

export default router;
