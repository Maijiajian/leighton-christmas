import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { getBackend } from '../lib/backend';
import type { LetterReplyInfo, LetterVisibility } from '../lib/types';
import {
  compressImageBlob,
  formatFriendlyDate,
  formatLookupCode,
  normalizeLookupCode,
  validateImageFile,
} from '../lib/utils';
import {
  CheckIcon,
  CloseIcon,
  EyeOffIcon,
  LetterIcon,
  LockIcon,
  MailboxIcon,
  MailOpenIcon,
  ReplyIcon,
  UploadIcon,
} from './Icons';
import { Modal } from './Modal';

const MAX_CONTENT_PRIVATE = 1000;
const SENT_LETTERS_KEY = 'leighton_sent_letters_v1';
const MAX_SAVED_LETTERS = 12;

interface SavedLetter {
  code: string;
  title: string;
  created_at: string;
}

function readSavedLetters(): SavedLetter[] {
  try {
    const raw = localStorage.getItem(SENT_LETTERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedLetter =>
          Boolean(item) &&
          typeof (item as SavedLetter).code === 'string' &&
          typeof (item as SavedLetter).title === 'string',
      )
      .slice(0, MAX_SAVED_LETTERS);
  } catch {
    return [];
  }
}

function writeSavedLetters(list: SavedLetter[]): void {
  try {
    localStorage.setItem(SENT_LETTERS_KEY, JSON.stringify(list.slice(0, MAX_SAVED_LETTERS)));
  } catch {
    /* ignore */
  }
}

interface MailboxModalProps {
  initialVisibility?: LetterVisibility;
  onClose: () => void;
  onSent?: () => void;
}

