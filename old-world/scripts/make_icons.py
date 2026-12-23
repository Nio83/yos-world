"""Draws the Yo's World app icon (a big red toy brick with 'Yo' on it) at the sizes iPhone and browsers need."""
from PIL import Image, ImageDraw, ImageFont
import os
out = os.path.join(os.path.dirname(__file__), '..', 'icons')
S = 1024
im = Image.new('RGB', (S, S), '#1a3fd0')
d = ImageDraw.Draw(im)
# ground stripe
d.rectangle([0, int(S*.78), S, S], fill='#2fbf4a')
# brick
bx0, by0, bx1, by1 = 150, 380, 874, 800
d.rounded_rectangle([bx0+18, by0+26, bx1+18, by1+26], 60, fill='#0d1f73')
for cx in (330, 694):
    d.rounded_rectangle([cx-110, 250, cx+110, by0+40], 40, fill='#b8141c')
    d.rounded_rectangle([cx-110, 230, cx+110, 330], 40, fill='#ff4a52')
d.rounded_rectangle([bx0, by0, bx1, by1], 60, fill='#e8202a')
d.rounded_rectangle([bx0, by0, bx1, by0+40], 30, fill='#ff4a52')
font = None
for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf']:
    if os.path.exists(p): font = ImageFont.truetype(p, 300); break
font = font or ImageFont.load_default()
t = 'Yo'
w = d.textlength(t, font=font)
d.text(((S-w)/2+10, 445), t, font=font, fill='#141a33')
d.text(((S-w)/2, 430), t, font=font, fill='#ffd21f')
for name, size in [('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180)]:
    im.resize((size, size), Image.LANCZOS).save(os.path.join(out, name), optimize=True)
