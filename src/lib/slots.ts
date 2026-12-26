import { HAND_SLOT_GEOMETRY, HAND_TREE_TIERS, getHandSlotGeometry } from './handTree';

/**
 * 挂饰位置：与用户提供的手绘圣诞树笔触对齐。
 * 坐标以舞台（640 × 800）的百分比返回，挂饰本体从该点自然垂下。
 * 前 27 个位置是手工排布的精选位；再往后用低差异序列继续生成悬挂点，序号可以不断增大。
 * 真正显示时由 layoutOrnaments 统一排布：优先落在自己的悬挂点，被占了就找最近的空位，
 * 必要时整体缩小一点，保证每枚挂饰都看得见、尽量互不遮挡。
 */
export interface SlotPosition {
  /** 相对于舞台宽度的百分比 */
  x: number;
  /** 相对于舞台高度的百分比 */
  y: number;
  /** 所在笔触层级（0 = 最上层红色，5 = 最底层蓝色） */
  tier: number;
  /** 轻微的摆动相位，避免所有挂饰同步摆动 */
  phase: number;
}

const TREE_W = 640;
const TREE_H = 800;
export const MAX_SLOT_INDEX = 999999;

function toSlotPosition(geometry: {
  x: number;
  y: number;
  tier: number;
  phase: number;
}): SlotPosition {
  return {
    x: (geometry.x / TREE_W) * 100,
    y: (geometry.y / TREE_H) * 100,
    tier: geometry.tier,
    phase: geometry.phase,
  };
}

/** 手工排布的精选位置（共 27 个） */
export const SLOT_POSITIONS: SlotPosition[] = HAND_SLOT_GEOMETRY.map(toSlotPosition);

/** 精选位置数量（不代表上限：后续位置会按需自动生成） */
export const SLOT_COUNT = SLOT_POSITIONS.length;

export const TREE_VIEWBOX = { width: TREE_W, height: TREE_H };

/** 获取任意序号的位置，序号可以不断增大 */
export function getSlotPosition(index: number): SlotPosition {
  if (index >= 0 && index < SLOT_POSITIONS.length) return SLOT_POSITIONS[index];
  return toSlotPosition(getHandSlotGeometry(index));
}

/* ==========================================================================
   挂饰排布：让每一枚挂饰都看得见、尽量互不遮挡
   ========================================================================== */

export interface StageBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** 挂饰落点在舞台上的百分比坐标 */
export interface OrnamentSpot {
  x: number;
  y: number;
}

export interface OrnamentLayoutItem {
  slot: number;
  /** photo / drawing 是大号挂饰（拍立得与手绘） */
  large: boolean;
}

export interface OrnamentLayoutResult {
  /** 挂饰整体缩放：挂饰越多越小，用来换取更少的遮挡 */
  scale: number;
  /** 序号 → 舞台百分比坐标 */
  positions: Map<number, OrnamentSpot>;
}

/** 挂饰占位尺寸（未缩放），与 CSS 里的 8.6% / 12.4% 宽度、以及照片 100:118 的比例保持一致 */
const SMALL_BOX = { w: TREE_W * 0.086, h: TREE_W * 0.086 * 1.25 };
const LARGE_BOX = { w: TREE_W * 0.124, h: TREE_W * 0.124 * 1.18 };
/** 挂饰顶部是一截细吊绳，算遮挡时忽略上面这一段 */
const STRING_INSET = 0.26;
/** 挂饰最低只垂到这里，下面留给雪地上的礼物盒与信箱 */
const MAX_BOTTOM = TREE_H * 0.88;
/** 两个占位之间至少留出的空隙 */
const BOX_GAP = 2;

/**
 * 尝试顺序：先要求完全不遮挡（容许逐渐缩小），实在放不下时再放宽到轻微重叠。
 * 这样稀疏时保持原尺寸、完全不挡；挂饰很多时自动缩小，仍然尽量不互相遮挡。
 */
const ATTEMPTS: { scale: number; tolerance: number }[] = [
  ...[1, 0.94, 0.88, 0.82, 0.76, 0.72, 0.68, 0.64, 0.6, 0.56, 0.52, 0.48].map((scale) => ({
    scale,
    tolerance: 0,
  })),
  { scale: 0.76, tolerance: 0.1 },
  { scale: 0.68, tolerance: 0.14 },
  { scale: 0.6, tolerance: 0.18 },
  { scale: 0.54, tolerance: 0.24 },
  { scale: 0.5, tolerance: 1 },
];

