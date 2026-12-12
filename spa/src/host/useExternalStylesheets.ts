import { useEffect } from 'react';

export function useExternalStylesheets(hrefs: string[]): void {
  useEffect(() => {
    const nodes = hrefs.map((href) => {
      const existing = document.querySelector<HTMLLinkElement>(`link[data-spa-external-style="${href}"]`);
      if (existing) return { node: existing, created: false };
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset.spaExternalStyle = href;
      document.head.appendChild(link);
      return { node: link, created: true };
    });
    return () => {
      for (const item of nodes) {
        if (item.created) item.node.remove();
      }
    };
  }, [hrefs.join('|')]);
}
