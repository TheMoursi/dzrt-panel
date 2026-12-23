#!/usr/bin/env python3
import base64, copy, gzip, json, os, random, shutil, struct, sys, uuid
import xml.etree.ElementTree as ET

TPS = 254016000000
K = 0.5522847498
HERE = os.path.dirname(os.path.abspath(__file__))
DONOR = os.path.join(HERE, '..', 'assets', 'blur-donor.xml')
MERGE_GAP = 0.15


class Proj:
    def __init__(self, root):
        self.root, self.by = root, {}
        for e in root:
            k = e.get('ObjectID') or e.get('ObjectUID')
            if k:
                self.by[k] = e
        ids = [int(e.get('ObjectID')) for e in root if e.get('ObjectID')]
        self.next_id = (max(ids) + 1) if ids else 1
        self.hashes = {}
        for e in root.iter():
            if e.get('BinaryHash') and e.text and e.text.strip():
                self.hashes[e.get('BinaryHash')] = e.text.strip()

    def ref(self, e):
        return self.by.get(e.get('ObjectRef') or e.get('ObjectURef')) if e is not None else None

    def blob(self, el):
        t = el.text.strip() if el.text and el.text.strip() else self.hashes.get(el.get('BinaryHash'))
        return base64.b64decode(t)

    def set_blob(self, el, data):
        el.text = base64.b64encode(data).decode()
        r = '%08x-%04x-%04x-%04x-%04x' % tuple(random.getrandbits(b) for b in (32, 16, 16, 16, 16))
        el.set('BinaryHash', f'{r}{len(data) + 12:08x}')


def load(path):
    with gzip.open(path) as f:
        return ET.fromstring(f.read())


def save(root, path):
    xml = ET.tostring(root, encoding='unicode')
    tmp = path + '.dzrt-tmp'
    with gzip.open(tmp, 'wb') as f:
        f.write(('<?xml version="1.0" encoding="UTF-8" ?>\n' + xml).encode('utf-8'))
    os.replace(tmp, path)


def transplant(p, donor, key):
    mapping, order = {}, []

    def col(k):
        if not k or k in mapping or k not in donor.by:
            return
        el = donor.by[k]
        if el.get('ObjectID'):
            mapping[k] = str(p.next_id); p.next_id += 1
        else:
            mapping[k] = str(uuid.uuid4())
        order.append(k)
        for s in el.iter():
            col(s.get('ObjectRef') or s.get('ObjectURef'))
    col(key)
    new = {}
    for k in order:
        cl = copy.deepcopy(donor.by[k])
        cl.set('ObjectID' if cl.get('ObjectID') else 'ObjectUID', mapping[k])
        for s in cl.iter():
            for a in ('ObjectRef', 'ObjectURef'):
                if s.get(a) in mapping:
                    s.set(a, mapping[s.get(a)])
            if s.get('BinaryHash') and not (s.text and s.text.strip()):
                s.text = donor.hashes[s.get('BinaryHash')]
        p.root.append(cl); p.by[mapping[k]] = cl; new[k] = cl
    return new[key]


def named(p, comp):
    out = {}
    for q in comp.find('Component/Params'):
        e = p.ref(q)
        if e is not None and e.findtext('Name'):
            out.setdefault(e.findtext('Name'), e)
    return out


def num(v):
    v = float(v)
    return f'{int(v)}.' if v.is_integer() else repr(v)


def flat(q, value):
    for t in ('Keyframes', 'IsTimeVarying'):
        for e in q.findall(t):
            q.remove(e)
    parts = q.find('StartKeyframe').text.split(',')
    parts[1] = value
    q.find('StartKeyframe').text = ','.join(parts)
    if q.find('CurrentValue') is not None:
        q.find('CurrentValue').text = value.rstrip('.')


def keyed(q, rows, point=False):
    flat(q, rows[0][1])
    tv = ET.Element('IsTimeVarying'); tv.text = 'true'; q.insert(1, tv)
    tail = ',5,4,0,0,0,0' if point else ''
    kf = ET.SubElement(q, 'Keyframes')
    kf.text = ''.join(f'{t},{v},0,0,0,0.16666666666666666,0,0.16666666666666666{tail};' for t, v in rows)


