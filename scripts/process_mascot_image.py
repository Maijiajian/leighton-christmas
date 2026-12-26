"""
把用户提供的奶龙贴图抠成透明 PNG，用在访问密码门页面上当吉祥物。

用法（Windows PowerShell）：
    python scripts/process_mascot_image.py

读取 `scripts/nailong-source.jpg`，输出 `public/nailong.webp`（约 359x560，页面上按 100px 宽显示，1.5x 以上清晰度）。
抠图方式：从画布四周向内做泛洪，把纯白底和地面灰色阴影连通的区域去掉，再腐蚀 2px 去掉白色毛边、羽化半透明边缘。
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / "nailong-source.jpg"
OUT = ROOT / "public" / "nailong.webp"
PREVIEW = ROOT / "scripts" / "nailong-preview.jpg"

OUT_HEIGHT = 560


def main() -> None:
    if not SRC.exists():
        raise SystemExit(f"找不到源图片：{SRC}")

    src = Image.open(SRC).convert("RGB")
    px = np.asarray(src).astype(np.int16)
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    mn = np.minimum(np.minimum(r, g), b)
    mx = np.maximum(np.maximum(r, g), b)
    # 白底 + 地面灰色阴影：够亮且饱和度低
    cand = (mn > 175) & ((mx - mn) < 45)

    bg = np.zeros_like(cand)
    bg[0, :] = cand[0, :]
    bg[-1, :] = cand[-1, :]
    bg[:, 0] = cand[:, 0]
    bg[:, -1] = cand[:, -1]
    while True:
        nb = np.zeros_like(bg)
        nb[1:, :] |= bg[:-1, :]
        nb[:-1, :] |= bg[1:, :]
        nb[:, 1:] |= bg[:, :-1]
        nb[:, :-1] |= bg[:, 1:]
        new = nb & cand & ~bg
        if not new.any():
            break
        bg |= new

    fg = ~bg
    # 去掉紧贴背景的一圈白色毛边
    for _ in range(2):
        er = fg.copy()
        er[1:, :] &= fg[:-1, :]
        er[:-1, :] &= fg[1:, :]
        er[:, 1:] &= fg[:, :-1]
        er[:, :-1] &= fg[:, 1:]
        fg = er

    alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    out = src.convert("RGBA")
    out.putalpha(alpha)

    bbox = alpha.getbbox()
    if bbox:
        out = out.crop(bbox)
    height = OUT_HEIGHT
    width = round(out.width * height / out.height)
    out = out.resize((width, height), Image.LANCZOS)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT, format="WEBP", quality=84, method=6)

    preview = Image.new("RGB", (width + 120, height + 120), (11, 27, 46))
    preview.paste(out, (60, 60), out)
    preview.save(PREVIEW, quality=88)
    print(f"已生成：{OUT} ({width}x{height})")
    print(f"预览图：{PREVIEW}")


if __name__ == "__main__":
    main()
