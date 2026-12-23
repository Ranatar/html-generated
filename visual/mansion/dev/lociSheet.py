# Лист кадров мест с подписями: python dev/lociSheet.py папка выход_префикс [в_листе]
import sys, os
from PIL import Image, ImageDraw, ImageFont
d, out = sys.argv[1:3]; per = int(sys.argv[3]) if len(sys.argv) > 3 else 12
f = sorted(x for x in os.listdir(d) if x.endswith('.jpg')); w, h = 480, 300; c = 4
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
except Exception: font = ImageFont.load_default()
for s in range(0, len(f), per):
  part = f[s:s + per]; o = Image.new('RGB', (w * c, h * ((len(part) + c - 1) // c)))
  for i, x in enumerate(part):
    m = Image.open(os.path.join(d, x)).resize((w, h)); t = open(os.path.join(d, x[:-4] + '.txt')).read() if os.path.exists(os.path.join(d, x[:-4] + '.txt')) else ''
    g = ImageDraw.Draw(m); g.rectangle((0, h - 22, w, h), fill=(0, 0, 0)); g.text((6, h - 20), x[:-4] + ' ' + t, fill=(255, 230, 150), font=font); o.paste(m, (w * (i % c), h * (i // c)))
  o.save(f'{out}{s // per}.jpg', quality=84)
print(len(f))
