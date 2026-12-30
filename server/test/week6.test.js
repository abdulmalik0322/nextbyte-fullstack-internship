// Week 6 — Authentication & Quality: automated end-to-end checks.
//
// Runs against a RUNNING StockTrack server + its MongoDB:
//   1. Start MongoDB and the API (cd server && npm start)
//   2. In another terminal:  npm test
//      (or: API_URL=http://localhost:5000 node test/week6.test.js)
//
// The script registers a throwaway user, exercises the auth flows and
// the protected CRUD/dashboard endpoints, then cleans up after itself:
// the test product is deleted through the API and the test user +
// its stock movements are removed directly from the local database
// (MONGODB_URI, default mongodb://127.0.0.1:27017/stocktrack), so the
// database is left in its clean seed state. The seeded demo account
// is only used to log in — it is never modified or deleted.
//
// Exit code 0 = every check passed, 1 = at least one check failed.

import mongoose from 'mongoose';

const API_URL = process.env.API_URL || 'http://localhost:5000';
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stocktrack';

// Unique per run so repeated runs never collide with earlier leftovers.
const stamp = Date.now();
const testUser = {
  name: 'Week 6 Test Owner',
  email: `week6-test-${stamp}@example.com`,
  password: 'test-password-123',
  shopName: 'Week 6 Test Store',
};
const testSku = `W6-TEST-${stamp}`;

let passed = 0;
let failed = 0;
const failures = [];

