"""Sprites de masmorra e rito, natureza, vila e guerra, e efeitos (fogo, fumaca, brasas). Catalogo ampliado.
Mesmo contrato de sprites_casa.py."""
import math

from .sprites_casa import W_, ESC, CLA, _sobre

PEDRA = (124, 120, 114)
OSSO = (232, 224, 204)


def _mix(a, b, t):
    return tuple(int(x + (y - x) * t) for x, y in zip(a, b))


def _poli(cx, cy, r, n, rnd, lo=.8, hi=1.05, gira=0.0):
    return [(cx + r * rnd.uniform(lo, hi) * math.cos(gira + 2 * math.pi * i / n), cy + r * rnd.uniform(lo, hi) * math.sin(gira + 2 * math.pi * i / n)) for i in range(n)]


# ---------- masmorra e rito ----------
def d_grilhoes(d, cx, cy, S, k, rnd, p):
    L = p.get("comp", 1) * S
    n = max(4, int(L / (.09 * S)))
    for i in range(n):
        x = cx - L / 2 + L * i / (n - 1)
        y = cy + math.sin(i * .9) * .04 * S
        if i % 2:
            d.ellipse([x - 5 * k, y - 3 * k, x + 5 * k, y + 3 * k], outline=(70, 72, 82, 255), width=W_(3, k))
        else:
            d.ellipse([x - 3 * k, y - 5 * k, x + 3 * k, y + 5 * k], outline=(110, 112, 124, 255), width=W_(3, k))
    for x in (cx - L / 2, cx + L / 2):
        d.ellipse([x - .12 * S, cy - .12 * S, x + .12 * S, cy + .12 * S], outline=(60, 62, 72, 255), width=W_(6, k))
        d.arc([x - .12 * S, cy - .12 * S, x + .12 * S, cy + .12 * S], 200, 260, fill=(170, 172, 184, 255), width=W_(2, k))


def d_pelourinho(d, cx, cy, S, k, rnd, p):
    w = 1.3 * S
    d.rounded_rectangle([cx - w / 2, cy - .16 * S, cx + w / 2, cy + .16 * S], radius=W_(5, k), fill=(122, 84, 48, 255), outline=(44, 28, 16, 255), width=W_(4, k))
    for x, r in ((cx - w * .32, .07), (cx, .1), (cx + w * .32, .07)):
        d.ellipse([x - r * S, cy - r * S, x + r * S, cy + r * S], fill=(30, 20, 12, 255))
    d.line([cx - w / 2 + 5 * k, cy, cx + w / 2 - 5 * k, cy], fill=(70, 46, 26, 200), width=W_(2, k))
    d.ellipse([cx - .16 * S, cy + .1 * S, cx + .16 * S, cy + .42 * S], fill=(100, 70, 40, 255), outline=(44, 28, 16, 255), width=W_(3, k))


def d_forca(d, cx, cy, S, k, rnd, p):
    w = 2.2 * S
    x0, y0 = cx - w / 2, cy - w / 2
    d.rounded_rectangle([x0, y0, x0 + w, y0 + w], radius=W_(5, k), fill=(120, 84, 50, 255), outline=(44, 28, 16, 255), width=W_(4, k))
    for j in range(1, 9):
        d.line([x0 + 4 * k, y0 + w * j / 9, x0 + w - 4 * k, y0 + w * j / 9], fill=(80, 54, 30, 200), width=W_(2, k))
    d.rectangle([cx - .45 * S, cy - .2 * S, cx + .45 * S, cy + .4 * S], fill=(30, 20, 14, 255), outline=(60, 40, 22, 255), width=W_(3, k))
    d.line([cx - .45 * S, cy + .1 * S, cx + .45 * S, cy + .1 * S], fill=(60, 40, 22, 255), width=W_(2, k))
    d.rectangle([x0 + .1 * S, y0 + .1 * S, x0 + .32 * S, y0 + .32 * S], fill=(96, 64, 36, 255), outline=(36, 22, 12, 255), width=W_(3, k))
    d.line([x0 + .21 * S, y0 + .21 * S, cx, y0 + .21 * S], fill=(96, 64, 36, 255), width=W_(12, k))
    d.line([cx, y0 + .21 * S, cx, cy - .05 * S], fill=(196, 164, 104, 255), width=W_(3, k))
    d.ellipse([cx - .1 * S, cy - .12 * S, cx + .1 * S, cy + .08 * S], outline=(196, 164, 104, 255), width=W_(3, k))
    d.rectangle([x0 + w - .1 * S, cy - .5 * S, x0 + w + .4 * S, cy + .5 * S], fill=(110, 76, 44, 255), outline=(44, 28, 16, 255), width=W_(3, k))
    for j in range(1, 5):
        d.line([x0 + w - .1 * S + .5 * S * j / 5, cy - .5 * S, x0 + w - .1 * S + .5 * S * j / 5, cy + .5 * S], fill=(70, 46, 26, 255), width=W_(2, k))


def d_obelisco(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .5) * S
    d.rectangle([cx - r, cy - r, cx + r, cy + r], fill=(96, 92, 88, 255), outline=(36, 34, 32, 255), width=W_(4, k))
    d.polygon([(cx - r, cy - r), (cx, cy), (cx + r, cy - r)], fill=(150, 146, 140, 255), outline=(60, 58, 54, 255))
    d.polygon([(cx - r, cy - r), (cx, cy), (cx - r, cy + r)], fill=(126, 122, 116, 255), outline=(60, 58, 54, 255))
    d.polygon([(cx + r, cy + r), (cx, cy), (cx - r, cy + r)], fill=(84, 80, 76, 255), outline=(60, 58, 54, 255))
    d.polygon([(cx + r, cy + r), (cx, cy), (cx + r, cy - r)], fill=(104, 100, 96, 255), outline=(60, 58, 54, 255))
    if p.get("cor"):
        c = tuple(p["cor"])
        for f in (.3, .55, .8):
            d.line([cx - r * f * .5, cy - r * f, cx + r * f * .5, cy - r * f], fill=c + (255,), width=W_(3, k))


