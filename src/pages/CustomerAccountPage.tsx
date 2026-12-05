import React, { useEffect, useState } from 'react';
import { ArrowLeft, Copy, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatBRL, formatCep } from '../services/paymentService';
import {
  cancelCustomerOrder,
  deleteAddress,
  getCustomerOrders,
  getUserAddresses,
  saveAddress,
  upsertProfile,
} from '../services/storeService';
import type { Address, Order, OrderStatus } from '../types/store';

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  recebido: 'Recebido',
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  em_preparacao: 'Em preparação',
  enviado: 'Enviado',
  pronto_retirada: 'Pronto para retirada',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

interface CustomerAccountPageProps {
  onBack: () => void;
  onGoAdmin: () => void;
  onOpenAdminLogin?: () => void;
}

export const CustomerAccountPage: React.FC<CustomerAccountPageProps> = ({
  onBack,
  onGoAdmin,
  onOpenAdminLogin,
}) => {
  const { user, profile, isAdmin, signInWithGoogle, signOutUser, signingIn, refreshProfile } = useAuth();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [documentNum, setDocumentNum] = useState(profile?.document || '');
  const [profileSaved, setProfileSaved] = useState(false);

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Casa',
    recipientName: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: 'MG',
  });

  const loadAccountData = async (uid: string) => {
    setLoading(true);
    try {
      const [ordList, addrList] = await Promise.all([
        getCustomerOrders(uid),
        getUserAddresses(uid),
      ]);
      setOrders(ordList);
      setAddresses(addrList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setDocumentNum(profile.document || '');
      setAddrForm((prev) => ({ ...prev, recipientName: prev.recipientName || profile.displayName || '' }));
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      loadAccountData(user.uid);
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await upsertProfile({
      uid: user.uid,
      displayName,
      email: user.email || '',
      phone,
      document: documentNum,
    });
    await refreshProfile();
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await saveAddress(user.uid, {
      ...addrForm,
      cep: formatCep(addrForm.cep),
      isDefault: addresses.length === 0,
    });
    setShowAddrForm(false);
    await loadAccountData(user.uid);
  };

  const handleCancelOrder = async (order: Order) => {
    await cancelCustomerOrder(order);
    if (user) await loadAccountData(user.uid);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8F4EC] py-12 px-4">
        <div className="mx-auto max-w-lg rounded-xl bg-white p-8 border border-[#493326]/10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-[#493326] hover:text-[#2B1B14] mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar à loja
          </button>
          <h1 className="font-display text-3xl font-semibold text-[#2B1B14]">
            Acesse sua conta
          </h1>
          <p className="mt-2 text-sm text-[#493326]">
            Entre com sua conta Google para acompanhar pedidos, gerenciar endereços de entrega ou acessar o painel administrativo (quando autorizado).
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={signInWithGoogle}
            className="mt-6 w-full rounded-lg bg-[#2B1B14] py-3 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326]"
          >
            {signingIn ? 'Conectando...' : 'Entrar com Google'}
          </button>
          {onOpenAdminLogin && (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="mt-3 w-full rounded-lg border border-[#493326]/20 py-2.5 text-xs font-medium text-[#493326] hover:bg-[#E9DCC8]/35 transition-colors"
            >
              Acesso exclusivo para Administradores
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F4EC] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#493326]/10">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm text-[#493326] hover:text-[#2B1B14] mb-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar à loja
            </button>
            <h1 className="font-display text-3xl font-semibold text-[#2B1B14]">
              Olá, {profile?.displayName || user.displayName}
            </h1>
            <p className="text-xs text-[#493326]/80">{user.email}</p>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin ? (
              <button
                type="button"
                onClick={onGoAdmin}
                className="rounded-lg bg-[#C49A54] px-4 py-2 text-xs font-semibold text-[#2B1B14] hover:bg-[#d2aa65]"
              >
                Abrir Painel Administrativo
              </button>
            ) : (
              onOpenAdminLogin && (
                <button
                  type="button"
                  onClick={onOpenAdminLogin}
                  className="rounded-lg border border-[#493326]/20 bg-white px-4 py-2 text-xs font-medium text-[#493326] hover:bg-[#E9DCC8]/40"
                >
                  Acesso Admin
                </button>
              )
            )}
            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#493326]/20 bg-white px-4 py-2 text-xs font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Account Tabs */}
        <div className="mt-6 flex gap-2 border-b border-[#493326]/10 pb-3">
          {[
            { id: 'orders' as const, label: 'Meus Pedidos', icon: Package },
            { id: 'addresses' as const, label: 'Endereços', icon: MapPin },
            { id: 'profile' as const, label: 'Meus Dados', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                  tab === item.id
                    ? 'bg-[#2B1B14] text-[#F8F4EC]'
                    : 'bg-white text-[#493326] border border-[#493326]/15 hover:bg-[#E9DCC8]/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'orders' && (
          <div className="mt-6 space-y-4">
            {loading ? (
              <p className="text-sm text-[#493326]">Carregando seus pedidos...</p>
            ) : orders.length === 0 ? (
              <div className="rounded-xl bg-white p-10 text-center border border-[#493326]/10">
                <p className="font-display text-2xl font-semibold">Nenhum pedido realizado ainda</p>
                <button
                  type="button"
                  onClick={onBack}
                  className="mt-4 rounded-lg bg-[#2B1B14] px-5 py-2.5 text-sm font-medium text-[#F8F4EC]"
                >
                  Explorar catálogo
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl bg-white p-6 border border-[#493326]/10 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#493326]/10">
                    <div>
                      <p className="text-sm font-semibold text-[#2B1B14]">
                        Pedido #{order.orderNumber}
                      </p>
                      <p className="text-xs text-[#493326]/75">
                        {order.deliveryMethod === 'pickup' ? 'Retirada no local' : 'Entrega em domicílio'} ·{' '}
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-semibold tabular-nums">{formatBRL(order.total)}</p>
                      <p className="text-xs text-[#493326]/75 uppercase">{order.paymentMethod}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-[#493326]">
                        <span>
                          {item.quantity}x {item.productName} ({item.variantLabel})
                        </span>
                        <span className="tabular-nums">{formatBRL(item.totalPrice)}</span>
                      </div>
                    ))}
                  </div>

                  {order.trackingCode && (
                    <p className="text-xs text-[#2B1B14] bg-[#F8F4EC] px-3 py-2 rounded-lg">
                      Código de rastreio: <strong className="font-mono">{order.trackingCode}</strong>
                    </p>
                  )}

                  {order.pixCopyPaste && order.paymentStatus !== 'paid' && order.status !== 'cancelado' && (
                    <div className="flex flex-wrap items-center gap-2 bg-[#F8F4EC] p-3 rounded-lg">
                      <span className="text-xs font-medium text-[#2B1B14]">Pix Copia e Cola:</span>
                      <code className="flex-1 truncate font-mono text-xs text-[#493326]">
                        {order.pixCopyPaste}
                      </code>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(order.pixCopyPaste!)}
                        className="inline-flex items-center gap-1 rounded bg-[#2B1B14] px-3 py-1.5 text-xs text-[#F8F4EC]"
                      >
                        <Copy className="h-3 w-3" />
                        Copiar
                      </button>
                    </div>
                  )}

                  {(order.status === 'recebido' || order.status === 'aguardando_pagamento') && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(order)}
                        className="text-xs font-medium text-red-700 hover:underline"
                      >
                        Cancelar pedido
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowAddrForm((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2B1B14] px-4 py-2.5 text-xs font-medium text-[#F8F4EC]"
            >
              <Plus className="h-4 w-4 text-[#C49A54]" />
              {showAddrForm ? 'Cancelar' : 'Adicionar endereço'}
            </button>

            {showAddrForm && (
              <form onSubmit={handleCreateAddress} className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl bg-white p-6 border border-[#493326]/10">
                <input
                  type="text"
                  placeholder="Identificação (ex: Casa, Trabalho)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Nome do destinatário"
                  value={addrForm.recipientName}
                  onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                  className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="CEP"
                  maxLength={9}
                  value={formatCep(addrForm.cep)}
                  onChange={(e) => setAddrForm({ ...addrForm, cep: e.target.value })}
                  className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm tabular-nums"
                />
                <input
                  type="text"
                  required
                  placeholder="Rua"
                  value={addrForm.street}
                  onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                  className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Número"
                  value={addrForm.number}
                  onChange={(e) => setAddrForm({ ...addrForm, number: e.target.value })}
                  className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Complemento"
                  value={addrForm.complement}
                  onChange={(e) => setAddrForm({ ...addrForm, complement: e.target.value })}
                  className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Bairro"
                  value={addrForm.neighborhood}
                  onChange={(e) => setAddrForm({ ...addrForm, neighborhood: e.target.value })}
                  className="rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Cidade"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="flex-1 rounded-lg border border-[#493326]/20 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    maxLength={2}
                    placeholder="UF"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value.toUpperCase() })}
                    className="w-16 rounded-lg border border-[#493326]/20 px-3 py-2 text-sm uppercase"
                  />
                </div>
                <button
                  type="submit"
                  className="sm:col-span-2 rounded-lg bg-[#2B1B14] py-2.5 text-sm font-medium text-[#F8F4EC]"
                >
                  Salvar endereço
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-xl bg-white p-5 border border-[#493326]/10 flex justify-between gap-3"
                >
                  <div className="text-sm">
                    <p className="font-semibold text-[#2B1B14]">{addr.label || 'Endereço'}</p>
                    <p className="text-xs text-[#493326] mt-1">{addr.recipientName}</p>
                    <p className="text-xs text-[#493326]">
                      {addr.street}, {addr.number} · {addr.neighborhood}
                    </p>
                    <p className="text-xs text-[#493326]">
                      {addr.city}/{addr.state} · CEP {addr.cep}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAddress(addr.id);
                      await loadAccountData(user.uid);
                    }}
                    aria-label="Excluir endereço"
                    className="text-[#493326]/60 hover:text-red-700 self-start p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 max-w-lg rounded-xl bg-white p-6 border border-[#493326]/10 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">Nome completo</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">Telefone / WhatsApp</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#493326] mb-1">CPF / CNPJ (opcional)</label>
              <input
                type="text"
                value={documentNum}
                onChange={(e) => setDocumentNum(e.target.value)}
                className="w-full rounded-lg border border-[#493326]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#2B1B14] px-6 py-2.5 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326]"
            >
              Salvar dados
            </button>
            {profileSaved && <p className="text-xs text-emerald-800">Dados atualizados com sucesso.</p>}
          </form>
        )}
      </div>
    </div>
  );
};
