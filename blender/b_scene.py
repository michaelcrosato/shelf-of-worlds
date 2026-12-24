# The night market, modelled in Blender. Run: python b_scene.py  -> out/market.blend
import bpy, math, random, sys, os, time, colorsys
from mathutils import Matrix, Vector
from b_common import *; from b_kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); T0 = time.time(); RN = random.Random(21); R = RN.uniform; pick = RN.choice
A, G, F = PG('Big'), PG('Small'), PG('Facade')            # Big + Facade get light maps, Small gets light baked per corner
PICS = []                                                # rendered pictures: (name, centre, right, up, glow, lit, kind)
STEEL, DARK, BRASS = (.34, .36, .40), (.055, .06, .07), (.80, .52, .20)
mul = lambda c, k: tuple(v * k for v in c); mix = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b))
FONT_B = bpy.data.fonts.load(bpy.utils.resource_path('LOCAL') + '/datafiles/fonts/Inter.woff2')
def log(*a): print(f'[{time.time() - T0:.0f}s]', *a, flush=True)
def bulb(g, x, y, z, c, r=.035, glow=9): g.push(x, y, z); g.set('plastic', c, glow); g.sphere(r, 7, 4, 1.2, f=lambda a, b, t: (a * (1 - .35 * max(0, t - .5)), b)); g.set('panel', (.1, .1, .1)); g.push(0, r * .95, 0); g.cyl(r * .5, r * .42, r * 1.2, 6, 2); g.pop(); g.pop()
def lantern(g, x, y, z, c, r=.16, glow=2.4, h=1.2):
    g.push(x, y, z); g.set('fabric', c, glow, u=2); n = 12; P = [(r * (.42 + .58 * math.sqrt(max(0, 1 - (j / n * 2 - 1) ** 2 * .93))) * (1 if j % 2 else .945), (j / n * 2 - 1) * r * h) for j in range(n + 1)]
    def col(u, v, i, j): k = (.40 + .85 * math.exp(-((v - .40) ** 2) * 9)) * (1 if j % 2 else .80); return (c[0] * k, c[1] * k * (.72 + .38 * k), c[2] * k)
    g.lathe(P, 12, col); g.set('wood', (.09, .045, .03)); 
    for q, a, b in ((1, .46, .42), (-1, .40, .46)): g.push(0, q * r * h * (.98 if q > 0 else 1.08), 0); g.cyl(r * a, r * b, .03, 12); g.pop()
    g.set('fabric', mul(c, .5)); 
    for i in range(5): t = i / 5 * 6.28; g.tube([(cos(t) * .008, -r * h * 1.06, sin(t) * .008), (cos(t) * .012, -r * h * 1.06 - r * .3, sin(t) * .012), (cos(t) * .018, -r * h * 1.06 - r * .62, sin(t) * .018)], .004, 3)
    g.set('panel', DARK); g.tube(curve([(-r * .3, r * h, 0), (0, r * h + r * .35, 0), (r * .3, r * h, 0)], 6), .004, 4); g.pop()
def shade(g, x, y, z, c, glow=10):
    g.push(x, y, z); g.set('panel', (.10, .16, .15), 0, -.12); g.lathe([(.176, -.004), (.180, .004), (.172, .012), (.150, .055), (.085, .105), (.045, .125), (.036, .150), (.036, .195), (.012, .205)], 20); g.set('plastic', mul(c, .8), 1.7); g.lathe([(.030, .13), (.080, .098), (.145, .048), (.168, .008), (.174, -.003)], 20); g.set('plastic', c, glow); g.push(0, .040, 0); g.sphere(.042, 10, 7, 1.15); g.pop(); g.pop()
def cable(g, a, b, s, r=.012, c=(.03, .03, .035), n=12): g.set('rubber', c); g.tube(sag(a, b, s, n), r, 5 if r > .009 else 4)
def crate(g, w, h, d, tone):
    t = .016; g.set('wood', tone, u=.9)
    for q in (-1, 1):
        for i in range(3): y = -h / 2 + h * (i + .5) / 3; g.push(R(-.002, .002), y, q * (d / 2 - t / 2), 0, 0, R(-.008, .008)); g.box(w, h / 3 - .014, t, .004); g.pop(); g.push(q * (w / 2 - t / 2), y, 0, 0, R(-.008, .008)); g.box(t, h / 3 - .014, d - t * 2, .004); g.pop()
        for e in (-1, 1): g.push(q * (w / 2 - .034), 0, e * (d / 2 - .034)); g.box(.034, h - .008, .034, .004); g.pop()
    for i in range(4): g.push((i - 1.5) * w / 4.1, -h / 2 + .012, 0); g.box(w / 4.6, .012, d - .03, 0); g.pop()
def umbrella(g, r, c, c2=None, glow=.5, ln=.8, n=8):
    for k in range(n):
        a0, a1 = k / n * 2 * PI, (k + 1) / n * 2 * PI; q = c2 if k % 2 and c2 else c; g.set('fabric', q, glow, -.45, u=1)
        def fn(u, v): t = 1 - v; a = a0 + (a1 - a0) * u; b = sin(u * PI); s = t * r * (1 - .085 * b * t); return (cos(a) * s, r * .43 * (1 - t ** 2.2) - .045 * b * t * t, -sin(a) * s)
        g.surf(fn, 6, 7, (r, r), lambda u, v, i, j: mul(q, (.62 + .42 * abs(u - .5) * 2) * (.85 + .3 * v))); g.set('panel', STEEL, 0, -.12); g.tube([(cos(a0) * r * t, r * .43 * (1 - t ** 2.2) - .013, -sin(a0) * r * t) for t in (0, .2, .4, .6, .8, .97)], .0045, 4); g.push(cos(a0) * r, 0, -sin(a0) * r); g.sphere(.009, 6, 4); g.pop(); g.tube([(cos(a0) * r * .5, r * .43 * (1 - .5 ** 2.2) - .016, -sin(a0) * r * .5), (0, r * .10, 0)], .003, 3)
    g.set('panel', STEEL, 0, -.15); y = r * .43; g.push(0, y - ln, 0); g.cyl(.0085, .0085, ln + .07, 7); g.pop(); g.push(0, r * .08, 0); g.cyl(.017, .017, .05, 8); g.pop(); g.set('wood', (.35, .18, .09), 0, -.1); g.tube(curve([(0, y - ln + .12, 0), (0, y - ln, 0), (.028, y - ln - .045, 0), (.065, y - ln - .032, 0), (.074, y - ln + .012, 0)], 10), .0135, 7)
