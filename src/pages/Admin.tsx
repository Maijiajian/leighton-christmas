import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { getBackend, IS_SUPABASE_CONFIGURED } from '../lib/backend';
import type { AdminOverview as OverviewData, AdminUser } from '../lib/types';
import {
  ArrowLeftIcon,
  ChartIcon,
  GiftIcon,
  LockIcon,
  LogoutIcon,
  MailOpenIcon,
  OrnamentIcon,
  SettingsIcon,
  ShieldIcon,
} from '../components/Icons';
import { AdminContent } from './admin/AdminContent';
import { AdminGifts } from './admin/AdminGifts';
import { AdminLetters } from './admin/AdminLetters';
import { AdminOverview } from './admin/AdminOverview';
import { AdminSettings } from './admin/AdminSettings';
import '../styles/admin.css';

type AdminSection = 'overview' | 'letters' | 'content' | 'gifts' | 'settings';

interface NavItem {
  key: AdminSection;
  label: string;
  icon: ReactNode;
  badge?: number;
}

export function Admin() {
  const backend = getBackend();
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [email, setEmail] = useState(IS_SUPABASE_CONFIGURED ? '' : 'admin@local.test');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    let alive = true;
    backend
      .getAdminUser()
      .then((u) => {
        if (!alive) return;
        setUser(u);
        setChecking(false);
      })
      .catch(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, [backend]);

  const submitLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true);
    setLoginError('');
    try {
      const nextUser = await backend.adminLogin(email.trim(), password);
      setUser(nextUser);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : '登录失败，请稍后再试。');
    } finally {
      setLoginBusy(false);
    }
  };

  const logout = async () => {
    try {
      await backend.adminLogout();
    } catch {
      /* ignore */
    }
    setUser(null);
  };

  if (checking) {
    return (
      <div className="admin-boot">
        <span className="admin-boot-star" aria-hidden="true">
          ✦
        </span>
        <p>正在确认管理员身份…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-login-screen">
        <div className="admin-login-glow" aria-hidden="true" />
        <header className="admin-login-top">
          <a href="/" className="admin-login-brand">
            <span aria-hidden="true">✦</span>
            Leighton's Christmas Tree
          </a>
          <a href="/" className="admin-back-link">
            <ArrowLeftIcon size={15} />
            返回圣诞树
          </a>
        </header>

        <main className="admin-login-card">
          <div className="admin-login-emblem" aria-hidden="true">
            <LockIcon size={24} />
          </div>
          <p className="admin-login-eyebrow">ADMIN CONSOLE</p>
          <h1>管理员后台</h1>
          <p className="admin-login-desc">
            只有植树人可以进入后台，查看私人信件、审核挂饰与照片、管理礼物盒、修改网站设置。
          </p>

          <form className="admin-login-form" onSubmit={submitLogin}>
            <label className="field">
              <span>管理员邮箱</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="username"
                required
                disabled={loginBusy}
              />
            </label>
            <label className="field">
              <span>密码</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="输入管理员密码"
                autoComplete="current-password"
                required
                disabled={loginBusy}
              />
            </label>
            {loginError ? <p className="form-error">{loginError}</p> : null}
            <button type="submit" className="btn-gold admin-login-btn" disabled={loginBusy}>
              {loginBusy ? '正在核验身份…' : '登录后台'}
            </button>
          </form>

          {!IS_SUPABASE_CONFIGURED ? (
            <div className="admin-login-hint">
              <strong>本地预览模式 · 演示账号</strong>
              <p>
                邮箱：<code>admin@local.test</code> · 密码：<code>christmas2026</code>
              </p>
              <p>
                配置 Supabase 环境变量后，将使用你在 Supabase Auth 中创建并设为管理员（role =
                admin）的邮箱与密码登录。
              </p>
            </div>
          ) : (
            <p className="admin-login-foot">
              请使用已在 Supabase 中设为管理员的邮箱账号登录。这个页面不会向普通访客开放。
            </p>
          )}
        </main>
      </div>
    );
  }

  return <AdminDashboard email={user.email} onLogout={logout} backend={backend} />;
}

