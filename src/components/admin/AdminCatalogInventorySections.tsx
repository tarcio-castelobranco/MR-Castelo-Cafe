import React, { useMemo, useState } from 'react';
import { Copy, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { formatBRL } from '../../services/paymentService';
import type { Category, InventoryMovement, Product } from '../../types/store';

interface ProductsSectionProps {
  products: Product[];
  categories: Category[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDuplicateProduct: (product: Product) => Promise<void>;
  onToggleActive: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
}

export const AdminProductsSection: React.FC<ProductsSectionProps> = ({
  products,
  categories,
  onAddProduct,
  onEditProduct,
  onDuplicateProduct,
  onToggleActive,
  onDeleteProduct,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [products, search, catFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Produtos ({products.length})</h2>
          <p className="text-xs text-[#493326]/80">
            Cadastre, edite, duplique ou arquive produtos sem mexer em código.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddProduct}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2B1B14] px-4 py-2.5 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326]"
        >
          <Plus className="h-4 w-4 text-[#C49A54]" />
          Adicionar produto
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#493326]/60" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por nome ou SKU..."
            className="w-full rounded-lg border border-[#493326]/20 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm"
        >
          <option value="all">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white border border-[#493326]/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#493326]/10 bg-[#F8F4EC] text-xs uppercase text-[#493326]">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Preço</th>
              <th className="px-4 py-3">Estoque</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#493326]/10">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#F8F4EC]/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={p.images?.[0] || '/src/assets/images/product_castelo_graos_1796487350366.jpg'}
                      alt={p.name}
                      className="h-11 w-11 rounded-lg object-cover bg-[#E9DCC8]/40 shrink-0"
                    />
                    <div>
                      <p className="font-semibold text-[#2B1B14]">{p.name}</p>
                      <p className="font-mono text-xs text-[#493326]/75">SKU {p.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#493326]">{p.categoryName}</td>
                <td className="px-4 py-3 tabular-nums">
                  {p.promoPrice ? (
                    <div>
                      <span className="font-semibold">{formatBRL(p.promoPrice)}</span>
                      <span className="ml-1.5 text-xs line-through text-[#493326]/60">
                        {formatBRL(p.price)}
                      </span>
                    </div>
                  ) : (
                    <span className="font-semibold">{formatBRL(p.price)}</span>
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  <span className={p.stockAvailable <= p.minStock ? 'font-semibold text-amber-800' : ''}>
                    {p.stockAvailable} un.
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">
                  <button
                    type="button"
                    onClick={() => onToggleActive(p)}
                    className={`underline font-medium ${
                      p.active ? 'text-emerald-800' : 'text-[#493326]/65'
                    }`}
                  >
                    {p.active ? 'Ativo' : 'Inativo'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditProduct(p)}
                      title="Editar"
                      className="rounded-lg p-2 text-[#493326] hover:bg-[#E9DCC8]/50"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProduct(p)}
                      title="Duplicar"
                      className="rounded-lg p-2 text-[#493326] hover:bg-[#E9DCC8]/50"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(p.id)}
                      title="Excluir"
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface CategoriesSectionProps {
  categories: Category[];
  onSaveCategory: (cat: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export const AdminCategoriesSection: React.FC<CategoriesSectionProps> = ({
  categories,
  onSaveCategory,
  onDeleteCategory,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('10');
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSaveCategory(
      {
        name: name.trim(),
        slug: name.trim(),
        description: description.trim(),
        sortOrder: Number(sortOrder) || 0,
        active: true,
      },
      editingId || undefined
    );
    setName('');
    setDescription('');
    setSortOrder('10');
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold">Categorias</h2>
        <p className="text-xs text-[#493326]/80">
          Adicione ou edite categorias para cafés, kits, acessórios e novas linhas de produtos.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl bg-white p-5 border border-[#493326]/10 grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-[#493326] mb-1">Nome da categoria</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Canecas e Filtros"
            className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-[#493326] mb-1">Descrição</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição exibida no catálogo"
            className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium text-[#493326] mb-1">Ordem</label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="w-full rounded-lg border border-[#493326]/20 px-2.5 py-2 text-sm tabular-nums"
          />
        </div>
        <div className="sm:col-span-2 flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-[#2B1B14] px-4 py-2 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326]"
          >
            {editingId ? 'Atualizar' : 'Criar'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setDescription('');
              }}
              className="rounded-lg border border-[#493326]/20 px-3 py-2 text-xs"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat.id} className="rounded-xl bg-white p-4 border border-[#493326]/10 flex justify-between gap-3">
            <div>
              <p className="font-semibold text-sm text-[#2B1B14]">{cat.name}</p>
              <p className="text-xs text-[#493326]/75 mt-0.5">{cat.description || 'Sem descrição'}</p>
              <p className="text-xs text-[#493326]/65 mt-2 tabular-nums">Ordem {cat.sortOrder}</p>
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingId(cat.id);
                  setName(cat.name);
                  setDescription(cat.description);
                  setSortOrder(String(cat.sortOrder));
                }}
                className="rounded p-1.5 text-[#493326] hover:bg-[#E9DCC8]/50"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteCategory(cat.id)}
                className="rounded p-1.5 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface InventorySectionProps {
  products: Product[];
  movements: InventoryMovement[];
  onAdjustStock: (params: {
    product: Product;
    type: 'entrada' | 'saida' | 'ajuste';
    quantity: number;
    reason: string;
  }) => Promise<void>;
}

export const AdminInventorySection: React.FC<InventorySectionProps> = ({
  products,
  movements,
  onAdjustStock,
}) => {
  const [filter, setFilter] = useState<'all' | 'low' | 'empty' | 'top' | 'stagnant'>('all');
  const [search, setSearch] = useState('');
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustType, setAdjustType] = useState<'entrada' | 'saida' | 'ajuste'>('entrada');
  const [adjustQty, setAdjustQty] = useState('10');
  const [adjustReason, setAdjustReason] = useState('Reposição de estoque');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
    if (filter === 'low') list = list.filter((p) => p.stockAvailable > 0 && p.stockAvailable <= p.minStock);
    else if (filter === 'empty') list = list.filter((p) => p.stockAvailable <= 0);
    else if (filter === 'top') list = [...list].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
    else if (filter === 'stagnant') list = [...list].sort((a, b) => (a.salesCount || 0) - (b.salesCount || 0));
    return list;
  }, [products, search, filter]);

  const handleConfirmAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    await onAdjustStock({
      product: adjustTarget,
      type: adjustType,
      quantity: Math.max(0, Number(adjustQty) || 0),
      reason: adjustReason || 'Movimentação manual',
    });
    setAdjustTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold">Controle de Estoque</h2>
        <p className="text-xs text-[#493326]/80">
          Alertas automáticos, estoque reservado e histórico auditável de entradas e saídas.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all' as const, label: 'Todos' },
          { id: 'low' as const, label: 'Estoque baixo' },
          { id: 'empty' as const, label: 'Esgotados' },
          { id: 'top' as const, label: 'Mais vendidos' },
          { id: 'stagnant' as const, label: 'Menor giro' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
              filter === tab.id
                ? 'bg-[#2B1B14] text-[#F8F4EC]'
                : 'bg-white text-[#493326] border border-[#493326]/15'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar SKU ou produto..."
          className="ml-auto rounded-lg border border-[#493326]/20 bg-white px-3 py-1.5 text-xs"
        />
      </div>

      <div className="overflow-x-auto rounded-xl bg-white border border-[#493326]/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#493326]/10 bg-[#F8F4EC] text-xs uppercase text-[#493326]">
            <tr>
              <th className="px-4 py-3">Produto / SKU</th>
              <th className="px-4 py-3">Disponível</th>
              <th className="px-4 py-3">Reservado</th>
              <th className="px-4 py-3">Mínimo</th>
              <th className="px-4 py-3">Vendas</th>
              <th className="px-4 py-3">Situação</th>
              <th className="px-4 py-3 text-right">Movimentar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#493326]/10">
            {filtered.map((p) => {
              const statusText =
                p.stockAvailable <= 0
                  ? 'Esgotado'
                  : p.stockAvailable <= p.minStock
                  ? 'Estoque baixo'
                  : 'Normal';
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#2B1B14]">{p.name}</p>
                    <p className="font-mono text-xs text-[#493326]/70">{p.sku}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{p.stockAvailable}</td>
                  <td className="px-4 py-3 tabular-nums text-[#493326]">{p.stockReserved}</td>
                  <td className="px-4 py-3 tabular-nums text-[#493326]">{p.minStock}</td>
                  <td className="px-4 py-3 tabular-nums text-[#493326]">{p.salesCount || 0}</td>
                  <td className="px-4 py-3 text-xs font-medium">
                    <span
                      className={
                        p.stockAvailable <= 0
                          ? 'text-red-700'
                          : p.stockAvailable <= p.minStock
                          ? 'text-amber-800'
                          : 'text-emerald-800'
                      }
                    >
                      {statusText}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustTarget(p);
                        setAdjustQty('10');
                        setAdjustReason('Reposição de estoque');
                      }}
                      className="rounded-lg border border-[#493326]/20 px-3 py-1.5 text-xs font-medium hover:bg-[#E9DCC8]/40"
                    >
                      Ajustar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Movement History */}
      <div className="rounded-xl bg-white p-5 border border-[#493326]/10 space-y-3">
        <h3 className="font-display text-xl font-semibold">Histórico de movimentações</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#493326]/10 text-[#493326] uppercase">
              <tr>
                <th className="py-2 pr-4">Produto</th>
                <th className="py-2 pr-4">Tipo</th>
                <th className="py-2 pr-4">Qtd</th>
                <th className="py-2 pr-4">Saldo</th>
                <th className="py-2">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#493326]/10">
              {movements.slice(0, 25).map((m) => (
                <tr key={m.id}>
                  <td className="py-2 pr-4 font-medium text-[#2B1B14]">{m.productName}</td>
                  <td className="py-2 pr-4 uppercase">{m.type}</td>
                  <td className="py-2 pr-4 tabular-nums">{m.quantity}</td>
                  <td className="py-2 pr-4 tabular-nums">
                    {m.previousStock} → <strong>{m.newStock}</strong>
                  </td>
                  <td className="py-2 text-[#493326]">{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleConfirmAdjust}
            className="w-full max-w-md rounded-xl bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-2xl font-semibold">
              Movimentar estoque — {adjustTarget.name}
            </h3>
            <p className="text-xs text-[#493326]">
              Saldo atual: <strong className="tabular-nums">{adjustTarget.stockAvailable}</strong> unidades
            </p>
            <select
              value={adjustType}
              onChange={(e) => setAdjustType(e.target.value as 'entrada' | 'saida' | 'ajuste')}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            >
              <option value="entrada">Entrada (somar unidades)</option>
              <option value="saida">Saída manual (subtrair unidades)</option>
              <option value="ajuste">Ajuste direto (definir saldo exato)</option>
            </select>
            <input
              type="number"
              min="0"
              required
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
            />
            <input
              type="text"
              required
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="Motivo da movimentação"
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-lg border border-[#493326]/20 px-4 py-2 text-xs font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#2B1B14] px-5 py-2 text-xs font-medium text-[#F8F4EC]"
              >
                Registrar movimentação
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

interface PromotionsSectionProps {
  products: Product[];
  onQuickUpdateProduct: (product: Product, changes: Partial<Product>) => Promise<void>;
}

export const AdminPromotionsSection: React.FC<PromotionsSectionProps> = ({
  products,
  onQuickUpdateProduct,
}) => {
  const [promoEdits, setPromoEdits] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold">Promoções & Destaques</h2>
        <p className="text-xs text-[#493326]/80">
          Defina preços promocionais por tempo limitado e escolha quais produtos aparecem em destaque na página inicial.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white border border-[#493326]/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#493326]/10 bg-[#F8F4EC] text-xs uppercase text-[#493326]">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Preço normal</th>
              <th className="px-4 py-3">Preço promocional</th>
              <th className="px-4 py-3">Destaque</th>
              <th className="px-4 py-3 text-right">Salvar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#493326]/10">
            {products.map((p) => {
              const editVal =
                promoEdits[p.id] !== undefined
                  ? promoEdits[p.id]
                  : p.promoPrice
                  ? String(p.promoPrice)
                  : '';
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 tabular-nums">{formatBRL(p.price)}</td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Sem promoção"
                      value={editVal}
                      onChange={(e) => setPromoEdits((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      className="w-32 rounded-lg border border-[#493326]/20 px-2.5 py-1.5 text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onQuickUpdateProduct(p, { featured: !p.featured })}
                      className={`text-xs font-medium underline ${
                        p.featured ? 'text-[#C49A54]' : 'text-[#493326]/65'
                      }`}
                    >
                      {p.featured ? 'Em destaque' : 'Padrão'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        const num = Number(editVal);
                        onQuickUpdateProduct(p, {
                          promoPrice: editVal && Number.isFinite(num) && num > 0 ? num : null,
                        });
                      }}
                      className="rounded-lg bg-[#2B1B14] px-3 py-1.5 text-xs font-medium text-[#F8F4EC]"
                    >
                      Aplicar preço
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