def pic(name, c, r, u, glow=2.2, lit=.3, kind=0): PICS.append((name, tuple(c), tuple(r), tuple(u), glow, lit, kind))
# ------------------------------------------------------------------ stalls
def shell(s):
    w, d, h = s['w'], s['d'], s['h']; tone = dict(noodle=(.52, .20, .12), parts=(.20, .27, .32), umbrella=(.26, .20, .36), fruit=(.34, .42, .24), tanks=(.14, .26, .36), flowers=(.46, .30, .34))[s['id']]; cool = s['id'] in ('parts', 'tanks')
    for g in (A, G): g.push(s['x'], 0, s['z'], s['face'] * PI / 2)
    # deck of separate boards, framed counter with inset panels, plank back wall with battens
    A.set('wood', (.32, .27, .24), u=.6); n = 9
    for i in range(n): A.push(0, .05 + R(-.004, .004), -d / 2 + .15 + (d - .35) * (i + .5) / n); A.box(w - .1, .09, (d - .35) / n - .012, .008); A.pop()
    A.set('panel' if cool else 'wood', tone, u=.5); A.push(0, h / 2, -d / 2 + .1); A.box(w, h, .06, .01); A.pop()
    A.set('wood', mul(tone, .7), u=.8)
    for i in range(5): A.push((i / 4 - .5) * (w - .12), h / 2, -d / 2 + .15); A.box(.07, h, .05, .008); A.pop()
    A.push(0, h - .06, -d / 2 + .16); A.box(w, .09, .06, .008); A.pop()
    for q in (-1, 1):
        A.set('wood', tone, u=.7); A.push(q * (w / 2 - .05), .55, -.15); A.box(.045, 1.1, d - .4, .008); A.pop(); A.set('wood', mul(tone, .7)); A.push(q * (w / 2 - .05), 1.12, -.15); A.box(.08, .05, d - .36, .012); A.pop()
        for z in (-d / 2 + .1, d / 2 - .1): G.set('panel', (.22, .23, .25), 0, -.08, u=.5); G.push(q * (w / 2 - .05), 0, z); G.cyl(.032, .032, h + .15, 10); G.cyl(.085, .07, .018, 10); G.push(0, .10, 0); G.cyl(.042, .042, .05, 10); G.pop(); G.push(0, h - .05, 0); G.cyl(.044, .044, .10, 10); G.pop(); G.pop()
    for z in (-d / 2 + .1, d / 2 - .1): G.tube([(-w / 2 + .02, h + .03, z), (w / 2 - .02, h + .03, z)], .022, 8)
    cz = d / 2 - .36; A.set('wood', mul(tone, .82), u=.8); A.push(0, .47, cz); A.box(w - .12, .84, .52, .01); A.pop(); m = 4 if w < 5 else 5; pw = (w - .12) / m
    for i in range(m):
        x = (i + .5 - m / 2) * pw; A.set('wood', tone, u=.8)
        for yy in (.12, .80): A.push(x, yy, cz + .27); A.box(pw - .006, .10, .035, .008); A.pop()
        for q in (-1, 1): A.push(x + q * (pw / 2 - .045), .46, cz + .27); A.box(.08, .60, .035, .008); A.pop()
        A.set('wood', mul(tone, 1.15), u=.8); A.push(x, .46, cz + .262); A.box(pw - .22, .52, .018, .010); A.pop()
    A.set('panel', (.56, .58, .60), 0, -.14, u=.7); A.push(0, .945, cz + .02); A.box(w - .02, .042, .70, .012); A.pop(); A.push(0, .915, cz + .365); A.box(w - .02, .06, .018, .006); A.pop()
    G.set('panel', mul(BRASS, .75), 0, -.22, .3); G.tube([(-w / 2 + .1, .15, d / 2 + .02), (w / 2 - .1, .15, d / 2 + .02)], .018, 8); 
    for i in range(4): x = (i / 3 - .5) * (w - .4); G.tube([(x, .15, d / 2 + .02), (x, .15, d / 2 - .08)], .010, 6)
    # canopy: one sheet of cloth, pinned to the frame and dropped by the cloth simulation
    n = round((w + .5) / .36); W = w + .5; z0, z1 = -d / 2 - .12, d / 2 + .72; nu, nv, nd = n * 4, 14, 4; pts, pins = [], []; ribs = [0, round(nu / 3), round(nu * 2 / 3), nu]; Y = lambda v: h + .10 + .46 * v ** .85
    for j in range(nd + nv + 1):
        for i in range(nu + 1):
            u = i / nu; x = (u - .5) * W
            if j < nd: f = (i % 4) / 4; e = math.sqrt(max(0, 1 - (2 * f - 1) ** 2 * .92)); k = (nd - j) / nd; pts.append((x, Y(0) - .29 * k * (.42 + .58 * e if k > .6 else 1 - .12 * (1 - e)), z1 + .02))
            else:
                v = (j - nd) / nv; slack = 1.0 + .02 * abs(sin(u * PI * 3)); pts.append((x, Y(v) + .035 * abs(sin(u * PI * 3)) * sin(v * PI), z1 + (z0 - z1) * v))
                if j in (nd, nd + nv) or i in ribs: pins.append(len(pts) - 1)
    pts = cloth(pts, nu, nd + nv, pins, 34, (0, 0, .5) if s['face'] else (0, 0, 0), stiff=3., mass=.42, shrink=-.035)
    c1, c2 = s['canopy'], s['canopy2']; B = A
    def ccol(u, v, i, j): c = c2 if (int(min(.99999, (i + .5) / nu) * n)) % 2 else c1; return mul(c, .55 if j < 1 else 1.)
    A.set('fabric', (1, 1, 1), .05, -.15, u=1.2); A.grid(pts, nu, nd + nv, (W, d + 1.), ccol); A.set('fabric', (1, 1, 1), .10, -.05, u=1.2); q_ = [(p[0], p[1] - .009, p[2] - (.006 if j < nd else 0)) for j in range(nd + nv + 1) for p in reversed(pts[j * (nu + 1):(j + 1) * (nu + 1)])]; A.grid(q_, nu, nd + nv, (W, d + 1.), lambda u, v, i, j: ccol(0, 0, nu - 1 - i, j)); CANOPY.append((s, pts, nu, nd + nv, nd))
    G.set('panel', (.20, .21, .22), 0, -.1); top = lambda u, v: ((u - .5) * W, Y(v) - .022, z1 + (z0 - z1) * v)
    for i in ribs: G.tube([top(i / nu, k / 6) for k in range(7)], .014, 7)
    for v in (0, .5, 1): G.tube([top(k / 8, v) for k in range(9)], .013, 7)
    # sign: a steel light box with a rendered face, visor and brackets
    bw, bh = min(w * .78, 3.6), .46; A.push(0, h + .44, d / 2 + .60, 0, -.10); A.set('panel', (.07, .075, .085), 0, -.1, u=.6)
    A.push(0, 0, -.02); A.box(bw + .06, bh + .06, .12, .012); A.pop()
    for q in (-1, 1): A.push(0, q * (bh / 2 + .025), .02); A.box(bw + .10, .05, .17, .010); A.pop(); A.push(q * (bw / 2 + .025), 0, .02); A.box(.05, bh + .10, .17, .010); A.pop()
    A.push(0, bh / 2 + .07, .09, 0, .25); A.box(bw + .14, .018, .20, .006); A.pop(); c = A.P(0, 0, .052); pic('board_' + s['id'], c, A.D(bw, 0, 0), A.D(0, bh, 0), 2.1, .3, 1 if s['id'] == 'parts' else 0); A.pop()
    for q in (-.4, .4): G.set('panel', DARK); G.tube([(q * bw, h + .05, d / 2 + .10), (q * bw, h + .20, d / 2 + .45), (q * bw, h + .34, d / 2 + .54)], .014, 6)
    k = 2 if w < 5 else 3; lc = (.72, .88, 1) if cool else (.88, .72, 1) if s['id'] == 'umbrella' else (1, .74, .42)
    for j in range(k): x = ((j + .5) / k - .5) * w * .86; y = h - .42; shade(G, x, y, .25, lc); cable(G, (x, y + .2, .25), (x + .02, h + .36, .2), 0, .006, n=3)
    cable(G, (-w / 2 + .1, h + .06, .24), (w / 2 - .1, h + .06, .24), .10, .007); return w, d, h, cz
