"""
去掉照片上画的标注框（红框 / 蓝框），用周围像素补上。
用法：python3 tools/unmark.py <照片> <输出> <x0,y0,x1,y1> [<x0,y0,x1,y1> ...]   每个框给个大致范围
只处理框四条边附近、颜色是纯红或亮蓝的像素，球衣上的红条、记分牌不会被动到。
"""
import sys
import cv2
import numpy as np

src, out, boxes = sys.argv[1], sys.argv[2], [[int(v) for v in a.split(',')] for a in sys.argv[3:]]
img = cv2.imread(src)
b, g, r = [img[..., i].astype(int) for i in range(3)]
red = (r > 150) & (r - g > 60) & (r - b > 50) & (abs(g - b) < 60)  # 纯红 + 抗锯齿后的粉红边（橙色 g 远大于 b，会被 |g-b| 排除）
blue = (b > 170) & (r < 110) & (b - r > 100) & (g > 90)
line = red | blue
h, w = line.shape
yy, xx = np.mgrid[0:h, 0:w]
mask = np.zeros((h, w), np.uint8)
band = 18
for x0, y0, x1, y1 in boxes:
    inside = (xx >= x0 - 20) & (xx <= x1 + 20) & (yy >= y0 - 20) & (yy <= y1 + 20)
    lin = line & inside
    cols, rows = lin.sum(0), lin.sum(1)
    mx, my = (x0 + x1) // 2, (y0 + y1) // 2
    lx = int(np.argmax(np.where(np.arange(w) < mx, cols, 0)))
    rx = int(np.argmax(np.where(np.arange(w) >= mx, cols, 0)))
    ty = int(np.argmax(np.where(np.arange(h) < my, rows, 0)))
    by = int(np.argmax(np.where(np.arange(h) >= my, rows, 0)))
    near = (((abs(xx - lx) < band) | (abs(xx - rx) < band)) & (yy > ty - band) & (yy < by + band)) | (
        ((abs(yy - ty) < band) | (abs(yy - by) < band)) & (xx > lx - band) & (xx < rx + band))
    mask |= (lin & near).astype(np.uint8) * 255
    print('box', lx, ty, rx, by)
mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=2)
res = cv2.inpaint(img, mask, 7, cv2.INPAINT_TELEA)
cv2.imwrite(out, res)
print('pixels', int((mask > 0).sum()))
