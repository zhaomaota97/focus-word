import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { loadClassicScript } from '@/host/scriptLoader';
import { accountDestroyWebMarkup } from '@/pages/accountDestroyWebMarkup';
import { mountAccountDestroyWebController } from '@/pages/accountDestroyWebController';
import '@/styles/accountDestroyWeb.css';

export function AccountDestroyWebPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cleanup: (() => void) | undefined;
    let disposed = false;
    const dependencies: string[] = ["/account-flow.js"];
    const navigateLegacy = (value: string) => {
      const resolved = resolveLegacyLocation(value);
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };
    const loadDependencies = async () => {
      for (const src of dependencies) await loadClassicScript(src);
    };
    void loadDependencies().then(() => {
      if (disposed) return;
      cleanup = mountAccountDestroyWebController(root, {
        navigateInternal: navigate,
        navigateLegacy,
        search: location.search,
        queryClient,
      });
    }).catch((error) => console.error('AccountDestroyWeb controller dependencies failed', error));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-accountDestroyWeb">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: accountDestroyWebMarkup }} />
    </div>
  );
}