def done():
    for g in (A, G): g.pop()
def bottle(g, x, y, z, c, h=.23, r=.036, glow=0): g.push(x, y, z, R(0, 6)); g.set('plastic', c, glow, -.34); g.lathe([(.0005, 0), (r * .9, 0), (r, .008), (r, h * .55), (r * .86, h * .64), (r * .38, h * .78), (r * .33, h * .93), (r * .42, h), (.0005, h)], 9); g.set('card', pick([(.85, .80, .66), (.7, .12, .1), (.12, .3, .45)])); g.push(0, h * .16, 0); g.lathe([(r * 1.015, 0), (r * 1.015, h * .30)], 9); g.pop(); g.pop()
def noodle(s):
    w, d, h, cz = shell(s)
    for x, r, ph in ((-1.3, .26, .42), (-.62, .21, .34), (1.18, .28, .40)):
        G.push(x, .966, cz - .06); G.set('panel', (.64, .66, .69), 0, -.24, .25); G.lathe([(.0005, .004), (r * .96, .004), (r, .02), (r, ph * .3), (r * 1.006, ph * .31), (r, ph * .33), (r, ph - .03), (r + .008, ph - .012), (r + .024, ph - .004), (r + .026, ph + .010), (r + .010, ph + .014), (r - .012, ph + .004), (r - .018, ph - .09)], 26)
        G.set('plastic', (.86, .50, .20), .20, -.32); G.push(0, ph - .092, 0); G.lathe([(.0005, .004), (r * .5, .001), (r - .018, .003)], 20); G.pop()
        for i in range(10): a, q = R(0, 6.28), R(0, r * .75); G.set('plastic', pick([(.95, .62, .25), (.35, .55, .16), (.92, .84, .62)]), .1, -.2); G.push(cos(a) * q, ph - .088, sin(a) * q, R(0, 3)); G.sphere(R(.012, .030), 7, 5, .45); G.pop()
        G.set('panel', STEEL, 0, -.2)
        for a in (-1, 1): G.tube(curve([(a * (r - .002), ph * .74, -.075), (a * (r + .05), ph * .77, -.065), (a * (r + .064), ph * .78, 0), (a * (r + .05), ph * .77, .065), (a * (r - .002), ph * .74, .075)], 10), .0095, 6)
        G.tube(curve([(r * .35, ph - .11, .02), (r * .7, ph + .08, .03), (r * .98, ph + .27, .05), (r * 1.03, ph + .30, .055)], 8), .0075, 6); G.push(r * .35, ph - .10, .02); G.sphere(.045, 10, 6, .6); G.pop(); G.pop()
    def bowl(x, z, c, full, y=.967):
        G.push(x, y, z, R(0, 6)); G.set('plastic', c, 0, -.28); G.lathe([(.0005, .010), (.040, .010), (.045, 0), (.053, .004), (.080, .032), (.103, .064), (.114, .090), (.108, .090), (.090, .054), (.0005, .022)], 16)
        if full:
            G.set('plastic', (.72, .36, .11), .05, -.36); G.push(0, .066, 0); G.lathe([(.0005, .002), (.097, .002)], 20); G.pop(); G.set('plastic', (.96, .80, .48), .05, -.05)
            for i in range(13): a, r, t = R(0, 6.3), R(.015, .055), R(1.2, 2.6); G.tube(curve([(cos(a + t * e / 4) * r * (1 + .3 * sin(e * 2 + i)), .070 + .014 * sin(e / 4 * PI) + R(0, .004), sin(a + t * e / 4) * r) for e in range(5)], 7), .0046, 4)
            G.set('plastic', (.98, .97, .92), 0, -.2); G.push(.045, .076, .012, .3, .45); G.lathe([(.0005, 0), (.024, 0), (.028, .008), (.024, .016), (.0005, .017)], 14); G.set('plastic', (.98, .52, .08), .12, -.2); G.push(0, .016, 0); G.sphere(.014, 9, 5, .5); G.pop(); G.pop()
            for i in range(3): G.set('plastic', mix((.70, .34, .24), (.90, .68, .52), i / 2), 0, -.1); G.push(-.035, .080 + i * .003, -.02 + i * .022, .4, .3); G.lathe([(.0005, 0), (.026, 0), (.030, .004), (.026, .008), (.0005, .008)], 12); G.pop()
            G.set('plastic', (.13, .46, .14))
            for i in range(12): G.push(R(-.05, .04), .082 + R(0, .008), R(-.05, .05), R(0, 3), R(-.6, .6), PI / 2); G.lathe([(.0052, 0), (.0052, .006)], 6); G.pop()
            G.set('wood', (.5, .22, .09), 0, -.2); [G.tube([(-.14, .094, z2), (.10, .115, z2 + .02)], lambda t: .0042 - .0016 * t, 5) for z2 in (.03, .046)]
        G.pop()
    bowl(.02, cz + .12, (.10, .16, .30), True); bowl(.42, cz + .15, (.62, .10, .08), True); bowl(-2.05, cz + .12, (.10, .16, .30), True); [bowl(2.1 + R(-.004, .004), cz - .02, (.85, .84, .78) if i % 2 else (.10, .16, .30), False, .967 + i * .031) for i in range(8)]; [bowl(1.82 + R(-.004, .004), cz - .1, (.85, .84, .78), False, .967 + i * .031) for i in range(5)]
    for i in range(6): bottle(G, .70 + i * .072, .967, cz - .02 + (i % 2) * .06, pick([(.30, .05, .03), (.62, .12, .05), (.55, .42, .12), (.08, .05, .04), (.10, .30, .12)]), R(.17, .25), .028)
    G.set('plastic', (.16, .10, .07), 0, -.1); G.push(-.25, .967, cz + .20); G.lathe([(.0005, 0), (.034, 0), (.038, .09), (.034, .09), (.030, .01)], 12); G.set('wood', (.6, .4, .22)); [G.tube([(R(-.015, .015), .01, R(-.015, .015)), (R(-.04, .04), .20, R(-.04, .04))], .003, 4) for _ in range(9)]; G.pop()
    # half curtain: four strips of cloth, blown a little by the simulation
    for i in range(4):
        cw = 1.04 * w / 5.2; x = (i - 1.5) * 1.12 * w / 5.2; nu, nv = 14, 8; P = [(x + (a / nu - .5) * cw * (1 - .02 * b / nv), h + .05 - .53 * b / nv, d / 2 - .06 + .012 * sin(a * 1.4 + i) * (b / nv)) for b in range(nv + 1) for a in range(nu + 1)]; Q = cloth(P, nu, nv, [a for a in range(0, nu + 1, 2)], 26, (.15, 0, .8 - .5 * (i % 2)), stiff=1.5, mass=.2, shrink=-.05); NOREN.append((f'noren{i}', [A.P(*p) for p in Q], nu, nv))
    G.set('wood', (.42, .22, .12), 0, -.1); G.tube([(-w / 2 + .1, h + .06, d / 2 - .06), (w / 2 - .1, h + .06, d / 2 - .06)], .017, 8)
    for x in (-w / 2 + .12, w / 2 - .12):
        for i in range(2): lantern(G, x, h - .28 - i * .46, d / 2 + .58, (1, .20, .09), .15, 2.5, 1.15)
    for y in (1.35, 1.75, 2.12):
        A.set('wood', (.44, .23, .13), u=.8); A.push(0, y, -d / 2 + .30); A.box(w - .5, .030, .28, .006); A.pop(); G.set('panel', DARK)
        for k in range(5): x = (k / 4 - .5) * (w - .8); G.tube([(x, y - .015, -d / 2 + .17), (x, y - .015, -d / 2 + .40)], .007, 4); G.tube([(x, y - .10, -d / 2 + .17), (x, y - .02, -d / 2 + .36)], .006, 4)
        x = -w / 2 + .36
        while x < w / 2 - .36:
            t = R(0, 1); z = -d / 2 + .30 + R(-.03, .03)
            if t < .35: bottle(G, x, y + .015, z, pick([(.10, .28, .12), (.40, .20, .06), (.55, .60, .62), (.62, .10, .06)]), R(.18, .27), R(.028, .038)); x += .085
            elif t < .6: c = pick([(.75, .15, .08), (.85, .70, .30), (.12, .30, .28), (.80, .78, .70)]); r = R(.042, .058); G.push(x, y + .015, z); G.set('plastic', c, 0, -.15); q = R(.09, .15); G.lathe([(.0005, 0), (r, 0), (r, q), (r * .8, q + .012)], 14); G.set('panel', BRASS, 0, -.2); G.push(0, q + .01, 0); G.lathe([(r * .82, 0), (r * .86, .004), (r * .86, .022), (r * .8, .028), (.0005, .030)], 14); G.pop(); G.pop(); x += r * 2 + .03
            elif t < .85: G.push(x + .02, y + .075, z, R(-.1, .1)); G.set('card', pick([(.80, .62, .40), (.72, .20, .14), (.24, .36, .52), (.82, .78, .66)])); G.box(.11, R(.10, .15), .08, .003); G.pop(); x += .135
            else: [bowl(x + .06, z, pick([(.85, .84, .78), (.10, .16, .30)]), False, y + .015 + k * .031) for k in range(RN.randint(1, 3))]; x += .25
    for z in (-1.4, 0, 1.5):
        G.push(-z, 0, d / 2 + .38); G.set('panel', (.34, .35, .37), 0, -.18); G.lathe([(.0005, 0), (.150, 0), (.156, .008), (.150, .018), (.05, .034), (.026, .05), (.022, .07), (.022, .54), (.06, .55)], 20); G.tube([(cos(i / 20 * 2 * PI) * .13, .20, sin(i / 20 * 2 * PI) * .13) for i in range(21)], .0105, 6); [G.tube([(cos(a) * .13, .20, sin(a) * .13), (cos(a) * .02, .22, sin(a) * .02)], .006, 5) for a in (0, 2.1, 4.2)]
        G.push(0, .545, 0); G.set('panel', (.6, .6, .62), 0, -.25); G.lathe([(.166, .004), (.172, .012), (.172, .026), (.166, .034)], 24); G.set('fabric', (.64, .09, .06), 0, -.38, u=2); G.lathe([(.0005, 0), (.15, 0), (.166, .012), (.170, .036), (.160, .060), (.12, .076), (.02, .076), (.0005, .072)], 24); G.pop(); G.pop()
    done()
