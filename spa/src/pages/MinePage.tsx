import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { mineMarkup } from '@/pages/mineMarkup';
import { mountMineController } from '@/pages/mineController';
import '@/styles/mine.css';

export function MinePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const navigateLegacy = (value: string) => {
      const resolved = resolveLegacyLocation(value);
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };
    return mountMineController(root, {
      navigateInternal: navigate,
      navigateLegacy,
      queryClient,
    });
  }, [navigate, queryClient]);

  return (
    <div className="spa-mine">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: mineMarkup }} />
    </div>
  );
}