def d_runa(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .6) * S
    c = tuple(p.get("cor") or (90, 200, 240))
    cl = CLA(c, 90)

    def corpo(g):
        g.ellipse([cx - r * 1.15, cy - r * 1.15, cx + r * 1.15, cy + r * 1.15], fill=c + (40,))
        g.ellipse([cx - r, cy - r, cx + r, cy + r], outline=cl + (230,), width=W_(4, k))
        n = rnd.randint(3, 5)
        pts = [(cx + r * .7 * math.cos(2 * math.pi * i / n + rnd.uniform(-.3, .3)), cy + r * .7 * math.sin(2 * math.pi * i / n + rnd.uniform(-.3, .3))) for i in range(n)]
        for i in range(n):
            g.line([pts[i], pts[(i + rnd.randint(1, 2)) % n]], fill=cl + (255,), width=W_(4, k))
        g.line([cx, cy - r * .8, cx, cy + r * .8], fill=cl + (255,), width=W_(3, k))
    _sobre(d, corpo)


def d_portal(d, cx, cy, S, k, rnd, p):
    r = p.get("r", 1.2) * S
    c = tuple(p.get("cor") or (150, 90, 240))

    def miolo(g):
        for i in range(10, 0, -1):
            f = i / 10
            g.ellipse([cx - r * .82 * f, cy - r * .82 * f, cx + r * .82 * f, cy + r * .82 * f], fill=_mix(ESC(c, .3), CLA(c, 110), 1 - f) + (230,))
        for j in range(5):
            a0 = j * 72
            g.arc([cx - r * .7, cy - r * .7, cx + r * .7, cy + r * .7], a0, a0 + 50, fill=CLA(c, 120) + (200,), width=W_(3, k))
            g.arc([cx - r * .42, cy - r * .42, cx + r * .42, cy + r * .42], a0 + 30, a0 + 70, fill=CLA(c, 140) + (220,), width=W_(3, k))
    _sobre(d, miolo)
    n = 14
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n + .03, 2 * math.pi * (i + 1) / n - .03
        pts = [(cx + r * math.cos(a0), cy + r * math.sin(a0)), (cx + r * math.cos(a1), cy + r * math.sin(a1)),
               (cx + r * .84 * math.cos(a1), cy + r * .84 * math.sin(a1)), (cx + r * .84 * math.cos(a0), cy + r * .84 * math.sin(a0))]
        g = rnd.randint(104, 136)
        d.polygon(pts, fill=(g, g - 3, g - 8, 255), outline=(36, 34, 32, 255))


def d_esqueleto(d, cx, cy, S, k, rnd, p):
    """Corpo deitado, cabeca para cima (rot 0)."""
    s = S
    d.ellipse([cx - .17 * s, cy - .86 * s, cx + .17 * s, cy - .54 * s], fill=OSSO + (255,), outline=(110, 100, 80, 255), width=W_(2, k))
    for ex in (-.06, .06):
        d.ellipse([cx + ex * s - .04 * s, cy - .74 * s, cx + ex * s + .04 * s, cy - .66 * s], fill=(30, 26, 22, 255))
    d.line([cx, cy - .52 * s, cx, cy + .2 * s], fill=OSSO + (255,), width=W_(5, k))
    for i in range(5):
        y = cy - .42 * s + i * .1 * s
        d.arc([cx - .2 * s, y - .06 * s, cx + .2 * s, y + .08 * s], 200, 340, fill=OSSO + (255,), width=W_(3, k))
    d.ellipse([cx - .16 * s, cy + .14 * s, cx + .16 * s, cy + .3 * s], outline=OSSO + (255,), width=W_(4, k))
    for sx in (-1, 1):
        a1 = (cx + sx * .2 * s, cy - .44 * s)
        a2 = (cx + sx * (.3 + rnd.uniform(0, .1)) * s, cy - .14 * s)
        a3 = (cx + sx * (.28 + rnd.uniform(-.05, .15)) * s, cy + .14 * s)
        d.line([a1, a2, a3], fill=OSSO + (255,), width=W_(4, k))
        l1 = (cx + sx * .1 * s, cy + .28 * s)
        l2 = (cx + sx * (.14 + rnd.uniform(0, .06)) * s, cy + .58 * s)
        l3 = (cx + sx * (.14 + rnd.uniform(-.02, .1)) * s, cy + .88 * s)
        d.line([l1, l2, l3], fill=OSSO + (255,), width=W_(5, k))


def d_corpo(d, cx, cy, S, k, rnd, p):
    """Corpo caido (vitima, guarda), cabeca para cima (rot 0). cor = roupa."""
    c = tuple(p.get("cor") or (90, 70, 110))
    s = S
    if p.get("sangue", True):
        def poca(g):
            pts = _poli(cx + .1 * s, cy - .1 * s, .42 * s, 12, rnd, .6, 1.0)
            g.polygon(pts, fill=(120, 14, 18, 150))
        _sobre(d, poca)
    for sx in (-1, 1):
        d.line([cx + sx * .1 * s, cy + .2 * s, cx + sx * (.16 + rnd.uniform(0, .08)) * s, cy + .86 * s], fill=ESC(c, .6) + (255,), width=W_(16, k))
        d.line([cx + sx * .24 * s, cy - .32 * s, cx + sx * (.36 + rnd.uniform(0, .12)) * s, cy + rnd.uniform(-.1, .2) * s], fill=c + (255,), width=W_(13, k))
    d.rounded_rectangle([cx - .27 * s, cy - .42 * s, cx + .27 * s, cy + .28 * s], radius=W_(14, k), fill=c + (255,), outline=ESC(c, .4) + (255,), width=W_(3, k))
    d.line([cx - .25 * s, cy + .12 * s, cx + .25 * s, cy + .12 * s], fill=(70, 46, 26, 255), width=W_(5, k))
    d.ellipse([cx - .15 * s, cy - .74 * s, cx + .15 * s, cy - .44 * s], fill=(196, 150, 116, 255), outline=(90, 60, 40, 255), width=W_(2, k))
    d.ellipse([cx - .15 * s, cy - .74 * s, cx + .15 * s, cy - .56 * s], fill=(70, 50, 34, 255))


def d_cranios(d, cx, cy, S, k, rnd, p):
    R = p.get("r", .5) * S
    itens = sorted((cy + rr * math.sin(a), cx + rr * math.cos(a)) for a, rr in ((rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random()) * .75) for _ in range(rnd.randint(6, 10))))
    for y, x in itens:
        r = rnd.uniform(.1, .14) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=OSSO + (255,), outline=(110, 100, 80, 255), width=W_(2, k))
        for ex in (-.4, .4):
            d.ellipse([x + ex * r - r * .22, y - r * .1 - r * .22, x + ex * r + r * .22, y - r * .1 + r * .22], fill=(30, 26, 22, 255))
        d.line([x - r * .3, y + r * .5, x + r * .3, y + r * .5], fill=(110, 100, 80, 255), width=W_(2, k))


