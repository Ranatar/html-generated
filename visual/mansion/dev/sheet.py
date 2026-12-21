# Контактный лист: python dev/sheet.py папка выход.jpg [колонок] [ширина]
import sys, os
from PIL import Image
d, out = sys.argv[1:3]; c = int(sys.argv[3]) if len(sys.argv) > 3 else 2; w = int(sys.argv[4]) if len(sys.argv) > 4 else 960
f = sorted((x for x in os.listdir(d) if x.endswith('.jpg')), key=lambda x: os.path.getmtime(os.path.join(d, x))); im = [Image.open(os.path.join(d, x)) for x in f]; h = w * im[0].height // im[0].width
o = Image.new('RGB', (w * c, h * ((len(im) + c - 1) // c)))
for i, m in enumerate(im): o.paste(m.resize((w, h)), (w * (i % c), h * (i // c)))
o.save(out, quality=86); print(f)
