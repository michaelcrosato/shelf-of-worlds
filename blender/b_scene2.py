# ------------------------------------------------------------------ tea kiosk
k = L['kiosk']
for g in (A, G): g.push(k['x'], 0, k['z'])
def octo(g, r0, r1, y0, y1, seg=1): 
    for i in range(8): a, b = (i - .5) / 8 * 2 * PI, (i + .5) / 8 * 2 * PI; g.surf(lambda u, v: ((cos(a) + (cos(b) - cos(a)) * u) * (r0 + (r1 - r0) * v), y0 + (y1 - y0) * v, -(sin(a) + (sin(b) - sin(a)) * u) * (r0 + (r1 - r0) * v)), seg, seg, (1, y1 - y0))
r = k['r']; A.set('concrete', (.44, .42, .40), u=.6); A.lathe([(r + .30, 0), (r + .30, .085), (r + .27, .11), (.0005, .11)], 32); A.set('wood', (.46, .21, .11), u=.8); octo(A, r - .14, r - .14, .1, .92)
for i in range(8):
    a = i / 8 * 2 * PI; n = (r - .14) * cos(PI / 8); A.push(cos(a) * n, 0, -sin(a) * n, a + PI / 2); W = 2 * (r - .14) * sin(PI / 8); A.set('wood', (.58, .28, .15), u=.8)
    for yy, hh in ((.17, .12), (.83, .10)): A.push(0, yy, .018); A.box(W + .01, hh, .036, .008); A.pop()
    for q in (-1, 1): A.push(q * (W / 2 - .03), .50, .018); A.box(.08, .58, .036, .008); A.pop()
    A.set('wood', (.66, .35, .19), u=.8); A.push(0, .50, .012); A.box(W - .26, .46, .022, .012); A.pop(); A.set('wood', (.30, .12, .07)); A.push(0, .50, .03, 0, 0, PI / 4); A.box(.13, .13, .014, .006); A.pop(); A.pop()
A.set('wood', (.66, .37, .20), 0, -.30, u=.8); A.lathe([(r - .48, .925), (r + .05, .925), (r + .075, .938), (r + .075, .962), (r + .05, .978), (r - .46, .978), (r - .48, .97), (r - .48, .925)], 40)
A.set('tile', (.16, .30, .30), 0, 0, u=.8); octo(A, r - .52, r - .52, .1, .925)
G.set('wood', (.34, .14, .08), 0, -.08, u=.9)
for i in range(8):
    a = i / 8 * 2 * PI + .3927; G.push(cos(a) * (r - .14), 0, -sin(a) * (r - .14)); G.lathe([(.058, .1), (.058, .16), (.046, .19), (.042, 1.0), (.050, 1.03), (.050, 1.08), (.042, 1.11), (.038, k['h'] - .16), (.052, k['h'] - .12), (.052, k['h'] - .02)], 12); G.pop()
    b = a + .7854; G.set('wood', (.34, .14, .08), 0, -.08, u=.9); G.tube(curve([(cos(a) * (r - .14), k['h'] - .28, -sin(a) * (r - .14)), (cos(a + .2) * (r - .16), k['h'] - .10, -sin(a + .2) * (r - .16)), (cos(a + .39) * (r - .20), k['h'] - .05, -sin(a + .39) * (r - .20)), (cos(b - .2) * (r - .16), k['h'] - .10, -sin(b - .2) * (r - .16)), (cos(b) * (r - .14), k['h'] - .28, -sin(b) * (r - .14))], 12), .016, 6)
rf = lambda a, v, up=0: ((r + .78) * (1 - v) * cos(a) + .05 * cos(a), k['h'] + .02 + .98 * v ** 1.75 + .13 * (1 - v) ** 3 + up, -((r + .78) * (1 - v) + .05) * sin(a))
for i in range(8):
    a = i / 8 * 2 * PI + .3927; b = a + .7854; c = (.60, .14, .06) if i % 2 else (.82, .50, .18)
    def leaf(u, v, o=0): p, q = rf(a, v), rf(b, v); s = sin(u * PI); return (p[0] + (q[0] - p[0]) * u, p[1] - .085 * s * (1 - v * .6) + .012 * sin(v * 26) * s * (1 - v) + .10 * (abs(2 * u - 1) ** 3) * (1 - v) ** 4 - o, p[2] + (q[2] - p[2]) * u)
    A.set('fabric', c, .05, -.2, u=1.2); A.surf(leaf, 8, 12, (1.2, 1.7)); A.set('fabric', c, .12, -.1, u=1.2); A.surf(lambda u, v: leaf(1 - u, v, .010), 8, 12, (1.2, 1.7)); A.set('fabric', mul(c, .6), .05, u=1.2); A.surf(lambda u, v: (leaf(u, 0)[0] * (1.004), leaf(u, 0)[1] - .13 * (1 - v) * (.55 + .45 * math.sqrt(max(0, 1 - ((u * 4 % 1) * 2 - 1) ** 2))), leaf(u, 0)[2] * 1.004), 16, 2, (1.2, .13))
    G.set('wood', (.30, .12, .06), 0, -.15); G.tube([rf(a, v, .018) for v in (0, .08, .18, .3, .45, .6, .8, .97)], lambda t: .030 - .010 * t, 8); e = rf(a, 0, .02); G.push(*e); G.sphere(.045, 9, 6); G.pop()
G.set('panel', BRASS, 0, -.28, .35); G.push(0, k['h'] + .96, 0); G.lathe([(.085, 0), (.09, .02), (.055, .05), (.05, .08), (.105, .14), (.115, .18), (.10, .22), (.04, .26), (.032, .32), (.06, .37), (.055, .41), (.012, .46), (.0005, .56)], 18); G.pop()
for i in range(9): a = i / 9 * 2 * PI; p = (cos(a) * (r + .56), k['h'] - .26 - (i % 2) * .10, -sin(a) * (r + .56)); lantern(G, *p, (1, .40, .12), .155, 2.8); cable(G, (p[0], p[1] + .24, p[2]), (p[0], k['h'] + .06, p[2]), 0, .004, n=2)
shade(G, 0, k['h'] - .32, 0, (1, .74, .42), 9); cable(G, (0, k['h'] - .12, 0), (0, k['h'] + .8, 0), 0, .006, n=2)
def teapot(c, q=1.):
    G.set('plastic' if c[0] > .3 else 'panel', c, 0, -.26); G.lathe([(.0005, 0), (.050 * q, 0), (.055 * q, .006), (.080 * q, .035), (.090 * q, .065), (.082 * q, .098), (.055 * q, .125), (.044 * q, .130), (.046 * q, .136), (.030 * q, .148), (.012 * q, .154), (.010 * q, .160), (.018 * q, .172), (.012 * q, .184), (.0005, .186)], 20); G.tube(curve([(.070 * q, .055, 0), (.112 * q, .070, 0), (.128 * q, .105, 0), (.150 * q, .130, 0)], 8), lambda t: .018 - .009 * t, 8); G.set('wood', (.35, .18, .08), 0, -.1); G.tube(curve([(-.062 * q, .118, 0), (-.060 * q, .19, 0), (0, .226, 0), (.060 * q, .19, 0), (.062 * q, .118, 0)], 12), .0065, 6)
