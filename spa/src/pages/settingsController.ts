// Generated from the reverse-engineered settings.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface SettingsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
  onLogout?: () => void;
}

export function mountSettingsController(root: HTMLElement, controllerOptions: SettingsControllerOptions): () => void {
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

document.querySelectorAll('[data-href]').forEach((button)=>button.addEventListener('click',()=>{window.location.href=button.dataset.href;}));
const toast=document.querySelector('#settingsToast');let timer=0;function show(message){clearTimeout(timer);toast.textContent=message;toast.classList.add('is-visible');timer=setTimeout(()=>toast.classList.remove('is-visible'),1700)}
document.querySelector('#updateAction')?.addEventListener('click', () => {
  document.querySelector('#updateDialog').hidden = false;
});
document.querySelector('#updateCancel')?.addEventListener('click', () => {
  document.querySelector('#updateDialog').hidden = true;
});
document.querySelector('#updateConfirm')?.addEventListener('click', () => {
  document.querySelector('#updateDialog').hidden = true;
  void 0;
});
document.querySelector('#logoutAction')?.addEventListener('click', () => {
  document.querySelector('#logoutDialog').hidden = false;
});
document.querySelector('#logoutCancel')?.addEventListener('click', () => {
  document.querySelector('#logoutDialog').hidden = true;
});
document.querySelector('#logoutConfirm')?.addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  document.querySelector('#logoutDialog').hidden = true;
  try {
    const response = await fetch('/host-logout', { method: 'POST' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (controllerOptions.onLogout) controllerOptions.onLogout();
    else window.location.href = './login.html';
  } catch (error) {
    void 0;
    button.disabled = false;
  }
});


  return () => {
    environment.cleanup();
  };
}