def d_urna(d, cx, cy, S, k, rnd, p):
    r = .3 * S
    c = tuple(p.get("cor") or (70, 90, 110))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c + (255,), outline=ESC(c, .35) + (255,), width=W_(3, k))
    d.ellipse([cx - r * .7, cy - r * .7, cx + r * .7, cy + r * .7], outline=(200, 170, 80, 255), width=W_(2, k))
    d.ellipse([cx - r * .4, cy - r * .4, cx + r * .4, cy + r * .4], fill=CLA(c, 30) + (255,), outline=ESC(c, .4) + (255,), width=W_(2, k))
    d.ellipse([cx - r * .12, cy - r * .12, cx + r * .12, cy + r * .12], fill=(200, 170, 80, 255))


def d_lapide(d, cx, cy, S, k, rnd, p):
    w, h = .8 * S, .36 * S
    g = rnd.randint(110, 140)
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(14, k), fill=(g, g - 2, g - 6, 255), outline=(40, 38, 36, 255), width=W_(4, k))
    d.line([cx - w * .36, cy - h * .25, cx + w * .3, cy - h * .25], fill=(255, 255, 255, 60), width=W_(2, k))
    d.line([cx, cy - h * .3, cx, cy + h * .3], fill=(70, 68, 64, 255), width=W_(3, k))
    d.line([cx - w * .12, cy - h * .05, cx + w * .12, cy - h * .05], fill=(70, 68, 64, 255), width=W_(3, k))
    if rnd.random() < .5:
        d.ellipse([cx + w * .15, cy, cx + w * .45, cy + h * .4], fill=(70, 100, 56, 180))


def d_cova(d, cx, cy, S, k, rnd, p):
    w, h = 1.0 * S, 2.0 * S
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(6, k), fill=(30, 22, 16, 255), outline=(80, 60, 40, 255), width=W_(4, k))
    d.rectangle([cx - w * .38, cy - h * .42, cx + w * .38, cy + h * .42], fill=(16, 12, 10, 255))
    for _ in range(18):
        x, y, r = cx + w * .5 + rnd.uniform(.05, .5) * S, cy + rnd.uniform(-.45, .45) * h, rnd.uniform(.08, .18) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(116, 92, 62, 255), outline=(70, 54, 36, 255))
    d.line([cx + w * .6, cy - h * .5, cx + w * .9, cy - h * .1], fill=(120, 84, 48, 255), width=W_(5, k))
    d.polygon([(cx + w * .82, cy - h * .16), (cx + w * 1.0, cy - h * .06), (cx + w * .92, cy + h * .04), (cx + w * .76, cy - h * .06)], fill=(140, 142, 152, 255), outline=(50, 50, 56, 255))


def d_coluna_caida(d, cx, cy, S, k, rnd, p):
    L, w = p.get("comp", 3) * S, .7 * S
    x0 = cx - L / 2
    segs = rnd.randint(2, 3)
    x = x0
    for i in range(segs):
        sl = L / segs - .06 * S
        d.rectangle([x, cy - w / 2, x + sl, cy + w / 2], fill=(150, 146, 138, 255), outline=(50, 48, 46, 255), width=W_(3, k))
        for j in range(1, 5):
            yy = cy - w / 2 + w * j / 5
            d.line([x + 3 * k, yy, x + sl - 3 * k, yy], fill=(110, 106, 100, 255), width=W_(2, k))
        d.line([x + 4 * k, cy - w / 2 + 4 * k, x + sl - 4 * k, cy - w / 2 + 4 * k], fill=(230, 226, 218, 90), width=W_(2, k))
        x += sl + .06 * S
    d.ellipse([x0 - w * .25, cy - w / 2, x0 + w * .25, cy + w / 2], fill=(176, 172, 164, 255), outline=(60, 58, 54, 255), width=W_(3, k))
    for _ in range(8):
        a, rr = rnd.uniform(0, 2 * math.pi), rnd.uniform(.1, .4) * S
        px, py, r = cx + L / 2 + rr * math.cos(a), cy + rr * math.sin(a), rnd.uniform(.05, .12) * S
        d.ellipse([px - r, py - r, px + r, py + r], fill=(140, 136, 128, 255), outline=(50, 48, 46, 255))


def d_grade_chao(d, cx, cy, S, k, rnd, p):
    w = p.get("larg", .9) * S
    d.rectangle([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=(14, 12, 12, 255), outline=(40, 40, 46, 255), width=W_(5, k))
    n = 6
    for i in range(1, n):
        x = cx - w / 2 + w * i / n
        d.line([x, cy - w / 2, x, cy + w / 2], fill=(80, 82, 92, 255), width=W_(4, k))
        d.line([x - 1.5 * k, cy - w / 2, x - 1.5 * k, cy + w / 2], fill=(150, 152, 164, 160), width=W_(1, k))
    d.line([cx - w / 2, cy, cx + w / 2, cy], fill=(70, 72, 82, 255), width=W_(4, k))


def d_alavanca(d, cx, cy, S, k, rnd, p):
    w, h = .5 * S, .3 * S
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(4, k), fill=(84, 84, 94, 255), outline=(26, 26, 30, 255), width=W_(3, k))
    d.line([cx - w * .3, cy, cx + w * .3, cy], fill=(30, 30, 34, 255), width=W_(4, k))
    d.line([cx, cy, cx + w * .2, cy - .38 * S], fill=(120, 122, 134, 255), width=W_(6, k))
    d.ellipse([cx + w * .2 - .07 * S, cy - .45 * S, cx + w * .2 + .07 * S, cy - .31 * S], fill=(170, 40, 36, 255), outline=(60, 14, 12, 255), width=W_(2, k))


