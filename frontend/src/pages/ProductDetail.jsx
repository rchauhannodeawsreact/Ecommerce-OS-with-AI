import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, Star, Store } from 'lucide-react';
import API from '../api/axios';
import { useCartStore } from '../store/useStore';
import ProductCard from '../components/ProductCard';
import toast from 'react-hot-toast';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [recs, setRecs] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const addToCart = useCartStore((s) => s.addToCart);

  useEffect(() => {
    setLoading(true);
    API.get(`/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));

    API.get(`/ai/recommendations/${id}`)
      .then((res) => setRecs(res.data.products || []))
      .catch(() => {});
  }, [id]);

  const handleAdd = () => {
    if (!product || product.stock < qty) {
      toast.error('Not enough stock');
      return;
    }
    addToCart(product, qty);
    toast.success('Added to cart');
  };

  if (loading) return <div className="spinner" />;
  if (!product) return <div className="container" style={{ padding: '3rem', textAlign: 'center' }}>Product not found</div>;

  const price = Number(product.discountPrice ?? product.price);
  const originalPrice = Number(product.price);
  const ratings = Number(product.ratings);
  const hasDiscount = Number.isFinite(Number(product.discountPrice)) && Number(product.discountPrice) < originalPrice;

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem', marginBottom: '3rem' }}>
        <div style={{ background: 'var(--bg-elevated)', borderRadius: 12, overflow: 'hidden', aspectRatio: '1' }}>
          <img
            src={product.images?.[0]?.url || 'https://via.placeholder.com/600'}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        <div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 6 }}>{product.category}</p>
          <h1 style={{ fontSize: '1.75rem', marginBottom: 12 }}>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <Star size={16} fill="var(--accent)" color="var(--accent)" />
            <span>{Number.isFinite(ratings) ? ratings.toFixed(1) : '0.0'}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>({product.numReviews} reviews)</span>
            {product.aiGeneratedDescription && <span className="badge badge-primary">AI Description</span>}
          </div>

          <div style={{ marginBottom: 20 }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 700 }}>
              ${Number.isFinite(price) ? price.toFixed(2) : '0.00'}
            </span>
            {hasDiscount && (
              <span style={{ marginLeft: 10, textDecoration: 'line-through', color: 'var(--text-muted)' }}>
                ${originalPrice.toFixed(2)}
              </span>
            )}
          </div>

          <p style={{ color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.7 }}>{product.description}</p>

          {product.seller && (
            <p style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16, fontSize: '0.9rem' }}>
              <Store size={16} /> Sold by <strong>{product.seller.storeName || product.seller.name}</strong>
            </p>
          )}

          <p style={{ marginBottom: 16, fontSize: '0.9rem' }}>
            Stock: <span className={product.stock > 0 ? 'badge badge-success' : 'badge'} style={{ background: product.stock <= 0 ? 'var(--danger)' : undefined }}>
              {product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
            </span>
          </p>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <input
              type="number"
              min={1}
              max={product.stock}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              style={{
                width: 70,
                padding: '0.6rem',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                color: 'var(--text)',
                textAlign: 'center',
              }}
            />
            <button className="btn btn-primary" onClick={handleAdd} disabled={product.stock <= 0}>
              <ShoppingCart size={18} /> Add to Cart
            </button>
          </div>

          {product.tags?.length > 0 && (
            <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {product.tags.map((t) => (
                <span key={t} className="badge badge-primary">{t}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {recs.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '1.25rem' }}>You may also like</h2>
          <div className="products-grid">
            {recs.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
