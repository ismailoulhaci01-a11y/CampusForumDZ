import { WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-700 px-4 py-2 text-xs font-medium text-white text-center"
      role="status"
      aria-live="assertive"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{t.offlineBanner}</span>
    </div>
  );
}
