import type { Coupon, DeliveryZone, StoreSettings } from '../types/store';

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);
}

export function cleanCep(cep: string): string {
  return cep.replace(/\D/g, '').slice(0, 8);
}

export function formatCep(cep: string): string {
  const digits = cleanCep(cep);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function calculateShipping(params: {
  deliveryMethod: 'delivery' | 'pickup';
  cep: string;
  subtotalAfterDiscount: number;
  zones: DeliveryZone[];
  settings: StoreSettings;
  freeShippingCoupon: boolean;
}): {
  shippingCost: number;
  estimatedDays: number;
  zoneName: string;
  freeShippingApplied: boolean;
  minOrderRequired: number;
} {
  if (params.deliveryMethod === 'pickup') {
    return {
      shippingCost: 0,
      estimatedDays: 0,
      zoneName: 'Retirada no local',
      freeShippingApplied: true,
      minOrderRequired: params.settings.minOrderValue || 0,
    };
  }

  const digits = cleanCep(params.cep);
  const prefix = digits.slice(0, 5);
  let matchedZone: DeliveryZone | undefined;

  if (prefix.length === 5) {
    const prefixNum = Number(prefix);
    matchedZone = params.zones.find((z) => {
      if (!z.active) return false;
      const start = Number(z.cepPrefixStart.replace(/\D/g, '').slice(0, 5));
      const end = Number(z.cepPrefixEnd.replace(/\D/g, '').slice(0, 5));
      return prefixNum >= start && prefixNum <= end;
    });
  }

  const baseFee = matchedZone ? matchedZone.fee : params.settings.defaultShippingFee;
  const freeThreshold =
    matchedZone && matchedZone.freeAbove !== null
      ? matchedZone.freeAbove
      : params.settings.freeShippingThreshold;
  const estimatedDays = matchedZone
    ? matchedZone.estimatedDays
    : params.settings.defaultEstimatedDays || 4;
  const minOrderRequired =
    matchedZone && matchedZone.minOrderValue !== null
      ? matchedZone.minOrderValue
      : params.settings.minOrderValue || 0;

  const isFree =
    params.freeShippingCoupon ||
    (freeThreshold > 0 && params.subtotalAfterDiscount >= freeThreshold);

  return {
    shippingCost: isFree ? 0 : baseFee,
    estimatedDays,
    zoneName: matchedZone ? matchedZone.name : 'Entrega Padrão',
    freeShippingApplied: isFree,
    minOrderRequired,
  };
}

export function evaluateCoupon(params: {
  coupon: Coupon | null;
  subtotal: number;
  totalItems: number;
}): {
  valid: boolean;
  discountAmount: number;
  freeShipping: boolean;
  reason?: string;
} {
  const { coupon, subtotal, totalItems } = params;
  if (!coupon) {
    return { valid: false, discountAmount: 0, freeShipping: false, reason: 'Cupom não encontrado.' };
  }
  if (!coupon.active) {
    return { valid: false, discountAmount: 0, freeShipping: false, reason: 'Este cupom está inativo.' };
  }
  const now = Date.now();
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > now) {
    return { valid: false, discountAmount: 0, freeShipping: false, reason: 'Este cupom ainda não entrou em vigência.' };
  }
  if (coupon.endsAt && new Date(coupon.endsAt).getTime() < now) {
    return { valid: false, discountAmount: 0, freeShipping: false, reason: 'Este cupom expirou.' };
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, discountAmount: 0, freeShipping: false, reason: 'Limite de utilizações deste cupom atingido.' };
  }
  if (coupon.minOrderValue !== null && subtotal < coupon.minOrderValue) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      reason: `Pedido mínimo de ${formatBRL(coupon.minOrderValue)} para este cupom.`,
    };
  }
  if (coupon.minQuantity !== null && totalItems < coupon.minQuantity) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      reason: `Necessário ao menos ${coupon.minQuantity} itens no carrinho para este cupom.`,
    };
  }

  if (coupon.type === 'free_shipping') {
    return { valid: true, discountAmount: 0, freeShipping: true };
  }
  if (coupon.type === 'fixed') {
    return {
      valid: true,
      discountAmount: Math.min(subtotal, Number(coupon.value)),
      freeShipping: false,
    };
  }
  const percentDiscount = Number(((subtotal * Number(coupon.value)) / 100).toFixed(2));
  return {
    valid: true,
    discountAmount: Math.min(subtotal, percentDiscount),
    freeShipping: false,
  };
}

export interface PixChargeResponse {
  gateway: string;
  mode: string;
  externalId: string;
  txid: string;
  status: string;
  copyPaste: string;
  qrCodeDataUrl: string;
}

export async function generatePixCharge(payload: {
  orderId: string;
  orderNumber: string;
  amount: number;
  customerEmail: string;
  customerName: string;
  pixKey?: string;
  merchantName?: string;
  merchantCity?: string;
}): Promise<PixChargeResponse> {
  const res = await fetch('/api/payments/pix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Não foi possível gerar a cobrança Pix.');
  }
  return data as PixChargeResponse;
}

export async function createCardPaymentIntent(payload: {
  orderId: string;
  amount: number;
  method: 'credit_card' | 'debit_card';
}): Promise<{ gatewayConfigured: boolean; status: string; message?: string; reference?: string }> {
  const res = await fetch('/api/payments/card-intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erro ao preparar pagamento com cartão.');
  }
  return data;
}
