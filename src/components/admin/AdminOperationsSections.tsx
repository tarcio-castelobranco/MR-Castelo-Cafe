import React, { useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { compressImageFile, STUDIO_IMAGE_GALLERY } from '../../lib/imageUpload';
import { formatBRL } from '../../services/paymentService';
import type {
  Banner,
  Coupon,
  CouponType,
  DeliveryZone,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Profile,
  StoreSettings,
  UserRole,
} from '../../types/store';

const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'recebido', label: 'Recebido' },
  { value: 'aguardando_pagamento', label: 'Aguardando pagamento' },
  { value: 'pago', label: 'Pago' },
  { value: 'em_preparacao', label: 'Em preparação' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'pronto_retirada', label: 'Pronto para retirada' },
  { value: 'concluido', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' },
];

export const AdminOrdersSection: React.FC<{
  orders: Order[];
  onUpdateOrder: (params: {
    order: Order;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    trackingCode: string | null;
    note: string;
  }) => Promise<void>;
}> = ({ orders, onUpdateOrder }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('recebido');
  const [nextPayStatus, setNextPayStatus] = useState<PaymentStatus>('pending');
  const [trackingCode, setTrackingCode] = useState('');
  const [note, setNote] = useState('');

  const filtered = statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);

  const openModal = (order: Order) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setNextPayStatus(order.paymentStatus);
    setTrackingCode(order.trackingCode || '');
    setNote('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold">Pedidos ({orders.length})</h2>
        <p className="text-xs text-[#493326]/80">
          Consulte pagamentos, atualize status do envio e informe códigos de rastreio.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
            statusFilter === 'all' ? 'bg-[#2B1B14] text-[#F8F4EC]' : 'bg-white border border-[#493326]/15'
          }`}
        >
          Todos
        </button>
        {ORDER_STATUS_OPTIONS.map((st) => (
          <button
            key={st.value}
            type="button"
            onClick={() => setStatusFilter(st.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              statusFilter === st.value
                ? 'bg-[#2B1B14] text-[#F8F4EC]'
                : 'bg-white border border-[#493326]/15 text-[#493326]'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl bg-white border border-[#493326]/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#493326]/10 bg-[#F8F4EC] text-xs uppercase text-[#493326]">
            <tr>
              <th className="px-4 py-3">Pedido</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Pagamento</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3 text-right">Gerenciar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#493326]/10">
            {filtered.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">#{order.orderNumber}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{order.customerName}</p>
                  <p className="text-xs text-[#493326]/75">{order.customerEmail}</p>
                </td>
                <td className="px-4 py-3 text-xs uppercase">
                  {order.paymentMethod} · {order.paymentStatus}
                </td>
                <td className="px-4 py-3 text-xs font-medium">
                  {ORDER_STATUS_OPTIONS.find((s) => s.value === order.status)?.label || order.status}
                </td>
                <td className="px-4 py-3 font-semibold tabular-nums">{formatBRL(order.total)}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => openModal(order)}
                    className="rounded-lg border border-[#493326]/20 px-3 py-1.5 text-xs font-medium hover:bg-[#E9DCC8]/40"
                  >
                    Abrir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#493326]/10 pb-3">
              <div>
                <h3 className="font-display text-2xl font-semibold">
                  Pedido #{selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#493326]">
                  {selectedOrder.customerName} · {selectedOrder.customerEmail} · {selectedOrder.customerPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-xs underline text-[#493326]"
              >
                Fechar
              </button>
            </div>

            {selectedOrder.addressSnapshot && (
              <div className="rounded-lg bg-[#F8F4EC] p-3.5 text-xs text-[#493326]">
                <strong>Entrega:</strong> {selectedOrder.addressSnapshot.street},{' '}
                {selectedOrder.addressSnapshot.number} · {selectedOrder.addressSnapshot.neighborhood},{' '}
                {selectedOrder.addressSnapshot.city}/{selectedOrder.addressSnapshot.state} · CEP{' '}
                {selectedOrder.addressSnapshot.cep}
              </div>
            )}

            <div className="space-y-1.5 text-sm border-b border-[#493326]/10 pb-3">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.quantity}x {item.productName} ({item.variantLabel})
                  </span>
                  <span className="tabular-nums">{formatBRL(item.totalPrice)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold pt-2">
                <span>Total (frete {formatBRL(selectedOrder.shippingCost)})</span>
                <span className="tabular-nums">{formatBRL(selectedOrder.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#493326] mb-1">Status do pedido</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                >
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#493326] mb-1">Status do pagamento</label>
                <select
                  value={nextPayStatus}
                  onChange={(e) => setNextPayStatus(e.target.value as PaymentStatus)}
                  className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                >
                  <option value="pending">Pendente</option>
                  <option value="awaiting_payment">Aguardando pagamento</option>
                  <option value="paid">Pago</option>
                  <option value="failed">Falhou</option>
                  <option value="refunded">Estornado</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#493326] mb-1">Código de rastreio</label>
                <input
                  type="text"
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="Ex: BR123456789MG"
                  className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#493326] mb-1">Nota de atualização</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex: Pedido despachado via transportadora"
                  className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
              <div className="rounded-lg bg-[#F8F4EC] p-3 text-xs space-y-1 max-h-32 overflow-y-auto">
                <p className="font-semibold text-[#2B1B14]">Histórico:</p>
                {selectedOrder.statusHistory.map((h, idx) => (
                  <p key={idx} className="text-[#493326]">
                    {new Date(h.at).toLocaleString('pt-BR')} · <strong>{h.status}</strong> — {h.note}
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg border border-[#493326]/20 px-4 py-2 text-xs font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateOrder({
                    order: selectedOrder,
                    status: nextStatus,
                    paymentStatus: nextPayStatus,
                    trackingCode: trackingCode.trim() || null,
                    note,
                  });
                  setSelectedOrder(null);
                }}
                className="rounded-lg bg-[#2B1B14] px-5 py-2 text-xs font-medium text-[#F8F4EC]"
              >
                Salvar atualização
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminCustomersSection: React.FC<{
  profiles: Profile[];
  roles: UserRole[];
  orders: Order[];
  onSetRole: (uid: string, email: string, role: 'admin' | 'customer') => Promise<void>;
}> = ({ profiles, roles, orders, onSetRole }) => {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold">Clientes ({profiles.length})</h2>
        <p className="text-xs text-[#493326]/80">
          Base de clientes cadastrados e controle de permissões administrativas.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white border border-[#493326]/10">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#493326]/10 bg-[#F8F4EC] text-xs uppercase text-[#493326]">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Telefone</th>
              <th className="px-4 py-3">Pedidos</th>
              <th className="px-4 py-3">Total gasto</th>
              <th className="px-4 py-3">Perfil</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#493326]/10">
            {profiles.map((prof) => {
              const custOrders = orders.filter((o) => o.userId === prof.uid && o.status !== 'cancelado');
              const spent = custOrders.reduce((s, o) => s + o.total, 0);
              const roleEntry = roles.find((r) => r.uid === prof.uid);
              const currentRole =
                prof.email.toLowerCase() === 'tarciocastelo@gmail.com'
                  ? 'admin'
                  : roleEntry?.role || 'customer';

              return (
                <tr key={prof.uid}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{prof.displayName}</p>
                    <p className="text-xs text-[#493326]/75">{prof.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{prof.phone || '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{custOrders.length}</td>
                  <td className="px-4 py-3 tabular-nums font-medium">{formatBRL(spent)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={currentRole}
                      disabled={prof.email.toLowerCase() === 'tarciocastelo@gmail.com'}
                      onChange={(e) =>
                        onSetRole(prof.uid, prof.email, e.target.value as 'admin' | 'customer')
                      }
                      className="rounded border border-[#493326]/20 px-2.5 py-1 text-xs"
                    >
                      <option value="customer">Cliente</option>
                      <option value="admin">Administrador</option>
                    </select>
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

export const AdminCouponsSection: React.FC<{
  coupons: Coupon[];
  onSaveCoupon: (coupon: Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDeleteCoupon: (id: string) => Promise<void>;
}> = ({ coupons, onSaveCoupon, onDeleteCoupon }) => {
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>('percent');
  const [value, setValue] = useState('10');
  const [minOrderValue, setMinOrderValue] = useState('');
  const [minQuantity, setMinQuantity] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    await onSaveCoupon({
      code: code.trim().toUpperCase(),
      type,
      value: Number(value) || 0,
      minOrderValue: minOrderValue ? Number(minOrderValue) : null,
      minQuantity: minQuantity ? Number(minQuantity) : null,
      maxUses: null,
      usedCount: 0,
      startsAt: startsAt || null,
      endsAt: endsAt || null,
      active: true,
      description: description.trim(),
    });
    setCode('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold">Cupons de Desconto</h2>
        <p className="text-xs text-[#493326]/80">
          Crie cupons percentuais, valor fixo, frete grátis ou desconto por quantidade com datas de vigência.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl bg-white p-5 border border-[#493326]/10 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <input
          type="text"
          required
          placeholder="Código (ex: CAFE15)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm font-mono uppercase"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as CouponType)}
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
        >
          <option value="percent">Percentual (%)</option>
          <option value="fixed">Valor fixo (R$)</option>
          <option value="free_shipping">Frete grátis</option>
          <option value="quantity_discount">Desconto por quantidade (%)</option>
        </select>
        <input
          type="number"
          step="0.01"
          placeholder="Valor / %"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
        />
        <input
          type="number"
          step="0.01"
          placeholder="Pedido mínimo (R$)"
          value={minOrderValue}
          onChange={(e) => setMinOrderValue(e.target.value)}
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
        />
        <input
          type="number"
          placeholder="Qtd mínima de itens"
          value={minQuantity}
          onChange={(e) => setMinQuantity(e.target.value)}
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
        />
        <input
          type="date"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          aria-label="Data de início"
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={endsAt}
          onChange={(e) => setEndsAt(e.target.value)}
          aria-label="Data de término"
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Descrição da oferta"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="sm:col-span-4 rounded-lg bg-[#2B1B14] py-2.5 text-xs font-medium text-[#F8F4EC]"
        >
          Criar cupom
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {coupons.map((c) => (
          <div key={c.id} className="rounded-xl bg-white p-4 border border-[#493326]/10 flex justify-between gap-3">
            <div>
              <p className="font-mono text-sm font-semibold text-[#2B1B14]">{c.code}</p>
              <p className="text-xs text-[#493326] mt-0.5">{c.description || c.type}</p>
              <p className="text-xs text-[#493326]/75 mt-1 tabular-nums">
                Usos: {c.usedCount} · {c.active ? 'Ativo' : 'Inativo'}
              </p>
            </div>
            <div className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => onSaveCoupon({ ...c, active: !c.active }, c.id)}
                className="text-xs underline text-[#493326]"
              >
                {c.active ? 'Desativar' : 'Ativar'}
              </button>
              <button
                type="button"
                onClick={() => onDeleteCoupon(c.id)}
                className="text-red-700 p-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminBannersSection: React.FC<{
  banners: Banner[];
  onSaveBanner: (banner: Omit<Banner, 'id' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
}> = ({ banners, onSaveBanner, onDeleteBanner }) => {
  const hero = banners.find((b) => b.placement === 'hero') || banners[0];
  const [title, setTitle] = useState(hero?.title || 'O verdadeiro sabor de Minas.');
  const [subtitle, setSubtitle] = useState(
    hero?.subtitle || 'Cafés selecionados para transformar seus momentos.'
  );
  const [ctaText, setCtaText] = useState(hero?.ctaText || 'Conheça nossos cafés');
  const [imageUrl, setImageUrl] = useState(
    hero?.imageUrl || STUDIO_IMAGE_GALLERY[0].url
  );
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveBanner(
      {
        title,
        subtitle,
        ctaText,
        ctaLink: '#catalogo',
        imageUrl,
        placement: 'hero',
        active: true,
        sortOrder: 1,
      },
      hero?.id || 'hero-principal'
    );
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold">Banners da Página Inicial</h2>
        <p className="text-xs text-[#493326]/80">
          Altere fotografia, título, subtítulo e botão do banner principal diretamente aqui.
        </p>
      </div>

      <form onSubmit={handleSaveHero} className="rounded-xl bg-white p-6 border border-[#493326]/10 space-y-4">
        <h3 className="font-display text-xl font-semibold">Banner Principal (Hero)</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Título</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Texto do botão</label>
            <input
              type="text"
              required
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#493326] mb-1">Subtítulo</label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-xs font-medium text-[#493326]">Imagem do banner</label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 rounded-lg border border-[#493326]/20 px-3 py-2 text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2B1B14] px-3 py-2 text-xs font-medium text-[#F8F4EC]">
                <Upload className="h-3.5 w-3.5 text-[#C49A54]" />
                <span>Enviar foto</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const compressed = await compressImageFile(file, 1200, 0.8);
                      setImageUrl(compressed);
                    }
                  }}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {STUDIO_IMAGE_GALLERY.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => setImageUrl(item.url)}
                  className="h-12 w-20 overflow-hidden rounded border border-[#493326]/20 hover:border-[#C49A54]"
                >
                  <img src={item.url} alt={item.label} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-[#2B1B14] px-5 py-2.5 text-xs font-medium text-[#F8F4EC]"
          >
            Salvar banner principal
          </button>
          {savedMsg && <span className="text-xs text-emerald-800">Banner atualizado na loja.</span>}
        </div>
      </form>

      {banners.length > 1 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Outros banners cadastrados</h3>
          {banners
            .filter((b) => b.id !== hero?.id)
            .map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-lg bg-white p-3 border border-[#493326]/10 text-sm">
                <span>{b.title}</span>
                <button
                  type="button"
                  onClick={() => onDeleteBanner(b.id)}
                  className="text-red-700 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export const AdminReportsSection: React.FC<{
  orders: Order[];
  products: Product[];
}> = ({ orders, products }) => {
  const validOrders = orders.filter((o) => o.status !== 'cancelado');
  const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
  const avgTicket = validOrders.length ? totalRevenue / validOrders.length : 0;
  const inventoryValue = products.reduce(
    (s, p) => s + (p.promoPrice && p.promoPrice > 0 ? p.promoPrice : p.price) * p.stockAvailable,
    0
  );

  const handleExportCsv = () => {
    const header = ['Pedido', 'Cliente', 'Email', 'Entrega', 'Pagamento', 'StatusPagamento', 'StatusPedido', 'Total'];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.customerName,
      o.customerEmail,
      o.deliveryMethod,
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      o.total.toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedidos-mr-castelo-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Relatórios Financeiros e de Estoque</h2>
          <p className="text-xs text-[#493326]/80">
            Consolidado em tempo real de pedidos, ticket médio e valor do estoque.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2B1B14] px-4 py-2.5 text-xs font-medium text-[#F8F4EC]"
        >
          <Download className="h-4 w-4 text-[#C49A54]" />
          Exportar Pedidos (CSV)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
          <p className="text-xs text-[#493326]/75">Faturamento acumulado</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatBRL(totalRevenue)}</p>
        </div>
        <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
          <p className="text-xs text-[#493326]/75">Ticket médio</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatBRL(avgTicket)}</p>
        </div>
        <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
          <p className="text-xs text-[#493326]/75">Valor potencial em estoque</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatBRL(inventoryValue)}</p>
        </div>
      </div>
    </div>
  );
};

export const AdminSettingsSection: React.FC<{
  settings: StoreSettings;
  zones: DeliveryZone[];
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onSaveZone: (zone: Omit<DeliveryZone, 'id' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDeleteZone: (id: string) => Promise<void>;
  onSeedDemo: () => Promise<void>;
}> = ({ settings, zones, onSaveSettings, onSaveZone, onDeleteZone, onSeedDemo }) => {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [newZone, setNewZone] = useState({
    name: '',
    regionLabel: '',
    cepPrefixStart: '30000',
    cepPrefixEnd: '34999',
    fee: '19.90',
    freeAbove: '199',
    estimatedDays: '3',
    minOrderValue: '35',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZone.name.trim()) return;
    await onSaveZone({
      name: newZone.name.trim(),
      regionLabel: newZone.regionLabel.trim(),
      cepPrefixStart: newZone.cepPrefixStart,
      cepPrefixEnd: newZone.cepPrefixEnd,
      fee: Number(newZone.fee) || 0,
      freeAbove: newZone.freeAbove ? Number(newZone.freeAbove) : null,
      estimatedDays: Number(newZone.estimatedDays) || 1,
      minOrderValue: newZone.minOrderValue ? Number(newZone.minOrderValue) : null,
      active: true,
    });
    setNewZone({ ...newZone, name: '', regionLabel: '' });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Conteúdo da Marca, Entrega & Configurações</h2>
          <p className="text-xs text-[#493326]/80">
            Edite textos sobre Minas Gerais, contatos, regras de frete, retirada e chave Pix sem código.
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={async () => {
            setSeeding(true);
            try {
              await onSeedDemo();
            } finally {
              setSeeding(false);
            }
          }}
          className="rounded-lg border border-[#C49A54] bg-white px-4 py-2 text-xs font-semibold text-[#2B1B14] hover:bg-[#E9DCC8]/40"
        >
          {seeding ? 'Publicando...' : 'Publicar catálogo inicial de demonstração'}
        </button>
      </div>

      <form onSubmit={handleSave} className="rounded-xl bg-white p-6 border border-[#493326]/10 space-y-5">
        <h3 className="font-display text-xl font-semibold">Identidade e Conteúdo</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Nome da marca</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Slogan principal</label>
            <input
              type="text"
              value={form.slogan}
              onChange={(e) => setForm({ ...form, slogan: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#493326] mb-1">URL ou Upload de Logo</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="Deixe vazio para exibir apenas o wordmark elegante"
                className="flex-1 rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2B1B14] px-3 py-2 text-xs text-[#F8F4EC]">
                <Upload className="h-3.5 w-3.5 text-[#C49A54]" />
                <span>Logo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const dataUrl = await compressImageFile(f, 300, 0.85);
                      setForm({ ...form, logoUrl: dataUrl });
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#493326] mb-1">Título — Origem do café</label>
            <input
              type="text"
              value={form.originTitle}
              onChange={(e) => setForm({ ...form, originTitle: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#493326] mb-1">Texto — Origem em Minas Gerais</label>
            <textarea
              rows={3}
              value={form.originText}
              onChange={(e) => setForm({ ...form, originText: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#493326] mb-1">Texto — Tradição cafeeira mineira</label>
            <textarea
              rows={3}
              value={form.traditionText}
              onChange={(e) => setForm({ ...form, traditionText: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <h3 className="font-display text-xl font-semibold pt-4 border-t border-[#493326]/10">
          Contatos, Retirada, Pagamentos & Regras Gerais
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">E-mail de contato</label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Telefone</label>
            <input
              type="text"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Instagram URL</label>
            <input
              type="text"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#493326] mb-1">Endereço para retirada no local</label>
            <input
              type="text"
              value={form.pickupAddress}
              onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Horário de retirada</label>
            <input
              type="text"
              value={form.pickupHours}
              onChange={(e) => setForm({ ...form, pickupHours: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Chave Pix (CPF/CNPJ/Email/Aleatória)</label>
            <input
              type="text"
              value={form.pixKey}
              onChange={(e) => setForm({ ...form, pixKey: e.target.value })}
              placeholder="Necessária para gerar QR Code Pix"
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Nome recebedor Pix</label>
            <input
              type="text"
              value={form.pixMerchantName}
              onChange={(e) => setForm({ ...form, pixMerchantName: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Cidade Pix</label>
            <input
              type="text"
              value={form.pixCity}
              onChange={(e) => setForm({ ...form, pixCity: e.target.value })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Taxa padrão de entrega (R$)</label>
            <input
              type="number"
              step="0.01"
              value={form.defaultShippingFee}
              onChange={(e) => setForm({ ...form, defaultShippingFee: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Frete grátis acima de (R$)</label>
            <input
              type="number"
              step="0.01"
              value={form.freeShippingThreshold}
              onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Pedido mínimo (R$)</label>
            <input
              type="number"
              step="0.01"
              value={form.minOrderValue}
              onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#493326] mb-1">Política de baixa no estoque</label>
            <select
              value={form.stockDeductionPolicy}
              onChange={(e) =>
                setForm({ ...form, stockDeductionPolicy: e.target.value as 'on_order' | 'on_payment' })
              }
              className="w-full rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
            >
              <option value="on_order">Baixar disponível ao criar pedido</option>
              <option value="on_payment">Reservar até confirmação do pagamento</option>
            </select>
          </div>
          <div className="flex items-center pt-5">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowCashOnPickup}
                onChange={(e) => setForm({ ...form, allowCashOnPickup: e.target.checked })}
                className="accent-[#2B1B14] h-4 w-4"
              />
              <span>Aceitar dinheiro na retirada</span>
            </label>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="rounded-lg bg-[#2B1B14] px-6 py-2.5 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326]"
          >
            Salvar configurações
          </button>
          {saved && <span className="text-xs text-emerald-800">Configurações salvas na loja.</span>}
        </div>
      </form>

      {/* Delivery Zones by CEP */}
      <div className="rounded-xl bg-white p-6 border border-[#493326]/10 space-y-4">
        <h3 className="font-display text-xl font-semibold">Zonas de Entrega e CEPs Atendidos</h3>
        <form onSubmit={handleAddZone} className="grid grid-cols-1 gap-3 sm:grid-cols-6 items-end bg-[#F8F4EC] p-4 rounded-lg">
          <input
            type="text"
            required
            placeholder="Nome da região"
            value={newZone.name}
            onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
            className="sm:col-span-2 rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            placeholder="CEP início (5 díg.)"
            maxLength={5}
            value={newZone.cepPrefixStart}
            onChange={(e) => setNewZone({ ...newZone, cepPrefixStart: e.target.value })}
            className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-xs tabular-nums"
          />
          <input
            type="text"
            required
            placeholder="CEP fim (5 díg.)"
            maxLength={5}
            value={newZone.cepPrefixEnd}
            onChange={(e) => setNewZone({ ...newZone, cepPrefixEnd: e.target.value })}
            className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-xs tabular-nums"
          />
          <input
            type="number"
            step="0.01"
            placeholder="Taxa R$"
            value={newZone.fee}
            onChange={(e) => setNewZone({ ...newZone, fee: e.target.value })}
            className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-xs tabular-nums"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2B1B14] px-3 py-2 text-xs font-medium text-[#F8F4EC]"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar
          </button>
        </form>

        <div className="space-y-2">
          {zones.map((z) => (
            <div key={z.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#493326]/10 px-4 py-3 text-xs">
              <div>
                <p className="font-semibold text-sm text-[#2B1B14]">{z.name}</p>
                <p className="text-[#493326]">
                  CEP {z.cepPrefixStart} até {z.cepPrefixEnd} · Taxa {formatBRL(z.fee)} · Prazo {z.estimatedDays}d
                  {z.freeAbove ? ` · Grátis acima de ${formatBRL(z.freeAbove)}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteZone(z.id)}
                className="text-red-700 p-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
