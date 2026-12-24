"""The picture shown when someone shares the website. Run after /lab?sheet=thumb: python3 brand/thumb.py [frame]"""
import re, sys
from PIL import Image, ImageDraw, ImageFont

INK, SNOW, WOOD, DARK = '#1c1533', '#fff3dd', '#7b4330', '#5e2f38'
pic = Image.open(f'sheets/thumb-{sys.argv[1] if len(sys.argv) > 1 else 1}.png').convert('RGB')
draw = ImageDraw.Draw(pic)
z = 8
left, top, right, bottom = 60, 150, 60 + 58 * z + 88, 460
for x in (left + 90, right - 122):
    draw.rectangle((x, bottom, x + 31, 630), fill=WOOD)
    draw.rectangle((x + 16, bottom, x + 31, 630), fill=DARK)
# Corners cut one step, like every sign and button in the game.
draw.rectangle((left + z, top, right - z, bottom), fill=INK)
draw.rectangle((left, top + z, right, bottom - z), fill=INK)
for fill, d in re.findall(r'<path fill="([^"]+)" d="([^"]+)"', open('brand/wordmark-snow.svg').read()):
    for x, y in re.findall(r'M(\d+) (\d+)h1v1h-1z', d):
        x, y = left + 44 + int(x) * z, top + 40 + int(y) * z
        draw.rectangle((x, y, x + z - 1, y + z - 1), fill=fill)
draw.fontmode = '1'
draw.text((left + 44, bottom - 78), 'Play it in your browser', fill=SNOW, font=ImageFont.truetype('brand/fonts/snope-wide.woff', 30))
pic.save('public/thumbnail.png', optimize=True)
