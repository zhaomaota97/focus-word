import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { CapturedStyleLinks } from '@/host/CapturedStyleLinks';
import { discoverMarkup } from '@/pages/discoverMarkup';
import { mountDiscoverController } from '@/pages/discoverController';
import '@/styles/discover.css';

const CAPTURED_STYLES = [
  '/webview-assets/15f5ff2e27e196f83609.css',
  '/webview-assets/57b310fec25d0646f5f8.css',
  '/webview-assets/9b516bfd2a24586e6e3f.css',
  '/webview-assets/eb8a4c90235f88769ba1.css',
  '/webview-assets/11b3927942719bb7d7e6.css',
  '/webview-assets/340bc9e5750326f2a732.css',
  '/webview-assets/3e94a2ede7570521fa81.css',
] as const;

export function DiscoverPage() {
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
    return mountDiscoverController(root, {
      navigateInternal: navigate,
      navigateLegacy,
      search: location.search,
      queryClient,
    });
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-discover">
      <CapturedStyleLinks hrefs={CAPTURED_STYLES} />
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: discoverMarkup }} />
    </div>
  );
}
