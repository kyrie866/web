"""
球员抠图：从照片里抠出一个人，给 make-card 用。
用法：python3 tools/cutout.py <照片> <输出.png> <x0,y0,x1,y1 裁剪框> [擦除多边形 JSON] [边缘淡出像素]
- 先裁到这个人附近再抠（rembg isnet-general-use），保留最大的一块，填洞、轻微羽化
- 擦除多边形：挡在旁边的人的手、身体，坐标按裁剪后的图算，如 '[[[40,232],[138,232],[152,330],[40,330]]]'
- 边缘淡出：裁剪框边上被截断的手臂等按这个宽度渐隐，避免硬切；一个数 = 左右都用它，
  也可以写 "左,右"，比如 "110,30"（底部固定用 3 倍宽度）
- 第 6 个参数（可选）：补缝像素，衣服和手臂之间被误抠掉的细缝用形态学闭运算补上，比如 10
- 擦除多边形的边会羽化 6px，不会留下直上直下的刀口
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rembg import remove, new_session
from scipy import ndimage

src, out, box = sys.argv[1], sys.argv[2], [int(v) for v in sys.argv[3].split(',')]
polys = json.loads(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[4] else []
fades = [int(v) for v in sys.argv[5].split(',')] if len(sys.argv) > 5 else [0]
fl, fr = fades[0], fades[-1]
close = int(sys.argv[6]) if len(sys.argv) > 6 else 0

im = Image.open(src).convert('RGB').crop(box)
cut = remove(im, session=new_session('isnet-general-use'), post_process_mask=True)
a = np.array(cut)
al = a[..., 3].astype(float) / 255
hard = al > 0.5
keep = np.ones(al.shape)
if polys:
    m = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(m)
    for p in polys:
        d.polygon([tuple(v) for v in p], fill=255)
    hard &= np.array(m) == 0
    keep = 1 - np.array(m.filter(ImageFilter.GaussianBlur(6))).astype(float) / 255
lab, n = ndimage.label(hard)
if n:
    sizes = ndimage.sum(hard, lab, range(1, n + 1))
    hard = lab == (int(np.argmax(sizes)) + 1)
    if close:
        hard = ndimage.binary_closing(hard, structure=np.ones((3, 3)), iterations=close)
    hard = ndimage.binary_fill_holes(hard)
soft = np.array(Image.fromarray((hard * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)
alpha = (np.maximum(np.minimum(soft, al * 255 + 80), soft * (close > 0)) if close else np.minimum(soft, al * 255 + 80)) * keep
h, w = alpha.shape
if fl or fr:
    ramp = np.clip(np.arange(w) / max(fl, 1), 0, 1) * np.clip((w - 1 - np.arange(w)) / max(fr, 1), 0, 1)
    alpha *= ramp[None, :]
    vr = np.clip((h - 1 - np.arange(h)) / (max(fl, fr) * 3), 0, 1)
    alpha *= vr[:, None]
a[..., 3] = alpha.clip(0, 255).astype('uint8')
res = Image.fromarray(a)
res.save(out)

# 量一下头的位置，给 make-card 摆位置用：头顶 y、脸到脖子的中轴 x、头宽
m = a[..., 3] > 128
rows = np.where(m.sum(1) > 8)[0]
top = int(rows[0])
cs, ws = [], []
for dy in range(30, 271, 15):
    r = np.where(m[top + dy])[0]
    if len(r):
        cs.append((r.min() + r.max()) / 2)
        if dy <= 210:
            ws.append(r.max() - r.min())
head_w = int(max(ws))
# 卡上能看到的那一段（头顶往下约 3.43 个头宽，见 make-card 的 HEAD_TOP/HEAD_W/PLATE_Y）里人的重心
seg = a[top:top + int(3.43 * head_w), :, 3].astype(float)
body_cx = float((seg.sum(0) * np.arange(seg.shape[1])).sum() / seg.sum())
meta = {'w': res.width, 'h': res.height, 'top': top, 'cx': round(float(np.median(cs)), 1), 'bodyCx': round(body_cx, 1), 'headW': head_w}
json.dump(meta, open(out.rsplit('.', 1)[0] + '.json', 'w'))
print(out, meta)
