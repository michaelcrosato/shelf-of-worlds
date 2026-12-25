# Three pictures for the wall of 52in1: 640 by 480, baseline JPEG, quality 58.   python3 covers.py outdir a.png b.png c.png
import sys, os
from PIL import Image
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for i, f in enumerate(sys.argv[2:5]):
    Image.open(f).convert('RGB').resize((640, 480), Image.LANCZOS).save(os.path.join(out, f'{i}.jpg'), 'JPEG', quality=58, progressive=False, optimize=False)
