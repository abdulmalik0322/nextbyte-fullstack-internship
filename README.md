# StockTrack — Inventory Tracker for Small Shops

A full-stack web application built during the **NextByte Studio Full-Stack Web Development Internship** (8 weeks, Nov 2026 – Jan 2027).

**Intern:** Abdul Malik
**Track:** Full-Stack Web Development
**Current status:** Week 6 — Authentication & Quality ✅

---

## 1. The User Problem

Small shopkeepers in Pakistan (kiryana stores, general stores, small wholesalers) still track their stock in paper registers or from memory. This causes real, everyday losses:

- **Items run out silently** — a shopkeeper only discovers a product is finished when a customer asks for it, and the sale is lost.
- **No clear stock picture** — nobody knows exactly how much of each item is in the shop, or what the total stock is worth.
- **Dead stock piles up** — slow items keep getting reordered while fast items are under-stocked.
- **No history** — when stock goes missing or a count looks wrong, there is no record of what was added or sold.

**StockTrack** solves this with a simple web app where a shop owner can record every product, update quantities as stock comes in and goes out, and get a clear **low-stock alert** before an item runs out.

## 2. Who It Is For

- Owner of a small retail shop (single user, one shop)
- No technical background assumed — the design is deliberately simple, with big clear buttons and plain labels

## 3. Main Features (planned)

1. **Dashboard** — total products, low-stock count, total stock value, recent activity
2. **Product management** — add, edit, delete products (name, SKU, category, quantity, price, supplier)
3. **Stock status** — every product is automatically marked *In Stock / Low / Out of Stock* by comparing quantity with a per-product low-stock limit
4. **Low-stock alerts screen** — one list the owner checks every morning
5. **Search & filter** — find a product by name/SKU, filter by category
6. **Login** — the owner's data is private to their account (Week 6 ✅)

## 4. Screen Sketches (Week 1)

### 4.1 Dashboard
![Dashboard](screens/01-dashboard.png)

### 4.2 Products List
![Products](screens/02-products.png)

### 4.3 Add / Edit Product
![Add Product](screens/03-add-product.png)

### 4.4 Low-Stock Alerts
![Low Stock Alerts](screens/04-low-stock.png)

## 5. Data Entities

### User
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | primary key |
| name | String | shop owner's name |
| email | String | unique, used for login |
| passwordHash | String | never stored in plain text |
| shopName | String | name of the shop |
| createdAt | Date | |

### Category
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | primary key |
| name | String | e.g. Grocery, Household |
| userId | ObjectId → User | owner of the category |

### Product
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | primary key |
| name | String | e.g. Cooking Oil 5L |
| sku | String | shop's own code, unique per user |
| categoryId | ObjectId → Category | |
| quantity | Number | units currently in stock |
| unitPrice | Number | price in PKR |
| lowStockLimit | Number | alert when quantity ≤ this |
| supplier | String | optional |
| userId | ObjectId → User | owner of the product |
| createdAt / updatedAt | Date | |

### StockMovement (history)
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | primary key |
| productId | ObjectId → Product | |
| change | Number | +20 (stock in) or −5 (sold) |
| reason | String | purchase / sale / correction |
| createdAt | Date | |

**Relationships:** one User has many Categories and Products; one Category has many Products; one Product has many StockMovements. A product's status is *computed* (not stored): `quantity = 0 → Out`, `quantity ≤ lowStockLimit → Low`, otherwise `In Stock`.

## 6. API Flow (planned REST API)

Base URL: `/api` — all responses are JSON; errors return a consistent shape:
`{ "error": "message" }` with a suitable HTTP status code.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | create account |
| POST | /api/auth/login | login, receive token |
| GET | /api/products | list products (search + category filter) |
| POST | /api/products | add a product |
| GET | /api/products/:id | one product |
| PUT | /api/products/:id | edit a product |
| DELETE | /api/products/:id | delete a product |
| POST | /api/products/:id/stock | record stock in/out (creates a StockMovement) |
| GET | /api/products/low-stock | products at/below their limit |
| GET | /api/categories | list categories |
| POST | /api/categories | add a category |
| GET | /api/dashboard | totals: products, low-stock count, stock value, recent activity |

