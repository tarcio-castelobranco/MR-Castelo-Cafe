import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { PWAInstallButton } from './PWAInstallButton';
import type { StoreSettings } from '../types/store';

export type AppRoute =
  | { page: 'home' }
  | { page: 'product'; productId: string }
  | { page: 'checkout' }
  | { page: 'account' }
  | { page: 'admin' };

interface HeaderProps {
  settings: StoreSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute, hash?: string) => void;
  onOpenAdminLogin?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  route,
  onNavigate,
  onOpenAdminLogin,
}) => {
  const { isAdmin, user } = useAuth();
  const { totalItems, setDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const logoSrc =
    settings.logoUrl?.trim() || '/assets/aistudio/logo_castelo_fundo_transparente_a4fe2715.png';

  const handleLink = (nextRoute: AppRoute, hash?: string) => {
    setMobileOpen(false);
    onNavigate(nextRoute, hash);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#493326]/10 bg-[#F8F4EC]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={() => handleLink({ page: 'home' })}
          aria-label={settings.brandName || 'MR Castelo Café Gourmet'}
          className="flex items-center text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C49A54] rounded"
        >
          {!logoError ? (
            <img
              src={logoSrc}
              alt={settings.brandName || 'MR Castelo Café Gourmet'}
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-20 sm:h-24 md:h-28 w-auto object-contain drop-shadow-[0_1px_3px_rgba(43,27,20,0.35)]"
            />
          ) : (
            <span className="font-display text-2xl font-semibold tracking-tight text-[#2B1B14]">
              {settings.brandName || 'MR Castelo Café'}
            </span>
          )}
        </button>

        {/* Zone 2: 4-5 Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#493326]">
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' }, 'catalogo')}
            className="hover:text-[#2B1B14] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Catálogo
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' }, 'origem')}
            className="hover:text-[#2B1B14] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Origem
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' }, 'contato')}
            className="hover:text-[#2B1B14] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Contato
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'account' })}
            className={`hover:text-[#2B1B14] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              route.page === 'account' ? 'text-[#2B1B14] underline' : ''
            }`}
          >
            {user ? 'Minha Conta' : 'Entrar'}
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => handleLink({ page: 'admin' })}
              className={`hover:text-[#2B1B14] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                route.page === 'admin' ? 'text-[#C49A54] font-semibold underline' : ''
              }`}
            >
              Painel Admin
            </button>
          ) : (
            onOpenAdminLogin && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAdminLogin();
                }}
                className="hover:text-[#2B1B14] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Área Admin
              </button>
            )
          )}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2B1B14] px-4 py-2 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <ShoppingBag className="h-4 w-4 text-[#C49A54]" />
            <span className="tabular-nums">Sacola ({totalItems})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#493326]/20 p-2 text-[#2B1B14] min-h-[44px] min-w-[44px]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#493326]/10 bg-[#F8F4EC] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' }, 'catalogo')}
            className="block w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40"
          >
            Catálogo de Cafés
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' }, 'origem')}
            className="block w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40"
          >
            A Origem em Minas
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'home' }, 'contato')}
            className="block w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40"
          >
            Contato e Retirada
          </button>
          <button
            type="button"
            onClick={() => handleLink({ page: 'account' })}
            className="block w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40"
          >
            {user ? 'Minha Conta e Pedidos' : 'Entrar / Cadastrar'}
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => handleLink({ page: 'admin' })}
              className="block w-full rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#C49A54] bg-[#2B1B14]"
            >
              Painel Administrativo
            </button>
          ) : (
            onOpenAdminLogin && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAdminLogin();
                }}
                className="block w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40"
              >
                Área Admin (Google)
              </button>
            )
          )}
          <div className="pt-2">
            <PWAInstallButton />
          </div>
        </div>
      )}
    </header>
  );
};
