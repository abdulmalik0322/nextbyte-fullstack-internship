import { useCallback, useEffect, useState } from 'react';
import ProductCard from '../components/ProductCard';
import SearchBar from '../components/SearchBar';
import { getProducts, deleteProduct, adjustStock } from '../api';

// Products page: searchable, filterable grid of product cards.
// Week 5: the list, search and category filter all come from the API
// (GET /api/products?search=…&category=…). Delete and stock in/out
// call the API too, then the list is re-fetched so the UI matches
// the database. Loading, empty, success and error states included.
function Products({ categories, onEdit, onAddNew, onDataChanged, onNotice }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await getProducts({ search, category });
      setProducts(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  // Re-fetch when the search text or category changes. A short delay
  // avoids one request per keystroke while typing.
  useEffect(() => {
    const timer = setTimeout(loadProducts, 300);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This cannot be undone.`
    );
    if (!confirmed) return;
    try {
      await deleteProduct(product.id);
      onNotice(`"${product.name}" deleted.`);
      await loadProducts();
      onDataChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  // Stock in/out from a product card. Throws on failure so the card
  // can show the server's message (e.g. stock cannot go below 0).
  async function handleStockChange(product, change) {
    const updated = await adjustStock(
      product.id,
      change,
      change > 0 ? 'stock in' : 'sale'
    );
    onNotice(
      `"${updated.name}" quantity is now ${updated.quantity} (${updated.status}).`
    );
    await loadProducts();
    onDataChanged();
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">
            {loading
              ? 'Loading products…'
              : `${products.length} product(s) shown`}
          </p>
        </div>
        <button className="btn" onClick={onAddNew}>+ Add Product</button>
      </div>

      <div className="toolbar">
        <SearchBar value={search} onChange={setSearch} />
        <select
          className="filter-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="All">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="state-text">Loading products from the server…</p>
      ) : error ? (
        <div className="state-error">
          <p>{error}</p>
          <button className="btn" onClick={loadProducts}>Try again</button>
        </div>
      ) : products.length === 0 ? (
        <p className="empty-text">
          {search || category !== 'All'
            ? 'No products match your search.'
            : 'No products yet. Click "+ Add Product" to add the first one.'}
        </p>
      ) : (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onEdit={onEdit}
              onDelete={handleDelete}
              onStockChange={handleStockChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default Products;
