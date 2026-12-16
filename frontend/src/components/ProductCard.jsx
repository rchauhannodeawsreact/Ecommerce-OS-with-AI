import { Link } from 'react-router-dom';
import { ShoppingCart, Star } from 'lucide-react';
import { useCartStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function ProductCard({ product }) {
  const addToCart = useCartStore((s) => s.addToCart);

  const handleAdd = (e) => {
    e.preventDefault();
    if (product.stock <= 0) {
      toast.error('Out of stock');
      return;
    }
    addToCart(product);
    toast.success('Added to cart');
  };

  const price = Number(product.discountPrice ?? product.price);
  const originalPrice = Number(product.price);
  const ratings = Number(product.ratings);
  const hasDiscount = Number.isFinite(Number(product.discountPrice)) && Number(product.discountPrice) < originalPrice;

  return (
    <Link to={`/products/${product._id}`} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', aspectRatio: '1', overflow: 'hidden', background: 'var(--bg-elevated)' }}>
        <img
          src={product.images?.[0]?.url || 'https://via.placeholder.com/400x400?text=No+Image'}
          alt={product.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {hasDiscount && (
          <span className="badge badge-accent" style={{ position: 'absolute', top: 10, left: 10 }}>
            SALE
          </span>
        )}
        {product.aiGeneratedDescription && (
          <span className="badge badge-primary" style={{ position: 'absolute', top: 10, right: 10 }}>
            AI ✨
          </span>
        )}
      </div>
      <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>{product.category}</p>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 6, lineHeight: 1.3 }}>
          {product.name}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 8 }}>
          <Star size={14} fill="var(--accent)" color="var(--accent)" />
          <span style={{ fontSize: '0.8rem' }}>{Number.isFinite(ratings) ? ratings.toFixed(1) : '0.0'}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({product.numReviews || 0})</span>
        </div>
        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>
              ${Number.isFinite(price) ? price.toFixed(2) : '0.00'}
            </span>
            {hasDiscount && (
              <span style={{ marginLeft: 6, fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                ${originalPrice.toFixed(2)}
              </span>
            )}
          </div>
          <button
            onClick={handleAdd}
            className="btn btn-primary btn-sm"
            style={{ padding: '0.4rem 0.6rem' }}
            disabled={product.stock <= 0}
          >
            <ShoppingCart size={14} />
          </button>
        </div>
      </div>
    </Link>
  );
}
