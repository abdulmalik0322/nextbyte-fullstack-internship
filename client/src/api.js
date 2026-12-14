// Week 5 — frontend ↔ backend integration.
//
// Every screen now talks to the Express + MongoDB API (Weeks 3–4)
// instead of the Week 2 in-memory demo data. All requests go through
// the small `request` helper below so error handling is consistent:
// the server always replies with { "error": "message" } on failure,
// and that message is what the UI shows to the user.
//
// The API base URL can be changed with a Vite environment variable
// (see client/.env.example). Default: the local Week 3/4 server.
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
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
