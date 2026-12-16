import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Package, DollarSign, Trash2, Edit } from 'lucide-react';
import API from '../api/axios';
import { useAuthStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function SellerDashboard() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || (user.role !== 'seller' && user.role !== 'admin')) {
      navigate('/login');
      return;
    }
    Promise.all([API.get('/products/seller/my'), API.get('/orders/seller')])
      .then(([prodRes, ordRes]) => {
        setProducts(prodRes.data || []);
        setOrders(ordRes.data || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const deleteProduct = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await API.delete(`/products/${id}`);
      setProducts((p) => p.filter((x) => x._id !== id));
      toast.success('Product deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  if (loading) return <div className="spinner" />;

  const totalRevenue = orders.reduce((acc, o) => {
    const sellerItems = o.orderItems?.filter((i) => i.seller === user._id || i.seller?._id === user._id) || [];
    return acc + sellerItems.reduce((s, i) => s + i.price * i.quantity, 0);
  }, 0);

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1>Seller Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>{user?.storeName || user?.name}</p>
        </div>
        <Link to="/seller/new-product" className="btn btn-primary">
          <Plus size={18} /> Post New Product
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
        <div className="card" style={{ padding: 20 }}>
          <Package size={20} color="var(--primary-light)" />
          <p style={{ fontSize: '1.75rem', fontWeight: 700, margin: '8px 0 0' }}>{products.length}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Products</p>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <DollarSign size={20} color="var(--success)" />
          <p style={{ fontSize: '1.75rem', fontWeight: 700, margin: '8px 0 0' }}>${totalRevenue.toFixed(0)}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Revenue</p>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <Package size={20} color="var(--accent)" />
          <p style={{ fontSize: '1.75rem', fontWeight: 700, margin: '8px 0 0' }}>{orders.length}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Orders</p>
        </div>
      </div>

      <h2 style={{ marginBottom: 16 }}>Your Products</h2>
      {products.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No products yet. <Link to="/seller/new-product" style={{ color: 'var(--primary-light)' }}>Post your first product</Link></p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Product</th>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Price</th>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Stock</th>
                <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Status</th>
                <th style={{ padding: '0.75rem' }}></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={p.images?.[0]?.url || 'https://via.placeholder.com/40'} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover' }} />
                      <span style={{ fontSize: '0.9rem' }}>{p.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '0.75rem' }}>${(p.discountPrice || p.price).toFixed(2)}</td>
                  <td style={{ padding: '0.75rem' }}>{p.stock}</td>
                  <td style={{ padding: '0.75rem' }}>
                    <span className={`badge ${p.status === 'active' ? 'badge-success' : ''}`}>{p.status}</span>
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => deleteProduct(p._id)}>
                      <Trash2 size={14} />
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
