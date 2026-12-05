import React, { useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { formatBRL, formatCep } from '../services/paymentService';
import { getCouponByCode } from '../services/storeService';
import type { Coupon, DeliveryZone, StoreSettings } from '../types/store';
import { CoffeeImage } from './CoffeeImage';

// ============================================================================
// CONFIGURAÇÃO DO WHATSAPP DA LOJA — SUBSTITUA PELO SEU NÚMERO AQUI
// Informe apenas números no formato: DDI (55) + DDD + Número com 9 dígitos.
// Exemplo (Belo Horizonte - MG): '5531999998888'
// ============================================================================
const WHATSAPP_LOJA_NUMERO = '5513996829496';

type WhatsAppPaymentOption = 'Pix' | 'Cartão na entrega' | 'Dinheiro';

interface CartDrawerProps {
  settings: StoreSettings;
  zones?: DeliveryZone[];
  demoCoupons?: Coupon[];
  onCheckout?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  settings,
  demoCoupons = [],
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
    couponValidationError,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponStatus, setCouponStatus] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // Campos do formulário obrigatório de Checkout pelo WhatsApp
  const [customerName, setCustomerName] = useState('');
  const [street, setStreet] = useState('');
  const [streetNumber, setStreetNumber] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('');
  const [cep, setCep] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<WhatsAppPaymentOption>('Pix');
  const [notes, setNotes] = useState('');
  const [whatsappError, setWhatsappError] = useState<string | null>(null);
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string | null>(null);

  if (!drawerOpen) return null;

  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  // Prioriza o número configurado na constante WHATSAPP_LOJA_NUMERO caso você
  // tenha editado o código acima; caso contrário usa o número do painel admin.
  const cleanCodeWhatsapp = WHATSAPP_LOJA_NUMERO.replace(/\D/g, '');
  const cleanAdminWhatsapp = (settings.whatsappNumber || '').replace(/\D/g, '');
  const numeroWhatsAppDestino =
    cleanCodeWhatsapp !== '5531900000000' && cleanCodeWhatsapp.length >= 10
      ? cleanCodeWhatsapp
      : cleanAdminWhatsapp.length >= 10
        ? cleanAdminWhatsapp
        : cleanCodeWhatsapp;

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

  const handleWhatsAppCheckout = () => {
    // 1. Verifica se o carrinho não está vazio e se nome e endereço foram preenchidos
    if (items.length === 0) {
      setWhatsappError('Sua sacola está vazia. Adicione ao menos um café para continuar.');
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedStreet = street.trim();
    const trimmedNumber = streetNumber.trim();
    const trimmedCity = city.trim();
    const trimmedState = stateUf.trim().toUpperCase();
    const cleanCepDigits = cep.replace(/\D/g, '');
    const trimmedNotes = notes.trim();

    if (
      !trimmedName ||
      !trimmedStreet ||
      !trimmedNumber ||
      !trimmedCity ||
      trimmedState.length < 2 ||
      cleanCepDigits.length < 8
    ) {
      setWhatsappError(
        'Preencha nome completo, rua, número, cidade, estado (UF) e CEP válido para finalizar no WhatsApp.'
      );
      return;
    }

    setWhatsappError(null);

    // 2. Monta a mensagem organizada (as quebras \n serão convertidas em %0A pelo encodeURIComponent)
    const itensFormatados = items
      .map(
        (item) =>
          `- ${item.quantity}x ${item.productName} (${item.variantLabel}) — ${formatBRL(
            item.unitPrice * item.quantity
          )}`
      )
      .join('\n');

    const linhasMensagem: string[] = [
      'Olá, MR Castelo Café! Gostaria de finalizar meu pedido:',
      '',
      `*Cliente:* ${trimmedName}`,
      '',
      '*Cafés e itens escolhidos:*',
      itensFormatados,
      '',
    ];

    if (discountAmount > 0) {
      linhasMensagem.push(
        `*Desconto${appliedCoupon ? ` (${appliedCoupon.code})` : ''}:* -${formatBRL(discountAmount)}`
      );
    }

    linhasMensagem.push(
      '*Frete:* Grátis para Guarujá (outras regiões a combinar pelo WhatsApp)',
      `*Valor total:* ${formatBRL(estimatedTotal)}`,
      '',
      `*Endereço de entrega:* ${trimmedStreet}, nº ${trimmedNumber}`,
      `*Cidade / Estado:* ${trimmedCity} - ${trimmedState}`,
      `*CEP:* ${formatCep(cleanCepDigits)}`,
      `*Forma de pagamento:* ${paymentMethod}`,
      `*Observações:* ${trimmedNotes || 'Nenhuma'}`,
    );

    const mensagemCompleta = linhasMensagem.join('\n');
    const urlWhatsApp = `https://wa.me/${numeroWhatsAppDestino}?text=${encodeURIComponent(
      mensagemCompleta
    )}`;

    setLastWhatsappUrl(urlWhatsApp);

    // 3. Abre o link oficial da API do WhatsApp em uma nova aba
    const anchor = document.createElement('a');
    anchor.href = urlWhatsApp;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col bg-[#F8F4EC] text-[#2B1B14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#493326]/10 px-6 py-4 bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#C49A54]" />
            <h2 className="font-display text-xl font-semibold">
              Sua Sacola{' '}
              <span className="text-sm font-sans font-normal text-[#493326] tabular-nums">
                ({totalItems})
              </span>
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

        {items.length > 0 && (
          <div className="border-b border-[#493326]/10 bg-[#E9DCC8]/55 px-6 py-2.5 text-xs text-[#2B1B14] shrink-0 flex items-center gap-2">
            <Truck className="h-3.5 w-3.5 shrink-0 text-[#493326]" />
            <span>
              <strong>Frete Grátis para todo o Guarujá!</strong> Outras regiões a combinar no WhatsApp.
            </span>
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
            <>
              <div className="space-y-3">
                {items.map((item) => (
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
                ))}
              </div>

              {/* Área de entrega e frete */}
              <div className="rounded-xl bg-white p-4 border border-[#493326]/10">
                <div className="rounded-lg border border-[#C49A54]/35 bg-[#F8F4EC] p-3 flex items-start gap-2.5">
                  <Truck className="h-4 w-4 shrink-0 text-[#C49A54] mt-0.5" />
                  <div className="text-xs text-[#2B1B14] leading-relaxed">
                    <p className="font-semibold">Frete</p>
                    <p className="text-[#493326] mt-0.5">
                      Frete Grátis para todo o Guarujá! Para outras regiões, o valor do frete será combinado diretamente pelo WhatsApp.
                    </p>
                  </div>
                </div>
              </div>

              {/* Formulário obrigatório de entrega e pagamento para finalizar pelo WhatsApp */}
              <div className="rounded-xl bg-white p-4 border border-[#493326]/10 space-y-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#2B1B14]">
                    Dados para entrega e pedido
                  </h3>
                  <p className="text-xs text-[#493326]/80">
                    Preencha os campos abaixo para enviar seu pedido.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="cart-wa-name"
                    className="block text-xs font-medium text-[#2B1B14] mb-1"
                  >
                    Nome completo *
                  </label>
                  <input
                    id="cart-wa-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (whatsappError) setWhatsappError(null);
                    }}
                    placeholder="Seu nome completo"
                    className={`w-full rounded-lg border bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none ${
                      whatsappError && !customerName.trim()
                        ? 'border-red-600'
                        : 'border-[#493326]/20'
                    }`}
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#2B1B14]">
                    Endereço de entrega *
                  </span>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-4">
                      <label
                        htmlFor="cart-wa-number"
                        className="block text-[11px] text-[#493326] mb-1"
                      >
                        Número *
                      </label>
                      <input
                        id="cart-wa-number"
                        type="text"
                        required
                        value={streetNumber}
                        onChange={(e) => {
                          setStreetNumber(e.target.value);
                          if (whatsappError) setWhatsappError(null);
                        }}
                        placeholder="Ex: 120"
                        className={`w-full rounded-lg border bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none ${
                          whatsappError && !streetNumber.trim()
                            ? 'border-red-600'
                            : 'border-[#493326]/20'
                        }`}
                      />
                    </div>
                    <div className="col-span-8">
                      <label
                        htmlFor="cart-wa-street"
                        className="block text-[11px] text-[#493326] mb-1"
                      >
                        Rua / Avenida *
                      </label>
                      <input
                        id="cart-wa-street"
                        type="text"
                        required
                        value={street}
                        onChange={(e) => {
                          setStreet(e.target.value);
                          if (whatsappError) setWhatsappError(null);
                        }}
                        placeholder="Ex: Av. Puglisi"
                        className={`w-full rounded-lg border bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none ${
                          whatsappError && !street.trim()
                            ? 'border-red-600'
                            : 'border-[#493326]/20'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-8">
                    <label
                      htmlFor="cart-wa-city"
                      className="block text-xs font-medium text-[#2B1B14] mb-1"
                    >
                      Cidade *
                    </label>
                    <input
                      id="cart-wa-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        if (whatsappError) setWhatsappError(null);
                      }}
                      placeholder="Ex: Guarujá"
                      className={`w-full rounded-lg border bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none ${
                        whatsappError && !city.trim()
                          ? 'border-red-600'
                          : 'border-[#493326]/20'
                      }`}
                    />
                  </div>
                  <div className="col-span-4">
                    <label
                      htmlFor="cart-wa-state"
                      className="block text-xs font-medium text-[#2B1B14] mb-1"
                    >
                      Estado (UF) *
                    </label>
                    <input
                      id="cart-wa-state"
                      type="text"
                      required
                      maxLength={2}
                      value={stateUf}
                      onChange={(e) => {
                        setStateUf(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase());
                        if (whatsappError) setWhatsappError(null);
                      }}
                      placeholder="Ex: SP"
                      className={`w-full rounded-lg border bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none uppercase ${
                        whatsappError && stateUf.trim().length < 2
                          ? 'border-red-600'
                          : 'border-[#493326]/20'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cart-wa-cep"
                    className="block text-xs font-medium text-[#2B1B14] mb-1"
                  >
                    CEP *
                  </label>
                  <input
                    id="cart-wa-cep"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={9}
                    value={formatCep(cep)}
                    onChange={(e) => {
                      setCep(e.target.value);
                      if (whatsappError) setWhatsappError(null);
                    }}
                    placeholder="Ex: 11410-000"
                    className={`w-full rounded-lg border bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none tabular-nums ${
                      whatsappError && cep.replace(/\D/g, '').length < 8
                        ? 'border-red-600'
                        : 'border-[#493326]/20'
                    }`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="cart-wa-payment"
                    className="block text-xs font-medium text-[#2B1B14] mb-1"
                  >
                    Forma de pagamento preferida *
                  </label>
                  <select
                    id="cart-wa-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as WhatsAppPaymentOption)}
                    className="w-full rounded-lg border border-[#493326]/20 bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none"
                  >
                    <option value="Pix">Pix</option>
                    <option value="Cartão na entrega">Cartão na entrega</option>
                    <option value="Dinheiro">Dinheiro</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cart-wa-notes"
                    className="block text-xs font-medium text-[#2B1B14] mb-1"
                  >
                    Observações (opcional)
                  </label>
                  <input
                    id="cart-wa-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Entregar na parte da tarde, troco para R$ 100"
                    className="w-full rounded-lg border border-[#493326]/20 bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] focus:border-[#C49A54] focus:outline-none"
                  />
                </div>

                {/* Campo de cupom posicionado abaixo de Observações */}
                <div className="pt-2 border-t border-[#493326]/10 space-y-2">
                  <label
                    htmlFor="cart-wa-coupon"
                    className="block text-xs font-medium text-[#2B1B14]"
                  >
                    Cupom de desconto (opcional)
                  </label>
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#493326]/60" />
                      <input
                        id="cart-wa-coupon"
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
                </div>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#493326]/10 bg-white px-6 py-4 space-y-3 shrink-0">
            <div className="space-y-1.5 text-sm">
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
              <div className="flex justify-between text-[#493326]">
                <span>Frete</span>
                <span className="font-medium text-emerald-800">Grátis (Guarujá)</span>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-[#C49A54]/45 bg-[#F8F4EC] px-3 py-2 text-xs text-[#2B1B14] leading-relaxed">
                <Truck className="h-4 w-4 shrink-0 text-[#C49A54] mt-0.5" />
                <span>
                  Frete Grátis para todo o Guarujá! Para outras regiões, o valor do frete será combinado diretamente pelo WhatsApp.
                </span>
              </div>

              <div className="flex justify-between font-semibold text-base text-[#2B1B14] pt-1 border-t border-[#493326]/10">
                <span>Total estimado</span>
                <span className="tabular-nums">{formatBRL(estimatedTotal)}</span>
              </div>
            </div>

            {whatsappError && (
              <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {whatsappError}
              </p>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleWhatsAppCheckout}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A34A] py-3 px-4 text-sm font-semibold text-white hover:bg-[#15803D] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                Finalizar Pedido no WhatsApp
              </button>

              {lastWhatsappUrl && (
                <p className="text-center text-[11px] text-[#493326]">
                  Caso a aba não tenha aberto,{' '}
                  <a
                    href={lastWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#15803D] underline"
                  >
                    clique aqui para abrir o WhatsApp
                  </a>
                  .
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
