import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { sessionQueryOptions } from '@/auth/authApi';
import { useSessionStore } from '@/stores/sessionStore';
import { LegacyPageStyles } from '@/host/LegacyPageStyles';
import '@/styles/app-shell.css';

interface NavItem {
  androidId: string;
  to?: string;
  legacyHref?: string;
  label: string;
  activeIcon: string;
  inactiveIcon: string;
  end?: boolean;
}

const iconRoot = '/apk-resources/res/drawable-xxhdpi';
const navItems: NavItem[] = [
  {
    androidId: 'home',
    to: '/',
    label: '\u5355\u8bcd',
    activeIcon: `${iconRoot}/biz_words_icon_home_main_selected.png`,
    inactiveIcon: `${iconRoot}/biz_words_icon_home_main_un_selected.png`,
    end: true,
  },
  {
    androidId: 'academy',
    to: '/course',
    label: '\u56fe\u9274',
    activeIcon: `${iconRoot}/biz_words_icon_course_main_selected.png`,
    inactiveIcon: `${iconRoot}/biz_words_icon_course_main_unselected.png`,
  },
  {
    androidId: 'ai',
    to: '/practice',
    label: '\u7ec3\u4e60',
    activeIcon: `${iconRoot}/biz_words_icon_ai_main_selected.png`,
    inactiveIcon: `${iconRoot}/biz_words_icon_ai_main_unselected.png`,
  },
  {
    androidId: 'discovery',
    to: '/discover',
    label: '\u53d1\u73b0',
    activeIcon: `${iconRoot}/biz_words_icon_discover_main_selected.png`,
    inactiveIcon: `${iconRoot}/biz_words_icon_discover_main_unselected.png`,
  },
  {
    androidId: 'mine',
    to: '/mine',
    label: '\u6211\u7684',
    activeIcon: `${iconRoot}/biz_words_icon_mine_main_selected.png`,
    inactiveIcon: `${iconRoot}/biz_words_icon_mine_main_unselected.png`,
  },
];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useQuery(sessionQueryOptions);
  const setSession = useSessionStore((state) => state.setSession);
  const clearSession = useSessionStore((state) => state.clear);
  const isHome = location.pathname === '/';
  const showBottomNav = new Set(['/', '/course', '/practice', '/discover', '/mine']).has(location.pathname);

  useEffect(() => {
    if (!session.data) return;
    if (session.data.authenticated && session.data.user && session.data.csrf_token && session.data.expires_at) {
      setSession({ user: session.data.user, csrf_token: session.data.csrf_token, expires_at: session.data.expires_at });
    } else {
      clearSession();
    }
  }, [session.data, setSession, clearSession]);

  useEffect(() => {
    const handleExpired = () => {
      clearSession();
      navigate('/login', { replace: true });
    };
    window.addEventListener('shanbei:auth-expired', handleExpired);
    return () => window.removeEventListener('shanbei:auth-expired', handleExpired);
  }, [clearSession, navigate]);

  return (
    <div className={`spa-app spa-shell${isHome ? ' spa-shell--home' : ''}${showBottomNav ? '' : ' spa-shell--no-nav'}`} data-runtime-stack="react-spa" data-layout-evidence="runtime-evidence/20261109-043619-api-post-login-home-page2/window.xml">
      <LegacyPageStyles pathname={location.pathname} />
      <main className="spa-shell__content"><Outlet /></main>
      {showBottomNav ? <nav className="spa-bottom-nav">
        {navItems.map((item) => item.to ? (
          <NavLink
            key={item.label}
            to={item.to}
            end={item.end}
            data-android-id={`com.shanbay.sentence:id/${item.androidId}`}
            data-native-id-set="com.shanbay.sentence:id/home|com.shanbay.sentence:id/academy|com.shanbay.sentence:id/ai|com.shanbay.sentence:id/discovery|com.shanbay.sentence:id/mine"
            className={({ isActive }) => `spa-bottom-nav__item${isActive ? ' is-active' : ''}`}
          >
            {({ isActive }) => (
              <>
                <span className="nav-icon-container" data-android-id="com.shanbay.sentence:id/navigation_bar_item_icon_container">
                  <img
                    data-android-id="com.shanbay.sentence:id/navigation_bar_item_icon_view"
                    src={isActive ? item.activeIcon : item.inactiveIcon}
                    alt=""
                  />
                </span>
                <span className="nav-label-group" data-android-id="com.shanbay.sentence:id/navigation_bar_item_labels_group">
                  <span data-android-id={`com.shanbay.sentence:id/${isActive && item.to === '/' ? 'navigation_bar_item_large_label_view' : 'navigation_bar_item_small_label_view'}`} data-native-id-set="com.shanbay.sentence:id/navigation_bar_item_large_label_view|com.shanbay.sentence:id/navigation_bar_item_small_label_view">
                    {item.label}
                  </span>
                </span>
              </>
            )}
          </NavLink>
        ) : (
          <a
            key={item.label}
            className="spa-bottom-nav__item"
            href={item.legacyHref}
            data-android-id={`com.shanbay.sentence:id/${item.androidId}`}
            data-native-id-set="com.shanbay.sentence:id/home|com.shanbay.sentence:id/academy|com.shanbay.sentence:id/ai|com.shanbay.sentence:id/discovery|com.shanbay.sentence:id/mine"
          >
            <span className="nav-icon-container" data-android-id="com.shanbay.sentence:id/navigation_bar_item_icon_container">
              <img data-android-id="com.shanbay.sentence:id/navigation_bar_item_icon_view" src={item.inactiveIcon} alt="" />
            </span>
            <span className="nav-label-group" data-android-id="com.shanbay.sentence:id/navigation_bar_item_labels_group">
              <span data-android-id="com.shanbay.sentence:id/navigation_bar_item_small_label_view">{item.label}</span>
            </span>
          </a>
        ))}
      </nav> : null}
    </div>
  );
}
