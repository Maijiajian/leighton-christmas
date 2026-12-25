import { useEffect, useState, type FormEvent } from 'react';
import { getBackend, IS_SUPABASE_CONFIGURED } from '../../lib/backend';
import { DEFAULT_SETTINGS } from '../../lib/config';
import type { SiteSettings } from '../../lib/types';
import { LockIcon, ShieldIcon } from '../../components/Icons';

interface AdminSettingsProps {
  dataVersion: number;
  onChanged: () => void;
}

export function AdminSettings({ dataVersion, onChanged }: AdminSettingsProps) {
  const backend = getBackend();
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    let alive = true;
    backend
      .getSettings()
      .then((s) => {
        if (alive) setForm(s);
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : '读取设置失败');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [backend, dataVersion]);

  const update = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedMsg('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const { access_password_enabled: _ignored, ...patch } = form;
      const next = await backend.updateSettings(patch);
      setForm(next);
      setSavedMsg('网站设置已保存，前台会实时更新。');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请稍后再试。');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (passwordBusy) return;
    setPasswordError('');
    setPasswordMsg('');
    if (newPassword.length < 4) {
      setPasswordError('访问密码至少需要 4 位。');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的密码不一致。');
      return;
    }
    setPasswordBusy(true);
    try {
      await backend.setSitePassword(newPassword);
      const next = await backend.getSettings();
      setForm(next);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg('访问密码已更新，下次访问需要输入新密码。');
      onChanged();
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : '设置访问密码失败。');
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleDisablePassword = async () => {
    if (passwordBusy) return;
    setPasswordBusy(true);
    setPasswordError('');
    setPasswordMsg('');
    try {
      await backend.setSitePassword('');
      const next = await backend.getSettings();
      setForm(next);
      setPasswordMsg('访问密码已关闭，任何拿到链接的朋友都可以直接进入。');
      onChanged();
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : '关闭访问密码失败。');
    } finally {
      setPasswordBusy(false);
    }
  };

  if (loading) {
    return <div className="admin-skeleton-card" aria-hidden="true" />;
  }

  return (
    <div className="admin-settings">
      <form className="admin-panel admin-form" onSubmit={handleSave}>
        <div className="admin-panel-head">
          <h3>首页文字与背景音乐</h3>
          <span className="admin-panel-hint">保存后首页立即更新</span>
        </div>

        <div className="admin-form-grid two">
          <label className="field">
            <span>网站英文名称</span>
            <input
              type="text"
              value={form.site_name}
              maxLength={60}
              onChange={(e) => update('site_name', e.target.value)}
            />
          </label>
          <label className="field">
            <span>网站副名称（显示在标题下方）</span>
            <input
              type="text"
              value={form.site_name_zh}
              maxLength={30}
              onChange={(e) => update('site_name_zh', e.target.value)}
            />
          </label>
        </div>

        <div className="admin-form-grid two">
          <label className="field">
            <span>英文主题</span>
            <input
              type="text"
              value={form.theme}
              maxLength={80}
              onChange={(e) => update('theme', e.target.value)}
            />
          </label>
          <label className="field">
            <span>网站标语</span>
            <input
              type="text"
              value={form.tagline}
              maxLength={140}
              onChange={(e) => update('tagline', e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span>首页祝福文字（换行会按照原样显示）</span>
          <textarea
            rows={3}
            value={form.greeting}
            maxLength={220}
            onChange={(e) => update('greeting', e.target.value)}
          />
        </label>

        <label className="field">
          <span>背景音乐链接（选填）</span>
          <input
            type="url"
            value={form.music_url}
            maxLength={500}
            placeholder="留空使用内置八音盒旋律，或填写 https://.../song.mp3"
            onChange={(e) => update('music_url', e.target.value)}
          />
          <small className="field-hint">
            链接需要可以公开访问。音乐默认不会自动播放，访客点击右上角音乐按钮后才会响起。
          </small>
        </label>

        <div className="admin-switch-row">
          <div>
            <strong>开场动画</strong>
            <small>首次访问时播放 3~5 秒的「Merry Christmas」开场动画，支持跳过，刷新不会重复强制播放。</small>
          </div>
          <button
            type="button"
            className={`switch${form.intro_enabled ? ' is-on' : ''}`}
            onClick={() => update('intro_enabled', !form.intro_enabled)}
            role="switch"
            aria-checked={form.intro_enabled}
            aria-label="开场动画开关"
          >
            <span />
          </button>
        </div>

        {error ? <p className="form-error">{error}</p> : null}
        {savedMsg ? <p className="form-success">{savedMsg}</p> : null}

        <div className="admin-form-actions">
          <button type="submit" className="btn-gold" disabled={saving}>
            {saving ? '正在保存…' : '保存设置'}
          </button>
        </div>
      </form>

      <section className="admin-panel admin-password-panel">
        <div className="admin-panel-head">
          <h3>
            <LockIcon size={17} />
            网站访问密码
          </h3>
          <span className={`admin-badge${form.access_password_enabled ? ' is-on' : ''}`}>
            {form.access_password_enabled ? '已启用' : '未启用'}
          </span>
        </div>
        <p className="admin-panel-desc">
          启用后，朋友打开链接需要先输入访问密码。密码只保存为服务端 BCrypt 哈希，验证在数据库 RPC 中完成，
          不会出现在网页源代码里。适合只想把圣诞树分享给熟悉朋友的场景。
        </p>

        {form.access_password_enabled ? (
          <div className="admin-password-status">
            <ShieldIcon size={17} />
            <span>当前已启用访问密码，朋友进入网站前需要输入密码。</span>
            <button
              type="button"
              className="btn-subtle small"
              onClick={() => void handleDisablePassword()}
              disabled={passwordBusy}
            >
              关闭访问密码
            </button>
          </div>
        ) : null}

        <form className="admin-form" onSubmit={handleSetPassword}>
          <div className="admin-form-grid two">
            <label className="field">
              <span>新访问密码（4~64 位）</span>
              <input
                type="password"
                value={newPassword}
                maxLength={64}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={form.access_password_enabled ? '输入新密码以更新' : '例如：winter2026'}
                autoComplete="new-password"
              />
            </label>
            <label className="field">
              <span>确认访问密码</span>
              <input
                type="password"
                value={confirmPassword}
                maxLength={64}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="再输入一次"
                autoComplete="new-password"
              />
            </label>
          </div>
          {passwordError ? <p className="form-error">{passwordError}</p> : null}
          {passwordMsg ? <p className="form-success">{passwordMsg}</p> : null}
          <div className="admin-form-actions">
            <button type="submit" className="btn-gold" disabled={passwordBusy}>
              {passwordBusy ? '正在更新…' : form.access_password_enabled ? '更新访问密码' : '启用访问密码'}
            </button>
          </div>
        </form>

        {!IS_SUPABASE_CONFIGURED ? (
          <p className="admin-panel-note">
            当前是本地预览模式：密码只保存在此浏览器中用于演示。正式上线配置 Supabase 后，密码会通过
            <code> admin_set_site_password </code> RPC 以 BCrypt 哈希保存到 <code>site_secrets</code> 表。
          </p>
        ) : null}
      </section>

      <section className="admin-panel admin-account-panel">
        <div className="admin-panel-head">
          <h3>管理员与运行环境</h3>
        </div>
        <div className="admin-info-grid">
          <div>
            <span>运行模式</span>
            <strong>{IS_SUPABASE_CONFIGURED ? 'Supabase 云端模式' : '本地预览模式（localStorage）'}</strong>
          </div>
          <div>
            <span>管理员身份验证</span>
            <strong>{IS_SUPABASE_CONFIGURED ? 'Supabase Auth 邮箱 + 密码' : '本地演示账号 admin@local.test'}</strong>
          </div>
          <div>
            <span>私人信件权限</span>
            <strong>{IS_SUPABASE_CONFIGURED ? '仅管理员可读（数据库 RLS 强制）' : '仅保存在当前浏览器'}</strong>
          </div>
          <div>
            <span>管理员设置方式</span>
            <strong>在 Supabase SQL Editor 将 profiles.role 设为 admin</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
