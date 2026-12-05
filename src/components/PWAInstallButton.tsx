import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'dark' | 'light' }> = ({ variant = 'dark' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClasses =
    variant === 'light'
      ? 'inline-flex items-center gap-2 rounded-lg border border-[#C49A54]/60 bg-[#2B1B14] px-4 py-2 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326] transition-colors whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 rounded-lg border border-[#493326]/25 bg-white px-4 py-2 text-xs font-medium text-[#2B1B14] hover:bg-[#E9DCC8]/50 transition-colors whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClasses}>
        <Download className="h-3.5 w-3.5 text-[#C49A54]" />
        Instalar aplicativo
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={buttonClasses}>
          <Smartphone className="h-3.5 w-3.5 text-[#C49A54]" />
          Instalar no iPhone
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-xl bg-white p-6 text-[#2B1B14] shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold">Instalar MR Castelo Café</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar"
                  className="rounded-lg p-1.5 text-[#493326] hover:bg-[#E9DCC8]/40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#493326]">
                1. Toque no botão <strong>Compartilhar</strong> na barra do Safari.
                <br />
                2. Role para baixo e selecione <strong>Adicionar à Tela de Início</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#2B1B14] py-2.5 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326]"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
