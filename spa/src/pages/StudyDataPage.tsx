import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { loadClassicScript } from '@/host/scriptLoader';
import { studyDataMarkup } from '@/pages/studyDataMarkup';
import { mountStudyDataController } from '@/pages/studyDataController';
import '@/styles/studyData.css';

export function StudyDataPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const legacyStyles = [
      '/webview-assets/study-data-15f5ff2e27e196f83609.css',
      '/webview-assets/study-data-57b310fec25d0646f5f8.css',
      '/webview-assets/study-data-9b516bfd2a24586e6e3f.css',
      '/webview-assets/study-data-eb8a4c90235f88769ba1.css',
      '/webview-assets/study-data-11b3927942719bb7d7e6.css',
      '/webview-assets/study-data-5b0cb794468c41255852.css',
    ];
    const styleNodes = legacyStyles.map((href) => {
      let node = document.head.querySelector<HTMLLinkElement>(`link[data-study-data-style="${href}"]`);
      if (!node) {
        node = document.createElement('link');
        node.rel = 'stylesheet';
        node.href = href;
        node.dataset.studyDataStyle = href;
        document.head.append(node);
      }
      return node;
    });
    return () => styleNodes.forEach((node) => node.remove());
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cleanup: (() => void) | undefined;
    let disposed = false;
    const dependencies: string[] = [];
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
      cleanup = mountStudyDataController(root, {
        navigateInternal: navigate,
        navigateLegacy,
        search: location.search,
        queryClient,
      });
    }).catch((error) => console.error('StudyData controller dependencies failed', error));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-studyData">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: studyDataMarkup }} />
    </div>
  );
}
