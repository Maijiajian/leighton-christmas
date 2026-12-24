import { useCallback, useEffect, useRef, useState } from 'react';
import { getBackend } from '../../lib/backend';
import { SlotTakenError, type DrawingRecord, type Ornament, type PhotoRecord } from '../../lib/types';
import { formatFriendlyDate } from '../../lib/utils';
import { EyeIcon, EyeOffIcon, MoveIcon, TrashIcon } from '../../components/Icons';
import { Modal } from '../../components/Modal';
import { OrnamentArt } from '../../components/OrnamentArt';
import { SlotPicker } from '../../components/SlotPicker';

interface AdminContentProps {
  dataVersion: number;
  onChanged: () => void;
}

type ContentTab = 'ornaments' | 'photos' | 'drawings';

function MoveOrnamentPanel({
  target,
  ornaments,
  onClose,
  onDone,
}: {
  target: Ornament;
  ornaments: Ornament[];
  onClose: () => void;
  onDone: () => void;
}) {
  const backend = getBackend();
  const [selected, setSelected] = useState<number | null>(target.slot);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const occupied = new Set(
    ornaments.filter((o) => !o.hidden && o.id !== target.id).map((o) => o.slot),
  );

  const confirm = async () => {
    if (selected === null) return;
    if (selected === target.slot) {
      onClose();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await backend.updateOrnament(target.id, { slot: selected });
      onDone();
    } catch (e) {
      if (e instanceof SlotTakenError) setError(e.message);
      else setError(e instanceof Error ? e.message : '移动挂饰失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="move-ornament-panel">
      <SlotPicker occupied={occupied} selected={selected} onSelect={setSelected} />
      <p className="slot-summary">
        {target.nickname ?? '访客'} 的挂饰当前在第 {target.slot + 1} 个枝头，点击其他金色光点可以移动位置。
      </p>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="wizard-footer">
        <button type="button" className="btn-subtle" onClick={onClose} disabled={busy}>
          取消
        </button>
        <button
          type="button"
          className="btn-gold"
          onClick={() => void confirm()}
          disabled={busy || selected === null}
        >
          {busy ? '正在移动…' : selected === target.slot ? '保持在原位' : '移动到这里'}
        </button>
      </div>
    </div>
  );
}

export function AdminContent({ dataVersion, onChanged }: AdminContentProps) {
  const backend = getBackend();
  const [tab, setTab] = useState<ContentTab>('ornaments');
  const [ornaments, setOrnaments] = useState<Ornament[]>([]);
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const [drawings, setDrawings] = useState<DrawingRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [moveTarget, setMoveTarget] = useState<Ornament | null>(null);
  const confirmTimer = useRef<number | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [o, p, d] = await Promise.all([
        backend.listAllOrnaments(),
        backend.listAdminPhotos(),
        backend.listAdminDrawings(),
      ]);
      setOrnaments(o);
      setPhotos(p);
      setDrawings(d);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取内容失败');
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

  const armDelete = (key: string) => {
    if (confirmKey === key) return true;
    if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
    setConfirmKey(key);
    confirmTimer.current = window.setTimeout(() => setConfirmKey(null), 3500);
    return false;
  };

  const runAction = async (id: string, action: () => Promise<void>, fallback: string) => {
    setBusyId(id);
    try {
      await action();
      setError('');
      await reload();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : fallback);
    } finally {
      setBusyId(null);
    }
  };

  const toggleOrnament = (o: Ornament) =>
    runAction(
      o.id,
      () => backend.updateOrnament(o.id, { hidden: !o.hidden }),
      '更新挂饰状态失败',
    );

  const deleteOrnament = (o: Ornament) => {
    const key = `ornament:${o.id}`;
    if (!armDelete(key)) return;
    setConfirmKey(null);
    void runAction(o.id, () => backend.deleteOrnament(o.id), '删除挂饰失败');
  };

  const togglePhoto = (p: PhotoRecord) =>
    runAction(
      p.id,
      () => backend.updatePhoto(p.id, { hidden: !p.hidden }),
      '更新照片状态失败',
    );

  const deletePhoto = (p: PhotoRecord) => {
    const key = `photo:${p.id}`;
    if (!armDelete(key)) return;
    setConfirmKey(null);
    void runAction(p.id, () => backend.deletePhoto(p.id), '删除照片失败');
  };

  const toggleDrawing = (d: DrawingRecord) =>
    runAction(
      d.id,
      () => backend.updateDrawing(d.id, { hidden: !d.hidden }),
      '更新手绘状态失败',
    );

  const deleteDrawing = (d: DrawingRecord) => {
    const key = `drawing:${d.id}`;
    if (!armDelete(key)) return;
    setConfirmKey(null);
    void runAction(d.id, () => backend.deleteDrawing(d.id), '删除手绘作品失败');
  };

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <div className="admin-filter-tabs" role="tablist" aria-label="内容筛选">
          <button
            type="button"
            className={tab === 'ornaments' ? 'is-active' : ''}
            onClick={() => setTab('ornaments')}
            role="tab"
            aria-selected={tab === 'ornaments'}
          >
            挂饰 <em>{ornaments.length}</em>
          </button>
          <button
            type="button"
            className={tab === 'photos' ? 'is-active' : ''}
            onClick={() => setTab('photos')}
            role="tab"
            aria-selected={tab === 'photos'}
          >
            照片 <em>{photos.length}</em>
          </button>
          <button
            type="button"
            className={tab === 'drawings' ? 'is-active' : ''}
            onClick={() => setTab('drawings')}
            role="tab"
            aria-selected={tab === 'drawings'}
          >
            手绘 <em>{drawings.length}</em>
          </button>
        </div>
        <div className="admin-toolbar-right">
          <button type="button" className="btn-subtle small" onClick={() => void reload()} disabled={loading}>
            {loading ? '刷新中…' : '刷新'}
          </button>
        </div>
      </div>

      {error ? <div className="admin-alert"><span>{error}</span></div> : null}

      {loading && !loaded ? (
        <div className="admin-card-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div className="admin-skeleton-card" key={i} />
          ))}
        </div>
      ) : null}

      {tab === 'ornaments' && loaded ? (
        ornaments.length === 0 ? (
          <div className="admin-empty">
            <p>还没有访客挂饰</p>
            <small>分享网站后，朋友挂上的每一枚挂饰都会出现在这里，包括私密心愿的完整内容。</small>
          </div>
        ) : (
          <div className="admin-card-grid">
            {ornaments.map((o) => {
              const large = o.type === 'photo' || o.type === 'drawing';
              return (
                <article key={o.id} className={`admin-media-card${o.hidden ? ' is-hidden' : ''}`}>
                  <div className={`admin-media-preview${large ? ' is-large' : ''}`}>
                    <span className="admin-media-badges">
                      {o.visibility === 'private' ? <span className="badge badge-gold">私密心愿</span> : <span className="badge badge-green">公开</span>}
                      {o.hidden ? <span className="badge badge-muted">已隐藏</span> : null}
                    </span>
                    <OrnamentArt
                      type={o.type}
                      photoUrl={o.photo_url}
                      drawingUrl={o.drawing_url}
                    />
                  </div>
                  <div className="admin-media-body">
                    <strong>{o.nickname ?? '访客'}</strong>
                    <p>{o.blessing || '（没有祝福内容）'}</p>
                    <small>
                      第 {o.slot + 1} 个枝头 · {formatFriendlyDate(o.created_at)}
                    </small>
                    <div className="admin-item-actions">
                      <button
                        type="button"
                        className="btn-subtle small"
                        onClick={() => setMoveTarget(o)}
                        disabled={busyId === o.id}
                      >
                        <MoveIcon size={14} />
                        移动
                      </button>
                      <button
                        type="button"
                        className="btn-subtle small"
                        onClick={() => void toggleOrnament(o)}
                        disabled={busyId === o.id}
                      >
                        {o.hidden ? <EyeIcon size={14} /> : <EyeOffIcon size={14} />}
                        {o.hidden ? '恢复显示' : '隐藏'}
                      </button>
                      <button
                        type="button"
                        className="btn-danger small"
                        onClick={() => deleteOrnament(o)}
                        disabled={busyId === o.id}
                      >
                        <TrashIcon size={14} />
                        {confirmKey === `ornament:${o.id}` ? '确认删除？' : '删除'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : null}

      {tab === 'photos' && loaded ? (
        photos.length === 0 ? (
          <div className="admin-empty">
            <p>还没有上传的照片</p>
            <small>访客制作拍立得挂饰时上传的照片会保存在这里。</small>
          </div>
        ) : (
          <div className="admin-card-grid">
            {photos.map((p) => (
              <article key={p.id} className={`admin-media-card${p.hidden ? ' is-hidden' : ''}`}>
                <div className="admin-media-preview is-photo">
                  <span className="admin-media-badges">
                    {p.hidden ? <span className="badge badge-muted">已隐藏</span> : <span className="badge badge-green">展示中</span>}
                  </span>
                  <a href={p.image_url} target="_blank" rel="noopener noreferrer">
                    <img src={p.image_url} alt={p.caption || `${p.nickname} 的照片`} loading="lazy" />
                  </a>
                </div>
                <div className="admin-media-body">
                  <strong>{p.nickname}</strong>
                  <p>{p.caption || '（没有留言）'}</p>
                  <small>{formatFriendlyDate(p.created_at)}</small>
                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="btn-subtle small"
                      onClick={() => void togglePhoto(p)}
                      disabled={busyId === p.id}
                    >
                      {p.hidden ? <EyeIcon size={14} /> : <EyeOffIcon size={14} />}
                      {p.hidden ? '恢复显示' : '隐藏照片'}
                    </button>
                    <button
                      type="button"
                      className="btn-danger small"
                      onClick={() => deletePhoto(p)}
                      disabled={busyId === p.id}
                    >
                      <TrashIcon size={14} />
                      {confirmKey === `photo:${p.id}` ? '确认删除？' : '删除'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      {tab === 'drawings' && loaded ? (
        drawings.length === 0 ? (
          <div className="admin-empty">
            <p>还没有手绘挂饰</p>
            <small>访客在线画下的透明背景作品会保存在这里。</small>
          </div>
        ) : (
          <div className="admin-card-grid">
            {drawings.map((d) => (
              <article key={d.id} className={`admin-media-card${d.hidden ? ' is-hidden' : ''}`}>
                <div className="admin-media-preview is-drawing">
                  <span className="admin-media-badges">
                    {d.hidden ? <span className="badge badge-muted">已隐藏</span> : <span className="badge badge-green">展示中</span>}
                  </span>
                  <a href={d.image_url} target="_blank" rel="noopener noreferrer">
                    <img src={d.image_url} alt={d.title || `${d.nickname} 的手绘`} loading="lazy" />
                  </a>
                </div>
                <div className="admin-media-body">
                  <strong>{d.nickname}</strong>
                  <p>{d.title || '（没有标题）'}</p>
                  <small>{formatFriendlyDate(d.created_at)}</small>
                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="btn-subtle small"
                      onClick={() => void toggleDrawing(d)}
                      disabled={busyId === d.id}
                    >
                      {d.hidden ? <EyeIcon size={14} /> : <EyeOffIcon size={14} />}
                      {d.hidden ? '恢复显示' : '隐藏手绘'}
                    </button>
                    <button
                      type="button"
                      className="btn-danger small"
                      onClick={() => deleteDrawing(d)}
                      disabled={busyId === d.id}
                    >
                      <TrashIcon size={14} />
                      {confirmKey === `drawing:${d.id}` ? '确认删除？' : '删除'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      {moveTarget ? (
        <Modal
          onClose={() => setMoveTarget(null)}
          title="移动挂饰"
          subtitle={`${moveTarget.nickname ?? '访客'} 的挂饰 · 当前位置：第 ${moveTarget.slot + 1} 个枝头`}
          size="md"
          className="move-ornament-modal"
        >
          <MoveOrnamentPanel
            target={moveTarget}
            ornaments={ornaments}
            onClose={() => setMoveTarget(null)}
            onDone={() => {
              setMoveTarget(null);
              void reload();
              onChanged();
            }}
          />
        </Modal>
      ) : null}
    </div>
  );
}
