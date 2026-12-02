"""
用户用生图工具做好的整张球星卡（深色纯底截图）→ 去掉底色、裁边、缩到 720 宽 → public/players/cards/<名>.webp
用法：python3 tools/card-prep.py <图片> <输出名> [裁剪 x0,y0,x1,y1] [先抹成底色的区域 x0,y0,x1,y1]
不带参数时重做最早那三张（康睿 / 娄家皓 / 杨轩雨）。
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
box = lambda v: tuple(int(x) for x in v.split(',')) if v else None
if len(sys.argv) > 2:
    jobs = [(sys.argv[2], sys.argv[1], box(sys.argv[3]) if len(sys.argv) > 3 else None, box(sys.argv[4]) if len(sys.argv) > 4 else None)]
else:
    jobs = [('kang-rui', '/mnt/user-data/uploads/e0e95129-image.png', None, None), ('lou-jiahao', '/mnt/user-data/uploads/6e4b680d-image.png', None, None), ('yang-xuanyu', '/mnt/user-data/uploads/d6518cea-image.png', (66, 24, 1066, 1360), (955, 1236, 1110, 1382))]
for name, f, crop, plus in jobs:
    im = Image.open(f).convert('RGB')
    a = np.array(im).astype(int)
    bg = np.median(np.concatenate([a[:6, :].reshape(-1, 3), a[-6:, :].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]), axis=0)
    if plus:
        x0, y0, x1, y1 = plus
        a[y0:y1, x0:x1] = bg
    if crop:
        x0, y0, x1, y1 = crop
        a = a[y0:y1, x0:x1]
        bg = np.median(np.concatenate([a[:4, :].reshape(-1, 3), a[-4:, :].reshape(-1, 3)]), axis=0)
    dist = np.abs(a - bg).max(axis=2)
    bgl = dist < 26
    lab, n = ndimage.label(bgl)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(border))
    alpha = np.where(outside, np.clip((dist - 8) / 18, 0, 1), 1.0)
    alpha = np.array(Image.fromarray((alpha * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 255
    alpha[~outside] = 1.0
    rgba = np.dstack([a.clip(0, 255), (alpha * 255)]).astype('uint8')
    out = Image.fromarray(rgba, 'RGBA')
    out = out.crop(out.getbbox())
    W = 720
    out = out.resize((W, round(out.height * W / out.width)), Image.LANCZOS)
    out.save(f'/home/claude/web/public/players/cards/{name}.webp', 'WEBP', quality=88, method=6)
    print(name, out.size, f'bg={bg}')
