import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { useAuthStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const setUser = useAuthStore((s) => s.setUser);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await API.post('/auth/login', form);
      setUser(data);
      localStorage.setItem('user', JSON.stringify(data));
      toast.success(`Welcome back, ${data.name}!`);
      navigate(data.role === 'seller' ? '/seller/dashboard' : '/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 420, padding: '3rem 1.25rem' }}>
      <h1 style={{ marginBottom: 8, textAlign: 'center' }}>Welcome back</h1>
      <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginBottom: 28 }}>Sign in to your Meenakshi AI Commerce account</p>

      <form onSubmit={handleSubmit} className="card" style={{ padding: '1.75rem' }}>
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
          />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Don't have an account? <Link to="/register" style={{ color: 'var(--primary-light)' }}>Sign up</Link>
      </p>

      <div style={{ marginTop: 24, padding: 16, background: 'var(--bg-card)', borderRadius: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        <strong>Demo accounts:</strong>
        <br />Seller: seller@tech.com / seller123
        <br />Buyer: buyer@example.com / buyer123
      </div>
    </div>
  );
}
