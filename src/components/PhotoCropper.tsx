import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { clamp, loadImage } from '../lib/utils';
import { CheckIcon, RefreshIcon } from './Icons';

const VIEW = 320;

interface ViewState {
  zoom: number;
  x: number;
  y: number;
}

interface PhotoCropperProps {
  file: File;
  onComplete: (blob: Blob) => void;
  onCancel: () => void;
}

function baseScaleOf(img: HTMLImageElement): number {
  return VIEW / Math.min(img.naturalWidth, img.naturalHeight);
}

function constrain(img: HTMLImageElement, zoom: number, x: number, y: number): ViewState {
  const scale = baseScaleOf(img) * zoom;
  const dispW = img.naturalWidth * scale;
  const dispH = img.naturalHeight * scale;
  return {
    zoom,
    x: clamp(x, VIEW - dispW, 0),
    y: clamp(y, VIEW - dispH, 0),
  };
}

export function PhotoCropper({ file, onComplete, onCancel }: PhotoCropperProps) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [objectUrl, setObjectUrl] = useState('');
  const [view, setView] = useState<ViewState>({ zoom: 1, x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; ox: number; oy: number } | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setImg(null);
    setError('');
    loadImage(url)
      .then((image) => {
        if (cancelled) return;
        setImg(image);
        const base = baseScaleOf(image);
        const dispW = image.naturalWidth * base;
        const dispH = image.naturalHeight * base;
        setView({ zoom: 1, x: (VIEW - dispW) / 2, y: (VIEW - dispH) / 2 });
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : '图片加载失败，请换一张试试。');
      });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!img) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      ox: view.x,
      oy: view.y,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || !img || drag.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const factor = VIEW / Math.max(1, rect.width);
    const nx = drag.ox + (e.clientX - drag.startX) * factor;
    const ny = drag.oy + (e.clientY - drag.startY) * factor;
    setView((prev) => constrain(img, prev.zoom, nx, ny));
  };

  const endDrag = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const changeZoom = (raw: number) => {
    if (!img) return;
    setView((prev) => {
      const oldScale = baseScaleOf(img) * prev.zoom;
      const centerImgX = (VIEW / 2 - prev.x) / oldScale;
      const centerImgY = (VIEW / 2 - prev.y) / oldScale;
      const zoom = clamp(raw, 1, 3);
      const newScale = baseScaleOf(img) * zoom;
      return constrain(img, zoom, VIEW / 2 - centerImgX * newScale, VIEW / 2 - centerImgY * newScale);
    });
  };

  const confirm = async () => {
    if (!img) return;
    setBusy(true);
    setError('');
    try {
      const scale = baseScaleOf(img) * view.zoom;
      const srcSize = VIEW / scale;
      const srcX = clamp(-view.x / scale, 0, Math.max(0, img.naturalWidth - srcSize));
      const srcY = clamp(-view.y / scale, 0, Math.max(0, img.naturalHeight - srcSize));
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 900;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('当前浏览器无法处理图片。');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 900, 900);
      ctx.drawImage(img, srcX, srcY, srcSize, srcSize, 0, 0, 900, 900);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.86),
      );
      if (!blob) throw new Error('裁剪失败，请再试一次。');
      onComplete(blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : '裁剪失败，请再试一次。');
    } finally {
      setBusy(false);
    }
  };

  const scale = img ? baseScaleOf(img) * view.zoom : 1;

  return (
    <div className="cropper">
      <div className="cropper-frame">
        {objectUrl ? (
          <svg
            className="cropper-svg"
            viewBox={`0 0 ${VIEW} ${VIEW}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            role="img"
            aria-label="拖拽裁剪照片"
          >
            <rect x="0" y="0" width={VIEW} height={VIEW} fill="#0a1624" />
            {img ? (
              <image
                href={objectUrl}
                x={view.x}
                y={view.y}
                width={img.naturalWidth * scale}
                height={img.naturalHeight * scale}
                preserveAspectRatio="none"
                style={{ pointerEvents: 'none' }}
              />
            ) : null}
          </svg>
        ) : null}
        {!img && !error ? <div className="cropper-loading">正在读取照片…</div> : null}
        <div className="cropper-grid" aria-hidden="true" />
      </div>

      <div className="cropper-controls">
        <label className="cropper-zoom">
          <span>缩放</span>
          <input
            type="range"
            min={100}
            max={300}
            value={Math.round(view.zoom * 100)}
            onChange={(e) => changeZoom(Number(e.target.value) / 100)}
            aria-label="照片缩放"
            disabled={!img}
          />
        </label>
        <div className="cropper-actions">
          <button type="button" className="btn-subtle small" onClick={onCancel}>
            <RefreshIcon size={15} />
            重新选择
          </button>
          <button
            type="button"
            className="btn-gold small"
            onClick={() => void confirm()}
            disabled={!img || busy}
          >
            <CheckIcon size={15} />
            {busy ? '处理中…' : '完成裁剪'}
          </button>
        </div>
      </div>
      <p className="cropper-hint">拖动照片调整位置，用滑块缩放，裁剪为 1:1 的拍立得方形相纸。</p>
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}
