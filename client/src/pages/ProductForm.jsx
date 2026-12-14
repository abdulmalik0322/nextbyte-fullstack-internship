import { useState } from 'react';

// Add / Edit product form. The same form is used for both:
// if a product is passed in, we are editing it; otherwise adding new.
// Week 5: categories come from GET /api/categories and saving calls
// POST /api/products (add) or PUT /api/products/:id (edit). Client
// validation runs first; server errors (e.g. duplicate SKU, 409) are
// shown in the form and the form stays open so nothing is lost.
function ProductForm({ product, categories, onSave, onCancel }) {
  const isEditing = product !== null;

  const [name, setName] = useState(product ? product.name : '');
  const [sku, setSku] = useState(product ? product.sku : '');
  const [category, setCategory] = useState(
    product ? product.category : categories[0] || 'Grocery'
  );
  const [quantity, setQuantity] = useState(product ? product.quantity : 0);
  const [unitPrice, setUnitPrice] = useState(product ? product.unitPrice : 0);
  const [lowStockLimit, setLowStockLimit] = useState(product ? product.lowStockLimit : 5);
  const [supplier, setSupplier] = useState(product ? product.supplier : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    // Client-side validation mirrors the server rules (README section 11):
    // name and SKU are required; quantity and low-stock limit are whole
    // numbers ≥ 0; price is a number ≥ 0.
    if (name.trim() === '' || sku.trim() === '') {
      setError('Please fill in the product name and SKU.');
      return;
    }
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 0) {
      setError('Quantity must be a whole number (0 or more).');
      return;
    }
    if (Number.isNaN(Number(unitPrice)) || Number(unitPrice) < 0) {
      setError('Unit price cannot be negative.');
      return;
    }
    if (!Number.isInteger(Number(lowStockLimit)) || Number(lowStockLimit) < 0) {
      setError('Low-stock limit must be a whole number (0 or more).');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        name: name.trim(),
        sku: sku.trim(),
        category,
        quantity: Number(quantity),
        unitPrice: Number(unitPrice),
        lowStockLimit: Number(lowStockLimit),
        supplier: supplier.trim(),
      });
      // On success App.jsx shows a success notice and opens Products.
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="page-title">{isEditing ? 'Edit Product' : 'Add Product'}</h1>
      <p className="page-subtitle">
        {isEditing ? 'Update the product details below.' : 'Fill in the new product details.'}
      </p>

      <form className="product-form" onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}

        <label>
          Product name *
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cooking Oil 5L" />
        </label>

        <label>
          SKU *
          <input type="text" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="e.g. ST-009" />
        </label>

        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <div className="form-row">
          <label>
            Quantity
            <input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </label>
          <label>
            Unit price (Rs)
            <input type="number" min="0" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
          </label>
          <label>
            Low-stock limit
            <input type="number" min="0" value={lowStockLimit} onChange={(e) => setLowStockLimit(e.target.value)} />
          </label>
        </div>

        <label>
          Supplier
          <input type="text" value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="e.g. Hangu Wholesale Market" />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add product'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProductForm;
