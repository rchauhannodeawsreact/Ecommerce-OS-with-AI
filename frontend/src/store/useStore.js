import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      logout: () => {
        set({ user: null });
        localStorage.removeItem('user');
      },
    }),
    { name: 'user' }
  )
);

const safeNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      addToCart: (product, quantity = 1) => {
        const items = get().items;
        const existing = items.find((i) => i._id === product._id);
        if (existing) {
          set({
            items: items.map((i) =>
              i._id === product._id
                ? { ...i, quantity: Math.min(safeNumber(i.quantity) + safeNumber(quantity, 1), safeNumber(product.stock, 99)) }
                : i
            ),
          });
        } else {
          set({
            items: [
              ...items,
              {
                _id: product._id,
                name: product.name,
                price: product.discountPrice || product.price,
                image: product.images?.[0]?.url || '',
                quantity: safeNumber(quantity, 1),
                stock: safeNumber(product.stock),
                seller: product.seller?._id || product.seller,
              },
            ],
          });
        }
      },
      removeFromCart: (id) => set({ items: get().items.filter((i) => i._id !== id) }),
      updateQuantity: (id, quantity) =>
        set({
          items: get().items.map((i) =>
            i._id === id ? { ...i, quantity: Math.max(1, quantity) } : i
          ),
        }),
      clearCart: () => set({ items: [] }),
      totalItems: () => get().items.reduce((acc, i) => acc + safeNumber(i.quantity), 0),
      totalPrice: () => get().items.reduce((acc, i) => acc + safeNumber(i.price) * safeNumber(i.quantity), 0),
    }),
    { name: 'cart' }
  )
);