def d_engrenagem(d, cx, cy, S, k, rnd, p):
    r = p.get("r", 1) * S
    c = tuple(p.get("cor") or (110, 100, 86))
    n = max(8, int(r / S * 12))
    pts = []
    for i in range(n * 2):
        a = math.pi * i / n
        rr = r if (i % 2 == 0) else r * .82
        for da in (-.38, .38):
            pts.append((cx + rr * math.cos(a + da * math.pi / n), cy + rr * math.sin(a + da * math.pi / n)))
    d.polygon(pts, fill=c + (255,), outline=ESC(c, .35) + (255,))
    d.ellipse([cx - r * .68, cy - r * .68, cx + r * .68, cy + r * .68], fill=ESC(c, .75) + (255,), outline=ESC(c, .4) + (255,), width=W_(3, k))
    for i in range(5):
        a = 2 * math.pi * i / 5
        d.line([cx, cy, cx + r * .66 * math.cos(a), cy + r * .66 * math.sin(a)], fill=c + (255,), width=W_(10, k))
    d.ellipse([cx - r * .2, cy - r * .2, cx + r * .2, cy + r * .2], fill=CLA(c, 30) + (255,), outline=ESC(c, .35) + (255,), width=W_(3, k))
    d.ellipse([cx - r * .07, cy - r * .07, cx + r * .07, cy + r * .07], fill=(20, 18, 16, 255))
    d.arc([cx - r * .9, cy - r * .9, cx + r * .9, cy + r * .9], 200, 250, fill=(255, 240, 210, 110), width=W_(3, k))


def d_roda_dagua(d, cx, cy, S, k, rnd, p):
    """Roda d'agua (ou de bomba) vista de cima: um tambor de pas, eixo atravessando. rot 0 = eixo horizontal."""
    L, w = p.get("larg", 2.6) * S, .9 * S
    d.line([cx - w / 2 - .5 * S, cy, cx + w / 2 + .5 * S, cy], fill=(60, 60, 68, 255), width=W_(10, k))
    d.rounded_rectangle([cx - w / 2, cy - L / 2, cx + w / 2, cy + L / 2], radius=W_(8, k), fill=(104, 72, 42, 255), outline=(40, 26, 14, 255), width=W_(4, k))
    n = max(6, int(L / (.22 * S)))
    for i in range(n + 1):
        y = cy - L / 2 + L * i / n
        d.line([cx - w / 2, y, cx + w / 2, y], fill=(150, 110, 66, 255), width=W_(5, k))
    for sx in (-1, 1):
        d.line([cx + sx * w / 2, cy - L / 2, cx + sx * w / 2, cy + L / 2], fill=(70, 70, 78, 255), width=W_(5, k))


# ---------- natureza ----------
def d_arvore_morta(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1.6) * S

    def galho(x, y, a, L, w, n):
        x2, y2 = x + L * math.cos(a), y + L * math.sin(a)
        d.line([x, y, x2, y2], fill=(40, 30, 24, 255), width=max(1, int(w + 3 * k)))
        d.line([x, y, x2, y2], fill=(96, 78, 62, 255), width=max(1, int(w)))
        if n > 0:
            for da in (-.5, .45):
                galho(x2, y2, a + da + rnd.uniform(-.2, .2), L * rnd.uniform(.55, .7), w * .62, n - 1)
    for i in range(rnd.randint(4, 6)):
        a = 2 * math.pi * i / 5 + rnd.uniform(-.3, .3)
        galho(cx, cy, a, R * .45, .16 * S, 2)
    d.ellipse([cx - .22 * S, cy - .22 * S, cx + .22 * S, cy + .22 * S], fill=(90, 72, 56, 255), outline=(40, 30, 24, 255), width=W_(3, k))
    for f in (.14, .07):
        d.ellipse([cx - f * S, cy - f * S, cx + f * S, cy + f * S], outline=(60, 48, 38, 255), width=W_(2, k))


def d_samambaia(d, cx, cy, S, k, rnd, p):
    R = p.get("r", .7) * S
    dark, light = p["_arbusto"]
    for i in range(rnd.randint(6, 9)):
        a = 2 * math.pi * i / 7 + rnd.uniform(-.25, .25)
        L = R * rnd.uniform(.75, 1)
        ca, sa = math.cos(a), math.sin(a)
        col = _mix(dark, light, .3 + .5 * max(0, -ca * .6 - sa * .8))
        d.line([cx, cy, cx + ca * L, cy + sa * L], fill=ESC(col, .6) + (255,), width=W_(3, k))
        for j in range(1, 8):
            t = j / 8
            bx, by = cx + ca * L * t, cy + sa * L * t
            fl = (1 - t) * .3 * R + .04 * R
            for sg in (-1, 1):
                d.line([bx, by, bx + (-sa * sg + ca * .4) * fl, by + (ca * sg + sa * .4) * fl], fill=col + (255,), width=W_(4, k))


def d_folhas(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1) * S
    pal = [tuple(p["cor"])] if p.get("cor") else [(176, 96, 40), (200, 140, 50), (150, 60, 36), (120, 110, 44), (210, 170, 70)]

    def corpo(g):
        for _ in range(int(30 + 30 * R / S)):
            a, rr = rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random())
            x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
            t = rnd.uniform(0, math.pi)
            L = rnd.uniform(.06, .1) * S
            c = rnd.choice(pal)
            g.ellipse([x - L, y - L * .5, x + L, y + L * .5], fill=c + (230,))
            g.line([x - L * math.cos(t), y - L * math.sin(t) * .4, x + L * math.cos(t), y + L * math.sin(t) * .4], fill=ESC(c, .55) + (200,), width=W_(1, k))
    _sobre(d, corpo)


def d_raizes(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1) * S

    def corpo(g):
        def raiz(x, y, a, L, w, n):
            pts = [(x, y)]
            for _ in range(4):
                a += rnd.uniform(-.4, .4)
                x, y = x + L / 4 * math.cos(a), y + L / 4 * math.sin(a)
                pts.append((x, y))
            g.line(pts, fill=(64, 46, 30, 255), width=max(1, int(w + 2 * k)), joint="curve")
            g.line(pts, fill=(120, 90, 60, 255), width=max(1, int(w)), joint="curve")
            if n:
                raiz(x, y, a + rnd.choice((-.6, .6)), L * .6, w * .6, n - 1)
        for i in range(rnd.randint(5, 7)):
            raiz(cx, cy, 2 * math.pi * i / 6 + rnd.uniform(-.3, .3), R * .7, .1 * S, 1)
    _sobre(d, corpo)


def d_gravetos(d, cx, cy, S, k, rnd, p):
    R = p.get("r", .4) * S
    for _ in range(12):
        a, rr = rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random()) * .6
        x, y, t = cx + rr * math.cos(a), cy + rr * math.sin(a), rnd.uniform(0, math.pi)
        L = rnd.uniform(.25, .45) * S
        d.line([x - L / 2 * math.cos(t), y - L / 2 * math.sin(t), x + L / 2 * math.cos(t), y + L / 2 * math.sin(t)], fill=(60, 42, 26, 255), width=W_(6, k))
        d.line([x - L / 2 * math.cos(t), y - L / 2 * math.sin(t), x + L / 2 * math.cos(t), y + L / 2 * math.sin(t)], fill=(140, 104, 66, 255), width=W_(3, k))


