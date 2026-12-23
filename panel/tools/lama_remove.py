import sys, json
import numpy as np
import cv2
from PIL import Image
sys.path.insert(0, __import__('os').path.dirname(__file__))
from lama_extend import infer, load, N


def remove(a, rects):
    h, w = a.shape[:2]
    out = a.copy()
    for r in rects:
        bw, bh = max(4, r['w'] * w), max(4, r['h'] * h)
        cx, cy = r['cx'] * w, r['cy'] * h
        side = int(min(max(w, h), max(bw, bh) * 2.2, max(w, h)))
        side = max(side, int(min(w, h, 256)))
        x0 = int(max(0, min(w - side, cx - side / 2))) if side <= w else 0
        y0 = int(max(0, min(h - side, cy - side / 2))) if side <= h else 0
        sw, sh = min(side, w), min(side, h)
        win = out[y0:y0 + sh, x0:x0 + sw]
        mask = np.zeros((sh, sw), np.uint8)
        mx0, my0 = int(cx - bw / 2 - x0), int(cy - bh / 2 - y0)
        mask[max(0, my0):max(0, my0) + int(bh), max(0, mx0):max(0, mx0) + int(bw)] = 1
        small = cv2.resize(win, (N, N), interpolation=cv2.INTER_AREA)
        ms = cv2.resize(mask, (N, N), interpolation=cv2.INTER_NEAREST)
        ms = cv2.dilate(ms, np.ones((11, 11), np.uint8))
        fill = infer(small, ms)
        big = cv2.resize(fill, (sw, sh), interpolation=cv2.INTER_CUBIC).astype(np.float32)
        m = cv2.resize(ms.astype(np.float32), (sw, sh), interpolation=cv2.INTER_LINEAR)
        m = cv2.GaussianBlur(m, (0, 0), max(2, min(sw, sh) / 120.0))[..., None]
        out[y0:y0 + sh, x0:x0 + sw] = np.clip(big * m + win.astype(np.float32) * (1 - m), 0, 255).astype(np.uint8)
    return out


if __name__ == '__main__':
    a = load(sys.argv[1])
    res = remove(a, json.loads(sys.argv[3]))
    Image.fromarray(res).save(sys.argv[2])
    print(json.dumps({'ok': True, 'n': len(json.loads(sys.argv[3]))}))
