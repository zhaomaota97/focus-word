// Generated from the reverse-engineered account-settings.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface AccountSettingsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountAccountSettingsController(root: HTMLElement, controllerOptions: AccountSettingsControllerOptions): () => void {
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

const toast=document.querySelector('#accountToast');let timer=0;const state={user:null,phone:'',socials:{}};
function show(message){window.clearTimeout(timer);toast.textContent=message;toast.classList.add('is-visible');timer=window.setTimeout(()=>toast.classList.remove('is-visible'),2200)}
function maskPhone(value){const text=String(value||'');return /^1\d{10}$/.test(text)?`${text.slice(0,3)}****${text.slice(-4)}`:text||'尚未绑定'}
function nativeRoute(path){document.documentElement.dataset.nativeRoute=path;const routes=JSON.parse(document.documentElement.dataset.nativeRoutes||'[]');routes.push(path);document.documentElement.dataset.nativeRoutes=JSON.stringify(routes);window.setTimeout(()=>AccountFlow.navigate(path,{}, {replace:true}),0)}
function socialMap(socials=[]){const map={};socials.forEach((item)=>{if(item?.provider_name)map[item.provider_name]=item});return map}
function setBindState(mark,bound){mark.hidden=!bound;mark.classList.toggle('binding-mark--unbound',!bound)}
function renderUser(){const user=state.user||{};document.querySelector('#accountUsername').textContent=user.username||user.nickname||'--';const usernameRow=document.querySelector('#usernameRow');const canChange=Boolean(user.allow_change_username);usernameRow.setAttribute('aria-disabled',String(!canChange));usernameRow.classList.toggle('is-disabled',!canChange);document.querySelector('#usernameAction').hidden=!canChange;
const createdAt=Date.parse(user.created_at||'');document.querySelector('#passwordRow').hidden=!(Number.isFinite(createdAt)&&createdAt<Date.parse('2025-06-20T00:00:00Z'));
const email=state.socials.email?.info?.nickname||'';document.querySelector('#emailRow').hidden=!email;document.querySelector('#emailValue').textContent=email;
document.querySelector('#phoneValue').textContent=state.phone?maskPhone(state.phone):'尚未绑定';const phoneAction=document.querySelector('#phoneAction');if(phoneAction.firstChild)phoneAction.firstChild.nodeValue=state.phone?'换绑 ':'绑定 ';phoneAction.classList.toggle('is-unbound',!state.phone);
const wechat=state.socials.wechat;const qq=state.socials.qq;document.querySelector('#wechatValue').textContent=wechat?.info?.nickname||'尚未绑定';document.querySelector('#qqValue').textContent=qq?.info?.nickname||'尚未绑定';setBindState(document.querySelector('#wechatMark'),Boolean(wechat));setBindState(document.querySelector('#qqMark'),Boolean(qq))}
function formatDenyTime(value){const date=new Date(value);if(Number.isNaN(date.getTime()))return '';const pad=(n)=>String(n).padStart(2,'0');return `${date.getFullYear()}年${pad(date.getMonth()+1)}月${pad(date.getDate())}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`}
async function usernameRoute(){const user=state.user||{};if(!user.allow_change_username)return;if(!state.phone){nativeRoute('/settings/phone-bind');return}try{const result=await ShanbayApi.get('/cas/ugc_switch',{code:'bayuser_avatarandname'});if(Number(result?.status)===0){nativeRoute('/settings/phone-verify?target=username');return}let message='系统升级，用户名暂不支持修改';const endTime=formatDenyTime(result?.advise_deny_time_period?.end_time);if(endTime)message=`系统升级，预计 ${endTime} 开放`;void 0}catch(error){show('检查用户名修改权限时出错，请稍后再试。')}}
function passwordRoute(){nativeRoute(state.phone?'/settings/phone-verify?target=password':'/settings/phone-bind')}
function phoneRoute(){nativeRoute(state.phone?'/settings/phone-verify-v2':'/settings/phone-bind')}
function socialRoute(provider){if(!state.socials[provider]){return}if(!state.phone){nativeRoute('/settings/social-unbind-error');return}nativeRoute(`/settings/phone-verify?target=${provider}`)}
async function boot(){ShanbayApi.markSource('loading');try{const response=await fetch('/shanbay-api/bayuser/user_detail',{cache:'no-store'});if(!response.ok)throw new Error(String(response.status));const user=await response.json();state.user=user;state.socials=socialMap(user.socials);state.phone=state.socials.phone?.info?.nickname||'';renderUser();ShanbayApi.markSource('api')}catch(error){ShanbayApi.markSource('unavailable',{reason:'account settings'});void 0}}
document.querySelector('#usernameRow').addEventListener('click',usernameRoute);document.querySelector('#accountDestroy').addEventListener('click',()=>AccountFlow.navigate('/settings/destroy/confirm',{}, {replace:true}));document.querySelector('#passwordRow').addEventListener('click',passwordRoute);document.querySelector('#phoneBinding').addEventListener('click',phoneRoute);document.querySelector('#wechatBinding').addEventListener('click',()=>socialRoute('wechat'));document.querySelector('#qqBinding').addEventListener('click',()=>socialRoute('qq'));boot();

  return () => {
    environment.cleanup();
  };
}
