import { FormEvent, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { loginWithPassword, sessionQueryOptions } from '@/auth/authApi';
import { useSessionStore } from '@/stores/sessionStore';
import { cacheCurrentSessionForOffline } from '@/host/offlineSession';
import '@/styles/login.css';

type LoginStep = 'main' | 'sms' | 'account';

const CHECKED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_login_protocol_checked.png';
const UNCHECKED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_login_protocol_unchecked.png';
const FORGOT_PASSWORD_COPY = '本地版暂不支持找回密码，请使用本地账号登录。';
const SMS_COPY = '本地版仅支持账号密码登录。';
const SOCIAL_COPY = '本地版仅支持账号密码登录。';

export function LoginPage() {
  const [params] = useSearchParams();
  const [step, setStep] = useState<LoginStep>(() => params.get('mode') === 'account' ? 'account' : 'main');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [mainAccepted, setMainAccepted] = useState(false);
  const [smsAccepted, setSmsAccepted] = useState(false);
  const [accountAccepted, setAccountAccepted] = useState(false);
  const [otherLoginOpen, setOtherLoginOpen] = useState(false);
  const [toast, setToast] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const videoRef = useRef<HTMLVideoElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const setSession = useSessionStore((state) => state.setSession);
  const session = useQuery(sessionQueryOptions);

  const showToast = (message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(''), 1900);
  };

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (step === 'main' && !otherLoginOpen) video.play().catch(() => {});
    else video.pause();
  }, [step, otherLoginOpen]);

  const login = useMutation({
    mutationFn: () => loginWithPassword(account.trim(), password),
    onSuccess: (result) => {
      if (!result.authenticated || !result.user || !result.csrf_token || !result.expires_at) return;
      setSession({ user: result.user, csrf_token: result.csrf_token, expires_at: result.expires_at });
      queryClient.setQueryData(sessionQueryOptions.queryKey, result);
      cacheCurrentSessionForOffline();
      navigate(params.get('returnTo') || '/', { replace: true });
    },
    onError: (error: Error) => showToast(error.message),
  });

  if (session.data?.authenticated) return <Navigate to="/" replace />;

  const digits = (value: string) => value.replace(/\D+/g, '');
  const showStep = (next: LoginStep) => {
    setStep(next);
    setToast('');
  };

  const submitAccount = (event?: FormEvent) => {
    event?.preventDefault();
    if (!account.trim() || !password || !accountAccepted || login.isPending) return;
    login.mutate();
  };

  const accountReady = Boolean(account.trim() && password && accountAccepted && (!twoFactorRequired || digits(twoFactorCode).length === 6));
  const smsReady = digits(phone).length === 11 && digits(smsCode).length === 6 && smsAccepted;

  return (
    <div className="spa-login" data-runtime-stack="react-spa" data-native-activity="SingleLoginActivity">
      <div className="login-frame" data-android-id="com.shanbay.sentence:id/action_bar_root">
        <main className="login-app" id="loginApp" data-android-id="com.shanbay.sentence:id/single_login_root" data-state={step}>
          <div className="login-background" id="bgVideo" data-android-id="com.shanbay.sentence:id/bgVideo">
            <video ref={videoRef} id="loginVideo" autoPlay muted loop playsInline preload="auto" poster="/login-assets/login-poster-7s.jpg">
              <source src="/apk-resources/assets/login.mp4" type="video/mp4" />
            </video>
            <div className="login-background__overlay" id="bgVideoOverlay" data-android-id="com.shanbay.sentence:id/bgVideoOverlay" />
          </div>

          <section className="login-main" id="loginMain" data-android-id="com.shanbay.sentence:id/single_login_container" hidden={step !== 'main'}>
            <div className="login-container" data-android-id="com.shanbay.sentence:id/login_container">
              <div className="slogan-container" data-android-id="com.shanbay.sentence:id/slogan_container">
                <img src="/apk-resources/res/drawable-xxhdpi/icon_login.png" alt="扇贝单词" />
              </div>

              <div className="login-actions">
                <button className="quick-login" id="quickLogin" type="button" data-android-id="com.shanbay.sentence:id/quick_login" aria-label="手机号登录" onClick={() => showStep('sms')}>
                  <span className="quick-login-label" data-android-id="com.shanbay.sentence:id/quick_login_label">
                    <img src="/apk-resources/res/drawable-xxhdpi/biz_core_login_icon_phone.png" alt="" />
                    <span>手机号登录</span>
                  </span>
                  <span className="last-login-label" id="quickLoginLastLogin" data-android-id="com.shanbay.sentence:id/quick_login_last_login_label" hidden>（上次登录）</span>
                </button>

                <div className="other-login-channel" data-android-id="com.shanbay.sentence:id/other_login_channel_container">
                  <button className="other-login" id="btnOtherLogin" type="button" data-android-id="com.shanbay.sentence:id/btn_other_login" aria-label="其他登录方式" onClick={() => setOtherLoginOpen(true)}>
                    <img src="/apk-resources/res/drawable-xxhdpi/biz_core_login_icon_other.png" alt="" />
                  </button>
                </div>

                <div className="login-protocol">
                  <button className="protocol-check" id="cbProtocol" type="button" data-android-id="com.shanbay.sentence:id/cb_protocol" aria-pressed={mainAccepted} onClick={() => setMainAccepted((value) => !value)}>
                    <img src={mainAccepted ? CHECKED_ICON : UNCHECKED_ICON} alt="" />
                  </button>
                  <span id="tv_protocol" data-android-id="com.shanbay.sentence:id/tv_protocol">
                    登录注册代表同意 <a href="/about-shanbay.html" data-host-control="in-app-web-link">用户使用协议</a> 和 <a href="/privacy-settings.html" data-host-control="in-app-web-link">隐私政策</a>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="login-form-page" id="loginSms" data-layout-evidence="apk-resources/res/layout/biz_account_user_activity_bay_login.xml" data-android-id="com.shanbay.sentence:id/layout_login_sms_root" hidden={step !== 'sms'}>
            <button className="login-back" id="smsBack" type="button" data-android-id="com.shanbay.sentence:id/back" aria-label="返回" onClick={() => showStep('main')}>
              <img src="/apk-resources/res/drawable-xxhdpi/base_icon_back_dark.png" alt="" />
            </button>
            <div className="login-form-inner">
              <h1>手机快速登录</h1>
              <p className="login-form-subtitle">未注册的手机号验证后将自动注册</p>

              <div className="login-account-fields">
                <label className="login-field">
                  <img src="/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_86.png" alt="" />
                  <input id="etPhoneNumber" data-android-id="com.shanbay.sentence:id/et_phone_number" type="tel" inputMode="numeric" maxLength={11} value={phone} onChange={(event) => setPhone(digits(event.target.value).slice(0, 11))} placeholder="手机号码" autoComplete="tel" />
                </label>

                <div className="login-code-row">
                  <label className="login-field login-field--code">
                    <img src="/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_bay_signup_verification_code.png" alt="" />
                    <input id="etSmsCode" data-android-id="com.shanbay.sentence:id/et_sms_code" type="text" inputMode="numeric" maxLength={6} value={smsCode} onChange={(event) => setSmsCode(digits(event.target.value).slice(0, 6))} placeholder="请输入验证码" autoComplete="one-time-code" />
                  </label>
                  <button className="send-code" id="sendSmsCode" type="button" data-android-id="com.shanbay.sentence:id/btn_send_sms_code" onClick={() => void 0}>获取验证码</button>
                </div>
              </div>

              <div className="login-form-protocol">
                <button className="protocol-check" id="cbProtocol1" type="button" data-android-id="com.shanbay.sentence:id/cb_protocol_1" aria-pressed={smsAccepted} onClick={() => setSmsAccepted((value) => !value)}>
                  <img src={smsAccepted ? CHECKED_ICON : UNCHECKED_ICON} alt="" />
                </button>
                <span id="tv_protocol_1" data-android-id="com.shanbay.sentence:id/tv_protocol_1">
                  登录注册代表同意 <a href="/about-shanbay.html" data-host-control="in-app-web-link">用户使用协议</a> 和 <a href="/privacy-settings.html" data-host-control="in-app-web-link">隐私政策</a>
                </span>
              </div>

              <button className="login-submit" id="btnSmsLogin" type="button" data-android-id="com.shanbay.sentence:id/btn_sms_login" disabled={!smsReady} onClick={() => void 0}>同意协议并登录</button>
              <button className="login-switch" id="tvSwitchLogin" type="button" data-android-id="com.shanbay.sentence:id/tv_switch_login" onClick={() => showStep('account')}>账号密码登录 &gt;</button>
            </div>
          </section>

          <section className="login-form-page" id="loginAccount" data-layout-evidence="apk-resources/res/layout/biz_account_user_activity_bay_login_account.xml" data-android-id="com.shanbay.sentence:id/layout_login_password_root" hidden={step !== 'account'}>
            <button className="login-back" id="accountBack" type="button" data-android-id="com.shanbay.sentence:id/back" aria-label="返回" onClick={() => showStep('main')}>
              <img src="/apk-resources/res/drawable-xxhdpi/base_icon_back_dark.png" alt="" />
            </button>
            <form className="login-form-inner" onSubmit={submitAccount}>
              <h1>账号密码登录</h1>

              <div className="login-account-fields">
                <label className="login-field">
                  <img src="/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_bay_signup_phone.png" alt="" />
                  <input id="etAccount" data-android-id="com.shanbay.sentence:id/et_account" type="text" value={account} onChange={(event) => { setAccount(event.target.value); setTwoFactorRequired(false); }} placeholder="手机/邮箱/用户名" autoComplete="username" />
                </label>

                <label className="login-field">
                  <img src="/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_bay_signup_verification_code.png" alt="" />
                  <input id="etPassword" data-android-id="com.shanbay.sentence:id/et_password" type="password" value={password} onChange={(event) => { setPassword(event.target.value); setTwoFactorRequired(false); }} placeholder="密码" autoComplete="current-password" />
                </label>

                <label className="login-field login-field--2fa" id="textInputLayout2fa" data-android-id="com.shanbay.sentence:id/text_input_layout_2fa" hidden={!twoFactorRequired}>
                  <input id="et2fa" data-android-id="com.shanbay.sentence:id/et_2fa" type="password" value={twoFactorCode} onChange={(event) => setTwoFactorCode(digits(event.target.value).slice(0, 6))} placeholder="两步验证" autoComplete="one-time-code" />
                </label>
              </div>

              <button className="forget-password" id="tvForgetPassword" type="button" data-android-id="com.shanbay.sentence:id/tv_forget_password" onClick={() => void 0}>忘记密码？</button>

              <div className="login-form-protocol">
                <button className="protocol-check" id="cbProtocol2" type="button" data-android-id="com.shanbay.sentence:id/cb_protocol_2" aria-pressed={accountAccepted} onClick={() => setAccountAccepted((value) => !value)}>
                  <img src={accountAccepted ? CHECKED_ICON : UNCHECKED_ICON} alt="" />
                </button>
                <span id="tv_protocol_2" data-android-id="com.shanbay.sentence:id/tv_protocol_2">
                  登录注册代表同意 <a href="/about-shanbay.html" data-host-control="in-app-web-link">用户使用协议</a> 和 <a href="/privacy-settings.html" data-host-control="in-app-web-link">隐私政策</a>
                </span>
              </div>

              <button className="login-submit" id="btnPasswordLogin" type="submit" data-android-id="com.shanbay.sentence:id/btn_password_login" disabled={!accountReady || login.isPending}>{login.isPending ? '登录中…' : '同意协议并登录'}</button>
              <button className="login-switch" id="tvSwitchLoginAccount" type="button" data-android-id="com.shanbay.sentence:id/tv_switch_login_account" onClick={() => showStep('sms')}>手机快速登录 &gt;</button>
            </form>
          </section>

          <div className="other-login-sheet" id="otherLoginSheet" hidden={!otherLoginOpen}>
            <button className="other-login-sheet__backdrop" id="closeOtherLogin" type="button" aria-label="关闭其他登录方式" onClick={() => setOtherLoginOpen(false)}  data-host-control="dialog-dismiss-backdrop" data-dismiss-target="#otherLoginSheet" />
            <section className="other-login-sheet__panel" role="dialog" aria-modal="true" aria-label="其他登录方式">
              <div className="other-login-sheet__options">
                <button className="other-login-option" id="ivOtherLoginBay" type="button" data-android-id="com.shanbay.sentence:id/iv_other_login_bay" onClick={() => void 0}>
                  <img src="/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_login_other_shanbay.png" alt="" />
                  <span>扇贝账号</span>
                </button>
                <button className="other-login-option" id="ivOtherLoginWeibo" type="button" data-android-id="com.shanbay.sentence:id/iv_other_login_weibo" onClick={() => void 0}>
                  <img src="/apk-resources/res/drawable-xxhdpi/biz_account_user_icon_login_other_weibo.png" alt="" />
                  <span>微博</span>
                </button>
              </div>
            </section>
          </div>

          <div className={`login-toast${toast ? ' is-visible' : ''}`} id="loginToast" role="status" aria-live="polite">{toast}</div>
        </main>
      </div>
    </div>
  );
}
