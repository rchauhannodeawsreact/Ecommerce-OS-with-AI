import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import API from '../api/axios';
import { useAuthStore } from '../store/useStore';
import toast from 'react-hot-toast';

const CATEGORIES = ['Electronics', 'Fashion', 'Home & Living', 'Beauty', 'Sports', 'Books', 'Toys', 'Food', 'Other'];

export default function NewProduct() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    discountPrice: '',
    category: 'Electronics',
    brand: '',
    stock: '',
    imageUrl: '',
    tags: '',
  });
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  if (!user || (user.role !== 'seller' && user.role !== 'admin')) {
    navigate('/login');
    return null;
  }

  const generateAIDescription = async () => {
    if (!form.name) {
      toast.error('Enter a product name first');
      return;
    }
    setAiLoading(true);
    try {
      const { data } = await API.post('/products/ai/generate-description', {
        name: form.name,
        category: form.category,
        brand: form.brand,
      });
      setForm((f) => ({ ...f, description: data.description }));
      toast.success('AI description generated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI generation failed. Check OPENAI_API_KEY.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        discountPrice: form.discountPrice ? Number(form.discountPrice) : undefined,
        category: form.category,
        brand: form.brand,
        stock: Number(form.stock),
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()) : [],
        images: form.imageUrl ? [{ url: form.imageUrl }] : [],
        useAI: !form.description,
      };
      await API.post('/products', payload);
      toast.success('Product posted successfully!');
      navigate('/seller/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 640, padding: '2rem 1.25rem' }}>
      <h1 style={{ marginBottom: 8 }}>Post a New Product</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
        Fill in the details. Use AI to generate a professional description.
      </p>

      <form onSubmit={handleSubmit} className="card" style={{ padding: '1.75rem' }}>
        <div className="form-group">
          <label>Product Name *</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Wireless Headphones Pro" />
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label>Description *</label>
            <button type="button" className="btn btn-outline btn-sm" onClick={generateAIDescription} disabled={aiLoading}>
              <Sparkles size={14} /> {aiLoading ? 'Generating...' : 'Generate with AI'}
            </button>
          </div>
          <textarea
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe your product or click Generate with AI..."
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="form-group">
            <label>Price ($) *</label>
            <input type="number" step="0.01" required min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Discount Price ($)</label>
            <input type="number" step="0.01" min="0" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="form-group">
            <label>Category *</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Stock *</label>
            <input type="number" required min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </div>
        </div>

        <div className="form-group">
          <label>Brand</label>
          <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
        </div>

        <div className="form-group">
          <label>Image URL</label>
          <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
        </div>

        <div className="form-group">
          <label>Tags (comma separated)</label>
          <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="wireless, bluetooth, premium" />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Posting...' : 'Post Product'}
        </button>
      </form>
    </div>
  );
}
