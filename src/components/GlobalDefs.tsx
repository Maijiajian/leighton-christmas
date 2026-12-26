/** 全局 SVG 渐变与裁剪定义：所有挂饰插画共享，避免多实例 ID 冲突 */
export function GlobalDefs() {
  return (
    <svg
      id="ornament-global-defs"
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0 }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="grad-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff8d9" />
          <stop offset="0.45" stopColor="#f7cd74" />
          <stop offset="1" stopColor="#b97924" />
        </linearGradient>
        <linearGradient id="grad-gold-soft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9b0" />
          <stop offset="1" stopColor="#cf9436" />
        </linearGradient>
        <radialGradient id="grad-red" cx="35%" cy="28%" r="78%">
          <stop offset="0" stopColor="#ff9a8b" />
          <stop offset="0.45" stopColor="#d43d4a" />
          <stop offset="1" stopColor="#7d1a25" />
        </radialGradient>
        <linearGradient id="grad-red-deep" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#e3565c" />
          <stop offset="0.55" stopColor="#b32634" />
          <stop offset="1" stopColor="#7e1723" />
        </linearGradient>
        <radialGradient id="grad-silver" cx="36%" cy="30%" r="78%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#d5dfea" />
          <stop offset="1" stopColor="#7f8ea1" />
        </radialGradient>
        <radialGradient id="grad-green" cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#69c796" />
          <stop offset="0.55" stopColor="#237a58" />
          <stop offset="1" stopColor="#0c4231" />
        </radialGradient>
        <radialGradient id="grad-glass" cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#c9ecff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#5b93bc" stopOpacity="0.85" />
        </radialGradient>
        <linearGradient id="grad-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d39b66" />
          <stop offset="0.5" stopColor="#a36b3e" />
          <stop offset="1" stopColor="#6c4424" />
        </linearGradient>
        <linearGradient id="grad-brown" x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#cf9361" />
          <stop offset="0.55" stopColor="#9a6136" />
          <stop offset="1" stopColor="#623c20" />
        </linearGradient>
        <linearGradient id="grad-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#ead8b8" />
        </linearGradient>
        <linearGradient id="grad-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6ea9de" />
          <stop offset="1" stopColor="#234a79" />
        </linearGradient>
        <linearGradient id="grad-shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="clip-candy">
          <ellipse cx="40" cy="56" rx="18" ry="14" />
        </clipPath>
        <clipPath id="clip-globe">
          <circle cx="40" cy="52" r="24.5" />
        </clipPath>
      </defs>
    </svg>
  );
}
