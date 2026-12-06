"""Sprites de casa, oficina, mina e porto (catalogo ampliado). Mesmo contrato de sprites_casa.py:
desenho em torno do centro (cx, cy), contorno escuro, luz do canto superior esquerdo; rot 0 = 'frente' para baixo
(ou proa para cima, nos barcos). O motor cuida de rotacao, posicao e sombra."""
import math

from .sprites_casa import W_, ESC, CLA, _sobre

MADEIRA = (124, 86, 50)
MADEIRA_ESC = (44, 28, 16)
BRONZE = (176, 132, 62)
FERRO = (88, 90, 100)


def _tabuas(d, box, S, k, cor=MADEIRA, vertical=False, passo=.24, raio=6):
    """Retangulo de tabuas com frisos (pisos, plataformas, conveses)."""
    x0, y0, x1, y1 = box
    d.rounded_rectangle(box, radius=W_(raio, k), fill=cor + (255,), outline=MADEIRA_ESC + (255,), width=W_(4, k))
    if vertical:
        n = max(2, int((x1 - x0) / (passo * S)))
        for j in range(1, n):
            x = x0 + (x1 - x0) * j / n
            d.line([x, y0 + 4 * k, x, y1 - 4 * k], fill=ESC(cor, .62) + (200,), width=W_(2, k))
    else:
        n = max(2, int((y1 - y0) / (passo * S)))
        for j in range(1, n):
            y = y0 + (y1 - y0) * j / n
            d.line([x0 + 4 * k, y, x1 - 4 * k, y], fill=ESC(cor, .62) + (200,), width=W_(2, k))
    d.line([x0 + 6 * k, y0 + 5 * k, x1 - 6 * k, y0 + 5 * k], fill=(255, 235, 200, 60), width=W_(2, k))


def _pote(d, x, y, r, k, cor):
    d.ellipse([x - r, y - r, x + r, y + r], fill=cor + (255,), outline=ESC(cor, .4) + (255,), width=W_(2.5, k))
    d.ellipse([x - r * .5, y - r * .5, x + r * .5, y + r * .5], fill=ESC(cor, .45) + (255,), outline=ESC(cor, .7) + (255,), width=W_(1.5, k))
    d.ellipse([x - r * .8, y - r * .8, x - r * .25, y - r * .3], fill=(255, 240, 220, 70))


# ---------- casa e oficio ----------
def d_sino(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .9) * S
    c = tuple(p.get("cor") or BRONZE)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ESC(c, .62) + (255,), outline=ESC(c, .3) + (255,), width=W_(5, k))
    for f, a in ((.9, 30), (.74, 50), (.56, 70)):
        d.ellipse([cx - r * f, cy - r * f, cx + r * f, cy + r * f], fill=CLA(c, a - 40) + (255,), outline=ESC(c, .5) + (255,), width=W_(2, k))
    d.ellipse([cx - r * .3, cy - r * .3, cx + r * .3, cy + r * .3], fill=ESC(c, .55) + (255,), outline=ESC(c, .3) + (255,), width=W_(3, k))
    for a in (0, 90, 180, 270):
        t = math.radians(a)
        d.line([cx + r * .12 * math.cos(t), cy + r * .12 * math.sin(t), cx + r * .3 * math.cos(t), cy + r * .3 * math.sin(t)], fill=ESC(c, .3) + (255,), width=W_(4, k))
    d.arc([cx - r * .82, cy - r * .82, cx + r * .82, cy + r * .82], 195, 255, fill=(255, 240, 200, 150), width=W_(4, k))
    if p.get("rachado"):
        pts, x, y = [], cx + r * .2, cy - r * .95
        for _ in range(6):
            pts.append((x, y))
            x += rnd.uniform(-.14, .14) * r
            y += r * .3
        d.line(pts, fill=(24, 16, 10, 255), width=W_(4, k))


