import type { CSSProperties } from 'react';
import {
  HAND_HEART,
  HAND_LIGHT_BULBS,
  HAND_TREE_IMAGE,
  HAND_WISH_SPOTS,
} from '../lib/handTree';

interface HandTreeArtProps {
  extraLights?: number;
  entering?: boolean;
}

/**
 * 主舞台上的手绘圣诞树：
 * 透明 PNG 保留用户原图的彩色笔触与顶部爱心，再叠加暖色灯珠、心愿灯与雪地。
 */
export function HandTreeArt({ extraLights = 0, entering = false }: HandTreeArtProps) {
  const wishCount = Math.min(HAND_WISH_SPOTS.length, Math.max(0, Math.floor(extraLights)));
  const heartLeft = `${(HAND_HEART.cx / 640) * 100}%`;
  const heartTop = `${(HAND_HEART.cy / 800) * 100}%`;

  return (
    <div className={`hand-tree${entering ? ' is-entering' : ''}`}>
      <div className="hand-tree-halo" aria-hidden="true" />
      <div className="hand-heart-glow" style={{ left: heartLeft, top: heartTop }} aria-hidden="true" />

      <img
        className="hand-tree-img"
        src={HAND_TREE_IMAGE}
        alt=""
        draggable={false}
        fetchPriority="high"
        decoding="async"
      />

      <svg
        className="hand-lights"
        viewBox="0 0 640 800"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id="handBulbGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fffbe6" stopOpacity="0.98" />
            <stop offset="0.35" stopColor="#ffe39a" stopOpacity="0.6" />
            <stop offset="1" stopColor="#ffd070" stopOpacity="0" />
          </radialGradient>
        </defs>

        {HAND_LIGHT_BULBS.map((bulb, i) => (
          <g
            key={`hand-bulb-${i}`}
            className="tree-bulb"
            style={{ ['--d' as string]: `${bulb.delay}s` } as CSSProperties}
          >
            <circle className="bulb-halo" cx={bulb.x} cy={bulb.y} r="10" fill="url(#handBulbGlow)" />
            <circle className="bulb-core" cx={bulb.x} cy={bulb.y} r="2.2" fill="#fff8de" />
          </g>
        ))}

        {HAND_WISH_SPOTS.slice(0, wishCount).map((spot, i) => (
          <g
            key={`hand-wish-${i}`}
            className="wish-light"
            style={{ ['--wd' as string]: `${(i % 9) * 0.12}s` } as CSSProperties}
          >
            <circle cx={spot.x} cy={spot.y} r="6" fill="url(#handBulbGlow)" />
            <circle cx={spot.x} cy={spot.y} r="1.8" fill="#fff6d6" />
          </g>
        ))}
      </svg>

      <svg
        className="hand-snow"
        viewBox="0 0 640 800"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="handSnowBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b9d2e9" />
            <stop offset="1" stopColor="#56799e" />
          </linearGradient>
          <linearGradient id="handSnowFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#eaf5ff" />
            <stop offset="1" stopColor="#8badd0" />
          </linearGradient>
        </defs>
        <ellipse cx="320" cy="704" rx="236" ry="18" fill="#04101c" opacity="0.42" />
        <path
          d="M 40 738 Q 96 702 186 702 Q 262 702 330 714 Q 400 726 470 704 Q 546 684 602 722 Q 616 736 602 748 L 588 800 L 56 800 Z"
          fill="url(#handSnowBack)"
        />
        <path
          d="M 70 764 Q 134 738 214 750 Q 320 768 414 748 Q 506 730 576 756 L 564 800 L 84 800 Z"
          fill="url(#handSnowFront)"
        />
        <path
          d="M 96 766 Q 160 746 236 758 M 424 760 Q 500 744 558 762"
          stroke="#ffffff"
          strokeWidth="2"
          fill="none"
          opacity="0.36"
          strokeLinecap="round"
        />
        <g fill="#ffffff" opacity="0.8">
          <circle cx="132" cy="778" r="1.6" />
          <circle cx="208" cy="772" r="1.3" />
          <circle cx="302" cy="782" r="1.8" />
          <circle cx="398" cy="774" r="1.2" />
          <circle cx="498" cy="778" r="1.5" />
          <circle cx="554" cy="770" r="1.3" />
        </g>
      </svg>
    </div>
  );
}
