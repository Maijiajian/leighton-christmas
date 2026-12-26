import type { OrnamentType } from './types';

export type MemoryCardOrnamentType = Exclude<OrnamentType, 'secret'>;

export interface MemoryCardTheme {
  /** 挂饰名称 */
  label: string;
  /** 专属称号 */
  title: string;
  /** 专属祝福语 */
  blessing: string;
  bgTop: string;
  bgBottom: string;
  glow: string;
  accent: string;
  stars: string;
}

export const MEMORY_CARD_THEMES: Record<MemoryCardOrnamentType, MemoryCardTheme> = {
  star: {
    label: '金色星星',
    title: '摘星旅人',
    blessing: '愿你伸手可摘星辰，所愿皆所得。',
    bgTop: '#0b1b3a',
    bgBottom: '#1c2f57',
    glow: '#ffd679',
    accent: '#ffe3a0',
    stars: '#ffecc0',
  },
  bell: {
    label: '红色铃铛',
    title: '摇铃报喜人',
    blessing: '愿铃声替你摇来一整年的好消息。',
    bgTop: '#2a0f16',
    bgBottom: '#4b1621',
    glow: '#ff8a7a',
    accent: '#ffd08a',
    stars: '#ffe0c0',
  },
  gingerbread: {
    label: '姜饼人',
    title: '甜心烘焙师',
    blessing: '愿你被生活烤得刚刚好，外脆里甜。',
    bgTop: '#2a170e',
    bgBottom: '#4a2a17',
    glow: '#e8a464',
    accent: '#ffe1b0',
    stars: '#ffe9cc',
  },
  stocking: {
    label: '圣诞袜',
    title: '心愿收藏家',
    blessing: '愿你的袜子里装满惊喜，枕头下藏着好梦。',
    bgTop: '#1a0f1c',
    bgBottom: '#3a1424',
    glow: '#e0566a',
    accent: '#ffd98a',
    stars: '#ffe4d0',
  },
  snowman: {
    label: '雪人',
    title: '雪夜执灯人',
    blessing: '愿你如初雪般干净，也如炉火般温暖。',
    bgTop: '#0b1b2e',
    bgBottom: '#173451',
    glow: '#bfe6ff',
    accent: '#e8f4ff',
    stars: '#e2f4ff',
  },
  bear: {
    label: '小熊',
    title: '暖绒守护官',
    blessing: '愿有人像小熊一样，笨拙又认真地爱你。',
    bgTop: '#24170f',
    bgBottom: '#3e2618',
    glow: '#d9a06a',
    accent: '#ffe0b8',
    stars: '#ffe8cf',
  },
  reindeer: {
    label: '麋鹿',
    title: '极光引路人',
    blessing: '愿你的每一个明天，都有光替你领路。',
    bgTop: '#0c211c',
    bgBottom: '#133b30',
    glow: '#7fd6a6',
    accent: '#ffe0a0',
    stars: '#f5ffd9',
  },
  gift: {
    label: '礼物盒',
    title: '惊喜派送员',
    blessing: '愿你拆开的每一份期待，都不负所望。',
    bgTop: '#2a0c14',
    bgBottom: '#451420',
    glow: '#ff9a7a',
    accent: '#ffe0a0',
    stars: '#ffe8d0',
  },
  crystal: {
    label: '水晶球',
    title: '雪国造梦师',
    blessing: '愿你的世界里，永远有一场不化的雪与不灭的光。',
    bgTop: '#0a1230',
    bgBottom: '#1b2f63',
    glow: '#a9d8ff',
    accent: '#e6f2ff',
    stars: '#e9f5ff',
  },
  candy: {
    label: '圣诞糖果',
    title: '甜梦制糖师',
    blessing: '愿你的日子像糖果，舔一口就甜到心里。',
    bgTop: '#2b1230',
    bgBottom: '#4a1b3e',
    glow: '#ff9ccf',
    accent: '#ffe2ee',
    stars: '#fff0f7',
  },
  photo: {
    label: '',
    title: '光影留念',
    blessing: '愿这一帧光阴，永远停在最想留住的瞬间。',
    bgTop: '#141b22',
    bgBottom: '#2c3a3f',
    glow: '#ffd9a0',
    accent: '#ffe6c0',
    stars: '#fff1dc',
  },
  drawing: {
    label: '手绘挂饰',
    title: '灵感执笔者',
    blessing: '愿你亲手画下的心愿，都被认真看见。',
    bgTop: '#1a1233',
    bgBottom: '#2f2159',
    glow: '#c7a6ff',
    accent: '#ffe3a0',
    stars: '#f0e8ff',
  },
};

