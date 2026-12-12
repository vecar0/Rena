# 말 그림 만들기: Higgsfield(gpt_image_2_6)로 만든 회색조 원화 tools/art/pieces-source.png (4x2 칸)을
# 40x40 도트로 줄이고 4단 명암(#abw)으로 나눈다. 쓰는 법:
#   python3 tools/make-icons.py tools/art/pieces-source.png 미리보기.png icons.json 45 110 185 0.45
# 나온 icons.json을 js/view/icons.js 형식으로 옮긴다.
import sys, json
from PIL import Image
import numpy as np
src, out_png, out_json = sys.argv[1:4]
a = np.array(Image.open(src)).astype(float)
KINDS = [('king',0,0,38),('cha',0,1,36),('po',0,2,38),('ma',0,3,36),('sang',1,0,36),('sa',1,1,34),('jol',1,2,34)]
N = 40
DK, MID, HI, LINE = [float(v) for v in (sys.argv[4:8] if len(sys.argv)>7 else (60,135,205,0.3))]
pal = {'.':(0,0,0,0),'#':(40,20,20,255),'a':(110,110,120,255),'b':(180,180,190,255),'w':(250,250,250,255)}
icons = {}
for kind, r, c, fit in KINDS:
    cell = a[r*512:(r+1)*512, c*256:(c+1)*256]
    m = cell[...,3] > 128
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    crop = cell[y0:y1, x0:x1]
    h, w = crop.shape[:2]
    s = max(h, w) / fit
    tw, th = max(1, round(w / s)), max(1, round(h / s))
    grid = [['.']*N for _ in range(N)]
    ox, oy = (N - tw)//2, (N - th)//2
    lum = 0.3*crop[...,0] + 0.59*crop[...,1] + 0.11*crop[...,2]
    for ty in range(th):
        for tx in range(tw):
            ya, yb = int(ty*h/th), max(int(ty*h/th)+1, int((ty+1)*h/th))
            xa, xb = int(tx*w/tw), max(int(tx*w/tw)+1, int((tx+1)*w/tw))
            al = crop[ya:yb, xa:xb, 3] / 255
            cov = al.mean()
            if cov < 0.42: continue
            blk = lum[ya:yb, xa:xb][crop[ya:yb, xa:xb, 3] > 128]
            if blk.size == 0: continue
            bands = np.digitize(blk, [DK, MID, HI])
            cnt = np.bincount(bands, minlength=4) / blk.size
            if cnt[0] >= LINE: ch = '#'
            else:
                ch = '#abw'[1 + int(np.argmax(cnt[1:]))]
            grid[oy+ty][ox+tx] = ch
    # outline: any transparent neighbour -> keep dark edge for readability
    g2 = [row[:] for row in grid]
    for y in range(N):
        for x in range(N):
            if grid[y][x] == '.': continue
            edge = any(not (0 <= y+dy < N and 0 <= x+dx < N) or grid[y+dy][x+dx] == '.' for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)))
            if edge: g2[y][x] = '#'
    icons[kind] = [''.join(row) for row in g2]
json.dump(icons, open(out_json,'w'), indent=1)
Z = 6
img = Image.new('RGBA', (N*Z*7 + 6*Z, N*Z), (243,226,184,255))
for i, (kind, *_ ) in enumerate(KINDS):
    for y, row in enumerate(icons[kind]):
        for x, ch in enumerate(row):
            if ch != '.':
                for yy in range(Z):
                    for xx in range(Z):
                        img.putpixel((i*(N+1)*Z + x*Z+xx, y*Z+yy), pal[ch])
img.save(out_png)
