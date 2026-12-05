import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { CoffeeImage } from '../components/CoffeeImage';
import { ProductCard } from '../components/ProductCard';
import { useCart } from '../contexts/CartContext';
import { formatBRL } from '../services/paymentService';
import type { Product, ProductVariant } from '../types/store';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  allProducts,
  onBack,
  onSelectProduct,
}) => {
  const { addItem } = useCart();
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    product.variants && product.variants.length > 0 ? product.variants[0] : undefined
  );
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const activePrice = useMemo(() => {
    if (selectedVariant) {
      return selectedVariant.promoPrice && selectedVariant.promoPrice > 0
        ? selectedVariant.promoPrice
        : selectedVariant.price;
    }
    return product.promoPrice && product.promoPrice > 0 ? product.promoPrice : product.price;
  }, [product, selectedVariant]);

  const originalPrice = selectedVariant ? selectedVariant.price : product.price;
  const hasPromo = activePrice < originalPrice;
  const outOfStock = product.stockAvailable <= 0;

  const relatedProducts = useMemo(() => {
    const sameCat = allProducts.filter(
      (p) => p.id !== product.id && p.active && p.categoryId === product.categoryId
    );
    if (sameCat.length >= 3) return sameCat.slice(0, 3);
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.active && p.categoryId !== product.categoryId
    );
    return [...sameCat, ...others].slice(0, 3);
  }, [allProducts, product]);

  const handleAdd = () => {
    if (outOfStock) return;
    addItem(product, quantity, selectedVariant);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const specs: { label: string; value: string }[] = [
    { label: 'Origem', value: product.origin },
    { label: 'Região produtora', value: product.producingRegion },
    { label: 'Tipo de café', value: product.coffeeType },
    { label: 'Tipo de moagem', value: product.grindType },
    { label: 'Peso / Apresentação', value: selectedVariant?.weight || product.weight },
    { label: 'Produtor / Fazenda', value: product.farmOrProducer },
    { label: 'Características sensoriais', value: product.sensoryNotes },
  ].filter((s) => Boolean(s.value && s.value.trim()));

  return (
    <div className="min-h-screen bg-[#F8F4EC] text-[#2B1B14] py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#493326] hover:text-[#2B1B14] mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao catálogo
        </button>

        {/* Contiguous Purchase Module */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="overflow-hidden rounded-xl bg-white border border-[#493326]/10 aspect-[4/3]">
              <CoffeeImage
                src={product.images?.[selectedImgIdx] || product.images?.[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>

            {product.images && product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImgIdx(idx)}
                    className={`h-20 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                      idx === selectedImgIdx ? 'border-[#C49A54]' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <CoffeeImage src={img} alt={`${product.name} ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Panel */}
          <div className="lg:col-span-5 rounded-xl bg-white p-6 sm:p-8 border border-[#493326]/10 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#493326]/80">
                <span>{product.categoryName || 'Café'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">SKU {selectedVariant?.sku || product.sku}</span>
                {product.isDemo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#C49A54]">Item de demonstração</span>
                  </>
                )}
              </div>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#2B1B14] leading-tight">
                {product.name}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#493326]">
                {product.shortDescription}
              </p>
            </div>

            <div className="border-y border-[#493326]/10 py-4">
              {hasPromo && (
                <p className="text-sm text-[#493326]/65 line-through tabular-nums">
                  {formatBRL(originalPrice)}
                </p>
              )}
              <p className="text-3xl font-semibold text-[#2B1B14] tabular-nums">
                {formatBRL(activePrice)}
              </p>
              <p className="mt-1.5 text-xs text-[#493326]">
                {outOfStock ? (
                  <span className="text-red-700 font-medium">Produto temporariamente esgotado</span>
                ) : (
                  <span>
                    Disponível em estoque: <strong className="tabular-nums">{product.stockAvailable}</strong> unidade(s)
                  </span>
                )}
              </p>
            </div>

            {product.variants && product.variants.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#493326]">
                  Selecione o peso / apresentação
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = selectedVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#2B1B14] text-[#F8F4EC]'
                            : 'bg-[#F8F4EC] text-[#2B1B14] border border-[#493326]/20 hover:bg-[#E9DCC8]/60'
                        }`}
                      >
                        {variant.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-lg border border-[#493326]/20 bg-[#F8F4EC]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={outOfStock || quantity <= 1}
                  aria-label="Diminuir quantidade"
                  className="px-3.5 py-3 text-[#2B1B14] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-4 text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stockAvailable, q + 1))}
                  disabled={outOfStock || quantity >= product.stockAvailable}
                  aria-label="Aumentar quantidade"
                  className="px-3.5 py-3 text-[#2B1B14] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#2B1B14] px-6 py-3.5 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326] disabled:bg-[#E9DCC8] disabled:text-[#493326]/70 transition-colors"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4 text-[#C49A54]" />
                    <span>Adicionado à sacola</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4 text-[#C49A54]" />
                    <span>{outOfStock ? 'Indisponível' : 'Adicionar ao carrinho'}</span>
                  </>
                )}
              </button>
            </div>

            {specs.length > 0 && (
              <dl className="border-t border-[#493326]/10 pt-5 space-y-2.5 text-sm">
                {specs.map((spec) => (
                  <div key={spec.label} className="flex justify-between gap-4">
                    <dt className="text-[#493326]/75">{spec.label}</dt>
                    <dd className="font-medium text-right text-[#2B1B14]">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        {/* Full Description */}
        {product.fullDescription && (
          <section className="mt-12 rounded-xl bg-white p-6 sm:p-8 border border-[#493326]/10">
            <h2 className="font-display text-2xl font-semibold text-[#2B1B14]">
              Sobre este produto
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#493326] max-w-3xl whitespace-pre-line">
              {product.fullDescription}
            </p>
          </section>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-3xl font-semibold text-[#2B1B14]">
              Produtos relacionados
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} onSelect={onSelectProduct} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
