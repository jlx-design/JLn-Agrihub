import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Cart kept on this device. Checking out sends one order request per item to each seller (no payment).
const KEY = 'jln.cart';
const CartCtx = createContext(null);

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignore */ } }, [items]);

  const add = useCallback((p, quantity) => {
    setItems((list) => {
      const qty = Number(quantity || p.min_order || 1);
      const i = list.findIndex((x) => x.id === p.id);
      const row = {
        id: p.id, category: p.category, name: p.name, price: Number(p.price), unit: p.unit, image: p.images?.[0] || null, kind: p.kind,
        min_order: Number(p.min_order || 1), max: p.kind === 'product' ? Number(p.quantity_available) : null,
        seller_id: p.seller_id || p.seller?.id, seller_name: p.seller?.name || p.farm_name || '', seller_user_id: p.user_id || null,
      };
      if (i >= 0) { const next = [...list]; next[i] = { ...next[i], ...row, quantity: next[i].quantity + qty }; return next; }
      return [...list, { ...row, quantity: qty }];
    });
  }, []);
  const setQty = useCallback((id, quantity) => setItems((l) => l.map((x) => (x.id === id ? { ...x, quantity } : x))), []);
  const remove = useCallback((id) => setItems((l) => l.filter((x) => x.id !== id)), []);
  const clear = useCallback((ids) => setItems((l) => (ids ? l.filter((x) => !ids.includes(x.id)) : [])), []);

  const value = useMemo(() => ({ items, count: items.length, add, setQty, remove, clear }), [items, add, setQty, remove, clear]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);
