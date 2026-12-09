import mongoose from 'mongoose';

// Product — one item the shop stocks.
// `status` (In Stock / Low Stock / Out of Stock) is NOT stored here; it is
// computed from quantity + lowStockLimit on every response
// (see src/utils/stockStatus.js), same rule as the Week 2 frontend.
const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    lowStockLimit: { type: Number, required: true, min: 0 },
    supplier: { type: String, default: '' },
  },
  {
    toJSON: {
      transform(doc, ret) {
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export default mongoose.model('Product', productSchema);
