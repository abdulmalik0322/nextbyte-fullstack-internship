import { Router } from 'express';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import { getStockStatus } from '../utils/stockStatus.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// GET /api/dashboard — summary totals for the Dashboard screen.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const products = await Product.find();
    const totalProducts = products.length;
    const lowStockCount = products.filter((p) => getStockStatus(p) === 'Low Stock').length;
    const outOfStockCount = products.filter((p) => getStockStatus(p) === 'Out of Stock').length;
    const totalStockValue = products.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);
    // Latest stock movements first, most recent 5.
    const movements = await StockMovement.find().sort({ id: -1 }).limit(5);
    const recentActivity = movements.map((m) => m.toJSON());

    res.json({
      totalProducts,
      lowStockCount,
      outOfStockCount,
      totalStockValue,
      recentActivity,
    });
  }),
);

export default router;
