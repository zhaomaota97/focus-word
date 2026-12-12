import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { CapturedStyleLinks } from '@/host/CapturedStyleLinks';
import { practiceMarkup } from '@/pages/practiceMarkup';
import { mountPracticeController } from '@/pages/practiceController';
import '@/styles/practice.css';

const CAPTURED_STYLES = [
  '/webview-assets/91d28f4427e5d84bd96f.css',
  '/webview-assets/8e36d1654526133c88db.css',
  '/webview-assets/a71112f63ab8116f9b46.css',
] as const;

export function PracticePage() {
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
    return mountPracticeController(root, {
      navigateInternal: navigate,
      navigateLegacy,
      search: location.search,
      queryClient,
    });
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-practice">
      <CapturedStyleLinks hrefs={CAPTURED_STYLES} />
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: practiceMarkup }} />
    </div>
  );
}