def parts(s):
    w, d, h, cz = shell(s); A.set('panel', (.28, .31, .34), 0, -.05, u=.8)
    for y in (1.25, 1.72, 2.16): A.push(0, y, -d / 2 + .36); A.box(w - .3, .028, .42, .005); A.pop(); A.push(0, y - .02, -d / 2 + .565); A.box(w - .3, .055, .012, .004); A.pop()
    n = [0]
    def tv(x, y, z, a, b, ry=0, rx=0):
        c = pick([(.16, .17, .18), (.42, .40, .34), (.10, .12, .16), (.55, .52, .46), (.40, .16, .10)]); G.push(x, y, z, ry, rx); G.set('plastic', c, 0, -.05); G.box(a, b, a * .5, .022); G.push(0, -b * .02, -a * .36); G.box(a * .82, b * .80, a * .3, .03); G.pop(); G.push(0, -b * .02, -a * .56); G.box(a * .5, b * .5, a * .14, .02); G.pop(); f = a * .25
        for sx, sy, W2, H2 in ((-.05, .455, .88, .07), (-.05, -.43, .88, .10), (-.465, 0, .055, .86), (.41, 0, .15, .86)): G.push(sx * a, sy * b, f + .010); G.box(W2 * a, H2 * b, .030, .010); G.pop()
        G.set('plastic', DARK, 0, -.3)
        for i in range(2): G.push(a * .415, b * (.26 - i * .17), f + .022, 0, PI / 2); G.lathe([(.0005, .0), (.013, .0), (.014, .010), (.010, .014), (.0005, .014)], 10); G.pop()
        for i in range(5): G.push(a * .415, b * (-.06 - i * .045), f + .024); G.box(a * .09, .005, .006, 0); G.pop()
        G.set('plastic', (1, .2, .1), 4); G.push(a * .415, -b * .36, f + .026); G.sphere(.006, 6, 4); G.pop(); pic(f'tv{n[0] % 6}', G.P(-a * .05, .012 * b, f + .006), G.D(a * .80, 0, 0), G.D(0, b * .80, 0), 1.7, .1, 4); n[0] += 1; G.set('panel', STEEL)
        if n[0] % 3 == 0: [G.tube([(0, b / 2, -a * .1), (q * .16, b / 2 + .24, -a * .12)], .0028, 4) for q in (-1, 1)]
        G.pop()
    for y, hh in ((1.265, .40), (1.735, .36)):
        x = -w / 2 + .32
        while x < w / 2 - .3: a = R(.34, .52); b = hh * R(.82, 1); tv(x + a / 2, y + b * .5, -d / 2 + .40, a, b, R(-.14, .14)); x += a + .05
    tv(-1.25, 1.165, cz + .02, .46, .38, .15); tv(1.15, 1.13, cz + .0, .38, .32, -.2)
    for i in range(4):
        x = -.62 + i * .36; G.push(x, .985, cz + .10, 0, .10); c = pick([(.70, .16, .10), (.12, .32, .55), (.75, .58, .10)]); G.set('plastic', c, 0, -.1); G.push(0, -.012, 0); G.box(.32, .008, .36, .002); G.pop()
        for q in (-1, 1): G.push(q * .155, .004, 0); G.box(.010, .035, .36, .003); G.pop(); G.push(0, .004, q * .175); G.box(.32, .035, .010, .003); G.pop()
        G.push(0, 0, 0); G.box(.008, .028, .35, .002); G.pop()
        for k in range(22):
            G.set('panel' if k % 3 else 'plastic', pick([(.75, .5, .2), (.6, .62, .66), (.1, .1, .1), (.8, .2, .1), (.1, .5, .3)]), 3 if k % 11 == 0 else 0, -.1); G.push(R(-.13, .13), .006, R(-.15, .15), R(0, 3), R(0, 1.5)); t = k % 4
            if t == 0: G.lathe([(.006, 0), (.014, 0), (.016, .005), (.014, .010), (.006, .010)], 8)
            elif t == 1: G.box(R(.02, .045), .010, R(.02, .04), .003)
            elif t == 2: G.cyl(.010, .010, R(.02, .04), 8)
            else: G.box(.05, .003, .035, 0); G.set('plastic', DARK); G.push(0, .005, 0); G.box(.018, .006, .018, 0); G.pop()
            G.pop()
        G.pop()
    for i in range(7):
        x = -1.5 + i * .5; y = h - .42 - R(0, .12); z = d / 2 - .1; G.set('rubber', pick([(.6, .08, .06), (.05, .05, .06), (.08, .25, .5), (.75, .6, .08)]), 0, -.2); G.tube([(x + cos(j / 11 * 2 * PI) * (.11 + .006 * sin(j * 1.7)), y + sin(j / 11 * 2 * PI) * (.15 + .006 * cos(j * 1.3)), z + .010 * (j / 11 - 1.5)) for j in range(33)], .0085, 4); G.set('rubber', DARK); G.tube([(x + cos(a) * .017, y + .15 + sin(a) * .024, z) for a in [q / 8 * 2 * PI for q in range(9)]], .005, 4); cable(G, (x, y + .17, z), (x, h + .03, z), 0, .003, n=2)
    G.push(1.65, .967, cz + .04, -.5); Y2, DK = (.86, .54, .08), (.10, .10, .11); G.set('panel', DK, 0, -.1); G.lathe([(.0005, 0), (.115, 0), (.115, .02), (.085, .03), (.08, .075), (.0005, .08)], 20); G.set('panel', Y2, 0, -.16); G.push(0, .14, 0, 0, PI / 2); G.push(0, -.055, 0); G.cyl(.058, .058, .11, 18); G.pop(); G.pop(); G.push(0, .14, 0, 0, 0, .5); G.push(0, .16, 0); G.box(.068, .26, .075, .020); G.pop(); G.push(0, .32, 0, 0, 0, -1.4); G.set('panel', DK, 0, -.15); G.push(0, 0, -.055, 0, PI / 2); G.cyl(.050, .050, .11, 16); G.pop(); G.set('panel', Y2, 0, -.16); G.push(0, .14, 0); G.box(.048, .22, .055, .016); G.pop(); G.push(0, .28, 0); G.set('panel', DK, 0, -.15); G.sphere(.036, 12, 8)
    for q in (-1, 1): G.push(q * .022, .045, 0, 0, 0, q * -.3); G.box(.010, .06, .020, .003); G.push(-q * .008, .05, 0, 0, 0, q * .5); G.box(.010, .05, .018, .003); G.pop(); G.pop()
    for _ in range(4): G.pop()
    cable(G, (1.62, 1.1, cz - .06), (1.5, .97, cz - .2), .05, .006); done()
