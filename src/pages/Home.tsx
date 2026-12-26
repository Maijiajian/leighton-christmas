import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessGate } from '../components/AccessGate';
import { ChristmasTree } from '../components/ChristmasTree';
import { GlobalDefs } from '../components/GlobalDefs';
import {
  GiftIcon,
  ImageIcon,
  MailboxIcon,
  MenuIcon,
  OrnamentIcon,
  PenIcon,
  SparkleIcon,
} from '../components/Icons';
import { IntroOverlay } from '../components/IntroOverlay';
import { MenuDrawer } from '../components/MenuDrawer';
import { MusicControl } from '../components/MusicControl';
import { SkyBackground } from '../components/SkyBackground';
import { Toast, type ToastState } from '../components/Toast';
import { getBackend, IS_SUPABASE_CONFIGURED } from '../lib/backend';
import { DEFAULT_SETTINGS } from '../lib/config';
import type {
  Gift,
  LetterVisibility,
  Ornament,
  OrnamentType,
  PublicStats,
  SiteSettings,
} from '../lib/types';
import { getVisitorId, prefersReducedMotion } from '../lib/utils';

// 弹窗都按需加载：访客不点开就完全不用下载它们的代码（含画板、裁剪器、纪念卡等）
const AddOrnamentModal = lazy(() =>
  import('../components/AddOrnamentModal').then((m) => ({ default: m.AddOrnamentModal })),
);
const MailboxModal = lazy(() =>
  import('../components/MailboxModal').then((m) => ({ default: m.MailboxModal })),
);
const GiftsModal = lazy(() =>
  import('../components/GiftsModal').then((m) => ({ default: m.GiftsModal })),
);
const OrnamentDetailModal = lazy(() =>
  import('../components/OrnamentDetailModal').then((m) => ({ default: m.OrnamentDetailModal })),
);

type AddType = Exclude<OrnamentType, 'secret'>;

type ModalState =
  | { type: 'none' }
  | { type: 'add'; initialType?: AddType | null }
  | { type: 'mail'; visibility?: LetterVisibility }
  | { type: 'gifts'; giftId?: string | null }
  | { type: 'ornament'; ornament: Ornament };

const ZERO_STATS: PublicStats = {
  lights: 0,
  ornaments: 0,
  photos: 0,
  drawings: 0,
  visits: 0,
  unique_visitors: 0,
};

const INTRO_SEEN_KEY = 'leighton_intro_seen_v1';
const ACCESS_KEY = 'leighton_access_verified';

function BrandMark() {
  return (
    <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="brandGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c9" />
          <stop offset="1" stopColor="#d99a38" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18.5" fill="rgba(8, 24, 40, 0.62)" stroke="rgba(244, 200, 106, 0.5)" />
      <path d="M20 8.5 L27 20.5 H23.5 L29 29.5 H11 L16.5 20.5 H13 Z" fill="url(#brandGold)" />
      <rect x="18.7" y="29.5" width="2.6" height="4" rx="1" fill="#8a5a2f" />
      <circle cx="16.8" cy="24.5" r="1.3" fill="#d83b47" />
      <circle cx="23.2" cy="26.5" r="1.2" fill="#f7c968" />
    </svg>
  );
}