/** 礼物盒在树底雪地上的位置（百分比坐标；y 为盒子底部锚点），放在树干两侧，不挡挂饰 */
export const GIFT_POSITIONS: { x: number; y: number; rotate: number; scale: number }[] = [
  { x: 19.5, y: 94, rotate: -6, scale: 0.82 },
  { x: 30.5, y: 97.5, rotate: 4, scale: 0.78 },
  { x: 69.5, y: 97.5, rotate: -4, scale: 0.78 },
  { x: 80.5, y: 94, rotate: 6, scale: 0.82 },
];

/** 红色信箱在树底的位置（百分比坐标；y 为信箱柱子的底部锚点） */
export const MAILBOX_POSITION = { x: 8.5, y: 91 };

/** 礼物盒 / 信箱的占位尺寸（未缩放），对应 CSS 的 12.6% / 10.6% 宽度 */
const GIFT_BOX_SIZE = TREE_W * 0.126;
const MAILBOX_SIZE = { w: TREE_W * 0.106, h: TREE_W * 0.106 * 1.5 };

/** 礼物盒与信箱在舞台上的占位，挂饰排布时会主动让开 */
export function getStageObstacles(): StageBox[] {
  const boxes: StageBox[] = [];
  for (const gift of GIFT_POSITIONS) {
    const size = GIFT_BOX_SIZE * gift.scale;
    const cx = (gift.x / 100) * TREE_W;
    const bottom = (gift.y / 100) * TREE_H;
    boxes.push({ x0: cx - size / 2, x1: cx + size / 2, y0: bottom - size, y1: bottom });
  }
  const mw = MAILBOX_SIZE.w;
  const mh = MAILBOX_SIZE.h;
  const mx = (MAILBOX_POSITION.x / 100) * TREE_W;
  const my = (MAILBOX_POSITION.y / 100) * TREE_H;
  boxes.push({ x0: mx - mw / 2, x1: mx + mw / 2, y0: my - mh, y1: my });
  return boxes;
}