function check(label, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${label}`);
  } else {
    failed += 1;
    failures.push(label);
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function call(method, path, { body, token } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function main() {
  console.log(`Week 6 checks against ${API_URL}\n`);

  // --- Server reachable -------------------------------------------------
  const health = await call('GET', '/api/health');
  check('GET /api/health returns 200 ok', health.status === 200 && health.data?.status === 'ok', `status ${health.status}`);

  // --- Protected routes reject anonymous requests -----------------------
  const anonProducts = await call('GET', '/api/products');
  check('GET /api/products without token -> 401', anonProducts.status === 401 && typeof anonProducts.data?.error === 'string', `status ${anonProducts.status}`);

  const anonCreate = await call('POST', '/api/products', {
    body: { name: 'X', sku: 'X-1', category: 'Grocery', quantity: 1, unitPrice: 10, lowStockLimit: 1 },
  });
  check('POST /api/products without token -> 401', anonCreate.status === 401, `status ${anonCreate.status}`);

  const anonDashboard = await call('GET', '/api/dashboard');
  check('GET /api/dashboard without token -> 401', anonDashboard.status === 401, `status ${anonDashboard.status}`);

  const badToken = await call('GET', '/api/products', { token: 'not-a-real-token' });
  check('GET /api/products with invalid token -> 401', badToken.status === 401, `status ${badToken.status}`);

  // --- Registration validation ------------------------------------------
  const shortPw = await call('POST', '/api/auth/register', {
    body: { name: 'A', email: `short-${stamp}@example.com`, password: '123' },
  });
  check('Register with short password -> 400', shortPw.status === 400, `status ${shortPw.status}`);

  const badEmail = await call('POST', '/api/auth/register', {
    body: { name: 'A', email: 'not-an-email', password: 'long-enough-1' },
  });
  check('Register with invalid email -> 400', badEmail.status === 400, `status ${badEmail.status}`);

  // --- Register + duplicate ---------------------------------------------
  const reg = await call('POST', '/api/auth/register', { body: testUser });
  check(
    'Register new user -> 201 with token and user (no password hash)',
    reg.status === 201 &&
      typeof reg.data?.token === 'string' &&
      reg.data?.user?.email === testUser.email &&
      reg.data?.user?.passwordHash === undefined &&
      reg.data?.user?.password === undefined,
    `status ${reg.status}`,
  );
  const token = reg.data?.token;

  const dup = await call('POST', '/api/auth/register', { body: testUser });
  check('Register same email again -> 409', dup.status === 409, `status ${dup.status}`);

  // --- Login: wrong password, unknown email, correct --------------------
  const wrongPw = await call('POST', '/api/auth/login', {
    body: { email: testUser.email, password: 'wrong-password' },
  });
  check('Login with wrong password -> 401', wrongPw.status === 401, `status ${wrongPw.status}`);

  const unknown = await call('POST', '/api/auth/login', {
    body: { email: `nobody-${stamp}@example.com`, password: 'whatever-123' },
  });
  check('Login with unknown email -> 401 (same message as wrong password)',
    unknown.status === 401 && unknown.data?.error === wrongPw.data?.error,
    `status ${unknown.status}`);

  const login = await call('POST', '/api/auth/login', {
    body: { email: testUser.email, password: testUser.password },
  });
  check('Login with correct password -> 200 with token',
    login.status === 200 && typeof login.data?.token === 'string',
    `status ${login.status}`);
  const authToken = login.data?.token || token;

  // --- /api/auth/me -------------------------------------------------------
  const me = await call('GET', '/api/auth/me', { token: authToken });
  check('GET /api/auth/me with token -> current user',
    me.status === 200 && me.data?.user?.email === testUser.email,
    `status ${me.status}`);

  const meAnon = await call('GET', '/api/auth/me');
  check('GET /api/auth/me without token -> 401', meAnon.status === 401, `status ${meAnon.status}`);

  // --- Seeded demo account can log in -----------------------------------
  const demo = await call('POST', '/api/auth/login', {
    body: { email: 'demo@stocktrack.pk', password: 'demo1234' },
  });
  check('Seeded demo account login -> 200', demo.status === 200 && typeof demo.data?.token === 'string', `status ${demo.status}`);

  // --- Authenticated CRUD still works -----------------------------------
  const list = await call('GET', '/api/products', { token: authToken });
  check('GET /api/products with token -> 200 list', list.status === 200 && Array.isArray(list.data) && list.data.length >= 8, `status ${list.status}`);

  const created = await call('POST', '/api/products', {
    token: authToken,
    body: { name: 'Week 6 Test Jam', sku: testSku, category: 'Grocery', quantity: 6, unitPrice: 450, lowStockLimit: 2, supplier: 'Test' },
  });
  check('POST /api/products with token -> 201', created.status === 201 && created.data?.sku === testSku, `status ${created.status}`);
  const productId = created.data?.id;

  const updated = await call('PUT', `/api/products/${productId}`, {
    token: authToken,
    body: { quantity: 9 },
  });
  check('PUT /api/products/:id with token -> quantity updated', updated.status === 200 && updated.data?.quantity === 9, `status ${updated.status}`);

  const stock = await call('POST', `/api/products/${productId}/stock`, {
    token: authToken,
    body: { change: -4, reason: 'sale' },
  });
  check('POST /api/products/:id/stock with token -> quantity 5', stock.status === 200 && stock.data?.quantity === 5, `status ${stock.status}`);

  const lowStock = await call('GET', '/api/products/low-stock', { token: authToken });
  check('GET /api/products/low-stock with token -> 200 list', lowStock.status === 200 && Array.isArray(lowStock.data), `status ${lowStock.status}`);

  const categories = await call('GET', '/api/categories', { token: authToken });
  check('GET /api/categories with token -> 200 list', categories.status === 200 && Array.isArray(categories.data) && categories.data.length >= 6, `status ${categories.status}`);

  const dashboard = await call('GET', '/api/dashboard', { token: authToken });
  check('GET /api/dashboard with token -> totals present',
    dashboard.status === 200 && typeof dashboard.data?.totalProducts === 'number' && typeof dashboard.data?.totalStockValue === 'number',
    `status ${dashboard.status}`);

  const deleted = await call('DELETE', `/api/products/${productId}`, { token: authToken });
  check('DELETE /api/products/:id with token -> 200', deleted.status === 200, `status ${deleted.status}`);

  const gone = await call('GET', `/api/products/${productId}`, { token: authToken });
  check('Deleted product -> 404', gone.status === 404, `status ${gone.status}`);

  // --- Cleanup: remove test user + its stock movements -------------------
  try {
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;
    const userResult = await db.collection('users').deleteMany({ email: testUser.email });
    const movementResult = await db.collection('stockmovements').deleteMany({ productId });
    console.log(
      `\nCleanup: removed ${userResult.deletedCount} test user, ${movementResult.deletedCount} test stock movement(s).`,
    );
  } catch (err) {
    console.log(`\nCleanup warning: could not clean test data (${err.message}).`);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed (${passed + failed} checks).`);
  if (failed > 0) {
    console.log(`Failing: ${failures.join('; ')}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`\nTest run aborted: ${err.message}`);
  console.error('Is the server running? Start it with: cd server && npm start');
  process.exit(1);
});
