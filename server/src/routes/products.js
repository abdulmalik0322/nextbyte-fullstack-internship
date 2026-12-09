import { Router } from 'express';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import { nextId } from '../models/Counter.js';
import { withStatus, needsRestock } from '../utils/stockStatus.js';
import { ApiError } from '../middleware/errorHandler.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

// Escapes a value for safe use inside a RegExp (SKUs contain "-").
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Finds a product by its numeric API id, or returns null.
async function findProduct(idParam) {
  const id = Number(idParam);
  if (!Number.isInteger(id)) return null;
  return Product.findOne({ id });
}

// Case-insensitive "another product already uses this SKU" check.
async function skuTaken(sku, exceptId = null) {
  const found = await Product.findOne({
    sku: { $regex: `^${escapeRegExp(sku)}$`, $options: 'i' },
  });
  return found !== null && found.id !== exceptId;
}

// Validates a product payload. With `partial: true` (PUT) only the fields
// that are present are checked; otherwise all required fields must exist.
// Returns an object with only the allowed, validated fields.
function validateProduct(body, { partial = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object');
  }
  const data = {};
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  if (!partial || has('name')) {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      throw new ApiError(400, 'name is required and must be a non-empty string');
    }
    data.name = body.name.trim();
  }
  if (!partial || has('sku')) {
    if (typeof body.sku !== 'string' || body.sku.trim() === '') {
      throw new ApiError(400, 'sku is required and must be a non-empty string');
    }
    data.sku = body.sku.trim();
  }
  if (!partial || has('category')) {
    if (typeof body.category !== 'string' || body.category.trim() === '') {
      throw new ApiError(400, 'category is required and must be a non-empty string');
    }
    data.category = body.category.trim();
  }
  if (!partial || has('quantity')) {
    if (!Number.isInteger(body.quantity) || body.quantity < 0) {
      throw new ApiError(400, 'quantity must be an integer greater than or equal to 0');
    }
    data.quantity = body.quantity;
  }
  if (!partial || has('unitPrice')) {
    if (typeof body.unitPrice !== 'number' || Number.isNaN(body.unitPrice) || body.unitPrice < 0) {
      throw new ApiError(400, 'unitPrice must be a number greater than or equal to 0');
    }
    data.unitPrice = body.unitPrice;
  }
  if (!partial || has('lowStockLimit')) {
    if (!Number.isInteger(body.lowStockLimit) || body.lowStockLimit < 0) {
      throw new ApiError(400, 'lowStockLimit must be an integer greater than or equal to 0');
    }
    data.lowStockLimit = body.lowStockLimit;
  }
  if (has('supplier')) {
    if (body.supplier !== null && typeof body.supplier !== 'string') {
      throw new ApiError(400, 'supplier must be a string');
    }
    data.supplier = body.supplier ?? '';
  } else if (!partial) {
    data.supplier = '';
  }
  return data;
}

// GET /api/products/low-stock — products at/below their limit.
// IMPORTANT: registered BEFORE /:id so Express does not treat
// "low-stock" as a product id.
router.get(
  '/low-stock',
  asyncHandler(async (req, res) => {
    const all = await Product.find().sort({ id: 1 });
    res.json(all.map((p) => p.toJSON()).filter(needsRestock).map(withStatus));
  }),
);

// GET /api/products — list, with optional ?search= (name or SKU)
// and ?category= (exact category name) filters.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = {};
    const { search, category } = req.query;
    if (category) {
      query.category = { $regex: `^${escapeRegExp(String(category))}$`, $options: 'i' };
    }
    if (search) {
      const pattern = escapeRegExp(String(search));
      query.$or = [
        { name: { $regex: pattern, $options: 'i' } },
        { sku: { $regex: pattern, $options: 'i' } },
      ];
    }
    const products = await Product.find(query).sort({ id: 1 });
    res.json(products.map((p) => withStatus(p.toJSON())));
  }),
);

// POST /api/products — create a product. SKU must be unique (409).
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = validateProduct(req.body);
    if (await skuTaken(data.sku)) {
      throw new ApiError(409, `A product with SKU "${data.sku}" already exists`);
    }
    const product = await Product.create({ id: await nextId('product'), ...data });
    res.status(201).json(withStatus(product.toJSON()));
  }),
);

// GET /api/products/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await findProduct(req.params.id);
    if (!product) throw new ApiError(404, `Product ${req.params.id} not found`);
    res.json(withStatus(product.toJSON()));
  }),
);

// PUT /api/products/:id — update the fields that are sent.
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await findProduct(req.params.id);
    if (!product) throw new ApiError(404, `Product ${req.params.id} not found`);
    const data = validateProduct(req.body, { partial: true });
    if (data.sku && (await skuTaken(data.sku, product.id))) {
      throw new ApiError(409, `A product with SKU "${data.sku}" already exists`);
    }
    Object.assign(product, data);
    await product.save();
    res.json(withStatus(product.toJSON()));
  }),
);

// DELETE /api/products/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await findProduct(req.params.id);
    if (!product) throw new ApiError(404, `Product ${req.params.id} not found`);
    const snapshot = withStatus(product.toJSON());
    await product.deleteOne();
    res.json({ message: `Product ${product.id} deleted`, product: snapshot });
  }),
);

// POST /api/products/:id/stock — record stock in/out.
// Body: { change: number (non-zero integer), reason: string (optional) }.
// Quantity can never go below 0. Records a StockMovement and returns
// the updated product.
router.post(
  '/:id/stock',
  asyncHandler(async (req, res) => {
    const product = await findProduct(req.params.id);
    if (!product) throw new ApiError(404, `Product ${req.params.id} not found`);
    const body = req.body ?? {};
    if (!Number.isInteger(body.change) || body.change === 0) {
      throw new ApiError(400, 'change is required and must be a non-zero integer');
    }
    if (body.reason !== undefined && typeof body.reason !== 'string') {
      throw new ApiError(400, 'reason must be a string');
    }
    const newQuantity = product.quantity + body.change;
    if (newQuantity < 0) {
      throw new ApiError(
        400,
        `Stock cannot go below 0 (current quantity is ${product.quantity}, change is ${body.change})`,
      );
    }
    product.quantity = newQuantity;
    await product.save();
    await StockMovement.create({
      id: await nextId('movement'),
      productId: product.id,
      productName: product.name,
      change: body.change,
      reason: body.reason ?? '',
    });
    res.json(withStatus(product.toJSON()));
  }),
);

export default router;
