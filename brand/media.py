"""Pictures for the README: the banner and two GIFs. Run after /lab?sheet=brand and ?sheet=clips&only=ride,outfits: python3 brand/media.py"""
import re, subprocess
from PIL import Image, ImageDraw

INK = '#1c1533'
scene = Image.open('sheets/run-day.png').convert('RGB').crop((0, 90, 1920, 730))
banner = scene.resize((1280, 427), 0).crop((0, 0, 1280, 420))
# The logo is made of whole pixels, so it can be drawn from its own file.
z = 7
draw = ImageDraw.Draw(banner)
left, top = 60, 120
draw.rectangle((left - 35, top - 35, left + 58 * z + 35, top + 19 * z + 35), fill=INK)
for fill, d in re.findall(r'<path fill="([^"]+)" d="([^"]+)"', open('brand/wordmark-snow.svg').read()):
    for x, y in re.findall(r'M(\d+) (\d+)h1v1h-1z', d):
        x, y = left + int(x) * z, top + int(y) * z
        draw.rectangle((x, y, x + z - 1, y + z - 1), fill=fill)
banner.save('media/banner.png', optimize=True)

for name, width in (('ride', 800), ('outfits', 640)):
    # Few flat colours, so one palette for the whole film and no dithering keeps it sharp.
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '16', '-i', f'sheets/clip-{name}-%03d.png', '-vf',
        f'fps=12.5,scale={width}:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
        f'media/{name}.gif'], check=True)