def d_ninho(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .8) * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(110, 84, 50, 255), outline=(50, 36, 20, 255), width=W_(3, k))
    for _ in range(int(60 * r / S)):
        a, rr = rnd.uniform(0, 2 * math.pi), r * rnd.uniform(.55, 1.0)
        x, y, t = cx + rr * math.cos(a), cy + rr * math.sin(a), a + math.pi / 2 + rnd.uniform(-.5, .5)
        L = rnd.uniform(.12, .3) * S
        d.line([x - L / 2 * math.cos(t), y - L / 2 * math.sin(t), x + L / 2 * math.cos(t), y + L / 2 * math.sin(t)], fill=rnd.choice([(150, 116, 70), (90, 66, 38), (176, 140, 90)]) + (255,), width=W_(3, k))
    d.ellipse([cx - r * .55, cy - r * .55, cx + r * .55, cy + r * .55], fill=(70, 52, 30, 255))
    c = tuple(p.get("cor") or (226, 220, 200))
    for _ in range(rnd.randint(2, 4)):
        a, rr = rnd.uniform(0, 2 * math.pi), r * rnd.uniform(0, .3)
        x, y, er = cx + rr * math.cos(a), cy + rr * math.sin(a), r * .2
        d.ellipse([x - er * .8, y - er, x + er * .8, y + er], fill=c + (255,), outline=ESC(c, .5) + (255,), width=W_(2, k))
        d.ellipse([x - er * .5, y - er * .7, x - er * .1, y - er * .2], fill=(255, 255, 255, 120))


def d_cupinzeiro(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .6) * S
    pts = _poli(cx, cy, r, 11, rnd)
    d.polygon(pts, fill=(150, 104, 66, 255), outline=(66, 44, 26, 255))
    for f, a in ((.72, 20), (.46, 36), (.22, 52)):
        q = [(cx + (x - cx) * f - r * .08, cy + (y - cy) * f - r * .1) for x, y in pts]
        d.polygon(q, fill=(min(255, 150 + a), min(255, 104 + a), min(255, 66 + a), 255), outline=(96, 66, 40, 200))
    for _ in range(5):
        a, rr = rnd.uniform(0, 2 * math.pi), r * rnd.uniform(.1, .7)
        x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        d.ellipse([x - 3 * k, y - 3 * k, x + 3 * k, y + 3 * k], fill=(40, 26, 16, 255))


def d_menhir(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .5) * S
    pts = [(cx + r * .62 * rnd.uniform(.8, 1.05) * math.cos(2 * math.pi * i / 8), cy + r * rnd.uniform(.85, 1.05) * math.sin(2 * math.pi * i / 8)) for i in range(8)]
    g = rnd.randint(106, 124)
    d.polygon(pts, fill=(g, g - 2, g - 6, 255), outline=(36, 34, 32, 255))
    q = [(cx + (x - cx) * .6 - r * .06, cy + (y - cy) * .7 - r * .08) for x, y in pts]
    d.polygon(q, fill=(g + 30, g + 28, g + 22, 255))
    if p.get("cor"):
        c = tuple(p["cor"])
        _sobre(d, lambda gd: gd.ellipse([cx - r * 1.3, cy - r * 1.3, cx + r * 1.3, cy + r * 1.3], fill=c + (40,)))
        for i in range(3):
            y = cy - r * .5 + i * r * .45
            d.line([cx - r * .25, y, cx + r * .2, y + r * .1], fill=CLA(c, 80) + (255,), width=W_(3, k))
    d.ellipse([cx + r * .1, cy + r * .2, cx + r * .5, cy + r * .6], fill=(70, 100, 56, 180))


def d_vinhas(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1) * S

    def corpo(g):
        for _ in range(rnd.randint(4, 6)):
            a = rnd.uniform(0, 2 * math.pi)
            x, y = cx + R * .8 * math.cos(a), cy + R * .8 * math.sin(a)
            pts = [(x, y)]
            t = a + math.pi + rnd.uniform(-.6, .6)
            for _ in range(10):
                t += rnd.uniform(-.5, .5)
                x, y = x + .2 * S * math.cos(t), y + .2 * S * math.sin(t)
                pts.append((x, y))
            g.line(pts, fill=(44, 80, 36, 255), width=W_(4, k), joint="curve")
            for px, py in pts[1::2]:
                lr = rnd.uniform(.06, .1) * S
                g.ellipse([px - lr, py - lr * .7, px + lr, py + lr * .7], fill=rnd.choice([(60, 120, 50), (84, 146, 60), (46, 96, 40)]) + (255,))
    _sobre(d, corpo)


def d_seixos(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1) * S
    for _ in range(int(14 + 20 * R / S)):
        a, rr = rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random())
        x, y, r = cx + rr * math.cos(a), cy + rr * math.sin(a), rnd.uniform(.03, .08) * S
        g = rnd.randint(110, 180)
        d.ellipse([x - r, y - r * .8, x + r, y + r * .8], fill=(g, g - 4, g - 12, 255), outline=(60, 56, 52, 200))


def d_cavalo(d, cx, cy, S, k, rnd, p):
    """Cavalo visto de cima, cabeca para cima (rot 0)."""
    c = tuple(p.get("cor") or (120, 76, 44))
    s = S
    d.line([cx, cy + .55 * s, cx + rnd.uniform(-.1, .1) * s, cy + .95 * s], fill=ESC(c, .45) + (255,), width=W_(10, k))
    d.ellipse([cx - .34 * s, cy - .5 * s, cx + .34 * s, cy + .62 * s], fill=c + (255,), outline=ESC(c, .35) + (255,), width=W_(3, k))
    d.polygon([(cx - .14 * s, cy - .42 * s), (cx + .14 * s, cy - .42 * s), (cx + .1 * s, cy - .92 * s), (cx - .1 * s, cy - .92 * s)], fill=c + (255,), outline=ESC(c, .35) + (255,))
    d.ellipse([cx - .12 * s, cy - 1.12 * s, cx + .12 * s, cy - .82 * s], fill=c + (255,), outline=ESC(c, .35) + (255,), width=W_(3, k))
    d.line([cx, cy - .9 * s, cx, cy - .3 * s], fill=ESC(c, .4) + (255,), width=W_(6, k))
    for sx in (-1, 1):
        d.polygon([(cx + sx * .06 * s, cy - .86 * s), (cx + sx * .12 * s, cy - .98 * s), (cx + sx * .1 * s, cy - .84 * s)], fill=ESC(c, .6) + (255,))
    d.ellipse([cx - .22 * s, cy - .3 * s, cx + .1 * s, cy + .1 * s], fill=CLA(c, 30) + (120,))
    if p.get("sela", False):
        d.rounded_rectangle([cx - .3 * s, cy - .18 * s, cx + .3 * s, cy + .22 * s], radius=W_(8, k), fill=(90, 50, 30, 255), outline=(40, 22, 12, 255), width=W_(3, k))


