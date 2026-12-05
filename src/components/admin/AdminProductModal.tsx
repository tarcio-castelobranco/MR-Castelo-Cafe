import React, { useState } from 'react';
import { ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { compressImageFile, STUDIO_IMAGE_GALLERY } from '../../lib/imageUpload';
import { makeSafeId } from '../../services/storeService';
import type { Category, Product, ProductVariant } from '../../types/store';

interface AdminProductModalProps {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSave: (
    payload: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'salesCount'>,
    existingProduct?: Product | null
  ) => Promise<void>;
}

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  product,
  categories,
  onClose,
  onSave,
}) => {
  const defaultCat = categories[0];

  const [name, setName] = useState(product?.name || '');
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || '');
  const [fullDescription, setFullDescription] = useState(product?.fullDescription || '');
  const [categoryId, setCategoryId] = useState(product?.categoryId || defaultCat?.id || 'cafes-gourmet');
  const [images, setImages] = useState<string[]>(product?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [promoPrice, setPromoPrice] = useState(
    product?.promoPrice ? String(product.promoPrice) : ''
  );
  const [weight, setWeight] = useState(product?.weight || '250g');
  const [variants, setVariants] = useState<ProductVariant[]>(product?.variants || []);
  const [coffeeType, setCoffeeType] = useState(product?.coffeeType || 'Arábica');
  const [grindType, setGrindType] = useState(product?.grindType || 'Em Grãos');
  const [origin, setOrigin] = useState(product?.origin || 'Minas Gerais');
  const [producingRegion, setProducingRegion] = useState(product?.producingRegion || '');
  const [farmOrProducer, setFarmOrProducer] = useState(product?.farmOrProducer || '');
  const [sensoryNotes, setSensoryNotes] = useState(product?.sensoryNotes || '');
  const [sku, setSku] = useState(product?.sku || `MRC-${String(Date.now()).slice(-4)}`);
  const [stockAvailable, setStockAvailable] = useState(
    product ? String(product.stockAvailable) : '15'
  );
  const [minStock, setMinStock] = useState(product ? String(product.minStock) : '5');
  const [active, setActive] = useState(product ? product.active : true);
  const [featured, setFeatured] = useState(product ? product.featured : false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    try {
      const nextUrls: string[] = [];
      for (const file of Array.from(files).slice(0, 8 - images.length)) {
        const compressed = await compressImageFile(file);
        nextUrls.push(compressed);
      }
      setImages((prev) => [...prev, ...nextUrls].slice(0, 8));
    } catch {
      setErrorMsg('Não foi possível processar uma das imagens enviadas.');
    }
    e.target.value = '';
  };

  const handleAddUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed].slice(0, 8));
    setImageUrlInput('');
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `v-${Date.now()}`,
        label: '500g · Grãos',
        weight: '500g',
        price: Number(price) || 0,
        promoPrice: null,
        sku: `${sku}-V${prev.length + 1}`,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setErrorMsg('Informe o nome e um preço de venda válido.');
      return;
    }

    const catObj = categories.find((c) => c.id === categoryId);
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave(
        {
          name: name.trim(),
          slug: makeSafeId(name),
          shortDescription: shortDescription.trim(),
          fullDescription: fullDescription.trim(),
          categoryId,
          categoryName: catObj?.name || 'Cafés',
          images: images.length > 0 ? images : [STUDIO_IMAGE_GALLERY[2].url],
          price: numericPrice,
          promoPrice: promoPrice && Number(promoPrice) > 0 ? Number(promoPrice) : null,
          weight: weight.trim(),
          variants,
          coffeeType: coffeeType.trim(),
          grindType: grindType.trim(),
          origin: origin.trim(),
          producingRegion: producingRegion.trim(),
          farmOrProducer: farmOrProducer.trim(),
          sensoryNotes: sensoryNotes.trim(),
          sku: sku.trim() || `MRC-${String(Date.now()).slice(-4)}`,
          active,
          featured,
          isDemo: false,
          stockAvailable: Math.max(0, Number(stockAvailable) || 0),
          stockReserved: product?.stockReserved || 0,
          minStock: Math.max(0, Number(minStock) || 0),
        },
        product
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto">
      <div className="my-8 w-full max-w-3xl rounded-xl bg-white text-[#2B1B14] shadow-2xl border border-[#493326]/15 overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#493326]/10 px-6 py-4 bg-[#F8F4EC]">
          <h2 className="font-display text-2xl font-semibold">
            {product ? 'Editar produto' : 'Adicionar novo produto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-2 text-[#493326] hover:bg-[#E9DCC8]/50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Nome do produto *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: MR Castelo Especial — Torra Média"
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Categoria *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 bg-white px-3.5 py-2.5 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Código SKU *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Preço de venda (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Preço promocional (opcional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={promoPrice}
                onChange={(e) => setPromoPrice(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Estoque disponível *
              </label>
              <input
                type="number"
                min="0"
                required
                value={stockAvailable}
                onChange={(e) => setStockAvailable(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Estoque mínimo (alerta)
              </label>
              <input
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Descrição curta
              </label>
              <input
                type="text"
                maxLength={300}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Resumo exibido nos cartões do catálogo"
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Descrição completa
              </label>
              <textarea
                rows={3}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                placeholder="Detalhes completos exibidos na página individual do produto"
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Photos */}
          <div className="rounded-xl bg-[#F8F4EC] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#493326]">
                Fotografias do produto (até 8)
              </p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2B1B14] px-3 py-1.5 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326]">
                  <Upload className="h-3.5 w-3.5 text-[#C49A54]" />
                  <span>Enviar arquivo</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setShowGalleryPicker((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#493326]/25 bg-white px-3 py-1.5 text-xs font-medium text-[#2B1B14]"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#C49A54]" />
                  <span>Banco da loja</span>
                </button>
              </div>
            </div>

            {showGalleryPicker && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                {STUDIO_IMAGE_GALLERY.map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setImages((prev) => [...prev, item.url].slice(0, 8))}
                    className="overflow-hidden rounded-lg border border-[#493326]/20 hover:border-[#C49A54] text-left bg-white"
                  >
                    <img src={item.url} alt={item.label} className="h-14 w-full object-cover" />
                    <span className="block truncate px-1.5 py-1 text-[10px] text-[#493326]">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Ou cole a URL de uma fotografia..."
                className="flex-1 rounded-lg border border-[#493326]/20 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddUrl}
                className="rounded-lg border border-[#493326]/25 bg-white px-3 py-1.5 text-xs font-medium"
              >
                Adicionar URL
              </button>
            </div>

            {images.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-1">
                {images.map((img, idx) => (
                  <div key={`${img.slice(0, 20)}-${idx}`} className="relative h-16 w-20 rounded-lg overflow-hidden border border-[#493326]/20 bg-white">
                    <img src={img} alt={`Foto ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remover imagem"
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Origin & Coffee Details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">Peso padrão</label>
              <input
                type="text"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Ex: 250g"
                className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">Tipo de café</label>
              <input
                type="text"
                value={coffeeType}
                onChange={(e) => setCoffeeType(e.target.value)}
                placeholder="Ex: Arábica, Acessório"
                className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">Tipo de moagem</label>
              <input
                type="text"
                value={grindType}
                onChange={(e) => setGrindType(e.target.value)}
                placeholder="Ex: Em Grãos, Média"
                className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">Origem</label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Ex: Minas Gerais"
                className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">Região produtora</label>
              <input
                type="text"
                value={producingRegion}
                onChange={(e) => setProducingRegion(e.target.value)}
                placeholder="Ex: Sul de Minas"
                className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Fazenda ou produtor (se informado)
              </label>
              <input
                type="text"
                value={farmOrProducer}
                onChange={(e) => setFarmOrProducer(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#493326] mb-1">
                Características sensoriais (somente se informadas)
              </label>
              <input
                type="text"
                value={sensoryNotes}
                onChange={(e) => setSensoryNotes(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Weight Variants */}
          <div className="rounded-xl bg-[#F8F4EC] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#493326]">
                Variações de peso / apresentação (opcional)
              </p>
              <button
                type="button"
                onClick={handleAddVariant}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#493326]/20 px-3 py-1.5 text-xs font-medium text-[#2B1B14]"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar variação
              </button>
            </div>

            {variants.map((variant, idx) => (
              <div key={variant.id} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center bg-white p-2.5 rounded-lg border border-[#493326]/10">
                <input
                  type="text"
                  placeholder="Rótulo (ex: 500g · Grãos)"
                  value={variant.label}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((v, i) => (i === idx ? { ...v, label: e.target.value } : v))
                    )
                  }
                  className="col-span-2 sm:col-span-1 rounded border border-[#493326]/20 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Peso"
                  value={variant.weight}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((v, i) => (i === idx ? { ...v, weight: e.target.value } : v))
                    )
                  }
                  className="rounded border border-[#493326]/20 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Preço R$"
                  value={variant.price}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((v, i) => (i === idx ? { ...v, price: Number(e.target.value) } : v))
                    )
                  }
                  className="rounded border border-[#493326]/20 px-2.5 py-1.5 text-xs tabular-nums"
                />
                <input
                  type="text"
                  placeholder="SKU"
                  value={variant.sku}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((v, i) => (i === idx ? { ...v, sku: e.target.value } : v))
                    )
                  }
                  className="rounded border border-[#493326]/20 px-2.5 py-1.5 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remover variação"
                  className="text-red-700 hover:bg-red-50 rounded p-1.5 justify-self-end"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#2B1B14] h-4 w-4"
              />
              <span>Produto ativo na loja</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#2B1B14] h-4 w-4"
              />
              <span>Exibir em Produtos em Destaque</span>
            </label>
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-800">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-[#493326]/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#493326]/20 px-5 py-2.5 text-sm font-medium text-[#2B1B14]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#2B1B14] px-6 py-2.5 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326] disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
