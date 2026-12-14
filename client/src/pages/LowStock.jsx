import { useCallback, useEffect, useState } from 'react';
import LowStockBadge from '../components/LowStockBadge';
import { getLowStockProducts } from '../api';

// Low-Stock Alerts page: the one list the shopkeeper checks every
// morning. Week 5: the alerts come from GET /api/products/low-stock,
// with loading, error and empty states.
function LowStock({ onEdit }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAlerts(await getLowStockProducts());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  return (
    <div>
      <h1 className="page-title">Low-Stock Alerts</h1>
      <p className="page-subtitle">
        {loading
          ? 'Loading alerts…'
          : alerts.length === 0
            ? 'Nothing is running low right now.'
            : `${alerts.length} product(s) need reordering.`}
      </p>

      {loading ? (
        <p className="state-text">Loading low-stock alerts from the server…</p>
      ) : error ? (
        <div className="state-error">
          <p>{error}</p>
          <button className="btn" onClick={loadAlerts}>Try again</button>
        </div>
      ) : alerts.length === 0 ? (
        <p className="empty-text">All products are well stocked.</p>
      ) : (
        <div className="table-wrap">
          <table className="alerts-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Quantity left</th>
                <th>Alert at</th>
                <th>Supplier</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.sku}</td>
                  <td>{p.quantity}</td>
                  <td>{p.lowStockLimit}</td>
                  <td>{p.supplier || '—'}</td>
                  <td><LowStockBadge product={p} /></td>
                  <td>
                    <button className="btn btn-small" onClick={() => onEdit(p)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default LowStock;
