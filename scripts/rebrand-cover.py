# Rebrand the recruiting-platform case cover: brand mark in the sidebar slot, clean greeting.
from PIL import Image, ImageDraw, ImageFont
import numpy as np

IMG = 'public/images/cases/recruiting-platform.jpg'
FONT_BOLD = r'C:\Users\Administrator\AppData\Roaming\kimi-desktop\daimon-share\daimon\runtime\python\fonts\NotoSansSC-Bold.ttf'

img = Image.open(IMG).convert('RGB')
W, H = img.size

# --- 1. erase any old greeting text (idempotent) ---
arr = np.asarray(img)
samples = [arr[100, 400], arr[100, 600], arr[105, 800], arr[95, 350]]
bg = tuple(int(np.median([s[i] for s in samples])) for i in range(3))
d = ImageDraw.Draw(img)
d.rectangle([290, 105, W, 210], fill=bg)

# --- 2. greeting ---
font = ImageFont.truetype(FONT_BOLD, 46)
d.text((300, 122), 'Welcome back', font=font, fill=(30, 41, 59))

# --- 3. recruiting-platform mark: flight path over a horizon (matches BrandMark.tsx) ---
S = 64
c1 = np.array([79, 70, 229])    # indigo
c2 = np.array([139, 92, 246])   # purple
ba = np.zeros((S, S, 3), dtype=np.uint8)
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * (S - 1))
        ba[y, x] = (c1 * (1 - t) + c2 * t).astype(np.uint8)
badge = Image.fromarray(ba, 'RGB').convert('RGBA')
bd = ImageDraw.Draw(badge)
sc = S / 24.0
def P(x, y): return (x * sc, y * sc)

# horizon arc (subtle)
bd.arc([P(12 - 10.5, 18.4 - 10.5), P(12 + 10.5, 18.4 + 10.5)],
       start=180, end=360, fill=(255, 255, 255, 140), width=max(1, round(1.7 * sc)))
# origin dot
bd.ellipse([P(5.6 - 1.8, 15.6 - 1.8), P(5.6 + 1.8, 15.6 + 1.8)], fill=(255, 255, 255, 255))
# flight path (quadratic bezier)
p0, p1, p2 = (7.1, 14.0), (10.4, 6.8), (15.2, 5.9)
pts = [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0],
        (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1])
       for t in np.linspace(0, 1, 24)]
bd.line([P(x, y) for x, y in pts], fill=(255, 255, 255, 255), width=max(1, round(2.0 * sc)), joint='curve')
# destination ring
bd.ellipse([P(17.7 - 2.2, 5.8 - 2.2), P(17.7 + 2.2, 5.8 + 2.2)],
           outline=(255, 255, 255, 255), width=max(1, round(1.9 * sc)))

mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=round(S * 0.29), fill=255)
img.paste(badge, (14, 100), mask)

img.save(IMG, quality=92)
print('saved', IMG)