function AdminDashboard({
  email,
  onLogout,
  backend,
}: {
  email: string;
  onLogout: () => void | Promise<void>;
  backend: ReturnType<typeof getBackend>;
}) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');
  const [dataVersion, setDataVersion] = useState(0);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const data = await backend.getAdminOverview();
      setOverview(data);
      setOverviewError('');
    } catch (e) {
      setOverviewError(e instanceof Error ? e.message : '读取概览失败');
    } finally {
      setOverviewLoading(false);
    }
  }, [backend]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    let timer = 0;
    const unsubscribe = backend.subscribe((event) => {
      if (
        !['letters', 'ornaments', 'gifts', 'settings', 'visits', 'sync'].includes(event)
      ) {
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setDataVersion((v) => v + 1);
        void loadOverview();
      }, 650);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(timer);
    };
  }, [backend, loadOverview]);

  const refreshAll = useCallback(() => {
    setDataVersion((v) => v + 1);
    void loadOverview();
  }, [loadOverview]);

  const nav: NavItem[] = [
    { key: 'overview', label: '概览', icon: <ChartIcon size={18} /> },
    {
      key: 'letters',
      label: '私人信件',
      icon: <MailOpenIcon size={18} />,
      badge: overview?.unreadLetters ?? 0,
    },
    { key: 'content', label: '挂饰与照片', icon: <OrnamentIcon size={18} /> },
    { key: 'gifts', label: '礼物盒', icon: <GiftIcon size={18} /> },
    { key: 'settings', label: '网站设置', icon: <SettingsIcon size={18} /> },
  ];

  const current = nav.find((item) => item.key === section) ?? nav[0];

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <a className="admin-brand" href="/">
          <span className="admin-brand-mark" aria-hidden="true">
            ✦
          </span>
          <span>
            <strong>Leighton's</strong>
            <small>管理员后台</small>
          </span>
        </a>

        <nav className="admin-nav" aria-label="后台导航">
          {nav.map((item) => (
            <button
              key={item.key}
              type="button"
              className={section === item.key ? 'is-active' : ''}
              onClick={() => setSection(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge ? <em>{item.badge}</em> : null}
            </button>
          ))}
        </nav>

        <div className="admin-side-foot">
          <p className="admin-side-note">
            <ShieldIcon size={15} />
            私人信件通过数据库权限控制，仅管理员可读
          </p>
          <a className="admin-back-link" href="/">
            <ArrowLeftIcon size={15} />
            回到圣诞树
          </a>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-top">
          <div>
            <p className="admin-top-eyebrow">ADMIN CONSOLE</p>
            <h1>{current.label}</h1>
          </div>
          <div className="admin-top-right">
            <span className={`admin-mode-badge${IS_SUPABASE_CONFIGURED ? ' is-cloud' : ''}`}>
              {IS_SUPABASE_CONFIGURED ? 'Supabase 云端' : '本地预览'}
            </span>
            <span className="admin-email">{email}</span>
            <button type="button" className="btn-subtle small" onClick={() => void onLogout()}>
              <LogoutIcon size={15} />
              退出登录
            </button>
          </div>
        </header>

        <nav className="admin-mobile-tabs" aria-label="后台导航">
          {nav.map((item) => (
            <button
              key={item.key}
              type="button"
              className={section === item.key ? 'is-active' : ''}
              onClick={() => setSection(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge ? <em>{item.badge}</em> : null}
            </button>
          ))}
        </nav>

        <main className="admin-content">
          {section === 'overview' ? (
            <AdminOverview
              overview={overview}
              loading={overviewLoading}
              error={overviewError}
              onRetry={() => void loadOverview()}
              onNavigate={(next) => setSection(next)}
            />
          ) : null}
          {section === 'letters' ? (
            <AdminLetters dataVersion={dataVersion} onChanged={refreshAll} />
          ) : null}
          {section === 'content' ? (
            <AdminContent dataVersion={dataVersion} onChanged={refreshAll} />
          ) : null}
          {section === 'gifts' ? (
            <AdminGifts dataVersion={dataVersion} onChanged={refreshAll} />
          ) : null}
          {section === 'settings' ? (
            <AdminSettings dataVersion={dataVersion} onChanged={refreshAll} />
          ) : null}
        </main>
      </div>
    </div>
  );
}
