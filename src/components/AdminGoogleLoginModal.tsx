import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

// ============================================================================
// 1. CONFIGURAÇÃO DO CLIENT ID DO GOOGLE (OAuth 2.0)
// Substitua 'SEU_CLIENT_ID_DO_GOOGLE_AQUI' pelo Client ID gerado no
// Google Cloud Console (ou configure VITE_GOOGLE_CLIENT_ID no ambiente).
// ============================================================================
const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || '328396787659-pjejinucpua332812v429uql31h8adlu.apps.googleusercontent.com';

// ============================================================================
// 2. LISTA DE GMAILS DE ADMINISTRADORES AUTORIZADOS
// Apenas os e-mails listados abaixo têm permissão para concluir o login admin.
// Mantenha a mesma lista configurada também no backend (server.ts).
// ============================================================================
const ADMINISTRADORES_AUTORIZADOS: string[] = [
  'tarciocastelo@gmail.com',
].map((email) => email.trim().toLowerCase());

interface GoogleJwtPayload {
  name?: string;
  email?: string;
  picture?: string;
  email_verified?: boolean;
  sub?: string;
  exp?: number;
}

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      locale?: string;
      width?: number;
    }
  ) => void;
  disableAutoSelect: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

/**
 * Decodifica o payload JSON do token JWT retornado pelo Google Identity Services.
 * Atenção: a decodificação no navegador serve apenas para leitura prévia dos
 * dados visuais. A validação da assinatura DEVE ocorrer sempre no servidor.
 */
function decodeGoogleJwtPayload(tokenJwt: string): GoogleJwtPayload | null {
  try {
    const parts = tokenJwt.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as GoogleJwtPayload;
  } catch {
    return null;
  }
}

function getSafeAvatarUrl(url?: string | null): string {
  if (!url) return '';
  return url.startsWith('https://') ? url : '';
}

interface AdminGoogleLoginContentProps {
  onClose?: () => void;
  onOpenAdminPanel: () => void;
  isModal?: boolean;
}