def ellipse(cx, cy, rx, ry):
    kx, ky = K * rx, K * ry
    pts = [(cx, cy - ry, cx - kx, cy - ry, cx + kx, cy - ry),
           (cx + rx, cy, cx + rx, cy - ky, cx + rx, cy + ky),
           (cx, cy + ry, cx + kx, cy + ry, cx - kx, cy + ry),
           (cx - rx, cy, cx - rx, cy + ky, cx - rx, cy - ky)]
    return b''.join(struct.pack('<I6f', 1, *v) for v in pts)


def tracks(p, seq):
    groups = [p.ref(tg.find('Second')) for tg in seq.find('TrackGroups')]
    g = next(x for x in groups if x is not None and x.tag.startswith('Video'))
    return {int(t.get('Index')): p.ref(t) for t in g.find('TrackGroup/Tracks')}


def clip_info(p, it):
    ti = it.find('ClipTrackItem/TrackItem')
    sub = p.ref(it.find('ClipTrackItem/SubClip'))
    clip = p.ref(sub.find('Clip'))
    fr = (it.findtext('FrameRect') or '0,0,1080,1920').split(',')
    path = ''
    try:
        src = p.ref(clip.find('Clip/Source'))
        med = p.ref(src.find('MediaSource/Media'))
        path = med.findtext('ActualMediaFilePath') or med.findtext('FilePath') or ''
    except Exception:
        pass
    return dict(start=int(ti.findtext('Start') or 0), end=int(ti.findtext('End') or 0),
                inp=int(clip.findtext('Clip/InPoint') or 0), out=int(clip.findtext('Clip/OutPoint') or 0),
                w=float(fr[2]), h=float(fr[3]), name=sub.findtext('Name') or '', path=path)


def norm_path(s):
    return os.path.normcase(os.path.normpath(str(s or ''))).replace('\\', '/')


def regions(covers):
    cs = []
    for c in covers:
        ks = c.get('keys') or [[c['from'], c['cx'], c['cy'], c['w'], c['h']]]
        ks = sorted([list(map(float, k)) for k in ks])
        a, b = float(c.get('from', ks[0][0])), float(c.get('to', ks[-1][0]))
        if len(ks) == 1:
            ks = [ks[0], [b] + ks[0][1:]]
        cs.append(dict(c, keys=ks, a=a, b=b))
    cs.sort(key=lambda c: (str(c.get('file') or ''), c['a']))
    out = []
    for c in cs:
        o = out[-1] if out else None
        if (o and str(o.get('file') or '') == str(c.get('file') or '') and o.get('label') == c.get('label')
                and -0.1 <= c["a"] - o["b"] <= MERGE_GAP and o.get('n', 1) < 12):
            o['keys'] = [k for k in o['keys'] if k[0] < c['a'] - 0.01] + c['keys']; o['b'] = c['b']; o['n'] = o.get('n', 1) + 1
        else:
            out.append(dict(c))
    return out


