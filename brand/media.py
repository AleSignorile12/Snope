"""Moving pictures for the README. Run after /lab?sheet=banner and ?sheet=clips&only=ride,outfits: python3 brand/media.py [banner ride outfits]"""
import subprocess, sys

# Name, width, frames a second in the sheets and in the GIF.
FILMS = (('banner', 1280, 20, 20), ('ride', 800, 16, 12.5), ('outfits', 640, 16, 12.5))
for name, width, made, fps in FILMS:
    if sys.argv[1:] and name not in sys.argv[1:]:
        continue
    # Few flat colours, so one palette for the whole film and no dithering keeps it sharp.
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(made), '-i', f'sheets/clip-{name}-%03d.png', '-vf',
        f'fps={fps},scale={width}:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
        f'media/{name}.gif'], check=True)
