import { memo, useCallback, useMemo, type CSSProperties } from 'react';
import type { Gift, Ornament, PublicStats } from '../lib/types';
import { GIFT_POSITIONS, MAILBOX_POSITION, getSlotPosition, layoutOrnaments } from '../lib/slots';
import { HandTreeArt } from './HandTreeArt';
import { OrnamentArt } from './OrnamentArt';
import { OrnamentFigure } from './OrnamentFigure';

const GIFT_SCHEMES = [
  { box: '#b32432', lid: '#d6414d', ribbon: '#f4c86a', shade: '#7e1823', dot: '#f8dfa0' },
  { box: '#145b43', lid: '#217a5c', ribbon: '#f4e5c4', shade: '#0a3728', dot: '#f4e5c4' },
  { box: '#203c66', lid: '#315a90', ribbon: '#d9e3f0', shade: '#132645', dot: '#d9e3f0' },
  { box: '#e8d7b6', lid: '#f5ead2', ribbon: '#c22f3e', shade: '#b9a482', dot: '#c22f3e' },
];

export function GiftBoxArt({ variant, locked }: { variant: number; locked?: boolean }) {
  const c = GIFT_SCHEMES[variant % GIFT_SCHEMES.length];
  return (
    <svg viewBox="0 0 100 100" className="gift-art" aria-hidden="true" focusable="false">
      <ellipse cx="50" cy="93" rx="34" ry="6" fill="#02070f" opacity="0.42" />
      <rect x="18" y="43" width="64" height="48" rx="4" fill={c.box} />
      <rect x="18" y="43" width="64" height="48" rx="4" fill={c.shade} opacity="0.28" transform="translate(4 4)" />
      <rect x="18" y="43" width="64" height="48" rx="4" fill={c.box} />
      <rect x="12" y="32" width="76" height="16" rx="4" fill={c.lid} />
      <rect x="43" y="32" width="14" height="59" fill={c.ribbon} />
      <rect x="12" y="36" width="76" height="3.6" fill={c.ribbon} opacity="0.75" />
      <path
        d="M50 32 C36 16 22 22 27 32 C30 38 42 36 50 32 Z"
        fill={c.ribbon}
      />
      <path
        d="M50 32 C64 16 78 22 73 32 C70 38 58 36 50 32 Z"
        fill={c.ribbon}
      />
      <circle cx="50" cy="32" r="5" fill={c.ribbon} />
      <circle cx="50" cy="32" r="2.2" fill={c.shade} opacity="0.35" />
      <rect
        x="24"
        y="55"
        width="11"
        height="11"
        rx="2"
        fill={c.dot}
        opacity="0.32"
        transform="rotate(-8 29.5 60.5)"
      />
      <rect
        x="64"
        y="64"
        width="10"
        height="10"
        rx="2"
        fill={c.dot}
        opacity="0.28"
        transform="rotate(10 69 69)"
      />
      <ellipse cx="30" cy="36" rx="12" ry="2" fill="#fff" opacity="0.28" />
      {locked ? (
        <g>
          <circle cx="50" cy="66" r="12" fill="#081120" opacity="0.82" />
          <rect x="44" y="64" width="12" height="9" rx="2.4" fill="#f4c86a" />
          <path
            d="M46.5 64 V60.5 a3.5 3.5 0 0 1 7 0 V64"
            fill="none"
            stroke="#f4c86a"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="50" cy="68.2" r="1.3" fill="#7d5a23" />
        </g>
      ) : null}
    </svg>
  );
}

function MailboxArt() {
  return (
    <svg viewBox="0 0 100 150" className="mailbox-art" aria-hidden="true" focusable="false">
      <ellipse cx="50" cy="143" rx="24" ry="5" fill="#02070f" opacity="0.42" />
      <rect x="44" y="86" width="12" height="56" rx="3" fill="#5a3a22" />
      <rect x="44" y="86" width="4" height="56" rx="2" fill="#7d5435" opacity="0.75" />
      <path d="M38 140 H62 L66 148 H34 Z" fill="#382417" />
      <rect x="86" y="34" width="4" height="42" rx="2" fill="#e8c176" />
      <path d="M90 36 H99 V48 H90 Z" fill="#c22f3e" />
      <path
        d="M18 54 C18 38 30 28 48 28 H58 C74 28 86 40 86 56 V84 H18 Z"
        fill="url(#grad-red-deep)"
      />
      <rect x="14" y="52" width="76" height="36" rx="9" fill="url(#grad-red)" />
      <path d="M20 58 Q26 46 38 40" stroke="#ffb0a8" strokeWidth="2.6" fill="none" opacity="0.42" strokeLinecap="round" />
      <rect x="26" y="61" width="42" height="6.5" rx="3.2" fill="#591521" />
      <rect x="29" y="63" width="36" height="2.6" rx="1.3" fill="#3b0c15" />
      <text
        x="47"
        y="81"
        textAnchor="middle"
        fontSize="8"
        fill="#ffe3a8"
        fontFamily="Georgia, 'Times New Roman', serif"
        letterSpacing="1.6"
      >
        LETTER
      </text>
      <path d="M18 30 Q38 16 64 22 Q76 25 80 36 Q56 24 18 35 Z" fill="#eef7ff" opacity="0.88" />
      <path d="M20 86 Q50 92 80 86" stroke="#6d1420" strokeWidth="2" fill="none" opacity="0.3" />
    </svg>
  );
}