def add_blur(p, donor, item, info, reg, amount, log):
    co = p.ref(item.find('ClipTrackItem/ComponentOwner/Components'))
    lo, hi = info['inp'] / TPS, info['out'] / TPS
    a, b = max(reg['a'], lo), min(reg['b'], hi)
    if b - a < 0.05:
        return False
    ks = [k for k in reg['keys'] if a - 0.5 <= k[0] <= b + 0.5] or reg['keys']
    fps_f = round(TPS / 30)
    W, H = info['w'], info['h']
    t0, x0, y0, w0, h0 = ks[0]
    short = min(w0 * W, h0 * H)
    small = (reg.get('label') or 'لوجو') == 'لوجو'
    feather = float(reg.get('featherPx') or round(max(8.0, short * (0.4 if small else 0.28))))
    blur = transplant(p, donor, donor.root[0].get('ObjectID'))
    lst = co.find('ComponentChain/Components')
    used = [int(p.ref(r).findtext('Component/ID') or 0) for r in lst if p.ref(r) is not None]
    used += [int(co.findtext(t) or 0) for t in ('DefaultMotionComponentID', 'DefaultOpacityComponentID')]
    blur.find('Component/ID').text = str(max(used + [0]) + 1)
    ET.SubElement(lst, 'Component', {'Index': str(len(lst)), 'ObjectRef': blur.get('ObjectID')})
    dn = blur.find('Component/DisplayName')
    if dn is not None:
        dn.text = 'Gaussian Blur'
    bp = named(p, blur)
    amt = num(amount)
    on = []
    if a > lo + 0.05:
        on += [(round(a * TPS) - fps_f, '0.'), (round(a * TPS), amt)]
    else:
        on += [(round(lo * TPS), amt)]
    if b < hi - 0.05:
        on += [(round(b * TPS), amt), (round(b * TPS) + fps_f, '0.')]
    else:
        on += [(round(hi * TPS), amt)]
    for n in ('Amount', 'Thickness'):
        if n in bp:
            if any(v == '0.' for _, v in on):
                keyed(bp[n], on)
            else:
                flat(bp[n], amt)
    if 'Uniform Blur' in bp:
        flat(bp['Uniform Blur'], 'true')
    if 'Edge Behavior' in bp:
        flat(bp['Edge Behavior'], '1')
    mask = p.ref(blur.find('SubComponents/SubComponent'))
    mp = named(p, mask)
    pv = mp['Path'].find('StartKeyframeValue')
    old = p.blob(pv)
    p.set_blob(pv, old[:17] + struct.pack('<I', 4) + ellipse(x0, y0, w0 / 2, h0 / 2) + b'\x01')
    flat(mp['Type'], '0')
    flat(mp['Feather'], num(feather))
    flat(mp['Expansion'], num(round(feather * 0.45)))
    flat(mp['Anchor Point'], f'{x0}:{y0}')
    if len(ks) > 1 and any(abs(k[1] - x0) > 1e-4 or abs(k[2] - y0) > 1e-4 for k in ks):
        keyed(mp['Position'], [(round(k[0] * TPS), f'{k[1]}:{k[2]}') for k in ks], point=True)
    else:
        flat(mp['Position'], f'{x0}:{y0}')
    for n, i, base in (('Scale Width', 3, w0), ('Scale Height', 4, h0)):
        if n in mp:
            vals = [100.0 * k[i] / base for k in ks]
            if len(ks) > 1 and any(abs(v - 100) > 0.5 for v in vals):
                keyed(mp[n], [(round(k[0] * TPS), num(round(v, 3))) for k, v in zip(ks, vals)])
            else:
                flat(mp[n], '100.')
    if 'Uniform Scale' in mp:
        flat(mp['Uniform Scale'], 'false')
    for q in mask.iter('Param'):
        e = p.ref(q)
        if e is None or e.findtext('Name') != 'Tracker':
            continue
        tv = e.find('StartKeyframeValue'); bb = p.blob(tv)
        k = bb.find(b'$\x00\x00\x00') + 4
        if k >= 4 and bb[k + 8:k + 9] == b'-' and bb[k + 13:k + 14] == b'-':
            p.set_blob(tv, bb[:k] + str(uuid.uuid4()).encode() + bb[k + 36:])
    log.append(f"✅ بلور {reg.get('label') or 'لوجو'} على V1 ({a:.1f} → {b:.1f}s، فيزر {int(feather)}، {len(ks)} مكان)")
    return True


def apply(proj, job, backup):
    shutil.copy2(proj, backup)
    p = Proj(load(proj))
    donor = Proj(ET.parse(DONOR).getroot())
    seq = next((s for s in p.root.iter('Sequence') if s.get('ObjectUID') == job['seq']), None)
    if seq is None:
        raise RuntimeError('السيكونس مش موجودة في الملف')
    v1 = tracks(p, seq)[0]
    items = [p.ref(t) for t in v1.findall('ClipTrack/ClipItems/TrackItems/TrackItem')]
    items = [(it, clip_info(p, it)) for it in items if it is not None]
    log, done = [], 0
    for reg in regions(job.get('covers') or []):
        hit = False
        for it, info in items:
            if reg.get('file') and info['path'] and norm_path(info['path']) != norm_path(reg['file']) \
                    and os.path.basename(norm_path(info['path'])) != os.path.basename(norm_path(reg['file'])):
                continue
            if add_blur(p, donor, it, info, reg, job.get('amount') or 3, log):
                done += 1; hit = True
        if not hit:
            log.append(f"⚠️ ملقتش كليب على V1 للبلور {reg.get('label') or ''} ({reg['a']:.1f}-{reg['b']:.1f}s)")
    if done:
        save(p.root, proj)
    return dict(ok=True, done=done, log=log)


if __name__ == '__main__':
    try:
        cmd, proj, jobf, backup = sys.argv[1:5]
        with open(jobf, encoding='utf-8') as f:
            job = json.load(f)
        print(json.dumps(apply(proj, job, backup), ensure_ascii=False))
    except Exception as e:
        print(json.dumps(dict(ok=False, error=str(e)), ensure_ascii=False))
        sys.exit(1)
