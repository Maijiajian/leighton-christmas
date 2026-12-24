import { HAND_TREE_IMAGE } from '../lib/handTree';
import { getAvailableSlotIndexes, getSlotPosition } from '../lib/slots';

interface SlotPickerProps {
  occupied: Set<number>;
  selected: number | null;
  onSelect: (slot: number) => void;
}

const VISIBLE_PIN_LIMIT = 38;

export function SlotPicker({ occupied, selected, onSelect }: SlotPickerProps) {
  // 空位序号从 0 开始跳过已占用位置；位置生成器没有上限，可以一直容纳新挂饰。
  // 优先保留当前选中的位置，并自动与其它光点保持间距，避免光点互相遮挡。
  const freeIndexes = getAvailableSlotIndexes(occupied, VISIBLE_PIN_LIMIT, selected);

  return (
    <div className="slot-picker">
      <div className="slot-stage">
        <img className="picker-tree-art" src={HAND_TREE_IMAGE} alt="" draggable={false} />
        {freeIndexes.map((index) => {
          const pos = getSlotPosition(index);
          const isSelected = selected === index;
          return (
            <button
              key={index}
              type="button"
              className={`slot-pin${isSelected ? ' is-selected' : ''}`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onClick={() => onSelect(index)}
              aria-label={`选择第 ${index + 1} 个悬挂位置`}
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
          ? '点击树上的金色光点选择空位 · 悬挂位置会随挂饰增多不断延伸'
          : '已选好位置，点击其他金色光点可以更换 · 空位会不断延伸'}
      </p>
    </div>
  );
}