export function getMemoryCardTheme(type: MemoryCardOrnamentType): MemoryCardTheme {
  return MEMORY_CARD_THEMES[type] ?? MEMORY_CARD_THEMES.star;
}

const CARD_W = 1080;
const CARD_H = 1440;

/** 纪念卡上的赠礼人（固定显示） */
const GIVER_NAME = 'Mr.leighton';

const FONT_ZH = '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", "SimSun", serif';
const FONT_EN = 'Georgia, "Times New Roman", "Noto Serif", serif';

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  const value = parseInt(full, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function goldGradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#fff6d8');
  g.addColorStop(0.28, '#f7cd74');
  g.addColorStop(0.52, '#c98a32');
  g.addColorStop(0.72, '#ffe9a8');
  g.addColorStop(1, '#b97924');
  return g;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 四角星光 */
function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  fill: string | CanvasGradient,
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.32;
    const angle = -Math.PI / 2 + (i * Math.PI) / 4;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  spacing: number,
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);
  let x = centerX - total / 2;
  const previousAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, i) => {
    ctx.fillText(ch, x, y);
    x += widths[i] + spacing;
  });
  ctx.textAlign = previousAlign;
}

const NO_LINE_START = '」』）】》〉、。，．！？：；,.!?:;)]}…';
const NO_LINE_END = '「『（【《〈([{';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of Array.from(text)) {
    const next = line + ch;
    const cannotBreak =
      NO_LINE_START.includes(ch) || (line.length > 0 && NO_LINE_END.includes(line[line.length - 1]));
    if (line && ctx.measureText(next).width > maxWidth && !cannotBreak) {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function parseSvgSize(svg: string): { w: number; h: number } {
  const match = /viewBox="([\d.\s-]+)"/i.exec(svg);
  if (match) {
    const parts = match[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { w: parts[2], h: parts[3] };
    }
  }
  return { w: 80, h: 100 };
}

function loadSvgImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('挂饰图案加载失败。'));
    };
    img.src = url;
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface MemoryCardOptions {
  type: MemoryCardOrnamentType;
  nickname: string;
  date?: Date;
  /** 独立可渲染的挂饰 SVG（已内嵌图片与渐变定义） */
  ornamentSvg: string;
  /** 访客上传的原图（data URL）；有值时正中央直接放这张图，而不是拍立得造型的图案 */
  photoUrl?: string | null;
  siteName?: string;
}

/**
 * 在浏览器本地画出一张 1080×1440 的专属圣诞纪念卡，返回 PNG data URL。
 * 全程只在当前页面内存中生成，不上传、不写任何持久化存储。
 */
