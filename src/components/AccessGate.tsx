import { useState, type FormEvent } from 'react';
import { getBackend } from '../lib/backend';
import type { SiteSettings } from '../lib/types';
import { LockIcon, SparkleIcon } from './Icons';

interface AccessGateProps {
  settings: SiteSettings;
  onVerified: () => void;
}

export function AccessGate({ settings, onVerified }: AccessGateProps) {
  const backend = getBackend();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('请先输入访问密码。');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const ok = await backend.verifySitePassword(password);
      if (ok) {
        try {
          sessionStorage.setItem('leighton_access_verified', '1');
        } catch {
          /* ignore */
        }
        onVerified();
      } else {
        setError('密码似乎不太对，再想一想？');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '验证失败，请稍后再试。');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gate-screen">
      <div className="gate-card">
        <div className="gate-mascot" aria-hidden="true">
          <img src="/nailong.webp" alt="" draggable={false} />
        </div>
        <div className="gate-emblem" aria-hidden="true">
          <SparkleIcon size={16} />
          <LockIcon size={26} />
        </div>
        <p className="gate-eyebrow">PRIVATE WINTER GARDEN</p>
        <h1 className="gate-title">恭喜你发现了这一棵圣诞树</h1>
        <p className="gate-text">
          {settings.site_name_zh || 'Leighton'} 已经挂上了灯，请输入植树人设置的访问密码，轻轻推开这扇门。
        </p>
        <form className="gate-form" onSubmit={onSubmit}>
          <label className="gate-label" htmlFor="gate-password">
            访问密码
          </label>
          <div className="gate-input-row">
            <input
              id="gate-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入访问密码"
              autoComplete="current-password"
              autoFocus
              disabled={busy}
            />
            <button type="submit" className="btn-gold" disabled={busy}>
              {busy ? '正在核对…' : '轻轻推开'}
            </button>
          </div>
          {error ? <p className="gate-error">{error}</p> : null}
        </form>
        <p className="gate-foot">密码验证在服务端完成，不会保存在网页代码中。</p>
      </div>
    </div>
  );
}
