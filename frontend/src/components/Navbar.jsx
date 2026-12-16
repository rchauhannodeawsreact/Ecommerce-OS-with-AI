import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Store, User, LogOut, Package, Sparkles } from 'lucide-react';
import { useAuthStore, useCartStore } from '../store/useStore';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const totalItems = useCartStore((s) => s.totalItems());
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header
      style={{
        background: 'rgba(15,15,18,0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 64,
        }}
      >
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '1.25rem' }}>
          <Sparkles size={22} color="var(--primary-light)" />
          <span>
            Shop<span style={{ color: 'var(--primary-light)' }}>AI</span>
          </span>
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <Link to="/products" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Browse
          </Link>

          {user?.role === 'seller' || user?.role === 'admin' ? (
            <>
              <Link to="/seller/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.9rem' }}>
                <Store size={16} /> Dashboard
              </Link>
              <Link to="/seller/new-product" className="btn btn-primary btn-sm">
                + Post Product
              </Link>
            </>
          ) : null}

          <Link to="/cart" style={{ position: 'relative', display: 'flex' }}>
            <ShoppingCart size={20} />
            {totalItems > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -8,
                  right: -10,
                  background: 'var(--primary)',
                  color: 'white',
                  fontSize: 11,
                  fontWeight: 700,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {totalItems}
              </span>
            )}
          </Link>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Link to="/orders" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <Package size={16} /> Orders
              </Link>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <User size={14} style={{ display: 'inline', verticalAlign: -2 }} /> {user.name}
              </span>
              <button onClick={handleLogout} className="btn btn-outline btn-sm" title="Logout">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <Link to="/login" className="btn btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