# ---------- vila, estrada e guerra ----------
def d_poste(d, cx, cy, S, k, rnd, p):
    r = .16 * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(50, 50, 58, 255), outline=(20, 20, 24, 255), width=W_(3, k))
    d.line([cx, cy, cx + .3 * S, cy - .12 * S], fill=(50, 50, 58, 255), width=W_(5, k))
    lx, ly = cx + .34 * S, cy - .12 * S
    d.rectangle([lx - .1 * S, ly - .1 * S, lx + .1 * S, ly + .1 * S], fill=(255, 226, 150, 255), outline=(60, 50, 30, 255), width=W_(3, k))


def d_placa(d, cx, cy, S, k, rnd, p):
    d.ellipse([cx - .1 * S, cy - .1 * S, cx + .1 * S, cy + .1 * S], fill=(90, 62, 36, 255), outline=(36, 22, 12, 255), width=W_(2, k))
    for i, (a, L) in enumerate(((-20, .6), (160, .5), (60, .45))[:rnd.randint(2, 3)]):
        t = math.radians(a)
        ca, sa = math.cos(t), math.sin(t)
        x0, y0 = cx + ca * .05 * S, cy + sa * .05 * S
        pts = [(x0 - sa * .08 * S, y0 + ca * .08 * S), (x0 + ca * L * S - sa * .08 * S, y0 + sa * L * S + ca * .08 * S), (x0 + ca * (L + .12) * S, y0 + sa * (L + .12) * S),
               (x0 + ca * L * S + sa * .08 * S, y0 + sa * L * S - ca * .08 * S), (x0 + sa * .08 * S, y0 - ca * .08 * S)]
        d.polygon(pts, fill=(160, 120, 74, 255), outline=(60, 40, 22, 255))
        d.line([x0 + ca * .12 * S, y0 + sa * .12 * S, x0 + ca * (L - .05) * S, y0 + sa * (L - .05) * S], fill=(70, 46, 26, 200), width=W_(2, k))


def d_carrinho(d, cx, cy, S, k, rnd, p):
    w, h = .9 * S, 1.2 * S
    for sx in (-1, 1):
        d.rounded_rectangle([cx + sx * w / 2 - 5 * k, cy - .18 * S, cx + sx * w / 2 + 5 * k, cy + .18 * S], radius=W_(4, k), fill=(46, 32, 20, 255))
        d.line([cx + sx * w * .3, cy + h / 2, cx + sx * w * .22, cy + h / 2 + .45 * S], fill=(110, 76, 44, 255), width=W_(5, k))
    _tab = (124, 88, 52)
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(5, k), fill=_tab + (255,), outline=(44, 28, 16, 255), width=W_(4, k))
    for j in range(1, 5):
        d.line([cx - w / 2 + 4 * k, cy - h / 2 + h * j / 5, cx + w / 2 - 4 * k, cy - h / 2 + h * j / 5], fill=(80, 54, 30, 200), width=W_(2, k))
    carga = p.get("carga", "nada")
    if carga == "feno":
        d.ellipse([cx - w * .4, cy - h * .4, cx + w * .4, cy + h * .4], fill=(214, 182, 92, 255), outline=(120, 90, 40, 255), width=W_(2, k))
    elif carga == "caixas":
        for dy in (-.2, .2):
            d.rectangle([cx - w * .3, cy + dy * h - .18 * S, cx + w * .3, cy + dy * h + .18 * S], fill=(140, 100, 60, 255), outline=(50, 32, 18, 255), width=W_(3, k))


def d_cocho(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 1.6) * S, .55 * S
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(6, k), fill=(110, 76, 44, 255), outline=(40, 26, 14, 255), width=W_(4, k))
    d.rounded_rectangle([cx - w / 2 + 8 * k, cy - h / 2 + 8 * k, cx + w / 2 - 8 * k, cy + h / 2 - 8 * k], radius=W_(4, k), fill=(60, 116, 140, 255), outline=(36, 70, 90, 255), width=W_(2, k))
    d.line([cx - w * .35, cy - h * .12, cx - w * .1, cy - h * .12], fill=(200, 230, 240, 180), width=W_(2, k))


def d_lenha(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 1.4) * S, .7 * S
    r = .11 * S
    linhas = max(2, int(h / (2 * r)))
    for j in range(linhas):
        y = cy - h / 2 + r + j * 2 * r * .92
        x = cx - w / 2 + r + (r if j % 2 else 0)
        while x < cx + w / 2 - r * .5:
            rr = r * rnd.uniform(.85, 1.05)
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(188, 148, 98, 255), outline=(70, 46, 26, 255), width=W_(2, k))
            d.ellipse([x - rr * .5, y - rr * .5, x + rr * .5, y + rr * .5], outline=(140, 100, 60, 255), width=W_(1.5, k))
            x += 2 * r * .95


def d_varal(d, cx, cy, S, k, rnd, p):
    L = p.get("comp", 3) * S
    for x in (cx - L / 2, cx + L / 2):
        d.ellipse([x - .09 * S, cy - .09 * S, x + .09 * S, cy + .09 * S], fill=(90, 62, 36, 255), outline=(36, 22, 12, 255), width=W_(2, k))
    d.line([cx - L / 2, cy, cx + L / 2, cy], fill=(220, 210, 180, 255), width=W_(2, k))
    cores = [(200, 70, 60), (70, 110, 180), (230, 220, 190), (90, 150, 90), (210, 170, 70)]
    x = cx - L / 2 + .3 * S
    while x < cx + L / 2 - .4 * S:
        w = rnd.uniform(.3, .55) * S
        c = rnd.choice(cores)
        d.rectangle([x, cy - .04 * S, x + w, cy + rnd.uniform(.2, .4) * S], fill=c + (255,), outline=ESC(c, .45) + (255,), width=W_(2, k))
        x += w + rnd.uniform(.08, .25) * S


