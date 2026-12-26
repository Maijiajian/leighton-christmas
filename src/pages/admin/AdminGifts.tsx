import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { getBackend } from '../../lib/backend';
import type { Gift, GiftInput } from '../../lib/types';
import {
  compressImageBlob,
  formatDateTime,
  formatUnlockCountdown,
  isSafeHttpUrl,
  validateImageFile,
} from '../../lib/utils';
import { CloseIcon, PlusIcon, TrashIcon, UploadIcon } from '../../components/Icons';
import { GiftBoxArt } from '../../components/ChristmasTree';
import { Modal } from '../../components/Modal';

interface AdminGiftsProps {
  dataVersion: number;
  onChanged: () => void;
}

interface GiftFormState {
  id?: string;
  title: string;
  description: string;
  content_type: Gift['content_type'];
  content: string;
  image_url: string | null;
  link_url: string;
  unlock_at: string;
  is_active: boolean;
  sort_order: number;
}

const TYPE_LABELS: Record<Gift['content_type'], string> = {
  text: '文字祝福',
  letter: '一封公开信',
  image: '一张图片',
  music: '一首音乐',
  link: '一个惊喜网页',
};

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function AdminGifts({ dataVersion, onChanged }: AdminGiftsProps) {
  const backend = getBackend();
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<GiftFormState | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const confirmTimer = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const list = await backend.listAdminGifts();
      setGifts(list);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取礼物盒失败');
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
    },
    [],
  );

  const openNew = () => {
    setFormError('');
    const maxSort = gifts.reduce((max, g) => Math.max(max, g.sort_order), 0);
    setEditing({
      title: '',
      description: '',
      content_type: 'text',
      content: '',
      image_url: null,
      link_url: '',
      unlock_at: '',
      is_active: true,
      sort_order: maxSort + 1,
    });
  };

  const openEdit = (gift: Gift) => {
    setFormError('');
    setEditing({
      id: gift.id,
      title: gift.title,
      description: gift.description,
      content_type: gift.content_type,
      content: gift.content,
      image_url: gift.image_url,
      link_url: gift.link_url ?? '',
      unlock_at: toLocalInput(gift.unlock_at),
      is_active: gift.is_active,
      sort_order: gift.sort_order,
    });
  };

  const patchForm = (patch: Partial<GiftFormState>) => {
    setEditing((prev) => (prev ? { ...prev, ...patch } : prev));
    setFormError('');
  };

  const handleImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    setUploading(true);
    setFormError('');
    try {
      const blob = await compressImageBlob(file, { maxDim: 1400, quality: 0.84 });
      const uploaded = await backend.uploadPublicImage(blob, 'gifts', 'jpg');
      patchForm({ image_url: uploaded.url });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '图片上传失败');
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setFormError('');
    if (!editing.title.trim()) {
      setFormError('请填写礼物标题。');
      return;
    }
    if (
      (editing.content_type === 'text' || editing.content_type === 'letter') &&
      !editing.content.trim()
    ) {
      setFormError('请填写礼物内容。');
      return;
    }
    if (editing.content_type === 'image' && !editing.image_url) {
      setFormError('请上传一张礼物图片。');
      return;
    }
    if (
      (editing.content_type === 'music' || editing.content_type === 'link') &&
      !editing.link_url.trim()
    ) {
      setFormError(editing.content_type === 'music' ? '请填写音乐链接。' : '请填写惊喜网页链接。');
      return;
    }
    if (
      (editing.content_type === 'music' || editing.content_type === 'link') &&
      editing.link_url.trim() &&
      !isSafeHttpUrl(editing.link_url)
    ) {
      setFormError('链接需要以 https:// 或 http:// 开头。');
      return;
    }
    setSaving(true);
    try {
      const input: GiftInput = {
        id: editing.id,
        title: editing.title.trim(),
        description: editing.description.trim(),
        content_type: editing.content_type,
        content: editing.content,
        image_url: editing.content_type === 'image' ? editing.image_url : null,
        link_url:
          editing.content_type === 'music' || editing.content_type === 'link'
            ? editing.link_url.trim() || null
            : null,
        unlock_at: fromLocalInput(editing.unlock_at),
        is_active: editing.is_active,
        sort_order: Number.isFinite(editing.sort_order) ? Math.round(editing.sort_order) : 0,
      };
      await backend.saveGift(input);
      setEditing(null);
      await reload();
      onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '保存礼物失败');
    } finally {
      setSaving(false);
    }
  };

  const armDelete = (id: string) => {
    if (confirmKey === id) return true;
    if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    setConfirmKey(id);
    confirmTimer.current = window.setTimeout(() => setConfirmKey(null), 3500);
    return false;
  };

  const remove = async (gift: Gift) => {
    if (!armDelete(gift.id)) return;
    setConfirmKey(null);
    setBusyId(gift.id);
    try {
      await backend.deleteGift(gift.id);
      await reload();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除礼物盒失败');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <p className="admin-toolbar-note">
          树底默认展示前 4 份已启用的礼物盒，更多礼物可在「礼物盒」弹窗中查看。
        </p>
        <div className="admin-toolbar-right">
          <button type="button" className="btn-subtle small" onClick={() => void reload()} disabled={loading}>
            {loading ? '刷新中…' : '刷新'}
          </button>
          <button type="button" className="btn-gold small" onClick={openNew}>
            <PlusIcon size={15} />
            新增礼物盒
          </button>
        </div>
      </div>

      {error ? <div className="admin-alert"><span>{error}</span></div> : null}

      {loading && !loaded ? (
        <div className="admin-card-grid" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div className="admin-skeleton-card" key={i} />
          ))}
        </div>
      ) : gifts.length === 0 ? (
        <div className="admin-empty">
          <p>还没有礼物盒</p>
          <small>新增一份礼物，访客点击圣诞树底的礼物盒就能拆开你的心意。</small>
          <button type="button" className="btn-gold small" onClick={openNew}>
            <PlusIcon size={15} />
            新增第一份礼物
          </button>
        </div>
      ) : (
        <div className="admin-gift-grid">
          {gifts.map((gift, i) => {
            const unlockTime = gift.unlock_at ? new Date(gift.unlock_at).getTime() : null;
            const unlocked = unlockTime === null || unlockTime <= Date.now();
            return (
              <article key={gift.id} className={`admin-gift-card${gift.is_active ? '' : ' is-inactive'}`}>
                <div className="admin-gift-art" aria-hidden="true">
                  <GiftBoxArt variant={i} locked={!unlocked} />
                </div>
                <div className="admin-gift-body">
                  <div className="admin-gift-badges">
                    <span className={`badge ${gift.is_active ? 'badge-green' : 'badge-muted'}`}>
                      {gift.is_active ? '已启用' : '已停用'}
                    </span>
                    <span className={`badge ${unlocked ? 'badge-gold' : 'badge-blue'}`}>
                      {unlocked ? '已解锁' : '定时锁定'}
                    </span>
                    <span className="badge badge-plain">{TYPE_LABELS[gift.content_type]}</span>
                  </div>
                  <strong>{gift.title}</strong>
                  <p>{gift.description || '（没有介绍文字）'}</p>
                  <small>
                    排序 {gift.sort_order}
                    {gift.unlock_at
                      ? unlocked
                        ? ` · 已于 ${formatDateTime(gift.unlock_at)} 解锁`
                        : ` · ${formatDateTime(gift.unlock_at)} 解锁（${formatUnlockCountdown(gift.unlock_at)}）`
                      : ' · 立即解锁'}
                  </small>
                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="btn-subtle small"
                      onClick={() => openEdit(gift)}
                      disabled={busyId === gift.id}
                    >
                      编辑内容
                    </button>
                    <button
                      type="button"
                      className="btn-danger small"
                      onClick={() => void remove(gift)}
                      disabled={busyId === gift.id}
                    >
                      <TrashIcon size={14} />
                      {confirmKey === gift.id ? '确认删除？' : '删除'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing ? (
        <Modal
          onClose={() => setEditing(null)}
          title={editing.id ? '编辑礼物盒' : '新增礼物盒'}
          subtitle="礼物内容会真实展示给点开礼物盒的访客"
          size="md"
          className="gift-admin-modal"
        >
          <form className="admin-form" onSubmit={save}>
            <div className="admin-form-grid two">
              <label className="field">
                <span>礼物标题</span>
                <input
                  type="text"
                  value={editing.title}
                  maxLength={60}
                  onChange={(e) => patchForm({ title: e.target.value })}
                  placeholder="例如：第一份礼物 · 冬夜来信"
                />
              </label>
              <label className="field">
                <span>礼物类型</span>
                <select
                  value={editing.content_type}
                  onChange={(e) =>
                    patchForm({ content_type: e.target.value as Gift['content_type'] })
                  }
                >
                  {Object.entries(TYPE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span>一句话介绍（未解锁时也会显示给访客）</span>
              <input
                type="text"
                value={editing.description}
                maxLength={120}
                onChange={(e) => patchForm({ description: e.target.value })}
                placeholder="例如：给每一个在冬夜停下脚步的你"
              />
            </label>

            {editing.content_type === 'image' ? (
              <div className="field">
                <span>礼物图片</span>
                {editing.image_url ? (
                  <div className="admin-gift-image-preview">
                    <img src={editing.image_url} alt="礼物图片预览" />
                    <button type="button" className="btn-subtle small" onClick={() => patchForm({ image_url: null })}>
                      <CloseIcon size={14} />
                      移除图片
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn-subtle small"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                  >
                    <UploadIcon size={15} />
                    {uploading ? '正在上传…' : '上传礼物图片'}
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="visually-hidden"
                  onChange={handleImage}
                />
              </div>
            ) : null}

            {editing.content_type === 'music' || editing.content_type === 'link' ? (
              <label className="field">
                <span>
                  {editing.content_type === 'music'
                    ? '音乐文件链接（mp3 / m4a 等可公开访问的地址）'
                    : '惊喜网页链接'}
                </span>
                <input
                  type="url"
                  value={editing.link_url}
                  onChange={(e) => patchForm({ link_url: e.target.value })}
                  placeholder={
                    editing.content_type === 'music'
                      ? 'https://example.com/song.mp3'
                      : 'https://example.com/surprise'
                  }
                />
              </label>
            ) : null}

            <label className="field">
              <span>
                {editing.content_type === 'text'
                  ? '礼物文字内容'
                  : editing.content_type === 'letter'
                    ? '公开信正文'
                    : editing.content_type === 'image'
                      ? '图片说明（选填）'
                      : '礼物说明（选填）'}
              </span>
              <textarea
                rows={6}
                value={editing.content}
                onChange={(e) => patchForm({ content: e.target.value })}
                placeholder={
                  editing.content_type === 'letter'
                    ? '写下你想公开分享的一封信…'
                    : '写下一段想对打开礼物的人说的话…'
                }
              />
            </label>

            <div className="admin-form-grid two">
              <label className="field">
                <span>定时解锁时间（选填）</span>
                <input
                  type="datetime-local"
                  value={editing.unlock_at}
                  onChange={(e) => patchForm({ unlock_at: e.target.value })}
                />
                <small className="field-hint">
                  留空表示立即解锁；到时间前内容会被服务端隐藏，只显示锁定状态与倒计时。
                </small>
              </label>
              <label className="field">
                <span>排序序号（数字越小越靠前）</span>
                <input
                  type="number"
                  value={editing.sort_order}
                  onChange={(e) => patchForm({ sort_order: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="admin-switch-row">
              <div>
                <strong>启用这份礼物</strong>
                <small>停用后礼物盒不会出现在访客的圣诞树下。</small>
              </div>
              <button
                type="button"
                className={`switch${editing.is_active ? ' is-on' : ''}`}
                onClick={() => patchForm({ is_active: !editing.is_active })}
                role="switch"
                aria-checked={editing.is_active}
                aria-label="启用礼物"
              >
                <span />
              </button>
            </div>

            {formError ? <p className="form-error">{formError}</p> : null}

            <div className="wizard-footer">
              <button type="button" className="btn-subtle" onClick={() => setEditing(null)} disabled={saving}>
                取消
              </button>
              <button type="submit" className="btn-gold" disabled={saving || uploading}>
                {saving ? '正在保存…' : '保存礼物'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
