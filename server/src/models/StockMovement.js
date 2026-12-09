import mongoose from 'mongoose';

// StockMovement — one stock in/out event for a product, created by
// POST /api/products/:id/stock. Shown on the Dashboard as recent activity.
const stockMovementSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    productId: { type: Number, required: true },
    productName: { type: String, required: true },
    change: { type: Number, required: true },
    reason: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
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

export default mongoose.model('StockMovement', stockMovementSchema);
