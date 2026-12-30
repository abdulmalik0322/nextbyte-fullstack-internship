import bcrypt from 'bcryptjs';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { setCounterFloor } from '../models/Counter.js';

// Week 4 seed data — the same 6 categories and 8 demo products the
// Week 2 frontend and Week 3 API used, now written into MongoDB.
// Runs on server start ONLY when a collection is empty, so real data
// is never overwritten and restarts keep whatever is already saved.

const SEED_CATEGORIES = [
  { id: 1, name: 'Grocery' },
  { id: 2, name: 'Household' },
  { id: 3, name: 'Snacks' },
  { id: 4, name: 'Beverages' },
  { id: 5, name: 'Personal Care' },
  { id: 6, name: 'Other' },
];

const SEED_PRODUCTS = [
  { id: 1, name: 'Cooking Oil 5L', sku: 'ST-001', category: 'Grocery', quantity: 12, unitPrice: 3200, lowStockLimit: 5, supplier: 'Hangu Wholesale Market' },
  { id: 2, name: 'Rice Bag 5kg', sku: 'ST-002', category: 'Grocery', quantity: 4, unitPrice: 1150, lowStockLimit: 5, supplier: 'Kohat Grain Market' },
  { id: 3, name: 'Wheat Flour 5kg', sku: 'ST-003', category: 'Grocery', quantity: 18, unitPrice: 950, lowStockLimit: 5, supplier: 'Kohat Grain Market' },
  { id: 4, name: 'Sugar 1kg', sku: 'ST-004', category: 'Grocery', quantity: 2, unitPrice: 190, lowStockLimit: 5, supplier: 'Hangu Wholesale Market' },
  { id: 5, name: 'Tea 500g', sku: 'ST-005', category: 'Grocery', quantity: 0, unitPrice: 850, lowStockLimit: 3, supplier: 'City Traders' },
  { id: 6, name: 'Daal 1kg', sku: 'ST-006', category: 'Grocery', quantity: 9, unitPrice: 320, lowStockLimit: 4, supplier: 'Kohat Grain Market' },
  { id: 7, name: 'Bath Soap', sku: 'ST-007', category: 'Household', quantity: 25, unitPrice: 180, lowStockLimit: 10, supplier: 'City Traders' },
  { id: 8, name: 'Biscuits Pack', sku: 'ST-008', category: 'Snacks', quantity: 7, unitPrice: 250, lowStockLimit: 5, supplier: 'Hangu Wholesale Market' },
];

// Week 6 — demo login account, seeded only when no user exists yet,
// so a reviewer can log in immediately without registering first.
// DEMO ONLY: these credentials are published in the README on
// purpose for the internship review; a real deployment must not
// ship a known-password account.
export const DEMO_USER = {
  name: 'Demo Shop Owner',
  email: 'demo@stocktrack.pk',
  password: 'demo1234',
  shopName: 'Demo Kiryana Store',
};

export async function seedIfEmpty() {
  if ((await User.countDocuments()) === 0) {
    await User.create({
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash: await bcrypt.hash(DEMO_USER.password, 10),
      shopName: DEMO_USER.shopName,
    });
    console.log(`Seeded demo user (${DEMO_USER.email})`);
  }
  if ((await Category.countDocuments()) === 0) {
    await Category.insertMany(SEED_CATEGORIES);
    await setCounterFloor('category', SEED_CATEGORIES.length);
    console.log(`Seeded ${SEED_CATEGORIES.length} categories`);
  }
  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany(SEED_PRODUCTS);
    await setCounterFloor('product', SEED_PRODUCTS.length);
    console.log(`Seeded ${SEED_PRODUCTS.length} products`);
  }
}