**Example flow — selling an item:**
```
Shop owner opens Products → taps "−" on Rice Bag (or Stock Out form)
   → Frontend: POST /api/products/:id/stock  { change: -5, reason: "sale" }
   → Backend validates (quantity cannot go below 0)
   → Product.quantity updated + StockMovement saved (one database step)
   → Response: updated product with new status
   → UI refreshes the row; if it crossed the limit, it appears on Low-Stock screen
```

## 7. Tech Stack

- **Frontend:** React + Vite, plain CSS (responsive layout)
- **Backend:** Node.js + Express (REST API)
- **Database:** MongoDB (Mongoose models)
- **Auth:** JWT in an httpOnly header flow, passwords hashed with bcrypt
- **Tools:** Git + GitHub, VS Code

## 8. Project Structure

```
nextbyte-fullstack-internship/
├── README.md          ← this file (planning + documentation)
├── screens/           ← Week 1 screen sketches + later screenshots
├── client/            ← React frontend (from Week 2)
└── server/            ← Express + MongoDB backend (from Week 3)
```

## 9. 8-Week Roadmap (per internship plan)

| Week | Task | Status |
|---|---|---|
| 1 | Planning & repository setup | ✅ This week |
| 2 | Frontend foundation (UI, components, demo data) | ✅ Done |
| 3 | Backend API (endpoints, validation, error handling) | ✅ Done |
| 4 | Database & full CRUD | ✅ Done |
| 5 | Connect frontend & backend | ✅ Done |
| 6 | Authentication & quality pass | ✅ Done |
| 7 | Deployment & integration | ⏳ |
| 8 | Final release (README, demo, screenshots) | ⏳ |

## 10. Week 2 — Frontend Foundation ✅

Built the complete StockTrack frontend in `client/` (React + Vite, plain CSS):

- **Pages** — Dashboard (stat cards + needs-attention list), Products (search by name/SKU + category filter), Add/Edit Product form, Low-Stock Alerts table
- **Reusable components** — `Navbar`, `ProductCard`, `LowStockBadge`, `SearchBar`, `StatCard`
- **Demo data** — 8 kiryana products in `client/src/data/demoProducts.js`, matching the Product entity in section 5. Status is computed, never stored: quantity 0 → *Out of Stock*, quantity ≤ lowStockLimit → *Low Stock*, otherwise *In Stock* (`client/src/utils/stockStatus.js`)
- **Add/Edit/Delete** work against the in-memory demo data (no backend yet — the API arrives in Week 3)
- **Product photos** — real photo files in `client/src/assets/`, imported in code, one per product (sources and licences listed in `client/src/assets/README.txt`)
- **Responsive** — layout works on desktop and down to 360px phone width

Client folder structure:

```
client/
├── index.html
├── vite.config.js
└── src/
    ├── main.jsx / App.jsx      ← entry + page state & navigation
    ├── index.css               ← all styling (plain CSS)
    ├── data/demoProducts.js    ← demo products + categories
    ├── utils/stockStatus.js    ← computed stock status helpers
    ├── components/             ← Navbar, ProductCard, LowStockBadge, SearchBar, StatCard
    ├── pages/                  ← Dashboard, Products, ProductForm, LowStock
    └── assets/                 ← product photos (imported by demoProducts.js)
```

## 11. Week 3 — Backend API ✅

Built the StockTrack REST API in `server/` (Node.js + Express). All endpoints from section 6 are implemented — except auth (`/api/auth/register`, `/api/auth/login`), which is planned for Week 6.

**How it works:**

- **In-memory data store** (`server/src/data/store.js`) — plain JS arrays seeded with the same 8 products and 6 categories as the Week 2 frontend demo data, so both sides match exactly. Restarting the server resets the data to the seed state. MongoDB + Mongoose arrive in **Week 4**; JWT auth arrives in **Week 6**.
- **Computed status** — every product in every response carries a `status` field computed from quantity and low-stock limit (never stored), mirroring `client/src/utils/stockStatus.js`.
- **Validation** — invalid input returns `400` (see rules below); a duplicate SKU or category name returns `409`; an unknown product id or route returns `404`.
- **Consistent errors** — every error, including malformed JSON bodies and unknown routes, returns the same JSON shape, never an HTML error page:

```json
{ "error": "Stock cannot go below 0 (current quantity is 2, change is -50)" }
```

**How to run:**

```bash
cd server
npm install
npm start          # or: npm run dev  (restarts on file changes)
```

The API listens on `http://localhost:5000` (set the `PORT` environment variable to change it). Quick check: open `http://localhost:5000/api/health` → `{ "status": "ok" }`.

**Endpoints (as implemented):**

| Method | Endpoint | Notes |
|---|---|---|
| GET | /api/health | `{ "status": "ok" }` |
| GET | /api/products | All products with computed `status`. Optional `?search=` matches name or SKU; optional `?category=` filters by exact category name (both can combine) |
| POST | /api/products | Creates a product → `201`. Body: `name`, `sku`, `category`, `quantity`, `unitPrice`, `lowStockLimit` (required), `supplier` (optional) |
| GET | /api/products/low-stock | Products that are *Low Stock* or *Out of Stock* |
| GET | /api/products/:id | One product → `404` if the id does not exist |
| PUT | /api/products/:id | Updates only the fields sent; same validation as POST |
| DELETE | /api/products/:id | Deletes the product and returns it |
| POST | /api/products/:id/stock | Body: `{ "change": -5, "reason": "sale" }`. `change` must be a non-zero integer and the quantity can never go below 0. Records a StockMovement and returns the updated product |
| GET | /api/categories | All categories |
| POST | /api/categories | Body: `{ "name": "Frozen" }` → `201`; duplicate name → `409` |
| GET | /api/dashboard | `{ totalProducts, lowStockCount, outOfStockCount, totalStockValue, recentActivity }` — recentActivity is the latest 5 stock movements, newest first |
| POST | /api/auth/register, /api/auth/login | Implemented in Week 6 — see section 14 |

**Validation rules (products):** `name`, `sku` and `category` must be non-empty strings; `sku` must be unique; `quantity` and `lowStockLimit` must be integers ≥ 0; `unitPrice` must be a number ≥ 0; `supplier` is an optional string.

**Server folder structure:**

```
server/
├── package.json
└── src/
    ├── index.js                  ← app setup, middleware, route mounting, error handler
    ├── data/store.js             ← in-memory seed data (categories, products, movements)
    ├── utils/stockStatus.js      ← computed stock status helpers
    ├── middleware/errorHandler.js← consistent JSON errors + 404 for unknown routes
    └── routes/                   ← products.js, categories.js, dashboard.js
```

**Evidence:** API screenshots in `screenshots/` — `week3-api-products.png`, `week3-api-low-stock.png`, `week3-api-dashboard.png`.

## 12. Week 4 — Database & CRUD ✅

The Week 3 in-memory store is replaced by a real database: **MongoDB with Mongoose**. The API contract did not change — same endpoints, same response shapes, same validation and error rules — but every record now survives a server restart.

**Data model (Mongoose schemas in `server/src/models/`):**

| Collection | Fields | Notes |
|---|---|---|
| `categories` | `id`, `name` | name unique (checked case-insensitively) |
| `products` | `id`, `name`, `sku`, `category`, `quantity`, `unitPrice`, `lowStockLimit`, `supplier` | sku unique (case-insensitive); `status` is still computed, never stored |
| `stockmovements` | `id`, `productId`, `productName`, `change`, `reason`, `createdAt` | one record per stock in/out |
| `counters` | `_id` (collection name), `seq` | hands out the numeric API ids (1, 2, 3, …) so responses keep the Week 3 shape instead of exposing MongoDB ObjectIds |

**How it works:**