def d_estandarte(d, cx, cy, S, k, rnd, p):
    c = tuple(p.get("cor") or (150, 30, 36))
    d.polygon([(cx, cy - .06 * S), (cx + .7 * S, cy - .14 * S), (cx + .62 * S, cy + .1 * S), (cx + .78 * S, cy + .34 * S), (cx, cy + .3 * S)], fill=c + (255,), outline=ESC(c, .4) + (255,))
    d.line([cx + .2 * S, cy + .02 * S, cx + .5 * S, cy - .02 * S], fill=CLA(c, 80) + (255,), width=W_(3, k))
    d.ellipse([cx + .26 * S, cy + .06 * S, cx + .4 * S, cy + .2 * S], fill=(214, 176, 64, 255))
    d.ellipse([cx - .1 * S, cy - .1 * S, cx + .1 * S, cy + .1 * S], fill=(110, 76, 44, 255), outline=(40, 26, 14, 255), width=W_(3, k))
    d.ellipse([cx - .05 * S, cy - .05 * S, cx + .05 * S, cy + .05 * S], fill=(214, 176, 64, 255))


def d_estaca(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .25) * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(110, 78, 46, 255), outline=(40, 26, 14, 255), width=W_(3, k))
    for i in range(6):
        a = 2 * math.pi * i / 6
        d.line([cx, cy, cx + r * math.cos(a), cy + r * math.sin(a)], fill=(150, 110, 68, 255), width=W_(2, k))
    d.ellipse([cx - r * .2, cy - r * .2, cx + r * .2, cy + r * .2], fill=(70, 48, 28, 255))


def d_catapulta(d, cx, cy, S, k, rnd, p):
    w, h = 1.8 * S, 2.4 * S
    for sx in (-1, 1):
        d.rectangle([cx + sx * w / 2 - .14 * S, cy - h / 2, cx + sx * w / 2 + .14 * S, cy + h / 2], fill=(116, 80, 46, 255), outline=(40, 26, 14, 255), width=W_(3, k))
        for sy in (-1, 1):
            d.ellipse([cx + sx * (w / 2 + .14 * S) - .14 * S, cy + sy * h * .36 - .3 * S, cx + sx * (w / 2 + .14 * S) + .14 * S, cy + sy * h * .36 + .3 * S], fill=(60, 42, 26, 255), outline=(26, 18, 10, 255), width=W_(2, k))
    for yy in (cy - h * .4, cy + h * .4, cy + h * .05):
        d.rectangle([cx - w / 2, yy - .1 * S, cx + w / 2, yy + .1 * S], fill=(130, 92, 54, 255), outline=(40, 26, 14, 255), width=W_(3, k))
    d.rectangle([cx - .12 * S, cy - h * .5, cx + .12 * S, cy + h * .1], fill=(150, 108, 64, 255), outline=(40, 26, 14, 255), width=W_(3, k))
    d.ellipse([cx - .3 * S, cy - h * .5 - .2 * S, cx + .3 * S, cy - h * .5 + .3 * S], fill=(90, 62, 36, 255), outline=(36, 22, 12, 255), width=W_(3, k))
    d.ellipse([cx - .17 * S, cy - h * .5 - .07 * S, cx + .17 * S, cy - h * .5 + .17 * S], fill=(120, 116, 110, 255), outline=(40, 38, 36, 255), width=W_(2, k))


def d_balista(d, cx, cy, S, k, rnd, p):
    w = 1.5 * S
    d.rectangle([cx - .12 * S, cy - .7 * S, cx + .12 * S, cy + .6 * S], fill=(120, 84, 48, 255), outline=(40, 26, 14, 255), width=W_(3, k))
    d.arc([cx - w / 2, cy - .5 * S, cx + w / 2, cy + .3 * S], 190, 350, fill=(80, 56, 32, 255), width=W_(9, k))
    d.line([cx - w * .47, cy - .2 * S, cx, cy + .3 * S, cx + w * .47, cy - .2 * S], fill=(220, 210, 180, 255), width=W_(2, k))
    d.line([cx, cy - .85 * S, cx, cy + .3 * S], fill=(150, 112, 70, 255), width=W_(4, k))
    d.polygon([(cx - 6 * k, cy - .82 * S), (cx, cy - .98 * S), (cx + 6 * k, cy - .82 * S)], fill=(190, 192, 204, 255), outline=(50, 50, 56, 255))
    d.ellipse([cx - .2 * S, cy + .45 * S, cx + .2 * S, cy + .75 * S], fill=(70, 70, 78, 255), outline=(26, 26, 30, 255), width=W_(2, k))


def d_saco_dormir(d, cx, cy, S, k, rnd, p):
    c = tuple(p.get("cor") or (70, 96, 70))
    w, h = .8 * S, 1.8 * S
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(18, k), fill=c + (255,), outline=ESC(c, .4) + (255,), width=W_(3, k))
    d.rounded_rectangle([cx - w * .4, cy - h * .46, cx + w * .4, cy - h * .26], radius=W_(10, k), fill=(214, 200, 170, 255), outline=(110, 96, 70, 255), width=W_(2, k))
    for t in (-.05, .15, .35):
        d.line([cx - w * .44, cy + h * t, cx + w * .44, cy + h * t], fill=ESC(c, .6) + (255,), width=W_(2, k))
    d.line([cx - w * .5, cy - h * .2, cx - w * .5, cy + h * .45], fill=CLA(c, 40) + (255,), width=W_(2, k))


# ---------- efeitos ----------
def d_fogo(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1) * S

    def chama(g):
        for camada, (cor, f, a) in enumerate((((200, 50, 14), 1.0, 170), ((240, 110, 24), .78, 210), ((255, 176, 50), .55, 235), ((255, 236, 150), .3, 250))):
            for _ in range(int(6 + 10 * R / S)):
                ang, rr = rnd.uniform(0, 2 * math.pi), R * f * math.sqrt(rnd.random()) * .8
                x, y = cx + rr * math.cos(ang), cy + rr * math.sin(ang)
                lr = R * f * rnd.uniform(.18, .32)
                pts = []
                for i in range(7):
                    t = 2 * math.pi * i / 7
                    q = lr * (1.6 if i == 0 else rnd.uniform(.7, 1.0))
                    pts.append((x + q * math.sin(t) * .8, y - q * math.cos(t)))
                g.polygon(pts, fill=cor + (a,))
        for _ in range(int(8 * R / S) + 4):
            ang, rr = rnd.uniform(0, 2 * math.pi), R * rnd.uniform(.8, 1.4)
            x, y = cx + rr * math.cos(ang), cy + rr * math.sin(ang)
            g.ellipse([x - 2.5 * k, y - 2.5 * k, x + 2.5 * k, y + 2.5 * k], fill=(255, 200, 90, 230))
    _sobre(d, chama)


