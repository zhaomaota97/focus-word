import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { useSessionStore } from '@/stores/sessionStore';
import { settingsMarkup } from '@/pages/settingsMarkup';
import { mountSettingsController } from '@/pages/settingsController';
import '@/styles/settings.css';

export function SettingsPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const clearSession = useSessionStore((state) => state.clear);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const navigateLegacy = (value: string) => {
      const resolved = resolveLegacyLocation(value);
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };
    return mountSettingsController(root, {
      navigateInternal: navigate,
      navigateLegacy,
      search: location.search,
      queryClient,
      onLogout: () => {
        clearSession();
        queryClient.clear();
        navigate('/login', { replace: true });
      },
    });
  }, [navigate, queryClient, clearSession, location.search]);

  return (
    <div className="spa-settings">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: settingsMarkup }} />
    </div>
  );
}
