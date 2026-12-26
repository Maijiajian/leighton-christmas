"""生成社交分享封面 public/og-cover.png 与 iOS 图标 public/apple-touch-icon.png。

用法（在项目根目录执行）：
    python scripts/generate_social_assets.py

依赖：Pillow（pip install pillow）。素材来自 public/hand-tree.webp，
如果想换成别的图片，替换 public/hand-tree.webp 后重新运行即可。
"""
from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
TREE_PATH = PUBLIC / "hand-tree.webp"

FONT_SCRIPT = r"C:\Windows\Fonts\segoesc.ttf"
FONT_SERIF = r"C:\Windows\Fonts\georgia.ttf"
FONT_SERIF_BOLD = r"C:\Windows\Fonts\georgiab.ttf"
FONT_ZH = r"C:\Windows\Fonts\msyh.ttc"
FONT_EN = r"C:\Windows\Fonts\seguisb.ttf"


def font(path: str, size: int, fallback_size: int | None = None) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default(fallback_size or size)


def vertical_gradient(width: int, height: int, top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    image = Image.new("RGB", (width, height))
    draw = ImageDraw.Draw(image)
    for y in range(height):
        t = y / max(1, height - 1)
        color = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (width, y)], fill=color)
    return image


def add_glow(base: Image.Image, box: tuple[int, int, int, int], color: tuple[int, int, int, int], blur: int) -> None:
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.ellipse(box, fill=color)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(layer)


def paste_tree(base: Image.Image, height: int, left: int, top: int, glow_strength: int = 120) -> tuple[int, int, int, int]:
    tree = Image.open(TREE_PATH).convert("RGBA")
    ratio = height / tree.height
    width = round(tree.width * ratio)
    tree = tree.resize((width, height), Image.LANCZOS)

    # 暖色光晕：用树自身的轮廓做一层模糊投影
    alpha = tree.getchannel("A")
    glow_src = Image.new("RGBA", tree.size, (255, 208, 128, 0))
    glow_src.putalpha(alpha.point(lambda a: int(a * 0.55)))
    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    glow.paste(glow_src, (left, top), glow_src)
    glow = glow.filter(ImageFilter.GaussianBlur(38))
    if glow_strength < 120:
        glow.putalpha(glow.getchannel("A").point(lambda a: int(a * glow_strength / 120)))
    base.alpha_composite(glow)

    base.alpha_composite(tree, (left, top))
    return (left, top, left + width, top + height)


def scatter_stars(base: Image.Image, count: int, seed: int, max_y: int) -> None:
    rng = random.Random(seed)
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    for _ in range(count):
        x = rng.randint(0, base.width - 1)
        y = rng.randint(0, max_y)
        radius = rng.choice([1, 1, 1, 2, 2, 3])
        # 越靠近上方越亮一点
        alpha = int(90 + 130 * (1 - y / max(1, max_y)) * rng.uniform(0.45, 1))
        color = (255, 246, 221, alpha)
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=color)
        if radius >= 3:
            draw.line([(x - 7, y), (x + 7, y)], fill=(255, 246, 221, alpha // 2))
            draw.line([(x, y - 7), (x, y + 7)], fill=(255, 246, 221, alpha // 2))
    layer = layer.filter(ImageFilter.GaussianBlur(0.6))
    base.alpha_composite(layer)


def build_og_cover() -> None:
    width, height = 1200, 630
    base = vertical_gradient(width, height, (14, 43, 74), (3, 8, 16)).convert("RGBA")

    # 极光与暖光
    add_glow(base, (-180, -240, 520, 360), (46, 170, 150, 58), 80)
    add_glow(base, (740, 10, 1330, 640), (244, 200, 106, 68), 95)
    add_glow(base, (330, 430, 960, 760), (244, 190, 110, 34), 90)

    scatter_stars(base, 150, 7, 500)

    # 手绘圣诞树放在右侧
    paste_tree(base, height=510, left=752, top=56)

    # 雪地
    snow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    sd = ImageDraw.Draw(snow)
    sd.ellipse((690, 560, 1260, 720), fill=(200, 221, 240, 38))
    snow = snow.filter(ImageFilter.GaussianBlur(14))
    base.alpha_composite(snow)

    draw = ImageDraw.Draw(base)

    # 文案区
    f_merry = font(FONT_SCRIPT, 66)
    f_title = font(FONT_SERIF, 54)
    f_sub = font(FONT_ZH, 23)
    f_greet = font(FONT_ZH, 19)
    f_tag = font(FONT_EN, 13)

    gold = (246, 213, 138)
    ink = (244, 236, 220)
    soft = (196, 205, 220)

    draw.text((74, 76), "Merry Christmas", font=f_merry, fill=gold)
    draw.text((80, 190), "Leighton's", font=f_title, fill=ink)
    draw.text((80, 254), "Christmas Tree", font=f_title, fill=ink)

    draw.line([(82, 344), (420, 344)], fill=(244, 200, 106, 110), width=1)
    draw.ellipse((446, 340, 454, 348), fill=gold)

    draw.text((80, 368), "Leighton · A Christmas Tree for Everyone", font=f_sub, fill=gold)
    draw.text((80, 418), "在这个特别的冬夜，", font=f_greet, fill=soft)
    draw.text((80, 450), "留下一份属于我们的圣诞回忆吧。", font=f_greet, fill=soft)

    draw.line([(80, 520), (620, 520)], fill=(255, 255, 255, 26), width=1)
    draw.text((80, 542), "LEAVE A LITTLE LIGHT, SHARE A LITTLE LOVE.", font=f_tag, fill=(160, 172, 190))

    # 轻微压暗四角，让中央更聚焦
    vignette = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    vd = ImageDraw.Draw(vignette)
    vd.rectangle((0, 0, width, 26), fill=(2, 6, 12, 80))
    vd.rectangle((0, height - 30, width, height), fill=(2, 6, 12, 90))
    base.alpha_composite(vignette.filter(ImageFilter.GaussianBlur(22)))

    out = base.convert("RGB")
    out.save(PUBLIC / "og-cover.png", "PNG", optimize=True)
    print("saved:", PUBLIC / "og-cover.png", out.size)


def build_apple_touch_icon() -> None:
    size = 180
    base = vertical_gradient(size, size, (17, 49, 83), (4, 11, 21)).convert("RGBA")
    add_glow(base, (18, 10, 162, 168), (244, 200, 106, 82), 38)
    add_glow(base, (-40, -60, 110, 90), (46, 170, 150, 48), 34)
    scatter_stars(base, 22, 21, size)

    paste_tree(base, height=146, left=44, top=14, glow_strength=80)

    # 细金边
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle((5, 5, size - 6, size - 6), radius=34, outline=(244, 200, 106, 120), width=2)

    out = base.convert("RGB")
    out.save(PUBLIC / "apple-touch-icon.png", "PNG", optimize=True)
    print("saved:", PUBLIC / "apple-touch-icon.png", out.size)


if __name__ == "__main__":
    if not TREE_PATH.exists():
        raise SystemExit(f"找不到素材：{TREE_PATH}")
    build_og_cover()
    build_apple_touch_icon()
