import { useEffect } from 'react';
import { IS_SUPABASE_CONFIGURED } from '../lib/config';
import type { SiteSettings } from '../lib/types';
import {
  CloseIcon,
  GiftIcon,
  ImageIcon,
  PenIcon,
  ShieldIcon,
  SparkleIcon,
} from './Icons';

interface MenuDrawerProps {
  open: boolean;
  settings: SiteSettings;
  onClose: () => void;
  onReplayIntro: () => void;
  onOpenGifts: () => void;
  onOpenPhoto: () => void;
  onOpenDrawing: () => void;
}

export function MenuDrawer({
  open,
  settings,
  onClose,
  onReplayIntro,
  onOpenGifts,
  onOpenPhoto,
  onOpenDrawing,
}: MenuDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      <div
        className={`drawer-backdrop${open ? ' is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`menu-drawer${open ? ' is-open' : ''}`}
        aria-label="网站菜单"
        aria-hidden={!open}
      >
        <div className="drawer-head">
          <span className="drawer-eyebrow">MENU</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭菜单">
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="drawer-brand">
          <p className="drawer-script">Merry Christmas</p>
          <h3>{settings.site_name}</h3>
          <p>
            {settings.site_name_zh
              ? `${settings.site_name_zh} · ${settings.theme}`
              : settings.theme}
          </p>
        </div>

        <nav className="drawer-nav">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGifts();
            }}
          >
            <GiftIcon size={18} />
            <span>树底的礼物盒</span>
            <em>→</em>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPhoto();
            }}
          >
            <ImageIcon size={18} />
            <span>挂一张拍立得照片</span>
            <em>→</em>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDrawing();
            }}
          >
            <PenIcon size={18} />
            <span>画一枚手绘挂饰</span>
            <em>→</em>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onReplayIntro();
            }}
          >
            <SparkleIcon size={18} />
            <span>重看开场动画</span>
            <em>↻</em>
          </button>
          <a href="/admin">
            <ShieldIcon size={18} />
            <span>管理员后台</span>
            <em>→</em>
          </a>
        </nav>

        <div className="drawer-foot">
          {IS_SUPABASE_CONFIGURED ? (
            <p className="drawer-mode">
              <span className="mode-dot is-cloud" />
              云端模式已连接 · 数据实时同步
            </p>
          ) : (
            <p className="drawer-mode">
              <span className="mode-dot is-local" />
              本地预览模式 · 数据保存在此浏览器
            </p>
          )}
          <p className="drawer-tagline">{settings.tagline}</p>
          <p className="drawer-copy">
            © {new Date().getFullYear()} {settings.site_name_zh || 'Leighton'}
          </p>
        </div>
      </aside>
    </>
  );
}
