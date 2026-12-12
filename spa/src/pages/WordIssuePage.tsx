import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { loadClassicScript } from '@/host/scriptLoader';
import { wordIssueMarkup } from '@/pages/wordIssueMarkup';
import { mountWordIssueController } from '@/pages/wordIssueController';
import '@/styles/wordIssue.css';

export function WordIssuePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cleanup: (() => void) | undefined;
    let disposed = false;
    const navigateLegacy = (value: string) => {
      const resolved = resolveLegacyLocation(value);
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };
    void Promise.resolve().then(() => {
      if (disposed) return;
      cleanup = mountWordIssueController(root, {
        navigateInternal: navigate,
        navigateLegacy,
        search: location.search,
        queryClient,
      });
    }).catch((error) => console.error('WordIssue controller failed', error));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-wordIssue">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: wordIssueMarkup }} />
    </div>
  );
}
