/**
 * 手绘圣诞树（用户提供的「圣诞树图片.jpg」）在舞台坐标系（640 × 800）中的几何数据。
 * 素材由 scripts/process_tree_image.py 生成：public/hand-tree.webp（960 × 1200，透明背景）。
 * 下面所有坐标与生成脚本中的映射参数保持一致：
 *   舞台 x = 320 + (原图 x - 241) * 1.38
 *   舞台 y = 36  + (原图 y - 9)   * 1.38
 */

export interface HandTier {
  key: string;
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** 从原图采样得到的笔触主色，用于选位小树与界面点缀 */
  color: string;
}

export const HAND_TREE_IMAGE = '/hand-tree.webp';

export const HAND_TREE_TIERS: HandTier[] = [
  { key: 'red', top: 121.6, bottom: 160.2, left: 286.9, right: 368.3, color: '#e75f30' },
  { key: 'orange', top: 186.4, bottom: 232.0, left: 233.1, right: 411.1, color: '#ee933b' },
  { key: 'amber', top: 258.2, bottom: 303.7, left: 193.0, right: 445.6, color: '#f8d44c' },
  { key: 'yellow', top: 332.7, bottom: 387.9, left: 150.3, right: 484.2, color: '#fdf453' },
  { key: 'green', top: 429.3, bottom: 492.8, left: 97.8, right: 538.0, color: '#439032' },
  { key: 'blue', top: 527.3, bottom: 605.9, left: 52.3, right: 579.4, color: '#284ba2' },
];

export const HAND_HEART = { cx: 322.8, cy: 61.5 };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 每一层笔触上叠加的暖色小灯珠 */
export const HAND_LIGHT_BULBS: { x: number; y: number; delay: number }[] = (() => {
  const counts = [3, 4, 6, 8, 9, 11];
  const bulbs: { x: number; y: number; delay: number }[] = [];
  HAND_TREE_TIERS.forEach((tier, tierIndex) => {
    const n = counts[tierIndex];
    for (let j = 0; j < n; j += 1) {
      const f = n === 1 ? 0.5 : 0.08 + (0.84 * j) / (n - 1);
      const x =
        tier.left +
        (tier.right - tier.left) * f +
        (((j * 13 + tierIndex * 7) % 5) - 2) * 1.1;
      const y =
        tier.top +
        (tier.bottom - tier.top) * (0.34 + (j % 2) * 0.3) +
        (((j * 5 + tierIndex) % 5) - 2) * 1.1;
      bulbs.push({ x, y, delay: (tierIndex * 0.5 + j * 0.31) % 4.2 });
    }
  });
  return bulbs;
})();

const MAX_WISH_LIGHTS = 72;

/** 随着公开祝福增加而亮起的心愿灯坐标（分布在彩色笔触内部） */
export const HAND_WISH_SPOTS: { x: number; y: number }[] = (() => {
  const rand = mulberry32(20261225);
  const weights = HAND_TREE_TIERS.map((tier) => tier.right - tier.left);
  const total = weights.reduce((sum, w) => sum + w, 0);
  const spots: { x: number; y: number }[] = [];
  for (let i = 0; i < MAX_WISH_LIGHTS; i += 1) {
    let pick = rand() * total;
    let tierIndex = 0;
    for (let t = 0; t < weights.length; t += 1) {
      pick -= weights[t];
      if (pick <= 0) {
        tierIndex = t;
        break;
      }
    }
    const tier = HAND_TREE_TIERS[tierIndex];
    spots.push({
      x: tier.left + (tier.right - tier.left) * (0.1 + rand() * 0.8),
      y: tier.top + (tier.bottom - tier.top) * (0.28 + rand() * 0.48),
    });
  }
  return spots;
})();

/** 每层笔触可悬挂挂饰的数量（树顶红层 1 个，往下逐层增加，共 27 个位置） */
export const HAND_TIER_SLOT_COUNTS = [1, 2, 3, 5, 7, 9];

export const HAND_SLOT_GEOMETRY: { x: number; y: number; tier: number; phase: number }[] = (() => {
  const slots: { x: number; y: number; tier: number; phase: number }[] = [];
  HAND_TREE_TIERS.forEach((tier, tierIndex) => {
    const count = HAND_TIER_SLOT_COUNTS[tierIndex];
    for (let i = 0; i < count; i += 1) {
      let f: number;
      if (count === 1) f = 0.5;
      else if (count === 2) f = i === 0 ? 0.22 : 0.78;
      else if (count === 3) f = [0.16, 0.5, 0.84][i];
      else f = 0.06 + (0.88 * i) / (count - 1);
      const jitterX = (((i * 13 + tierIndex * 7) % 5) - 2) * 0.9;
      const jitterY = (i * 11 + tierIndex * 5) % 9;
      slots.push({
        x: tier.left + (tier.right - tier.left) * f + jitterX,
        y: tier.bottom + jitterY - 2,
        tier: tierIndex,
        phase: ((i * 29 + tierIndex * 17) % 100) / 100,
      });
    }
  });
  return slots;
})();

const GOLDEN = 0.6180339887498949;

function fract(n: number): number {
  return n - Math.floor(n);
}

/**
 * 可无限延伸的悬挂位置生成器。
 * 前 27 个位置是手工排布的精选空位；从第 28 个位置开始，
 * 使用低差异序列在六层彩色笔触下不断生成新的悬挂点，
 * 因此挂饰再多也能继续找到位置，不会出现「树枝挂满」。
 */
export function getHandSlotGeometry(index: number): {
  x: number;
  y: number;
  tier: number;
  phase: number;
} {
  const i = Math.max(0, Math.floor(index));
  if (i < HAND_SLOT_GEOMETRY.length) return HAND_SLOT_GEOMETRY[i];

  const extra = i - HAND_SLOT_GEOMETRY.length;
  const tierIndex = extra % HAND_TREE_TIERS.length;
  const wave = Math.floor(extra / HAND_TREE_TIERS.length);
  const tier = HAND_TREE_TIERS[tierIndex];

  // 低差异序列：每新增一批挂饰，位置都会均匀铺开到整层笔触上
  const fx = fract(0.5 + (wave + 1) * GOLDEN + tierIndex * 0.173);
  const margin = 0.045;
  const x = tier.left + (tier.right - tier.left) * (margin + (1 - margin * 2) * fx);

  // 垂直方向分成多层悬挂，越往后越往下垂，最多延伸到下方 50px 左右
  const row = wave % 8;
  const sub = Math.floor(wave / 8);
  const jitter = ((i * 37) % 5) - 2;
  const y = tier.bottom + 9 + row * 5.6 + Math.min(sub, 12) * 1.8 + (jitter + 2) * 0.35;

  return {
    x,
    y,
    tier: tierIndex,
    phase: ((i * 29 + i * 7) % 100) / 100,
  };
}