- **Connection** — `server/src/db/connect.js` connects with Mongoose using `MONGODB_URI` (default `mongodb://127.0.0.1:27017/stocktrack`). Copy `server/.env.example` to `server/.env` to change it; a small built-in loader reads `.env` without an extra dependency, and real environment variables always win.
- **Seeding** — on startup, `server/src/db/seed.js` inserts the 6 categories and 8 demo products **only if a collection is empty**, so restarts never overwrite saved data.
- **Full CRUD** — products and categories support create / read / update / delete against the database (the Week 3 endpoints, unchanged), including the `409` duplicate checks, stock movements, and the dashboard totals — all read from MongoDB now.
- **Async errors** — route handlers are wrapped (`server/src/middleware/asyncHandler.js`) so database errors reach the same consistent `{ "error": "..." }` handler as Week 3.

**Persistence test (required by the Week 4 task):** created a new product (`Persistence Test Jam`, SKU ST-100), updated it (quantity 10, price 475), recorded a stock movement (+5 → quantity 15) and added a `Frozen` category — then **stopped and restarted the server**. After the restart the product was still there with quantity 15, the category list still included `Frozen`, and the dashboard still showed the stock movement. With the Week 3 in-memory store all of this would have been reset to the seed state.

**How to run:**

```bash
# 1. Start MongoDB locally (or set MONGODB_URI in server/.env to your own instance)
mongod --dbpath /path/to/data

# 2. Start the API
cd server
npm install
npm start
```

**Server folder structure (Week 4):**

```
server/
├── package.json
├── .env.example                  ← PORT + MONGODB_URI template
└── src/
    ├── index.js                  ← .env loading, app setup, DB connect + seed, listen
    ├── db/
    │   ├── connect.js            ← Mongoose connection
    │   └── seed.js               ← demo categories/products, inserted only when empty
    ├── models/                   ← Category, Product, StockMovement, Counter (id sequences)
    ├── utils/stockStatus.js      ← computed stock status helpers
    ├── middleware/               ← errorHandler.js (consistent JSON errors), asyncHandler.js
    └── routes/                   ← products.js, categories.js, dashboard.js
```

**Evidence:** API screenshots in `screenshots/` — `week4-api-products.png` (product list from MongoDB), `week4-persistence-after-restart.png` (the test product still present after a server restart), `week4-api-dashboard.png` (totals + the persisted stock movement).

## 13. Week 5 — Connect Frontend & Backend ✅

The React frontend is now fully connected to the Express + MongoDB API. The Week 2 in-memory demo data (`client/src/data/demoProducts.js`) is **deleted** — every screen reads and writes through HTTP requests, so what the UI shows is always what the database holds.

**How it works:**

- **API client** — `client/src/api.js` wraps every endpoint in one small `request` helper. The base URL comes from the `VITE_API_URL` environment variable (see `client/.env.example`) and defaults to `http://localhost:5000`. Server errors arrive as `{ "error": "message" }` and that exact message is shown in the UI; if the backend is not running, the UI says so plainly instead of failing silently.
- **Dashboard** — totals from `GET /api/dashboard` (total products, stock value, low/out-of-stock counts, recent stock activity) and the needs-attention list from `GET /api/products`.
- **Products** — list, search and category filter are server-side (`GET /api/products?search=…&category=…`, debounced while typing). Category names come from `GET /api/categories`.
- **Add / Edit / Delete** — the form validates input on the client (required name/SKU, whole-number quantity and limit, non-negative price), then calls `POST /api/products` or `PUT /api/products/:id`. Server rejections (e.g. duplicate SKU → `409`) appear inside the form and the form stays open. Delete asks for confirmation, then calls `DELETE /api/products/:id`.
- **Stock In / Stock Out** — every product card has an amount box with Stock In / Stock Out buttons calling `POST /api/products/:id/stock`, which records a StockMovement. Trying to take out more than the available quantity shows the server's "Stock cannot go below 0" error on the card.
- **Low-Stock Alerts** — loaded from `GET /api/products/low-stock`.
- **Loading, empty, success and error states** — every page shows a loading message while fetching, a clear empty message when there is nothing to show, a green success notice after add/edit/delete/stock changes, and an error box with a **Try again** button when a request fails. After each successful change the data is re-fetched so the UI updates immediately.
- **Product photos** — the API does not store images, so the Week 2 photo files in `client/src/assets/` are matched to products by SKU in `client/src/utils/productImages.js`; products without a photo show a letter placeholder.

