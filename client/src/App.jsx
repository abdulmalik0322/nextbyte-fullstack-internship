import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import ProductForm from './pages/ProductForm';
import LowStock from './pages/LowStock';
import {
  getProducts,
  getCategories,
  getDashboard,
  createProduct,
  updateProduct,
} from './api';
import { needsRestock } from './utils/stockStatus';

// Week 5: the frontend is connected to the backend API.
// The Week 2 in-memory demo data is gone — products, categories and
// dashboard totals all come from the Express + MongoDB server
// (see src/api.js). After every successful create/update/delete/stock
// change the data is re-fetched so the UI always shows what the
// database holds.
function App() {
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

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  return (
    <div className="app">
      <Navbar currentPage={page} onNavigate={goTo} lowStockCount={lowStockCount} />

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
