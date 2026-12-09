import { Router } from 'express';
import Category from '../models/Category.js';
import { nextId } from '../models/Counter.js';
import { ApiError } from '../middleware/errorHandler.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// GET /api/categories
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const categories = await Category.find().sort({ id: 1 });
    res.json(categories.map((c) => c.toJSON()));
  }),
);

// POST /api/categories — body: { name }. Name must be unique (409).
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = req.body ?? {};
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      throw new ApiError(400, 'name is required and must be a non-empty string');
    }
    const name = body.name.trim();
    const existing = await Category.findOne({
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (existing) {
      throw new ApiError(409, `Category "${name}" already exists`);
    }
    const category = await Category.create({ id: await nextId('category'), name });
    res.status(201).json(category.toJSON());
  }),
);

export default router;