def d_forno(d, cx, cy, S, k, rnd, p):
    """pao: forno de cupula de tijolo com a boca para baixo (rot 0). fundicao: fornalha quadrada com cadinho em brasa."""
    if p.get("estilo") == "fundicao":
        w = 2.1 * S
        x0, y0 = cx - w / 2, cy - w / 2
        d.rounded_rectangle([x0, y0, x0 + w, y0 + w], radius=W_(8, k), fill=(96, 70, 58, 255), outline=(36, 24, 20, 255), width=W_(5, k))
        for j in range(1, 7):
            yy = y0 + w * j / 7
            d.line([x0 + 4 * k, yy, x0 + w - 4 * k, yy], fill=(60, 40, 34, 255), width=W_(2, k))
            off = (w / 6) * (.5 if j % 2 else 0)
            for i in range(7):
                xx = x0 + off + w * i / 6
                if x0 < xx < x0 + w:
                    d.line([xx, yy - w / 7, xx, yy], fill=(60, 40, 34, 200), width=W_(2, k))
        d.ellipse([cx - w * .3, cy - w * .3, cx + w * .3, cy + w * .3], fill=(40, 22, 18, 255), outline=(20, 12, 10, 255), width=W_(4, k))
        for rr, c in ((.24, (230, 80, 20)), (.16, (255, 160, 50)), (.08, (255, 236, 160))):
            d.ellipse([cx - w * rr, cy - w * rr, cx + w * rr, cy + w * rr], fill=c + (255,))
        d.rectangle([x0 + w * .78, y0 + 6 * k, x0 + w - 6 * k, y0 + w * .22], fill=(52, 46, 46, 255), outline=(20, 18, 18, 255), width=W_(3, k))
        return
    r = .8 * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(150, 90, 62, 255), outline=(56, 30, 20, 255), width=W_(5, k))
    for f in (.78, .56, .34):
        d.ellipse([cx - r * f, cy - r * f, cx + r * f, cy + r * f], outline=(104, 58, 40, 255), width=W_(2, k))
    for i in range(16):
        a = 2 * math.pi * i / 16
        d.line([cx + r * .34 * math.cos(a), cy + r * .34 * math.sin(a), cx + r * .98 * math.cos(a), cy + r * .98 * math.sin(a)], fill=(104, 58, 40, 150), width=W_(1.5, k))
    d.ellipse([cx - r * .55, cy - r * .62, cx - r * .05, cy - r * .2], fill=(255, 220, 190, 60))
    d.rounded_rectangle([cx - r * .45, cy + r * .55, cx + r * .45, cy + r * 1.08], radius=W_(10, k), fill=(30, 16, 12, 255), outline=(56, 30, 20, 255), width=W_(3, k))
    d.ellipse([cx - r * .25, cy + r * .7, cx + r * .25, cy + r * .98], fill=(255, 140, 40, 255))


def d_prateleira(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 2) * S, .6 * S
    x0, y0 = cx - w / 2, cy - h / 2
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=W_(4, k), fill=(110, 74, 44, 255), outline=MADEIRA_ESC + (255,), width=W_(4, k))
    d.rectangle([x0 + 5 * k, y0 + 5 * k, x0 + w - 5 * k, y0 + h - 5 * k], fill=(66, 44, 26, 255))
    cores = [(170, 100, 60), (120, 150, 90), (90, 120, 170), (200, 180, 140), (150, 70, 60), (60, 110, 90)]
    x = x0 + .16 * S
    while x < x0 + w - .14 * S:
        r = rnd.uniform(.07, .12) * S
        c = rnd.choice(cores)
        if rnd.random() < .5:
            _pote(d, x, cy + rnd.uniform(-.06, .06) * S, r, k, c)
        else:
            d.ellipse([x - r * .7, cy - r * .7, x + r * .7, cy + r * .7], fill=c + (230,), outline=ESC(c, .4) + (255,), width=W_(2, k))
            d.ellipse([x - r * .25, cy - r * .25, x + r * .25, cy + r * .25], fill=(60, 44, 30, 255))
        x += 2 * r + rnd.uniform(.02, .08) * S


def d_potes(d, cx, cy, S, k, rnd, p):
    R = p.get("r", .6) * S
    cores = [(176, 100, 64), (150, 84, 54), (196, 150, 100), (120, 90, 70)]
    itens = [(cy + rr * math.sin(a), cx + rr * math.cos(a), rnd.uniform(.12, .22) * S)
             for a, rr in ((rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random()) * .7) for _ in range(rnd.randint(5, 8)))]
    for y, x, r in sorted(itens):
        _pote(d, x, y, r, k, rnd.choice(cores))


def d_sacos(d, cx, cy, S, k, rnd, p):
    R = p.get("r", .6) * S
    itens = [(cy + rr * math.sin(a), cx + rr * math.cos(a)) for a, rr in ((rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random()) * .6) for _ in range(rnd.randint(3, 5)))]
    for y, x in sorted(itens):
        w, h = rnd.uniform(.32, .42) * S, rnd.uniform(.42, .52) * S
        g = rnd.randint(176, 204)
        c = (g, g - 22, g - 64)
        d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], radius=W_(12, k), fill=c + (255,), outline=(86, 66, 36, 255), width=W_(3, k))
        d.line([x - w * .3, y - h * .3, x + w * .3, y - h * .3], fill=(120, 96, 56, 255), width=W_(3, k))
        d.ellipse([x - w * .3, y - h * .25, x, y], fill=(255, 245, 220, 60))


def d_mesa_trabalho(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 2) * S, p.get("alt", .9) * S
    _tabuas(d, [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], S, k, (132, 96, 58), vertical=True, passo=.3)
    # martelo, serrote, pregos
    d.line([cx - w * .3, cy - h * .2, cx - w * .12, cy + h * .15], fill=(150, 110, 70, 255), width=W_(5, k))
    d.rectangle([cx - w * .36, cy - h * .3, cx - w * .24, cy - h * .12], fill=FERRO + (255,), outline=(30, 30, 34, 255), width=W_(2, k))
    d.polygon([(cx + w * .02, cy - h * .3), (cx + w * .34, cy - h * .3), (cx + w * .34, cy - h * .1), (cx + w * .02, cy - h * .18)], fill=(170, 172, 182, 255), outline=(50, 50, 56, 255))
    d.rectangle([cx + w * .34, cy - h * .32, cx + w * .42, cy - h * .08], fill=(110, 70, 40, 255), outline=MADEIRA_ESC + (255,), width=W_(2, k))
    for _ in range(6):
        x, y = cx + rnd.uniform(-.1, .4) * w, cy + rnd.uniform(.05, .32) * h
        d.ellipse([x - 2 * k, y - 2 * k, x + 2 * k, y + 2 * k], fill=(60, 60, 66, 255))
    d.rectangle([cx - w * .44, cy + h * .12, cx - w * .2, cy + h * .32], fill=(196, 160, 110, 255), outline=(90, 66, 40, 255), width=W_(2, k))


