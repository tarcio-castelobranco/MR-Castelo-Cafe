import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import {
  calculateShipping,
  createCardPaymentIntent,
  formatBRL,
  formatCep,
  generatePixCharge,
  type PixChargeResponse,
} from '../services/paymentService';
import {
  attachPixToOrder,
  createOrderAtomic,
  getUserAddresses,
  saveAddress,
} from '../services/storeService';
import type {
  Address,
  DeliveryMethod,
  DeliveryZone,
  PaymentMethod,
  StoreSettings,
} from '../types/store';

interface CheckoutPageProps {
  settings: StoreSettings;
  zones: DeliveryZone[];
  onBack: () => void;
  onOrderComplete: () => void;
  onCatalogRefresh: () => Promise<void>;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  settings,
  zones,
  onBack,
  onOrderComplete,
  onCatalogRefresh,
}) => {
  const { user, profile, signInWithGoogle, signingIn } = useAuth();
  const {
    items,
    subtotal,
    discountAmount,
    appliedCoupon,
    freeShippingFromCoupon,
    clearCart,
  } = useCart();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [notes, setNotes] = useState('');

  const [newAddr, setNewAddr] = useState({
    label: 'Casa',
    recipientName: profile?.displayName || '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: 'MG',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderId: string;
    orderNumber: string;
    total: number;
    paymentMethod: PaymentMethod;
    pixData?: PixChargeResponse | null;
    pixError?: string | null;
    cardNote?: string | null;
  } | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => {
    if (profile?.phone && !customerPhone) setCustomerPhone(profile.phone);
    if (profile?.displayName && !newAddr.recipientName) {
      setNewAddr((prev) => ({ ...prev, recipientName: profile.displayName }));
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    getUserAddresses(user.uid)
      .then((list) => {
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def.id);
          setShowNewAddress(false);
        } else {
          setShowNewAddress(true);
        }
      })
      .catch(() => {
        setShowNewAddress(true);
      });
  }, [user]);

  const activeAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) || null,
    [addresses, selectedAddressId]
  );

  const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
  const effectiveCep = showNewAddress ? newAddr.cep : activeAddress?.cep || '';

  const shippingInfo = useMemo(
    () =>
      calculateShipping({
        deliveryMethod,
        cep: effectiveCep,
        subtotalAfterDiscount,
        zones,
        settings,
        freeShippingCoupon: freeShippingFromCoupon,
      }),
    [deliveryMethod, effectiveCep, subtotalAfterDiscount, zones, settings, freeShippingFromCoupon]
  );

  const finalTotal = Number((subtotalAfterDiscount + shippingInfo.shippingCost).toFixed(2));
  const belowMinOrder = shippingInfo.minOrderRequired > 0 && subtotal < shippingInfo.minOrderRequired;

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    try {
      const id = await saveAddress(user.uid, {
        ...newAddr,
        cep: formatCep(newAddr.cep),
        isDefault: addresses.length === 0,
      });
      const updated = await getUserAddresses(user.uid);
      setAddresses(updated);
      setSelectedAddressId(id);
      setShowNewAddress(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar endereço.');
    }
  };

  const handleFinishOrder = async () => {
    if (!user) return;
    if (items.length === 0) return;
    if (belowMinOrder) {
      setErrorMsg(`O valor mínimo do pedido para esta região é ${formatBRL(shippingInfo.minOrderRequired)}.`);
      return;
    }

    let addressSnapshot: Partial<Address> | null = null;
    if (deliveryMethod === 'delivery') {
      if (showNewAddress) {
        if (!newAddr.cep || !newAddr.street || !newAddr.number || !newAddr.city || !newAddr.recipientName) {
          setErrorMsg('Preencha e salve o endereço de entrega completo antes de concluir.');
          return;
        }
        try {
          const savedId = await saveAddress(user.uid, {
            ...newAddr,
            cep: formatCep(newAddr.cep),
            isDefault: addresses.length === 0,
          });
          addressSnapshot = { ...newAddr, id: savedId };
        } catch {
          setErrorMsg('Não foi possível salvar o endereço informado.');
          return;
        }
      } else if (activeAddress) {
        addressSnapshot = {
          recipientName: activeAddress.recipientName,
          cep: activeAddress.cep,
          street: activeAddress.street,
          number: activeAddress.number,
          complement: activeAddress.complement,
          neighborhood: activeAddress.neighborhood,
          city: activeAddress.city,
          state: activeAddress.state,
        };
      } else {
        setErrorMsg('Selecione ou cadastre um endereço para entrega.');
        return;
      }
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const { orderId, orderNumber } = await createOrderAtomic({
        uid: user.uid,
        customerName: profile?.displayName || user.displayName || 'Cliente',
        customerEmail: user.email || '',
        customerPhone,
        deliveryMethod,
        addressSnapshot,
        items,
        subtotal,
        discount: discountAmount,
        shippingCost: shippingInfo.shippingCost,
        total: finalTotal,
        coupon: appliedCoupon,
        paymentMethod,
        notes,
        stockDeductionPolicy: settings.stockDeductionPolicy || 'on_order',
      });

      let pixData: PixChargeResponse | null = null;
      let pixError: string | null = null;
      let cardNote: string | null = null;

      if (paymentMethod === 'pix') {
        try {
          pixData = await generatePixCharge({
            orderId,
            orderNumber,
            amount: finalTotal,
            customerEmail: user.email || '',
            customerName: profile?.displayName || user.displayName || 'Cliente',
            pixKey: settings.pixKey,
            merchantName: settings.pixMerchantName,
            merchantCity: settings.pixCity,
          });
          await attachPixToOrder(orderId, pixData.copyPaste, pixData.txid);
        } catch (pixErr) {
          pixError =
            pixErr instanceof Error
              ? pixErr.message
              : 'Chave Pix não configurada. O pedido foi registrado como aguardando pagamento.';
        }
      } else if (paymentMethod === 'credit_card' || paymentMethod === 'debit_card') {
        try {
          const cardRes = await createCardPaymentIntent({
            orderId,
            amount: finalTotal,
            method: paymentMethod,
          });
          cardNote = cardRes.message || 'Pedido registrado como aguardando confirmação do pagamento.';
        } catch {
          cardNote = 'Pedido registrado como aguardando confirmação de pagamento.';
        }
      }

      clearCart();
      await onCatalogRefresh();
      setConfirmedOrder({
        orderId,
        orderNumber,
        total: finalTotal,
        paymentMethod,
        pixData,
        pixError,
        cardNote,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível finalizar o pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="min-h-screen bg-[#F8F4EC] py-12 px-4">
        <div className="mx-auto max-w-2xl rounded-xl bg-white p-6 sm:p-10 border border-[#493326]/10 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-800">
            <CheckCircle2 className="h-7 w-7 shrink-0" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#493326]">
                Pedido registrado com segurança
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#2B1B14]">
                Pedido #{confirmedOrder.orderNumber}
              </h1>
            </div>
          </div>

          <div className="mt-6 rounded-lg bg-[#F8F4EC] p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>Valor total do pedido</span>
            <strong className="text-lg tabular-nums">{formatBRL(confirmedOrder.total)}</strong>
          </div>

          {confirmedOrder.paymentMethod === 'pix' && (
            <div className="mt-6 rounded-xl border border-[#C49A54]/40 bg-[#F8F4EC]/50 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2B1B14]">
                <QrCode className="h-4 w-4 text-[#C49A54]" />
                <span>Pagamento via Pix (Aguardando confirmação)</span>
              </div>

              {confirmedOrder.pixData ? (
                <div className="mt-4 flex flex-col items-center gap-4 text-center">
                  <img
                    src={confirmedOrder.pixData.qrCodeDataUrl}
                    alt="QR Code Pix"
                    className="h-52 w-52 rounded-lg border border-[#493326]/15 bg-white p-2"
                  />
                  <div className="w-full space-y-2 text-left">
                    <label className="block text-xs font-medium text-[#493326]">
                      Código Pix Copia e Cola
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={confirmedOrder.pixData.copyPaste}
                        className="flex-1 rounded-lg border border-[#493326]/20 bg-white px-3 py-2 font-mono text-xs text-[#2B1B14]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(confirmedOrder.pixData!.copyPaste);
                          setCopiedPix(true);
                          setTimeout(() => setCopiedPix(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B1B14] px-4 py-2 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326] whitespace-nowrap"
                      >
                        <Copy className="h-3.5 w-3.5 text-[#C49A54]" />
                        {copiedPix ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#493326]">
                    Após o pagamento, a confirmação ocorre via webhook do gateway ou validação administrativa no pedido.
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#493326]">
                  {confirmedOrder.pixError}
                </p>
              )}
            </div>
          )}

          {confirmedOrder.cardNote && (
            <div className="mt-6 rounded-lg border border-[#493326]/15 bg-[#F8F4EC] p-4 text-xs text-[#493326]">
              {confirmedOrder.cardNote}
            </div>
          )}

          {confirmedOrder.paymentMethod === 'cash' && (
            <div className="mt-6 rounded-lg border border-[#493326]/15 bg-[#F8F4EC] p-4 text-sm text-[#493326]">
              Pagamento em dinheiro selecionado para retirada no local: <strong>{settings.pickupAddress}</strong> ({settings.pickupHours}).
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOrderComplete}
              className="rounded-lg bg-[#2B1B14] px-5 py-3 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326]"
            >
              Acompanhar meus pedidos
            </button>
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-[#493326]/25 px-5 py-3 text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40"
            >
              Voltar à loja
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F4EC] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#493326] hover:text-[#2B1B14] mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para a loja
        </button>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2B1B14]">
          Finalizar pedido
        </h1>

        {items.length === 0 ? (
          <div className="mt-8 rounded-xl bg-white p-10 text-center border border-[#493326]/10">
            <p className="font-display text-2xl font-semibold">Sua sacola está vazia</p>
            <button
              type="button"
              onClick={onBack}
              className="mt-4 rounded-lg bg-[#2B1B14] px-5 py-2.5 text-sm font-medium text-[#F8F4EC]"
            >
              Escolher cafés
            </button>
          </div>
        ) : !user ? (
          <div className="mt-8 rounded-xl bg-white p-8 border border-[#493326]/10 max-w-xl">
            <h2 className="font-display text-2xl font-semibold">Entre para concluir sua compra</h2>
            <p className="mt-2 text-sm text-[#493326]">
              Identifique-se com sua conta Google para salvar endereços, acompanhar o status do envio e gerar seu pagamento com segurança.
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={signInWithGoogle}
              className="mt-6 rounded-lg bg-[#2B1B14] px-6 py-3 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326]"
            >
              {signingIn ? 'Conectando...' : 'Entrar com Google'}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Column: Customer, Delivery, Payment */}
            <div className="lg:col-span-7 space-y-6">
              {/* Customer info */}
              <div className="rounded-xl bg-white p-6 border border-[#493326]/10 space-y-4">
                <h2 className="font-display text-2xl font-semibold">1. Seus dados</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  <div>
                    <p className="text-xs text-[#493326]/75">Nome</p>
                    <p className="font-medium">{profile?.displayName || user.displayName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#493326]/75">E-mail</p>
                    <p className="font-medium truncate">{user.email}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#493326] mb-1">
                    Telefone / WhatsApp para contato
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(31) 99999-9999"
                    className="w-full sm:w-72 rounded-lg border border-[#493326]/20 bg-[#F8F4EC] px-3.5 py-2.5 text-sm focus:border-[#C49A54] focus:outline-none"
                  />
                </div>
              </div>

              {/* Delivery Mode & Address */}
              <div className="rounded-xl bg-white p-6 border border-[#493326]/10 space-y-5">
                <h2 className="font-display text-2xl font-semibold">2. Entrega ou Retirada</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMethod('delivery');
                      if (paymentMethod === 'cash') setPaymentMethod('pix');
                    }}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                      deliveryMethod === 'delivery'
                        ? 'border-[#2B1B14] bg-[#F8F4EC]'
                        : 'border-[#493326]/15 hover:bg-[#F8F4EC]/50'
                    }`}
                  >
                    <Truck className="h-5 w-5 text-[#C49A54] shrink-0" />
                    <div>
                      <p className="text-sm font-semibold">Entrega em domicílio</p>
                      <p className="text-xs text-[#493326]/80">Enviado para seu CEP</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pickup')}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                      deliveryMethod === 'pickup'
                        ? 'border-[#2B1B14] bg-[#F8F4EC]'
                        : 'border-[#493326]/15 hover:bg-[#F8F4EC]/50'
                    }`}
                  >
                    <Store className="h-5 w-5 text-[#C49A54] shrink-0" />
                    <div>
                      <p className="text-sm font-semibold">Retirada no local</p>
                      <p className="text-xs text-[#493326]/80">Sem taxa de entrega</p>
                    </div>
                  </button>
                </div>

                {deliveryMethod === 'pickup' ? (
                  <div className="rounded-lg bg-[#F8F4EC] p-4 text-sm text-[#493326] space-y-1">
                    <p className="font-semibold text-[#2B1B14]">Ponto de retirada configurado</p>
                    <p>{settings.pickupAddress}</p>
                    <p className="text-xs">Horário: {settings.pickupHours}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {addresses.length > 0 && (
                      <div className="space-y-2.5">
                        {addresses.map((addr) => (
                          <label
                            key={addr.id}
                            className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer ${
                              !showNewAddress && selectedAddressId === addr.id
                                ? 'border-[#2B1B14] bg-[#F8F4EC]'
                                : 'border-[#493326]/15'
                            }`}
                          >
                            <input
                              type="radio"
                              name="address"
                              checked={!showNewAddress && selectedAddressId === addr.id}
                              onChange={() => {
                                setShowNewAddress(false);
                                setSelectedAddressId(addr.id);
                              }}
                              className="mt-1 accent-[#2B1B14]"
                            />
                            <div className="text-sm">
                              <p className="font-semibold text-[#2B1B14]">
                                {addr.label || 'Endereço'} — {addr.recipientName}
                              </p>
                              <p className="text-xs text-[#493326]">
                                {addr.street}, {addr.number} {addr.complement ? `(${addr.complement})` : ''} · {addr.neighborhood}, {addr.city}/{addr.state} · CEP {addr.cep}
                              </p>
                            </div>
                          </label>
                        ))}
                        <button
                          type="button"
                          onClick={() => setShowNewAddress((v) => !v)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B1B14] hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {showNewAddress ? 'Usar endereço salvo' : 'Cadastrar novo endereço'}
                        </button>
                      </div>
                    )}

                    {showNewAddress && (
                      <form onSubmit={handleSaveNewAddress} className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg bg-[#F8F4EC] p-4">
                        <input
                          type="text"
                          required
                          placeholder="Destinatário"
                          value={newAddr.recipientName}
                          onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                          className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="CEP (ex: 30110-000)"
                          maxLength={9}
                          value={formatCep(newAddr.cep)}
                          onChange={(e) => setNewAddr({ ...newAddr, cep: e.target.value })}
                          className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm tabular-nums"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Rua / Avenida"
                          value={newAddr.street}
                          onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                          className="sm:col-span-2 rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Número"
                          value={newAddr.number}
                          onChange={(e) => setNewAddr({ ...newAddr, number: e.target.value })}
                          className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Complemento"
                          value={newAddr.complement}
                          onChange={(e) => setNewAddr({ ...newAddr, complement: e.target.value })}
                          className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Bairro"
                          value={newAddr.neighborhood}
                          onChange={(e) => setNewAddr({ ...newAddr, neighborhood: e.target.value })}
                          className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            placeholder="Cidade"
                            value={newAddr.city}
                            onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                            className="flex-1 rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm"
                          />
                          <input
                            type="text"
                            required
                            maxLength={2}
                            placeholder="UF"
                            value={newAddr.state}
                            onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value.toUpperCase() })}
                            className="w-16 rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm uppercase"
                          />
                        </div>
                        <button
                          type="submit"
                          className="sm:col-span-2 rounded-lg bg-[#2B1B14] py-2.5 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326]"
                        >
                          Salvar este endereço
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="rounded-xl bg-white p-6 border border-[#493326]/10 space-y-4">
                <h2 className="font-display text-2xl font-semibold">3. Forma de pagamento</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { id: 'pix' as PaymentMethod, label: 'Pix (QR Code & Copia e Cola)', icon: QrCode },
                    { id: 'credit_card' as PaymentMethod, label: 'Cartão de Crédito', icon: CreditCard },
                    { id: 'debit_card' as PaymentMethod, label: 'Cartão de Débito', icon: CreditCard },
                    ...(deliveryMethod === 'pickup' && settings.allowCashOnPickup
                      ? [{ id: 'cash' as PaymentMethod, label: 'Dinheiro na retirada', icon: MapPin }]
                      : []),
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                          active ? 'border-[#2B1B14] bg-[#F8F4EC]' : 'border-[#493326]/15 hover:bg-[#F8F4EC]/50'
                        }`}
                      >
                        <Icon className="h-5 w-5 text-[#C49A54] shrink-0" />
                        <span className="text-sm font-medium">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#493326] mb-1">
                    Observações do pedido (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: preferência de horário ou instrução para entrega"
                    className="w-full rounded-lg border border-[#493326]/20 bg-[#F8F4EC] px-3.5 py-2 text-sm focus:border-[#C49A54] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 rounded-xl bg-white p-6 border border-[#493326]/10 space-y-5">
                <h2 className="font-display text-2xl font-semibold">Resumo do pedido</h2>

                <div className="divide-y divide-[#493326]/10 max-h-64 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.key} className="py-3 flex justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-[#2B1B14]">
                          {item.quantity}x {item.productName}
                        </p>
                        <p className="text-xs text-[#493326]/75">{item.variantLabel}</p>
                      </div>
                      <span className="font-medium tabular-nums shrink-0">
                        {formatBRL(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-[#493326]/10 pt-4 text-sm">
                  <div className="flex justify-between text-[#493326]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatBRL(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-800">
                      <span>Cupom ({appliedCoupon?.code})</span>
                      <span className="tabular-nums">-{formatBRL(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#493326]">
                    <span>
                      {shippingInfo.zoneName}
                      {deliveryMethod === 'delivery' && shippingInfo.estimatedDays > 0
                        ? ` (${shippingInfo.estimatedDays} dia(s) úteis)`
                        : ''}
                    </span>
                    <span className="tabular-nums">
                      {shippingInfo.shippingCost === 0 ? 'Grátis' : formatBRL(shippingInfo.shippingCost)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-[#C49A54]/45 bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] leading-relaxed">
                    <Truck className="h-4 w-4 shrink-0 text-[#C49A54] mt-0.5" />
                    <span>
                      Frete Grátis para todo o Guarujá! Para outras regiões, o valor do frete será combinado diretamente pelo WhatsApp.
                    </span>
                  </div>
                  <div className="flex justify-between text-lg font-semibold text-[#2B1B14] pt-2 border-t border-[#493326]/10">
                    <span>Total</span>
                    <span className="tabular-nums">{formatBRL(finalTotal)}</span>
                  </div>
                </div>

                {belowMinOrder && (
                  <p className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                    Pedido mínimo para esta região: {formatBRL(shippingInfo.minOrderRequired)}.
                  </p>
                )}

                {errorMsg && (
                  <p className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="button"
                  disabled={submitting || belowMinOrder}
                  onClick={handleFinishOrder}
                  className="w-full rounded-lg bg-[#2B1B14] py-3.5 text-sm font-semibold text-[#F8F4EC] hover:bg-[#493326] disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Processando pedido...' : 'Confirmar pedido'}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-xs text-[#493326]/80">
                  <ShieldCheck className="h-4 w-4 text-[#C49A54]" />
                  Estoque verificado em tempo real antes da confirmação.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