**Endpoints used by the frontend:**

| Screen / action | Request |
|---|---|
| Dashboard totals + recent activity | `GET /api/dashboard` |
| Dashboard attention list, low-stock badge | `GET /api/products` |
| Products list + search + category filter | `GET /api/products?search=…&category=…` |
| Category dropdowns (filter + form) | `GET /api/categories` |
| Add product | `POST /api/products` |
| Edit product | `PUT /api/products/:id` |
| Delete product | `DELETE /api/products/:id` |
| Stock In / Stock Out | `POST /api/products/:id/stock` |
| Low-Stock Alerts page | `GET /api/products/low-stock` |

**Client folder structure (Week 5):**

```
client/
├── .env.example                  ← VITE_API_URL template
├── index.html
├── vite.config.js
└── src/
    ├── main.jsx / App.jsx        ← entry + page state, data loading, success notices
    ├── api.js                    ← all backend requests + consistent error handling
    ├── index.css                 ← all styling (plain CSS)
    ├── utils/
    │   ├── stockStatus.js        ← computed stock status helpers
    │   └── productImages.js      ← SKU → photo file mapping (assets/)
    ├── components/               ← Navbar, ProductCard, LowStockBadge, SearchBar, StatCard
    ├── pages/                    ← Dashboard, Products, ProductForm, LowStock
    └── assets/                   ← product photos (imported by productImages.js)
```

**Evidence:** screenshots in `screenshots/` — `week5-dashboard.png` (live totals + needs-attention list from the API), `week5-products.png` (product grid loaded from MongoDB with photos and Stock In/Out controls), `week5-add-product.png` (a product just added through the form, visible in the grid).

## 14. Week 6 — Authentication & Quality ✅

StockTrack now has a real login. The shop's stock, prices and dashboard are the owner's private business data, so **every shop-data endpoint requires authentication** — reads included, not just writes. Only `GET /api/health` and the two credential endpoints (`register` / `login`) are public.

**How it works:**

