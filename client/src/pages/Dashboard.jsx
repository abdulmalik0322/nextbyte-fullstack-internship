import StatCard from '../components/StatCard';
import LowStockBadge from '../components/LowStockBadge';
import { needsRestock } from '../utils/stockStatus';

// Dashboard: the shopkeeper's morning overview — headline numbers
// plus the list of items that need attention today.
// Week 5: the totals come from GET /api/dashboard and the attention
// list from GET /api/products (loaded in App.jsx). Loading, error
// and empty states are shown while/after the API responds.
function Dashboard({ products, summary, loading, error, onRetry, onNavigate }) {
  const attention = products.filter(needsRestock);
  const recentActivity = summary ? summary.recentActivity : [];

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Your shop stock at a glance.</p>

      {loading ? (
        <p className="state-text">Loading dashboard from the server…</p>
      ) : error ? (
        <div className="state-error">
          <p>{error}</p>
          <button className="btn" onClick={onRetry}>Try again</button>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <StatCard title="Total Products" value={summary.totalProducts} />
            <StatCard
              title="Total Stock Value"
              value={`Rs ${summary.totalStockValue.toLocaleString()}`}
            />
            <StatCard
              title="Low Stock"
              value={summary.lowStockCount}
              note="Running out soon"
            />
            <StatCard
              title="Out of Stock"
              value={summary.outOfStockCount}
              note="Finished items"
            />
          </div>

          <h2 className="section-title">Needs attention</h2>
          {products.length === 0 ? (
            <p className="empty-text">
              No products yet. Add your first product from the Products page.
            </p>
          ) : attention.length === 0 ? (
            <p className="empty-text">All products are well stocked. Nothing to reorder today.</p>
          ) : (
            <ul className="attention-list">
              {attention.map((p) => (
                <li key={p.id} className="attention-item">
                  <span>
                    <strong>{p.name}</strong> — {p.quantity} left (alert at {p.lowStockLimit})
                  </span>
                  <LowStockBadge product={p} />
                </li>
              ))}
            </ul>
          )}

          <h2 className="section-title">Recent stock activity</h2>
          {recentActivity.length === 0 ? (
            <p className="empty-text">
              No stock movements yet. Use Stock In / Stock Out on the Products page.
            </p>
          ) : (
            <ul className="attention-list">
              {recentActivity.map((m) => (
                <li key={m.id} className="attention-item">
                  <span>
                    <strong>{m.productName}</strong> —{' '}
                    {m.change > 0 ? `+${m.change} added` : `${m.change} removed`}
                    {m.reason ? ` (${m.reason})` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <button className="btn" onClick={() => onNavigate('low-stock')}>
            View low-stock alerts
          </button>
        </>
      )}
    </div>
  );
}

export default Dashboard;
