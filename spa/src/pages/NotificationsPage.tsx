import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { notificationsMarkup } from '@/pages/notificationsMarkup';
import { mountNotificationsController } from '@/pages/notificationsController';
import '@/styles/notifications.css';

export function NotificationsPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const navigateLegacy = (value: string) => {
      const resolved = resolveLegacyLocation(value);
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };
    return mountNotificationsController(root, {
      navigateInternal: navigate,
      navigateLegacy,
      search: location.search,
      queryClient,
    });
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-notifications">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: notificationsMarkup }} />
    </div>
  );
}