def umb(s):
    w, d, h, cz = shell(s); cols = [(1, .25, .42), (.25, .80, 1), (1, .72, .20), (.55, .35, 1), (.30, 1, .62)]
    for i, (x, y, z, r, rx, rz) in enumerate(((-1.35, 2.02, .72, .42, .5, .1), (-.42, 2.14, .86, .46, .3, -.15), (.55, 2.04, .80, .43, .45, .1), (1.42, 2.1, .70, .42, .3, -.2), (-1.0, 1.75, -.45, .40, 1.25, 0), (.05, 1.72, -.5, .44, 1.3, .1), (1.08, 1.74, -.45, .40, 1.2, 0))): c = cols[i % 5]; G.push(x, y, z, R(0, 1), rx, rz); umbrella(G, r, c, mix(c, (1, 1, 1), .5) if i % 2 else None, .7, .62); G.pop()
    for x in (-1.2, 0, 1.2):
        G.push(x, .967, d / 2 - .32); G.set('panel', (.26, .26, .30), 0, -.1); G.lathe([(.0005, 0), (.13, 0), (.134, .01), (.150, .29), (.158, .30), (.158, .315), (.145, .315), (.128, .02)], 20)
        for k in range(8):
            a = k / 8 * 6.28; c = cols[k % 5]; G.push(cos(a) * .075, .05, sin(a) * .075, a, sin(a) * .2, -cos(a) * .2); G.set('fabric', mul(c, .7), .08, -.4, u=2); m = 10; G.grid([(cos(q / m * 2 * PI) * r2 * (1 if q % 2 else .62), y2, sin(-q / m * 2 * PI) * r2 * (1 if q % 2 else .62)) for r2, y2 in ((.010, 0), (.030, .09), (.040, .30), (.026, .40), (.010, .47)) for q in range(m)], m, 4, (.2, .47), closed=True); G.set('fabric', mul(c, .4), 0, -.2); G.push(0, .33, 0); G.lathe([(.034, 0), (.034, .018)], 8); G.pop(); G.set('wood', (.36, .18, .08), 0, -.15); G.tube(curve([(0, .44, 0), (0, .55, 0), (.012, .585, 0), (.036, .597, 0), (.058, .57, 0)], 9), .0105, 6); G.pop()
        G.pop()
    # rain capes on hangers, draped by simulation
    G.set('panel', STEEL); G.tube([(-w / 2 + .15, 2.02, -d / 2 + .30), (w / 2 - .15, 2.02, -d / 2 + .30)], .012, 7)
    for k in range(5):
        c = [(.80, .62, .12), (.62, .12, .16), (.16, .34, .52), (.70, .70, .72), (.18, .44, .34)][k]; x = -1.35 + k * .68; nu, nv = 24, 12; P = []
        for b in range(nv + 1):
            v = b / nv
            for a in range(nu + 1): t = (a / nu - .5) * 2 * PI * .97; r = .13 + .10 * v + .02 * sin(t * 6) * v; P.append((x + sin(t) * r * (1.25 if v > .1 else 1.45 - v), 1.96 - .88 * v - .05 * abs(sin(t)) * (1 - v), -d / 2 + .30 + cos(t) * r * .55))
        Q = cloth(P, nu, nv, list(range(nu + 1)), 24, (0, 0, .1), stiff=2.5, mass=.3); A.set('plastic', c, .03, -.14); A.grid(Q, nu, nv, (.9, .9)); G.set('panel', STEEL); G.tube(curve([(x - .19, 1.93, -d / 2 + .30), (x, 1.985, -d / 2 + .30), (x + .19, 1.93, -d / 2 + .30)], 6), .005, 4); G.tube(curve([(x, 1.98, -d / 2 + .3), (x, 2.02, -d / 2 + .3), (x + .02, 2.04, -d / 2 + .3), (x + .025, 2.02, -d / 2 + .3)], 6), .004, 4)
    done()
