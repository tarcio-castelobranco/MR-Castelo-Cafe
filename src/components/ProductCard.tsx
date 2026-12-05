import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { formatBRL } from '../services/paymentService';
import type { Product } from '../types/store';
import { CoffeeImage } from './CoffeeImage';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { addItem } = useCart();
  const hasPromo = Boolean(product.promoPrice && product.promoPrice > 0 && product.promoPrice < product.price);
  const displayPrice = hasPromo ? product.promoPrice! : product.price;
  const outOfStock = product.stockAvailable <= 0;
  const defaultVariant = product.variants && product.variants.length > 0 ? product.variants[0] : undefined;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-white border border-[#493326]/10 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#E9DCC8]/30 text-left focus-visible:outline-none"
      >
        <CoffeeImage
          src={product.images?.[0]}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata (Zero-Pill Discipline) */}
        <div className="flex items-center gap-1.5 text-xs text-[#493326]/75">
          <span className="truncate">{product.categoryName || 'Café'}</span>
          {product.weight && (
            <>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{product.weight}</span>
            </>
          )}
          {product.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap text-[#C49A54]">Demo</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1.5 text-left"
        >
          <h3 className="text-base font-semibold text-[#2B1B14] leading-snug group-hover:text-[#493326] line-clamp-2">
            {product.name}
          </h3>
        </button>

        <p className="mt-1.5 text-sm text-[#493326]/85 line-clamp-2 flex-1">
          {product.shortDescription}
        </p>

        <div className="mt-4 pt-3.5 border-t border-[#493326]/10 flex items-center justify-between gap-3">
          <div>
            {hasPromo && (
              <span className="block text-xs text-[#493326]/60 line-through tabular-nums">
                {formatBRL(product.price)}
              </span>
            )}
            <span className="text-[15px] font-semibold text-[#2B1B14] tabular-nums">
              {formatBRL(displayPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addItem(product, 1, defaultVariant)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B1B14] px-3.5 py-2 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326] disabled:bg-[#E9DCC8] disabled:text-[#493326]/70 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#C49A54]" />
            <span>{outOfStock ? 'Esgotado' : 'Adicionar'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
