import mongoose from 'mongoose';

// Category — a product grouping (Grocery, Household, ...).
// The API shape stays { id, name } like Week 3; MongoDB's _id and __v
// are never exposed.
const categorySchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true },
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

export default mongoose.model('Category', categorySchema);