def apple(g, r, c, sy, glow, kind):
    g.set('plastic', c, glow, -.14, u=3); n, m = (10, 6) if r > .055 else (8, 5)
    def shp(a, b, t): k = b / (r * sy); return (a * (1 + .10 * k), b - (.30 * r * math.exp(-(a / r * 3.2) ** 2) if k > 0 else -.16 * r * math.exp(-(a / r * 3.4) ** 2)))
    def col(u, v, i, j): k = .72 + .42 * v; q = mix(c, (c[0] * .9, min(1, c[1] * 1.5 + .06), c[2] * .7), max(0, v - .72) * 2.2); return mul(q, k)
    g.sphere(r, n, m, sy, col, shp); g.set('wood', (.20, .13, .06)); g.tube([(0, r * sy * .68, 0), (.004, r * sy * .98, .003), (.010, r * sy * 1.14, .004)], .0032, 4)
def dragon(g, r, c, glow):
    g.set('plastic', c, glow, -.10, u=3); g.sphere(r, 9, 6, 1.18, lambda u, v, i, j: mul(c, .7 + .4 * v))
    for k in range(10): a = k * 2.4; v = -.5 + k / 10 * 1.35; q = r * math.sqrt(max(.05, 1 - (v * .85) ** 2)); g.set('plastic', mix(c, (.45, .85, .25), .65), glow * .5); g.push(cos(a) * q * .97, v * r, sin(a) * q * .97, -a, 0, -.75 + .35 * v); g.surf(lambda u, t: ((u - .5) * r * .5 * (1 - t) * .0 + .012 * sin(t * PI), t * r * .55, (u - .5) * r * .55 * (1 - t ** 1.4)), 1, 2); g.pop()
def fruit(s):
    w, d, h, cz = shell(s); kinds = [((1, .36, .05), .062, 1.), ((.80, .07, .07), .055, .92), ((.95, .70, .08), .056, 1.25), ((.42, .70, .10), .060, .92), ((.90, .10, .40), .076, 1.2), ((.40, .10, .48), .040, 1.1), ((1, .50, .28), .062, .92), ((.98, .84, .20), .068, .82)]; k = 0
    for row, y, z, rx in ((0, .72, d / 2 + .16, .42), (1, 1.08, d / 2 - .26, .36)):
        for i in range(6):
            x = (i - 2.5) * .63; c, r, sy = kinds[(k * 3 + row) % 8]; gl = .8 if k % 5 == 1 else .03; k += 1; G.push(x, y, z, R(-.02, .02), rx); crate(G, .58, .16, .46, (.80, .62, .42)); nx, nz = int(.5 / (r * 2.05)), int(.40 / (r * 2.05))
            for lay in range(2):
                for a in range(nx - lay):
                    for b in range(nz - lay): v = R(.78, 1.12); c3 = (min(1, c[0] * v), min(1, c[1] * v * R(.85, 1.1)), c[2] * v); G.push((a - (nx - lay - 1) / 2) * r * 2.08 + R(-.006, .006), -.03 + r * .7 + lay * r * 1.45, (b - (nz - lay - 1) / 2) * r * 2.08 + R(-.006, .006), R(0, 6), R(-.5, .5), R(-.5, .5)); dragon(G, r, c3, gl) if r > .07 else apple(G, r, c3, sy, gl, 0); G.pop()
            G.pop()
    G.set('wood', (.38, .31, .20)); [(G.push(x, .32, d / 2 + .16), G.box(.05, .62, .05, .006), G.pop()) for x in (-1.6, 0, 1.6)]; G.push(0, .60, d / 2 + .10, 0, .42); G.box(w - .3, .03, .42, .006); G.pop()
    for i in range(6):
        x = -1.45 + i * .58; y = h - .42; G.set('rubber', (.32, .24, .12)); G.tube([(x, h + .04, .55), (x, y, .55)], .005, 4)
        if i % 2:
            G.set('wood', (.35, .28, .10)); G.push(x, y - .01, .55); G.sphere(.022, 8, 6); G.pop()
            for t in range(9): a = t / 9 * 2.6 - 1.3; b = .02 * (t % 2); G.set('plastic', mix((.95, .72, .08), (.72, .76, .10), R(0, 1)), .03, -.1); prof = lambda q: .021 * (sin(min(1, q * 1.08) * PI) ** .45 * .9 + .14); G.tube(curve([(x, y, .55), (x + sin(a) * .055, y - .06, .59 + b), (x + sin(a) * .10, y - .14, .615 + b), (x + sin(a) * .115, y - .215, .585 + b)], 8), prof, 6)
        else:
            for t in range(8): G.push(x + (.026 if t % 2 else -.026), y - t * .055, .55 + (t % 3 - 1) * .02, R(0, 6), R(-.5, .5)); G.set('plastic', (.88, .84, .78) if t % 2 else (.58, .10, .14), 0, -.1); n = 10; G.grid([(cos(q / n * 2 * PI) * r2 * (1 + .07 * (q % 2)), y2, -sin(q / n * 2 * PI) * r2 * (1 + .07 * (q % 2))) for r2, y2 in ((.004, -.028), (.026, -.020), (.034, -.002), (.026, .018), (.008, .032), (.004, .055)) for q in range(n)], n, 5, (.1, .1), closed=True); G.pop()
    for y in (1.3, 1.8):
        A.set('wood', (.42, .35, .24), u=.8); A.push(0, y, -d / 2 + .30); A.box(w - .4, .03, .30, .006); A.pop(); x = -w / 2 + .3
        while x < w / 2 - .3: c = pick([(.95, .45, .10), (.80, .12, .10), (.55, .75, .15), (.92, .78, .20), (.55, .16, .40)]); r = R(.044, .058); q = R(.10, .15); G.push(x, y + .015, -d / 2 + .30 + R(-.03, .05)); G.set('plastic', mul(c, .8), .05, -.36); G.lathe([(.0005, 0), (r, 0), (r + .002, .01), (r + .002, q), (r * .78, q + .018)], 11); G.set('fabric', pick([(.7, .1, .1), (.85, .8, .7), (.2, .4, .5)]), u=3); G.push(0, q + .014, 0); G.lathe([(r * 1.12, -.006), (r * .9, .006), (r * .86, .020), (.0005, .026)], 11); G.pop(); G.pop(); x += r * 2 + R(.02, .10)
    # paper bags and a hanging scale
    G.push(1.62, .967, cz + .0, .3); G.set('card', (.66, .48, .30)); G.push(0, .13, 0); G.box(.17, .26, .11, .004); G.pop(); G.pop(); G.push(.3, h - .30, .62); G.set('panel', (.75, .77, .8), 0, -.2); G.push(0, 0, -.02, 0, PI / 2); G.cyl(.09, .09, .04, 22); G.pop(); G.set('plastic', (.95, .95, .9), .15); G.push(0, 0, .022, 0, PI / 2); G.cyl(.075, .075, .004, 22); G.pop(); G.set('panel', STEEL, 0, -.2); [G.tube([(0, -.09, 0), (q * .12, -.34, z2)], .003, 3) for q in (-1, 1) for z2 in (-.08, .08)]; G.push(0, -.36, 0); G.lathe([(.0005, 0), (.12, .006), (.155, .035), (.150, .036), (.115, .012), (.0005, .006)], 22); G.pop(); G.tube([(0, .09, 0), (0, .30, 0)], .004, 4); G.pop(); done()