for i in range(12):
    a = i / 12 * 2 * PI; rr = r - .2; G.push(cos(a) * rr, .978, -sin(a) * rr, a * 3)
    if i % 3 == 0: teapot(pick([(.10, .11, .12), (.45, .20, .10), (.16, .32, .32), (.72, .70, .62)]))
    elif i % 3 == 1:
        G.set('wood', (.30, .14, .07), 0, -.2); G.lathe([(.0005, 0), (.105, 0), (.112, .012), (.106, .014), (.100, .006), (.0005, .006)], 20)
        for o in ((0, .03), (.05, -.03), (-.05, -.02)): G.set('plastic', pick([(.8, .8, .74), (.16, .34, .38), (.6, .2, .12)]), 0, -.24); G.push(o[0], .006, o[1]); G.lathe([(.0005, .004), (.016, .004), (.018, 0), (.022, .010), (.031, .046), (.029, .047), (.018, .012), (.0005, .010)], 14); G.set('plastic', (.42, .20, .05), .05, -.36); G.push(0, .036, 0); G.lathe([(.0005, .001), (.0255, .001)], 12); G.pop(); G.pop()
    else: G.set('card', pick([(.20, .36, .30), (.52, .16, .10), (.75, .62, .36)])); G.push(0, .06, 0); G.box(.09, .12, .09, .006); G.pop(); G.set('panel', BRASS, 0, -.2); G.push(0, .12, 0); G.lathe([(.036, 0), (.036, .014), (.0005, .018)], 14); G.pop()
    G.pop()
for a in (-PI / 2, PI / 2): x, z = cos(a) * (r + .62), -sin(a) * (r + .62); n = (cos(a), 0, -sin(a)); A.set('panel', DARK, 0, -.1); A.push(x, k['h'] + .28, z, math.atan2(n[0], n[2])); A.box(2.02, .40, .07, .012); A.set('wood', (.34, .14, .07)); [(A.push(0, q * .20, .03), A.box(2.08, .035, .09, .008), A.pop()) for q in (-1, 1)]; pic('board_kiosk', A.P(0, 0, .042), A.D(1.96, 0, 0), A.D(0, .343, 0), 2.1); A.pop()
for g in (A, G): g.pop()
log('kiosk')
# ------------------------------------------------------------------ ember cart
c = L['cart']; G.push(c['x'], 0, c['z'], c['rot']); G.set('panel', (.48, .08, .05), 0, -.10, u=.8); G.push(0, .66, 0); G.box(1.6, .42, .84, .025); G.pop()
for z in (-1, 1):
    for i in range(3): G.set('panel', (.60, .12, .07), 0, -.12); G.push((i - 1) * .52, .66, z * .424); G.box(.47, .33, .012, .008); G.pop()
G.set('panel', (.50, .51, .53), 0, -.18, u=.8); G.push(0, .895, 0); G.box(1.7, .045, .92, .014); G.pop(); G.set('panel', BRASS, 0, -.25, .3)
for z in (-.435, .435): [G.tube([(-.8, y, z), (.8, y, z)], .012, 7) for y in (.475, .845)]
for x in (-.5, .5):
    for z in (-.47, .47):
        G.push(x, .30, z, 0, PI / 2); G.set('rubber', (.05, .05, .055), 0, -.1); G.lathe([(.243, -.022), (.262, -.026), (.292, -.018), (.298, 0), (.292, .018), (.262, .026), (.243, .022), (.243, -.022)], 30); G.set('wood', (.42, .22, .10), 0, -.05); G.lathe([(.224, -.016), (.244, -.018), (.244, .018), (.224, .016), (.224, -.016)], 30); G.set('panel', BRASS, 0, -.2); G.lathe([(.0005, -.045), (.030, -.04), (.040, -.03), (.040, .03), (.030, .04), (.0005, .045)], 14); G.set('wood', (.42, .22, .10), 0, -.05)
        for i in range(10): a = i / 10 * 6.2832; G.tube([(cos(a) * .035, 0, sin(a) * .035), (cos(a) * .13, 0, sin(a) * .13), (cos(a) * .23, 0, sin(a) * .23)], lambda t: .011 - .004 * sin(t * PI), 6)
        G.pop()
G.set('panel', (.10, .10, .11), 0, -.05); [(G.push(-.28 + a, .97, .08 + b), G.box(p, .11, q, .006), G.pop()) for a, b, p, q in ((0, -.24, .96, .02), (0, .24, .96, .02), (-.47, 0, .02, .50), (.47, 0, .02, .50))]
for i in range(130): v = R(0, 1); hot = v > .35; G.set('rust', (1, .20 + .22 * v, .03) if hot else (.13, .09, .08), 2.4 * v if hot else 0); G.push(-.28 + R(-.43, .43), 1.0 + R(0, .025), .08 + R(-.21, .21), R(0, 3), R(-.5, .5), R(-.5, .5)); q = R(.018, .032); G.box(q * 1.5, q, q * 1.2, .006); G.pop()
G.set('panel', (.30, .30, .31), 0, -.1); [G.tube([(-.72 + i * .058, 1.085, -.16), (-.72 + i * .058, 1.085, .32)], .004, 5) for i in range(16)]
for i in range(9):
    x = -.68 + i * .098; G.set('wood', (.74, .54, .32)); G.tube([(x, 1.10, -.12), (x + .01, 1.115, .46)], .0036, 5); t = i % 3
    for q in range(5):
        G.push(x + R(-.003, .003), 1.112, -.06 + q * .068, R(0, 1), R(-.2, .2), R(-.3, .3)); hue = [mix((.42, .15, .05), (.20, .06, .03), R(0, 1)), (.75, .15, .07) if q % 2 else (.32, .48, .10), (.80, .46, .16)][t]; G.set('plastic', hue, .05, -.24, u=4)
        cc = lambda u, v, i2, j2: mul(hue, .55 + .5 * sin(u * 25) ** 2 * .6 + .4 * v)
        if t == 2: G.sphere(.032, 10, 7, .92, cc)
        else: G.push(0, 0, 0, .78, PI / 2 * 0); G.sphere(.034, 8, 6, .74, cc); G.pop()
        G.pop()
G.set('panel', STEEL, 0, -.15); [(G.push(x, .9, z), G.cyl(.015, .015, 1.2, 9), G.pop()) for x in (-.76, .76) for z in (-.36, .36)]
nu, nv = 42, 14; P = []; pins = []
for j in range(nv + 1):
    a = (.5 - j / nv) * 1.75
    for i in range(nu + 1): P.append((-.95 + i / nu * 1.9, 1.86 + cos(a) * .32, sin(a) * .82)); (i in (4, 21, 38) or j in (0, nv) and i % 6 == 3) and pins.append(len(P) - 1)
