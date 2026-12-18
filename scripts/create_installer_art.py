from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

root = Path('/home/ubuntu/Reinhardt')
out = root / 'assets'
out.mkdir(exist_ok=True)
icon = Image.open(root / 'knight helmet.ico').convert('RGBA')

try:
    font_bold = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
    font_small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    font_title = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except OSError:
    font_bold = font_small = font_title = ImageFont.load_default()

def gradient(size):
    w, h = size
    img = Image.new('RGBA', size)
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = y / max(1, h - 1)
            glow = max(0, 1 - (((x - w * .48) / (w * .8)) ** 2 + ((y - h * .25) / (h * .7)) ** 2))
            px[x, y] = (8 + int(17 * glow), 11 + int(16 * glow), 20 + int(23 * glow), 255)
    return img

def fit_icon(size):
    im = icon.copy()
    im.thumbnail((size, size), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (size + 28, size + 28), (0, 0, 0, 0))
    x = (canvas.width - im.width) // 2
    y = (canvas.height - im.height) // 2
    canvas.alpha_composite(im, (x, y))
    return canvas

# NSIS welcome/sidebar artwork: tall and narrow.
sidebar = gradient((164, 314))
d = ImageDraw.Draw(sidebar)
for r, a in [(70, 22), (54, 30), (40, 42)]:
    glow = Image.new('RGBA', sidebar.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((82-r, 78-r, 82+r, 78+r), fill=(245, 158, 11, a))
    sidebar = Image.alpha_composite(sidebar, glow.filter(ImageFilter.GaussianBlur(16)))
d = ImageDraw.Draw(sidebar)
for y in range(0, 314, 22):
    d.line((0, y, 164, y), fill=(255, 255, 255, 10), width=1)
crest = fit_icon(94)
sidebar.alpha_composite(crest, ((164 - crest.width)//2, 34))
d = ImageDraw.Draw(sidebar)
d.text((18, 168), 'OVERGEARED', font=font_bold, fill=(255, 244, 210, 255))
d.text((18, 192), 'BLACKSMITH OF THE', font=font_title, fill=(251, 191, 36, 255))
d.text((18, 211), 'ENDLESS RAID', font=font_title, fill=(251, 191, 36, 255))
d.line((18, 239, 146, 239), fill=(245, 158, 11, 190), width=2)
d.text((18, 252), 'Forge your legend.', font=font_small, fill=(186, 198, 215, 255))
sidebar.save(out / 'installer-sidebar.png', optimize=True)

# NSIS header artwork: wide and restrained.
header = gradient((150, 57))
crest_small = fit_icon(32)
header.alpha_composite(crest_small, (8, (57 - crest_small.height)//2))
d = ImageDraw.Draw(header)
d.text((57, 12), 'OVERGEARED', font=font_title, fill=(255, 244, 210, 255))
d.text((57, 31), 'Blacksmith of the Endless Raid', font=font_small, fill=(251, 191, 36, 255))
header.save(out / 'installer-header.png', optimize=True)
print('created', out / 'installer-sidebar.png')
print('created', out / 'installer-header.png')
