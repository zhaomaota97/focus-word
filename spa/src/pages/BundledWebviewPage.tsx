import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import '@/styles/bundled-webview.css';

function sourceFor(pathname: string, search: string, articleId?: string): string | null {
  if (pathname === '/webview/vocab-quiz') return `/word-next/vocab-quiz/intro${search}`;
  if (pathname === '/webview/vocab-quiz/quiz') return `/word-next/vocab-quiz${search}`;
  if (pathname === '/vocab-size') return `/word-next/vocab-quiz${search}`;
  if (pathname === '/webview/words-table') return `/shanbay-web/words/app/words-table${search}`;
  if (pathname === '/webview/dictation') return `/word-next/word-table.dictation${search}`;
  if (pathname.startsWith('/webview/exam-article/') && articleId) {
    return `/shanbay-web/postgraduate/camp/partner/exam-article-v2/${encodeURIComponent(articleId)}${search}`;
  }
  return null;
}

function absoluteUrl(value: string, base: string): string {
  try { return new URL(value, new URL(base, location.origin)).href; } catch { return value; }
}

async function executeScript(script: HTMLScriptElement, source: string, register: (node: HTMLScriptElement) => void): Promise<void> {
  if (script.hasAttribute('nomodule')) return;
  const type = (script.getAttribute('type') || '').toLowerCase();
  if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) return;
  const replacement = document.createElement('script');
  for (const attribute of Array.from(script.attributes)) {
    if (attribute.name === 'src') replacement.setAttribute('src', absoluteUrl(attribute.value, source));
    else replacement.setAttribute(attribute.name, attribute.value);
  }
  replacement.async = false;
  if (script.src) {
    await new Promise<void>((resolve) => {
      replacement.onload = () => resolve();
      replacement.onerror = () => resolve();
      document.body.appendChild(replacement);
    });
  } else {
    replacement.textContent = script.textContent || '';
    document.body.appendChild(replacement);
  }
}

