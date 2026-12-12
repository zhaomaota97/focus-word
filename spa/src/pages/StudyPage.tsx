import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { loadClassicScript } from '@/host/scriptLoader';
import { studyMarkup } from '@/pages/studyMarkup';
import { mountStudyController } from '@/pages/studyController';
import '@/styles/study.css';

export function StudyPage() {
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
    const loadDependencies = async () => {
      const scripts = [
        '/quick-ask-config.js',
        '/cloze-data.js',
        '/applet-order.js',
        '/study-order.js',
        '/vendor/lottie.min.js',
        '/spell-answer.js',
        '/draft-document.js',
      ];
      for (const src of scripts) await loadClassicScript(src);
    };
    void loadDependencies().then(() => {
      if (disposed) return;
      cleanup = mountStudyController(root, {
        navigateInternal: navigate,
        navigateLegacy,
        search: location.search,
        queryClient,
      });
    }).catch((error) => console.error('Study controller dependencies failed', error));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [navigate, queryClient, location.search]);

  return (
    <div className="spa-study">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: studyMarkup }} />
    </div>
  );
}
