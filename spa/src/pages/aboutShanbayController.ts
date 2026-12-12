// Generated from the reverse-engineered about-shanbay.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface AboutShanbayControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountAboutShanbayController(root: HTMLElement, controllerOptions: AboutShanbayControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const location = environment.location;
  const history = environment.history;
  const navigator = globalThis.navigator;
  const ShanbayApi = createLegacyShanbayApi({
    queryClient: controllerOptions.queryClient,
    onSource(source, detail) {
      document.documentElement.dataset.shanbayDataSource = source;
      globalThis.window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } }));
    },
  });
  window.ShanbayApi = ShanbayApi;

const copyright = document.querySelector('#aboutCopyright');
if (copyright) copyright.textContent = `Copyright 2009-${new Date().getFullYear()} shanbay.com. All rights reserved.`;

  return () => {
    environment.cleanup();
  };
}