TANKS = []
def tanks(s):
    w, d, h, cz = shell(s); f = d / 2 + .22; n = [0]
    def tank(x, y, z, a, b, c, pal):
        G.push(x, y, z); G.set('panel', (.11, .12, .14), 0, -.14)
        for v in (-1, 1):
            for q, D2, X, Z in ((-1, 1, 0, 1), (1, 1, 0, -1)): G.push(0, v * (b / 2 - .005), Z * c / 2); G.box(a + .03, .035, .025, .006); G.pop()
            for q in (-1, 1): G.push(q * a / 2, v * (b / 2 - .005), 0); G.box(.025, .035, c + .03, .006); G.pop(); G.push(q * a / 2, 0, v * c / 2); G.box(.018, b, .018, .004); G.pop()
        G.push(0, b / 2 + .035, 0); G.box(a * .92, .045, c * .72, .014); G.pop(); deep = [(.01, .10, .26), (.01, .20, .16), (.10, .04, .26)][pal]; lite = [(.15, .75, 1.), (.15, 1., .62), (.75, .40, 1.)][pal]; I = a / 2 - .012; J = b / 2 - .02; K = c / 2 - .012
        wc = lambda u, v, i, j: mix(deep, lite, max(0, min(1, v)) ** 1.6 * .62 + .03)
        G.set('plastic', lite, .85, .2); G.surf(lambda u, v: ((u - .5) * 2 * I, (v - .5) * 2 * J, -K), 8, 6, col=wc)
        for q in (-1, 1): G.surf(lambda u, v: (q * I, (v - .5) * 2 * J, q * (u - .5) * -2 * K), 3, 6, col=wc)
        G.set('plastic', lite, 1.0, .2); G.surf(lambda u, v: ((u - .5) * 2 * I, J + .004 * sin(u * 30) * cos(v * 20), (v - .5) * -2 * K), 12, 4, col=lambda u, v, i, j: mul(lite, .8 + .4 * R(0, 1)))
        # gravel bed, rocks, weed: all real shapes
        bed = lambda u, v: ((u - .5) * 2 * I, -J + .035 + .030 * sin(u * 5 + n[0]) * (1 - v * .5) + .006 * sin(u * 41) * cos(v * 23), (.5 - v) * 2 * K); G.set('concrete', mul(mix((.62, .5, .36), lite, .3), .9), .18, u=3); G.surf(bed, 18, 5, (a, c))
        for i in range(5): r = R(.03, .075); G.push(R(-I * .8, I * .8), -J + .05, R(-K * .5, K * .4), R(0, 6), R(-.4, .4)); G.set('concrete', mix(pick([(.32, .30, .30), (.45, .36, .30), (.22, .26, .30)]), lite, .2), .10, u=2); ph = R(0, 9); m = 9; G.grid([(cos(q / m * 2 * PI) * r2 * r * (1 + .22 * sin(q * 2.3 + ph + y2 * 3)), y2 * r, -sin(q / m * 2 * PI) * r2 * r * (.8 + .2 * cos(q * 1.7 + ph))) for r2, y2 in ((.05, -.6), (.9, -.5), (1.1, 0), (.75, .55), (.05, .75)) for q in range(m)], m, 4, (.2, .2), closed=True); G.pop()
        for i in range(8):
            X, Z, H2 = R(-I * .9, I * .9), R(-K * .6, K * .3), R(.18, b * .72); g2 = mix((.05, .40, .12), (.25, .55, .10), R(0, 1)) if i % 3 else mix((.55, .10, .12), (.6, .2, .4), R(0, 1)); G.set('plastic', mix(g2, lite, .2), .22)
            for q in range(3): a2 = R(0, 6.28); G.surf(lambda u, v: (X + cos(a2) * .02 * q + .035 * sin(v * 5 + a2) * v + (u - .5) * .026 * cos(a2) * sin(min(1, v + .12) * PI) ** .6, -J + .04 + v * H2 * (1 - .15 * q), Z + .03 * cos(v * 4 + a2) * v + (u - .5) * .026 * sin(a2) * sin(min(1, v + .12) * PI) ** .6), 1, 7, col=lambda u, v, i, j: mul(mix(g2, lite, .2), .5 + .7 * v))
        TANKS.append(dict(c=G.P(0, 0, 0), i=[I, J, K], ry=0, face=s['face'], pal=pal)); G.pop(); n[0] += 1
    tank(-1.14, .72, f, 1.35, .72, .52, 0); tank(.30, .72, f, 1.35, .72, .52, 1); tank(1.62, .66, f, 1.05, .60, .52, 2); tank(-1.45, 1.36, f - .55, .92, .50, .42, 2); tank(-.35, 1.36, f - .55, 1.05, .50, .42, 1); tank(1.05, 1.36, f - .55, 1.35, .50, .42, 0)
    A.set('panel', (.20, .24, .29), u=.8); A.push(0, .19, f); A.box(w - .35, .36, .56, .014); A.pop()
    for i in range(6): G.set('rubber', pick([(.05, .3, .5), (.05, .05, .06), (.3, .55, .5)]), 0, -.2); x = -1.7 + i * .66; G.tube(curve([(x, h + .02, -.2), (x + .1, 2.1, .1), (x - .05, 1.85, f - .6), (x, 1.62, f - .55)], 16), .013, 7)
    for x in (-2.05, 2.1): G.push(x, 0, d / 2 + .25); G.set('plastic', (.70, .12, .10) if x < 0 else (.12, .30, .60), 0, -.1); G.lathe([(.0005, .012), (.115, .012), (.118, 0), (.122, .012), (.148, .25), (.158, .255), (.160, .268), (.145, .270), (.120, .03)], 18); G.set('panel', STEEL); G.tube(curve([(-.155, .25, 0), (-.12, .12, .13), (0, .06, .165), (.12, .12, .13), (.155, .25, 0)], 12), .004, 4); G.pop()
    A.set('panel', (.22, .27, .32), u=.8); A.push(0, 1.5, -d / 2 + .32); A.box(w - .4, .03, .3, .006); A.pop()
    for i in range(9): x = -1.9 + i * .47; G.push(x, 1.515, -d / 2 + .32); G.set('plastic', (.2, .75, .95), .6, -.38); G.lathe([(.0005, 0), (.09, 0), (.11, .05), (.112, .10), (.095, .16), (.062, .195), (.066, .215), (.072, .222), (.062, .222), (.05, .19)], 18, lambda u, v, a, b: mix((.05, .35, .6), (.4, .95, 1), v)); G.pop()
    for x in (-.9, .7):
        G.set('wood', (.5, .35, .2)); G.tube([(x, 1.6, -d / 2 + .19), (x + .1, 2.45, -d / 2 + .19)], .011, 6); G.set('panel', STEEL); G.tube([(x + .1 + cos(i / 16 * 6.283) * .13, 2.56 + sin(i / 16 * 6.283) * .13, -d / 2 + .19) for i in range(17)], .006, 5); 
    done()
