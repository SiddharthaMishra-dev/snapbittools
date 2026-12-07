#!/usr/bin/env python3
"""Generate 1200x630 Open Graph cards for every post in src/data/blogs.ts.

Usage (from apps/web):  python3 scripts/generate-blog-og.py
Writes public/blog/og/<slug>.jpg. Requires Pillow. Re-run after adding a blog post.
"""

import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src/data/blogs.ts"
OUT = ROOT / "public/blog/og"
FONTS = ROOT / "public/fonts"
LOGO = ROOT / "public/android-chrome-512x512.png"

W, H = 1200, 630
PAD = 80
BRAND = (37, 99, 235)
HEADING = (17, 24, 39)
MUTED = (75, 85, 99)
DOT = (214, 219, 228)


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(next(FONTS.glob(f"{name}-*.otf"))), size)


def parse_posts() -> list[dict]:
    src = DATA.read_text()
    posts = []
    for block in re.findall(r"\{(.*?)\n  \}", src, re.S):
        fields = dict(re.findall(r'(\w+):\s*\n?\s*"((?:[^"\\]|\\.)*)"', block))
        if "href" in fields:
            posts.append(fields)
    return posts


def wrap(draw: ImageDraw.ImageDraw, text: str, fnt, max_width: int) -> list[str]:
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if draw.textlength(trial, font=fnt) <= max_width:
            line = trial
        else:
            lines.append(line)
            line = word
    lines.append(line)
    return lines


def background() -> Image.Image:
    img = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)
    for y in range(18, H, 34):
        for x in range(18, W, 34):
            d.ellipse((x - 1.5, y - 1.5, x + 1.5, y + 1.5), fill=DOT)
    # Soft brand glow bottom-right, like the site card.
    glow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(glow).ellipse((W - 420, H - 300, W + 260, H + 300), fill=120)
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    tint = Image.new("RGB", (W, H), (147, 180, 250))
    return Image.composite(tint, img, glow)


def render(post: dict) -> Image.Image:
    img = background()
    d = ImageDraw.Draw(img)

    # Brand row
    logo = Image.open(LOGO).convert("RGBA").resize((56, 56), Image.LANCZOS)
    img.paste(logo, (PAD, PAD - 8), logo)
    d.text((PAD + 74, PAD + 20), "SnapBit Tools", font=font("RoobertTRIAL-SemiBold", 32), fill=HEADING, anchor="lm")

    # Category pill
    cat = post.get("category", "Blog").upper()
    cat_font = font("RoobertTRIAL-SemiBold", 20)
    cw = d.textlength(cat, font=cat_font)
    py = PAD + 92
    d.rounded_rectangle((PAD, py, PAD + cw + 36, py + 40), radius=20, fill=(235, 241, 254), outline=(191, 211, 251))
    d.text((PAD + 18, py + 20), cat, font=cat_font, fill=BRAND, anchor="lm")

    # Title: largest size that fits in 3 lines
    title = re.sub(r"\s*\(\d{4}\)$", "", post["title"])
    max_w = W - PAD * 2
    for size in range(68, 38, -2):
        tf = font("RoobertTRIAL-Bold", size)
        lines = wrap(d, title, tf, max_w)
        if len(lines) <= 3:
            break
    y = py + 72
    line_h = int(size * 1.18)
    for line in lines:
        d.text((PAD, y), line, font=tf, fill=HEADING)
        y += line_h

    # Footer
    meta_font = font("RoobertTRIAL-Medium", 24)
    meta = f"Siddhartha Mishra  •  {post.get('publishedAt', '')}  •  {post.get('readTime', '')}"
    d.text((PAD, H - PAD + 6), meta, font=meta_font, fill=MUTED, anchor="ls")
    d.text((W - PAD, H - PAD + 6), "snapbittools.com", font=font("RoobertTRIAL-SemiBold", 24), fill=BRAND, anchor="rs")
    d.rectangle((0, H - 10, W, H), fill=BRAND)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for post in parse_posts():
        slug = post["href"].strip("/")
        path = OUT / f"{slug}.jpg"
        render(post).save(path, "JPEG", quality=86, optimize=True, progressive=True)
        print(f"{path.relative_to(ROOT)}  {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