def d_fumaca(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1.5) * S
    g0 = p.get("cor") and tuple(p["cor"]) or (104, 100, 96)

    def nuvem(g):
        for _ in range(int(14 + 14 * R / S)):
            ang, rr = rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random()) * .75
            x, y = cx + rr * math.cos(ang), cy + rr * math.sin(ang)
            br = R * rnd.uniform(.2, .38)
            v = rnd.randint(-20, 40)
            g.ellipse([x - br, y - br, x + br, y + br], fill=tuple(max(0, min(255, c + v)) for c in g0) + (rnd.randint(45, 85),))
    _sobre(d, nuvem)


def d_brasas(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1) * S

    def corpo(g):
        pts = _poli(cx, cy, R, 14, rnd, .7, 1.0)
        g.polygon(pts, fill=(26, 20, 18, 200))
        for _ in range(int(30 * R / S) + 10):
            a, rr = rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random()) * .9
            x, y, r = cx + rr * math.cos(a), cy + rr * math.sin(a), rnd.uniform(.02, .06) * S
            g.ellipse([x - r, y - r, x + r, y + r], fill=rnd.choice([(255, 120, 30), (220, 70, 20), (255, 180, 70), (90, 30, 16)]) + (255,))
    _sobre(d, corpo)


DESENHOS = {
    "grilhoes": d_grilhoes, "pelourinho": d_pelourinho, "forca": d_forca, "obelisco": d_obelisco, "runa": d_runa,
    "portal": d_portal, "esqueleto": d_esqueleto, "corpo": d_corpo, "cranios": d_cranios, "urna": d_urna,
    "lapide": d_lapide, "cova": d_cova, "coluna_caida": d_coluna_caida, "grade_chao": d_grade_chao,
    "alavanca": d_alavanca, "engrenagem": d_engrenagem, "roda_dagua": d_roda_dagua,
    "arvore_morta": d_arvore_morta, "samambaia": d_samambaia, "folhas": d_folhas, "raizes": d_raizes,
    "gravetos": d_gravetos, "ninho": d_ninho, "cupinzeiro": d_cupinzeiro, "menhir": d_menhir, "vinhas": d_vinhas,
    "seixos": d_seixos, "cavalo": d_cavalo,
    "poste": d_poste, "placa": d_placa, "carrinho": d_carrinho, "cocho": d_cocho, "lenha": d_lenha,
    "varal": d_varal, "estandarte": d_estandarte, "estaca": d_estaca, "catapulta": d_catapulta,
    "balista": d_balista, "saco_dormir": d_saco_dormir,
    "fogo": d_fogo, "fumaca": d_fumaca, "brasas": d_brasas,
}

_g = lambda p, n, v: p.get(n, v)
_r = lambda n, v, f=2.2, add=0: (lambda p: (f * _g(p, n, v) + add, f * _g(p, n, v) + add))
TAMANHOS = {
    "grilhoes": lambda p: (_g(p, "comp", 1) + .4, .5), "pelourinho": lambda p: (1.4, 1.0), "forca": lambda p: (2.9, 2.4),
    "obelisco": _r("r", .5), "runa": _r("r", .6, 2.5), "portal": _r("r", 1.2), "esqueleto": lambda p: (1.0, 1.9),
    "corpo": lambda p: (1.2, 1.9), "cranios": _r("r", .5, 2, .5), "urna": lambda p: (.7, .7), "lapide": lambda p: (.9, .45),
    "cova": lambda p: (2.2, 2.1), "coluna_caida": lambda p: (_g(p, "comp", 3) + 1.4, 1.2), "grade_chao": lambda p: (_g(p, "larg", .9) + .1, _g(p, "larg", .9) + .1),
    "alavanca": lambda p: (.7, 1.1), "engrenagem": _r("r", 1, 2.1), "roda_dagua": lambda p: (2.0, _g(p, "larg", 2.6) + .1),
    "arvore_morta": _r("r", 1.6, 2.4), "samambaia": _r("r", .7, 2.2), "folhas": _r("r", 1, 2, .3), "raizes": _r("r", 1, 2.4),
    "gravetos": _r("r", .4, 2, .5), "ninho": _r("r", .8, 2.1), "cupinzeiro": _r("r", .6, 2.2), "menhir": _r("r", .5, 2.8),
    "vinhas": _r("r", 1, 2.6, .6), "seixos": _r("r", 1, 2, .2), "cavalo": lambda p: (1.0, 2.3),
    "poste": lambda p: (1.2, .7), "placa": lambda p: (1.6, 1.6), "carrinho": lambda p: (1.1, 2.4), "cocho": lambda p: (_g(p, "larg", 1.6), .6),
    "lenha": lambda p: (_g(p, "larg", 1.4) + .1, .8), "varal": lambda p: (_g(p, "comp", 3) + .3, 1.0), "estandarte": lambda p: (1.8, 1.0),
    "estaca": _r("r", .25, 2.2), "catapulta": lambda p: (2.6, 3.0), "balista": lambda p: (1.6, 2.0), "saco_dormir": lambda p: (.9, 1.9),
    "fogo": _r("r", 1, 3), "fumaca": _r("r", 1.5, 2.6), "brasas": _r("r", 1, 2.2),
}

LUZES = {
    "runa": lambda p: [(0, 0, tuple(p.get("cor") or (90, 200, 240)), 1.6 * _g(p, "r", .6) / .6, .45)],
    "portal": lambda p: [(0, 0, tuple(p.get("cor") or (150, 90, 240)), 2.6 * _g(p, "r", 1.2) / 1.2, .8)],
    "poste": [(.34, -.12, (255, 210, 130), 3.2, .8)],
    "fogo": lambda p: [(0, 0, (255, 150, 60), 3.2 * _g(p, "r", 1), 1.0)],
    "brasas": lambda p: [(0, 0, (255, 110, 40), 1.6 * _g(p, "r", 1), .45)],
    "obelisco": lambda p: [(0, 0, tuple(p["cor"]), 1.6, .4)] if p.get("cor") else [],
    "menhir": lambda p: [(0, 0, tuple(p["cor"]), 1.6, .4)] if p.get("cor") else [],
}