def d_bancada_alquimia(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 2) * S, .9 * S
    c = tuple(p.get("cor") or (110, 220, 140))
    _tabuas(d, [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], S, k, (90, 62, 40), vertical=True, passo=.3)
    cores = [c, (220, 90, 200), (90, 170, 240), (240, 200, 80)]
    for i in range(int(w / (.32 * S))):
        x = cx - w / 2 + .25 * S + i * .32 * S + rnd.uniform(-.04, .04) * S
        y = cy + rnd.uniform(-.18, .18) * h
        col = cores[i % len(cores)]
        r = rnd.uniform(.09, .14) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(220, 230, 236, 150), outline=(70, 80, 90, 255), width=W_(2, k))
        d.ellipse([x - r * .75, y - r * .75, x + r * .75, y + r * .75], fill=col + (255,))
        d.ellipse([x - r * .5, y - r * .7, x - r * .05, y - r * .3], fill=(255, 255, 255, 140))
    d.rectangle([cx - w * .45, cy + h * .1, cx - w * .2, cy + h * .38], fill=(214, 200, 160, 255), outline=(110, 96, 70, 255), width=W_(2, k))


def d_orgao(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 3) * S, 1.2 * S
    x0, y0 = cx - w / 2, cy - h / 2
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=W_(6, k), fill=(96, 60, 36, 255), outline=MADEIRA_ESC + (255,), width=W_(4, k))
    n = max(5, int(w / (.2 * S)))
    for i in range(n):
        x = x0 + .12 * S + (w - .24 * S) * (i + .5) / n
        r = (.06 + .04 * (1 - abs(i - n / 2) / (n / 2))) * S
        y = y0 + h * .34
        d.ellipse([x - r, y - r, x + r, y + r], fill=BRONZE + (255,), outline=ESC(BRONZE, .4) + (255,), width=W_(2, k))
        d.ellipse([x - r * .45, y - r * .45, x + r * .45, y + r * .45], fill=(30, 20, 14, 255))
    d.rectangle([x0 + w * .15, y0 + h * .62, x0 + w * .85, y0 + h * .86], fill=(236, 230, 214, 255), outline=(40, 30, 20, 255), width=W_(2, k))
    for i in range(1, 14):
        x = x0 + w * .15 + w * .7 * i / 14
        d.line([x, y0 + h * .62, x, y0 + h * .86], fill=(40, 30, 20, 255), width=W_(1.5, k))


def d_lustre(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .9) * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(150, 112, 44, 255), width=W_(6, k))
    d.ellipse([cx - r * .4, cy - r * .4, cx + r * .4, cy + r * .4], outline=(150, 112, 44, 255), width=W_(4, k))
    for i in range(8):
        a = 2 * math.pi * i / 8
        d.line([cx + r * .4 * math.cos(a), cy + r * .4 * math.sin(a), cx + r * math.cos(a), cy + r * math.sin(a)], fill=(130, 96, 36, 255), width=W_(3, k))
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        d.ellipse([x - 7 * k, y - 7 * k, x + 7 * k, y + 7 * k], fill=(240, 232, 204, 255), outline=(120, 110, 80, 255), width=W_(2, k))
        d.ellipse([x - 3.5 * k, y - 3.5 * k, x + 3.5 * k, y + 3.5 * k], fill=(255, 210, 100, 255))
    d.ellipse([cx - 8 * k, cy - 8 * k, cx + 8 * k, cy + 8 * k], fill=(190, 150, 60, 255), outline=(80, 60, 20, 255), width=W_(2, k))


def d_velas(d, cx, cy, S, k, rnd, p):
    R = p.get("r", .35) * S
    for _ in range(rnd.randint(4, 7)):
        a, rr = rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random())
        x, y, r = cx + rr * math.cos(a), cy + rr * math.sin(a), rnd.uniform(.05, .08) * S
        d.ellipse([x - r * 1.5, y - r * 1.2, x + r * 1.5, y + r * 1.4], fill=(236, 228, 206, 160))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(244, 238, 220, 255), outline=(140, 128, 100, 255), width=W_(1.5, k))
        d.ellipse([x - r * .45, y - r * .45, x + r * .45, y + r * .45], fill=(255, 200, 90, 255))


