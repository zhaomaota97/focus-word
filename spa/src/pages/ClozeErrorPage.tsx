import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { clozeErrorMarkup } from '@/pages/clozeErrorMarkup';
import '@/styles/clozeError.css';

export function ClozeErrorPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const resolved = resolveLegacyLocation(anchor.getAttribute('href') || '');
      if (!resolved.internal && !resolved.external) return;
      event.preventDefault();
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, [navigate]);
  return (
    <div className="spa-clozeError">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: clozeErrorMarkup }} />
    </div>
  );
}
