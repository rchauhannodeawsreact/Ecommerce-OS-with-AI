import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus } from 'lucide-react';
import { useCartStore, useAuthStore } from '../store/useStore';
import API from '../api/axios';
import toast from 'react-hot-toast';
import { useState } from 'react';

export default function Cart() {
  const { items, removeFromCart, updateQuantity, clearCart, totalPrice } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({
    fullName: user?.name || '',
    address: '',
    city: '',
    postalCode: '',
    country: '',
    phone: '',
  });

  const placeOrder = async () => {
    if (!user) {
      toast.error('Please login first');
      navigate('/login');
      return;
    }
    if (!address.address || !address.city) {
      toast.error('Please fill shipping address');
      return;
    }
    setLoading(true);
    try {
      const orderItems = items.map((i) => ({
        product: i._id,
        name: i.name,
        image: i.image,
        price: i.price,
        quantity: i.quantity,
        seller: i.seller,
      }));
      const itemsPrice = totalPrice();
      const shippingPrice = itemsPrice > 100 ? 0 : 9.99;
      const taxPrice = Number((itemsPrice * 0.08).toFixed(2));
      const total = itemsPrice + shippingPrice + taxPrice;

      await API.post('/orders', {
        orderItems,
        shippingAddress: address,
        paymentMethod: 'cod',
        itemsPrice,
        shippingPrice,
        taxPrice,
        totalPrice: total,
      });
      clearCart();
      toast.success('Order placed successfully!');
      navigate('/orders');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Order failed');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container" style={{ padding: '4rem 1.25rem', textAlign: 'center' }}>
        <h2>Your cart is empty</h2>
        <Link to="/products" className="btn btn-primary" style={{ marginTop: 20 }}>
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <h1 style={{ marginBottom: '1.5rem' }}>Shopping Cart</h1>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem' }}>
        <div>
          {items.map((item) => (
            <div
              key={item._id}
              className="card"
              style={{ display: 'flex', gap: 16, padding: 16, marginBottom: 12 }}
            >
              <img
                src={item.image || 'https://via.placeholder.com/80'}
                alt={item.name}
                style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }}
              />
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '0.95rem', marginBottom: 4 }}>{item.name}</h3>
                <p style={{ fontWeight: 600 }}>${Number(item.price || 0).toFixed(2)}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => updateQuantity(item._id, item.quantity - 1)}>
                    <Minus size={14} />
                  </button>
                  <span>{item.quantity}</span>
                  <button className="btn btn-outline btn-sm" onClick={() => updateQuantity(item._id, item.quantity + 1)}>
                    <Plus size={14} />
                  </button>
                  <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto' }} onClick={() => removeFromCart(item._id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: 20, height: 'fit-content' }}>
          <h3 style={{ marginBottom: 16 }}>Order Summary</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
            <span>${totalPrice().toFixed(2)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ color: 'var(--text-muted)' }}>Shipping</span>
            <span>{totalPrice() > 100 ? 'Free' : '$9.99'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontWeight: 700 }}>
            <span>Total</span>
            <span>${(totalPrice() + (totalPrice() > 100 ? 0 : 9.99) + totalPrice() * 0.08).toFixed(2)}</span>
          </div>

          <h4 style={{ marginBottom: 12, fontSize: '0.9rem' }}>Shipping Address</h4>
          {['fullName', 'address', 'city', 'postalCode', 'country', 'phone'].map((field) => (
            <div className="form-group" key={field} style={{ marginBottom: 10 }}>
              <input
                placeholder={field.replace(/([A-Z])/g, ' $1').trim()}
                value={address[field]}
                onChange={(e) => setAddress({ ...address, [field]: e.target.value })}
                style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
              />
            </div>
          ))}

          <button className="btn btn-primary" style={{ width: '100%' }} onClick={placeOrder} disabled={loading}>
            {loading ? 'Placing Order...' : 'Place Order (COD)'}
          </button>
        </div>
      </div>
    </div>
  );
}