export interface ChristmasTreeProps {
  ornaments: Ornament[];
  stats: PublicStats;
  gifts: Gift[];
  justAddedId: string | null;
  highlightId: string | null;
  entering: boolean;
  onOrnamentClick: (ornament: Ornament) => void;
  onGiftClick: (giftId: string) => void;
  onOpenGifts: () => void;
  onMailboxClick: () => void;
}

interface OrnamentNodeProps {
  ornament: Ornament;
  x: number;
  y: number;
  phase: number;
  justAdded: boolean;
  highlighted: boolean;
  onSelect: (ornament: Ornament) => void;
}

/** 单枚挂饰：memo 之后，只有自己变了才重新渲染，挂饰再多也不会被整棵树拖着重绘 */
const OrnamentNode = memo(function OrnamentNode({
  ornament,
  x,
  y,
  phase,
  justAdded,
  highlighted,
  onSelect,
}: OrnamentNodeProps) {
  const large = ornament.type === 'photo' || ornament.type === 'drawing';
  const classes = [
    'ornament-btn',
    large ? 'is-large' : '',
    justAdded ? 'just-added' : '',
    highlighted ? 'highlighted' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const imageUrl = ornament.type === 'photo' ? ornament.photo_url : ornament.drawing_url;
  const handleClick = useCallback(() => onSelect(ornament), [onSelect, ornament]);

  return (
    <button
      type="button"
      className={classes}
      style={
        {
          left: `${x}%`,
          top: `${y}%`,
          ['--phase' as string]: `${phase * 3.2}s`,
        } as CSSProperties
      }
      onClick={handleClick}
      aria-label={
        ornament.type === 'secret'
          ? '一枚悄悄挂上的秘密挂饰'
          : `${ornament.nickname ?? '朋友'} 的挂饰：${ornament.blessing ?? ''}`
      }
    >
      <span className="ornament-swing">
        {large ? (
          <OrnamentFigure type={ornament.type as 'photo' | 'drawing'} url={imageUrl} />
        ) : (
          <OrnamentArt type={ornament.type} />
        )}
      </span>
      {justAdded ? <span className="ornament-burst" aria-hidden="true" /> : null}
      {highlighted ? <span className="ornament-ring" aria-hidden="true" /> : null}
    </button>
  );
});

export const ChristmasTree = memo(function ChristmasTree({
  ornaments,
  stats,
  gifts,
  justAddedId,
  highlightId,
  entering,
  onOrnamentClick,
  onGiftClick,
  onOpenGifts,
  onMailboxClick,
}: ChristmasTreeProps) {
  const activeGifts = gifts.filter((g) => g.is_active !== false).slice(0, 4);

  // 挂饰排布：保证每枚挂饰都能看到、尽量互不遮挡（挂饰多时整体缩小一点）
  const layout = useMemo(
    () =>
      layoutOrnaments(
        ornaments.map((ornament) => ({
          slot: ornament.slot,
          large: ornament.type === 'photo' || ornament.type === 'drawing',
        })),
      ),
    [ornaments],
  );

  return (
    <div className={`tree-stage${entering ? ' is-entering' : ''}`}>
      <div className="tree-sway">
        <HandTreeArt extraLights={stats.lights} entering={entering} />
        <div
          className="ornament-layer"
          style={{ ['--orn-scale' as string]: layout.scale } as CSSProperties}
        >
          {ornaments.map((ornament) => {
            const spot = layout.positions.get(ornament.slot) ?? getSlotPosition(ornament.slot);
            return (
              <OrnamentNode
                key={ornament.id}
                ornament={ornament}
                x={spot.x}
                y={spot.y}
                phase={getSlotPosition(ornament.slot).phase}
                justAdded={ornament.id === justAddedId}
                highlighted={ornament.id === highlightId}
                onSelect={onOrnamentClick}
              />
            );
          })}
        </div>
      </div>

      <div className="tree-base-layer">
        {GIFT_POSITIONS.map((pos, idx) => {
          const gift = activeGifts[idx];
          if (gift) {
            return (
              <button
                key={gift.id}
                type="button"
                className={`gift-btn${gift.is_unlocked === false ? ' is-locked' : ''}`}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                onClick={() => onGiftClick(gift.id)}
                aria-label={`打开礼物：${gift.title}`}
              >
                <span
                  className="gift-inner"
                  style={{ transform: `rotate(${pos.rotate}deg) scale(${pos.scale})` }}
                >
                  <GiftBoxArt variant={idx} locked={gift.is_unlocked === false} />
                </span>
                <span className="base-tooltip">
                  {gift.is_unlocked === false ? `${gift.title} · 尚未解锁` : gift.title}
                </span>
              </button>
            );
          }
          return (
            <div
              key={`deco-gift-${idx}`}
              className="gift-deco"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              aria-hidden="true"
            >
              <span
                className="gift-inner"
                style={{ transform: `rotate(${pos.rotate}deg) scale(${pos.scale})` }}
              >
                <GiftBoxArt variant={idx} />
              </span>
            </div>
          );
        })}

        <button
          type="button"
          className="mailbox-btn"
          style={{ left: `${MAILBOX_POSITION.x}%`, top: `${MAILBOX_POSITION.y}%` }}
          onClick={onMailboxClick}
          aria-label="打开红色信箱，给植树人写一封信"
        >
          <MailboxArt />
          <span className="base-tooltip">写一封信给植树人</span>
        </button>

        {gifts.length > 4 ? (
          <button type="button" className="more-gifts-btn" onClick={onOpenGifts}>
            还有 {gifts.length - 4} 份礼物
          </button>
        ) : null}
      </div>
    </div>
  );
});