def d_livros(d, cx, cy, S, k, rnd, p):
    cores = [(150, 50, 48), (54, 84, 140), (60, 120, 72), (176, 140, 60), (110, 60, 110), (84, 60, 40)]
    for i in range(rnd.randint(3, 5)):
        w, h = rnd.uniform(.32, .44) * S, rnd.uniform(.22, .3) * S
        x, y = cx + rnd.uniform(-.12, .12) * S, cy + rnd.uniform(-.12, .12) * S
        a = math.radians(rnd.uniform(-40, 40))
        ca, sa = math.cos(a), math.sin(a)
        pts = [(x + ca * dx - sa * dy, y + sa * dx + ca * dy) for dx, dy in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
        c = rnd.choice(cores)
        d.polygon(pts, fill=c + (255,), outline=ESC(c, .4) + (255,))
        d.line([pts[0], pts[3]], fill=(236, 226, 200, 255), width=W_(3, k))


def d_mesa_mapa(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 2) * S, p.get("alt", 1.4) * S
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(8, k), fill=(118, 82, 48, 255), outline=(48, 30, 18, 255), width=W_(4, k))
    mx0, my0, mx1, my1 = cx - w * .38, cy - h * .36, cx + w * .38, cy + h * .36
    d.rectangle([mx0, my0, mx1, my1], fill=(226, 206, 156, 255), outline=(120, 96, 60, 255), width=W_(2, k))
    for _ in range(3):
        pts = [(rnd.uniform(mx0, mx1), rnd.uniform(my0, my1)) for _ in range(4)]
        d.line(pts, fill=(130, 100, 60, 200), width=W_(2, k), joint="curve")
    x, y = rnd.uniform(mx0, mx1), rnd.uniform(my0, my1)
    d.line([x - 6 * k, y - 6 * k, x + 6 * k, y + 6 * k], fill=(170, 40, 30, 255), width=W_(3, k))
    d.line([x - 6 * k, y + 6 * k, x + 6 * k, y - 6 * k], fill=(170, 40, 30, 255), width=W_(3, k))
    for qx, qy in ((mx0, my0), (mx1, my1)):
        d.ellipse([qx - 7 * k, qy - 7 * k, qx + 7 * k, qy + 7 * k], fill=(120, 116, 110, 255), outline=(40, 38, 36, 255), width=W_(2, k))
    d.ellipse([cx + w * .3, cy + h * .22, cx + w * .44, cy + h * .4], fill=(200, 196, 190, 255), outline=(60, 58, 54, 255), width=W_(2, k))


def d_escada_mao(d, cx, cy, S, k, rnd, p):
    L, w = p.get("comp", 2) * S, .42 * S
    for sx in (-1, 1):
        d.line([cx + sx * w / 2, cy - L / 2, cx + sx * w / 2, cy + L / 2], fill=(60, 40, 22, 255), width=W_(9, k))
        d.line([cx + sx * w / 2, cy - L / 2, cx + sx * w / 2, cy + L / 2], fill=(150, 108, 64, 255), width=W_(5, k))
    n = max(3, int(L / (.3 * S)))
    for i in range(n + 1):
        y = cy - L / 2 + .1 * S + (L - .2 * S) * i / n
        d.line([cx - w / 2, y, cx + w / 2, y], fill=(130, 92, 54, 255), width=W_(5, k))


def d_corda(d, cx, cy, S, k, rnd, p):
    r = p.get("r", .35) * S
    for f in (1, .78, .56, .34):
        d.ellipse([cx - r * f, cy - r * f, cx + r * f, cy + r * f], outline=(96, 74, 40, 255), width=W_(6, k))
        d.ellipse([cx - r * f, cy - r * f, cx + r * f, cy + r * f], outline=(196, 164, 104, 255), width=W_(3, k))
    d.line([cx + r, cy, cx + r * 1.5, cy + r * .5], fill=(196, 164, 104, 255), width=W_(4, k))


def d_suporte_armas(d, cx, cy, S, k, rnd, p):
    w, h = p.get("larg", 1.6) * S, .5 * S
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(4, k), fill=(100, 68, 40, 255), outline=MADEIRA_ESC + (255,), width=W_(4, k))
    n = max(3, int(w / (.3 * S)))
    for i in range(n):
        x = cx - w / 2 + w * (i + .5) / n
        tipo = i % 3
        if tipo == 0:   # lanca
            d.line([x, cy - h * .9, x, cy + h * .9], fill=(130, 92, 54, 255), width=W_(4, k))
            d.polygon([(x - 5 * k, cy - h * .9), (x, cy - h * 1.3), (x + 5 * k, cy - h * .9)], fill=(190, 192, 204, 255), outline=(50, 50, 56, 255))
        elif tipo == 1:  # espada
            d.line([x, cy - h * .8, x, cy + h * .5], fill=(196, 198, 210, 255), width=W_(5, k))
            d.line([x - 7 * k, cy + h * .5, x + 7 * k, cy + h * .5], fill=(150, 112, 44, 255), width=W_(4, k))
        else:            # machado
            d.line([x, cy - h * .7, x, cy + h * .8], fill=(130, 92, 54, 255), width=W_(4, k))
            d.pieslice([x - .14 * S, cy - h * .9, x + .14 * S, cy - h * .3], 270, 90, fill=(180, 182, 194, 255), outline=(50, 50, 56, 255))