- **Accounts** — `POST /api/auth/register` creates the shop owner's account (name, email, password, optional shop name). Email must be valid and unique (`409` if already registered); password must be at least 8 characters (`400` otherwise).
- **Password hashing** — passwords are hashed with **bcrypt** (10 salt rounds, `bcryptjs`) before storage and are never stored or returned in plain text. The `passwordHash` field is stripped from every API response.
- **Login + JWT** — `POST /api/auth/login` verifies the password against the hash and returns a signed **JSON Web Token** (`jsonwebtoken`, default validity 7 days). Unknown email and wrong password return the same generic `401 { "error": "Invalid email or password" }`, so the endpoint never reveals which emails are registered.
- **Protected routes** — `server/src/middleware/auth.js` (`requireAuth`) guards `/api/products`, `/api/categories` and `/api/dashboard`. Requests must carry `Authorization: Bearer <token>`; a missing, invalid or expired token gets a consistent `401` JSON error. `GET /api/auth/me` returns the logged-in user and is how the frontend restores the session after a page refresh.
- **Secrets in environment variables** — the JWT signing secret comes from `JWT_SECRET` in `server/.env` (template: `server/.env.example`; `.env` is gitignored and never committed). If `JWT_SECRET` is not set, the server generates a random secret for that boot only and prints a warning — logins then stop working after a restart until a real secret is configured, instead of silently using a hard-coded one. `JWT_EXPIRES_IN` optionally sets token lifetime.
- **Frontend** — new **Login** and **Register** screens in the existing StockTrack design. Logged-out visitors only ever see those two screens; the dashboard, products and low-stock screens are protected. The token is kept in `localStorage`, attached to every API request by `client/src/api.js`, validated on load via `GET /api/auth/me`, and cleared on logout or on any `401` (expired session sends the user back to Login with the server's message shown in the form). The navbar shows the shop name and a **Log Out** button. Auth forms have loading ("Logging in…") and error states and are fully responsive down to phone width.
- **Role field** — every user has `role: "owner"` today; the field is in the schema so role-based access (e.g. a read-only staff role) can be added later without a schema change.

**Demo account (for review):** the server seeds one demo user when the `users` collection is empty, so a reviewer can log in immediately:

| Email | Password | Shop |
|---|---|---|
| `demo@stocktrack.pk` | `demo1234` | Demo Kiryana Store |

> ⚠️ Demo-only credentials, published here on purpose for the internship review. A real deployment must not ship a known-password account.

**New / changed endpoints:**

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | /api/auth/register | public | Body: `name`, `email`, `password`, `shopName` (optional) → `201 { token, user }`; duplicate email → `409`; invalid email / short password → `400` |
| POST | /api/auth/login | public | Body: `email`, `password` → `200 { token, user }`; wrong credentials → `401` |
| GET | /api/auth/me | Bearer token | → `200 { user }`; no/invalid token → `401` |
| GET/POST/PUT/DELETE | /api/products, /api/products/:id, /api/products/:id/stock, /api/products/low-stock | Bearer token | Week 3–5 behaviour unchanged; `401` without a valid token |
| GET/POST | /api/categories | Bearer token | As before; `401` without a valid token |
| GET | /api/dashboard | Bearer token | As before; `401` without a valid token |
| GET | /api/health | public | Unchanged |

**Environment variables (server):**

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | API port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/stocktrack` |
| `JWT_SECRET` | Secret that signs login tokens — set your own long random value in `server/.env` | random per boot (with warning) |
| `JWT_EXPIRES_IN` | Login token lifetime | `7d` |

**Quality pass — automated tests:** `server/test/week6.test.js` runs 24 end-to-end checks against the running server + MongoDB: anonymous and bad-token requests are rejected (`401`), registration validation (`400`/`409`), wrong-password and unknown-email logins (`401`), correct login, `/api/auth/me`, the seeded demo account, and the full authenticated flow (list/create/update/stock/low-stock/categories/dashboard/delete). It registers a throwaway user and cleans up after itself, leaving the database in its clean seed state.

```bash
# with MongoDB + the API already running (section 15):
cd server
npm test
# → Result: 24 passed, 0 failed (24 checks)
```

The same flows were also verified in a real browser (15 checks, no console errors): logged-out visitors see only Login, a wrong password shows the server error in the form, demo login opens the dashboard, the session survives a refresh, logout returns to Login, and both Login and Dashboard fit a 390px phone screen with no horizontal overflow.

**Week 6 checklist:**

- [x] Basic authentication feature (register + login + JWT + protected routes)
- [x] Passwords hashed with bcrypt; hash never returned by the API
- [x] Secrets in environment variables (`JWT_SECRET`), excluded from Git (`.env` gitignored, only `.env.example` committed)
- [x] Common flows tested (automated API suite + real-browser checks, results above)
- [x] Responsive + console issues checked (mobile login/dashboard, zero console errors)

**Evidence:** screenshots in `screenshots/` — `week6-login.png` (login screen with demo-account hint), `week6-register.png` (create-account screen), `week6-dashboard-after-login.png` (dashboard after demo login, shop name + Log Out in the navbar), `week6-login-mobile.png` (login on a 390px phone screen).

## 15. How to Run

Run both servers (three terminals: MongoDB, backend, frontend):

```bash
# 1. Start MongoDB locally (or set MONGODB_URI in server/.env)
mongod --dbpath /path/to/data

# 2. Start the backend API  →  http://localhost:5000
cd server
npm install
npm start

# 3. Start the frontend  →  http://localhost:5173
cd client
npm install
npm run dev
```

Then open http://localhost:5173 and **log in** — use the seeded demo account (`demo@stocktrack.pk` / `demo1234`, section 14) or register your own account. The frontend talks to the API at `http://localhost:5000` by default. If the API runs elsewhere, copy `client/.env.example` to `client/.env` and set `VITE_API_URL` (restart Vite after changing it). For stable logins across server restarts, copy `server/.env.example` to `server/.env` and set your own `JWT_SECRET`. Backend environment variables are documented in sections 12 and 14. To run the Week 6 automated checks against the running server: `cd server && npm test`.

---

*Built as part of the NextByte Studio internship program. This repository is public as required by the program's submission guidelines.*