def flower(g, x, y, z, c, r, gl, rx, rz, kind):
    g.push(x, y, z, R(0, 6), rx, rz)
    rings = ((5, r, .30), (4, r * .66, .85), (3, r * .36, 1.4)) if kind else ((8, r, .18),)
    for n, rr, up in rings:
        for i in range(n):
            a = i / n * 6.283 + rr * 40; k = R(.82, 1.08); g.set('fabric', c, gl, -.2, u=3)
            def fn(u, v): l = v * rr; s2 = (u - .5) * rr * (.98 if kind else .62) * sin(min(1, v * 1.12 + .12) * PI * .93); yy = l * up - .30 * rr * v ** 3 * (1 if kind else -.2) + .5 * (abs(u - .5) * 2) ** 2 * rr * .22 * v; return (cos(a) * l - sin(a) * s2, yy, sin(a) * l + cos(a) * s2)
            g.surf(fn, 2, 2, col=lambda u, v, q, w: mul(mix(mul(c, .5), c, min(1, v * 1.4)), k * (1 - .12 * abs(u - .5))))
    g.set('plastic', (1, .72, .12), gl * .8 + .06); g.push(0, r * (.12 if not kind else .5), 0); g.sphere(r * (.24 if not kind else .12), 8, 5, .6); g.pop(); g.pop()
def flowers(s):
    w, d, h, cz = shell(s); cols = [(1, .16, .36), (1, .62, .78), (1, .78, .20), (.62, .26, 1), (1, .36, .14), (.95, .93, .98), (.30, .55, 1)]; k = [0]
    def bucket(x, y, z, big=1.):
        i = k[0]; k[0] += 1; G.push(x, y, z, R(0, 6)); G.set('panel', pick([(.45, .48, .5), (.18, .28, .3), (.5, .35, .28)]), 0, -.12); G.lathe([(.0005, 0), (.10 * big, 0), (.103 * big, .008), (.113 * big, .10 * big), (.118 * big, .105 * big), (.116 * big, .112 * big), (.13 * big, .245 * big), (.141 * big, .25 * big), (.143 * big, .262 * big), (.128 * big, .265 * big), (.10 * big, .03)], 18); c = cols[i % 7]
        for q in range(12):
            a = q * 2.4; r = math.sqrt(q / 12) * .17 * big; hh = (.53 - r * .5 + R(-.04, .05)) * big; X, Z = cos(a) * r, sin(a) * r; G.set('plastic', (.08, .28, .10)); G.tube([(X * .3, .16 * big, Z * .3), (X * .8, .36 * big, Z * .8), (X, hh, Z)], .0045, 3); flower(G, X, hh, Z, mix(c, (1, 1, 1), R(0, .16)), R(.050, .066) * big, .5 if i % 3 == 0 else .04, Z * 2.4, -X * 2.4, i % 2)
            if q % 2 == 0:
                b = a + 1; lc = mul((.09, .34, .12), R(.7, 1.2)); G.set('plastic', lc, 0, -.1); G.surf(lambda u, v: (X * .8 + cos(b) * v * .15 - sin(b) * (u - .5) * .062 * sin(min(1, v + .06) * PI), .33 * big + v * .10 - v * v * .09 + abs(u - .5) * .018, Z * .8 + sin(b) * v * .15 + cos(b) * (u - .5) * .062 * sin(min(1, v + .06) * PI)), 2, 5, col=lambda u, v, i, j: mul(lc, .75 + .5 * abs(u - .5) * 2))
        G.pop()
    [bucket(-1.62 + i * .54, .02, d / 2 + .22, 1.05) for i in range(7)]; A.set('wood', (.44, .31, .26), u=.8); A.push(0, .36, d / 2 + .02); A.box(w - .3, .03, .34, .006); A.pop(); [bucket(-1.45 + i * .57, .967, d / 2 - .34, .95) for i in range(6)]; A.push(0, 1.4, -d / 2 + .32); A.box(w - .4, .03, .34, .006); A.pop(); [bucket(-1.4 + i * .56, 1.415, -d / 2 + .32, .85) for i in range(6)]
    for i in range(5):
        x = -1.5 + i * .75; y = h - .42; G.set('rubber', (.2, .16, .1)); [G.tube([(x, h + .05, .7), (x + cos(a) * .10, y, .7 + sin(a) * .10)], .003, 3) for a in (0, 2.1, 4.2)]; G.set('wood', (.48, .24, .13)); G.push(x, y - .12, .7); G.lathe([(.0005, 0), (.068, 0), (.072, .01), (.098, .10), (.108, .104), (.110, .122), (.096, .124), (.09, .10)], 16); G.pop()
        for j in range(12):
            a = j * .53 + i; L2 = R(.18, .55); gc = mul((.11, .42, .15), R(.6, 1.2)); G.set('plastic', gc); path = curve([(x, y, .7), (x + cos(a) * .10, y + .035, .7 + sin(a) * .10), (x + cos(a) * .145, y - L2 * .5, .7 + sin(a) * .145), (x + cos(a) * .135, y - L2, .7 + sin(a) * .135)], 10); G.tube(path, .003, 3)
            for t in range(3, 11, 1): p = path[t]; b = t * 2.3 + j; G.push(*p, b, R(-.4, .6)); G.surf(lambda u, v: ((u - .5) * .030 * sin(min(1, v + .1) * PI), -.010 * v, v * .046), 2, 1); G.pop()
    done()
NOREN, CANOPY = [], []
MAKE = dict(noodle=noodle, parts=parts, umbrella=umb, fruit=fruit, tanks=tanks, flowers=flowers)
for s in L['stalls']: MAKE[s['id']](s); log(s['id'], sum(len(b.f) for b in A.b.values()), sum(len(b.f) for b in G.b.values()))
exec(open(HERE + '/b_scene2.py').read())