export function BundledWebviewPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const restoreDocumentRef = useRef<(() => void) | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { articleId } = useParams();
  const [sourceOverride, setSourceOverride] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sourceUrl, setSourceUrl] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const root = rootRef.current;
    if (!root) return;
    const source = sourceOverride || sourceFor(location.pathname, location.search, articleId);
    setSourceUrl(source || '');
    if (source) {
      window.location.replace(source);
      return;
    }
    if (!source) {
      setError('WebView source is not mapped.');
      setLoading(false);
      return;
    }
    const injectedHead: Node[] = [];
    const injectedScripts: HTMLScriptElement[] = [];
    const bodyClasses: string[] = [];
    const navigationApi = (window as unknown as {
      navigation?: {
        addEventListener: (type: string, listener: (event: Event & { destination?: { url?: string } }) => void) => void;
        removeEventListener: (type: string, listener: (event: Event & { destination?: { url?: string } }) => void) => void;
      };
    }).navigation;
    const scopedExam = source.startsWith('/shanbay-web/postgraduate/camp/partner/exam-article-v2/');
    const isScopedExamCloseUrl = (value: string) => {
      try {
        const url = new URL(value);
        return url.protocol === 'shanbay.native.app:'
          && url.host === 'webview'
          && ['quit', 'back', 'intercept_quit'].includes(url.pathname.replace(/^\/+/, ''));
      } catch {
        return false;
      }
    };
    const closeScopedExam = () => {
      const historyIndex = Number((window.history.state as { idx?: number } | null)?.idx ?? 0);
      if (historyIndex > 0) navigate(-1);
      else navigate('/exam-articles', { replace: true });
    };
    const onNavigate = (event: Event & { destination?: { url?: string } }) => {
      const destination = event.destination?.url;
      if (!destination) return;
      if (scopedExam && isScopedExamCloseUrl(destination)) {
        event.preventDefault();
        closeScopedExam();
        return;
      }
      if (new URL(destination).pathname.startsWith('/spa/')) return;
      const resolved = resolveLegacyLocation(destination);
      if (!resolved.internal) return;
      event.preventDefault();
      const rawUrl = new URL(destination);
      setSourceOverride(`${rawUrl.pathname}${rawUrl.search}${rawUrl.hash}`);
    };
    const onClickCapture = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (scopedExam) {
        const nativeClose = target?.closest<HTMLElement>('.navigation-nav-back, a[href^="shanbay.native.app://"], [data-href^="shanbay.native.app://"]');
        const nativeValue = nativeClose?.getAttribute('href') || nativeClose?.getAttribute('data-href') || '';
        if (nativeClose && (nativeClose.classList.contains('navigation-nav-back') || isScopedExamCloseUrl(nativeValue))) {
          event.preventDefault();
          event.stopImmediatePropagation();
          closeScopedExam();
          return;
        }
      }
      if (location.pathname !== '/webview/vocab-quiz') return;
      const control = target?.closest('button,a');
      if (!control || !(control.textContent || '').includes('\u5f00\u59cb\u6d4b\u8bd5')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const query = new URLSearchParams(location.search);
      query.set('mode', 'watch');
      navigate(`/webview/vocab-quiz/quiz?${query.toString()}`);
    };
    navigationApi?.addEventListener('navigate', onNavigate);
    root.addEventListener('click', onClickCapture, true);
    setLoading(true);
    setError('');

    void (async () => {
      const response = await fetch(source, { credentials: 'same-origin', signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error(`WebView HTML ${response.status}`);
      const html = await response.text();
      if (controller.signal.aborted) return;
      const parsed = new DOMParser().parseFromString(html, 'text/html');
      for (const className of parsed.body.classList) {
        if (!document.body.classList.contains(className)) {
          document.body.classList.add(className);
          bodyClasses.push(className);
        }
      }
      for (const node of Array.from(parsed.head.children)) {
        if (node.tagName === 'SCRIPT' || node.tagName === 'TITLE' || node.tagName === 'META') continue;
        if (node.tagName === 'LINK' || node.tagName === 'STYLE') {
          const clone = node.cloneNode(true) as HTMLElement;
          if (clone instanceof HTMLLinkElement && clone.href) clone.href = absoluteUrl(clone.getAttribute('href') || '', source);
          document.head.appendChild(clone);
          injectedHead.push(clone);
        }
      }
      const scripts: HTMLScriptElement[] = [
        ...Array.from(parsed.head.querySelectorAll('script')).map((script) => script.cloneNode(true) as HTMLScriptElement),
      ];
      const bodyTemplate = document.createElement('template');
      bodyTemplate.innerHTML = parsed.body.innerHTML;
      bodyTemplate.content.querySelectorAll('script').forEach((script) => {
        scripts.push(script.cloneNode(true) as HTMLScriptElement);
        script.remove();
      });
      let restoreDocument = () => {};
      const patchEmbeddedRoot = (fallback: HTMLElement) => {
        const embeddedRoot = root.querySelector<HTMLElement>('#root');
        const embeddedNext = root.querySelector<HTMLElement>('#__next');
        const rootTarget = embeddedRoot || fallback;
        const nativeQuerySelector = document.querySelector.bind(document);
        const nativeGetElementById = document.getElementById.bind(document);
        document.querySelector = ((selector: string) => {
          if (selector === '#root') return rootTarget;
          if (selector === '#__next' && embeddedNext) return embeddedNext;
          return nativeQuerySelector(selector);
        }) as typeof document.querySelector;
        document.getElementById = ((id: string) => {
          if (id === 'root') return rootTarget;
          if (id === '__next' && embeddedNext) return embeddedNext;
          return nativeGetElementById(id);
        }) as typeof document.getElementById;
        restoreDocument = () => {
          document.querySelector = nativeQuerySelector as typeof document.querySelector;
          document.getElementById = nativeGetElementById as typeof document.getElementById;
        };
        restoreDocumentRef.current = restoreDocument;
      };
      if (scopedExam) {
        bodyTemplate.content.querySelectorAll('#root').forEach((node) => node.remove());
        const mount = document.createElement('div');
        mount.className = 'spa-webview-mount';
        root.replaceChildren(mount);
        patchEmbeddedRoot(mount);
      } else {
        root.replaceChildren(document.importNode(bodyTemplate.content, true));
        patchEmbeddedRoot(root);
      }
      for (const script of scripts) {
        if (controller.signal.aborted) return;
        await executeScript(script, source, (node) => injectedScripts.push(node));
      }
      if (!controller.signal.aborted) setLoading(false);
    })().catch((reason) => {
      if (controller.signal.aborted) return;
      setError(reason instanceof Error ? reason.message : String(reason));
      setLoading(false);
    });

    return () => {
      controller.abort();
      navigationApi?.removeEventListener('navigate', onNavigate);
      root.removeEventListener('click', onClickCapture, true);
      restoreDocumentRef.current?.();
      restoreDocumentRef.current = null;
      for (const node of injectedHead) node.parentNode?.removeChild(node);
      for (const node of injectedScripts) node.parentNode?.removeChild(node);
      for (const className of bodyClasses) document.body.classList.remove(className);
      root.replaceChildren();
    };
  }, [articleId, location.pathname, location.search, navigate, sourceOverride]);

  return (
    <div className="spa-bundled-webview" data-webview-source={sourceUrl} data-host-surface="bundled-webview-host">
      {loading ? <div className="spa-bundled-webview__status">{''}</div> : null}
      {error ? <div className="spa-bundled-webview__status">{error}</div> : null}
      <div ref={rootRef} className="spa-bundled-webview__host" />
    </div>
  );
}
