const scriptPromises = new Map<string, Promise<void>>();

export function loadClassicScript(src: string): Promise<void> {
  const existing = scriptPromises.get(src);
  if (existing) return existing;
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.spaClassicScript = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Script failed to load: ${src}`));
    document.head.appendChild(script);
  });
  scriptPromises.set(src, promise);
  return promise;
}
