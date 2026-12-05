import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { calculateShipping, formatBRL, formatCep } from '../services/paymentService';
import { getCouponByCode } from '../services/storeService';
import type { Coupon, DeliveryZone, StoreSettings } from '../types/store';
import { CoffeeImage } from './CoffeeImage';

interface CartDrawerProps {
  settings: StoreSettings;
  zones: DeliveryZone[];
  demoCoupons?: Coupon[];
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  settings,
  zones,
  demoCoupons = [],
  onCheckout,
}) => {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    subtotal,
    totalItems,
    appliedCoupon,
    setAppliedCoupon,
    discountAmount,
    freeShippingFromCoupon,
    couponValidationError,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponStatus, setCouponStatus] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [cepInput, setCepInput] = useState('');

  if (!drawerOpen) return null;

  const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
  const cleanDigits = cepInput.replace(/\D/g, '');
  const shippingCalc =
    cleanDigits.length === 8
      ? calculateShipping({
          deliveryMethod: 'delivery',
          cep: cleanDigits,
          subtotalAfterDiscount,
          zones,
          settings,
          freeShippingCoupon: freeShippingFromCoupon,
        })
      : null;

  const estimatedTotal = subtotalAfterDiscount + (shippingCalc ? shippingCalc.shippingCost : 0);
  const remainingForFreeShipping =
    settings.freeShippingThreshold > 0
      ? Math.max(0, settings.freeShippingThreshold - subtotalAfterDiscount)
      : 0;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCheckingCoupon(true);
    setCouponStatus(null);
    try {
      let found = await getCouponByCode(code);
      if (!found) {
        found = demoCoupons.find((c) => c.code.toUpperCase() === code) || null;
      }
      if (!found) {
        setCouponStatus('Cupom não localizado.');
      } else {
        setAppliedCoupon(found);
        setCouponStatus(`Cupom ${found.code} aplicado.`);
        setCouponInput('');
      }
    } catch {
      setCouponStatus('Não foi possível validar o cupom agora.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col bg-[#F8F4EC] text-[#2B1B14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#493326]/10 px-6 py-4 bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#C49A54]" />
            <h2 className="font-display text-xl font-semibold">
              Sua Sacola <span className="text-sm font-sans font-normal text-[#493326] tabular-nums">({totalItems})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Fechar sacola"
            className="rounded-lg p-2 text-[#493326] hover:bg-[#E9DCC8]/40 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {settings.freeShippingThreshold > 0 && items.length > 0 && (
          <div className="border-b border-[#493326]/10 bg-[#E9DCC8]/45 px-6 py-2.5 text-xs text-[#2B1B14]">
            {remainingForFreeShipping === 0 || freeShippingFromCoupon ? (
              <span>Frete grátis habilitado para este pedido.</span>
            ) : (
              <span>
                Faltam <strong className="tabular-nums">{formatBRL(remainingForFreeShipping)}</strong> para frete grátis padrão.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-10 w-10 text-[#C49A54]/70 mb-3" />
              <p className="font-display text-xl font-semibold">Sua sacola está vazia</p>
              <p className="mt-1 text-sm text-[#493326] max-w-xs">
                Explore nossos cafés selecionados de Minas Gerais e adicione seus favoritos.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex gap-4 rounded-xl bg-white p-3.5 border border-[#493326]/10"
              >
                <CoffeeImage
                  src={item.image}
                  alt={item.productName}
                  className="h-20 w-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#2B1B14] leading-snug line-clamp-2">
                      {item.productName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label={`Remover ${item.productName}`}
                      className="text-[#493326]/60 hover:text-red-700 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-0.5 text-xs text-[#493326]/80">
                    {item.variantLabel} · SKU {item.sku}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-[#493326]/20 bg-[#F8F4EC]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        aria-label="Diminuir quantidade"
                        className="px-2.5 py-1.5 text-[#2B1B14] hover:bg-[#E9DCC8]/50"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Aumentar quantidade"
                        className="px-2.5 py-1.5 text-[#2B1B14] hover:bg-[#E9DCC8]/50 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#2B1B14] tabular-nums">
                      {formatBRL(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#493326]/10 bg-white px-6 py-5 space-y-4">
            {/* Coupon Input */}
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#493326]/60" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Código do cupom"
                  className="w-full rounded-lg border border-[#493326]/20 bg-[#F8F4EC] pl-8 pr-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={checkingCoupon}
                className="rounded-lg border border-[#493326]/25 px-3.5 py-2 text-xs font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40 whitespace-nowrap"
              >
                {checkingCoupon ? 'Validando...' : 'Aplicar'}
              </button>
            </form>

            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#493326] bg-[#F8F4EC] px-3 py-2 rounded-lg">
                <span>
                  Cupom <strong>{appliedCoupon.code}</strong>
                  {couponValidationError ? ` — ${couponValidationError}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponStatus(null);
                  }}
                  className="text-xs underline hover:text-[#2B1B14]"
                >
                  Remover
                </button>
              </div>
            )}
            {couponStatus && !appliedCoupon && (
              <p className="text-xs text-[#493326]">{couponStatus}</p>
            )}

            {/* Quick CEP Shipping Estimator */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Truck className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#493326]/60" />
                <input
                  type="text"
                  value={formatCep(cepInput)}
                  onChange={(e) => setCepInput(e.target.value)}
                  placeholder="Calcular entrega (CEP)"
                  maxLength={9}
                  className="w-full rounded-lg border border-[#493326]/20 bg-[#F8F4EC] pl-8 pr-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none tabular-nums"
                />
              </div>
              {shippingCalc && (
                <span className="text-xs text-[#493326] whitespace-nowrap tabular-nums">
                  {shippingCalc.shippingCost === 0
                    ? `Grátis (${shippingCalc.estimatedDays}d)`
                    : `${formatBRL(shippingCalc.shippingCost)} (${shippingCalc.estimatedDays}d)`}
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-sm border-t border-[#493326]/10 pt-3">
              <div className="flex justify-between text-[#493326]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatBRL(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#493326]">
                  <span>Desconto</span>
                  <span className="tabular-nums text-emerald-800">-{formatBRL(discountAmount)}</span>
                </div>
              )}
              {shippingCalc && (
                <div className="flex justify-between text-[#493326]">
                  <span>Entrega ({shippingCalc.zoneName})</span>
                  <span className="tabular-nums">
                    {shippingCalc.shippingCost === 0 ? 'Grátis' : formatBRL(shippingCalc.shippingCost)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base text-[#2B1B14] pt-1">
                <span>Total estimado</span>
                <span className="tabular-nums">{formatBRL(estimatedTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onCheckout();
              }}
              className="w-full rounded-lg bg-[#2B1B14] py-3 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326] transition-colors"
            >
              Finalizar compra
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
