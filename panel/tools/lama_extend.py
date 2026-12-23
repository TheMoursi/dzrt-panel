import sys, os, json, time
import numpy as np
import cv2
from PIL import Image, ImageOps
import onnxruntime as ort

HERE = os.path.dirname(os.path.abspath(__file__))
APPDIR = os.path.expanduser('~/Library/Application Support/DZRT')
MODEL = os.environ.get('AJ_LAMA', os.path.join(APPDIR, 'lama_fp32.onnx'))
N = 512
_sess = None


def sess():
    global _sess
    if _sess is None:
        o = ort.SessionOptions()
        o.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        _sess = ort.InferenceSession(MODEL, o, providers=['CPUExecutionProvider'])
    return _sess


def infer(img, mask):
    x = img.astype(np.float32).transpose(2, 0, 1)[None] / 255.0
    m = (mask > 0).astype(np.float32)[None, None]
    x = x * (1 - m)
    out = sess().run(None, {'image': x, 'mask': m})[0][0].transpose(1, 2, 0)
    if out.max() <= 1.5:
        out = out * 255.0
    return np.clip(out, 0, 255).astype(np.uint8)


def load(src):
    return np.asarray(ImageOps.exif_transpose(Image.open(src)).convert('RGB'))


def extend_top(a, pad):
    h, w = a.shape[:2]
    H = h + pad
    f = min(1.0, 300.0 / pad, 1024.0 / w)
    win = int(round(N / f))
    region_h = min(H, win)
    canvas = np.zeros((region_h, w, 3), np.uint8)
    keep = region_h - pad
    canvas[pad:] = a[:keep]
    canvas[:pad] = a[:1]
    mask = np.zeros((region_h, w), np.uint8)
    mask[:pad] = 1
    sw, sh = max(1, int(round(w * f))), max(1, int(round(region_h * f)))
    small = cv2.resize(canvas, (sw, sh), interpolation=cv2.INTER_AREA)
    msmall = cv2.resize(mask, (sw, sh), interpolation=cv2.INTER_NEAREST)
    msmall = cv2.dilate(msmall, np.ones((9, 9), np.uint8))
    ph, pw = max(0, N - sh), max(0, N - sw)
    small_p = cv2.copyMakeBorder(small, 0, ph, 0, pw, cv2.BORDER_REFLECT_101)
    mask_p = cv2.copyMakeBorder(msmall, 0, ph, 0, pw, cv2.BORDER_CONSTANT, value=0)
    PH, PW = small_p.shape[:2]
    acc = np.zeros((PH, PW, 3), np.float32)
    wsum = np.zeros((PH, PW, 1), np.float32)
    step = 384
    xs = list(range(0, max(1, PW - N + 1), step))
    if xs[-1] != PW - N:
        xs.append(max(0, PW - N))
    ramp = np.ones(N, np.float32)
    r = np.linspace(0.05, 1, 128, dtype=np.float32)
    ramp[:128] = r
    ramp[-128:] = r[::-1]
    for x in xs:
        o = infer(small_p[:N, x:x + N], mask_p[:N, x:x + N]).astype(np.float32)
        wgt = ramp[None, :, None].copy()
        if x == 0: wgt[:, :128] = 1
        if x + N >= PW: wgt[:, -128:] = 1
        acc[:N, x:x + N] += o * wgt
        wsum[:N, x:x + N] += wgt
    res = (acc / np.maximum(wsum, 1e-6))[:sh, :sw]
    big = cv2.resize(res, (w, region_h), interpolation=cv2.INTER_CUBIC)
    out = np.zeros((H, w, 3), np.uint8)
    out[pad:] = a
    feather = max(4, int(round(6 / f)))
    alpha = np.ones((region_h, 1, 1), np.float32)
    rows = np.arange(region_h, dtype=np.float32)
    alpha[:, 0, 0] = np.clip((pad + feather - rows) / (2 * feather), 0, 1)
    top = big * alpha + canvas.astype(np.float32) * (1 - alpha)
    out[:region_h] = np.where(rows[:, None, None] < pad, big, top).clip(0, 255).astype(np.uint8)
    return out, len(xs)


def extend(src, dst, top, right=0, bottom=0, left=0):
    t0 = time.time()
    a = load(src)
    wins = 0
    for k, p in ((0, top), (2, bottom), (1, left), (3, right)):
        if p > 0:
            a = np.rot90(a, -k) if k else a
            a, n = extend_top(np.ascontiguousarray(a), p); wins += n
            a = np.rot90(a, k) if k else a
    a = np.ascontiguousarray(a)
    Image.fromarray(a).save(dst, compress_level=1)
    return {'ok': True, 'w': a.shape[1], 'h': a.shape[0], 'windows': wins, 'ms': int((time.time() - t0) * 1000)}


def main():
    if len(sys.argv) > 1 and sys.argv[1] == '--serve':
        t = time.time(); sess()
        print(json.dumps({'ready': True, 'load_ms': int((time.time() - t) * 1000)}), flush=True)
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            try:
                q = json.loads(line)
                r = extend(q['in'], q['out'], int(q.get('top', 0)), int(q.get('right', 0)), int(q.get('bottom', 0)), int(q.get('left', 0)))
            except Exception as e:
                r = {'ok': False, 'error': str(e)}
            print(json.dumps(r), flush=True)
        return
    if len(sys.argv) < 4:
        sys.exit('usage: lama_extend.py <in> <out> <top> [right bottom left] | --serve')
    t = time.time(); sess(); lm = int((time.time() - t) * 1000)
    pads = [int(x) for x in sys.argv[3:7]] + [0] * (4 - len(sys.argv[3:7]))
    r = extend(sys.argv[1], sys.argv[2], *pads)
    r['load_ms'] = lm
    print(json.dumps(r), flush=True)


if __name__ == '__main__':
    main()
