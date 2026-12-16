import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Zap, Shield } from 'lucide-react';
import API from '../api/axios';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/products?limit=6')
      .then((res) => setFeatured(res.data.products || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section
        style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f0f12 100%)',
          padding: '5rem 0 4rem',
          textAlign: 'center',
        }}
      >
        <div className="container">
          <div className="badge badge-primary" style={{ marginBottom: '1.25rem' }}>
            <Sparkles size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Powered by AI
          </div>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: '1rem' }}>
            Discover & Sell Products
            <br />
            <span style={{ color: 'var(--primary-light)' }}>with Intelligent Commerce</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 520, margin: '0 auto 2rem', fontSize: '1.05rem' }}>
            Post your products in seconds with AI-generated descriptions. Shop smarter with personalized recommendations and an AI shopping assistant.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/products" className="btn btn-primary" style={{ padding: '0.8rem 1.6rem' }}>
              Start Shopping <ArrowRight size={18} />
            </Link>
            <Link to="/register" className="btn btn-outline" style={{ padding: '0.8rem 1.6rem' }}>
              Become a Seller
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '3rem 0' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
          {[
            { icon: <Sparkles size={24} />, title: 'AI Descriptions', desc: 'Generate compelling product copy in one click when you post.' },
            { icon: <Zap size={24} />, title: 'Smart Recommendations', desc: 'AI suggests products shoppers will actually love.' },
            { icon: <Shield size={24} />, title: 'Secure Selling', desc: 'Easy product management, orders, and buyer trust.' },
          ].map((f) => (
            <div key={f.title} className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
              <div style={{ color: 'var(--primary-light)', marginBottom: 12 }}>{f.icon}</div>
              <h3 style={{ marginBottom: 8 }}>{f.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section style={{ padding: '2rem 0 4rem' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.5rem' }}>Featured Products</h2>
            <Link to="/products" style={{ color: 'var(--primary-light)', fontSize: '0.9rem' }}>
              View all →
            </Link>
          </div>
          {loading ? (
            <div className="spinner" />
          ) : featured.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No products yet. Be the first to post!</p>
          ) : (
            <div className="products-grid">
              {featured.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
