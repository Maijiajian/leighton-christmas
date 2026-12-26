import { useCallback, useEffect, useRef, useState } from 'react';
import { renderMemoryCard, type MemoryCardOrnamentType } from '../lib/memoryCard';
import { blobToDataUrl, dataUrlToBlob, prefersReducedMotion } from '../lib/utils';
import { SparkleIcon } from './Icons';
import { OrnamentArt } from './OrnamentArt';

interface MemoryCardModalProps {
  type: MemoryCardOrnamentType;
  nickname: string;
  siteName?: string;
  /** 照片 / 手绘挂饰的本地上传预览地址（blob: 或 data:），用于把图片放进纪念卡正中间 */
  imageUrl?: string | null;
  onClose: () => void;
}

const UNWRAP_MS = 1900;

async function toDataUrl(src: string): Promise<string | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await blobToDataUrl(blob);
  } catch {
    return null;
  }
}

export function MemoryCardModal({
  type,
  nickname,
  siteName,
  imageUrl,
  onClose,
}: MemoryCardModalProps) {
  const [stage, setStage] = useState<'unwrap' | 'card' | 'error'>('unwrap');
  const [cardUrl, setCardUrl] = useState('');
  const [hintFlash, setHintFlash] = useState(false);
  const [toastText, setToastText] = useState('');
  /** undefined = 正在读取图片；null = 没有图片（或读取失败，使用默认图案） */
  const [imageDataUrl, setImageDataUrl] = useState<string | null | undefined>(undefined);
  const holderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  // 把上传的图片转成可内嵌进 SVG 的 data URL
  useEffect(() => {
    let alive = true;
    setImageDataUrl(undefined);
    if (!imageUrl) {
      setImageDataUrl(null);
      return;
    }
    (async () => {
      const data = await toDataUrl(imageUrl);
      if (alive) setImageDataUrl(data);
    })();
    return () => {
      alive = false;
    };
  }, [imageUrl]);

  // 挂饰图案与图片都就绪后，在页面本地画出 1080×1440 纪念卡
  useEffect(() => {
    if (imageDataUrl === undefined) return;
    let alive = true;
    let timer = 0;
    const startedAt = Date.now();
    const delay = prefersReducedMotion() ? 260 : UNWRAP_MS;

    (async () => {
      try {
        const svgEl = holderRef.current?.querySelector('svg');
        if (!svgEl) throw new Error('找不到挂饰图案');
        const defs = document.getElementById('ornament-global-defs')?.innerHTML ?? '';
        let ornamentSvg = svgEl.outerHTML;
        if (defs) {
          const openEnd = ornamentSvg.indexOf('>');
          if (openEnd > 0) {
            ornamentSvg = `${ornamentSvg.slice(0, openEnd + 1)}${defs}${ornamentSvg.slice(openEnd + 1)}`;
          }
        }
        const dataUrl = await renderMemoryCard({
          type,
          nickname,
          date: new Date(),
          ornamentSvg,
          photoUrl: type === 'photo' ? imageDataUrl : null,
          siteName,
        });
        if (!alive) return;
        const wait = Math.max(0, delay - (Date.now() - startedAt));
        timer = window.setTimeout(() => {
          if (!alive) return;
          setCardUrl(dataUrl);
          setStage('card');
        }, wait);
      } catch {
        if (alive) setStage('error');
      }
    })();

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [imageDataUrl, type, nickname, siteName]);

  const showToastText = useCallback((text: string) => {
    setToastText(text);
    window.setTimeout(() => setToastText((current) => (current === text ? '' : current)), 2800);
  }, []);

  const saveCard = useCallback(async () => {
    if (!cardUrl) return;
    const safeName = (nickname || '朋友').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 16) || '朋友';
    const fileName = `圣诞纪念卡-${safeName}.png`;
    const isWeChat = /MicroMessenger/i.test(navigator.userAgent);

    const triggerDownload = (href: string, revokeUrl?: string) => {
      const link = document.createElement('a');
      link.href = href;
      link.download = fileName;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      if (revokeUrl) window.setTimeout(() => URL.revokeObjectURL(revokeUrl), 30000);
    };

    const weChatFallbackHint = () => {
      setHintFlash(true);
      window.setTimeout(() => setHintFlash(false), 2400);
    };

    try {
      const blob = dataUrlToBlob(cardUrl);
      const url = URL.createObjectURL(blob);
      triggerDownload(url, url);
    } catch {
      /* 退回到 data URL 直接下载 */
      triggerDownload(cardUrl);
    }

    if (isWeChat) {
      weChatFallbackHint();
      showToastText('已触发保存，若未自动保存请长按图片');
    } else {
      showToastText('已开始自动保存');
    }
  }, [cardUrl, nickname, showToastText]);

  return (
    <div
      className="memory-card-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="memory-card-panel" role="dialog" aria-modal="true" aria-label="专属圣诞纪念卡">
        {/* 隐藏的挂饰 SVG 模板，用于在本地绘制纪念卡（不上传、不持久化） */}
        <div className="memory-card-svg-holder" aria-hidden="true" ref={holderRef}>
          <OrnamentArt
            type={type}
            photoUrl={type === 'photo' ? imageDataUrl ?? null : null}
            drawingUrl={type === 'drawing' ? imageDataUrl ?? null : null}
          />
        </div>

        {stage === 'unwrap' ? (
          <div className="memory-unwrap" role="status" aria-live="polite">
            <div className="memory-unwrap-glow" aria-hidden="true" />
            <svg className="memory-unwrap-gift" viewBox="0 0 240 240" aria-hidden="true">
              <defs>
                <linearGradient id="muBox" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f0626c" />
                  <stop offset="1" stopColor="#a01e2c" />
                </linearGradient>
                <linearGradient id="muLid" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ff8590" />
                  <stop offset="1" stopColor="#c22f3e" />
                </linearGradient>
                <linearGradient id="muGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff3c9" />
                  <stop offset="0.5" stopColor="#f4c86a" />
                  <stop offset="1" stopColor="#c48527" />
                </linearGradient>
              </defs>
              <g className="mu-burst">
                <circle cx="120" cy="128" r="86" fill="url(#muGold)" opacity="0.35" />
                <path
                  d="M120 18 L128 92 L202 100 L128 108 L120 182 L112 108 L38 100 L112 92 Z"
                  fill="#ffe9a8"
                  opacity="0.7"
                />
              </g>
              <g className="mu-box">
                <rect x="62" y="112" width="116" height="92" rx="10" fill="url(#muBox)" />
                <rect x="112" y="112" width="16" height="92" fill="url(#muGold)" />
                <rect x="62" y="148" width="116" height="10" fill="url(#muGold)" opacity="0.85" />
                <circle cx="84" cy="176" r="4" fill="#ffe9b0" opacity="0.75" />
                <circle cx="152" cy="164" r="3" fill="#ffe9b0" opacity="0.65" />
              </g>
              <g className="mu-lid">
                <rect x="52" y="86" width="136" height="30" rx="10" fill="url(#muLid)" />
                <rect x="112" y="86" width="16" height="30" fill="url(#muGold)" />
                <path d="M120 86 C100 60 78 68 88 82 C94 90 110 90 120 86 Z" fill="url(#muGold)" />
                <path d="M120 86 C140 60 162 68 152 82 C146 90 130 90 120 86 Z" fill="url(#muGold)" />
                <circle cx="120" cy="86" r="7" fill="#ffe9a8" />
              </g>
              <g className="mu-sparks">
                <circle cx="58" cy="66" r="4" fill="#ffe9a8" />
                <circle cx="186" cy="60" r="4.5" fill="#ffd0d6" />
                <circle cx="46" cy="118" r="3.4" fill="#fff3c9" />
                <circle cx="196" cy="112" r="3.8" fill="#ffe9a8" />
                <circle cx="120" cy="42" r="4.2" fill="#fff6dc" />
                <circle cx="94" cy="54" r="3" fill="#ffd0d6" />
                <circle cx="148" cy="52" r="3.2" fill="#ffe9a8" />
                <circle cx="72" cy="150" r="3" fill="#fff3c9" />
                <circle cx="170" cy="152" r="3.4" fill="#ffe9a8" />
              </g>
            </svg>
            <p className="memory-unwrap-text">正在拆开你的圣诞回礼…</p>
          </div>
        ) : null}

        {stage === 'card' ? (
          <>
            <div className="memory-card-frame">
              <img
                className="memory-card-image"
                src={cardUrl}
                alt={`${nickname} 的专属圣诞纪念卡`}
                draggable={false}
              />
            </div>
            <p className={`memory-card-tip${hintFlash ? ' is-flash' : ''}`}>
              这是只属于你的圣诞回礼，长按图片保存这份回忆。
            </p>
            <div className="memory-card-actions">
              <button type="button" className="btn-gold" onClick={() => void saveCard()}>
                <SparkleIcon size={16} />
                保存专属纪念卡
              </button>
              <button type="button" className="btn-subtle" onClick={onClose}>
                返回圣诞树
              </button>
            </div>
            {toastText ? (
              <p className="memory-card-toast" role="status">
                {toastText}
              </p>
            ) : null}
          </>
        ) : null}

        {stage === 'error' ? (
          <>
            <p className="memory-card-tip">纪念卡暂时没能生成，不过你的挂饰已经稳稳挂在树上啦。</p>
            <div className="memory-card-actions">
              <button type="button" className="btn-gold" onClick={onClose}>
                返回圣诞树
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
