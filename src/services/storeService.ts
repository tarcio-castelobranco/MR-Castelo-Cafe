import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_DELIVERY_ZONES,
  DEFAULT_DEMO_PRODUCTS,
  DEFAULT_HERO_BANNER,
  DEFAULT_STORE_SETTINGS,
} from '../lib/demoSeed';
import type {
  Address,
  Banner,
  CartItem,
  Category,
  Coupon,
  DeliveryMethod,
  DeliveryZone,
  InventoryMovement,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Profile,
  StoreSettings,
  UserRole,
} from '../types/store';

export function makeSafeId(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `item-${Date.now()}`;
}

export function generateRandomId(prefix = 'doc'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

// --- Storefront Public Reads ---
export async function getCategories(includeInactive = false): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(60));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category);
    return includeInactive ? items : items.filter((c) => c.active);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function getActiveProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), where('active', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function getAllProductsAdmin(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function getBanners(includeInactive = false): Promise<Banner[]> {
  try {
    const q = query(collection(db, 'banners'), orderBy('sortOrder', 'asc'), limit(30));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Banner);
    return includeInactive ? items : items.filter((b) => b.active);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'banners');
  }
}

export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const snap = await getDoc(doc(db, 'store_settings', 'main'));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    return { ...DEFAULT_STORE_SETTINGS, ...(snap.data() as Partial<StoreSettings>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'store_settings/main');
  }
}

export async function getDeliveryZones(includeInactive = false): Promise<DeliveryZone[]> {
  try {
    const q = query(collection(db, 'delivery_zones'), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DeliveryZone);
    return includeInactive ? items : items.filter((z) => z.active);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'delivery_zones');
  }
}

