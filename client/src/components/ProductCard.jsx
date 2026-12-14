import { useState } from 'react';
import LowStockBadge from './LowStockBadge';
import { imageForProduct } from '../utils/productImages';

// Card for one product in the Products grid.
// Week 5: the product comes from the API; its photo is matched by SKU
// from the assets folder (see utils/productImages.js). Products
// without a photo show a placeholder box with the first letter.
// Stock In / Stock Out record a stock movement through the API.
function ProductCard({ product, onEdit, onDelete, onStockChange }) {
  const image = imageForProduct(product);
  const [amount, setAmount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleStock(direction) {
    const value = Number(amount);
    if (!Number.isInteger(value) || value <= 0) {
      setError('Enter a whole number greater than 0.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onStockChange(product, direction * value);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="product-card">
      {image ? (
        <img src={image} alt={product.name} className="product-image" />
      ) : (
        <div className="product-image product-image-placeholder">
          {product.name.charAt(0)}
        </div>
      )}

      <div className="product-card-body">
        <div className="product-card-top">
          <h3 className="product-name">{product.name}</h3>
          <LowStockBadge product={product} />
        </div>
        <p className="product-meta">SKU: {product.sku} · {product.category}</p>
        <p className="product-price">Rs {product.unitPrice.toLocaleString()}</p>
        <p className="product-meta">
          Quantity: <strong>{product.quantity}</strong>
          {' '}(alert at {product.lowStockLimit})
        </p>
        <p className="product-meta">Supplier: {product.supplier || '—'}</p>

        <div className="stock-row">
          <input
            type="number"
            min="1"
            className="stock-amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label={`Stock amount for ${product.name}`}
          />
          <button
            className="btn btn-small"
            disabled={busy}
            onClick={() => handleStock(1)}
          >
            Stock In
          </button>
          <button
            className="btn btn-small btn-secondary"
            disabled={busy}
            onClick={() => handleStock(-1)}
          >
            Stock Out
          </button>
        </div>
        {error && <p className="card-error">{error}</p>}

        <div className="product-card-actions">
          <button className="btn btn-small" onClick={() => onEdit(product)}>
            Edit
          </button>
          <button
            className="btn btn-small btn-danger"
            onClick={() => onDelete(product)}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
