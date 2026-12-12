// Generated from the reverse-engineered message-settings.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface MessageSettingsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountMessageSettingsController(root: HTMLElement, controllerOptions: MessageSettingsControllerOptions): () => void {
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

const toast=document.querySelector('#settingsToast');let timer=0;const interactiveSwitch=document.querySelector('#interactiveSwitch');const wechatSwitch=document.querySelector('#wechatSwitch');const timeSection=document.querySelector('#reminderTimeSection');const timeValue=document.querySelector('#reminderTimeValue');const timeSheet=document.querySelector('#timePickerSheet');const hourInput=document.querySelector('#reminderHour');const minuteInput=document.querySelector('#reminderMinute');let reminderTime=1200;function show(message){clearTimeout(timer);toast.textContent=message;toast.classList.add('is-visible');timer=setTimeout(()=>toast.classList.remove('is-visible'),1700)}async function api(path,options={}){const response=await fetch(`/shanbay-api/${path}`,{cache:'no-store',...options});const data=await response.json();if(!response.ok)throw new Error(data.msg||data.message||`HTTP ${response.status}`);return data}function setSwitch(node,enabled){node.classList.toggle('is-on',enabled);node.setAttribute('aria-checked',String(enabled))}function formatTime(minutes){const hour=String(Math.floor(Number(minutes||0)/60)).padStart(2,'0');const minute=String(Number(minutes||0)%60).padStart(2,'0');return `\u6bcf\u5929${hour}:${minute}`}function renderWechat(enabled){setSwitch(wechatSwitch,enabled);timeSection.hidden=!enabled;timeValue.textContent=formatTime(reminderTime)}async function boot(){try{const [columns,reminder]=await Promise.all([api('announce/notification/column_settings'),api('uc/checkin/wechat_remind')]);const interactive=columns.objects?.find((item)=>item.column_id==='burubg');setSwitch(interactiveSwitch,!interactive?.is_blocked);reminderTime=Number(reminder.time_point||1200);renderWechat(Boolean(reminder.is_enable));ShanbayApi.markSource('api')}catch{ShanbayApi.markSource('unavailable',{reason:'message settings'});void 0}}interactiveSwitch.addEventListener('click',async()=>{const enabled=interactiveSwitch.getAttribute('aria-checked')!=='true';interactiveSwitch.disabled=true;try{await api('announce/notification/column_settings/burubg',{method:enabled?'DELETE':'POST'});setSwitch(interactiveSwitch,enabled)}catch{void 0}finally{interactiveSwitch.disabled=false}});wechatSwitch.addEventListener('click',async()=>{const enabled=wechatSwitch.getAttribute('aria-checked')!=='true';wechatSwitch.disabled=true;try{const body=enabled?{time_point:reminderTime,is_enable:true}:{is_enable:false};const data=await api('uc/checkin/wechat_remind',{method:'POST',headers:{'content-type':'application/json; charset=UTF-8'},body:JSON.stringify(body)});reminderTime=Number(data.time_point||reminderTime);renderWechat(Boolean(data.is_enable))}catch{void 0}finally{wechatSwitch.disabled=false}});document.querySelector('#reminderTime').addEventListener('click',()=>{hourInput.value=String(Math.floor(reminderTime/60)).padStart(2,'0');minuteInput.value=String(reminderTime%60).padStart(2,'0');timeSheet.hidden=false});
document.querySelector('#timePickerBackdrop').addEventListener('click',()=>{timeSheet.hidden=true});
document.querySelector('#saveReminderTime').addEventListener('click',async()=>{const hour=Math.max(0,Math.min(23,Number(hourInput.value)||0));const minute=Math.max(0,Math.min(59,Number(minuteInput.value)||0));const nextTime=hour*60+minute;try{const data=await api('uc/checkin/wechat_remind',{method:'POST',headers:{'content-type':'application/json; charset=UTF-8'},body:JSON.stringify({time_point:nextTime,is_enable:true})});reminderTime=Number(data.time_point||nextTime);renderWechat(Boolean(data.is_enable));timeSheet.hidden=true}catch{void 0}});boot();
  return () => {
    environment.cleanup();
  };
}