export function MailboxModal({
  initialVisibility = 'private',
  onClose,
  onSent,
}: MailboxModalProps) {
  const backend = getBackend();
  const [visibility, setVisibility] = useState<LetterVisibility>(initialVisibility);
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('leighton_nickname') ?? '';
    } catch {
      return '';
    }
  });
  const [contact, setContact] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [view, setView] = useState<'write' | 'check'>('write');
  const [lookupCode, setLookupCode] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [savedLetters, setSavedLetters] = useState<SavedLetter[]>(() => readSavedLetters());
  const [checkCode, setCheckCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [checkResult, setCheckResult] = useState<LetterReplyInfo | null | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const checkSeqRef = useRef(0);

  useEffect(() => {
    if (!imagePreview) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const anonymous = visibility === 'anonymous';
  const maxContent = MAX_CONTENT_PRIVATE;

  const handleImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      setImageError(invalid);
      return;
    }
    setImageError('');
    setImageBusy(true);
    try {
      const blob = await compressImageBlob(file, { maxDim: 1400, quality: 0.82 });
      setImageBlob(blob);
      setImagePreview(URL.createObjectURL(blob));
    } catch (err) {
      setImageError(err instanceof Error ? err.message : '图片处理失败，请换一张试试。');
    } finally {
      setImageBusy(false);
    }
  };

  const clearImage = () => {
    setImageBlob(null);
    setImagePreview('');
    setImageError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError('');
    if (!anonymous && nickname.trim().length < 1) {
      setError('请先写下你的昵称。');
      return;
    }
    if (title.trim().length < 1) {
      setError('请给这封信起一个标题。');
      return;
    }
    if (content.trim().length < 1) {
      setError('信件正文还没有写呢。');
      return;
    }
    if (Array.from(content.trim()).length > maxContent) {
      setError(`正文最多 ${maxContent} 个字，请精简一下。`);
      return;
    }
    setSending(true);
    try {
      let imageRef: string | null = null;
      if (imageBlob) {
        const uploaded = await backend.uploadPrivateImage(imageBlob, 'jpg');
        imageRef = uploaded.path;
      }
      const result = await backend.sendLetter({
        nickname: anonymous ? '匿名的朋友' : nickname.trim(),
        contact: anonymous ? '' : contact.trim(),
        title: title.trim(),
        content: content.trim(),
        visibility,
        image_ref: imageRef,
      });
      if (!anonymous) {
        try {
          localStorage.setItem('leighton_nickname', nickname.trim());
        } catch {
          /* ignore */
        }
      }
      const code = normalizeLookupCode(result.lookup_code ?? '');
      setLookupCode(code);
      setCodeCopied(false);
      if (code) {
        setSavedLetters((prev) => {
          const entry: SavedLetter = {
            code,
            title: title.trim(),
            created_at: new Date().toISOString(),
          };
          const next = [entry, ...prev.filter((item) => item.code !== code)].slice(
            0,
            MAX_SAVED_LETTERS,
          );
          writeSavedLetters(next);
          return next;
        });
      }
      setView('write');
      setSent(true);
      onSent?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : '寄信失败，请稍后再试。');
    } finally {
      setSending(false);
    }
  };

  const resetForm = () => {
    setSent(false);
    setTitle('');
    setContent('');
    setContact('');
    clearImage();
    setError('');
    setLookupCode('');
    setCodeCopied(false);
    setView('write');
  };

  const copyCode = async () => {
    if (!lookupCode) return;
    try {
      await navigator.clipboard.writeText(formatLookupCode(lookupCode));
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      /* 浏览器不支持剪贴板时忽略，用户可手动抄写 */
    }
  };

  const runCheck = async (rawCode: string) => {
    const normalized = normalizeLookupCode(rawCode);
    setCheckCode(rawCode);
    if (normalized.length < 8) {
      setCheckError('请输入完整的回信查询码。');
      setCheckResult(undefined);
      return;
    }
    const seq = checkSeqRef.current + 1;
    checkSeqRef.current = seq;
    setChecking(true);
    setCheckError('');
    try {
      const info = await backend.getLetterReply(normalized);
      if (checkSeqRef.current !== seq) return;
      setCheckResult(info);
    } catch (err) {
      if (checkSeqRef.current !== seq) return;
      setCheckResult(undefined);
      setCheckError(err instanceof Error ? err.message : '查询回信失败，请稍后再试。');
    } finally {
      if (checkSeqRef.current === seq) setChecking(false);
    }
  };

  const openCheck = (code?: string) => {
    setSent(false);
    setView('check');
    setCheckError('');
    setCheckResult(undefined);
    if (code) {
      setCheckCode(code);
      void runCheck(code);
    }
  };

  const modalTitle = sent ? '信件已寄出' : view === 'check' ? '查看植树人回信' : '给植树人写一封信';
  const modalSubtitle = sent
    ? undefined
    : view === 'check'
      ? '输入寄信时拿到的查询码，读一读植树人写给你的回信'
      : '有些话，只想悄悄说给一个人听';

  const modeTabs = (
    <div className="letter-mode-tabs" role="tablist" aria-label="私人信箱">
      <button
        type="button"
        role="tab"
        aria-selected={view === 'write'}
        className={view === 'write' ? 'is-active' : ''}
        onClick={() => setView('write')}
      >
        <LetterIcon size={15} />
        写一封信
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={view === 'check'}
        className={view === 'check' ? 'is-active' : ''}
        onClick={() => {
          setView('check');
          setCheckError('');
        }}
      >
        <MailOpenIcon size={15} />
        查看植树人回信
      </button>
    </div>
  );

  return (
    <Modal
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      size="md"
      className="mailbox-modal"
    >
      {sent ? (
        <div className="letter-sent">
          <div className="envelope-stage" aria-hidden="true">
            <div className="envelope-letter-slip">
              <span>To Leighton</span>
              <i />
              <i />
              <i />
            </div>
            <svg className="envelope-svg" viewBox="0 0 220 150">
              <defs>
                <linearGradient id="envPaper" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff7e6" />
                  <stop offset="1" stopColor="#e7d3ae" />
                </linearGradient>
                <linearGradient id="envFlap" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f6ead1" />
                  <stop offset="1" stopColor="#d9c19a" />
                </linearGradient>
              </defs>
              <rect
                x="18"
                y="34"
                width="184"
                height="102"
                rx="6"
                fill="url(#envPaper)"
                stroke="#cdb38a"
                strokeWidth="1.2"
              />
              <path d="M18 40 L110 104 L202 40" fill="none" stroke="#c6a97c" strokeWidth="1.4" opacity="0.8" />
              <path d="M18 132 L82 86 M202 132 L138 86" stroke="#c6a97c" strokeWidth="1.2" opacity="0.5" />
              <path
                d="M18 38 L110 106 L202 38 L202 31 L110 98 L18 31 Z"
                fill="url(#envFlap)"
                stroke="#c6a97c"
                strokeWidth="1"
              />
              <circle cx="110" cy="112" r="14" fill="#b32634" />
              <circle cx="110" cy="112" r="14" fill="none" stroke="#7d1a25" strokeWidth="1.2" />
              <path
                d="M110 118c-5-3.2-8-5.6-8-8.7a4 4 0 0 1 8-2.2 4 4 0 0 1 8 2.2c0 3.1-3 5.5-8 8.7Z"
                fill="#f4c86a"
              />
            </svg>
          </div>
          <h3>信件已经寄出</h3>
          <p className="letter-sent-quote">「你的信件已经寄出，愿这份心意被温柔收藏。」</p>
          <p className="letter-sent-sub">
            这封信只有植树人能读到，其他访客无法查看。植树人写下回信后，你可以凭查询码回来读信。
          </p>
          {lookupCode ? (
            <div className="letter-sent-code">
              <span className="letter-sent-code-label">回信查询码</span>
              <strong>{formatLookupCode(lookupCode)}</strong>
              <button type="button" className="btn-subtle small" onClick={() => void copyCode()}>
                {codeCopied ? <CheckIcon size={13} /> : null}
                {codeCopied ? '已复制' : '复制查询码'}
              </button>
              <p>请顺手保存这个查询码。之后打开「私人信箱 → 查看植树人回信」输入它，就能读到植树人的回信。</p>
            </div>
          ) : null}
          <div className="letter-sent-actions">
            <button type="button" className="btn-subtle" onClick={resetForm}>
              再写一封
            </button>
            {lookupCode ? (
              <button type="button" className="btn-subtle" onClick={() => openCheck(lookupCode)}>
                <MailOpenIcon size={15} />
                查看回信
              </button>
            ) : null}
            <button type="button" className="btn-gold" onClick={onClose}>
              回到圣诞树
            </button>
          </div>
        </div>
      ) : (
        <>
          {modeTabs}
          {view === 'check' ? (
            <div className="letter-check">
              <form
                className="letter-check-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void runCheck(checkCode);
                }}
              >
                <label className="field">
                  <span>回信查询码</span>
                  <div className="letter-check-input-row">
                    <input
                      type="text"
                      value={checkCode}
                      onChange={(e) => setCheckCode(e.target.value)}
                      placeholder="例如 A1B2-C3D4-E5F6"
                      maxLength={20}
                      autoComplete="off"
                      spellCheck={false}
                      disabled={checking}
                    />
                    <button type="submit" className="btn-gold" disabled={checking}>
                      {checking ? '正在查询…' : '查询回信'}
                    </button>
                  </div>
                </label>
              </form>

              {savedLetters.length > 0 ? (
                <div className="letter-check-saved">
                  <span className="letter-check-saved-title">这个浏览器寄出的信</span>
                  <div className="letter-check-saved-list">
                    {savedLetters.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        className="letter-check-chip"
                        onClick={() => void runCheck(item.code)}
                        disabled={checking}
                      >
                        <strong>{item.title}</strong>
                        <small>
                          {formatFriendlyDate(item.created_at)} · {formatLookupCode(item.code)}
                        </small>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {checkError ? <p className="form-error">{checkError}</p> : null}

              {checkResult !== undefined ? (
                checkResult === null ? (
                  <div className="letter-check-empty">
                    <p>没有找到这封信。</p>
                    <small>请检查回信查询码是否输入正确（共 12 位字母数字，可以带短横线）。</small>
                  </div>
                ) : (
                  <div className="letter-check-result">
                    <div className="letter-check-origin">
                      <span className="letter-check-label">你的来信</span>
                      <strong>{checkResult.title}</strong>
                      <small>{formatFriendlyDate(checkResult.created_at)}</small>
                      <p>{checkResult.content}</p>
                    </div>
                    {checkResult.reply ? (
                      <div className="letter-check-reply">
                        <span className="letter-check-reply-label">
                          <ReplyIcon size={13} />
                          植树人的回信
                          {checkResult.replied_at
                            ? ` · ${formatFriendlyDate(checkResult.replied_at)}`
                            : ''}
                        </span>
                        <p>{checkResult.reply}</p>
                      </div>
                    ) : (
                      <div className="letter-check-waiting">
                        <p>植树人还没有回信。</p>
                        <small>回信寄出后，再输入这个查询码就能读到啦。</small>
                      </div>
                    )}
                  </div>
                )
              ) : null}

              <p className="form-note">
                <LockIcon size={13} />
                查询码只有寄信人自己知道，只能查看这一封信的回信，无法查看其他信件。
              </p>
            </div>
          ) : (
            <form className="letter-form" onSubmit={handleSubmit}>
          <div className="letter-visibility" role="group" aria-label="信件类型">
            <button
              type="button"
              className={`vis-card${visibility === 'private' ? ' is-active' : ''}`}
              onClick={() => setVisibility('private')}
              aria-pressed={visibility === 'private'}
            >
              <span className="vis-icon">
                <LockIcon size={18} />
              </span>
              <strong>仅植树人可见</strong>
              <small>只有植树人能在后台读到</small>
            </button>
            <button
              type="button"
              className={`vis-card${visibility === 'anonymous' ? ' is-active' : ''}`}
              onClick={() => setVisibility('anonymous')}
              aria-pressed={visibility === 'anonymous'}
            >
              <span className="vis-icon">
                <EyeOffIcon size={18} />
              </span>
              <strong>匿名私信</strong>
              <small>不显示昵称与联系方式，仅植树人可见</small>
            </button>
          </div>

          <div className="form-grid two">
            <label className="field">
              <span>你的昵称</span>
              <input
                type="text"
                value={anonymous ? '匿名的朋友' : nickname}
                disabled={anonymous}
                maxLength={16}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="怎么称呼你？"
              />
            </label>
            <label className="field">
              <span>
                联系方式 <em>选填</em>
              </span>
              <input
                type="text"
                value={anonymous ? '' : contact}
                disabled={anonymous}
                maxLength={80}
                onChange={(e) => setContact(e.target.value)}
                placeholder="邮箱 / 微信，方便植树人回信"
              />
            </label>
          </div>

          <label className="field">
            <span>信件标题</span>
            <input
              type="text"
              value={title}
              maxLength={60}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给这封信起个名字"
            />
          </label>

          <label className="field">
            <span>
              信件正文
              <em>
                {Array.from(content).length}/{maxContent}
              </em>
            </span>
            <textarea
              rows={7}
              value={content}
              maxLength={maxContent}
              onChange={(e) => setContent(e.target.value)}
              placeholder="把想说的话，慢慢写在这里…"
            />
          </label>

          <div className="field">
            <span>
              附一张照片 <em>选填</em>
            </span>
            {imagePreview ? (
              <div className="letter-image-preview">
                <img src={imagePreview} alt="信件附图预览" />
                <button type="button" onClick={clearImage} aria-label="移除图片">
                  <CloseIcon size={14} />
                </button>
              </div>
            ) : (
              <div className="letter-image-row">
                <button
                  type="button"
                  className="btn-subtle small"
                  onClick={() => fileRef.current?.click()}
                  disabled={imageBusy}
                >
                  <UploadIcon size={15} />
                  {imageBusy ? '正在压缩图片…' : '添加图片'}
                </button>
                <small>支持 JPG / PNG / WebP，自动压缩</small>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="visually-hidden"
              onChange={handleImage}
            />
            {imageError ? <p className="form-error">{imageError}</p> : null}
          </div>

          <p className="form-note">
            <LockIcon size={13} />
            这封信会保存在仅植树人可见的私人信箱中，其他访客无法通过网页或接口读取。
          </p>

          {error ? <p className="form-error">{error}</p> : null}

          <div className="letter-actions">
            <button type="button" className="btn-subtle" onClick={onClose}>
              先不写了
            </button>
            <button type="submit" className="btn-gold" disabled={sending}>
              <MailboxIcon size={16} />
              {sending ? '正在寄出…' : '投进红色信箱'}
            </button>
          </div>
            </form>
          )}
        </>
      )}
    </Modal>
  );
}
