// Generated from the reverse-engineered phone-confirm.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhoneConfirmControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhoneConfirmController(root: HTMLElement, controllerOptions: PhoneConfirmControllerOptions): () => void {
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

(() => {
  const apps = [
    ['扇贝单词', '34384a4d3470a31fb5192e2df2ac5862.19509c9d5069b7ad1de8426f3ff56231.png'],
    ['扇贝阅读', '4b0046f0f8d1b6ef935236841abcedc9.ea6394e610c79e92f1a0e02d40444300.png'],
    ['扇贝听力口语', 'e535cb9d04fe1f969efa33b4a4adbbbc.cdc70364600280ecd937de1e344de183.png'],
    ['扇贝口语', 'c9a273862a7b580688bacb8a65b30d79.61ac882e4475eaf957b43860a1f11425.png'],
    ['扇贝考研', 'd27c82fa9af35b70f9bb4b2f32100dca.31050b65b15cf1b60d3d58c1d441f4c2.png'],
    ['扇贝编程', '39c72a23351d3446321c48b21baa1289.40dd2f203c5f512e559233a7bf5d9427.png'],
    ['扇贝伴学', 'f41a3bdaefcec1ed00a439ac16edca74.6b6801c221a901083783311d8f4c0080.png'],
    ['扇贝知卡', '66da2f82fdae0e3ef2a71cc04add47a5.629e27de87ea0df96f00ff83961cb157.png'],
  ];
  const grid = document.querySelector('#confirmApps');
  const phoneNode = document.querySelector('#confirmPhone');
  const next = document.querySelector('#confirmNext');
  let phone = '';
  let updatedAt = '';

  apps.forEach(([name, file]) => {
    const item = document.createElement('div');
    item.className = 'account-app-icon';
    const image = document.createElement('img');
    image.src = `/account-assets/${file}`;
    image.alt = name;
    const text = document.createElement('span');
    text.textContent = name;
    item.append(image, text);
    grid.appendChild(item);
  });

  next.addEventListener('click', () => {
    if (updatedAt) {
      const elapsed = Date.now() - Date.parse(updatedAt);
      if (Number.isFinite(elapsed) && elapsed < 30 * 86400000) {
        AccountFlow.showToast('距离上次换绑不足30天，请过段时间再来', { error: true });
        return;
      }
    }
    AccountFlow.navigate('/settings/phone-change', {}, { replace: true });
  });

  (async () => {
    AccountFlow.setDataSource('loading');
    try {
      const detail = await AccountFlow.getUserDetail();
      const social = (detail?.socials || []).find((item) => item.provider_name === 'phone');
      phone = social?.info?.nickname || '';
      updatedAt = social?.updated_at || '';
      phoneNode.textContent = phone;
      AccountFlow.setDataSource('api');
    } catch (error) {
      AccountFlow.setDataSource('unavailable', { reason: 'phone confirm' });
      void 0;
    }
  })();
})();

  return () => {
    environment.cleanup();
  };
}
