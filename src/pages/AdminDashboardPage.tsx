import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  Coffee,
  FolderTree,
  Image,
  LayoutDashboard,
  Package,
  Percent,
  Settings,
  Ticket,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatBRL } from '../services/paymentService';
import {
  adjustInventoryAtomic,
  deleteBannerAdmin,
  deleteCategoryAdmin,
  deleteCouponAdmin,
  deleteDeliveryZoneAdmin,
  deleteProductAdmin,
  duplicateProduct,
  getAllCouponsAdmin,
  getAllOrdersAdmin,
  getAllProductsAdmin,
  getAllProfilesAdmin,
  getAllUserRolesAdmin,
  getBanners,
  getCategories,
  getDeliveryZones,
  getInventoryMovementsAdmin,
  saveBannerAdmin,
  saveCategoryAdmin,
  saveCouponAdmin,
  saveDeliveryZoneAdmin,
  saveProductWithInventory,
  saveStoreSettingsAdmin,
  seedDemoCatalogAdmin,
  setUserRoleAdmin,
  updateOrderStatusAdmin,
} from '../services/storeService';
import type {
  Banner,
  Category,
  Coupon,
  DeliveryZone,
  InventoryMovement,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Profile,
  StoreSettings,
  UserRole,
} from '../types/store';
import {
  AdminCategoriesSection,
  AdminInventorySection,
  AdminProductsSection,
  AdminPromotionsSection,
} from '../components/admin/AdminCatalogInventorySections';
import {
  AdminBannersSection,
  AdminCouponsSection,
  AdminCustomersSection,
  AdminOrdersSection,
  AdminReportsSection,
  AdminSettingsSection,
} from '../components/admin/AdminOperationsSections';
import { AdminProductModal } from '../components/admin/AdminProductModal';
import { AdminGoogleLoginCard } from '../components/AdminGoogleLoginModal';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'promotions'
  | 'banners'
  | 'reports'
  | 'settings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Produtos', icon: Coffee },
  { id: 'categories', label: 'Categorias', icon: FolderTree },
  { id: 'inventory', label: 'Estoque', icon: Boxes },
  { id: 'orders', label: 'Pedidos', icon: Package },
  { id: 'customers', label: 'Clientes', icon: Users },
  { id: 'coupons', label: 'Cupons', icon: Ticket },
  { id: 'promotions', label: 'Promoções', icon: Percent },
  { id: 'banners', label: 'Banners', icon: Image },
  { id: 'reports', label: 'Relatórios', icon: BarChart3 },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