export const AdminGoogleLoginCard: React.FC<AdminGoogleLoginContentProps> = ({
  onClose,
  onOpenAdminPanel,
  isModal = false,
}) => {
  const {
    user,
    profile,
    isAdmin,
    firebaseAdminReady,
    signingIn,
    adminGisSession,
    setAdminGisSession,
    signInWithGoogle,
    signInWithGoogleIdToken,
    signOutUser,
  } = useAuth();

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const [gsiReady, setGsiReady] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isClientIdConfigured =
    Boolean(GOOGLE_CLIENT_ID) && GOOGLE_CLIENT_ID !== 'SEU_CLIENT_ID_DO_GOOGLE_AQUI';

  const handleCredentialResponse = useCallback(
    async (response: GoogleCredentialResponse) => {
      setAuthError(null);
      const tokenJwt = response.credential;
      if (!tokenJwt) {
        setAuthError('Não foi possível receber a credencial do Google.');
        return;
      }

      // Decodificação básica no frontend para exibição/triagem inicial
      const decoded = decodeGoogleJwtPayload(tokenJwt);
      const email = (decoded?.email || '').trim().toLowerCase();
      const name = (decoded?.name || email || 'Administrador').trim();
      const picture = getSafeAvatarUrl(decoded?.picture);

      if (!email || !decoded?.email_verified) {
        setAuthError('Conta Google sem e-mail verificado.');
        return;
      }

      // Verifica se o Gmail pertence à lista de administradores autorizados
      if (!ADMINISTRADORES_AUTORIZADOS.includes(email)) {
        setAuthError(
          `Acesso não autorizado para ${email}. Apenas os endereços Gmail autorizados podem entrar.`
        );
        return;
      }

      setVerifying(true);
      try {
        // ====================================================================
        // VALIDAÇÃO SEGURA NO BACKEND (/api/auth/google)
        // Envia o token JWT (`credential`) ao servidor Express para validar a
        // assinatura RSA oficial do Google (JWKS), audiência (Client ID),
        // expiração e a lista de Gmails autorizados antes de emitir a sessão.
        // ====================================================================
        const backendResponse = await fetch('/api/auth/google', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ credential: tokenJwt }),
        });

        const data = (await backendResponse.json()) as {
          authorized?: boolean;
          sessionToken?: string;
          error?: string;
          admin?: {
            name: string;
            email: string;
            picture: string;
          };
        };

        if (!backendResponse.ok || !data.authorized || !data.sessionToken) {
          setAuthError(
            data.error || 'Falha na verificação de segurança do token no servidor.'
          );
          return;
        }

        // Salva o estado da sessão autenticada na memória da aplicação React
        setAdminGisSession({
          name: data.admin?.name || name,
          email: data.admin?.email || email,
          picture: getSafeAvatarUrl(data.admin?.picture) || picture,
          sessionToken: data.sessionToken,
        });

        // Sincroniza automaticamente a credencial com o Firebase Auth para acesso ao painel
        await signInWithGoogleIdToken(tokenJwt);
      } catch {
        setAuthError('Erro de conexão ao validar autenticação no servidor.');
      } finally {
        setVerifying(false);
      }
    },
    [setAdminGisSession, signInWithGoogleIdToken]
  );

  // Carrega dinamicamente o script oficial https://accounts.google.com/gsi/client
  useEffect(() => {
    if (!isClientIdConfigured) return;

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    const onScriptLoaded = () => {
      setGsiReady(Boolean(window.google?.accounts?.id));
    };

    if (existingScript) {
      if (window.google?.accounts?.id) {
        setGsiReady(true);
      } else {
        existingScript.addEventListener('load', onScriptLoaded);
      }
      return () => {
        existingScript.removeEventListener('load', onScriptLoaded);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', onScriptLoaded);
    document.head.appendChild(script);

    return () => {
      script.removeEventListener('load', onScriptLoaded);
    };
  }, [isClientIdConfigured]);

  // Inicializa e renderiza o botão oficial do Google Sign-In
  useEffect(() => {
    if (!isClientIdConfigured || !gsiReady || !googleBtnRef.current) return;
    if (adminGisSession) return;

    const googleId = window.google?.accounts?.id;
    if (!googleId) return;

    googleBtnRef.current.replaceChildren();
    googleId.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleCredentialResponse,
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    googleId.renderButton(googleBtnRef.current, {
      theme: 'filled_black',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
      locale: 'pt-BR',
      width: 320,
    });
  }, [isClientIdConfigured, gsiReady, adminGisSession, handleCredentialResponse]);

  const handleLogout = async () => {
    setAuthError(null);
    window.google?.accounts?.id?.disableAutoSelect();
    await signOutUser();
  };

  // Perfil autenticado exibido após login (GIS verificado ou Firebase Admin)
  const activeAdminDisplay = adminGisSession
    ? {
        name: adminGisSession.name,
        email: adminGisSession.email,
        picture: adminGisSession.picture,
      }
    : user && isAdmin
      ? {
          name: profile?.displayName || user.displayName || 'Administrador',
          email: user.email || '',
          picture: getSafeAvatarUrl(user.photoURL),
        }
      : null;

  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-8 border border-[#493326]/15 shadow-xl text-[#2B1B14]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2B1B14] text-[#C49A54]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold leading-tight">
              Acesso Administrativo
            </h2>
            <p className="text-xs text-[#493326]">
              Exclusivo para administradores autorizados
            </p>
          </div>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de login"
            className="rounded-lg p-2 text-[#493326] hover:bg-[#E9DCC8]/40 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {activeAdminDisplay ? (
        <div className="mt-6 space-y-5">
          <div className="flex items-center gap-3.5 rounded-xl border border-[#493326]/10 bg-[#F8F4EC] p-4">
            {activeAdminDisplay.picture ? (
              <img
                src={activeAdminDisplay.picture}
                alt={activeAdminDisplay.name}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-full object-cover border border-[#C49A54]"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2B1B14] text-sm font-semibold text-[#C49A54]">
                {activeAdminDisplay.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#2B1B14] truncate">
                {activeAdminDisplay.name}
              </p>
              <p className="text-xs text-[#493326] truncate">{activeAdminDisplay.email}</p>
              <p className="mt-1 text-[11px] font-medium text-emerald-800">
                Administrador autorizado
              </p>
            </div>
          </div>

          {!firebaseAdminReady && (
            <div className="rounded-xl border border-[#C49A54]/45 bg-[#F8F4EC] p-3.5 space-y-2.5 text-xs text-[#493326]">
              <p>
                Sua sessão de administrador está autorizada. Se precisar editar produtos ou pedidos diretamente no banco de dados, sincronize também com o Firebase:
              </p>
              <button
                type="button"
                disabled={signingIn}
                onClick={signInWithGoogle}
                className="w-full min-h-[40px] rounded-lg border border-[#493326]/20 bg-white px-4 py-2 text-xs font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40 transition-colors"
              >
                {signingIn ? 'Sincronizando...' : 'Sincronizar banco de dados (tarciocastelo@gmail.com)'}
              </button>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onOpenAdminPanel();
                  onClose?.();
                }}
                className="w-full min-h-[44px] rounded-lg bg-[#2B1B14] px-4 py-2.5 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326] transition-colors"
              >
                Abrir Painel Administrativo
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#493326]/20 bg-white px-4 py-2 text-xs font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/40 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sair / Logout
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-[#493326] leading-relaxed">
            Entre com sua conta <strong>Gmail autorizada</strong> para gerenciar catálogo, estoque, pedidos e configurações da MR Castelo Café.
          </p>

          {user && !isAdmin && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 space-y-2">
              <p>
                A conta conectada ({user.email}) não possui autorização de administrador.
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="font-semibold underline hover:text-red-950"
              >
                Sair desta conta e tentar outro Gmail
              </button>
            </div>
          )}

          {authError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {authError}
            </p>
          )}

          {/* Container oficial do botão Google Sign-In (GIS) */}
          {isClientIdConfigured ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#493326]/10 bg-[#F8F4EC] p-4 space-y-2">
              <div ref={googleBtnRef} className="min-h-[44px] flex items-center justify-center" />
              {verifying && (
                <p className="text-xs text-[#493326]">Validando credencial no servidor...</p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[#C49A54]/45 bg-[#F8F4EC] p-4 space-y-3">
              <p className="text-xs text-[#493326] leading-relaxed">
                Para ativar o botão oficial do Google Identity Services, substitua{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#2B1B14]">
                  SEU_CLIENT_ID_DO_GOOGLE_AQUI
                </code>{' '}
                pelo seu Client ID OAuth 2.0 (ou configure{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#2B1B14]">
                  VITE_GOOGLE_CLIENT_ID
                </code>
                ).
              </p>

              <button
                type="button"
                disabled={signingIn}
                onClick={signInWithGoogle}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#493326]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/35 transition-colors shadow-xs"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {signingIn ? 'Conectando...' : 'Entrar com o Google'}
              </button>
            </div>
          )}

          <p className="text-[11px] text-[#493326]/80 text-center">
            Apenas administradores pré-autorizados têm acesso liberado.
          </p>
        </div>
      )}
    </div>
  );
};

interface AdminGoogleLoginModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAdminPanel: () => void;
}

export const AdminGoogleLoginModal: React.FC<AdminGoogleLoginModalProps> = ({
  open,
  onClose,
  onOpenAdminPanel,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Login de Administrador com Google"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
    >
      <AdminGoogleLoginCard
        isModal
        onClose={onClose}
        onOpenAdminPanel={onOpenAdminPanel}
      />
    </div>
  );
};
