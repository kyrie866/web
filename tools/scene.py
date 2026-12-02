"""
整段抠图（不拆人）：从合影里切一块，把画面里所有人（包括搭在别人身上的胳膊、旁边的队友）一起留下，
只把体育馆背景去掉。给 make-card 的 scene 模式用 —— 合影里大家互相搭着肩，只抠一个人会缺胳膊。
用法：python3 tools/scene.py <照片> <输出.png> <x0,y0,x1,y1>
输出：带透明背景的 PNG（原图分辨率）
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session
from scipy import ndimage

src, out, box = sys.argv[1], sys.argv[2], [int(v) for v in sys.argv[3].split(',')]
im = Image.open(src).convert('RGB').crop(box)
cut = remove(im, session=new_session('isnet-general-use'), post_process_mask=True)
a = np.array(cut)
al = a[..., 3].astype(float) / 255
hard = al > 0.45
# 去掉零碎小块（远处观众、地板反光），人身上的洞补上
lab, n = ndimage.label(hard)
if n:
    sizes = ndimage.sum(hard, lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s > hard.size * 0.025]
    hard = np.isin(lab, keep)
    hard = ndimage.binary_fill_holes(hard)
soft = np.array(Image.fromarray((hard * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)
a[..., 3] = np.minimum(soft, al * 255 + 90).clip(0, 255).astype('uint8')
Image.fromarray(a).save(out)
print(out, im.size)
