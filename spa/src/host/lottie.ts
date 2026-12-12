export interface LottieAnimation {
  destroy: () => void;
}

export interface LottieApi {
  loadAnimation: (options: Record<string, unknown>) => LottieAnimation;
}

let lottiePromise: Promise<LottieApi> | null = null;

export function loadLottie(): Promise<LottieApi> {
  const existing = (window as typeof window & { lottie?: LottieApi }).lottie;
  if (existing) return Promise.resolve(existing);
  if (lottiePromise) return lottiePromise;
  lottiePromise = new Promise<LottieApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/vendor/lottie.min.js';
    script.async = true;
    script.dataset.spaLottie = 'true';
    script.onload = () => {
      const api = (window as typeof window & { lottie?: LottieApi }).lottie;
      if (api) resolve(api);
      else reject(new Error('Lottie API unavailable'));
    };
    script.onerror = () => reject(new Error('Lottie script failed to load'));
    document.head.appendChild(script);
  });
  return lottiePromise;
}
