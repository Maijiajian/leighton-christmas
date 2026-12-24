import { HAND_SLOT_GEOMETRY, getHandSlotGeometry } from './handTree';

/**
 * 挂饰位置：与用户提供的手绘圣诞树笔触对齐。
 * 坐标以舞台（640 × 800）的百分比返回，挂饰本体从该点自然垂下。
 * 位置列表可以不断延伸：超过精选空位后会持续生成新的悬挂点。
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

/**
 * 收集当前可展示的空位序号：从 0 开始跳过已占用的位置，并保证展示出来的光点之间
 * 保持足够间距（避免光点互相遮挡、点不到）。
 * 因为位置生成器没有上限，所以只要 limit 大于 0，就总能找到新的空位。
 */
export function getAvailableSlotIndexes(
  occupied: Set<number>,
  limit = 38,
  priorityIndex: number | null = null,
  minDistance = 48,
): number[] {
  const result: number[] = [];
  if (limit <= 0) return result;
  const chosen: { x: number; y: number }[] = [];
  const stagePoint = (index: number) => {
    const pos = getSlotPosition(index);
    return { x: (pos.x / 100) * TREE_W, y: (pos.y / 100) * TREE_H };
  };
  const tooClose = (pt: { x: number; y: number }): boolean => {
    for (const c of chosen) {
      const dx = pt.x - c.x;
      const dy = pt.y - c.y;
      if (dx * dx + dy * dy < minDistance * minDistance) return true;
    }
    return false;
  };

  if (
    priorityIndex !== null &&
    Number.isInteger(priorityIndex) &&
    priorityIndex >= 0 &&
    priorityIndex <= MAX_SLOT_INDEX &&
    !occupied.has(priorityIndex)
  ) {
    chosen.push(stagePoint(priorityIndex));
    result.push(priorityIndex);
  }

  const maxScan = Math.min(MAX_SLOT_INDEX, Math.max(800, occupied.size * 6 + 400));
  for (let index = 0; index <= maxScan && result.length < limit; index += 1) {
    if (occupied.has(index)) continue;
    if (priorityIndex !== null && index === priorityIndex) continue;
    const pt = stagePoint(index);
    if (tooClose(pt)) continue;
    chosen.push(pt);
    result.push(index);
  }
  return result;
}

/** 礼物盒在树底雪地上的位置（百分比坐标，对应舞台；y 为盒子底部锚点） */
export const GIFT_POSITIONS: { x: number; y: number; rotate: number; scale: number }[] = [
  { x: 24, y: 90, rotate: -4, scale: 1 },
  { x: 36, y: 93.5, rotate: 3, scale: 0.86 },
  { x: 64, y: 93.5, rotate: -2, scale: 0.92 },
  { x: 76, y: 90, rotate: 5, scale: 1.05 },
];

/** 红色信箱在树底的位置（百分比坐标；y 为信箱柱子的底部锚点） */
export const MAILBOX_POSITION = { x: 9.5, y: 92 };
