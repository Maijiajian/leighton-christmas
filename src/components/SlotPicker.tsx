import { useMemo } from 'react';
import { HAND_TREE_IMAGE } from '../lib/handTree';
import { getFreeSpotPreviews } from '../lib/slots';
import type { Ornament } from '../lib/types';

interface SlotPickerProps {
  ornaments: Ornament[];
  /** 新挂饰是不是大号（照片 / 手绘） */
  newLarge: boolean;
  selected: number | null;
  onSelect: (slot: number) => void;
}

const VISIBLE_PIN_LIMIT = 14;

export function SlotPicker({ ornaments, newLarge, selected, onSelect }: SlotPickerProps) {
  // 按真实的排布逻辑算出接下来可以挂的空位：选了哪个都不会和已有挂饰挤在一起
  const spots = useMemo(
    () =>
      getFreeSpotPreviews(
        ornaments.map((ornament) => ({
          slot: ornament.slot,
          large: ornament.type === 'photo' || ornament.type === 'drawing',
        })),
        newLarge,
        VISIBLE_PIN_LIMIT,
      ),
    [ornaments, newLarge],
  );

  return (
    <div className="slot-picker">
      <div className="slot-stage">
        <img className="picker-tree-art" src={HAND_TREE_IMAGE} alt="" draggable={false} />
        {spots.map((spot) => {
          const isSelected = selected === spot.slot;
          return (
            <button
              key={spot.slot}
              type="button"
              className={`slot-pin${isSelected ? ' is-selected' : ''}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              onClick={() => onSelect(spot.slot)}
              aria-label={`选择第 ${spot.slot + 1} 个悬挂位置`}
              aria-pressed={isSelected}
            >
              <span className="slot-dot" aria-hidden="true" />
              {isSelected ? (
                <span className="slot-check" aria-hidden="true">
                  ✓
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="slot-hint">
        {selected === null
          ? '点击树上的金色光点选择空位 · 光点都是当前不会被挡住的空位置'
          : '已选好位置，点击其他金色光点可以更换 · 光点都是当前不会被挡住的空位置'}
      </p>
    </div>
  );
}
