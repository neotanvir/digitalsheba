"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { ProductCard, Settings } from "@/lib/types";

type Cart = Record<string, number>; // slug -> quantity

type StoreValue = {
  products: ProductCard[];
  settings: Settings;
  ready: boolean;
  cart: Cart;
  wishlist: string[];
  count: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
  toggleWish: (slug: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
}

type ProviderProps = { products: ProductCard[]; settings: Settings; children: ReactNode };

export function StoreProvider({ products, settings, children }: ProviderProps) {
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<Cart>({});
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    const saved = load<Cart>("cart", {});
    // Drop items that are no longer in the catalogue.
    setCart(Object.fromEntries(Object.entries(saved).filter(([slug]) => products.some((p) => p.slug === slug))));
    setWishlist(load<string[]>("wishlist", []));
    setReady(true);
    // Runs once: later catalogue refreshes must not overwrite the live cart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
      localStorage.setItem("wishlist", JSON.stringify(wishlist));
    } catch {}
  }, [ready, cart, wishlist]);

  const add = useCallback((slug: string) => {
    setCart((c) => ({ ...c, [slug]: (c[slug] ?? 0) + 1 }));
    setCartOpen(true);
  }, []);

  const remove = useCallback((slug: string) => {
    setCart(({ [slug]: _, ...rest }) => rest);
  }, []);

  const clear = useCallback(() => setCart({}), []);

  const toggleWish = useCallback((slug: string) => {
    setWishlist((w) => (w.includes(slug) ? w.filter((s) => s !== slug) : [...w, slug]));
  }, []);

  const count = Object.values(cart).reduce((a, b) => a + b, 0);

  return (
    <StoreContext.Provider value={{ products, settings, clear, ready, cart, wishlist, count, cartOpen, setCartOpen, add, remove, toggleWish }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}

export function cartLines(cart: Cart, products: ProductCard[]) {
  return Object.entries(cart).flatMap(([slug, qty]) => {
    const product = products.find((p) => p.slug === slug);
    return product ? [{ product, qty }] : [];
  });
}
