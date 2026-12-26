"""
把用户提供的手绘圣诞树图片处理成可直接叠加在夜空舞台上的透明 PNG。

用法（Windows PowerShell）：
    python scripts/process_tree_image.py

默认读取项目根目录的 `圣诞树图片.jpg`，输出 `public/hand-tree.webp`（960x1200，对应舞台 640x800 的 1.5 倍高清图；WebP 比 PNG 小约 65%）。
"""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "圣诞树图片.jpg"
OUT = ROOT / "public" / "hand-tree.webp"
PREVIEW = ROOT / "scripts" / "hand-tree-preview.jpg"

# 舞台坐标系（640 x 800），与 src/lib/slots.ts 中的舞台一致
STAGE_W, STAGE_H = 640, 800
OUT_SCALE = 1.5

# 原图中树形的定位参数（通过分析原图像素得到）
SRC_CENTER_X = 241.0
SRC_TOP_Y = 9.0  # 顶部红色爱心
SRC_CROP_BOTTOM = 491  # 裁掉 "Merry Christmas" 文字与底部棕色地面笔触

# 映射到舞台：树顶放在 y=36，整体放大 1.38 倍
TREE_TOP_STAGE = 36.0
TREE_SCALE = 1.38


def main() -> None:
    if not SRC.exists():
        raise SystemExit(f"找不到源图片：{SRC}")

    source = Image.open(SRC).convert("RGB")
    source = source.crop((0, 0, source.width, SRC_CROP_BOTTOM))
    w, h = source.size
    px = source.load()

    rgba = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out = rgba.load()

    # 根据与纯白的距离估算 alpha，并反算颜色去掉白边，使手绘笔触自然融入深色夜空
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            dist = math.sqrt((255 - r) ** 2 + (255 - g) ** 2 + (255 - b) ** 2)
            alpha = max(0.0, min(1.0, (dist - 18.0) / 225.0))
            if alpha <= 0.045:
                continue
            rr = (r - (1 - alpha) * 255.0) / alpha
            gg = (g - (1 - alpha) * 255.0) / alpha
            bb = (b - (1 - alpha) * 255.0) / alpha
            out[x, y] = (
                int(max(0, min(255, round(rr)))),
                int(max(0, min(255, round(gg)))),
                int(max(0, min(255, round(bb)))),
                int(round(alpha * 255)),
            )

    stage_w = round(STAGE_W * OUT_SCALE)
    stage_h = round(STAGE_H * OUT_SCALE)
    stage = Image.new("RGBA", (stage_w, stage_h), (0, 0, 0, 0))

    factor = TREE_SCALE * OUT_SCALE
    resized = rgba.resize((round(w * factor), round(h * factor)), Image.LANCZOS)

    dest_x = round(STAGE_W / 2 * OUT_SCALE + (0 - SRC_CENTER_X) * factor)
    dest_y = round(TREE_TOP_STAGE * OUT_SCALE + (0 - SRC_TOP_Y) * factor)

    sx = max(0, -dest_x)
    sy = max(0, -dest_y)
    dx = max(0, dest_x)
    dy = max(0, dest_y)
    cw = min(resized.width - sx, stage.width - dx)
    ch = min(resized.height - sy, stage.height - dy)
    if cw > 0 and ch > 0:
        crop = resized.crop((sx, sy, sx + cw, sy + ch))
        region = stage.crop((dx, dy, dx + cw, dy + ch))
        stage.paste(Image.alpha_composite(region, crop), (dx, dy))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    stage.save(OUT, format="WEBP", quality=86, method=6)

    preview = Image.new("RGBA", stage.size, (7, 18, 34, 255))
    preview.alpha_composite(stage)
    preview.convert("RGB").resize((480, 600), Image.LANCZOS).save(PREVIEW, quality=88)
    print(f"已生成：{OUT} ({stage.size[0]}x{stage.size[1]})")
    print(f"预览图：{PREVIEW}")


if __name__ == "__main__":
    main()