export async function renderMemoryCard(options: MemoryCardOptions): Promise<string> {
  const theme = getMemoryCardTheme(options.type);
  const date = options.date ?? new Date();
  const nickname = (options.nickname || '朋友').trim().slice(0, 24) || '朋友';
  const siteName = (options.siteName || "Leighton's Christmas Tree").trim();

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('当前浏览器不支持生成纪念卡。');

  const dateKey = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const rng = mulberry32(hashString(`${options.type}|${nickname}|${dateKey}`));

  // ---------- 背景 ----------
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const glowTop = ctx.createRadialGradient(CARD_W / 2, 460, 30, CARD_W / 2, 460, 660);
  glowTop.addColorStop(0, hexToRgba(theme.glow, 0.42));
  glowTop.addColorStop(0.55, hexToRgba(theme.glow, 0.12));
  glowTop.addColorStop(1, hexToRgba(theme.glow, 0));
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const glowCorner = ctx.createRadialGradient(CARD_W * 0.86, CARD_H * 0.9, 20, CARD_W * 0.86, CARD_H * 0.9, 560);
  glowCorner.addColorStop(0, hexToRgba(theme.accent, 0.18));
  glowCorner.addColorStop(1, hexToRgba(theme.accent, 0));
  ctx.fillStyle = glowCorner;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // 背景里的手绘圣诞树（与网站主视觉同一颗树，淡淡的作为底纹）
  const treeImg = await loadImage('/hand-tree.webp');
  if (treeImg && treeImg.naturalWidth > 0) {
    const treeH = 1060;
    const treeW = (treeH * treeImg.naturalWidth) / treeImg.naturalHeight;
    const tx = (CARD_W - treeW) / 2;
    const ty = 150;
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.drawImage(treeImg, tx, ty, treeW, treeH);
    ctx.restore();
  }

  // 文字区域加一层柔和暗角，保证在圣诞树底纹上依然清晰
  const veil = ctx.createLinearGradient(0, 760, 0, CARD_H - 60);
  veil.addColorStop(0, 'rgba(4, 8, 16, 0)');
  veil.addColorStop(0.4, 'rgba(4, 8, 16, 0.36)');
  veil.addColorStop(1, 'rgba(4, 8, 16, 0.46)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 760, CARD_W, CARD_H - 820);

  // 星光纹理：细密星屑 + 四角星光
  for (let i = 0; i < 280; i += 1) {
    const x = rng() * CARD_W;
    const y = rng() * CARD_H;
    const r = 0.8 + rng() * 2.4;
    const alpha = 0.14 + rng() * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(rng() > 0.35 ? theme.stars : theme.accent, alpha);
    ctx.fill();
  }
  for (let i = 0; i < 16; i += 1) {
    const x = 90 + rng() * (CARD_W - 180);
    const y = 110 + rng() * (CARD_H - 220);
    const radius = 7 + rng() * 12;
    ctx.save();
    ctx.globalAlpha = 0.35 + rng() * 0.45;
    drawSparkle(ctx, x, y, radius, theme.stars);
    ctx.restore();
  }

  // ---------- 金箔边框 ----------
  const pad = 46;
  ctx.save();
  ctx.lineWidth = 14;
  ctx.strokeStyle = goldGradient(ctx, pad, pad, CARD_W - pad, CARD_H - pad);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, pad, pad, CARD_W - pad * 2, CARD_H - pad * 2, 58);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.55);
  roundRectPath(ctx, pad + 26, pad + 26, CARD_W - (pad + 26) * 2, CARD_H - (pad + 26) * 2, 40);
  ctx.stroke();
  ctx.restore();

  // 金箔反光（斜向光带）
  ctx.save();
  roundRectPath(ctx, pad + 26, pad + 26, CARD_W - (pad + 26) * 2, CARD_H - (pad + 26) * 2, 40);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, CARD_W, CARD_H * 0.72);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  sheen.addColorStop(0.3, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.62, 'rgba(255, 236, 180, 0.07)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  // 金箔细碎颗粒
  for (let i = 0; i < 70; i += 1) {
    const x = rng() * CARD_W;
    const y = rng() * CARD_H;
    const r = 0.8 + rng() * 1.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba('#ffe9a8', 0.08 + rng() * 0.16);
    ctx.fill();
  }
  ctx.restore();

  // 四角星饰
  const corner = pad + 80;
  const corners: [number, number, number][] = [
    [corner, corner, 22],
    [CARD_W - corner, corner, 18],
    [corner, CARD_H - corner, 18],
    [CARD_W - corner, CARD_H - corner, 22],
  ];
  corners.forEach(([x, y, r]) => {
    drawSparkle(ctx, x, y, r, goldGradient(ctx, x - r, y - r, x + r, y + r));
  });

  // ---------- 顶部标题 ----------
  const year = date.getFullYear();
  ctx.font = `600 26px ${FONT_EN}`;
  ctx.fillStyle = goldGradient(ctx, 200, 0, CARD_W - 200, 0);
  drawSpacedText(ctx, `CHRISTMAS MEMORY · ${year}`, CARD_W / 2, 154, 9);

  ctx.strokeStyle = hexToRgba(theme.accent, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CARD_W / 2 - 210, 188);
  ctx.lineTo(CARD_W / 2 - 26, 188);
  ctx.moveTo(CARD_W / 2 + 26, 188);
  ctx.lineTo(CARD_W / 2 + 210, 188);
  ctx.stroke();
  drawSparkle(ctx, CARD_W / 2, 188, 12, hexToRgba(theme.accent, 0.9));

  // ---------- 中央奖章：挂饰 / 图片 ----------
  const cx = CARD_W / 2;
  const cy = 492;
  const radius = 232;

  const halo = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 1.9);
  halo.addColorStop(0, hexToRgba(theme.glow, 0.38));
  halo.addColorStop(0.55, hexToRgba(theme.glow, 0.1));
  halo.addColorStop(1, hexToRgba(theme.glow, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(cx - 60, cy - 80, 20, cx, cy, radius);
  disc.addColorStop(0, hexToRgba(theme.glow, 0.24));
  disc.addColorStop(1, 'rgba(4, 10, 20, 0.55)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.lineWidth = 16;
  ctx.strokeStyle = goldGradient(ctx, cx - radius, cy - radius, cx + radius, cy + radius);
  ctx.shadowColor = 'rgba(255, 220, 140, 0.35)';
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.lineWidth = 3;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.6);
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 22, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 28; i += 1) {
    const angle = (i / 28) * Math.PI * 2;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    ctx.beginPath();
    ctx.arc(px, py, i % 2 === 0 ? 3.2 : 2, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 249, 227, 0.9)' : hexToRgba(theme.accent, 0.6);
    ctx.fill();
  }

  const photoImg = options.photoUrl ? await loadImage(options.photoUrl) : null;

  if (photoImg && photoImg.naturalWidth > 0) {
    // 上传的照片：直接铺满奖章内圈（圆形裁切），不使用拍立得相框图案
    const clipR = radius - 30;
    const size = clipR * 2;
    const cover = Math.max(size / photoImg.naturalWidth, size / photoImg.naturalHeight);
    const dw = photoImg.naturalWidth * cover;
    const dh = photoImg.naturalHeight * cover;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, clipR, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(photoImg, cx - dw / 2, cy - dh / 2, dw, dh);

    // 玻璃光泽 + 内圈暗角，像嵌在金托里的纪念章
    const sheen = ctx.createLinearGradient(cx - clipR, cy - clipR, cx + clipR * 0.4, cy + clipR * 0.7);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.05)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - clipR, cy - clipR, clipR * 2, clipR * 2);

    const vignette = ctx.createRadialGradient(cx, cy, clipR * 0.55, cx, cy, clipR);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
    ctx.fillStyle = vignette;
    ctx.fillRect(cx - clipR, cy - clipR, clipR * 2, clipR * 2);
    ctx.restore();

    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = goldGradient(ctx, cx - clipR, cy - clipR, cx + clipR, cy + clipR);
    ctx.beginPath();
    ctx.arc(cx, cy, clipR - 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    const ornamentImg = await loadSvgImage(options.ornamentSvg);
    try {
      const { w: ow, h: oh } = parseSvgSize(options.ornamentSvg);
      const maxW = radius * 1.3;
      const maxH = radius * 1.44;
      const scale = Math.min(maxW / ow, maxH / oh);
      const dw = ow * scale;
      const dh = oh * scale;
      const dx = cx - dw / 2;
      const dy = cy - dh / 2 + 6;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 16;
      ctx.drawImage(ornamentImg, dx, dy, dw, dh);
      ctx.restore();
    } finally {
      URL.revokeObjectURL(ornamentImg.src);
    }
  }

  // ---------- 挂饰名称 + 专属称号 ----------
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (theme.label) {
    ctx.font = `400 30px ${FONT_ZH}`;
    ctx.fillStyle = hexToRgba(theme.accent, 0.85);
    drawSpacedText(ctx, theme.label, CARD_W / 2, 808, 8);
  }

  let titleSize = 78;
  ctx.font = `700 ${titleSize}px ${FONT_ZH}`;
  while (titleSize > 48 && ctx.measureText(theme.title).width > CARD_W - 220) {
    titleSize -= 2;
    ctx.font = `700 ${titleSize}px ${FONT_ZH}`;
  }
  ctx.save();
  ctx.shadowColor = hexToRgba(theme.glow, 0.55);
  ctx.shadowBlur = 34;
  ctx.fillStyle = goldGradient(ctx, CARD_W / 2 - 280, 0, CARD_W / 2 + 280, 0);
  ctx.fillText(theme.title, CARD_W / 2, 886);
  ctx.restore();

  ctx.strokeStyle = hexToRgba(theme.accent, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CARD_W / 2 - 150, 924);
  ctx.lineTo(CARD_W / 2 - 22, 924);
  ctx.moveTo(CARD_W / 2 + 22, 924);
  ctx.lineTo(CARD_W / 2 + 150, 924);
  ctx.stroke();
  drawSparkle(ctx, CARD_W / 2, 924, 10, hexToRgba(theme.accent, 0.85));

  // ---------- 专属祝福语 ----------
  ctx.font = `400 34px ${FONT_ZH}`;
  ctx.fillStyle = 'rgba(245, 236, 217, 0.94)';
  const blessText = `「${theme.blessing}」`;
  const lines = wrapLines(ctx, blessText, 820);
  const lineHeight = 56;
  const blessTop = 998;
  lines.forEach((line, i) => {
    ctx.fillText(line, CARD_W / 2, blessTop + i * lineHeight);
  });

  // ---------- 受赠人昵称铭牌 ----------
  const pillH = 62;
  const pillY = 1100;
  const recipientLabel = '致';
  const recipientText = `· ${nickname}`;
  ctx.font = `400 26px ${FONT_ZH}`;
  const recipientLabelW = ctx.measureText(recipientLabel).width;
  ctx.font = `600 34px ${FONT_ZH}`;
  const recipientNameW = ctx.measureText(recipientText).width;
  const recipientInnerW = recipientLabelW + 12 + recipientNameW;
  const pillW = Math.min(660, Math.max(340, recipientInnerW + 150));
  const pillX = CARD_W / 2 - pillW / 2;

  ctx.save();
  roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.55);
  ctx.stroke();
  ctx.restore();

  const textStartX = CARD_W / 2 - recipientInnerW / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `400 26px ${FONT_ZH}`;
  ctx.fillStyle = hexToRgba(theme.accent, 0.7);
  ctx.fillText(recipientLabel, textStartX, pillY + pillH / 2 + 1);
  ctx.font = `600 34px ${FONT_ZH}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(recipientText, textStartX + recipientLabelW + 12, pillY + pillH / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  drawSparkle(ctx, pillX + 44, pillY + pillH / 2, 11, goldGradient(ctx, pillX + 26, pillY + 20, pillX + 62, pillY + 46));
  drawSparkle(ctx, pillX + pillW - 44, pillY + pillH / 2, 11, goldGradient(ctx, pillX + pillW - 62, pillY + 20, pillX + pillW - 26, pillY + 46));

  // ---------- 赠礼人（固定为圣诞树的主人 Mr.leighton） ----------
  const giverY = 1218;
  ctx.font = `400 26px ${FONT_ZH}`;
  const giverLabel = '赠礼人';
  const giverLabelW = ctx.measureText(giverLabel).width;
  ctx.font = `italic 600 34px ${FONT_EN}`;
  const giverName = `· ${GIVER_NAME}`;
  const giverNameW = ctx.measureText(giverName).width;
  const giverTotal = giverLabelW + 12 + giverNameW;
  const giverX = CARD_W / 2 - giverTotal / 2;
  ctx.textAlign = 'left';
  ctx.font = `400 26px ${FONT_ZH}`;
  ctx.fillStyle = hexToRgba(theme.accent, 0.72);
  ctx.fillText(giverLabel, giverX, giverY);
  ctx.font = `italic 600 34px ${FONT_EN}`;
  ctx.fillStyle = goldGradient(ctx, CARD_W / 2 - 200, 0, CARD_W / 2 + 200, 0);
  ctx.fillText(giverName, giverX + giverLabelW + 12, giverY);
  ctx.textAlign = 'center';

  // ---------- 赠送日期 ----------
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  ctx.font = `600 28px ${FONT_EN}`;
  ctx.fillStyle = goldGradient(ctx, CARD_W / 2 - 200, 0, CARD_W / 2 + 200, 0);
  drawSpacedText(ctx, `${year}.${month}.${day}`, CARD_W / 2, 1268, 7);

  // ---------- 页脚 ----------
  ctx.strokeStyle = hexToRgba(theme.accent, 0.35);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(CARD_W / 2 - 130, CARD_H - 136);
  ctx.lineTo(CARD_W / 2 - 16, CARD_H - 136);
  ctx.moveTo(CARD_W / 2 + 16, CARD_H - 136);
  ctx.lineTo(CARD_W / 2 + 130, CARD_H - 136);
  ctx.stroke();
  drawSparkle(ctx, CARD_W / 2, CARD_H - 136, 8, hexToRgba(theme.accent, 0.75));

  ctx.font = `italic 400 25px ${FONT_EN}`;
  ctx.fillStyle = 'rgba(245, 236, 217, 0.55)';
  ctx.fillText(siteName, CARD_W / 2, CARD_H - 96);

  return canvas.toDataURL('image/png');
}
