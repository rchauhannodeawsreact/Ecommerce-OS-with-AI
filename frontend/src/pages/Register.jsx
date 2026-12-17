import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { useAuthStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'buyer',
    storeName: '',
  });
  const [loading, setLoading] = useState(false);
  const setUser = useAuthStore((s) => s.setUser);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await API.post('/auth/register', form);
      setUser(data);
      localStorage.setItem('user', JSON.stringify(data));
      toast.success('Account created!');
      navigate(data.role === 'seller' ? '/seller/dashboard' : '/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 440, padding: '3rem 1.25rem' }}>
      <h1 style={{ marginBottom: 8, textAlign: 'center' }}>Create account</h1>
      <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginBottom: 28 }}>Join Meenakshi AI Commerce to buy or sell</p>

      <form onSubmit={handleSubmit} className="card" style={{ padding: '1.75rem' }}>
        <div className="form-group">
          <label>Full Name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div className="form-group">
          <label>I want to</label>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="buyer">Buy products</option>
            <option value="seller">Sell products</option>
          </select>
        </div>
        {form.role === 'seller' && (
          <div className="form-group">
            <label>Store Name</label>
            <input required value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} placeholder="My Awesome Store" />
          </div>
        )}
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Creating...' : 'Create Account'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Already have an account? <Link to="/login" style={{ color: 'var(--primary-light)' }}>Sign in</Link>
      </p>
    </div>
  );
}
