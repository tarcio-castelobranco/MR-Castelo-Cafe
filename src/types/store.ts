export type OrderStatus =
  | 'recebido'
  | 'aguardando_pagamento'
  | 'pago'
  | 'em_preparacao'
  | 'enviado'
  | 'pronto_retirada'
  | 'concluido'
  | 'cancelado';

export type PaymentMethod = 'pix' | 'credit_card' | 'debit_card' | 'cash';
export type PaymentStatus = 'pending' | 'awaiting_payment' | 'paid' | 'failed' | 'refunded';
export type DeliveryMethod = 'delivery' | 'pickup';
export type CouponType = 'percent' | 'fixed' | 'free_shipping' | 'quantity_discount';

export interface ProductVariant {
  id: string;
  label: string;
  weight: string;
  price: number;
  promoPrice?: number | null;
  sku: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  categoryId: string;
  categoryName: string;
  images: string[];
  price: number;
  promoPrice: number | null;
  weight: string;
  variants: ProductVariant[];
  coffeeType: string;
  grindType: string;
  origin: string;
  producingRegion: string;
  farmOrProducer: string;
  sensoryNotes: string;
  sku: string;
  active: boolean;
  featured: boolean;
  isDemo?: boolean;
  stockAvailable: number;
  stockReserved: number;
  minStock: number;
  salesCount: number;
  lastSoldAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryRecord {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  available: number;
  reserved: number;
  minStock: number;
  updatedAt?: unknown;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'entrada' | 'saida' | 'ajuste' | 'reserva' | 'liberacao';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  orderId?: string | null;
  createdBy: string;
  createdAt?: unknown;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  isDefault: boolean;
  createdAt?: unknown;
}

export interface CartItem {
  key: string;
  productId: string;
  productName: string;
  image: string;
  variantId?: string;
  variantLabel: string;
  weight: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

export interface OrderItemSnapshot {
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  image?: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  note: string;
  at: string;
  by: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  addressSnapshot: Partial<Address> | null;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  couponCode: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  trackingCode: string | null;
  pixCopyPaste: string | null;
  pixTxid: string | null;
  notes: string | null;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minOrderValue: number | null;
  minQuantity: number | null;
  maxUses: number | null;
  usedCount: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  description: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  placement: 'hero' | 'promo';
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface DeliveryZone {
  id: string;
  name: string;
  regionLabel: string;
  cepPrefixStart: string;
  cepPrefixEnd: string;
  fee: number;
  freeAbove: number | null;
  estimatedDays: number;
  minOrderValue: number | null;
  active: boolean;
  updatedAt?: unknown;
}

export interface StoreSettings {
  brandName: string;
  slogan: string;
  logoUrl: string;
  originTitle: string;
  originText: string;
  traditionTitle: string;
  traditionText: string;
  aboutText: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  instagramUrl: string;
  facebookUrl: string;
  storeAddress: string;
  pickupAddress: string;
  pickupHours: string;
  pixKey: string;
  pixMerchantName: string;
  pixCity: string;
  stockDeductionPolicy: 'on_order' | 'on_payment';
  allowCashOnPickup: boolean;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  minOrderValue: number;
  defaultEstimatedDays: number;
  updatedAt?: unknown;
}

export interface Profile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  document: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserRole {
  uid: string;
  role: 'admin' | 'customer';
  email: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
