# Convert all case covers from 2:3 portrait plates to 16:10 landscape frames.
# - band-collage covers (bk-ostore / dg-portal / factory): crop the content band
# - recruiting-platform / ux-metrics: crop the informative top region
# - icustomer (a true mobile app): recompose phone centered on brand magenta
# - project-4 (DeckBuddy): replace generic texture with a branded emerald cover
from PIL import Image, ImageDraw, ImageFont, ImageOps
import numpy as np

CASES = 'public/images/cases/'
FONT_BOLD = r'C:\Users\Administrator\AppData\Roaming\kimi-desktop\daimon-share\daimon\runtime\python\fonts\NotoSansSC-Bold.ttf'

def crop(src, box, out=None):
    im = Image.open(src).convert('RGB')
    if im.size == (1024, 640):
        print('skip (already landscape)', src)
        return
    im.crop(box).save(out or src, quality=92)
    print('cropped', src, box)

# --- simple crops to 1024x640 (16:10) ---
crop(CASES + 'bk-ostore.jpg', (0, 450, 1024, 1090))
crop(CASES + 'dg-portal.jpg', (0, 460, 1024, 1100))
crop(CASES + 'factory-ai-copilot.jpg', (0, 465, 1024, 1105))
crop(CASES + 'recruiting-platform.jpg', (0, 70, 1024, 710))
crop(CASES + 'ux-metrics.jpg', (0, 110, 1024, 750))

# --- icustomer: phone centered on magenta, 1024x640 ---
im = Image.open(CASES + 'icustomer.jpg').convert('RGB')
if im.size != (1024, 640):
    bg = tuple(int(x) for x in np.asarray(im)[40, 40])
    canvas = Image.new('RGB', (1024, 640), bg)
    phone = im.crop((265, 120, 835, 1400))          # phone + white card
    ph = phone.resize((267, 600), Image.LANCZOS)
    canvas.paste(ph, ((1024 - 267) // 2, 20))
    canvas.save(CASES + 'icustomer.jpg', quality=92)
    print('recomposed icustomer')
else:
    print('skip (already landscape) icustomer')

# --- DeckBuddy: branded emerald cover ---
tex = Image.open('public/images/project-4.jpg').convert('L').crop((0, 300, 1024, 940))
cov = ImageOps.colorize(tex, black='#0C1511', mid='#147B58', white='#5CC693', midpoint=140)
cov = Image.blend(cov, Image.new('RGB', cov.size, '#0C1511'), 0.45)
d = ImageDraw.Draw(cov, 'RGBA')

# stacked slides, right side
d.rounded_rectangle([560, 120, 880, 300], radius=14, outline=(255, 255, 255, 110), width=3)
d.rounded_rectangle([500, 240, 860, 440], radius=14, outline=(255, 255, 255, 235), width=4)
# rising storyline across the front slide
d.line([(532, 408), (602, 358), (662, 384), (762, 300)], fill=(255, 255, 255, 235), width=5, joint='curve')
# AI spark, 4-point star
cx, cy, r1, r2 = 872, 112, 26, 8
star = [(cx + r1, cy), (cx + r2, cy + r2), (cx, cy + r1), (cx - r2, cy + r2),
        (cx - r1, cy), (cx - r2, cy - r2), (cx, cy - r1), (cx + r2, cy - r2)]
d.polygon(star, fill=(255, 255, 255, 240))

# DeckBuddy badge (same motif as DeckBuddyMark), bottom-left
S = 88
c1 = np.array([20, 123, 88]); c2 = np.array([92, 198, 147])
ba = np.zeros((S, S, 3), dtype=np.uint8)
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * (S - 1))
        ba[y, x] = (c1 * (1 - t) + c2 * t).astype(np.uint8)
badge = Image.fromarray(ba, 'RGB').convert('RGBA')
bd = ImageDraw.Draw(badge)
sc = S / 24.0
def P(x, y): return (x * sc, y * sc)
bd.rounded_rectangle([P(9, 4.5), P(19.5, 12.5)], radius=1.6 * sc, outline=(255, 255, 255, 115), width=max(1, round(1.5 * sc)))
bd.rounded_rectangle([P(4.5, 8.5), P(15, 16.5)], radius=1.6 * sc, outline=(255, 255, 255, 255), width=max(1, round(1.8 * sc)))
bd.line([P(6.8, 14.2), P(8.7, 12.3), P(10.2, 13.7), P(12.6, 10.8)], fill=(255, 255, 255, 255), width=max(1, round(1.7 * sc)), joint='curve')
cx2, cy2, rr1, rr2 = 18.2 * sc, 4.4 * sc, 1.55 * sc, 0.5 * sc
bd.polygon([(cx2 + rr1, cy2), (cx2 + rr2, cy2 + rr2), (cx2, cy2 + rr1), (cx2 - rr2, cy2 + rr2),
            (cx2 - rr1, cy2), (cx2 - rr2, cy2 - rr2), (cx2, cy2 - rr1), (cx2 + rr2, cy2 - rr2)], fill=(255, 255, 255, 255))
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=round(S * 0.29), fill=255)
cov.paste(badge, (80, 400), mask)

f56 = ImageFont.truetype(FONT_BOLD, 56)
f24 = ImageFont.truetype(FONT_BOLD, 24)
d.text((192, 424), 'Deck', font=f56, fill=(255, 255, 255))
w_deck = d.textlength('Deck', font=f56)
d.text((192 + w_deck, 424), 'Buddy', font=f56, fill=(92, 198, 147))
d.text((194, 502), '高管叙事工作台 · AI 初稿生产', font=f24, fill=(160, 175, 167))

cov.save('public/images/project-4.jpg', quality=92)
print('rebranded project-4')