/** 可落点的候选位置（舞台像素坐标，是挂饰顶部中点） */
const CANDIDATES: { x: number; y: number }[] = (() => {
  const list: { x: number; y: number }[] = [];
  const seen = new Set<string>();
  const push = (x: number, y: number) => {
    const key = `${Math.round(x * 2)}:${Math.round(y * 2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    list.push({ x, y });
  };
  // 1) 精选位：前 27 号挂饰会精确落在原设计的悬挂点
  HAND_SLOT_GEOMETRY.forEach((g) => push(g.x, g.y));
  // 2) 旧数据里 27 号以后的悬挂点：已挂上的挂饰尽量保持原位
  for (let i = SLOT_COUNT; i < SLOT_COUNT + 260; i += 1) {
    const g = getHandSlotGeometry(i);
    push(g.x, g.y);
  }
  // 3) 密集网格：挂饰变多时按就近原则找空位
  const step = 12;
  for (const tier of HAND_TREE_TIERS) {
    const left = tier.left + 22;
    const right = tier.right - 22;
    const yLimit = Math.min(tier.bottom + 120, MAX_BOTTOM - SMALL_BOX.h);
    for (let y = tier.top + 12; y <= yLimit; y += step) {
      for (let x = left; x <= right + 0.01; x += step) push(x, y);
    }
  }
  return list;
})();

const candidateOrderCache = new Map<string, number[]>();

/** 候选点按「离自己的悬挂点有多近」排好序（同一悬挂点只算一次） */
function candidateOrder(nx: number, ny: number): number[] {
  const key = `${Math.round(nx * 2)}:${Math.round(ny * 2)}`;
  const cached = candidateOrderCache.get(key);
  if (cached) return cached;
  const scored = CANDIDATES.map((candidate, index) => ({
    index,
    score: Math.abs(candidate.x - nx) + Math.abs(candidate.y - ny) * 1.3,
  }));
  scored.sort((a, b) => a.score - b.score);
  const order = scored.map((item) => item.index);
  if (candidateOrderCache.size > 600) candidateOrderCache.clear();
  candidateOrderCache.set(key, order);
  return order;
}

interface PlacedSpot {
  /** 挂饰顶部中点的舞台像素坐标 */
  x: number;
  y: number;
  box: StageBox;
}

function boxesOverlap(a: StageBox, b: StageBox): boolean {
  return !(
    a.x1 + BOX_GAP <= b.x0 ||
    b.x1 + BOX_GAP <= a.x0 ||
    a.y1 + BOX_GAP <= b.y0 ||
    b.y1 + BOX_GAP <= a.y0
  );
}

function overlapRatio(a: StageBox, b: StageBox, area: number): number {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / area;
}

/** 以 nominal 为起点，在候选点里找离它最近、又不压到别人的空位 */
function findSpot(
  nominal: { x: number; y: number },
  boxSize: { w: number; h: number },
  scale: number,
  tolerance: number,
  placed: PlacedSpot[],
  obstacles: StageBox[],
): PlacedSpot | null {
  const w = boxSize.w * scale;
  const h = boxSize.h * scale;
  const area = Math.max(1, w * h * (1 - STRING_INSET));
  const order = candidateOrder(nominal.x, nominal.y);
  let fallback: PlacedSpot | null = null;
  for (let k = 0; k < order.length; k += 1) {
    const candidate = CANDIDATES[order[k]];
    const box: StageBox = {
      x0: candidate.x - w / 2,
      x1: candidate.x + w / 2,
      y0: candidate.y + h * STRING_INSET,
      y1: candidate.y + h,
    };
    if (box.x0 < 2 || box.x1 > TREE_W - 2 || box.y1 > MAX_BOTTOM || box.y0 < 110) continue;
    let blocked = false;
    for (let i = 0; i < obstacles.length; i += 1) {
      if (boxesOverlap(box, obstacles[i])) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    let worst = 0;
    for (let i = 0; i < placed.length; i += 1) {
      const other = placed[i].box;
      if (!boxesOverlap(box, other)) continue;
      if (tolerance <= 0) {
        worst = 1;
        break;
      }
      worst = Math.max(worst, overlapRatio(box, other, area));
      if (worst > tolerance) break;
    }
    if (worst > tolerance) continue;
    if (worst === 0) return { x: candidate.x, y: candidate.y, box };
    if (!fallback) fallback = { x: candidate.x, y: candidate.y, box };
  }
  return fallback;
}

function uniqueBySlot(items: OrnamentLayoutItem[]): OrnamentLayoutItem[] {
  const seen = new Set<number>();
  const list: OrnamentLayoutItem[] = [];
  for (const item of items) {
    if (seen.has(item.slot)) continue;
    seen.add(item.slot);
    list.push(item);
  }
  return list;
}

function ornamentsPlacement(
  items: OrnamentLayoutItem[],
  scale: number,
  tolerance: number,
): Map<number, PlacedSpot> | null {
  const obstacles = getStageObstacles();
  const placed: PlacedSpot[] = [];
  const result = new Map<number, PlacedSpot>();
  const sorted = [...items].sort((a, b) => a.slot - b.slot);
  for (const item of sorted) {
    const pos = getSlotPosition(item.slot);
    const nominal = { x: (pos.x / 100) * TREE_W, y: (pos.y / 100) * TREE_H };
    const spot = findSpot(
      nominal,
      item.large ? LARGE_BOX : SMALL_BOX,
      scale,
      tolerance,
      placed,
      obstacles,
    );
    if (!spot) return null;
    placed.push(spot);
    result.set(item.slot, spot);
  }
  return result;
}

function toLayoutResult(placement: Map<number, PlacedSpot>, scale: number): OrnamentLayoutResult {
  const positions = new Map<number, OrnamentSpot>();
  placement.forEach((spot, slot) => {
    positions.set(slot, { x: (spot.x / TREE_W) * 100, y: (spot.y / TREE_H) * 100 });
  });
  return { scale, positions };
}

function nominalOf(slot: number): { x: number; y: number } {
  const pos = getSlotPosition(slot);
  return { x: (pos.x / 100) * TREE_W, y: (pos.y / 100) * TREE_H };
}

/**
 * 提前规划：当前这一批挂饰排好之后，还要能再放下一枚大号挂饰。
 * 满足这一条才接受这个排布方案，于是任何时刻新挂饰都有位置，而不用挤掉别人。
 */
function hasRoomForNext(
  placed: PlacedSpot[],
  lastSlot: number,
  scale: number,
  tolerance: number,
  obstacles: StageBox[],
): boolean {
  return (
    findSpot(nominalOf(lastSlot + 1), LARGE_BOX, scale, tolerance, placed, obstacles) !== null
  );
}

/**
 * 排布所有挂饰：每枚挂饰优先放在自己的悬挂点，被占了就找最近的空位；
 * 实在放不下时整体缩小一点再试，目标是每一枚挂饰都完整可见、互不遮挡，
 * 并且始终给「下一枚挂饰」留好位置。
 */
export function layoutOrnaments(items: OrnamentLayoutItem[]): OrnamentLayoutResult {
  const unique = uniqueBySlot(items);
  const positions = new Map<number, OrnamentSpot>();
  if (unique.length === 0) return { scale: 1, positions };
  const obstacles = getStageObstacles();
  const maxSlot = unique.reduce((max, item) => Math.max(max, item.slot), -1);

  // 第一轮：互不遮挡 + 给下一枚大号挂饰留好位置（提前规划）
  for (const attempt of ATTEMPTS) {
    const placement = ornamentsPlacement(unique, attempt.scale, attempt.tolerance);
    if (!placement) continue;
    const placed = Array.from(placement.values());
    if (!hasRoomForNext(placed, maxSlot, attempt.scale, attempt.tolerance, obstacles)) continue;
    return toLayoutResult(placement, attempt.scale);
  }
  // 第二轮：实在挤不下时，至少保证当前每一枚都排得开、看得见
  for (const attempt of ATTEMPTS) {
    const placement = ornamentsPlacement(unique, attempt.scale, attempt.tolerance);
    if (placement) return toLayoutResult(placement, attempt.scale);
  }
  // 理论上不会走到这里（最后一个尝试容许任何重叠）；万一发生就按各自的悬挂点摆放
  for (const item of unique) {
    const pos = getSlotPosition(item.slot);
    positions.set(item.slot, { x: pos.x, y: pos.y });
  }
  return { scale: 0.5, positions };
}

export interface OrnamentFreeSpot {
  slot: number;
  x: number;
  y: number;
}

/**
 * 新增挂饰时的候选空位。返回的每个序号都能在真实排布里落在展示的那个位置：
 * 对同一个方案（缩放 / 容差）逐个试挂，取「挂上之后仍然给下一枚大号挂饰留了位置」的点，
 * 因此选了任意一个光点，加入后全场依旧互不遮挡，也不会把已有挂饰挤走。
 */
export function getFreeSpotPreviews(
  items: OrnamentLayoutItem[],
  newLarge: boolean,
  limit = 14,
): OrnamentFreeSpot[] {
  const unique = uniqueBySlot(items);
  if (limit <= 0) return [];
  const maxSlot = unique.reduce((max, item) => Math.max(max, item.slot), -1);
  const obstacles = getStageObstacles();
  const box = newLarge ? LARGE_BOX : SMALL_BOX;

  // 先找同时满足「挂得下 + 还能再挂一枚」的方案；都没有时退一步只看「挂得下」
  for (const requireReserve of [true, false]) {
    for (const attempt of ATTEMPTS) {
      const base = ornamentsPlacement(unique, attempt.scale, attempt.tolerance);
      if (!base) continue;
      const basePlaced = Array.from(base.values());
      const spots: OrnamentFreeSpot[] = [];
      const taken: { x: number; y: number }[] = [];
      for (let k = 1; k <= limit * 3 && spots.length < limit; k += 1) {
        const slot = maxSlot + k;
        const spot = findSpot(
          nominalOf(slot),
          box,
          attempt.scale,
          attempt.tolerance,
          basePlaced,
          obstacles,
        );
        if (!spot) continue;
        if (
          requireReserve &&
          !hasRoomForNext([...basePlaced, spot], slot, attempt.scale, attempt.tolerance, obstacles)
        ) {
          continue;
        }
        // 光点之间别挤在一起
        if (taken.some((t) => Math.hypot(t.x - spot.x, t.y - spot.y) < 26)) continue;
        taken.push({ x: spot.x, y: spot.y });
        spots.push({ slot, x: (spot.x / TREE_W) * 100, y: (spot.y / TREE_H) * 100 });
      }
      if (spots.length > 0) return spots;
    }
  }
  return [];
}
