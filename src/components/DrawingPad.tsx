import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { clamp } from '../lib/utils';
import { BrushIcon, CheckIcon, EraserIcon, RedoIcon, TrashIcon, UndoIcon } from './Icons';

const SIZE = 480;
const MAX_HISTORY = 16;
const COLORS = [
  '#d83b47',
  '#f7c968',
  '#2f8a63',
  '#f4ecd8',
  '#ff9f68',
  '#8ad1ff',
  '#f77fb0',
  '#b48cff',
  '#7b4a28',
  '#1b2430',
  '#ffd700',
  '#ffffff',
];

interface DrawingPadProps {
  saved: boolean;
  onSave: (blob: Blob) => void;
  onChange: () => void;
}

export function DrawingPad({ saved, onSave, onChange }: DrawingPadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statesRef = useRef<ImageData[]>([]);
  const contentRef = useRef<boolean[]>([]);
  const indexRef = useRef(0);
  const strokeRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);

  const [tool, setTool] = useState<'brush' | 'eraser'>('brush');
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(10);
  const [hasContent, setHasContent] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    const blank = ctx.getImageData(0, 0, SIZE, SIZE);
    statesRef.current = [blank];
    contentRef.current = [false];
    indexRef.current = 0;
    setHasContent(false);
    setCanUndo(false);
    setCanRedo(false);
  }, []);

  const syncFlags = () => {
    const idx = indexRef.current;
    setCanUndo(idx > 0);
    setCanRedo(idx < statesRef.current.length - 1);
    setHasContent(Boolean(contentRef.current[idx]));
  };

  const commit = (ink: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snapshot = ctx.getImageData(0, 0, SIZE, SIZE);
    const states = statesRef.current.slice(0, indexRef.current + 1);
    const contents = contentRef.current.slice(0, indexRef.current + 1);
    states.push(snapshot);
    contents.push(ink);
    if (states.length > MAX_HISTORY) {
      states.shift();
      contents.shift();
    }
    statesRef.current = states;
    contentRef.current = contents;
    indexRef.current = states.length - 1;
    syncFlags();
  };

  const applyState = (index: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    const snapshot = statesRef.current[index];
    if (!ctx || !snapshot) return;
    ctx.putImageData(snapshot, 0, 0);
    indexRef.current = index;
    syncFlags();
    onChange();
  };

  const undo = () => {
    if (indexRef.current > 0) {
      setError('');
      applyState(indexRef.current - 1);
    }
  };

  const redo = () => {
    if (indexRef.current < statesRef.current.length - 1) {
      setError('');
      applyState(indexRef.current + 1);
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, SIZE, SIZE);
    commit(false);
    setError('');
    onChange();
  };

  const pointOf = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * SIZE, 0, SIZE),
      y: clamp(((e.clientY - rect.top) / Math.max(1, rect.height)) * SIZE, 0, SIZE),
    };
  };

  const configureContext = (ctx: CanvasRenderingContext2D) => {
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : color;
    ctx.fillStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : color;
    ctx.lineWidth = tool === 'eraser' ? size * 2.2 : size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const canvas = e.currentTarget;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const pt = pointOf(e);
    strokeRef.current = { pointerId: e.pointerId, lastX: pt.x, lastY: pt.y };
    configureContext(ctx);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = strokeRef.current;
    if (!stroke || stroke.pointerId !== e.pointerId) return;
    e.preventDefault();
    const ctx = e.currentTarget.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const pt = pointOf(e);
    configureContext(ctx);
    ctx.beginPath();
    ctx.moveTo(stroke.lastX, stroke.lastY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    stroke.lastX = pt.x;
    stroke.lastY = pt.y;
  };

  const endStroke = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = strokeRef.current;
    if (!stroke || stroke.pointerId !== e.pointerId) return;
    strokeRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const ctx = e.currentTarget.getContext('2d', { willReadFrequently: true });
    if (ctx) ctx.globalCompositeOperation = 'source-over';
    commit(true);
    onChange();
  };

  const save = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!hasContent) {
      setError('先在画布上画点什么，再保存作品吧。');
      return;
    }
    setError('');
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.globalCompositeOperation = 'source-over';
    canvas.toBlob((blob) => {
      if (blob) onSave(blob);
      else setError('保存失败，请再试一次。');
    }, 'image/png');
  };

  return (
    <div className="drawing-pad">
      <div className="draw-toolbar">
        <div className="draw-tools" role="group" aria-label="绘画工具">
          <button
            type="button"
            className={tool === 'brush' ? 'is-active' : ''}
            onClick={() => setTool('brush')}
            aria-pressed={tool === 'brush'}
          >
            <BrushIcon size={16} />
            画笔
          </button>
          <button
            type="button"
            className={tool === 'eraser' ? 'is-active' : ''}
            onClick={() => setTool('eraser')}
            aria-pressed={tool === 'eraser'}
          >
            <EraserIcon size={16} />
            橡皮
          </button>
        </div>
        <div className="draw-history" role="group" aria-label="历史操作">
          <button type="button" onClick={undo} disabled={!canUndo} aria-label="撤销">
            <UndoIcon size={16} />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} aria-label="重做">
            <RedoIcon size={16} />
          </button>
          <button
            type="button"
            onClick={clear}
            disabled={!hasContent}
            aria-label="清空画布"
          >
            <TrashIcon size={16} />
          </button>
        </div>
      </div>

      <div className="draw-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="draw-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          aria-label="手绘挂饰画布"
        />
        {!hasContent ? (
          <div className="draw-placeholder" aria-hidden="true">
            在这里画下你的圣诞小挂饰
          </div>
        ) : null}
      </div>

      <div className="draw-options">
        <div className="draw-colors" role="group" aria-label="画笔颜色">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch${color === c && tool === 'brush' ? ' is-active' : ''}`}
              style={{ background: c }}
              onClick={() => {
                setColor(c);
                setTool('brush');
              }}
              aria-label={`选择颜色 ${c}`}
            />
          ))}
          <label className="swatch swatch-custom" title="自定义颜色" style={{ background: color }}>
            <input
              type="color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setTool('brush');
              }}
              aria-label="自定义画笔颜色"
            />
          </label>
        </div>
        <label className="draw-size">
          <span>粗细</span>
          <input
            type="range"
            min={2}
            max={32}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            aria-label="画笔粗细"
          />
          <span
            className="size-dot"
            aria-hidden="true"
            style={{
              width: `${Math.min(26, Math.max(5, size))}px`,
              height: `${Math.min(26, Math.max(5, size))}px`,
              background: tool === 'eraser' ? 'transparent' : color,
              borderColor: tool === 'eraser' ? '#d8c9a8' : 'rgba(255,255,255,.35)',
            }}
          />
        </label>
      </div>

      <div className="draw-footer">
        <p className="draw-hint">
          {saved
            ? '作品已保存，将作为透明背景 PNG 挂上圣诞树。'
            : '支持手指与鼠标绘画，作品自动保存为透明背景 PNG。'}
        </p>
        <button
          type="button"
          className={saved ? 'btn-subtle small' : 'btn-gold small'}
          onClick={save}
          disabled={!hasContent}
        >
          {saved ? (
            <>
              <CheckIcon size={15} />
              已保存
            </>
          ) : (
            '保存作品'
          )}
        </button>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}
