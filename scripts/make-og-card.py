# -*- coding: utf-8 -*-
"""Regenerate og-card (1200x630) + favicons in the site's current visual language.

Palette / type are taken from the live site, not the old brand iteration:
  bg #1C1C1C, ivory #F2EDE4, bone #C8C7BB
  serif display = Cormorant Garamond 300 (Latin) + Noto Serif SC 300 (CJK)
  sans body     = Inter 300/400 (Latin) + Noto Sans SC 400 (CJK)
Fonts are converted from the project's own @fontsource woff files (woff1/zlib,
fontTools handles them without brotli). No QR on the og-card: it renders on
platforms where the link itself is clickable.
"""
import math
import tempfile
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = ROOT.parent
FS = ROOT / "node_modules" / "@fontsource"

W, H = 1200, 630
BG = (28, 28, 28)          # #1C1C1C — site background
IVORY = (242, 237, 228)    # #F2EDE4
BONE = (200, 199, 187)     # #C8C7BB
MUTED = (126, 123, 117)    # rgba(242,237,228,0.52) on #1C1C1C
FAINT = (100, 97, 91)      # quieter caption tone
HAIRLINE = (64, 62, 57)    # rgba(255,255,255,0.12) on #1C1C1C

_cache = Path(tempfile.gettempdir()) / "og-fonts"
_cache.mkdir(exist_ok=True)


def load_font(rel, size):
    """Convert a fontsource woff (zlib) to a cached ttf and load it."""
    src = FS / rel
    ttf = _cache / (src.stem + ".ttf")
    if not ttf.exists():
        f = TTFont(str(src))
        f.flavor = None
        f.save(str(ttf))
    return ImageFont.truetype(str(ttf), size)


F_NAME_LATIN = load_font("cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff", 60)
F_NAME_CJK = load_font("noto-serif-sc/files/noto-serif-sc-chinese-simplified-300-normal.woff", 46)
F_ROLE = load_font("inter/files/inter-latin-300-normal.woff", 27)
F_URL = load_font("inter/files/inter-latin-400-normal.woff", 30)
F_TAG = load_font("noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff", 25)
F_SMALL = load_font("noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff", 19)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)


# ---------- LF wind monogram (same geometry as Navigation.tsx) ----------
def bezier(p0, p1, p2, p3, n=80):
    pts = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
        y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def stamp_curve(pts, color, w):
    r = w / 2
    for (x, y) in pts:
        d.ellipse([x - r, y - r, x + r, y + r], fill=color)


def logo(ox, oy, s, color=IVORY):
    def P(x, y):
        return (ox + x * s, oy + y * s)
    paths = [
        bezier(P(16, 12), P(16, 20), P(16, 26), P(16, 31.5), n=24)
        + bezier(P(16, 31.5), P(16, 34.5), P(17.5, 35.5), P(20, 35.5), n=16),
        bezier(P(25.5, 18), P(30.5, 18), P(35.5, 17.3), P(41, 16), n=40),
        bezier(P(25.5, 28.5), P(30.5, 28.5), P(35.5, 27.8), P(41, 26.5), n=40),
    ]
    for pts in paths:
        stamp_curve(pts, color, max(2, round(3 * s)))


def tracked(x, y, text, font, fill, tracking=0, anchor="ls"):
    """Draw text with letter tracking at a baseline anchor; returns end x."""
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill, anchor=anchor)
        x += d.textlength(ch, font=font) + tracking
    return x - tracking


# ---------- layout ----------
MX = 96
logo(MX, 72, 2.1)

# Name — Latin serif + CJK serif on one baseline, separator in bone
base = 262
x = tracked(MX, base, "HUA LINFENG", F_NAME_LATIN, IVORY, tracking=2)
x = tracked(x + 22, base, "·", F_NAME_CJK, BONE)
tracked(x + 22, base, "华临风", F_NAME_CJK, IVORY, tracking=4)

# Role / tagline
tracked(MX, 336, "Senior Digital Expert @ BCG", F_ROLE, (169, 166, 158), tracking=1)
d.text((MX, 386), "在复杂的真实业务里，设计能落地的 AI Agent。", font=F_TAG, fill=MUTED, anchor="ls")

# Hairline
d.line([(MX, 452), (MX + 560, 452)], fill=HAIRLINE, width=1)

# URL + sub line
tracked(MX, 502, "hualinfeng.com", F_URL, BONE, tracking=2)
d.text((MX, 552), "八年产品与设计经验 · 设计并交付 AI Agent 产品", font=F_SMALL, fill=FAINT, anchor="ls")

# ---------- portrait panel (right) — the bio section's grammar ----------
portrait_src = Image.open(ROOT / "public" / "images" / "avatar.jpg").convert("RGB")
PW, PH = 330, 440  # 3:4
sw, sh = portrait_src.size
scale = max(PW / sw, PH / sh)
cw, ch = int(sw * scale), int(sh * scale)
portrait = portrait_src.resize((cw, ch), Image.LANCZOS)
portrait = portrait.crop(((cw - PW) // 2, (ch - PH) // 2, (cw + PW) // 2, (ch + PH) // 2))
px, py = W - PW - MX, (H - PH) // 2
img.paste(portrait, (px, py))
d.rectangle([px, py, px + PW, py + PH], outline=HAIRLINE, width=1)

out_og = ROOT / "public" / "images" / "og-card.png"
img.save(out_og, quality=92)
print("saved:", out_og)
img.save(WORKSPACE / "share-card.png", quality=92)
print("saved:", WORKSPACE / "share-card.png")


# ---------- favicons: same mark, site-true #1C1C1C ground ----------
def make_favicon(size, out):
    SS = 4
    big = size * SS
    f = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    fd = ImageDraw.Draw(f)
    fd.rounded_rectangle([0, 0, big - 1, big - 1], radius=int(big * 0.22), fill=BG + (255,))
    s = big / 48.0
    ox = oy = (big - 48 * s) / 2

    def P(x, y):
        return (ox + x * s, oy + y * s)

    paths = [
        bezier(P(16, 12), P(16, 20), P(16, 26), P(16, 31.5), n=24)
        + bezier(P(16, 31.5), P(16, 34.5), P(17.5, 35.5), P(20, 35.5), n=16),
        bezier(P(25.5, 18), P(30.5, 18), P(35.5, 17.3), P(41, 16), n=40),
        bezier(P(25.5, 28.5), P(30.5, 28.5), P(35.5, 27.8), P(41, 26.5), n=40),
    ]
    r = max(2, round(3.2 * s)) / 2
    for pts in paths:
        for (x, y) in pts:
            fd.ellipse([x - r, y - r, x + r, y + r], fill=IVORY + (255,))
    f = f.resize((size, size), Image.LANCZOS)
    f.save(out)
    print("saved:", out)


# 96 px covers a 32 px tab icon at 3x; the 512 px file cost 26 KB on every page
make_favicon(96, ROOT / "public" / "images" / "favicon.png")
make_favicon(180, ROOT / "public" / "images" / "apple-touch-icon.png")
