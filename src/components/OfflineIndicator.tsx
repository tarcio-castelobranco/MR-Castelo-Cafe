import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#2B1B14] px-3.5 py-2 text-xs font-medium text-[#F8F4EC] shadow-lg border border-[#C49A54]/40">
      <WifiOff className="h-3.5 w-3.5 text-[#C49A54]" />
      <span>Modo offline — exibindo catálogo salvo em cache.</span>
    </div>
  );
};