interface AdminDashboardPageProps {
  settings: StoreSettings;
  onBackToStore: () => void;
  onStoreDataChanged: () => Promise<void>;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  settings,
  onBackToStore,
  onStoreDataChanged,
}) => {
  const { user, isAdmin, firebaseAdminReady, adminGisSession, signInWithGoogle, signingIn } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [syncNotice, setSyncNotice] = useState(false);

  const adminUid = user?.uid || adminGisSession?.email || 'tarciocastelo@gmail.com';
  const adminEmail = user?.email || adminGisSession?.email || 'tarciocastelo@gmail.com';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setSyncNotice(false);
    try {
      const [prods, cats, movs, ords, profs, rls, coups, bans, zns] = await Promise.all([
        getAllProductsAdmin(),
        getCategories(true),
        getInventoryMovementsAdmin(),
        getAllOrdersAdmin(),
        getAllProfilesAdmin(),
        getAllUserRolesAdmin(),
        getAllCouponsAdmin(),
        getBanners(true),
        getDeliveryZones(true),
      ]);
      setProducts(prods);
      setCategories(cats);
      setMovements(movs);
      setOrders(ords);
      setProfiles(profs);
      setRoles(rls);
      setCoupons(coups);
      setBanners(bans);
      setZones(zns);
    } catch (err) {
      console.error('Erro ao carregar dados administrativos:', err);
      setSyncNotice(true);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const metrics = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const monthKey = now.toISOString().slice(0, 7);

    let dailyRevenue = 0;
    let monthlyRevenue = 0;
    let pendingOrders = 0;

    const chartDays: { label: string; dateKey: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      chartDays.push({
        label: d.toLocaleDateString('pt-BR', { weekday: 'short' }),
        dateKey: d.toISOString().slice(0, 10),
        total: 0,
      });
    }

    for (const o of orders) {
      if (o.status === 'cancelado') continue;
      if (['recebido', 'aguardando_pagamento', 'pago', 'em_preparacao'].includes(o.status)) {
        pendingOrders++;
      }
      const createdIso =
        o.createdAt && typeof (o.createdAt as { toDate?: () => Date }).toDate === 'function'
          ? (o.createdAt as { toDate: () => Date }).toDate().toISOString()
          : '';
      const dKey = createdIso.slice(0, 10);
      if (dKey === todayKey) dailyRevenue += o.total;
      if (createdIso.slice(0, 7) === monthKey) monthlyRevenue += o.total;
      const daySlot = chartDays.find((c) => c.dateKey === dKey);
      if (daySlot) daySlot.total += o.total;
    }

    const lowStockCount = products.filter((p) => p.stockAvailable <= p.minStock).length;
    const topProducts = [...products]
      .sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
      .slice(0, 5);

    const maxChart = Math.max(1, ...chartDays.map((c) => c.total));

    return {
      dailyRevenue,
      monthlyRevenue,
      totalOrders: orders.length,
      pendingOrders,
      lowStockCount,
      customerCount: profiles.length,
      topProducts,
      chartDays,
      maxChart,
    };
  }, [orders, products, profiles]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8F4EC] flex flex-col items-center justify-center p-6 gap-5">
        <AdminGoogleLoginCard isModal={false} onOpenAdminPanel={loadAdminData} />
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 rounded-lg border border-[#493326]/20 bg-white px-5 py-2.5 text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para a loja
        </button>
      </div>
    );
  }

  const refreshAll = async () => {
    await Promise.all([loadAdminData(), onStoreDataChanged()]);
  };

  return (
    <div className="min-h-screen bg-[#F8F4EC] text-[#2B1B14]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#493326]/10">
          <div>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#493326] hover:text-[#2B1B14] mb-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar para a loja virtual
            </button>
            <h1 className="font-display text-3xl font-semibold">Painel Administrativo — {settings.brandName}</h1>
          </div>

          {products.length === 0 && !loading && !syncNotice && (
            <button
              type="button"
              onClick={async () => {
                await seedDemoCatalogAdmin(adminUid);
                await refreshAll();
              }}
              className="rounded-lg bg-[#C49A54] px-4 py-2.5 text-xs font-semibold text-[#2B1B14] hover:bg-[#d2aa65]"
            >
              Publicar catálogo inicial de demonstração
            </button>
          )}
        </div>

        {(syncNotice || !firebaseAdminReady) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C49A54]/50 bg-white px-4 py-3 text-xs text-[#493326]">
            <span>
              Conectado como <strong>{adminEmail}</strong>. Sincronize com a conta Google do banco de dados caso os registros ainda não tenham carregado.
            </span>
            <button
              type="button"
              disabled={signingIn}
              onClick={async () => {
                await signInWithGoogle();
                await loadAdminData();
              }}
              className="rounded-lg bg-[#2B1B14] px-3.5 py-2 font-medium text-[#F8F4EC] hover:bg-[#493326]"
            >
              {signingIn ? 'Sincronizando...' : 'Sincronizar banco de dados'}
            </button>
          </div>
        )}

        {/* Mobile Horizontal Tabs */}
        <div className="lg:hidden flex gap-2 overflow-x-auto py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'bg-[#2B1B14] text-[#F8F4EC]'
                    : 'bg-white text-[#493326] border border-[#493326]/15'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 rounded-xl bg-white p-3 border border-[#493326]/10 sticky top-24 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#2B1B14] text-[#F8F4EC]'
                      : 'text-[#493326] hover:bg-[#F8F4EC]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#C49A54]' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Admin Content */}
          <section className="lg:col-span-9 min-w-0">
            {loading ? (
              <div className="rounded-xl bg-white p-10 text-center text-sm text-[#493326] border border-[#493326]/10">
                Carregando dados administrativos...
              </div>
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
                        <p className="text-xs text-[#493326]/75">Faturamento hoje</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums">
                          {formatBRL(metrics.dailyRevenue)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
                        <p className="text-xs text-[#493326]/75">Faturamento mensal</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums">
                          {formatBRL(metrics.monthlyRevenue)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
                        <p className="text-xs text-[#493326]/75">Total de pedidos</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums">{metrics.totalOrders}</p>
                      </div>
                      <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
                        <p className="text-xs text-[#493326]/75">Pedidos pendentes</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums">{metrics.pendingOrders}</p>
                      </div>
                      <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
                        <p className="text-xs text-[#493326]/75">Alertas estoque baixo</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-800">
                          {metrics.lowStockCount}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-5 border border-[#493326]/10">
                        <p className="text-xs text-[#493326]/75">Clientes cadastrados</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums">{metrics.customerCount}</p>
                      </div>
                    </div>

                    {/* Sales Chart + Top Selling */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      <div className="lg:col-span-7 rounded-xl bg-white p-6 border border-[#493326]/10">
                        <h3 className="font-display text-xl font-semibold">Vendas nos últimos 7 dias</h3>
                        <div className="mt-6 flex items-end gap-3 h-44">
                          {metrics.chartDays.map((day) => {
                            const pct = Math.max(4, Math.round((day.total / metrics.maxChart) * 100));
                            return (
                              <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                                <span className="text-[10px] text-[#493326] tabular-nums">
                                  {day.total > 0 ? formatBRL(day.total) : '—'}
                                </span>
                                <div
                                  className="w-full rounded-t-md bg-[#2B1B14] transition-all"
                                  style={{ height: `${pct}%` }}
                                />
                                <span className="text-xs text-[#493326] capitalize">{day.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="lg:col-span-5 rounded-xl bg-white p-6 border border-[#493326]/10">
                        <h3 className="font-display text-xl font-semibold">Produtos mais vendidos</h3>
                        <div className="mt-4 space-y-3">
                          {metrics.topProducts.length === 0 ? (
                            <p className="text-xs text-[#493326]">Nenhum produto cadastrado ainda.</p>
                          ) : (
                            metrics.topProducts.map((p) => (
                              <div key={p.id} className="flex items-center justify-between gap-3 text-sm border-b border-[#493326]/10 pb-2">
                                <span className="truncate font-medium">{p.name}</span>
                                <span className="text-xs text-[#493326] tabular-nums shrink-0">
                                  {p.salesCount || 0} un.
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'products' && (
                  <AdminProductsSection
                    products={products}
                    categories={categories}
                    onAddProduct={() => {
                      setEditingProduct(null);
                      setProductModalOpen(true);
                    }}
                    onEditProduct={(p) => {
                      setEditingProduct(p);
                      setProductModalOpen(true);
                    }}
                    onDuplicateProduct={async (p) => {
                      await duplicateProduct(p, adminUid);
                      await refreshAll();
                    }}
                    onToggleActive={async (p) => {
                      await saveProductWithInventory({ ...p, active: !p.active }, adminUid, p);
                      await refreshAll();
                    }}
                    onDeleteProduct={async (id) => {
                      await deleteProductAdmin(id);
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'categories' && (
                  <AdminCategoriesSection
                    categories={categories}
                    onSaveCategory={async (cat, existingId) => {
                      await saveCategoryAdmin(cat, existingId);
                      await refreshAll();
                    }}
                    onDeleteCategory={async (id) => {
                      await deleteCategoryAdmin(id);
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'inventory' && (
                  <AdminInventorySection
                    products={products}
                    movements={movements}
                    onAdjustStock={async ({ product, type, quantity, reason }) => {
                      await adjustInventoryAtomic({
                        product,
                        type,
                        quantity,
                        reason,
                        adminUid,
                      });
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'orders' && (
                  <AdminOrdersSection
                    orders={orders}
                    onUpdateOrder={async (params: {
                      order: Order;
                      status: OrderStatus;
                      paymentStatus: PaymentStatus;
                      trackingCode: string | null;
                      note: string;
                    }) => {
                      await updateOrderStatusAdmin({
                        ...params,
                        adminEmail,
                      });
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'customers' && (
                  <AdminCustomersSection
                    profiles={profiles}
                    roles={roles}
                    orders={orders}
                    onSetRole={async (uid, email, role) => {
                      await setUserRoleAdmin(uid, email, role);
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'coupons' && (
                  <AdminCouponsSection
                    coupons={coupons}
                    onSaveCoupon={async (coupon, existingId) => {
                      await saveCouponAdmin(coupon, existingId);
                      await refreshAll();
                    }}
                    onDeleteCoupon={async (id) => {
                      await deleteCouponAdmin(id);
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'promotions' && (
                  <AdminPromotionsSection
                    products={products}
                    onQuickUpdateProduct={async (p, changes) => {
                      await saveProductWithInventory({ ...p, ...changes }, adminUid, p);
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'banners' && (
                  <AdminBannersSection
                    banners={banners}
                    onSaveBanner={async (banner, existingId) => {
                      await saveBannerAdmin(banner, existingId);
                      await refreshAll();
                    }}
                    onDeleteBanner={async (id) => {
                      await deleteBannerAdmin(id);
                      await refreshAll();
                    }}
                  />
                )}

                {activeTab === 'reports' && (
                  <AdminReportsSection orders={orders} products={products} />
                )}

                {activeTab === 'settings' && (
                  <AdminSettingsSection
                    settings={settings}
                    zones={zones}
                    onSaveSettings={async (next) => {
                      await saveStoreSettingsAdmin(next);
                      await refreshAll();
                    }}
                    onSaveZone={async (zone, existingId) => {
                      await saveDeliveryZoneAdmin(zone, existingId);
                      await refreshAll();
                    }}
                    onDeleteZone={async (id) => {
                      await deleteDeliveryZoneAdmin(id);
                      await refreshAll();
                    }}
                    onSeedDemo={async () => {
                      await seedDemoCatalogAdmin(adminUid);
                      await refreshAll();
                    }}
                  />
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {productModalOpen && (
        <AdminProductModal
          product={editingProduct}
          categories={categories}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={async (payload, existing) => {
            await saveProductWithInventory(payload, adminUid, existing);
            await refreshAll();
          }}
        />
      )}
    </div>
  );
};
