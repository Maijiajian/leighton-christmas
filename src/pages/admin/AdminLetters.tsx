import { useCallback, useEffect, useRef, useState } from 'react';
import { getBackend } from '../../lib/backend';
import type { PrivateLetter } from '../../lib/types';
import { formatFriendlyDate, getInitial } from '../../lib/utils';
import { MailOpenIcon, ReplyIcon, TrashIcon } from '../../components/Icons';

interface AdminLettersProps {
  dataVersion: number;
  onChanged: () => void;
}

type FilterKey = 'all' | 'unread' | 'unreplied' | 'replied' | 'anonymous';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: '全部信件' },
  { key: 'unread', label: '未读' },
  { key: 'unreplied', label: '待回信' },
  { key: 'replied', label: '已回信' },
  { key: 'anonymous', label: '匿名私信' },
];

const MAX_REPLY = 800;

function LetterImage({ path }: { path: string }) {
  const backend = getBackend();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setFailed(false);
    backend
      .getPrivateImageUrl(path)
      .then((signed) => {
        if (!alive) return;
        if (signed) setUrl(signed);
        else setFailed(true);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [backend, path]);

  if (failed) return <p className="admin-image-failed">图片暂时无法加载</p>;
  if (!url) return <p className="admin-image-loading">正在安全加载图片…</p>;
  return (
    <a className="admin-letter-image" href={url} target="_blank" rel="noopener noreferrer">
      <img src={url} alt="私人信件附图" loading="lazy" />
    </a>
  );
}

export function AdminLetters({ dataVersion, onChanged }: AdminLettersProps) {
  const backend = getBackend();
  const [letters, setLetters] = useState<PrivateLetter[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const confirmTimer = useRef<number | null>(null);
  const [replyEditingId, setReplyEditingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [confirmReplyClearId, setConfirmReplyClearId] = useState<string | null>(null);
  const replyConfirmTimer = useRef<number | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const list = await backend.listPrivateLetters();
      setLetters(list);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取私人信件失败');
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [backend]);

  useEffect(() => {
    void reload();
  }, [reload, dataVersion]);

  useEffect(
    () => () => {
      if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
      if (replyConfirmTimer.current) window.clearTimeout(replyConfirmTimer.current);
    },
    [],
  );

  const armDelete = (id: string) => {
    if (confirmDeleteId === id) return true;
    if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    setConfirmDeleteId(id);
    confirmTimer.current = window.setTimeout(() => setConfirmDeleteId(null), 3500);
    return false;
  };

  const toggleRead = async (letter: PrivateLetter) => {
    setBusyId(letter.id);
    try {
      await backend.updatePrivateLetter(letter.id, { is_read: !letter.is_read });
      setLetters((prev) =>
        prev.map((l) => (l.id === letter.id ? { ...l, is_read: !l.is_read } : l)),
      );
      setError('');
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : '更新信件状态失败');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (letter: PrivateLetter) => {
    if (!armDelete(letter.id)) return;
    setBusyId(letter.id);
    try {
      await backend.deletePrivateLetter(letter.id);
      setLetters((prev) => prev.filter((l) => l.id !== letter.id));
      setConfirmDeleteId(null);
      if (replyEditingId === letter.id) {
        setReplyEditingId(null);
        setReplyDraft('');
      }
      setError('');
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除信件失败');
    } finally {
      setBusyId(null);
    }
  };

  const startReply = (letter: PrivateLetter) => {
    setReplyEditingId(letter.id);
    setReplyDraft(letter.reply ?? '');
    setConfirmReplyClearId(null);
    setError('');
  };

  const cancelReply = () => {
    setReplyEditingId(null);
    setReplyDraft('');
  };

  const saveReply = async (letter: PrivateLetter) => {
    const text = replyDraft.trim();
    if (!text) {
      setError('回信内容还没有写呢。');
      return;
    }
    if (Array.from(text).length > MAX_REPLY) {
      setError(`回信最多 ${MAX_REPLY} 个字，请精简一下。`);
      return;
    }
    setBusyId(letter.id);
    try {
      await backend.updatePrivateLetter(letter.id, { reply: text });
      const now = new Date().toISOString();
      setLetters((prev) =>
        prev.map((l) =>
          l.id === letter.id ? { ...l, reply: text, replied_at: now, is_read: true } : l,
        ),
      );
      setReplyEditingId(null);
      setReplyDraft('');
      setError('');
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : '寄出回信失败');
    } finally {
      setBusyId(null);
    }
  };

  const clearReply = async (letter: PrivateLetter) => {
    if (confirmReplyClearId !== letter.id) {
      if (replyConfirmTimer.current) window.clearTimeout(replyConfirmTimer.current);
      setConfirmReplyClearId(letter.id);
      replyConfirmTimer.current = window.setTimeout(() => setConfirmReplyClearId(null), 3500);
      return;
    }
    setBusyId(letter.id);
    try {
      await backend.updatePrivateLetter(letter.id, { reply: null });
      setLetters((prev) =>
        prev.map((l) => (l.id === letter.id ? { ...l, reply: null, replied_at: null } : l)),
      );
      setConfirmReplyClearId(null);
      if (replyEditingId === letter.id) cancelReply();
      setError('');
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除回信失败');
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    all: letters.length,
    unread: letters.filter((l) => !l.is_read).length,
    unreplied: letters.filter((l) => !l.reply).length,
    replied: letters.filter((l) => Boolean(l.reply)).length,
    anonymous: letters.filter((l) => l.visibility === 'anonymous').length,
  };

  const filtered = letters.filter((l) => {
    if (filter === 'unread' && l.is_read) return false;
    if (filter === 'unreplied' && l.reply) return false;
    if (filter === 'replied' && !l.reply) return false;
    if (filter === 'anonymous' && l.visibility !== 'anonymous') return false;
    return true;
  });

  return (
    <div className="admin-section">
      <div className="admin-privacy-banner">
        <MailOpenIcon size={18} />
        <p>
          这里是只属于植树人的私人信箱。信件通过数据库行级安全策略（RLS）保护，普通访客无法通过网页或接口读取。写下回信后，朋友可以凭寄信时拿到的查询码在信箱里读到你的回信。
        </p>
      </div>

      <div className="admin-toolbar">
        <div className="admin-filter-tabs" role="tablist" aria-label="信件筛选">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={filter === f.key ? 'is-active' : ''}
              onClick={() => setFilter(f.key)}
              role="tab"
              aria-selected={filter === f.key}
            >
              {f.label}
              <em>{counts[f.key]}</em>
            </button>
          ))}
        </div>
        <div className="admin-toolbar-right">
          <button type="button" className="btn-subtle small" onClick={() => void reload()} disabled={loading}>
            {loading ? '刷新中…' : '刷新'}
          </button>
        </div>
      </div>

      {error ? <div className="admin-alert"><span>{error}</span></div> : null}

      {loading && !loaded ? (
        <div className="admin-list" aria-hidden="true">
          {[0, 1].map((i) => (
            <div className="admin-skeleton-card" key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-empty">
          <p>{letters.length === 0 ? '私人信箱里还没有信件' : '没有符合筛选条件的信件'}</p>
          <small>朋友点击圣诞树底部的红色信箱，就可以给你寄一封只属于你的信。</small>
        </div>
      ) : (
        <div className="admin-list">
          {filtered.map((letter) => (
            <article
              key={letter.id}
              className={`admin-item letter-item${!letter.is_read ? ' is-unread' : ''}`}
            >
              <div className="admin-item-head">
                <div className="admin-item-who">
                  <span className="admin-avatar" aria-hidden="true">
                    {getInitial(letter.nickname)}
                  </span>
                  <div>
                    <strong>
                      {letter.nickname}
                      {letter.visibility === 'anonymous' ? (
                        <span className="badge badge-muted">匿名私信</span>
                      ) : (
                        <span className="badge badge-gold">仅植树人可见</span>
                      )}
                    </strong>
                    <small>{letter.contact ? `联系方式：${letter.contact}` : '未留下联系方式'}</small>
                  </div>
                </div>
                <div className="admin-item-meta">
                  {!letter.is_read ? <span className="badge badge-red">未读</span> : null}
                  {letter.reply ? (
                    <span className="badge badge-green">已回信</span>
                  ) : (
                    <span className="badge badge-muted">待回信</span>
                  )}
                  <time dateTime={letter.created_at}>{formatFriendlyDate(letter.created_at)}</time>
                </div>
              </div>

              <h4 className="admin-item-title">{letter.title}</h4>
              <p className="admin-item-text is-letter">{letter.content}</p>

              {letter.image_path ? <LetterImage path={letter.image_path} /> : null}

              {replyEditingId === letter.id ? (
                <div className="admin-reply-editor">
                  <label className="admin-reply-label" htmlFor={`reply-${letter.id}`}>
                    <ReplyIcon size={13} />
                    写下植树人的回信
                  </label>
                  <textarea
                    id={`reply-${letter.id}`}
                    rows={4}
                    value={replyDraft}
                    maxLength={MAX_REPLY}
                    placeholder="写一句温柔的回信，朋友打开信箱就能读到…"
                    onChange={(e) => setReplyDraft(e.target.value)}
                    disabled={busyId === letter.id}
                  />
                  <div className="admin-reply-meta">
                    <span>
                      {Array.from(replyDraft).length}/{MAX_REPLY}
                    </span>
                    <div className="admin-reply-actions">
                      <button
                        type="button"
                        className="btn-subtle small"
                        onClick={cancelReply}
                        disabled={busyId === letter.id}
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        className="btn-gold small"
                        onClick={() => void saveReply(letter)}
                        disabled={busyId === letter.id}
                      >
                        <ReplyIcon size={14} />
                        {busyId === letter.id ? '正在寄出…' : letter.reply ? '保存修改' : '寄出回信'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : letter.reply ? (
                <div className="admin-reply-existing">
                  <span className="admin-reply-label">
                    <ReplyIcon size={12} />
                    植树人的回信
                    {letter.replied_at ? ` · ${formatFriendlyDate(letter.replied_at)}` : ''}
                  </span>
                  <p>{letter.reply}</p>
                  <div className="admin-reply-actions">
                    <button
                      type="button"
                      className="btn-subtle small"
                      onClick={() => startReply(letter)}
                      disabled={busyId === letter.id}
                    >
                      修改回信
                    </button>
                    <button
                      type="button"
                      className="btn-danger small"
                      onClick={() => void clearReply(letter)}
                      disabled={busyId === letter.id}
                    >
                      {confirmReplyClearId === letter.id ? '再次点击确认删除' : '删除回信'}
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="admin-item-actions">
                {!letter.reply && replyEditingId !== letter.id ? (
                  <button
                    type="button"
                    className="btn-gold small"
                    onClick={() => startReply(letter)}
                    disabled={busyId === letter.id}
                  >
                    <ReplyIcon size={14} />
                    写回信
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn-subtle small"
                  onClick={() => void toggleRead(letter)}
                  disabled={busyId === letter.id}
                >
                  {letter.is_read ? '标记为未读' : '标记为已读'}
                </button>
                <button
                  type="button"
                  className="btn-danger small"
                  onClick={() => void remove(letter)}
                  disabled={busyId === letter.id}
                >
                  <TrashIcon size={14} />
                  {confirmDeleteId === letter.id ? '再次点击确认删除' : '删除信件'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
