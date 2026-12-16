import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { useAuthStore } from '../store/useStore';

export default function Orders() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    API.get('/orders/myorders')
      .then((res) => setOrders(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, navigate]);

  if (loading) return <div className="spinner" />;

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <h1 style={{ marginBottom: '1.5rem' }}>My Orders</h1>
      {orders.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No orders yet.</p>
      ) : (
        orders.map((order) => (
          <div key={order._id} className="card" style={{ padding: 20, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Order ID</span>
                <p style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{order._id}</p>
              </div>
              <div>
                <span className={`badge ${order.status === 'delivered' ? 'badge-success' : 'badge-primary'}`}>
                  {order.status}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total</span>
                <p style={{ fontWeight: 700 }}>${order.totalPrice?.toFixed(2)}</p>
              </div>
            </div>
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              {order.orderItems?.map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 8, alignItems: 'center' }}>
                  <img src={item.image || 'https://via.placeholder.com/40'} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover' }} />
                  <span style={{ flex: 1, fontSize: '0.9rem' }}>{item.name}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>x{item.quantity}</span>
                  <span style={{ fontWeight: 600 }}>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8 }}>
              Placed on {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))
      )}
    </div>
  );
}
