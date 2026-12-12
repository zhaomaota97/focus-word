import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { checkinMarkup } from '@/pages/checkinMarkup';
import { mountCheckinController } from '@/pages/checkinController';
import '@/styles/checkin.css';

export function CheckinPage() {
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
    return mountCheckinController(root, {
      navigateInternal: navigate,
      navigateLegacy,
      search: location.search,
      queryClient,
    });
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-checkin">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: checkinMarkup }} />
    </div>
  );
}
