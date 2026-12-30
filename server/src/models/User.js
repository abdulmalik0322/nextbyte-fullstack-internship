import mongoose from 'mongoose';

// Week 6 — User: the shop owner account that logs in to StockTrack.
//
// `passwordHash` only ever holds a bcrypt hash (see routes/auth.js) —
// the plain password is never stored, and the hash is stripped from
// every JSON response by the toJSON transform below, so it can never
// leak through the API. `role` is 'owner' for every account today;
// the field exists so role-based access (e.g. a read-only 'staff'
// role) can be added later without changing the schema.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    shopName: { type: String, default: '', trim: true },
    role: { type: String, enum: ['owner'], default: 'owner' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

export default mongoose.model('User', userSchema);
