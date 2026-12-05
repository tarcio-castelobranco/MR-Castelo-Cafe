import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Coupon, Product, ProductVariant } from '../types/store';
import { evaluateCoupon } from '../services/paymentService';

const CART_STORAGE_KEY = 'mr_castelo_cafe_cart_v1';
const COUPON_STORAGE_KEY = 'mr_castelo_cafe_coupon_v1';

interface CartContextValue {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  appliedCoupon: Coupon | null;
  setAppliedCoupon: (coupon: Coupon | null) => void;
  addItem: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  discountAmount: number;
  freeShippingFromCoupon: boolean;
  couponValidationError: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(() => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Coupon) : null;
    } catch {
      return null;
    }
  });

  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [appliedCoupon]);

  const addItem = useCallback((product: Product, quantity = 1, variant?: ProductVariant) => {
    if (product.stockAvailable <= 0) return;

    const unitPrice = variant
      ? variant.promoPrice && variant.promoPrice > 0
        ? variant.promoPrice
        : variant.price
      : product.promoPrice && product.promoPrice > 0
      ? product.promoPrice
      : product.price;

    const key = variant ? `${product.id}::${variant.id}` : product.id;
    const variantLabel = variant ? variant.label : product.weight || 'Padrão';
    const weight = variant ? variant.weight : product.weight || '';
    const sku = variant ? variant.sku : product.sku;

    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        const nextQty = Math.min(product.stockAvailable, existing.quantity + quantity);
        return prev.map((i) =>
          i.key === key
            ? { ...i, quantity: nextQty, unitPrice, maxStock: product.stockAvailable }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          productName: product.name,
          image: product.images?.[0] || '',
          variantId: variant?.id,
          variantLabel,
          weight,
          sku,
          unitPrice,
          quantity: Math.min(product.stockAvailable, Math.max(1, quantity)),
          maxStock: product.stockAvailable,
        },
      ];
    });
    setDrawerOpen(true);
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.key === key ? { ...i, quantity: Math.min(i.maxStock, quantity) } : i
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2)),
    [items]
  );

  const couponEval = useMemo(() => {
    if (!appliedCoupon) {
      return { valid: true, discountAmount: 0, freeShipping: false, reason: null as string | null };
    }
    const res = evaluateCoupon({ coupon: appliedCoupon, subtotal, totalItems });
    return {
      valid: res.valid,
      discountAmount: res.discountAmount,
      freeShipping: res.freeShipping,
      reason: res.reason || null,
    };
  }, [appliedCoupon, subtotal, totalItems]);

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        appliedCoupon,
        setAppliedCoupon,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        discountAmount: couponEval.valid ? couponEval.discountAmount : 0,
        freeShippingFromCoupon: couponEval.valid ? couponEval.freeShipping : false,
        couponValidationError: couponEval.valid ? null : couponEval.reason,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