def d_boneco_treino(d, cx, cy, S, k, rnd, p):
    r = .35 * S
    d.line([cx - r * 1.2, cy, cx + r * 1.2, cy], fill=(110, 76, 44, 255), width=W_(9, k))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(200, 176, 120, 255), outline=(90, 70, 40, 255), width=W_(3, k))
    for a in range(0, 180, 30):
        t = math.radians(a)
        d.line([cx - r * .9 * math.cos(t), cy - r * .9 * math.sin(t), cx + r * .9 * math.cos(t), cy + r * .9 * math.sin(t)], fill=(170, 140, 84, 255), width=W_(2, k))
    d.ellipse([cx - r * .4, cy - r * .4, cx + r * .4, cy + r * .4], fill=(150, 40, 40, 255), outline=(70, 20, 20, 255), width=W_(2, k))


def d_alvo(d, cx, cy, S, k, rnd, p):
    r = .45 * S
    for f, c in ((1, (236, 230, 214)), (.78, (40, 40, 46)), (.58, (60, 110, 190)), (.38, (200, 50, 46)), (.18, (240, 200, 60))):
        d.ellipse([cx - r * f, cy - r * f, cx + r * f, cy + r * f], fill=c + (255,), outline=(30, 30, 30, 255), width=W_(2, k))
    for _ in range(3):
        a, rr = rnd.uniform(0, 2 * math.pi), r * rnd.uniform(.1, .7)
        x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        d.line([x, y, x + 10 * k, y + 10 * k], fill=(120, 84, 48, 255), width=W_(3, k))
        d.ellipse([x + 8 * k, y + 8 * k, x + 14 * k, y + 14 * k], fill=(220, 220, 220, 255))


def d_banheira(d, cx, cy, S, k, rnd, p):
    w, h = .9 * S, 1.7 * S
    d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=(112, 78, 46, 255), outline=MADEIRA_ESC + (255,), width=W_(5, k))
    for yy in (cy - h * .3, cy + h * .3):
        d.line([cx - w * .44, yy, cx + w * .44, yy], fill=FERRO + (255,), width=W_(4, k))
    d.ellipse([cx - w * .38, cy - h * .42, cx + w * .38, cy + h * .42], fill=(70, 130, 160, 255), outline=(40, 70, 90, 255), width=W_(2, k))
    d.arc([cx - w * .3, cy - h * .34, cx + w * .3, cy + h * .34], 200, 250, fill=(210, 236, 246, 200), width=W_(3, k))


# ---------- mina ----------
def d_carrinho_mina(d, cx, cy, S, k, rnd, p):
    w, h = .95 * S, 1.35 * S
    for sy in (-1, 1):
        for sx in (-1, 1):
            d.rectangle([cx + sx * w / 2 - 5 * k, cy + sy * h * .32 - 9 * k, cx + sx * w / 2 + 5 * k, cy + sy * h * .32 + 9 * k], fill=(40, 40, 46, 255))
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=W_(6, k), fill=(84, 70, 60, 255), outline=(30, 26, 24, 255), width=W_(5, k))
    for yy in (cy - h * .3, cy + h * .3):
        d.line([cx - w / 2, yy, cx + w / 2, yy], fill=(60, 60, 68, 255), width=W_(4, k))
    for _ in range(14):
        x, y, r = cx + rnd.uniform(-.34, .34) * w, cy + rnd.uniform(-.38, .38) * h, rnd.uniform(.06, .12) * S
        g = rnd.randint(70, 110)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(g, g - 4, g - 8, 255), outline=(30, 28, 26, 255))
    d.line([cx, cy + h / 2, cx, cy + h / 2 + .2 * S], fill=(60, 60, 68, 255), width=W_(4, k))


def d_escora(d, cx, cy, S, k, rnd, p):
    L = p.get("comp", 2.2) * S
    t = .3 * S
    for sx in (-1, 1):
        x = cx + sx * (L / 2 - t / 2)
        d.rounded_rectangle([x - t / 2, cy - t / 2, x + t / 2, cy + t / 2], radius=W_(3, k), fill=(120, 84, 48, 255), outline=MADEIRA_ESC + (255,), width=W_(3, k))
    d.rectangle([cx - L / 2, cy - t * .4, cx + L / 2, cy + t * .4], fill=(132, 94, 56, 255), outline=MADEIRA_ESC + (255,), width=W_(3, k))
    for _ in range(5):
        x = cx + rnd.uniform(-.45, .45) * L
        d.line([x, cy - t * .3, x + rnd.uniform(.1, .3) * S, cy - t * .25], fill=(80, 54, 30, 200), width=W_(2, k))


def d_minerio(d, cx, cy, S, k, rnd, p):
    R = p.get("r", .6) * S
    c = tuple(p.get("cor") or (190, 120, 70))
    for _ in range(22):
        a, rr = rnd.uniform(0, 2 * math.pi), R * math.sqrt(rnd.random()) * .85
        x, y, r = cx + rr * math.cos(a), cy + rr * math.sin(a), rnd.uniform(.08, .16) * S
        g = rnd.randint(70, 104)
        d.ellipse([x - r, y - r * .85, x + r, y + r * .85], fill=(g, g - 4, g - 8, 255), outline=(28, 26, 24, 255))
        if rnd.random() < .5:
            d.ellipse([x - r * .4, y - r * .4, x + r * .2, y + r * .1], fill=c + (255,))