export function Home() {
  const backend = useMemo(() => getBackend(), []);
  const visitorId = useMemo(() => getVisitorId(), []);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [ornaments, setOrnaments] = useState<Ornament[]>([]);
  const [stats, setStats] = useState<PublicStats>(ZERO_STATS);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [ready, setReady] = useState(false);
  const [fatal, setFatal] = useState('');
  const [gateNeeded, setGateNeeded] = useState(false);
  const [gatePassed, setGatePassed] = useState(true);
  const [showIntro, setShowIntro] = useState(false);
  const [entering, setEntering] = useState(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const refreshTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4800);
  }, []);

  const refreshPublic = useCallback(async () => {
    const [nextOrnaments, nextStats, nextGifts] = await Promise.all([
      backend.getPublicOrnaments(),
      backend.getPublicStats(),
      backend.listPublicGifts(),
    ]);
    setOrnaments(nextOrnaments);
    setStats(nextStats);
    setGifts(nextGifts);
  }, [backend]);

  const maybeStartIntro = useCallback((nextSettings: SiteSettings) => {
    let seen = false;
    try {
      seen = localStorage.getItem(INTRO_SEEN_KEY) === '1';
    } catch {
      seen = false;
    }
    if (nextSettings.intro_enabled && !seen && !prefersReducedMotion()) {
      setShowIntro(true);
    }
  }, []);

  // 首次加载：设置、公开数据、访问密码判断
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const nextSettings = await backend.getSettings();
        if (!alive) return;
        setSettings(nextSettings);

        let verified = false;
        try {
          verified = sessionStorage.getItem(ACCESS_KEY) === '1';
        } catch {
          verified = false;
        }
        const needsGate = Boolean(nextSettings.access_password_enabled) && !verified;
        setGateNeeded(needsGate);
        setGatePassed(!needsGate);

        await refreshPublic();
        if (!alive) return;

        if (!needsGate) maybeStartIntro(nextSettings);
        setReady(true);

        if (!IS_SUPABASE_CONFIGURED) {
          window.setTimeout(() => {
            if (alive) {
              showToast('本地预览模式：数据保存在此浏览器，配置 Supabase 即可上线');
            }
          }, 1400);
        }
      } catch (e) {
        if (!alive) return;
        setFatal(e instanceof Error ? e.message : '圣诞树加载失败，请刷新重试。');
        setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [backend, refreshPublic, maybeStartIntro, showToast]);

  // 访问统计：每个浏览器会话只记一次
  useEffect(() => {
    if (!ready || !gatePassed || fatal) return;
    let recorded = false;
    try {
      recorded = sessionStorage.getItem('leighton_visit_recorded') === '1';
      if (!recorded) sessionStorage.setItem('leighton_visit_recorded', '1');
    } catch {
      recorded = true;
    }
    if (recorded) return;
    backend
      .recordVisit(visitorId, window.location.pathname)
      .then(() => backend.getPublicStats())
      .then((next) => setStats(next))
      .catch(() => {
        /* 统计失败不影响使用 */
      });
  }, [ready, gatePassed, fatal, backend, visitorId]);

  // 实时订阅：设置更新立刻生效，其余数据合并刷新
  useEffect(() => {
    const unsubscribe = backend.subscribe((event) => {
      if (event === 'settings') {
        backend
          .getSettings()
          .then((next) => setSettings(next))
          .catch(() => {
            /* ignore */
          });
      }
      if (['ornaments', 'gifts', 'visits', 'sync'].includes(event)) {
        if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = window.setTimeout(() => {
          refreshPublic().catch(() => {
            /* ignore */
          });
        }, 350);
      }
    });
    return () => {
      unsubscribe();
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, [backend, refreshPublic]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    },
    [],
  );

  const handleVerified = useCallback(() => {
    setGatePassed(true);
    maybeStartIntro(settings);
  }, [maybeStartIntro, settings]);

  const handleIntroEnter = useCallback((mode: 'enter' | 'light') => {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
    setShowIntro(false);
    if (mode === 'light') {
      setEntering(true);
      window.setTimeout(() => setEntering(false), 2600);
    }
  }, []);

  const closeModal = useCallback(() => setModal({ type: 'none' }), []);

  const refreshOrnamentsOnly = useCallback(async () => {
    const fresh = await backend.getPublicOrnaments();
    setOrnaments(fresh);
  }, [backend]);

  const handleOrnamentCreated = useCallback(
    (id: string) => {
      setJustAddedId(id);
      setHighlightId(id);
      refreshPublic().catch(() => {
        /* ignore */
      });
      window.setTimeout(() => {
        setJustAddedId((current) => (current === id ? null : current));
      }, 2600);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightId((current) => (current === id ? null : current));
      }, 5200);
    },
    [refreshPublic],
  );

  const handleReplayIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  // 传给树的回调保持稳定引用，弹窗 / toast 之类的状态变化不会触发整棵树重绘
  const handleOrnamentClick = useCallback((ornament: Ornament) => {
    setModal({ type: 'ornament', ornament });
  }, []);
  const handleGiftClick = useCallback((giftId: string) => {
    setModal({ type: 'gifts', giftId });
  }, []);
  const handleOpenGifts = useCallback(() => {
    setModal({ type: 'gifts' });
  }, []);
  const handleMailboxClick = useCallback(() => {
    setModal({ type: 'mail', visibility: 'private' });
  }, []);

  const openAdd = (initialType: AddType | null = null) => {
    setModal({ type: 'add', initialType });
  };

  if (!ready) {
    return (
      <div className="boot-screen">
        <SkyBackground />
        <div className="boot-inner">
          <span className="boot-star" aria-hidden="true">
            ✦
          </span>
          <p>正在点亮圣诞树…</p>
        </div>
      </div>
    );
  }

  if (fatal) {
    return (
      <div className="boot-screen">
        <SkyBackground />
        <div className="boot-inner">
          <h1>圣诞树暂时被云雾遮住了</h1>
          <p>{fatal}</p>
          <button type="button" className="btn-gold" onClick={() => window.location.reload()}>
            重新加载
          </button>
        </div>
      </div>
    );
  }

  if (!gatePassed) {
    return (
      <div className="gate-home">
        <GlobalDefs />
        <SkyBackground />
        <AccessGate settings={settings} onVerified={handleVerified} />
        <MusicControl musicUrl={settings.music_url} />
      </div>
    );
  }

  const greetingLines = settings.greeting.split('\n').filter((line) => line.trim().length > 0);
  const taglineParts = settings.tagline
    .split(/,\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <div className={`home${entering ? ' is-entering' : ''}`}>
      <GlobalDefs />
      <SkyBackground />
      <div className="ambient-orbs" aria-hidden="true">
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} />
        ))}
      </div>

      <header className="topbar">
        <a
          className="brand"
          href="/"
          onClick={(e) => e.preventDefault()}
          aria-label={
            settings.site_name_zh
              ? `${settings.site_name} · ${settings.site_name_zh}`
              : settings.site_name
          }
        >
          <span className="brand-mark">
            <BrandMark />
          </span>
          <span className="brand-text">
            <span className="brand-en">{settings.site_name}</span>
            <span className="brand-zh">
              {settings.site_name_zh
                ? `${settings.site_name_zh} · ${settings.theme}`
                : settings.theme}
            </span>
          </span>
        </a>

        <div className="topbar-actions">
          <MusicControl musicUrl={settings.music_url} />
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="打开菜单"
          >
            <MenuIcon size={20} />
          </button>
        </div>
      </header>

      <section className="hero-copy" aria-label="圣诞祝福">
        <p className="hero-script">Merry Christmas</p>
        <p className="hero-greeting">
          {greetingLines.map((line, i) => (
            <span key={i}>
              {line}
              {i < greetingLines.length - 1 ? <br /> : null}
            </span>
          ))}
        </p>
        <div className="hero-divider" aria-hidden="true">
          <span />
          <i />
          <span />
        </div>
        <p className="hero-tagline">
          {taglineParts.map((part, i) => (
            <span key={i}>
              {part}
              {i < taglineParts.length - 1 ? ',' : ''}
              {i < taglineParts.length - 1 ? <br /> : null}
            </span>
          ))}
        </p>
        <p className="hero-theme">{settings.theme}</p>
      </section>

      <main className="tree-area">
        <ChristmasTree
          ornaments={ornaments}
          stats={stats}
          gifts={gifts}
          justAddedId={justAddedId}
          highlightId={highlightId}
          entering={entering}
          onOrnamentClick={handleOrnamentClick}
          onGiftClick={handleGiftClick}
          onOpenGifts={handleOpenGifts}
          onMailboxClick={handleMailboxClick}
        />
      </main>

      <aside className="action-rail" aria-label="互动入口">
        <button type="button" className="action-btn is-primary" onClick={() => openAdd(null)}>
          <span className="action-icon">
            <OrnamentIcon size={22} />
          </span>
          <span className="action-text">
            <strong>添加挂饰</strong>
            <small>挂上一份心意</small>
          </span>
        </button>
        <button type="button" className="action-btn" onClick={() => openAdd('photo')}>
          <span className="action-icon">
            <ImageIcon size={21} />
          </span>
          <span className="action-text">
            <strong>挂照片</strong>
            <small>做成拍立得挂上树</small>
          </span>
        </button>
        <button type="button" className="action-btn" onClick={() => openAdd('drawing')}>
          <span className="action-icon">
            <PenIcon size={21} />
          </span>
          <span className="action-text">
            <strong>手绘挂饰</strong>
            <small>画一个独一无二</small>
          </span>
        </button>
        <button type="button" className="action-btn" onClick={() => setModal({ type: 'gifts' })}>
          <span className="action-icon">
            <GiftIcon size={21} />
          </span>
          <span className="action-text">
            <strong>树底礼物</strong>
            <small>拆开一份圣诞惊喜</small>
          </span>
        </button>
        <button
          type="button"
          className="action-btn"
          onClick={() => setModal({ type: 'mail', visibility: 'private' })}
        >
          <span className="action-icon">
            <MailboxIcon size={21} />
          </span>
          <span className="action-text">
            <strong>私人信箱</strong>
            <small>只说给植树人听</small>
          </span>
        </button>
      </aside>

      <footer className="stats-bar" aria-label="圣诞树实时统计">
        <div className="stat-item">
          <span className="stat-icon">
            <SparkleIcon size={16} />
          </span>
          <span className="stat-num" key={`lights-${stats.lights}`}>{stats.lights}</span>
          <span className="stat-label">盏灯已点亮</span>
        </div>
        <span className="stat-divider" aria-hidden="true" />
        <div className="stat-item">
          <span className="stat-icon">
            <OrnamentIcon size={16} />
          </span>
          <span className="stat-num" key={`ornaments-${stats.ornaments}`}>{stats.ornaments}</span>
          <span className="stat-label">枚挂饰</span>
        </div>
        <span className="stat-divider" aria-hidden="true" />
        <div className="stat-item">
          <span className="stat-icon">
            <GiftIcon size={16} />
          </span>
          <span className="stat-num" key={`gifts-${gifts.length}`}>{gifts.length}</span>
          <span className="stat-label">份礼物</span>
        </div>
        <span className="stat-divider" aria-hidden="true" />
        <div className="stat-item">
          <span className="stat-icon">
            <ImageIcon size={16} />
          </span>
          <span className="stat-num" key={`photos-${stats.photos}`}>{stats.photos}</span>
          <span className="stat-label">张照片</span>
        </div>
      </footer>

      <nav className="mobile-dock" aria-label="互动入口">
        <button type="button" className="dock-btn is-primary" onClick={() => openAdd(null)}>
          <OrnamentIcon size={21} />
          <span>挂饰</span>
        </button>
        <button type="button" className="dock-btn" onClick={() => openAdd('photo')}>
          <ImageIcon size={21} />
          <span>照片</span>
        </button>
        <button type="button" className="dock-btn" onClick={() => openAdd('drawing')}>
          <PenIcon size={21} />
          <span>手绘</span>
        </button>
        <button type="button" className="dock-btn" onClick={() => setModal({ type: 'gifts' })}>
          <GiftIcon size={21} />
          <span>礼物</span>
        </button>
        <button
          type="button"
          className="dock-btn"
          onClick={() => setModal({ type: 'mail', visibility: 'private' })}
        >
          <MailboxIcon size={21} />
          <span>信箱</span>
        </button>
      </nav>

      <MenuDrawer
        open={menuOpen}
        settings={settings}
        onClose={() => setMenuOpen(false)}
        onReplayIntro={handleReplayIntro}
        onOpenGifts={() => setModal({ type: 'gifts' })}
        onOpenPhoto={() => openAdd('photo')}
        onOpenDrawing={() => openAdd('drawing')}
      />

      <Suspense fallback={null}>
        {modal.type === 'add' ? (
          <AddOrnamentModal
            key={modal.initialType ?? 'add-default'}
            initialType={modal.initialType ?? null}
            ornaments={ornaments}
            siteName={settings.site_name}
            onClose={closeModal}
            onCreated={handleOrnamentCreated}
            onRefreshOrnaments={refreshOrnamentsOnly}
          />
        ) : null}

        {modal.type === 'mail' ? (
          <MailboxModal
            initialVisibility={modal.visibility ?? 'private'}
            onClose={closeModal}
            onSent={() => {
              refreshPublic().catch(() => {
                /* ignore */
              });
            }}
          />
        ) : null}

        {modal.type === 'gifts' ? (
          <GiftsModal gifts={gifts} focusGiftId={modal.giftId ?? null} onClose={closeModal} />
        ) : null}

        {modal.type === 'ornament' ? (
          <OrnamentDetailModal
            ornament={modal.ornament}
            onClose={closeModal}
            onAddAnother={() => setModal({ type: 'add' })}
          />
        ) : null}
      </Suspense>

      {showIntro ? <IntroOverlay settings={settings} onEnter={handleIntroEnter} /> : null}

      <Toast toast={toast} />
    </div>
  );
}
