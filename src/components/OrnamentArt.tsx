import type { ReactNode } from 'react';
import type { OrnamentType } from '../lib/types';

interface OrnamentArtProps {
  type: OrnamentType;
  photoUrl?: string | null;
  drawingUrl?: string | null;
  className?: string;
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  const list: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    list.push(`${(cx + Math.cos(angle) * radius).toFixed(2)},${(cy + Math.sin(angle) * radius).toFixed(2)}`);
  }
  return list.join(' ');
}

function StringLine({ x = 40, y2 = 24 }: { x?: number; y2?: number }) {
  return (
    <g>
      <line
        x1={x}
        y1="2"
        x2={x}
        y2={y2}
        stroke="#d9b77a"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.9"
      />
      <circle cx={x} cy="3" r="2.4" fill="none" stroke="#e8c98d" strokeWidth="1.2" />
    </g>
  );
}

function BeadString({ children }: { children: ReactNode }) {
  return (
    <svg
      className="orn-art"
      viewBox="0 0 80 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function OrnamentArt({ type, photoUrl, drawingUrl, className }: OrnamentArtProps) {
  const cls = className ? `orn-art ${className}` : 'orn-art';

  if (type === 'photo') {
    return (
      <svg className={cls} viewBox="0 0 100 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g>
          <line x1="50" y1="2" x2="50" y2="24" stroke="#d9b77a" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="50" cy="3" r="2.6" fill="none" stroke="#e8c98d" strokeWidth="1.2" />
        </g>
        <rect x="12" y="30" width="76" height="94" rx="3.5" fill="#fbf7ec" stroke="#d9cfb7" strokeWidth="1" />
        <rect x="18" y="36" width="64" height="62" fill="#16324a" />
        {photoUrl ? (
          <image
            href={photoUrl}
            x="18"
            y="36"
            width="64"
            height="62"
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <g>
            <circle cx="62" cy="53" r="6" fill="#f7d486" opacity="0.9" />
            <path d="M18 86 L38 62 L50 77 L59 68 L82 90 L82 98 L18 98 Z" fill="#2a5b7a" />
            <path d="M18 94 L46 78 L70 94 L70 98 L18 98 Z" fill="#e7f1fa" opacity="0.82" />
          </g>
        )}
        <rect x="18" y="36" width="64" height="62" fill="url(#grad-shine)" opacity="0.16" />
        <rect x="18" y="36" width="64" height="62" fill="none" stroke="#000" strokeOpacity="0.1" />
        <text
          x="50"
          y="113"
          textAnchor="middle"
          fontSize="6.6"
          fill="#9c8a6a"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontStyle="italic"
        >
          merry &amp; bright
        </text>
        <g>
          <rect x="29" y="15" width="42" height="19" rx="3.5" fill="url(#grad-wood)" stroke="#5f3a20" strokeWidth="1" />
          <path d="M39 16 V33 M61 16 V33" stroke="#5f3a20" strokeWidth="1" opacity="0.32" />
          <rect x="43" y="20" width="14" height="10" rx="2.2" fill="none" stroke="#d8dee7" strokeWidth="1.6" />
          <circle cx="50" cy="25" r="2.2" fill="#d8dee7" />
        </g>
      </svg>
    );
  }

  if (type === 'drawing') {
    return (
      <svg className={cls} viewBox="0 0 88 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <StringLine x={44} y2={24} />
        <circle cx="44" cy="60" r="32" fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="1.2" />
        <circle cx="44" cy="60" r="27" fill="#fffaf0" />
        <circle cx="44" cy="60" r="25.5" fill="#fffdf7" />
        {drawingUrl ? (
          <image
            href={drawingUrl}
            x="19"
            y="35"
            width="50"
            height="50"
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <g stroke="#c9b48c" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M33 66c4-10 10-16 18-18" />
            <path d="M44 48l4 4M36 56l3 3" />
            <circle cx="55" cy="68" r="3" />
          </g>
        )}
        <path d="M44 29 C36 19 26 21 28 28 C29 32 37 32 44 29 Z" fill="url(#grad-red-deep)" />
        <path d="M44 29 C52 19 62 21 60 28 C59 32 51 32 44 29 Z" fill="url(#grad-red-deep)" />
        <circle cx="44" cy="29" r="3.6" fill="#f2c56b" />
        <path d="M21 50 Q25 39 35 34" stroke="#fff" strokeWidth="2.6" fill="none" opacity="0.45" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'star') {
    return (
      <BeadString>
        <StringLine y2={27} />
        <circle cx="40" cy="57" r="29" fill="#ffd77a" opacity="0.14" />
        <polygon points={starPoints(40, 57, 28, 12)} fill="url(#grad-gold)" stroke="#b97924" strokeWidth="1" />
        <polygon points={starPoints(40, 57, 17, 7.4)} fill="#fff8de" opacity="0.55" />
        <path d="M40 31 V83" stroke="#fff" strokeWidth="1" opacity="0.35" />
        <path d="M40 28 C35 22 29 23 31 27 C32 30 37 29 40 28 Z" fill="#c22f3e" />
        <path d="M40 28 C45 22 51 23 49 27 C48 30 43 29 40 28 Z" fill="#c22f3e" />
        <circle cx="40" cy="28" r="2.2" fill="#f4c86a" />
        <circle cx="64" cy="38" r="1.4" fill="#fff6d8" />
        <circle cx="18" cy="70" r="1.2" fill="#fff6d8" />
      </BeadString>
    );
  }

  if (type === 'bell') {
    return (
      <BeadString>
        <StringLine y2={30} />
        <path
          d="M40 31 C27 31 23 44 22 57 C21 65 17 69 13 72 C21 77 59 77 67 72 C63 69 59 65 58 57 C57 44 53 31 40 31 Z"
          fill="url(#grad-red-deep)"
          stroke="#7d1a25"
          strokeWidth="0.8"
        />
        <path d="M26 58 C27 46 31 37 39 34" stroke="#ff9d9d" strokeWidth="2.4" fill="none" opacity="0.5" strokeLinecap="round" />
        <path d="M13 71 Q40 79 67 71 L66 78 Q40 87 14 78 Z" fill="url(#grad-gold)" stroke="#b97924" strokeWidth="0.7" />
        <circle cx="40" cy="84" r="5" fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="0.7" />
        <path d="M40 30 C33 23 27 25 29 29 C30 32 36 31 40 30 Z" fill="url(#grad-gold)" />
        <path d="M40 30 C47 23 53 25 51 29 C50 32 44 31 40 30 Z" fill="url(#grad-gold)" />
        <circle cx="40" cy="30" r="2.6" fill="#f7d486" stroke="#a86d20" strokeWidth="0.6" />
      </BeadString>
    );
  }

  if (type === 'gingerbread') {
    return (
      <BeadString>
        <StringLine y2={21} />
        <g fill="url(#grad-brown)" stroke="#5f3a20" strokeWidth="1">
          <circle cx="40" cy="33" r="15" />
          <rect x="27" y="44" width="26" height="28" rx="10" />
          <rect x="9" y="46" width="23" height="11" rx="5.5" transform="rotate(14 20 51)" />
          <rect x="48" y="46" width="23" height="11" rx="5.5" transform="rotate(-14 60 51)" />
          <rect x="27" y="64" width="11" height="24" rx="5.5" transform="rotate(9 32 76)" />
          <rect x="42" y="64" width="11" height="24" rx="5.5" transform="rotate(-9 48 76)" />
        </g>
        <circle cx="35" cy="31" r="2.2" fill="#fff6e8" />
        <circle cx="45" cy="31" r="2.2" fill="#fff6e8" />
        <circle cx="35" cy="31.4" r="1" fill="#3a2315" />
        <circle cx="45" cy="31.4" r="1" fill="#3a2315" />
        <path d="M34 38 Q40 43 46 38" stroke="#fff6e8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <circle cx="40" cy="51" r="2.6" fill="#c22f3e" />
        <circle cx="40" cy="59" r="2.6" fill="#2f8a63" />
        <path d="M14 49 Q20 50 25 50 M55 50 Q60 50 66 49" stroke="#fff6e8" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.9" />
        <path d="M28 70 Q33 72 37 71 M43 71 Q47 72 52 70" stroke="#fff6e8" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.9" />
      </BeadString>
    );
  }

  if (type === 'stocking') {
    return (
      <BeadString>
        <StringLine y2={23} />
        <path
          d="M28 34 H54 V58 C54 65 58 68 64 72 C73 78 72 88 58 89 C40 90 26 82 24 70 C23 63 25 57 28 53 Z"
          fill="url(#grad-red-deep)"
          stroke="#7d1a25"
          strokeWidth="0.9"
        />
        <path d="M29 60 C29 75 42 84 60 86" stroke="#7a1520" strokeWidth="2" opacity="0.35" fill="none" />
        <path d="M34 66 C36 70 34 76 36 80" stroke="#ff9d9d" strokeWidth="2" opacity="0.35" fill="none" strokeLinecap="round" />
        <rect x="23" y="22" width="36" height="13" rx="6.5" fill="url(#grad-cream)" stroke="#d8c8a8" strokeWidth="0.8" />
        <path d="M29 30 Q40 34 53 30" stroke="#cdbb99" strokeWidth="1" fill="none" opacity="0.7" />
        <polygon points={starPoints(43, 54, 8.5, 3.8)} fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="0.5" />
        <circle cx="64" cy="80" r="3" fill="#fff" opacity="0.25" />
      </BeadString>
    );
  }

  if (type === 'snowman') {
    return (
      <BeadString>
        <StringLine y2={12} />
        <circle cx="40" cy="66" r="23" fill="url(#grad-silver)" stroke="#9fb0c4" strokeWidth="0.8" />
        <circle cx="40" cy="40" r="15" fill="url(#grad-silver)" stroke="#9fb0c4" strokeWidth="0.8" />
        <rect x="29" y="21" width="22" height="4.5" rx="2.2" fill="#1f2a3a" />
        <path d="M32 21 L34 12 Q40 9.5 46 12 L48 21 Z" fill="#28364a" />
        <rect x="32" y="18" width="16" height="3" fill="#c22f3e" />
        <circle cx="34.5" cy="38" r="2" fill="#1e2430" />
        <circle cx="45.5" cy="38" r="2" fill="#1e2430" />
        <path d="M40 41 L48.5 44 L40 46.5 Z" fill="#ef8a3c" />
        <path d="M34 48.5 Q40 53.5 46 48.5" stroke="#3a4354" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M27 48 Q40 56 53 48 L53 54 Q40 61 27 54 Z" fill="#c22f3e" />
        <path d="M49 53 L56 53 L57 68 L51 67 Z" fill="#c22f3e" />
        <path d="M51 57 H56.5 M51.4 62 H56.8" stroke="#f4c86a" strokeWidth="1.4" />
        <circle cx="36" cy="61" r="2" fill="#39414f" />
        <circle cx="40" cy="66" r="2" fill="#39414f" />
        <circle cx="44" cy="61" r="2" fill="#39414f" />
        <path d="M30 70 Q36 74 33 80 M50 70 Q44 74 47 80" stroke="#5f3a20" strokeWidth="2" fill="none" strokeLinecap="round" />
      </BeadString>
    );
  }

  if (type === 'bear') {
    return (
      <BeadString>
        <StringLine y2={23} />
        <circle cx="24" cy="29" r="10" fill="url(#grad-brown)" />
        <circle cx="56" cy="29" r="10" fill="url(#grad-brown)" />
        <circle cx="24" cy="30" r="5.4" fill="#e8bf93" />
        <circle cx="56" cy="30" r="5.4" fill="#e8bf93" />
        <path d="M19 64 Q40 78 61 64 L63 84 Q40 96 17 84 Z" fill="url(#grad-brown)" />
        <ellipse cx="40" cy="78" rx="13" ry="10" fill="#e8bf93" opacity="0.85" />
        <ellipse cx="40" cy="47" rx="22" ry="20" fill="url(#grad-brown)" />
        <circle cx="33" cy="43" r="2.3" fill="#2a1a10" />
        <circle cx="47" cy="43" r="2.3" fill="#2a1a10" />
        <circle cx="33.6" cy="42.3" r="0.7" fill="#fff" />
        <circle cx="47.6" cy="42.3" r="0.7" fill="#fff" />
        <ellipse cx="40" cy="54" rx="11.5" ry="8.5" fill="#efd0aa" />
        <ellipse cx="40" cy="51" rx="3.4" ry="2.6" fill="#3a2315" />
        <path d="M40 53.5 Q40 57 36 57.5 M40 53.5 Q40 57 44 57.5" stroke="#3a2315" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <circle cx="29" cy="50" r="3.4" fill="#ff9a9a" opacity="0.32" />
        <circle cx="51" cy="50" r="3.4" fill="#ff9a9a" opacity="0.32" />
        <path d="M22 62 Q40 72 58 62 L60 69 Q40 80 20 69 Z" fill="#c22f3e" />
        <path d="M51 68 L58 68 L60 83 L53 82 Z" fill="#c22f3e" />
        <path d="M53 72 H59 M53.6 77 H59.4" stroke="#f4c86a" strokeWidth="1.4" />
      </BeadString>
    );
  }

  if (type === 'reindeer') {
    return (
      <BeadString>
        <StringLine y2={17} />
        <g stroke="#6b4226" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 28 C25 21 22 14 18 9 M25 19 C20 17 16 18 12 15 M22 13 C24 9 27 6 27 3" />
          <path d="M50 28 C55 21 58 14 62 9 M55 19 C60 17 64 18 68 15 M58 13 C56 9 53 6 53 3" />
        </g>
        <ellipse cx="23" cy="35" rx="8" ry="4.4" transform="rotate(-32 23 35)" fill="#8f5a33" />
        <ellipse cx="57" cy="35" rx="8" ry="4.4" transform="rotate(32 57 35)" fill="#8f5a33" />
        <ellipse cx="40" cy="47" rx="18" ry="20" fill="url(#grad-brown)" />
        <ellipse cx="40" cy="57" rx="10.5" ry="8.5" fill="#efd0aa" />
        <ellipse cx="40" cy="54" rx="5" ry="4.4" fill="#e33b45" />
        <circle cx="38.6" cy="52.6" r="1.4" fill="#fff" opacity="0.65" />
        <circle cx="32" cy="40" r="2.3" fill="#20140c" />
        <circle cx="48" cy="40" r="2.3" fill="#20140c" />
        <circle cx="32.6" cy="39.3" r="0.7" fill="#fff" />
        <circle cx="48.6" cy="39.3" r="0.7" fill="#fff" />
        <path d="M35 62 Q40 64.5 45 62" stroke="#6b4226" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </BeadString>
    );
  }

  if (type === 'gift') {
    return (
      <BeadString>
        <StringLine y2={25} />
        <rect x="18" y="37" width="44" height="45" rx="3.5" fill="url(#grad-red-deep)" stroke="#7d1a25" strokeWidth="0.8" />
        <rect x="14" y="30" width="52" height="13" rx="3.5" fill="#d94850" stroke="#7d1a25" strokeWidth="0.8" />
        <rect x="36" y="30" width="8" height="52" fill="url(#grad-gold)" />
        <rect x="14" y="34.5" width="52" height="4" fill="url(#grad-gold)" opacity="0.85" />
        <path d="M40 30 C30 17 19 22 24 30 C27 34 35 33 40 30 Z" fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="0.6" />
        <path d="M40 30 C50 17 61 22 56 30 C53 34 45 33 40 30 Z" fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="0.6" />
        <circle cx="40" cy="30" r="4.2" fill="#f7d486" stroke="#a86d20" strokeWidth="0.6" />
        <circle cx="26" cy="58" r="1.6" fill="#ffe9b0" opacity="0.7" />
        <circle cx="54" cy="66" r="1.6" fill="#ffe9b0" opacity="0.55" />
        <circle cx="54" cy="50" r="1.2" fill="#ffe9b0" opacity="0.6" />
        <path d="M20 74 Q40 79 60 74" stroke="#6d1420" strokeWidth="2" fill="none" opacity="0.3" />
      </BeadString>
    );
  }

  if (type === 'crystal') {
    return (
      <BeadString>
        <StringLine y2={23} />
        <rect x="30" y="77" width="20" height="5" rx="2" fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="0.7" />
        <path d="M27 78 Q40 86 53 78 L49 90 Q40 96 31 90 Z" fill="url(#grad-wood)" stroke="#5f3a20" strokeWidth="0.8" />
        <circle cx="40" cy="52" r="26" fill="url(#grad-glass)" stroke="#dceaf6" strokeWidth="1.2" />
        <g clipPath="url(#clip-globe)">
          <rect x="14" y="28" width="52" height="50" fill="#1c456b" opacity="0.55" />
          <circle cx="27" cy="38" r="1.1" fill="#fff" opacity="0.85" />
          <circle cx="34" cy="33" r="0.9" fill="#fff" opacity="0.7" />
          <circle cx="46" cy="36" r="1.2" fill="#fff" opacity="0.8" />
          <circle cx="54" cy="43" r="0.9" fill="#fff" opacity="0.65" />
          <circle cx="31" cy="47" r="0.8" fill="#fff" opacity="0.7" />
          <circle cx="52" cy="58" r="1" fill="#fff" opacity="0.7" />
          <path d="M40 39 L47.5 54 H43.2 L50 67 H30 L36.8 54 H32.5 Z" fill="#2d8a63" />
          <rect x="38" y="66" width="4" height="6" fill="#7a4b2a" />
          <ellipse cx="40" cy="72.5" rx="19" ry="5.2" fill="#e9f5ff" opacity="0.9" />
          <path d="M22 36 Q40 28 58 36" stroke="#fff" strokeWidth="2" fill="none" opacity="0.4" />
        </g>
        <path d="M23 44 Q26 33 36 30" stroke="#fff" strokeWidth="2.6" fill="none" opacity="0.55" strokeLinecap="round" />
        <path d="M20 27 Q32 18 48 20 Q38 22 27 32 Z" fill="#eef8ff" opacity="0.82" />
      </BeadString>
    );
  }

  if (type === 'candy') {
    return (
      <BeadString>
        <StringLine y2={27} />
        <g transform="rotate(-16 40 56)">
          <path d="M24 56 L8 43 L12.5 56 L8 69 Z" fill="url(#grad-red-deep)" stroke="#7d1a25" strokeWidth="0.8" />
          <path d="M56 56 L72 43 L67.5 56 L72 69 Z" fill="url(#grad-red-deep)" stroke="#7d1a25" strokeWidth="0.8" />
          <ellipse cx="40" cy="56" rx="18" ry="14" fill="#fff6e8" />
          <g clipPath="url(#clip-candy)">
            <path d="M21 36 L31 77 M33 36 L43 77 M45 36 L55 77" stroke="#d83b47" strokeWidth="5.2" />
          </g>
          <ellipse cx="40" cy="56" rx="18" ry="14" fill="none" stroke="#d9b77a" strokeWidth="1" opacity="0.5" />
          <path d="M31 50 Q34 45 40 45" stroke="#fff" strokeWidth="2" opacity="0.7" fill="none" strokeLinecap="round" />
          <circle cx="42" cy="58" r="1.6" fill="#fff" opacity="0.4" />
        </g>
      </BeadString>
    );
  }

  if (type === 'secret') {
    return (
      <BeadString>
        <StringLine y2={26} />
        <circle cx="40" cy="57" r="25" fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="1.2" />
        <circle cx="40" cy="57" r="25" fill="url(#grad-shine)" opacity="0.35" />
        <rect x="34.5" y="28" width="11" height="7.5" rx="2" fill="url(#grad-gold)" stroke="#a86d20" strokeWidth="0.8" />
        <path d="M34 50 C29 50 26 54 26 58 V63 H54 V58 C54 54 51 50 46 50 Z" fill="#6b4a1d" opacity="0.72" />
        <circle cx="40" cy="55.5" r="3.8" fill="#f9dc96" />
        <path d="M38.6 58 L37.2 65 H42.8 L41.4 58 Z" fill="#f9dc96" />
        <circle cx="33" cy="48" r="4.4" fill="#fff" opacity="0.32" />
        <path d="M24 60 Q40 76 56 60" stroke="#b97924" strokeWidth="1.2" fill="none" opacity="0.35" />
      </BeadString>
    );
  }

  // 默认兜底：金色星星
  return (
    <BeadString>
      <StringLine y2={27} />
      <polygon points={starPoints(40, 57, 28, 12)} fill="url(#grad-gold)" stroke="#b97924" strokeWidth="1" />
      <circle cx="40" cy="57" r="6" fill="#fff8de" opacity="0.6" />
    </BeadString>
  );
}
