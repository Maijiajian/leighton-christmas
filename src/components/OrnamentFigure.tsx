import { memo } from 'react';

interface OrnamentFigureProps {
  type: 'photo' | 'drawing';
  /** 图片地址（Supabase 存储上的公开链接） */
  url?: string | null;
}

/**
 * 树上的照片 / 手绘挂饰。
 * 用普通 <img> 代替内嵌 <image> 的 SVG：浏览器可以异步解码、复用同一张位图，
 * 挂饰再多也不会额外增加 SVG 滤镜与图层开销。
 */
export const OrnamentFigure = memo(function OrnamentFigure({ type, url }: OrnamentFigureProps) {
  if (type === 'photo') {
    return (
      <span className="orn-figure orn-figure-photo">
        <span className="orn-figure-clip" aria-hidden="true" />
        <span className="orn-figure-card">
          {url ? (
            <img
              className="orn-figure-photo-img"
              src={url}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          ) : (
            <span className="orn-figure-photo-fallback" aria-hidden="true" />
          )}
          <span className="orn-figure-caption" aria-hidden="true">
            merry &amp; bright
          </span>
        </span>
      </span>
    );
  }
  return (
    <span className="orn-figure orn-figure-drawing">
      <span className="orn-figure-bow" aria-hidden="true" />
      <span className="orn-figure-ring">
        {url ? (
          <img
            className="orn-figure-drawing-img"
            src={url}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        ) : null}
      </span>
    </span>
  );
});
