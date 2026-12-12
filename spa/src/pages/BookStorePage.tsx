import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { loadClassicScript } from '@/host/scriptLoader';
import { bookStoreMarkup } from '@/pages/bookStoreMarkup';
import { mountBookStoreController } from '@/pages/bookStoreController';
import '@/styles/bookStore.css';

export function BookStorePage({ pokedexMode = false }: { pokedexMode?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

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
      cleanup = mountBookStoreController(root, {
        navigateInternal: navigate,
        navigateLegacy,
        search: location.search,
        queryClient,
        pokedexMode,
      });
    }).catch((error) => console.error('BookStore controller dependencies failed', error));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [navigate, queryClient, location.search, pokedexMode]);

  return (
    <div className={`spa-bookStore${pokedexMode ? ' spa-pokedex-book-store' : ''}`}>
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: bookStoreMarkup }} />
    </div>
  );
}
