import mongoose from 'mongoose';

// Keeps the public API ids as simple numbers (1, 2, 3, ...) exactly like
// the Week 3 in-memory store used, instead of exposing MongoDB ObjectIds.
// One counter document per collection: { _id: 'product', seq: 8 }.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

// Atomically hands out the next id for a collection.
export async function nextId(name) {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  return counter.seq;
}

// Raises a counter to at least `value` (used by the seed script after it
// inserts records with known ids, so new records never reuse an id).
export async function setCounterFloor(name, value) {
  await Counter.findOneAndUpdate(
    { _id: name },
    [{ $set: { seq: { $max: ['$seq', value] } } }],
    { upsert: true },
  );
}

export default Counter;