def d_balde(d, cx, cy, S, k, rnd, p):
    r = .24 * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(118, 82, 48, 255), outline=MADEIRA_ESC + (255,), width=W_(3, k))
    d.ellipse([cx - r * .72, cy - r * .72, cx + r * .72, cy + r * .72], fill=(60, 110, 140, 255), outline=FERRO + (255,), width=W_(3, k))
    d.arc([cx - r * 1.2, cy - r * 1.2, cx + r * 1.2, cy + r * 1.2], 200, 340, fill=(80, 80, 88, 255), width=W_(2, k))


# ---------- porto ----------
def d_navio(d, cx, cy, S, k, rnd, p):
    """Navio a vela visto de cima, proa para cima (rot 0). comp = comprimento, larg = boca."""
    L, B = p.get("comp", 10) * S, p.get("larg", 3.2) * S
    y0 = cy - L / 2
    casco = [(cx, y0), (cx + B * .32, y0 + L * .1), (cx + B / 2, y0 + L * .3), (cx + B / 2, y0 + L * .86), (cx + B * .38, cy + L / 2),
             (cx - B * .38, cy + L / 2), (cx - B / 2, y0 + L * .86), (cx - B / 2, y0 + L * .3), (cx - B * .32, y0 + L * .1)]
    d.polygon(casco, fill=(96, 62, 36, 255), outline=(36, 22, 12, 255))
    conves = [(cx + (x - cx) * .86, cy + (y - cy) * .95) for x, y in casco]
    d.polygon(conves, fill=(150, 112, 70, 255), outline=(70, 46, 26, 255))
    n = max(4, int(B / (.26 * S)))
    for j in range(1, n):
        x = cx - B * .43 + B * .86 * j / n
        d.line([x, y0 + L * .1, x, cy + L / 2 - 6 * k], fill=(112, 80, 48, 200), width=W_(2, k))
    # castelo de popa
    d.rectangle([cx - B * .4, cy + L * .3, cx + B * .4, cy + L / 2 - 8 * k], fill=(124, 86, 52, 255), outline=(50, 32, 18, 255), width=W_(4, k))
    d.ellipse([cx - .25 * S, cy + L * .38 - .25 * S, cx + .25 * S, cy + L * .38 + .25 * S], outline=(70, 46, 26, 255), width=W_(4, k))
    for a in range(0, 360, 45):
        t = math.radians(a)
        d.line([cx, cy + L * .38, cx + .32 * S * math.cos(t), cy + L * .38 + .32 * S * math.sin(t)], fill=(70, 46, 26, 255), width=W_(3, k))
    # escotilha
    d.rectangle([cx - B * .16, cy - L * .05, cx + B * .16, cy + L * .07], fill=(70, 50, 30, 255), outline=(40, 26, 14, 255), width=W_(3, k))
    for i in range(1, 4):
        d.line([cx - B * .16, cy - L * .05 + L * .12 * i / 4, cx + B * .16, cy - L * .05 + L * .12 * i / 4], fill=(40, 26, 14, 255), width=W_(2, k))
    # mastros com vergas e velas recolhidas
    for t in (.22, .55):
        y = y0 + L * t
        d.rounded_rectangle([cx - B * .62, y - .1 * S, cx + B * .62, y + .1 * S], radius=W_(6, k), fill=(226, 214, 186, 255), outline=(110, 96, 70, 255), width=W_(2, k))
        d.line([cx - B * .6, y, cx + B * .6, y], fill=(120, 84, 48, 255), width=W_(3, k))
        d.ellipse([cx - .17 * S, y - .17 * S, cx + .17 * S, y + .17 * S], fill=(110, 76, 44, 255), outline=(40, 26, 14, 255), width=W_(3, k))
    d.line([cx, y0 - .2 * S, cx, y0 + L * .1], fill=(110, 76, 44, 255), width=W_(5, k))
    for sx in (-1, 1):
        for t in (.36, .7):
            d.ellipse([cx + sx * B * .44 - 5 * k, y0 + L * t - 5 * k, cx + sx * B * .44 + 5 * k, y0 + L * t + 5 * k], fill=(30, 30, 34, 255))


def d_ancora(d, cx, cy, S, k, rnd, p):
    h = .9 * S
    d.line([cx, cy - h * .45, cx, cy + h * .4], fill=(50, 50, 58, 255), width=W_(9, k))
    d.line([cx - h * .2, cy - h * .3, cx + h * .2, cy - h * .3], fill=(50, 50, 58, 255), width=W_(8, k))
    d.ellipse([cx - h * .1, cy - h * .58, cx + h * .1, cy - h * .38], outline=(50, 50, 58, 255), width=W_(5, k))
    d.arc([cx - h * .38, cy - h * .05, cx + h * .38, cy + h * .45], 20, 160, fill=(50, 50, 58, 255), width=W_(8, k))
    for sx in (-1, 1):
        x = cx + sx * h * .36
        d.polygon([(x, cy + h * .02), (x + sx * h * .1, cy + h * .22), (x - sx * h * .06, cy + h * .2)], fill=(50, 50, 58, 255))
    d.line([cx - 2 * k, cy - h * .4, cx - 2 * k, cy + h * .3], fill=(140, 142, 152, 160), width=W_(2, k))


