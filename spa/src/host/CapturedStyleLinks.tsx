import { useLayoutEffect } from 'react';

interface CapturedStyleLinksProps {
  hrefs: readonly string[];
}

/** Loads captured WebView stylesheets without passing root-relative URLs through Vite. */
export function CapturedStyleLinks({ hrefs }: CapturedStyleLinksProps) {
  useLayoutEffect(() => {
    const anchor = document.head.querySelector<HTMLElement>('link[rel="stylesheet"], style');
    const existing = new Set(
      Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[data-captured-webview-style]'))
        .map((link) => link.dataset.capturedWebviewStyle || ''),
    );
    const nodes = hrefs.flatMap((href) => {
      if (existing.has(href)) return [];
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset.capturedWebviewStyle = href;
      document.head.insertBefore(link, anchor);
      existing.add(href);
      return [link];
    });
    return () => nodes.forEach((node) => node.remove());
  }, [hrefs]);
  return null;
}
