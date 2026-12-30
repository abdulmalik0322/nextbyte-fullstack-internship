import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import ProductForm from './pages/ProductForm';
import LowStock from './pages/LowStock';
import Login from './pages/Login';
import Register from './pages/Register';
import {
  getProducts,
  getCategories,
  getDashboard,
  createProduct,
  updateProduct,
  getStoredToken,
  getStoredUser,
  fetchCurrentUser,
  logoutAccount,
} from './api';
import { needsRestock } from './utils/stockStatus';

// Week 5: the frontend is connected to the backend API.
// The Week 2 in-memory demo data is gone — products, categories and
// dashboard totals all come from the Express + MongoDB server
// (see src/api.js). After every successful create/update/delete/stock
// change the data is re-fetched so the UI always shows what the
// database holds.
//
// Week 6: authentication. Without a valid session only the Login /
// Register screens are shown; the dashboard, products and low-stock
// screens are protected. On load a stored token is validated with
// GET /api/auth/me, and any 401 from the API (expired token) sends
// the user back to Login. The session survives page refreshes via
// localStorage (see src/api.js).
function App() {
  const [user, setUser] = useState(() =>
    getStoredToken() ? getStoredUser() : null,
  );
  const [authChecked, setAuthChecked] = useState(!getStoredToken());
  const [authPage, setAuthPage] = useState('login');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState('dashboard');
  const [editingProduct, setEditingProduct] = useState(null);

  // Loads everything the shell needs: product list (dashboard
  // attention list + low-stock badge), category names (filter +
  // form dropdowns) and the dashboard totals.
  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [productList, categoryList, dashboard] = await Promise.all([
        getProducts(),
        getCategories(),
        getDashboard(),
      ]);
      setProducts(productList);
      setCategories(categoryList.map((c) => c.name));
      setSummary(dashboard);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Week 6: validate a stored session once on load. If the token is
  // expired/invalid the API answers 401, api.js clears the session,
  // and the login screen takes over.
  useEffect(() => {
    if (!getStoredToken()) return;
    fetchCurrentUser()
      .then((currentUser) => setUser(currentUser))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  // Week 6: api.js fires this when a protected request gets a 401
  // mid-session (e.g. token expired while the tab was open).
  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setAuthPage('login');
      setNotice('');
    }
    window.addEventListener('stocktrack:unauthorized', handleUnauthorized);
    return () =>
      window.removeEventListener('stocktrack:unauthorized', handleUnauthorized);
  }, []);

  // Load shop data only when logged in (the endpoints require auth).
  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  function handleLoggedIn(loggedInUser) {
    setUser(loggedInUser);
    setAuthChecked(true);
    setPage('dashboard');
    setNotice(`Welcome, ${loggedInUser.name}. You are logged in.`);
  }

  function handleLogout() {
    logoutAccount();
    setUser(null);
    setProducts([]);
    setCategories([]);
    setSummary(null);
    setNotice('');
    setAuthPage('login');
    setPage('dashboard');
  }

  // Re-fetch products + dashboard totals after a change made on the
  // Products page (delete / stock in / stock out) so the dashboard
  // numbers and the low-stock badge stay correct.
  const refreshData = useCallback(async () => {
    try {
      const [productList, dashboard] = await Promise.all([
        getProducts(),
        getDashboard(),
      ]);
      setProducts(productList);
      setSummary(dashboard);
    } catch {
      // The Products page already reported the result of the change;
      // a failed background refresh is recovered by the next load.
    }
  }, []);

  function goTo(nextPage) {
    setEditingProduct(null);
    setPage(nextPage);
  }

  function handleEdit(product) {
    setEditingProduct(product);
    setPage('product-form');
  }

  // Save from the Add/Edit form. Throws on failure so the form can
  // show the server's error message (e.g. duplicate SKU) and stay open.
  async function handleSave(productData) {
    if (editingProduct) {
      const updated = await updateProduct(editingProduct.id, productData);
      setNotice(`"${updated.name}" updated successfully.`);
    } else {
      const created = await createProduct(productData);
      setNotice(`"${created.name}" added successfully.`);
    }
    await refreshData();
    setEditingProduct(null);
    setPage('products');
  }

  const lowStockCount = products.filter(needsRestock).length;

  // Week 6: while a stored session is being validated, show a brief
  // loading state instead of flashing the login screen.
  if (!authChecked) {
    return (
      <div className="app">
        <main className="page">
          <p className="state-text">Checking your session…</p>
        </main>
      </div>
    );
  }

  // Week 6: protected screens — logged-out visitors only ever see
  // the Login / Register screens.
  if (!user) {
    return (
      <div className="app">
        <header className="navbar">
          <div className="navbar-brand">StockTrack</div>
        </header>
        <main className="page">
          {authPage === 'login' ? (
            <Login
              onLoggedIn={handleLoggedIn}
              onShowRegister={() => setAuthPage('register')}
            />
          ) : (
            <Register
              onRegistered={handleLoggedIn}
              onShowLogin={() => setAuthPage('login')}
            />
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <Navbar
        currentPage={page}
        onNavigate={goTo}
        lowStockCount={lowStockCount}
        user={user}
        onLogout={handleLogout}
      />

      <main className="page">
        {notice && (
          <p className="notice-success" role="status">
            {notice}
            <button
              className="notice-close"
              onClick={() => setNotice('')}
              aria-label="Dismiss"
            >
              ×
            </button>
          </p>
        )}

        {page === 'dashboard' && (
          <Dashboard
            products={products}
            summary={summary}
            loading={loading}
            error={loadError}
            onRetry={loadAll}
            onNavigate={goTo}
          />
        )}

        {page === 'products' && (
          <Products
            categories={categories}
            onEdit={handleEdit}
            onAddNew={() => goTo('product-form')}
            onDataChanged={refreshData}
            onNotice={setNotice}
          />
        )}

        {page === 'product-form' && (
          <ProductForm
            product={editingProduct}
            categories={categories}
            onSave={handleSave}
            onCancel={() => goTo('products')}
          />
        )}

        {page === 'low-stock' && <LowStock onEdit={handleEdit} />}
      </main>
    </div>
  );
}

export default App;