P = cloth(P, nu, nv, pins, 30, stiff=2., mass=.35, shrink=-.03); G.set('fabric', (1, 1, 1), .10, -.15, u=1.2); G.grid(P, nu, nv, (1.9, 1.7), lambda u, v, i, j: (.86, .80, .66) if (i // 6) % 2 else (.72, .09, .05))
for x in (-.76, 0, .76): G.set('panel', STEEL); G.tube([(x, 1.845 + cos(a) * .32, sin(a) * .81) for a in [(q / 8 - .5) * 1.75 for q in range(9)]], .010, 6)
bottle(G, .45, .918, .1, (.62, .10, .05), .24, .040); bottle(G, .60, .918, .12, (.75, .58, .12), .24, .040); bottle(G, .72, .918, .06, (.25, .10, .05), .20, .034); G.set('panel', (.45, .46, .48), 0, -.24); G.push(.55, .918, -.2); G.lathe([(.0005, 0), (.12, 0), (.142, .05), (.150, .052), (.150, .058), (.138, .058), (.115, .008), (.0005, .008)], 22); [(G.set('plastic', pick([(.42, .60, .12), (.80, .14, .08), (.92, .86, .66)]), 0, -.15), G.push(R(-.07, .07), .03, R(-.07, .07), R(0, 6)), G.sphere(R(.018, .032), 8, 6, .8), G.pop()) for _ in range(16)]; G.pop()
shade(G, 0, 1.78, 0, (1, .70, .38), 9); G.set('wood', (.38, .2, .1), 0, -.15); G.tube(curve([(-.8, .78, -.3), (-1.08, .84, -.3), (-1.16, .87, -.24), (-1.16, .87, .24), (-1.08, .84, .3), (-.8, .78, .3)], 20), .018, 8); pic('board_cart', G.P(0, .665, .437), G.D(1.28, 0, 0), G.D(0, .285, 0), 1.8); G.pop()
# ------------------------------------------------------------------ loose props
def ring_box(g, w, h, d, c): pass
TARPS = []
for t, x, z, rr, sc in L['props']:
    G.push(x, 0, z, rr, 0, 0, sc)
    if t == 'crates':
        for a, y, b, q in ((-.24, .17, 0, .05), (.26, .17, .05, -.1), (.02, .50, .02, .2), (-.02, .83, -.03, -.12)):
            G.push(a, y, b, q)
            if y > .8:
                c1 = pick([(.12, .36, .44), (.70, .36, .06), (.14, .40, .22)]); G.set('plastic', c1, 0, -.1); [(G.push(e * .245, 0, 0), G.box(.016, .28, .40, .006), G.pop(), G.push(0, 0, e * .195), G.box(.50, .28, .016, .006), G.pop(), G.push(0, .135, e * .20), G.box(.52, .03, .03, .008), G.pop(), G.push(e * .25, .135, 0), G.box(.03, .03, .42, .008), G.pop()) for e in (-1, 1)]; [(G.push(i * .08, -.02, e * .206), G.box(.018, .22, .012, .004), G.pop()) for i in range(-2, 3) for e in (-1, 1)]; G.push(0, -.13, 0); G.box(.49, .014, .39, .004); G.pop()
                for i in range(12): G.set('plastic', pick([(.9, .55, .1), (.55, .7, .15), (.8, .2, .1)]), 0, -.1); G.push((i % 4 - 1.5) * .11, .05 + (i // 8) * .04, (i // 4 - 1) * .11, R(0, 6), R(-.5, .5)); apple(G, .052, G.s['c'], .95, .02, 0); G.pop()
            else: crate(G, .48, .31, .44, (.62, .45, .30) if y > .4 else (.50, .36, .25))
            G.pop()
        G.set('card', (.64, .47, .30)); G.push(-.28, .42, .02, .3); G.box(.34, .2, .3, .008); G.set('fabric', (.75, .70, .55)); G.push(0, .101, 0); G.box(.05, .002, .302, 0); G.pop(); G.pop()
        G.pop(); M_ = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(rr, 4, 'Y') @ Matrix.Diagonal((sc, sc, sc, 1)); TARPS.append((M_, x, z)); continue
    if t in ('barrel', 'drum'):
        f = t == 'drum'; c1 = (.55, .42, .36) if f else pick([(.10, .28, .42), (.52, .16, .08), (.22, .34, .20)]); G.set('rust' if f else 'panel', c1, 0, -.05, u=.6); G.lathe([(.0005, .025), (.262, .025), (.270, .004), (.284, 0), (.290, .010), (.284, .022), (.280, .04), (.280, .255), (.288, .265), (.297, .28), (.288, .295), (.280, .305), (.280, .555), (.288, .565), (.297, .58), (.288, .595), (.280, .605), (.280, .835), (.290, .855), (.290, .868), (.280, .875), (.268, .865)] + ([(.262, .5)] if f else [(.264, .845), (.0005, .845)]), 26)
        if not f: G.set('panel', (.3, .3, .3), 0, -.2); G.push(.15, .845, .05); G.lathe([(.042, 0), (.042, .014), (.032, .016), (.0005, .016)], 12); G.pop(); G.push(-.16, .845, -.08); G.lathe([(.024, 0), (.024, .012), (.0005, .013)], 10); G.pop()
        else:
            for i in range(60): v = R(0, 1); G.set('rust', (1, .24 + .1 * v, .04) if v > .3 else (.1, .07, .06), 3 * v if v > .3 else 0); G.push(R(-.17, .17), .66 + R(-.05, .08), R(-.17, .17), R(0, 3), R(-1, 1), R(-1, 1)); q = R(.03, .06); G.box(q * 1.6, q, q * 1.2, .010); G.pop()
            G.set('rust', (1, .34, .07), 2.2); [(G.push(cos(i / 7 * 6.28) * .281, .30 + q * .16, sin(i / 7 * 6.28) * .281, -i / 7 * 6.28, 0, PI / 2), G.lathe([(.0005, .004), (.026, .003)], 10), G.pop()) for i in range(7) for q in range(3)]
            for i in range(9): a = i * 2.4; fh = R(.15, .34); G.set('plastic', (1, .42, .08), 3.2); G.surf(lambda u, v: (cos(a) * .10 + (u - .5) * .10 * (1 - v) * sin(v * 2 + .8), .70 + v * fh, sin(a) * .10 + .03 * sin(v * 6 + a)), 2, 5, col=lambda u, v, i, j: mix((1, .62, .16), (1, .16, .02), v))
    elif t.startswith('vending'):
        f = -1 if x > 0 else 1; c1 = (.10, .24, .42) if t == 'vending' else (.50, .10, .28); G.set('panel', c1, 0, -.12, u=.6); G.push(-f * .03, .97, 0); G.box(.66, 1.86, 1.02, .035); G.pop()
        for q in (-1, 1): G.push(f * .32, 1.0, q * .485); G.box(.09, 1.80, .05, .014); G.pop(); G.push(f * .32, 1.0 + q * .875, 0); G.box(.09, .05, 1.0, .014); G.pop()
        G.set('panel', DARK, 0, -.1); G.push(f * .34, .24, .06); G.box(.03, .20, .64, .012); G.pop(); [(G.push(-.2 + a, .03, b), G.cyl(.04, .03, .06, 10), G.pop()) for a in (0, .4) for b in (-.4, .4)]; pic('vend0' if f < 0 else 'vend1', G.P(f * .325, 1.0, 0), G.D(0, 0, -f * .94), G.D(0, 1.692, 0), 2.0, .3, 3); G.set('panel', STEEL, 0, -.2); G.push(f * .355, 1.12, -.40 * -f * f); G.box(.014, .10, .05, .005); G.pop()
    elif t == 'bags':
        for a, b, q in ((-.22, .05, .32), (.24, -.05, .29), (.02, .02, .24), (0, -.27, .30)):
            y0 = .30 if q == .24 else 0; ph = R(0, 9); nu, nv = 22, 13; P = [(a + cos(i / nu * 2 * PI) * q * (sin(min(1, .10 + j / nv * .98) * PI) ** .55) * (1 + .05 * sin(i * 1.7 + ph)), y0 + q * 1.5 * j / nv, b - sin(i / nu * 2 * PI) * q * (sin(min(1, .10 + j / nv * .98) * PI) ** .55)) for j in range(nv + 1) for i in range(nu + 1)]
            G.set('plastic', (.045, .047, .055), 0, -.16); Q = []
            for j in range(nv + 1):
                for i in range(nu): p = P[j * (nu + 1) + i]; v = j / nv; w2 = .030 * sin(i * 2.9 + ph + v * 5) * v + .018 * sin(i * 5.3 + v * 9 + ph); s2 = 1 + w2 / q * 1.6; Q.append((a + (p[0] - a) * s2, max(.002, p[1] * (1 - .10 * (1 - v)) + .012 * sin(i * 3.1 + ph) * v), b + (p[2] - b) * s2))
            G.grid(Q, nu, nv, (1, .5), closed=True); G.push(a, y0 + q * 1.46, b, ph); [G.surf(lambda u, v: (cos(e) * v * .10 - sin(e) * (u - .5) * .10 * v, v * .10 + .02 * sin(u * 9), sin(e) * v * .10 + cos(e) * (u - .5) * .10 * v), 4, 3) for e in (0, 2.1, 4.2)]; G.pop()
    elif t == 'bench': G.set('wood', (.46, .29, .18), 0, -.05, u=.9); [(G.push(-.18 + i * .12, .45, 0, 0, 0, R(-.01, .01)), G.box(.10, .036, 1.7, .008), G.pop()) for i in range(4)]; [(G.push(-.27, .68 + i * .13, 0, 0, 0, .12), G.box(.030, .10, 1.7, .008), G.pop()) for i in range(2)]; G.set('panel', DARK, 0, -.1); [G.tube(curve([(.20, 0, q), (.20, .30, q), (.17, .42, q), (-.20, .42, q), (-.25, .50, q), (-.31, .88, q)], 16), .018, 7) for q in (-.65, .65)]; [G.tube(curve([(-.20, .42, q), (-.22, .2, q), (-.26, 0, q)], 6), .018, 7) for q in (-.65, .65)]
    elif t == 'planter':
        G.set('concrete', (.54, .52, .49), u=.8); [(G.push(e * .34, .22, 0), G.box(.05, .44, .73, .016), G.pop(), G.push(0, .22, e * .34), G.box(.73, .44, .05, .016), G.pop()) for e in (-1, 1)]; G.set('rubber', (.14, .10, .07)); G.surf(lambda u, v: ((u - .5) * .64, .40 + .03 * sin(u * 9) * cos(v * 7), (.5 - v) * .64), 6, 6)
        for i in range(34): a = i * 2.4; l = R(.35, .80); w2 = R(.03, .055); q = R(.02, .2); gc = mul((.09, .33, .15), R(.6, 1.25)); G.set('plastic', gc, 0, -.14); G.surf(lambda u, v: (cos(a) * (q + v * l * .55) - sin(a) * (u - .5) * w2 * 2 * sin(min(1, v + .1) * PI), .42 + sin(v * 2.1) * l * .8 + abs(u - .5) * w2 * .9, sin(a) * (q + v * l * .55) + cos(a) * (u - .5) * w2 * 2 * sin(min(1, v + .1) * PI)), 2, 7, col=lambda u, v, i, j: mul(gc, (.6 if abs(u - .5) < .1 else 1.1) * (.7 + .5 * v)))
    elif t == 'cone': G.set('plastic', (.95, .24, .04), .04, -.05); G.push(0, .015, 0); G.box(.32, .03, .32, .008); G.pop(); G.lathe([(.125, .03), (.118, .045), (.086, .20)], 18); G.set('plastic', (.9, .9, .9), .12); G.lathe([(.087, .20), (.063, .31)], 18); G.set('plastic', (.95, .24, .04), .04, -.05); G.lathe([(.062, .31), (.030, .47), (.026, .48), (.018, .48)], 18)
    elif t == 'scooter':
        body = (.09, .42, .46)
        for q in (-.56, .56):
            G.push(0, .235, q, PI / 2, PI / 2); G.set('rubber', (.045, .045, .05), 0, -.1); G.lathe([(.150, -.045), (.190, -.058), (.226, -.040), (.238, -.012), (.238, .012), (.226, .040), (.190, .058), (.150, .045)], 30); G.set('panel', (.62, .64, .67), 0, -.26, .3); G.lathe([(.150, .045), (.142, .030), (.05, .018), (.045, .050), (.0005, .052)], 24); G.lathe([(.0005, -.052), (.045, -.050), (.05, -.018), (.142, -.030), (.150, -.045)], 24); G.pop()
        def loft(sec, w2, c, n=20, ex=.62):  # body panels: smooth sections along the scooter
            G.set('plastic', c, 0, -.28); pts = []
            for z2, y2, a2, b2 in sec:
                for i in range(n): t2 = -i / n * 2 * PI; cx, sy = cos(t2), sin(t2); pts.append((math.copysign(abs(cx) ** ex, cx) * a2 * w2, y2 + math.copysign(abs(sy) ** ex, sy) * b2, z2))
            G.grid(pts, n, len(sec) - 1, (.8, 1.2), closed=True)
        ss = lambda S, n: [tuple(q) for q in zip(*[[p[e] for p in curve([(a[0], a[1], a[2]) for a in S], n)] for e in range(3)], [p[0] for p in curve([(a[3], 0, 0) for a in S], n)])]
        loft(ss([(-.87, .56, .05, .01), (-.85, .56, .5, .07), (-.74, .54, .86, .13), (-.54, .53, 1, .17), (-.30, .52, .95, .17), (-.13, .45, .80, .12), (-.05, .36, .70, .06), (.10, .29, .72, .04), (.30, .29, .75, .045), (.37, .30, .3, .02)], 26), .175, body); loft(ss([(-.80, .715, .1, .01), (-.76, .73, .75, .04), (-.5, .745, .9, .05), (-.36, .72, .86, .045), (-.2, .735, .85, .05), (-.12, .70, .1, .02)], 16), .155, (.12, .06, .045))
        G.set('plastic', body, 0, -.28); sh = lambda u, v, o=0: (sin((u - .5) * 2.2) * .20 * (1 - .28 * v ** 2) * (1 - o), .28 + v * .64, .45 + cos((u - .5) * 2.2) * (.10 - o * .4) - v * .15 + .03 * sin(v * PI)); G.surf(sh, 14, 10); G.surf(lambda u, v: sh(1 - u, v, .12), 14, 10); fd = lambda u, v, o=0: (sin((u - .5) * 2.6) * (.082 - o), .235 + cos((v * 2 - 1) * 1.15) * (.275 - o) - .05 * (1 - cos((u - .5) * 2.6)), .56 + sin((v * 2 - 1) * 1.15) * (.275 - o)); G.surf(lambda u, v: fd(1 - u, v), 8, 12); G.surf(lambda u, v: fd(u, v, .006), 8, 12)
        G.set('panel', (.66, .68, .7), 0, -.28, .3); G.tube([(0, .24, .56), (0, .60, .46), (0, .98, .34)], .022, 10); [G.tube([(q * .055, .235, .56), (q * .05, .52, .485)], .013, 7) for q in (-1, 1)]; G.tube(curve([(-.34, .985, .21), (-.2, 1.03, .32), (0, 1.0, .36), (.2, 1.03, .32), (.34, .985, .21)], 14), .0125, 8); G.set('rubber', DARK, 0, -.05); [G.tube([(q * .36, .975, .19), (q * .24, 1.022, .285)], .019, 9) for q in (-1, 1)]
        G.set('plastic', body, 0, -.28); G.push(0, .93, .40); G.sphere(.105, 16, 10, .85); G.pop(); G.set('panel', (.7, .72, .74), 0, -.28, .3); G.push(0, .90, .468, 0, PI / 2 - .1); G.lathe([(.070, -.03), (.078, 0), (.076, .024), (.066, .026)], 22); G.set('plastic', (1, .93, .75), 4.5, -.3); G.push(0, .012, 0); G.sphere(.066, 16, 8, .35); G.pop(); G.pop()
        G.set('plastic', (1, .05, .03), 3.2); G.push(0, .60, -.862); G.box(.15, .05, .03, .010); G.pop(); G.set('panel', (.8, .8, .8)); G.push(0, .42, -.80, 0, .25); G.box(.17, .11, .006, .003); G.pop()
        for q in (-1, 1): G.set('panel', STEEL, 0, -.2); G.tube(curve([(q * .2, 1.03, .31), (q * .23, 1.13, .34), (q * .28, 1.20, .335)], 6), .005, 5); G.push(q * .28, 1.235, .33); G.sphere(.052, 12, 7, .68); G.pop(); G.set('plastic', (1, .45, .05), .6); G.push(q * .20, .90, .30); G.sphere(.026, 8, 6); G.pop()
        G.set('panel', STEEL, 0, -.2); G.tube(curve([(.12, .30, -.30), (.16, .27, -.5), (.17, .28, -.80)], 8), lambda t: .02 + .014 * min(1, t * 2), 8); [G.tube([(q * .13, .745, -.66), (q * .15, .78, -.80), (q * .15, .80, -.44)], .007, 5) for q in (-1, 1)]; G.set('wood', (.38, .22, .13), 0, -.05); G.push(0, .93, -.62); G.box(.36, .26, .34, .022); G.set('fabric', (.16, .09, .05), 0, -.1); [(G.push(q * .10, 0, 0), G.box(.03, .268, .348, .006), G.pop()) for q in (-1, 1)]; G.pop(); G.set('panel', STEEL); G.tube([(.02, .29, .02), (.16, .02, .06)], .010, 6)
    G.pop()
log('props')
# wet tarps thrown over three of the crate stacks, settled by simulation
for M_, x, z in TARPS[1:4]:
    n = 26; P = [(x + (i / n - .5) * 1.75, 1.18, z - (j / n - .5) * 1.6) for j in range(n + 1) for i in range(n + 1)]; Q = cloth(P, n, n, [], 46, colliders=[(1.0, .33 * 2, .5, x, .33, z), (.50, 1.0, .44, x, .5, z)], stiff=1.2, mass=.3, dist=.018); Q = [(p[0], max(.012, p[1]), p[2]) for p in Q]; A.set('plastic', pick([(.12, .26, .46), (.16, .34, .22), (.46, .22, .08)]), 0, -.18, u=1.); A.grid(Q, n, n, (1.75, 1.6)); G.set('rubber', (.5, .4, .2)); 
log('tarps')
# ------------------------------------------------------------------ buildings with real window openings
def wall(side, z0, z1, H, kind, tint):
    X = side * 6; f = -side; ln = z1 - z0; T = (lambda a, y, o: (X + f * o, y, (z1 - a) if f > 0 else (z0 + a)))  # a runs left to right as you face the wall
    F.set(kind, tint, u=.5 if kind == 'brick' else .33); n = int(ln / 2.05); st = ln / n; ys = [4.75 + q * 2.6 for q in range(4) if 4.75 + q * 2.6 <= H - 1]; WD, WH = 1.0, 1.25; xs = [0]
    for i in range(n): xs += [(i + .5) * st - WD / 2, (i + .5) * st + WD / 2]
    xs.append(ln); yl = [1.1, 3.4]
    for y in ys: yl += [y - WH / 2, y + WH / 2]
    yl.append(H); B = F.buf(0); u = F.s['u']; idx = {}
    def V(a, y):
        q = (round(a, 4), round(y, 4))
        if q not in idx: idx[q] = len(B.v); B.v.append(F.P(*T(a, y, 0)))
        return idx[q]
    for j in range(len(yl) - 1):
        for i in range(len(xs) - 1):
            if i % 2 == 1 and j >= 2 and j % 2 == 0: continue
            a, b, c, d = xs[i], xs[i + 1], yl[j], yl[j + 1]; F.face(B, (V(a, c), V(b, c), V(b, d), V(a, d)), [(a * u, c * u), (b * u, c * u), (b * u, d * u), (a * u, d * u)], None, False)
    F.set('tile', (.10, .22, .22) if kind == 'brick' else (.30, .12, .10), u=.8); F.surf(lambda u, v: T(u * ln, v * 1.1, 0), 1, 1, (ln, 1.1))
    at = lambda g, a, y: g.push(*T(a, y, 0), f * PI / 2); F.set('concrete', (.48, .47, .46), u=.7)
    for y, prof in ((1.13, ((.05, -.04), (.075, -.02), (.075, .02), (0, .05))), (3.45, ((.04, -.14), (.10, -.08), (.12, -.02), (.20, .03), (.22, .09), (0, .13))), (H - .1, ((.1, -.25), (.22, -.1), (.34, .1), (0, .2)))):
        pr = ((0, prof[0][1] - .02),) + prof; F.surf(lambda u, v: T(u * ln, y + pr[round(v * (len(pr) - 1))][1], pr[round(v * (len(pr) - 1))][0]), 1, len(pr) - 1, (ln, .3))
    for fl, y in enumerate(ys):
        for i in range(n):
            a = (i + .5) * st; lit = R(0, 1) < .46; at(F, a, y); at(G, a, y); D2 = .15; F.set('concrete', mul(tint, 1.1), u=.6)
            for p, q in (((-WD / 2, -WH / 2), (-WD / 2, WH / 2)), ((-WD / 2, WH / 2), (WD / 2, WH / 2)), ((WD / 2, WH / 2), (WD / 2, -WH / 2)), ((WD / 2, -WH / 2), (-WD / 2, -WH / 2))): F.surf(lambda u, v: (p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, -D2 * v), 1, 1, (1.2, D2))
            F.set('concrete', (.50, .48, .46), u=.8)
            for q in (-1, 1): F.push(q * (WD / 2 + .055), 0, .02); F.box(.11, WH + .02, .06, .010 if fl < 2 else 0); F.pop()
            F.push(0, WH / 2 + .075, .03); F.box(WD + .30, .15, .10, .012 if fl < 2 else 0); F.pop(); F.push(0, WH / 2 + .165, .05); F.box(WD + .38, .04, .15, .010 if fl < 2 else 0); F.pop(); F.push(0, -WH / 2 - .045, .06); F.box(WD + .34, .08, .24, .014 if fl < 2 else 0); F.pop()
            fc = pick([(.12, .13, .14), (.30, .26, .20), (.14, .24, .24)]); G.set('panel', fc, 0, -.05)
            for q in (-1, 1): G.push(q * (WD / 2 - .02), 0, -.09); G.box(.04, WH, .05, 0); G.pop(); G.push(0, q * (WH / 2 - .02), -.09); G.box(WD, .04, .05, 0); G.pop()
            for w2, h2, xx, yy in ((.03, WH, 0, 0), (WD, .03, 0, .16)): G.push(xx, yy, -.09); G.box(w2, h2, .04, 0); G.pop()
            if lit: pic(f'win{RN.randint(0, 7)}', F.P(0, 0, -.13), F.D(WD, 0, 0), F.D(0, WH, 0), R(.5, 1.5), .15, 5)
            else: G.set('plastic', (.022, .03, .038), 0, -.40); G.push(0, 0, -.115); G.box(WD, WH, .008, 0); G.pop()
            t = R(0, 1)
            if t < .34:
                G.push(R(-.1, .1), -WH / 2 - .44, .30); q = R(.6, 1); G.set('panel', mul((.64, .65, .63), q), 0, -.02, u=.8); G.box(.84, .56, .40, .022); G.push(-.13, 0, .20, 0, PI / 2); G.set('panel', mul((.5, .51, .5), q)); G.lathe([(.235, 0), (.235, .014), (.215, .016), (.212, .002)], 18); G.set('panel', (.05, .05, .055)); G.lathe([(.0005, .001), (.212, .001)], 16); G.set('panel', (.25, .26, .27), 0, -.1); G.lathe([(.0005, .018), (.05, .014), (.052, .002)], 12)
                for e in range(5): aa = e / 5 * 6.28; G.surf(lambda u, v: (cos(aa + u * .75) * (.05 + v * .155), .004 + .012 * u, -sin(aa + u * .75) * (.05 + v * .155)), 2, 2)
                G.set('panel', (.42, .43, .43)); [G.tube([(cos(e / 16 * 6.2832) * r2, .017, sin(e / 16 * 6.2832) * r2) for e in range(17)], .0035, 3) for r2 in (.07, .14, .205)]; [G.tube([(cos(e) * .04, .018, sin(e) * .04), (cos(e) * .23, .018, sin(e) * .23)], .0035, 3) for e in (0, 1.05, 2.1, 3.14, 4.2, 5.2)]; G.pop()
                G.set('panel', mul((.5, .5, .48), q)); [(G.push(.26, -.20 + e * .08, .202), G.box(.22, .014, .010, 0), G.pop()) for e in range(6)]; G.set('rust', (.42, .32, .26)); [(G.push(e * .3, -.31, -.02), G.box(.04, .05, .54, .004), G.pop()) for e in (-1, 1)]; G.pop(); cable(G, (.42, -WH / 2 - .3, .1), (.48, -WH / 2 - 1.7, .05), -.05, .014, (.3, .3, .3))
            elif t < .52:
                F.set('concrete', (.42, .41, .40), u=.8); F.push(0, -WH / 2 - .22, .42); F.box(WD + .7, .12, .84, .016); F.pop(); G.set('panel', (.10, .11, .12), 0, -.05)
                for e in range(13): G.push(-.82 + e * .1367, -WH / 2 - .16, .80); G.box(.014, .58, .014, 0); G.pop(); e % 3 == 1 and (G.push(-.82 + e * .1367, -WH / 2 + .13, .80), G.tube([(cos(q / 8 * 6.28) * .035, sin(q / 8 * 6.28) * .035, 0) for q in range(9)], .005, 3), G.pop())
                for yy in (-.15, .42): G.push(0, -WH / 2 + yy, .80); G.box(1.68, .026, .034, 0 if yy < 0 else .006); G.pop(); [(G.push(e * .83, -WH / 2 + yy, .4), G.box(.03, .026, .8, 0), G.pop()) for e in (-1, 1)]
                if fl < 2:
                    for e in range(4): xx = -.68 + e * .36; m1, m2 = 6, 6; wd = R(.24, .32); P = [(xx + u / m1 * wd, -WH / 2 + .455 - R(.0, .002) - (v / m2) * R(.44, .46), .80 + .02 + .012 * sin(u * 1.3)) for v in range(m2 + 1) for u in range(m1 + 1)]; Q = cloth(P, m1, m2, [0, 3, 6], 18, (.2, 0, .6), stiff=1., mass=.2, shrink=-.03); G.set('fabric', pick([(.66, .66, .62), (.44, .12, .12), (.14, .24, .38), (.66, .54, .3), (.2, .36, .3)])); G.grid(Q, m1, m2, (.3, .45))
                else:
                    for e in range(3): xx = -.6 + e * .42; G.set('fabric', pick([(.6, .6, .56), (.4, .12, .12), (.14, .24, .36)])); G.surf(lambda u, v: (xx + u * .3, -WH / 2 + .44 - (1 - v) * .46, .82 + .02 * sin(u * 9 + v * 3)), 4, 3)
            elif t < .66: F.set('shutter', (.42, .20, .13), 0, 0, u=1.4); F.surf(lambda u, v: ((u - .5) * (WD + .5), WH / 2 + .20 - .36 * (1 - v), .06 + .66 * (1 - v)), 1, 1, (1.5, .75)); F.surf(lambda u, v: ((.5 - u) * (WD + .5), WH / 2 + .185 - .36 * (1 - v), .06 + .66 * (1 - v)), 1, 1, (1.5, .75)); G.set('panel', DARK); [G.tube([(e * (WD / 2 + .2), WH / 2 - .35, .02), (e * (WD / 2 + .2), WH / 2 - .13, .66)], .010, 4) for e in (-1, 1)]
            elif t < .78 and fl < 2: F.set('wood', pick([(.16, .34, .32), (.40, .14, .10)]), u=1.); [(F.push(e * (WD / 2 + .30), 0, .05, e * -.12), F.box(.46, WH, .035, .008), [(F.push(0, -.5 + b * .11, .02, 0, .4), F.box(.38, .07, .012, 0), F.pop()) for b in range(10)], F.pop()) for e in (-1, 1)]
            F.pop(); G.pop()
    m = max(2, int(ln / 3.2)); sm = ln / m
    for i in range(m):
        a = (i + .5) * sm; at(F, a, 0); at(G, a, 0)
        if i % 3 < 2:
            F.set('shutter', pick([(.36, .40, .44), (.44, .22, .18), (.20, .36, .38)]), 0, 0, u=.5); F.surf(lambda u, v: ((u - .5) * 2.3, .06 + v * 2.7, .045), 1, 1, (2.3, 2.7)); F.set('panel', (.18, .19, .20), 0, -.05, u=.6); F.push(0, 2.9, .13); F.box(2.55, .34, .30, .022); F.pop(); [(F.push(q * 1.2, 1.42, .06), F.box(.10, 2.84, .13, .012), F.pop()) for q in (-1, 1)]; F.push(0, .06, .07); F.box(2.3, .10, .06, .012); F.pop(); G.set('panel', STEEL, 0, -.15); [G.tube(curve([(q - .06, .12, .09), (q - .05, .12, .13), (q + .05, .12, .13), (q + .06, .12, .09)], 6), .008, 5) for q in (-.6, .6)]
        else:
            F.set('wood', (.26, .10, .07), u=.6); F.push(0, 1.12, .035); F.box(1.0, 2.2, .06, .010); F.pop(); F.set('wood', (.32, .13, .09), u=.8); [(F.push(q * .23, yy, .068), F.box(.36, hh, .018, .010), F.pop()) for q in (-1, 1) for yy, hh in ((.55, .75), (1.55, .95))]; F.set('concrete', (.42, .42, .42)); [(F.push(q * .57, 1.17, .06), F.box(.13, 2.34, .16, .014), F.pop()) for q in (-1, 1)]; F.push(0, 2.36, .09); F.box(1.36, .16, .24, .018); F.pop(); G.set('panel', BRASS, 0, -.24, .3); G.push(.40, 1.05, .085, 0, PI / 2); G.lathe([(.030, 0), (.030, .006), (.012, .012), (.012, .035), (.028, .045), (.030, .060), (.018, .072), (.0005, .074)], 14); G.pop(); G.set('panel', DARK); G.push(0, 2.60, .06); G.box(.09, .12, .06, .012); G.pop(); bulb(G, 0, 2.52, .14, (1, .7, .4), .05, 5)
        for _ in range(3): b = R(-1.4, 1.4) * .5 * sm / 1.6; yy = R(1.35, 2.1); pic(f'post{RN.randint(0, 5)}', F.P(b, yy, .094), F.D(.42, R(-.02, .02), 0), F.D(0, .585, 0), 0., .85)
        G.set('panel', mul((.44, .46, .47), R(.6, 1))); G.push(sm / 2 - .15, 1.55, .09); G.box(.3, .42, .16, .014); G.set('panel', DARK); G.push(0, .08, .082); G.box(.12, .10, .01, .003); G.pop(); G.pop(); G.set('panel', (.3, .3, .31)); G.tube([(sm / 2 - .05, .05, .05), (sm / 2 - .05, 1.36, .05)], .022, 7); F.pop(); G.pop()
    G.set('panel', (.32, .32, .33), 0, -.05, u=.5)
    for i in range(0, n + 1, 2):
        a = min(ln - .15, max(.15, i * st)); G.tube([T(a, 0, .12), T(a, H - .4, .12)], .055, 9)
        for q in range(int((H - 1.8) / 1.7) + 1): G.push(*T(a, .8 + q * 1.7, .12)); G.lathe([(.058, 0), (.072, .004), (.072, .05), (.058, .054)], 8); G.pop()
    for q in range(4): G.set('rubber', pick([(.03, .03, .035), (.10, .04, .03), (.03, .05, .09)])); y = 3.74 + q * .06; G.tube([T(ln * i / (n * 3), y - .11 * abs(sin(i * PI / 3)) * (1 + q * .3), .235 - q * .02) for i in range(n * 3 + 1)], .014, 5)
for bl in L['buildings']: wall(*bl)
log('buildings', sum(len(b.f) for b in F.b.values()), sum(len(b.f) for b in G.b.values()))
F.set('brick', (.40, .28, .25), u=.5); F.surf(lambda u, v: (6 - 12 * u, 9 * v, 17.2), 1, 1, (12, 9)); F.set('shutter', (.30, .34, .38), u=.4); F.surf(lambda u, v: (3.2 - 6.4 * u, .05 + 3.75 * v, 17.12), 1, 1, (6.4, 3.8)); F.set('panel', (.15, .16, .17), 0, -.05, u=.5); F.push(0, 4.0, 17.0); F.box(7, .5, .5, .03); F.pop(); [(F.push(q * 3.4, 1.95, 17.02), F.box(.35, 3.9, .4, .025), F.pop()) for q in (-1, 1)]
# ------------------------------------------------------------------ signs: bent glass tubes on steel cases
def tube_text(g, txt, h, col, glow, r=.021, mx=1e9, z=.05, case=True):
    w, ls = strokes(txt); q = min(h, mx / w)
    for l in ls:
        P = [((p[0] - w / 2) * q, (p[1] - .5) * q, z) for p in rnd(l)]; g.set('plastic', col, glow, -.3); g.tube(P, r, 6); 
        for p in (P[0], P[-1]): g.push(*p); g.sphere(r, 6, 3); g.pop()
        if case: g.set('panel', (.10, .10, .11), 0, -.1); [(g.push(p[0], p[1], 0, 0, PI / 2), g.cyl(r * 1.1, r * .8, z, 7), g.pop()) for p in (P[0], P[-1])]
def tube_glyph(g, ch, h, col, glow, r=.021, z=.05):
    for l in L['glyphs'][ch]: P = [((p[0] - .5) * h, (.5 - p[1]) * h, z) for p in rnd([tuple(p) for p in l])]; g.set('plastic', col, glow, -.3); g.tube(P, r, 6); g.set('panel', (.10, .10, .11), 0, -.1); [(g.push(p[0], p[1], 0, 0, PI / 2), g.cyl(r * 1.1, r * .8, z, 7), g.pop()) for p in (P[0], P[-1])]
def frame_tube(g, a, e, r, col, glow, z): b = .05; g.set('plastic', col, glow, -.3); g.tube([(-a + b, -e, z), (a - b, -e, z), (a - b * .3, -e + b * .3, z), (a, -e + b, z), (a, e - b, z), (a - b * .3, e - b * .3, z), (a - b, e, z), (-a + b, e, z), (-a + b * .3, e - b * .3, z), (-a, e - b, z), (-a, -e + b, z), (-a + b * .3, -e + b * .3, z), (-a + b, -e, z)], r, 7)
for i, b in enumerate(L['blades']):
    x = b['side'] * (6 - b['w'] / 2 - .14); n = len(b['glyphs']); F.push(x, b['y'], b['z']); F.set('panel', (.08, .085, .095), 0, -.08, u=.6); F.box(b['w'] - .04, b['h'] - .04, .19, .018); [(F.push(q * (b['w'] / 2 - .02), 0, 0), F.box(.05, b['h'] + .02, .25, .014), F.pop(), F.push(0, q * (b['h'] / 2 - .02), 0), F.box(b['w'] + .02, .05, .25, .014), F.pop()) for q in (-1, 1)]; F.pop(); G.set('rust', (.34, .27, .22)); [(G.push(b['side'] * 5.92, b['y'] + b['h'] * q, b['z']), G.box(.35, .06, .06, .006), G.pop(), G.tube([(x, b['y'] + b['h'] / 2, b['z']), (b['side'] * 5.98, b['y'] + b['h'] / 2 + .7, b['z'])], .010, 5)) for q in (-.36, .36)]
    for s in (1, -1):
        G.push(x, b['y'], b['z'] + s * .097, 0 if s > 0 else PI)
        if b['style'] == 'box': pic(f'blade{i}', G.P(0, 0, .005), G.D(b['w'] - .07, 0, 0), G.D(0, b['h'] - .07, 0), 2.2, .3, 1 if b['z'] < -12 else 0)
        else:
            gh = min(b['w'] * .62, b['h'] / n * .66)
            for q in range(n): G.push(0, b['h'] * (.5 - (q + .5) / n), 0); tube_glyph(G, b['glyphs'][q], gh, b['color'], 6.2); G.pop()
            frame_tube(G, b['w'] * .42, b['h'] * .465, .012, mix(b['color'], (1, 1, 1), .1), 3.8, .04)
        G.pop()
for w in L['walls']:
    f = -w['side']; F.push(w['side'] * 5.88, w['y'], w['z'], f * PI / 2); F.set('panel', (.07, .075, .085), 0, -.08, u=.6); F.box(w['w'] - .04, w['h'] - .04, .15, .016); [(F.push(q * (w['w'] / 2 - .02), 0, .02), F.box(.05, w['h'] + .02, .21, .014), F.pop(), F.push(0, q * (w['h'] / 2 - .02), .02), F.box(w['w'] + .02, .05, .21, .014), F.pop()) for q in (-1, 1)]; G.st.append(G.M); G.M = F.M.copy() @ Matrix.Translation((0, 0, .076)); tube_text(G, w['text'], w['h'] * .5, w['color'], 6.2, .020, w['w'] * .82); frame_tube(G, w['w'] * .455, w['h'] * .39, .011, mix(w['color'], (1, 1, 1), .15), 3.4, .035); G.pop(); F.pop()
g = L['gate']; F.push(0, g['y'], g['z']); F.set('panel', (.08, .08, .09), 0, -.08, u=.6); F.box(g['w'] - .06, g['h'] - .06, .22, .02); [(F.push(q * g['w'] / 2, 0, 0), F.box(.10, g['h'] + .10, .30, .02), F.pop(), F.push(0, q * g['h'] / 2, 0), F.box(g['w'] + .1, .08, .30, .02), F.pop()) for q in (-1, 1)]; F.pop(); G.push(0, g['y'], g['z'] + .112); tube_text(G, g['text'], g['h'] * .56, g['color'], 6.6, .026, g['w'] * .86, .06); frame_tube(G, g['w'] * .475, g['h'] * .40, .014, (1, .72, .3), 3.6, .04); G.pop(); G.set('panel', (.22, .22, .24), 0, -.1)
for q in (-1, 1):
    G.push(q * g['w'] * .47, 0, g['z']); G.lathe([(.14, 0), (.14, .06), (.095, .10), (.09, 1.2), (.10, 1.22), (.10, 1.28), (.085, 1.30), (.08, g['y'] + .75), (.10, g['y'] + .77), (.0005, g['y'] + .86)], 16); G.pop(); [lantern(G, q * (g['w'] * .47 + .3), g['y'] - .75 - i * .55, g['z'] + .1, (1, .22, .10), .17, 2.6) for i in range(3)]; G.set('panel', (.22, .22, .24), 0, -.1)
[bulb(G, -g['w'] / 2 + .3 + i * (g['w'] - .6) / 14, g['y'] - g['h'] / 2 - .10, g['z'] + .10, (1, .72, .40), .035, 6) for i in range(15)]
b = L['bigsign']; ry = PI / 2 - b['rot']; F.push(b['x'], b['y'], b['z'], ry); F.set('panel', (.07, .075, .085), 0, -.08, u=.6); F.box(b['w'] - .05, b['h'] - .05, .16, .018); [(F.push(q * (b['w'] / 2 - .02), 0, .01), F.box(.07, b['h'] + .03, .24, .018), F.pop(), F.push(0, q * (b['h'] / 2 - .02), .01), F.box(b['w'] + .03, .07, .24, .018), F.pop()) for q in (-1, 1)]; F.set('rust', (.34, .27, .22)); [(F.push(q * b['w'], -b['h'] / 2 - .4, -.12), F.box(.09, .9, .09, .01), F.pop(), F.push(q * b['w'], -.1, -.45, 0, .7), F.box(.07, 1.5, .07, .01), F.pop()) for q in (-.35, .35)]; F.pop(); log('signs')
# ------------------------------------------------------------------ strings, cables, bridge
for a, bb, s, kind in L['strings']:
    cable(G, a, bb, s, .011, n=22); n = 17 if kind == 'bulb' else 6
    for i in range(n):
        t = (i + .5) / n; p = [a[e] + (bb[e] - a[e]) * t for e in range(3)]; p[1] -= s * 4 * t * (1 - t)
        if kind == 'bulb': bulb(G, p[0], p[1] - .06, p[2], (1, .45, .3) if i % 5 == 2 else (1, .70, .36), .036, 7)
        else: lantern(G, p[0], p[1] - .27, p[2], (1, .24, .10) if i % 2 else (1, .50, .16), .19 + .02 * (i % 3), 2.5, 1.1)
for i in range(13):
    z = -15 + i * 2.35 + R(-.4, .4); y = R(5.6, 9.5); [cable(G, (-6, y + R(-.2, .4), z + R(-.3, .3)), (6, y + R(-1, 1), z + R(-1.6, 1.6)), R(.3, 1.1), R(.008, .02)) for _ in range(3)]
b = L['bridge']; F.set('concrete', (.44, .44, .46), u=.5); F.push(0, b['y'] + b['h'] / 2, b['z']); F.box(20, b['h'], b['w'], .05); F.pop(); F.set('panel', (.18, .25, .29), 0, 0, u=.5); zf = b['z'] + b['w'] / 2
for y in (b['y'] - .10, b['y'] + b['h'] + .05): F.push(0, y, zf + .02); F.box(20, .14, .26, .014); F.pop()
for i in range(-14, 15): F.push(i * .65, b['y'] + b['h'] / 2, zf + .05); F.box(.05, b['h'], .16, .008); F.pop()
G.set('panel', (.30, .34, .36), 0, -.1); [(G.push(i * .325, b['y'] - .10 + q * (b['h'] + .15), zf + .155), G.sphere(.018, 7, 4), G.pop()) for i in range(-24, 25) for q in (0, 1)]
for s in (-1, 1):
    F.set('concrete', (.46, .45, .45), u=.5); F.push(s * 3.9, b['y'] / 2, zf - .4); F.box(.80, b['y'], .80, .05); F.pop(); F.push(s * 3.9, .25, zf - .4); F.box(1.0, .5, 1.0, .06); F.pop(); F.push(s * 3.9, b['y'] - .35, zf - .4); F.box(1.15, .5, 1.1, .05); F.pop(); F.set('panel', (.18, .25, .29)); F.push(s * 3.9 - s * .9, b['y'] - .55, zf - .4, 0, 0, s * .75); F.box(.16, 1.6, .3, .014); F.pop(); [pic(f'post{(q + (2 if s > 0 else 0)) % 6}', (s * 3.9 + (q - .5) * .40, 1.7 + q * .1, zf + .01), (.36, 0, 0), (0, .5, 0), 0., .9) for q in range(2)]
G.set('panel', (.12, .13, .14)); [(G.push(i * .6, b['y'] + b['h'] + .5, zf), G.box(.03, .85, .03, 0), G.pop()) for i in range(-16, 17)]; G.push(0, b['y'] + b['h'] + .93, zf); G.box(20, .05, .05, .008); G.pop(); G.set('plastic', (.7, .9, 1), 5)
for i in range(-3, 4): G.push(i * 2.4, b['y'] - .06, b['z'] + .6); G.box(1.0, .05, .09, .012); G.pop()
# street ironwork
for x, z in ((-1.9, 6.9), (3.1, -6.6), (.4, 12.4)):
    A.push(x, .006, z); A.set('rust', (.30, .28, .27), 0, -.15, u=1.); A.lathe([(.34, -.004), (.34, .004), (.30, .006), (.30, .001), (.28, .001), (.28, .006), (.0005, .006)], 30); [(A.push(cos(q * 1.05) * r2, .008, sin(q * 1.05) * r2, -q * 1.05), A.box(.07, .006, .03, 0), A.pop()) for q in range(6) for r2 in (.12, .21)]; A.pop()
exec(open(HERE + '/b_scene3.py').read())
