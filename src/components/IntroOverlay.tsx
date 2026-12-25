import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { SiteSettings } from '../lib/types';
import {
  HAND_HEART,
  HAND_LIGHT_BULBS,
  HAND_TREE_IMAGE,
} from '../lib/handTree';
import { ChevronRightIcon, SparkleIcon } from './Icons';

interface IntroOverlayProps {
  settings: SiteSettings;
  onEnter: (mode: 'enter' | 'light') => void;
}

const INTRO_STARS = Array.from({ length: 46 }, (_, i) => ({
  left: ((i * 37 + 11) % 97) + 1.5,
  top: ((i * 53 + 7) % 78) + 2,
  size: 1 + ((i * 13) % 3),
  delay: ((i * 7) % 20) / 10,
  bright: i % 5 === 0,
}));

export function IntroOverlay({ settings, onEnter }: IntroOverlayProps) {
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);
  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;
  const timersRef = useRef<number[]>([]);

  const trigger = useCallback((mode: 'enter' | 'light') => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    const timer = window.setTimeout(() => onEnterRef.current(mode), 560);
    timersRef.current.push(timer);
  }, []);

  useEffect(() => {
    const autoTimer = window.setTimeout(() => trigger('enter'), 4300);
    timersRef.current.push(autoTimer);
    const list = timersRef.current;
    return () => {
      list.forEach((t) => window.clearTimeout(t));
    };
  }, [trigger]);

  const greetingLines = settings.greeting.split('\n').filter((line) => line.trim().length > 0);

  return (
    <div className={`intro-overlay${leaving ? ' is-leaving' : ''}`} role="dialog" aria-label="圣诞树开场动画">
      <div className="intro-sky" aria-hidden="true" />
      <div className="intro-stars" aria-hidden="true">
        {INTRO_STARS.map((s, i) => (
          <span
            key={i}
            className={`intro-star-dot${s.bright ? ' is-bright' : ''}`}
            style={
              {
                left: `${s.left}%`,
                top: `${s.top}%`,
                width: `${s.size}px`,
                height: `${s.size}px`,
                ['--delay' as string]: `${s.delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="intro-aurora" aria-hidden="true" />

      <button type="button" className="intro-skip" onClick={() => trigger('enter')}>
        跳过 <ChevronRightIcon size={13} />
      </button>

      <div className="intro-content">
        <div className="intro-tree-wrap" aria-hidden="true">
          <div className="intro-tree-halo" />
          <div
            className="intro-heart-glow"
            style={{
              left: `${(HAND_HEART.cx / 640) * 100}%`,
              top: `${(HAND_HEART.cy / 800) * 100}%`,
            }}
          />
          <img className="intro-hand-tree" src={HAND_TREE_IMAGE} alt="" draggable={false} />
          <svg
            className="intro-hand-lights"
            viewBox="0 0 640 800"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id="introHandBulb" cx="50%" cy="50%" r="50%">
                <stop offset="0" stopColor="#fffbe6" stopOpacity="0.98" />
                <stop offset="0.35" stopColor="#ffe39a" stopOpacity="0.62" />
                <stop offset="1" stopColor="#ffd070" stopOpacity="0" />
              </radialGradient>
            </defs>
            {HAND_LIGHT_BULBS.map((bulb, i) => (
              <g
                key={i}
                className="intro-light"
                style={{ ['--d' as string]: `${0.6 + i * 0.042}s` } as CSSProperties}
              >
                <circle cx={bulb.x} cy={bulb.y} r="10.5" fill="url(#introHandBulb)" />
                <circle cx={bulb.x} cy={bulb.y} r="2.3" fill="#fff7da" />
              </g>
            ))}
          </svg>
          <svg
            className="intro-hand-snow"
            viewBox="0 0 640 800"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M 70 752 Q 150 722 250 736 Q 340 750 430 726 Q 520 706 582 744 L 572 780 L 80 780 Q 54 764 70 752 Z"
              fill="#c8ddf0"
              opacity="0.3"
            />
          </svg>
        </div>

        <p className="intro-merry">Merry Christmas</p>
        <h1 className="intro-site">{settings.site_name}</h1>
        <p className="intro-zh">
          {settings.site_name_zh
            ? `${settings.site_name_zh} · ${settings.theme}`
            : settings.theme}
        </p>
        <div className="intro-greeting">
          {greetingLines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <div className="intro-actions">
          <button type="button" className="btn-ghost" onClick={() => trigger('enter')}>
            进入圣诞树
          </button>
          <button type="button" className="btn-gold" onClick={() => trigger('light')}>
            <SparkleIcon size={16} />
            点亮圣诞树
          </button>
        </div>
      </div>

      <p className="intro-foot">{settings.tagline}</p>
    </div>
  );
}