def d_rede(d, cx, cy, S, k, rnd, p):
    R = p.get("r", 1) * S

    def malha(g):
        pts = [(cx + R * rnd.uniform(.75, 1) * math.cos(2 * math.pi * i / 9), cy + R * rnd.uniform(.75, 1) * math.sin(2 * math.pi * i / 9)) for i in range(9)]
        g.polygon(pts, fill=(90, 74, 50, 70))
        passo = .16 * S
        for a in (45, -45):
            t = math.radians(a)
            for off in range(-int(R / passo) - 2, int(R / passo) + 3):
                ox, oy = -math.sin(t) * off * passo, math.cos(t) * off * passo
                g.line([cx + ox - math.cos(t) * R, cy + oy - math.sin(t) * R, cx + ox + math.cos(t) * R, cy + oy + math.sin(t) * R], fill=(64, 50, 32, 220), width=W_(3, k))
        for x, y in pts[::2]:
            g.ellipse([x - 5 * k, y - 5 * k, x + 5 * k, y + 5 * k], fill=(214, 120, 60, 255), outline=(90, 50, 24, 255))
    from PIL import Image, ImageDraw
    im = d._image
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    malha(ImageDraw.Draw(lay))
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
    lay.putalpha(Image.composite(lay.getchannel("A"), Image.new("L", im.size, 0), m))
    im.alpha_composite(lay)


def d_cabeco(d, cx, cy, S, k, rnd, p):
    r = .2 * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(60, 60, 68, 255), outline=(20, 20, 24, 255), width=W_(3, k))
    d.ellipse([cx - r * .6, cy - r * .6, cx + r * .6, cy + r * .6], fill=(90, 92, 102, 255))
    d.arc([cx - r * 1.6, cy - r * 1.6, cx + r * 1.6, cy + r * 1.6], 10, 120, fill=(196, 164, 104, 255), width=W_(4, k))


