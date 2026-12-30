// Week 5 — frontend ↔ backend integration. Week 6 adds auth.
//
// Every screen talks to the Express + MongoDB API instead of the
// Week 2 in-memory demo data. All requests go through the small
// `request` helper below so error handling is consistent: the server
// always replies with { "error": "message" } on failure, and that
// message is what the UI shows to the user.
//
// Week 6: after login/register the JWT is kept in localStorage and
// attached to every request as "Authorization: Bearer <token>".
// If the server answers 401 (token missing/expired), the stored
// session is cleared and App.jsx is notified so it can send the
// user back to the login screen.
//
// The API base URL can be changed with a Vite environment variable
// (see client/.env.example). Default: the local server.
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const TOKEN_KEY = 'stocktrack_token';
const USER_KEY = 'stocktrack_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

export function storeSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    // fetch only throws on network-level failures (server down, wrong
    // URL, no connection) — HTTP errors are handled below.
    throw new Error(
      `Cannot reach the StockTrack server at ${API_BASE_URL}. ` +
        'Please make sure the backend is running (cd server && npm start).'
    );
  }

  const data = await response.json().catch(() => null);

  if (response.status === 401 && !path.startsWith('/api/auth/')) {
    // Session expired or token rejected on a protected route:
    // drop the stored session and let App.jsx show the login screen.
    clearSession();
    window.dispatchEvent(new Event('stocktrack:unauthorized'));
  }

  if (!response.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
}

// GET /api/products — optional server-side search (name/SKU) and
// category filter, exactly as documented in the README (section 11).
export function getProducts({ search = '', category = '' } = {}) {
  const params = new URLSearchParams();
  if (search.trim() !== '') params.set('search', search.trim());
  if (category !== '' && category !== 'All') params.set('category', category);
  const query = params.toString();
  return request(`/api/products${query ? `?${query}` : ''}`);
}

// GET /api/products/low-stock — Low Stock + Out of Stock products.
export function getLowStockProducts() {
  return request('/api/products/low-stock');
}

// POST /api/products — 201 with the created product; 409 on duplicate SKU.
export function createProduct(productData) {
  return request('/api/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
}

// PUT /api/products/:id — updates the fields sent, returns the product.
export function updateProduct(id, productData) {
  return request(`/api/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(productData),
  });
}

// DELETE /api/products/:id
export function deleteProduct(id) {
  return request(`/api/products/${id}`, { method: 'DELETE' });
}

// POST /api/products/:id/stock — stock in (+change) / stock out
// (-change). The server rejects a change that would take the quantity
// below 0 and records a StockMovement for every successful change.
export function adjustStock(id, change, reason) {
  return request(`/api/products/${id}/stock`, {
    method: 'POST',
    body: JSON.stringify({ change, reason }),
  });
}

// GET /api/categories
export function getCategories() {
  return request('/api/categories');
}

// GET /api/dashboard — totals + latest stock movements.
export function getDashboard() {
  return request('/api/dashboard');
}

// ---------- Week 6: authentication ----------

// POST /api/auth/register — creates the account and stores the
// returned session, so the user lands straight on the dashboard.
export async function registerAccount({ name, email, password, shopName }) {
  const data = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, shopName }),
  });
  storeSession(data.token, data.user);
  return data.user;
}

// POST /api/auth/login — stores the returned session on success.
// Wrong email/password surfaces the server's 401 message in the form.
export async function loginAccount({ email, password }) {
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  storeSession(data.token, data.user);
  return data.user;
}

// GET /api/auth/me — validates the stored token on page load and
// returns the current user (fresh copy from the server).
export async function fetchCurrentUser() {
  const data = await request('/api/auth/me');
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
}

// Logout is client-side: forget the token. The JWT itself expires
// on its own (server-side JWT_EXPIRES_IN, default 7 days).
export function logoutAccount() {
  clearSession();
}
