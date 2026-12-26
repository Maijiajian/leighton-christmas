import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { getBackend } from '../lib/backend';
import { ORNAMENT_CATALOG } from '../lib/config';
import { SlotTakenError, type Ornament, type OrnamentType } from '../lib/types';
import { validateImageFile } from '../lib/utils';
import { DrawingPad } from './DrawingPad';
import {
  CameraIcon,
  CheckIcon,
  EyeIcon,
  ImageIcon,
  LockIcon,
  SparkleIcon,
  UploadIcon,
} from './Icons';
import { Modal } from './Modal';
import { OrnamentArt } from './OrnamentArt';
import { PhotoCropper } from './PhotoCropper';
import { SlotPicker } from './SlotPicker';

type MediaType = Exclude<OrnamentType, 'secret'>;
type Step = 1 | 2 | 3 | 4;

interface AddOrnamentModalProps {
  initialType?: MediaType | null;
  ornaments: Ornament[];
  onClose: () => void;
  onCreated: (ornamentId: string) => void;
  onRefreshOrnaments: () => Promise<void>;
}

export function AddOrnamentModal({
  initialType = null,
  ornaments,
  onClose,
  onCreated,
  onRefreshOrnaments,
}: AddOrnamentModalProps) {
  const backend = getBackend();
  const [step, setStep] = useState<Step>(
    initialType === 'photo' || initialType === 'drawing' ? 2 : 1,
  );
  const [type, setType] = useState<MediaType | null>(initialType);
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('leighton_nickname') ?? '';
    } catch {
      return '';
    }
  });
  const [blessing, setBlessing] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  // 照片相关
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [fileError, setFileError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // 手绘相关
  const [drawingBlob, setDrawingBlob] = useState<Blob | null>(null);
  const [drawingPreview, setDrawingPreview] = useState('');
  const [drawingSaved, setDrawingSaved] = useState(false);

  // 提交状态
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdId, setCreatedId] = useState<string | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  useEffect(() => {
    if (!drawingPreview) return;
    return () => URL.revokeObjectURL(drawingPreview);
  }, [drawingPreview]);

  useEffect(() => {
    if (!createdId) return;
    const timer = window.setTimeout(() => onCloseRef.current(), 2800);
    return () => window.clearTimeout(timer);
  }, [createdId]);

  const occupied = useMemo(() => new Set(ornaments.map((o) => o.slot)), [ornaments]);

  useEffect(() => {
    if (selectedSlot !== null && occupied.has(selectedSlot)) {
      setSelectedSlot(null);
    }
  }, [occupied, selectedSlot]);

  const hasMedia = type === 'photo' || type === 'drawing';
  const stepSequence: Step[] = hasMedia ? [1, 2, 3, 4] : [1, 3, 4];
  const currentIndex = stepSequence.indexOf(step);
  const stepLabels: Record<Step, string> = {
    1: '选挂饰',
    2: type === 'photo' ? '上传照片' : '手绘挂饰',
    3: '写心意',
    4: '选位置',
  };
  const typeLabel = ORNAMENT_CATALOG.find((c) => c.type === type)?.label ?? '挂饰';

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      setFileError(invalid);
      return;
    }
    setFileError('');
    setError('');
    setOriginalFile(file);
    setSourceFile(file);
    setPhotoBlob(null);
    setPhotoPreview('');
  };

  const handleCropped = (blob: Blob) => {
    setPhotoBlob(blob);
    setPhotoPreview(URL.createObjectURL(blob));
    setSourceFile(null);
  };

  const handleDrawingSave = (blob: Blob) => {
    setDrawingBlob(blob);
    setDrawingSaved(true);
    setDrawingPreview(URL.createObjectURL(blob));
  };

  const handleDrawingChange = () => {
    if (drawingSaved) setDrawingSaved(false);
    setDrawingBlob(null);
  };

  const goNext = () => {
    setError('');
    if (step === 1) {
      if (!type) {
        setError('先挑一枚你喜欢的挂饰吧。');
        return;
      }
      setStep(type === 'photo' || type === 'drawing' ? 2 : 3);
      return;
    }
    if (step === 2) {
      if (type === 'photo' && !photoBlob) {
        setError('请先上传并裁剪一张照片。');
        return;
      }
      if (type === 'drawing' && !drawingBlob) {
        setError('请先完成并保存你的手绘作品。');
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (nickname.trim().length < 1) {
        setError('请先写下你的昵称。');
        return;
      }
      if (blessing.trim().length < 1) {
        setError('请写下一句圣诞祝福。');
        return;
      }
      try {
        localStorage.setItem('leighton_nickname', nickname.trim());
      } catch {
        /* ignore */
      }
      setStep(4);
    }
  };

  const goBack = () => {
    setError('');
    if (step === 2) setStep(1);
    else if (step === 3) setStep(hasMedia ? 2 : 1);
    else if (step === 4) setStep(3);
  };

  const confirm = async () => {
    if (!type) return;
    if (selectedSlot === null) {
      setError('请在树上选择一个悬挂位置。');
      return;
    }
    if (nickname.trim().length < 1) {
      setError('请先写下你的昵称。');
      setStep(3);
      return;
    }
    if (blessing.trim().length < 1) {
      setError('请写下一句圣诞祝福。');
      setStep(3);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      let photoUrl: string | null = null;
      let drawingUrl: string | null = null;
      let mediaPath: string | null = null;
      let mediaKind: 'photo' | 'drawing' | null = null;

      if (type === 'photo') {
        if (!photoBlob) throw new Error('请先上传并裁剪照片。');
        const uploaded = await backend.uploadPublicImage(photoBlob, 'photos', 'jpg');
        photoUrl = uploaded.url;
        mediaPath = uploaded.path;
        mediaKind = 'photo';
      } else if (type === 'drawing') {
        if (!drawingBlob) throw new Error('请先完成并保存手绘作品。');
        const uploaded = await backend.uploadPublicImage(drawingBlob, 'drawings', 'png');
        drawingUrl = uploaded.url;
        mediaPath = uploaded.path;
        mediaKind = 'drawing';
      }

      const { id } = await backend.createOrnament({
        type,
        nickname: nickname.trim(),
        blessing: blessing.trim(),
        visibility,
        slot: selectedSlot,
        photo_url: photoUrl,
        drawing_url: drawingUrl,
        media_path: mediaPath,
        media_kind: mediaKind,
      });
      setCreatedId(id);
      onCreated(id);
    } catch (e) {
      if (e instanceof SlotTakenError) {
        setError(e.message);
        setSelectedSlot(null);
        try {
          await onRefreshOrnaments();
        } catch {
          /* ignore */
        }
      } else {
        setError(e instanceof Error ? e.message : '悬挂失败，请稍后再试。');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const nextDisabled =
    step === 1
      ? !type
      : step === 2
        ? type === 'photo'
          ? !photoBlob
          : !drawingBlob
        : false;

  const modalTitle = createdId
    ? '心愿已挂上'
    : step === 1
      ? '添加一枚圣诞挂饰'
      : step === 2
        ? stepLabels[2]
        : step === 3
          ? '写下你的心意'
          : '选择一个悬挂位置';

  const modalSubtitle = createdId
    ? undefined
    : step === 1
      ? '把一份小小的祝福，亲手挂在圣诞树上'
      : step === 2
        ? type === 'photo'
          ? '上传一张照片，做成有木夹和白色相框的拍立得挂饰'
          : '画一个只属于你的挂饰，自动保存为透明背景 PNG'
        : step === 3
          ? '留下昵称与祝福，选择公开或只告诉植树人'
          : '点击金色光点，把挂饰系在喜欢的枝头';

  if (createdId) {
    return (
      <Modal onClose={onClose} size="sm" className="add-ornament-modal is-success">
        <div className="ornament-success">
          <div className="success-halo" aria-hidden="true">
            <SparkleIcon size={34} />
          </div>
          <h2>{visibility === 'private' ? '一份秘密心愿已经挂上树梢' : '挂饰已经点亮'}</h2>
          <p>
            {visibility === 'private'
              ? '树上会多出一枚神秘的金色挂饰，祝福内容只有植树人能看到。'
              : '你的心意已经挂在圣诞树上，愿它被每一个路过的人温柔看见。'}
          </p>
          <div className="success-preview" aria-hidden="true">
            {type ? (
              <OrnamentArt
                type={type}
                photoUrl={photoPreview || null}
                drawingUrl={drawingPreview || null}
              />
            ) : null}
          </div>
          <button type="button" className="btn-gold" onClick={onClose}>
            去树上看看
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      size="lg"
      className="add-ornament-modal"
    >
      <div className="wizard">
        <ol className="wizard-steps" aria-label="添加挂饰步骤">
          {stepSequence.map((s, i) => (
            <li
              key={s}
              className={s === step ? 'is-current' : i < currentIndex ? 'is-done' : ''}
              aria-current={s === step ? 'step' : undefined}
            >
              <span className="step-num">{i < currentIndex ? <CheckIcon size={12} /> : i + 1}</span>
              <span className="step-name">{stepLabels[s]}</span>
            </li>
          ))}
        </ol>

        <div className="wizard-body">
          {step === 1 ? (
            <div className="type-grid" role="listbox" aria-label="选择挂饰类型">
              {ORNAMENT_CATALOG.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  className={`type-card${type === item.type ? ' is-selected' : ''}`}
                  onClick={() => {
                    setType(item.type);
                    setError('');
                  }}
                  role="option"
                  aria-selected={type === item.type}
                >
                  <span className="type-preview">
                    <OrnamentArt type={item.type} />
                  </span>
                  <strong>{item.label}</strong>
                  <small>{item.hint}</small>
                </button>
              ))}
            </div>
          ) : null}

          {step === 2 && type === 'photo' ? (
            <div className="photo-step">
              {sourceFile ? (
                <PhotoCropper
                  file={sourceFile}
                  onComplete={handleCropped}
                  onCancel={() => setSourceFile(null)}
                />
              ) : photoBlob ? (
                <div className="photo-result">
                  <div className="polaroid-preview">
                    <OrnamentArt type="photo" photoUrl={photoPreview} />
                  </div>
                  <div className="photo-result-info">
                    <p className="photo-ok">
                      <CheckIcon size={15} />
                      照片已就绪，会自动压缩为拍立得相纸尺寸。
                    </p>
                    <p className="photo-result-note">挂在树上后，点击挂饰可以放大查看这张照片。</p>
                    <div className="photo-result-actions">
                      {originalFile ? (
                        <button
                          type="button"
                          className="btn-subtle small"
                          onClick={() => setSourceFile(originalFile)}
                        >
                          重新裁剪
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn-subtle small"
                        onClick={() => photoInputRef.current?.click()}
                      >
                        换一张照片
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="upload-zone">
                  <div className="upload-icon">
                    <ImageIcon size={30} />
                  </div>
                  <p className="upload-title">选一张你喜欢的照片</p>
                  <p className="upload-desc">
                    支持手机相册与直接拍照，JPG / PNG / WebP，自动压缩并裁剪成方形拍立得。
                  </p>
                  <div className="upload-actions">
                    <button
                      type="button"
                      className="btn-gold small"
                      onClick={() => photoInputRef.current?.click()}
                    >
                      <UploadIcon size={16} />
                      从相册选择
                    </button>
                    <button
                      type="button"
                      className="btn-subtle small"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <CameraIcon size={16} />
                      拍照
                    </button>
                  </div>
                  {fileError ? <p className="form-error">{fileError}</p> : null}
                </div>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="visually-hidden"
                onChange={handleFileChange}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="visually-hidden"
                onChange={handleFileChange}
              />
            </div>
          ) : null}

          {step === 2 && type === 'drawing' ? (
            <DrawingPad
              saved={drawingSaved}
              onSave={handleDrawingSave}
              onChange={handleDrawingChange}
            />
          ) : null}

          {step === 3 ? (
            <div className="detail-step">
              <div className="chosen-preview">
                <span className="chosen-art" aria-hidden="true">
                  {type ? (
                    <OrnamentArt
                      type={type}
                      photoUrl={photoPreview || null}
                      drawingUrl={drawingPreview || null}
                    />
                  ) : null}
                </span>
                <span className="chosen-meta">
                  <strong>{typeLabel}</strong>
                  <small>{visibility === 'public' ? '公开挂饰' : '私密心愿'}</small>
                </span>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span>你的昵称</span>
                  <input
                    type="text"
                    value={nickname}
                    maxLength={16}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="例如：小满"
                    autoComplete="nickname"
                  />
                </label>
                <label className="field">
                  <span>
                    圣诞祝福
                    <em>{Array.from(blessing).length}/120</em>
                  </span>
                  <textarea
                    value={blessing}
                    maxLength={120}
                    rows={3}
                    onChange={(e) => setBlessing(e.target.value)}
                    placeholder="写一句想留在这棵树上的话…"
                  />
                </label>
                <div className="field">
                  <span>谁能看到这份心意？</span>
                  <div className="visibility-options">
                    <button
                      type="button"
                      className={`vis-card${visibility === 'public' ? ' is-active' : ''}`}
                      onClick={() => setVisibility('public')}
                      aria-pressed={visibility === 'public'}
                    >
                      <span className="vis-icon">
                        <EyeIcon size={18} />
                      </span>
                      <strong>公开挂饰</strong>
                      <small>所有人能看到你的挂饰与祝福，点击挂饰即可查看</small>
                    </button>
                    <button
                      type="button"
                      className={`vis-card${visibility === 'private' ? ' is-active' : ''}`}
                      onClick={() => setVisibility('private')}
                      aria-pressed={visibility === 'private'}
                    >
                      <span className="vis-icon">
                        <LockIcon size={18} />
                      </span>
                      <strong>私密心愿</strong>
                      <small>树上只显示一枚神秘金色挂饰，内容只有植树人能看到</small>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="slot-step">
              <SlotPicker occupied={occupied} selected={selectedSlot} onSelect={setSelectedSlot} />
              <p className="slot-summary">
                将以「{nickname.trim() || '朋友'}」的名字，把这枚{typeLabel}挂上枝头
                {visibility === 'private' ? '（内容仅植树人可见）' : ''} · 空位会不断延伸，再多挂饰也放得下。
              </p>
            </div>
          ) : null}
        </div>

        {error ? <p className="form-error wizard-error">{error}</p> : null}

        <div className="wizard-footer">
          {step !== 1 ? (
            <button type="button" className="btn-subtle" onClick={goBack} disabled={submitting}>
              上一步
            </button>
          ) : (
            <span />
          )}
          {step < 4 ? (
            <button type="button" className="btn-gold" onClick={goNext} disabled={nextDisabled}>
              下一步
            </button>
          ) : (
            <button
              type="button"
              className="btn-gold"
              onClick={() => void confirm()}
              disabled={submitting || selectedSlot === null}
            >
              {submitting ? '正在挂上…' : '确认悬挂'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
