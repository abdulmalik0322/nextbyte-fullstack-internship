import mongoose from 'mongoose';

// Week 4 — the API now persists data in MongoDB via Mongoose.
//
// The connection string comes from the MONGODB_URI environment variable
// (see server/.env.example). The default points at a local MongoDB
// instance, database "stocktrack".
const DEFAULT_URI = 'mongodb://127.0.0.1:27017/stocktrack';

export async function connectDB() {
  const uri = process.env.MONGODB_URI || DEFAULT_URI;
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (database: ${mongoose.connection.name})`);
  return mongoose.connection;
}