def d_guindaste(d, cx, cy, S, k, rnd, p):
    w = 1.2 * S
    d.rectangle([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=(110, 76, 44, 255), outline=MADEIRA_ESC + (255,), width=W_(4, k))
    d.line([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=(80, 54, 30, 255), width=W_(4, k))
    d.line([cx - w / 2, cy + w / 2, cx + w / 2, cy - w / 2], fill=(80, 54, 30, 255), width=W_(4, k))
    L = p.get("comp", 3) * S
    d.rectangle([cx - .12 * S, cy - L, cx + .12 * S, cy], fill=(140, 100, 60, 255), outline=MADEIRA_ESC + (255,), width=W_(3, k))
    d.line([cx, cy - L, cx, cy - L + .5 * S], fill=(196, 164, 104, 255), width=W_(3, k))
    d.ellipse([cx - .12 * S, cy - L + .45 * S, cx + .12 * S, cy - L + .69 * S], fill=(60, 60, 68, 255), outline=(20, 20, 24, 255))
    d.ellipse([cx - .3 * S, cy - .3 * S, cx + .3 * S, cy + .3 * S], fill=(90, 62, 36, 255), outline=MADEIRA_ESC + (255,), width=W_(3, k))


def d_plataforma(d, cx, cy, S, k, rnd, p):
    """Plataforma, passarela, palanque, pier ou andaime: retangulo de tabuas (ou laje/grade) com postes nos cantos."""
    w, h = p.get("larg", 3) * S, p.get("alt", 2) * S
    mat = p.get("material", "madeira")
    box = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
    if mat == "pedra":
        d.rounded_rectangle(box, radius=W_(5, k), fill=(132, 128, 122, 255), outline=(40, 38, 36, 255), width=W_(4, k))
        n = max(1, int(w / (.7 * S)))
        mm = max(1, int(h / (.7 * S)))
        for i in range(1, n):
            d.line([box[0] + w * i / n, box[1] + 4 * k, box[0] + w * i / n, box[3] - 4 * k], fill=(80, 78, 74, 255), width=W_(2, k))
        for j in range(1, mm):
            d.line([box[0] + 4 * k, box[1] + h * j / mm, box[2] - 4 * k, box[1] + h * j / mm], fill=(80, 78, 74, 255), width=W_(2, k))
    elif mat == "metal":
        d.rectangle(box, fill=(40, 42, 48, 255), outline=(20, 20, 24, 255), width=W_(5, k))
        passo = .16 * S
        x = box[0] + passo
        while x < box[2]:
            d.line([x, box[1] + 3 * k, x, box[3] - 3 * k], fill=(110, 112, 124, 255), width=W_(3, k))
            x += passo
        y = box[1] + passo * 2
        while y < box[3]:
            d.line([box[0] + 3 * k, y, box[2] - 3 * k, y], fill=(90, 92, 104, 255), width=W_(2, k))
            y += passo * 2
        d.rectangle(box, outline=(130, 134, 146, 255), width=W_(2, k))
    else:
        _tabuas(d, box, S, k, MADEIRA, vertical=h > w, passo=.22)
        for _ in range(int(w * h / (S * S) * 2)):
            x, y = rnd.uniform(box[0] + 8 * k, box[2] - 8 * k), rnd.uniform(box[1] + 8 * k, box[3] - 8 * k)
            d.ellipse([x - 1.5 * k, y - 1.5 * k, x + 1.5 * k, y + 1.5 * k], fill=(50, 34, 20, 255))
    if p.get("postes", True):
        r = .12 * S
        cor = (90, 62, 36) if mat == "madeira" else (70, 70, 78)
        for qx in (box[0] + r, box[2] - r):
            for qy in (box[1] + r, box[3] - r):
                d.ellipse([qx - r, qy - r, qx + r, qy + r], fill=cor + (255,), outline=(30, 22, 14, 255), width=W_(3, k))


DESENHOS = {
    "sino": d_sino, "forno": d_forno, "prateleira": d_prateleira, "potes": d_potes, "sacos": d_sacos,
    "mesa_trabalho": d_mesa_trabalho, "bancada_alquimia": d_bancada_alquimia, "orgao": d_orgao, "lustre": d_lustre,
    "velas": d_velas, "livros": d_livros, "mesa_mapa": d_mesa_mapa, "escada_mao": d_escada_mao, "corda": d_corda,
    "suporte_armas": d_suporte_armas, "boneco_treino": d_boneco_treino, "alvo": d_alvo, "banheira": d_banheira,
    "carrinho_mina": d_carrinho_mina, "escora": d_escora, "minerio": d_minerio, "balde": d_balde,
    "navio": d_navio, "ancora": d_ancora, "rede": d_rede, "cabeco": d_cabeco, "guindaste": d_guindaste,
    "plataforma": d_plataforma,
}

_g = lambda p, n, v: p.get(n, v)
TAMANHOS = {
    "sino": lambda p: (2.1 * _g(p, "r", .9), 2.1 * _g(p, "r", .9)),
    "forno": lambda p: (2.2, 2.2) if p.get("estilo") == "fundicao" else (1.7, 2.0),
    "prateleira": lambda p: (_g(p, "larg", 2), .65), "potes": lambda p: (2 * _g(p, "r", .6) + .5, 2 * _g(p, "r", .6) + .5),
    "sacos": lambda p: (2 * _g(p, "r", .6) + .6, 2 * _g(p, "r", .6) + .6),
    "mesa_trabalho": lambda p: (_g(p, "larg", 2), _g(p, "alt", .9)), "bancada_alquimia": lambda p: (_g(p, "larg", 2), .9),
    "orgao": lambda p: (_g(p, "larg", 3), 1.2), "lustre": lambda p: (2.2 * _g(p, "r", .9), 2.2 * _g(p, "r", .9)),
    "velas": lambda p: (2 * _g(p, "r", .35) + .4, 2 * _g(p, "r", .35) + .4), "livros": lambda p: (.9, .9),
    "mesa_mapa": lambda p: (_g(p, "larg", 2), _g(p, "alt", 1.4)), "escada_mao": lambda p: (.6, _g(p, "comp", 2) + .1),
    "corda": lambda p: (3 * _g(p, "r", .35), 3 * _g(p, "r", .35)), "suporte_armas": lambda p: (_g(p, "larg", 1.6), 1.2),
    "boneco_treino": lambda p: (1.0, .8), "alvo": lambda p: (1.2, 1.2), "banheira": lambda p: (1.0, 1.8),
    "carrinho_mina": lambda p: (1.1, 1.8), "escora": lambda p: (_g(p, "comp", 2.2), .4),
    "minerio": lambda p: (2 * _g(p, "r", .6) + .4, 2 * _g(p, "r", .6) + .4), "balde": lambda p: (.65, .65),
    "navio": lambda p: (_g(p, "larg", 3.2) * 1.3, _g(p, "comp", 10) + .5), "ancora": lambda p: (1.0, 1.1),
    "rede": lambda p: (2.1 * _g(p, "r", 1), 2.1 * _g(p, "r", 1)), "cabeco": lambda p: (.8, .8),
    "guindaste": lambda p: (1.3, 2 * _g(p, "comp", 3) + .2), "plataforma": lambda p: (_g(p, "larg", 3), _g(p, "alt", 2)),
}

LUZES = {
    "forno": lambda p: [(0, 0, (255, 140, 60), 3.6, .95)] if p.get("estilo") == "fundicao" else [(0, .8, (255, 160, 70), 2.2, .6)],
    "lustre": lambda p: [(0, 0, (255, 204, 130), 3.2 * _g(p, "r", .9) / .9, .8)],
    "velas": [(0, 0, (255, 200, 120), 1.8, .55)],
    "bancada_alquimia": lambda p: [(0, 0, tuple(p.get("cor") or (110, 220, 140)), 1.6, .35)],
}