export async function getActiveCoupons(): Promise<Coupon[]> {
  try {
    const q = query(collection(db, 'coupons'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Coupon);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

export async function getCouponByCode(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  try {
    const safeId = makeSafeId(normalized).toUpperCase();
    const direct = await getDoc(doc(db, 'coupons', safeId));
    if (direct.exists()) {
      return { id: direct.id, ...direct.data() } as Coupon;
    }
    const q = query(
      collection(db, 'coupons'),
      where('active', '==', true),
      where('code', '==', normalized),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() } as Coupon;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `coupons/${normalized}`);
  }
}

export async function subscribeNewsletter(email: string, name = ''): Promise<void> {
  const id = generateRandomId('sub');
  try {
    await setDoc(doc(db, 'newsletter_subscribers', id), {
      email: email.trim().toLowerCase().slice(0, 160),
      name: name.trim().slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `newsletter_subscribers/${id}`);
  }
}

// --- Profiles & Roles ---
export async function upsertProfile(data: {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  document?: string;
}): Promise<Profile> {
  const ref = doc(db, 'profiles', data.uid);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const payload = {
        uid: data.uid,
        displayName: (data.displayName || 'Cliente').slice(0, 120),
        email: data.email.slice(0, 160),
        phone: (data.phone || '').slice(0, 30),
        document: (data.document || '').slice(0, 24),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return payload as Profile;
    }
    const existingData = existing.data() as Profile;
    await updateDoc(ref, {
      displayName: (data.displayName || existingData.displayName).slice(0, 120),
      email: (data.email || existingData.email).slice(0, 160),
      phone: (data.phone ?? existingData.phone ?? '').slice(0, 30),
      document: (data.document ?? existingData.document ?? '').slice(0, 24),
      updatedAt: serverTimestamp(),
    });
    return {
      ...existingData,
      displayName: data.displayName || existingData.displayName,
      email: data.email || existingData.email,
      phone: data.phone ?? existingData.phone ?? '',
      document: data.document ?? existingData.document ?? '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${data.uid}`);
  }
}

export async function getUserRole(uid: string): Promise<UserRole | null> {
  try {
    const snap = await getDoc(doc(db, 'user_roles', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserRole;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `user_roles/${uid}`);
  }
}

export async function getAllProfilesAdmin(): Promise<Profile[]> {
  try {
    const q = query(collection(db, 'profiles'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Profile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'profiles');
  }
}

export async function getAllUserRolesAdmin(): Promise<UserRole[]> {
  try {
    const q = query(collection(db, 'user_roles'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserRole);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'user_roles');
  }
}

export async function setUserRoleAdmin(uid: string, email: string, role: 'admin' | 'customer'): Promise<void> {
  const ref = doc(db, 'user_roles', uid);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        role,
        email: email.slice(0, 160),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        role,
        email: email.slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `user_roles/${uid}`);
  }
}

// --- Customer Addresses ---
export async function getUserAddresses(uid: string): Promise<Address[]> {
  try {
    const q = query(collection(db, 'addresses'), where('userId', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Address);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'addresses');
  }
}

export async function saveAddress(uid: string, address: Omit<Address, 'id' | 'userId' | 'createdAt'>, existingId?: string): Promise<string> {
  const id = existingId || generateRandomId('addr');
  const ref = doc(db, 'addresses', id);
  try {
    if (existingId) {
      await updateDoc(ref, {
        label: address.label.slice(0, 60),
        recipientName: address.recipientName.slice(0, 120),
        cep: address.cep.slice(0, 16),
        street: address.street.slice(0, 180),
        number: address.number.slice(0, 30),
        complement: address.complement.slice(0, 100),
        neighborhood: address.neighborhood.slice(0, 100),
        city: address.city.slice(0, 100),
        state: address.state.slice(0, 10),
        isDefault: Boolean(address.isDefault),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        label: address.label.slice(0, 60),
        recipientName: address.recipientName.slice(0, 120),
        cep: address.cep.slice(0, 16),
        street: address.street.slice(0, 180),
        number: address.number.slice(0, 30),
        complement: address.complement.slice(0, 100),
        neighborhood: address.neighborhood.slice(0, 100),
        city: address.city.slice(0, 100),
        state: address.state.slice(0, 10),
        isDefault: Boolean(address.isDefault),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `addresses/${id}`);
  }
}

export async function deleteAddress(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'addresses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `addresses/${id}`);
  }
}

// --- Atomic Order Creation & Stock Locking ---
export async function createOrderAtomic(params: {
  uid: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  addressSnapshot: Partial<Address> | null;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  coupon: Coupon | null;
  paymentMethod: PaymentMethod;
  notes?: string;
  stockDeductionPolicy: 'on_order' | 'on_payment';
}): Promise<{ orderId: string; orderNumber: string }> {
  const orderId = generateRandomId('ord');
  const orderNumber = `MRC-${String(Date.now()).slice(-6)}`;
  const initialStatus: OrderStatus =
    params.paymentMethod === 'cash' ? 'recebido' : 'aguardando_pagamento';
  const initialPaymentStatus: PaymentStatus =
    params.paymentMethod === 'cash' ? 'pending' : 'awaiting_payment';

  try {
    await runTransaction(db, async (tx) => {
      // 1. ALL READS FIRST
      const productSnaps = new Map<string, { data: Product; invExists: boolean; invAvailable: number; invReserved: number }>();

      for (const item of params.items) {
        if (!productSnaps.has(item.productId)) {
          const pSnap = await tx.get(doc(db, 'products', item.productId));
          if (!pSnap.exists()) {
            throw new Error(`Produto "${item.productName}" não está mais disponível.`);
          }
          const pData = { id: pSnap.id, ...pSnap.data() } as Product;
          if (!pData.active) {
            throw new Error(`O produto "${pData.name}" foi pausado no catálogo.`);
          }
          const invSnap = await tx.get(doc(db, 'inventory', item.productId));
          const invData = invSnap.exists() ? invSnap.data() : null;
          productSnaps.set(item.productId, {
            data: pData,
            invExists: invSnap.exists(),
            invAvailable: invData ? Number(invData.available) : pData.stockAvailable,
            invReserved: invData ? Number(invData.reserved) : pData.stockReserved,
          });
        }
      }

      // Aggregate quantities per productId in case multiple variants of the same product are in cart
      const qtyByProduct = new Map<string, number>();
      for (const item of params.items) {
        qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
      }

      for (const [productId, requestedQty] of qtyByProduct.entries()) {
        const entry = productSnaps.get(productId)!;
        if (entry.data.stockAvailable < requestedQty) {
          throw new Error(
            `Estoque insuficiente para "${entry.data.name}". Disponível: ${entry.data.stockAvailable} unidade(s).`
          );
        }
      }

      let latestCouponUsedCount: number | null = null;
      if (params.coupon) {
        const cSnap = await tx.get(doc(db, 'coupons', params.coupon.id));
        if (!cSnap.exists()) {
          throw new Error('Cupom selecionado não está mais disponível.');
        }
        const cData = cSnap.data() as Coupon;
        if (!cData.active) {
          throw new Error('Cupom selecionado foi desativado.');
        }
        if (cData.maxUses !== null && cData.usedCount >= cData.maxUses) {
          throw new Error('Este cupom atingiu o limite máximo de utilizações.');
        }
        latestCouponUsedCount = cData.usedCount;
      }

      // 2. ALL WRITES AFTER READS
      const orderRef = doc(db, 'orders', orderId);
      const itemSnapshots = params.items.map((item) => ({
        productId: item.productId,
        productName: item.productName.slice(0, 140),
        variantLabel: item.variantLabel.slice(0, 80),
        sku: item.sku.slice(0, 64),
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: Number((item.unitPrice * item.quantity).toFixed(2)),
        image: item.image,
      }));

      tx.set(orderRef, {
        orderNumber,
        userId: params.uid,
        customerName: params.customerName.slice(0, 120),
        customerEmail: params.customerEmail.slice(0, 160),
        customerPhone: (params.customerPhone || '').slice(0, 30),
        deliveryMethod: params.deliveryMethod,
        addressSnapshot: params.addressSnapshot,
        items: itemSnapshots,
        subtotal: Number(params.subtotal.toFixed(2)),
        discount: Number(params.discount.toFixed(2)),
        shippingCost: Number(params.shippingCost.toFixed(2)),
        total: Number(params.total.toFixed(2)),
        couponCode: params.coupon ? params.coupon.code : null,
        paymentMethod: params.paymentMethod,
        paymentStatus: initialPaymentStatus,
        status: initialStatus,
        trackingCode: null,
        pixCopyPaste: null,
        pixTxid: null,
        notes: params.notes ? params.notes.slice(0, 500) : null,
        statusHistory: [
          {
            status: initialStatus,
            note: 'Pedido criado pelo cliente na loja virtual.',
            at: new Date().toISOString(),
            by: params.customerEmail,
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const [productId, requestedQty] of qtyByProduct.entries()) {
        const entry = productSnaps.get(productId)!;
        const newAvail = entry.data.stockAvailable - requestedQty;
        const newReserved =
          params.stockDeductionPolicy === 'on_payment'
            ? entry.data.stockReserved + requestedQty
            : entry.data.stockReserved;

        tx.update(doc(db, 'products', productId), {
          stockAvailable: newAvail,
          stockReserved: newReserved,
          salesCount: (entry.data.salesCount || 0) + requestedQty,
          lastSoldAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (entry.invExists) {
          tx.update(doc(db, 'inventory', productId), {
            available: Math.max(0, entry.invAvailable - requestedQty),
            reserved:
              params.stockDeductionPolicy === 'on_payment'
                ? entry.invReserved + requestedQty
                : entry.invReserved,
            updatedAt: serverTimestamp(),
          });
        }

        const movId = generateRandomId('mov');
        tx.set(doc(db, 'inventory_movements', movId), {
          productId,
          productName: entry.data.name.slice(0, 140),
          type: params.stockDeductionPolicy === 'on_payment' ? 'reserva' : 'saida',
          quantity: requestedQty,
          previousStock: entry.data.stockAvailable,
          newStock: newAvail,
          reason: `Pedido ${orderNumber}`,
          orderId,
          createdBy: params.uid,
          createdAt: serverTimestamp(),
        });
      }

      for (let i = 0; i < itemSnapshots.length; i++) {
        const snapItem = itemSnapshots[i];
        const itemId = generateRandomId(`oi${i}`);
        tx.set(doc(db, 'order_items', itemId), {
          orderId,
          userId: params.uid,
          productId: snapItem.productId,
          productName: snapItem.productName,
          variantLabel: snapItem.variantLabel,
          sku: snapItem.sku,
          quantity: snapItem.quantity,
          unitPrice: snapItem.unitPrice,
          totalPrice: snapItem.totalPrice,
          createdAt: serverTimestamp(),
        });
      }

      const paymentId = generateRandomId('pay');
      tx.set(doc(db, 'payments', paymentId), {
        orderId,
        userId: params.uid,
        method: params.paymentMethod,
        amount: Number(params.total.toFixed(2)),
        status: initialPaymentStatus,
        gateway: params.paymentMethod === 'pix' ? 'emv_bcb_pix' : 'store_checkout',
        externalId: null,
        pixCopyPaste: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (params.coupon && latestCouponUsedCount !== null) {
        tx.update(doc(db, 'coupons', params.coupon.id), {
          usedCount: latestCouponUsedCount + 1,
          updatedAt: serverTimestamp(),
        });
        const redId = generateRandomId('red');
        tx.set(doc(db, 'coupon_redemptions', redId), {
          couponId: params.coupon.id,
          couponCode: params.coupon.code,
          orderId,
          userId: params.uid,
          discountAmount: Number(params.discount.toFixed(2)),
          createdAt: serverTimestamp(),
        });
      }
    });

    return { orderId, orderNumber };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Estoque insuficiente') || error.message.includes('não está mais') || error.message.includes('foi pausado') || error.message.includes('Cupom'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function attachPixToOrder(orderId: string, pixCopyPaste: string, pixTxid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      pixCopyPaste: pixCopyPaste.slice(0, 512),
      pixTxid: pixTxid.slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function getCustomerOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function cancelCustomerOrder(order: Order): Promise<void> {
  try {
    const history = [
      ...(order.statusHistory || []),
      {
        status: 'cancelado' as OrderStatus,
        note: 'Cancelado pelo cliente antes do preparo.',
        at: new Date().toISOString(),
        by: order.customerEmail,
      },
    ];
    await updateDoc(doc(db, 'orders', order.id), {
      status: 'cancelado',
      statusHistory: history.slice(-30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// --- Admin Operations ---
export async function saveProductWithInventory(
  input: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'salesCount'>,
  adminUid: string,
  existingProduct?: Product | null
): Promise<string> {
  const id = existingProduct?.id || makeSafeId(input.name) + '-' + String(Date.now()).slice(-4);
  const prodRef = doc(db, 'products', id);
  const invRef = doc(db, 'inventory', id);

  try {
    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(prodRef);
      const invSnap = await tx.get(invRef);

      const basePayload = {
        name: input.name.slice(0, 140),
        slug: (input.slug || makeSafeId(input.name)).slice(0, 160),
        shortDescription: (input.shortDescription || '').slice(0, 300),
        fullDescription: (input.fullDescription || '').slice(0, 4000),
        categoryId: input.categoryId.slice(0, 128),
        categoryName: (input.categoryName || '').slice(0, 80),
        images: (input.images || []).slice(0, 8),
        price: Number(input.price),
        promoPrice: input.promoPrice && Number(input.promoPrice) > 0 ? Number(input.promoPrice) : null,
        weight: (input.weight || '').slice(0, 40),
        variants: (input.variants || []).slice(0, 10),
        coffeeType: (input.coffeeType || '').slice(0, 80),
        grindType: (input.grindType || '').slice(0, 80),
        origin: (input.origin || '').slice(0, 120),
        producingRegion: (input.producingRegion || '').slice(0, 120),
        farmOrProducer: (input.farmOrProducer || '').slice(0, 140),
        sensoryNotes: (input.sensoryNotes || '').slice(0, 300),
        sku: input.sku.slice(0, 64),
        active: Boolean(input.active),
        featured: Boolean(input.featured),
        isDemo: Boolean(input.isDemo),
        stockAvailable: Math.max(0, Number(input.stockAvailable)),
        stockReserved: Math.max(0, Number(input.stockReserved || 0)),
        minStock: Math.max(0, Number(input.minStock || 0)),
        salesCount: existingSnap.exists() ? Number(existingSnap.data().salesCount || 0) : 0,
        updatedAt: serverTimestamp(),
      };

      if (existingSnap.exists()) {
        const prevStock = Number(existingSnap.data().stockAvailable || 0);
        tx.update(prodRef, basePayload);
        if (invSnap.exists()) {
          tx.update(invRef, {
            productName: basePayload.name,
            sku: basePayload.sku,
            available: basePayload.stockAvailable,
            reserved: basePayload.stockReserved,
            minStock: basePayload.minStock,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(invRef, {
            productId: id,
            productName: basePayload.name,
            sku: basePayload.sku,
            available: basePayload.stockAvailable,
            reserved: basePayload.stockReserved,
            minStock: basePayload.minStock,
            updatedAt: serverTimestamp(),
          });
        }
        if (prevStock !== basePayload.stockAvailable) {
          tx.set(doc(db, 'inventory_movements', generateRandomId('mov')), {
            productId: id,
            productName: basePayload.name,
            type: 'ajuste',
            quantity: Math.abs(basePayload.stockAvailable - prevStock),
            previousStock: prevStock,
            newStock: basePayload.stockAvailable,
            reason: 'Atualização pelo cadastro de produto',
            orderId: null,
            createdBy: adminUid,
            createdAt: serverTimestamp(),
          });
        }
      } else {
        tx.set(prodRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
        tx.set(invRef, {
          productId: id,
          productName: basePayload.name,
          sku: basePayload.sku,
          available: basePayload.stockAvailable,
          reserved: basePayload.stockReserved,
          minStock: basePayload.minStock,
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'inventory_movements', generateRandomId('mov')), {
          productId: id,
          productName: basePayload.name,
          type: 'entrada',
          quantity: basePayload.stockAvailable,
          previousStock: 0,
          newStock: basePayload.stockAvailable,
          reason: 'Cadastro inicial do produto',
          orderId: null,
          createdBy: adminUid,
          createdAt: serverTimestamp(),
        });
      }
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
  }
}

export async function duplicateProduct(product: Product, adminUid: string): Promise<string> {
  return saveProductWithInventory(
    {
      ...product,
      name: `${product.name} (Cópia)`.slice(0, 140),
      slug: `${product.slug}-copia-${String(Date.now()).slice(-4)}`,
      sku: `${product.sku}-CP`,
      active: false,
      featured: false,
      stockReserved: 0,
    },
    adminUid,
    null
  );
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function adjustInventoryAtomic(params: {
  product: Product;
  type: 'entrada' | 'saida' | 'ajuste';
  quantity: number;
  reason: string;
  adminUid: string;
}): Promise<void> {
  const { product, type, quantity, reason, adminUid } = params;
  const prodRef = doc(db, 'products', product.id);
  const invRef = doc(db, 'inventory', product.id);
  try {
    await runTransaction(db, async (tx) => {
      const pSnap = await tx.get(prodRef);
      const invSnap = await tx.get(invRef);
      const current = pSnap.exists() ? Number(pSnap.data().stockAvailable || 0) : product.stockAvailable;
      let nextStock = current;
      if (type === 'entrada') nextStock = current + quantity;
      else if (type === 'saida') nextStock = Math.max(0, current - quantity);
      else nextStock = Math.max(0, quantity);

      tx.update(prodRef, {
        stockAvailable: nextStock,
        updatedAt: serverTimestamp(),
      });
      if (invSnap.exists()) {
        tx.update(invRef, {
          available: nextStock,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(invRef, {
          productId: product.id,
          productName: product.name.slice(0, 140),
          sku: product.sku.slice(0, 64),
          available: nextStock,
          reserved: product.stockReserved || 0,
          minStock: product.minStock || 0,
          updatedAt: serverTimestamp(),
        });
      }
      tx.set(doc(db, 'inventory_movements', generateRandomId('mov')), {
        productId: product.id,
        productName: product.name.slice(0, 140),
        type,
        quantity: type === 'ajuste' ? Math.abs(nextStock - current) : quantity,
        previousStock: current,
        newStock: nextStock,
        reason: reason.slice(0, 300),
        orderId: null,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `inventory/${product.id}`);
  }
}

export async function getInventoryMovementsAdmin(): Promise<InventoryMovement[]> {
  try {
    const q = query(collection(db, 'inventory_movements'), orderBy('createdAt', 'desc'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as InventoryMovement);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inventory_movements');
  }
}

export async function saveCategoryAdmin(cat: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string): Promise<string> {
  const id = existingId || makeSafeId(cat.name);
  const ref = doc(db, 'categories', id);
  try {
    if (existingId) {
      await updateDoc(ref, {
        name: cat.name.slice(0, 80),
        slug: makeSafeId(cat.slug || cat.name).slice(0, 80),
        description: (cat.description || '').slice(0, 400),
        sortOrder: Number(cat.sortOrder || 0),
        active: Boolean(cat.active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name: cat.name.slice(0, 80),
        slug: makeSafeId(cat.slug || cat.name).slice(0, 80),
        description: (cat.description || '').slice(0, 400),
        sortOrder: Number(cat.sortOrder || 0),
        active: Boolean(cat.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
  }
}

export async function deleteCategoryAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function getAllOrdersAdmin(): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateOrderStatusAdmin(params: {
  order: Order;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  trackingCode: string | null;
  note: string;
  adminEmail: string;
}): Promise<void> {
  const { order, status, paymentStatus, trackingCode, note, adminEmail } = params;
  try {
    const history = [
      ...(order.statusHistory || []),
      {
        status,
        note: note || `Status atualizado para ${status}.`,
        at: new Date().toISOString(),
        by: adminEmail,
      },
    ];
    await updateDoc(doc(db, 'orders', order.id), {
      status,
      paymentStatus,
      trackingCode: trackingCode ? trackingCode.slice(0, 80) : null,
      statusHistory: history.slice(-30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function getAllCouponsAdmin(): Promise<Coupon[]> {
  try {
    const q = query(collection(db, 'coupons'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Coupon);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

export async function saveCouponAdmin(coupon: Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string): Promise<string> {
  const normalizedCode = coupon.code.trim().toUpperCase().slice(0, 40);
  const id = existingId || makeSafeId(normalizedCode).toUpperCase();
  const ref = doc(db, 'coupons', id);
  try {
    const payload = {
      code: normalizedCode,
      type: coupon.type,
      value: Number(coupon.value),
      minOrderValue: coupon.minOrderValue !== null && coupon.minOrderValue !== undefined ? Number(coupon.minOrderValue) : null,
      minQuantity: coupon.minQuantity !== null && coupon.minQuantity !== undefined ? Number(coupon.minQuantity) : null,
      maxUses: coupon.maxUses !== null && coupon.maxUses !== undefined ? Number(coupon.maxUses) : null,
      usedCount: Number(coupon.usedCount || 0),
      startsAt: coupon.startsAt || null,
      endsAt: coupon.endsAt || null,
      active: Boolean(coupon.active),
      description: (coupon.description || '').slice(0, 240),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${id}`);
  }
}

export async function deleteCouponAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${id}`);
  }
}

export async function saveBannerAdmin(banner: Omit<Banner, 'id' | 'updatedAt'>, existingId?: string): Promise<string> {
  const id = existingId || generateRandomId('banner');
  try {
    await setDoc(doc(db, 'banners', id), {
      title: banner.title.slice(0, 140),
      subtitle: (banner.subtitle || '').slice(0, 300),
      ctaText: banner.ctaText.slice(0, 60),
      ctaLink: (banner.ctaLink || '#catalogo').slice(0, 200),
      imageUrl: banner.imageUrl.slice(0, 500),
      placement: banner.placement,
      active: Boolean(banner.active),
      sortOrder: Number(banner.sortOrder || 1),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `banners/${id}`);
  }
}

export async function deleteBannerAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${id}`);
  }
}

export async function saveStoreSettingsAdmin(settings: StoreSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'store_settings', 'main'), {
      ...settings,
      brandName: settings.brandName.slice(0, 80),
      slogan: settings.slogan.slice(0, 200),
      freeShippingThreshold: Number(settings.freeShippingThreshold || 0),
      defaultShippingFee: Number(settings.defaultShippingFee || 0),
      minOrderValue: Number(settings.minOrderValue || 0),
      defaultEstimatedDays: Number(settings.defaultEstimatedDays || 4),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'store_settings/main');
  }
}

export async function saveDeliveryZoneAdmin(zone: Omit<DeliveryZone, 'id' | 'updatedAt'>, existingId?: string): Promise<string> {
  const id = existingId || generateRandomId('zone');
  try {
    await setDoc(doc(db, 'delivery_zones', id), {
      name: zone.name.slice(0, 100),
      regionLabel: (zone.regionLabel || '').slice(0, 140),
      cepPrefixStart: zone.cepPrefixStart.slice(0, 10),
      cepPrefixEnd: zone.cepPrefixEnd.slice(0, 10),
      fee: Number(zone.fee || 0),
      freeAbove: zone.freeAbove !== null && zone.freeAbove !== undefined ? Number(zone.freeAbove) : null,
      estimatedDays: Number(zone.estimatedDays || 1),
      minOrderValue: zone.minOrderValue !== null && zone.minOrderValue !== undefined ? Number(zone.minOrderValue) : null,
      active: Boolean(zone.active),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `delivery_zones/${id}`);
  }
}

export async function deleteDeliveryZoneAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'delivery_zones', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `delivery_zones/${id}`);
  }
}

export async function seedDemoCatalogAdmin(adminUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);

    for (const cat of DEFAULT_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        ...cat,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const prod of DEFAULT_DEMO_PRODUCTS) {
      batch.set(doc(db, 'products', prod.id), {
        ...prod,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'inventory', prod.id), {
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        available: prod.stockAvailable,
        reserved: prod.stockReserved,
        minStock: prod.minStock,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'banners', DEFAULT_HERO_BANNER.id), {
      title: DEFAULT_HERO_BANNER.title,
      subtitle: DEFAULT_HERO_BANNER.subtitle,
      ctaText: DEFAULT_HERO_BANNER.ctaText,
      ctaLink: DEFAULT_HERO_BANNER.ctaLink,
      imageUrl: DEFAULT_HERO_BANNER.imageUrl,
      placement: DEFAULT_HERO_BANNER.placement,
      active: DEFAULT_HERO_BANNER.active,
      sortOrder: DEFAULT_HERO_BANNER.sortOrder,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'store_settings', 'main'), {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    for (const zone of DEFAULT_DELIVERY_ZONES) {
      batch.set(doc(db, 'delivery_zones', zone.id), {
        ...zone,
        updatedAt: serverTimestamp(),
      });
    }

    for (const coupon of DEFAULT_COUPONS) {
      batch.set(doc(db, 'coupons', coupon.id), {
        ...coupon,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'inventory_movements', generateRandomId('seed')), {
      productId: DEFAULT_DEMO_PRODUCTS[0].id,
      productName: 'Catálogo Inicial de Demonstração',
      type: 'entrada',
      quantity: DEFAULT_DEMO_PRODUCTS.reduce((acc, p) => acc + p.stockAvailable, 0),
      previousStock: 0,
      newStock: DEFAULT_DEMO_PRODUCTS.reduce((acc, p) => acc + p.stockAvailable, 0),
      reason: 'Carga inicial de catálogo de demonstração pelo administrador',
      orderId: null,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed_demo');
  }
}
