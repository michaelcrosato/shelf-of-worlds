import json, os, math, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/out'; L = json.load(open(os.environ.get('LAYOUT', HERE + '/layout.json')))
FONT = dict(A='06 02 20 42 46|04 44', B='03 33 42 41 30 00 06 36 45 44 33', C='41 30 10 01 05 16 36 45', D='00 30 41 45 36 06 00', E='40 00 06 46|03 33', F='40 00 06|03 33', G='41 30 10 01 05 16 36 45 43 23', H='00 06|40 46|03 43', I='20 26', J='40 45 36 16 05', K='00 06|40 03 46', L='00 06 46', M='06 00 23 40 46', N='06 00 46 40', O='10 01 05 16 36 45 41 30 10', P='06 00 30 41 42 33 03', R='06 00 30 41 42 33 03|23 46', S='41 30 10 01 02 13 33 44 45 36 16 05', T='00 40|20 26', U='00 05 16 36 45 40', V='00 26 40', W='00 16 23 36 40', X='00 46|40 06', Y='00 23 40|23 26')
FONT['9'] = '42 33 13 02 01 10 30 41 45 36 16 05'
def strokes(text):
    x = 0; out = []
    for ch in text:
        f = FONT.get(ch, ''); nar = ch == 'I'
        for s in f.split('|'):
            if s: out.append([(x + (int(q[0]) - (2 if nar else 0)) / 6, 1 - int(q[1]) / 6) for q in s.split(' ')])
        x += (2.6 if ch == ' ' else 1.5 if nar else 5.5) / 6
    return x - 1.5 / 6, out
def rnd(line, k=.3):
    if len(line) < 3: return [tuple(p) for p in line]
    closed = tuple(line[0]) == tuple(line[-1]); Q = line + [line[1]] if closed else line; o = [] if closed else [tuple(line[0])]
    for i in range(1, len(Q) - 1):
        a, b, c = Q[i - 1], Q[i], Q[i + 1]; la = math.dist(a, b) or 1e-6; lc = math.dist(b, c) or 1e-6; d = min(k * .4, la * .45, lc * .45); p = [b[e] + (a[e] - b[e]) * d / la for e in (0, 1)]; q = [b[e] + (c[e] - b[e]) * d / lc for e in (0, 1)]
        for t in (0, .33, .66, 1): o.append(tuple(p[e] * (1 - t) ** 2 + 2 * b[e] * t * (1 - t) + q[e] * t * t for e in (0, 1)))
    o.append(o[0] if closed else tuple(line[-1])); return o
# where each rendered picture sits on the 2048 sheet: name -> (w, h)
SIZES = {}
for s in L['stalls']: SIZES['board_' + s['id']] = (660, 92)
SIZES['board_kiosk'] = (560, 98); SIZES['board_cart'] = (440, 98)
for i, b in enumerate(L['blades']):
    if b['style'] == 'box': SIZES[f'blade{i}'] = (150, round(150 * b['h'] / b['w']))
for i in range(8): SIZES[f'win{i}'] = (168, 210)
for i in range(6): SIZES[f'post{i}'] = (132, 184)
for i in range(6): SIZES[f'tv{i}'] = (190, 152)
for i in range(4): SIZES[f'noren{i}'] = (210, 124)
SIZES['vend0'] = (300, 540); SIZES['vend1'] = (300, 540); SIZES['bigscreen'] = (900, 594)
def rects(size=2048):
    x = y = row = 0; o = {}
    for n, (w, h) in sorted(SIZES.items(), key=lambda q: -q[1][1]):
        if x + w + 4 > size: x = 0; y += row + 4; row = 0
        o[n] = (x + 2, y + 2, w, h); x += w + 4; row = max(row, h)
    assert y + row <= size, y + row; return o
RECT = rects()
