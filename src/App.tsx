import React, { useCallback, useEffect, useState } from 'react';
import { AdminGoogleLoginModal } from './components/AdminGoogleLoginModal';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type AppRoute } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_DELIVERY_ZONES,
  DEFAULT_DEMO_PRODUCTS,
  DEFAULT_HERO_BANNER,
  DEFAULT_STORE_SETTINGS,
} from './lib/demoSeed';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CustomerAccountPage } from './pages/CustomerAccountPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import {
  getActiveCoupons,
  getActiveProducts,
  getBanners,
  getCategories,
  getDeliveryZones,
  getStoreSettings,
} from './services/storeService';
import type {
  Banner,
  Category,
  Coupon,
  DeliveryZone,
  Product,
  StoreSettings,
} from './types/store';

function StorefrontShell() {
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [banners, setBanners] = useState<Banner[]>([DEFAULT_HERO_BANNER]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEFAULT_DEMO_PRODUCTS);
  const [zones, setZones] = useState<DeliveryZone[]>(DEFAULT_DELIVERY_ZONES);
  const [coupons, setCoupons] = useState<Coupon[]>(DEFAULT_COUPONS);
  const [usingDemoFallback, setUsingDemoFallback] = useState(true);

  const loadStoreData = useCallback(async () => {
    try {
      const [s, b, c, p, z, cp] = await Promise.all([
        getStoreSettings(),
        getBanners(),
        getCategories(),
        getActiveProducts(),
        getDeliveryZones(),
        getActiveCoupons(),
      ]);

      setSettings(s);
      if (b.length > 0) setBanners(b);
      if (c.length > 0) setCategories(c);
      if (z.length > 0) setZones(z);
      if (cp.length > 0) setCoupons(cp);

      if (p.length > 0) {
        setProducts(p);
        setUsingDemoFallback(false);
      } else {
        setProducts(DEFAULT_DEMO_PRODUCTS);
        setUsingDemoFallback(true);
      }
    } catch (err) {
      console.error('Erro ao carregar catálogo da loja:', err);
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  const handleNavigate = useCallback((nextRoute: AppRoute, hash?: string) => {
    setRoute(nextRoute);
    if (hash) {
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const selectedProduct =
    route.page === 'product'
      ? products.find((p) => p.id === route.productId) || products[0]
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F4EC]">
      <Header
        settings={settings}
        route={route}
        onNavigate={handleNavigate}
        onOpenAdminLogin={() => setAdminLoginOpen(true)}
      />

      <div className="flex-1">
        {route.page === 'home' && (
          <HomePage
            settings={settings}
            banners={banners}
            categories={categories}
            products={products}
            coupons={coupons}
            usingDemoFallback={usingDemoFallback}
            onSelectProduct={(prod) => handleNavigate({ page: 'product', productId: prod.id })}
            onGoAccount={() => handleNavigate({ page: 'account' })}
            onOpenAdminLogin={() => setAdminLoginOpen(true)}
          />
        )}

        {route.page === 'product' && selectedProduct && (
          <ProductDetailPage
            product={selectedProduct}
            allProducts={products}
            onBack={() => handleNavigate({ page: 'home' }, 'catalogo')}
            onSelectProduct={(prod) => handleNavigate({ page: 'product', productId: prod.id })}
          />
        )}

        {route.page === 'checkout' && (
          <CheckoutPage
            settings={settings}
            zones={zones}
            onBack={() => handleNavigate({ page: 'home' }, 'catalogo')}
            onOrderComplete={() => handleNavigate({ page: 'account' })}
            onCatalogRefresh={loadStoreData}
          />
        )}

        {route.page === 'account' && (
          <CustomerAccountPage
            onBack={() => handleNavigate({ page: 'home' })}
            onGoAdmin={() => handleNavigate({ page: 'admin' })}
            onOpenAdminLogin={() => setAdminLoginOpen(true)}
          />
        )}

        {route.page === 'admin' && (
          <AdminDashboardPage
            settings={settings}
            onBackToStore={() => handleNavigate({ page: 'home' })}
            onStoreDataChanged={loadStoreData}
          />
        )}
      </div>

      <CartDrawer
        settings={settings}
        zones={zones}
        demoCoupons={usingDemoFallback ? DEFAULT_COUPONS : []}
        onCheckout={() => handleNavigate({ page: 'checkout' })}
      />

      <AdminGoogleLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onOpenAdminPanel={() => handleNavigate({ page: 'admin' })}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <StorefrontShell />
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
