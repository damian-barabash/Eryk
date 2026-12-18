"""OG 1200x630 + apple-touch-icon + zdjęcie do JSON-LD. python scripts/og.py (pillow, numpy)."""
import os
from PIL import Image, ImageDraw, ImageFont
R = os.path.join(os.path.dirname(__file__), '..')
P = lambda *a: os.path.join(R, *a)
INK = (239, 233, 222)
script = P('node_modules/@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff')
sans = P('node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2')

hero = Image.open(P('src/assets/photos/hero.jpg'))
for name, role, sub in [('og.jpg', 'PIANISTA  ·  KOMPOZYTOR', 'Chopin · Bach · Beethoven · Ravel · Bacewicz'),
                        ('og-en.jpg', 'PIANIST  ·  COMPOSER', 'Chopin · Bach · Beethoven · Ravel · Bacewicz')]:
    og = Image.new('RGB', (1200, 630), (10, 10, 10))
    h = hero.resize((1120, 630))
    og.paste(h.crop((60, 0, 700, 630)), (560, 0))        # pianista i klawiatura
    # miękkie przejście zdjęcia w czerń
    fade = Image.linear_gradient('L').rotate(90).resize((160, 630))
    og.paste(Image.new('RGB', (160, 630), (10, 10, 10)), (560, 0), fade)
    d = ImageDraw.Draw(og)
    d.text((64, 200), 'Eryk Ploplis', font=ImageFont.truetype(script, 100), fill=INK)
    d.text((70, 372), role, font=ImageFont.truetype(sans, 22), fill=(190, 186, 178))
    d.line((70, 420, 300, 420), fill=(90, 88, 84), width=1)
    d.text((70, 440), sub, font=ImageFont.truetype(sans, 18), fill=(150, 147, 140))
    og.save(P('public/' + name), quality=86)

icon = Image.new('RGB', (180, 180), (10, 10, 10))
d = ImageDraw.Draw(icon)
f = ImageFont.truetype(script, 150)
b = d.textbbox((0, 0), 'E', font=f)
d.text(((180 - (b[2] - b[0])) / 2 - b[0], (180 - (b[3] - b[1])) / 2 - b[1]), 'E', font=f, fill=INK)
icon.save(P('public/apple-touch-icon.png'))

Image.open(P('src/assets/photos/portrait.jpg')).save(P('public/eryk-ploplis.jpg'), quality=84)
print('ok')
