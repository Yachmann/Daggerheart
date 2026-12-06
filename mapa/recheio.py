"""Recheio automatico: a IA cuida do que e tatico; o gerador completa a ambientacao.

- Sala com `ambiente` (taverna, cripta, armazem...) ganha mobilia de enfeite encostada nas paredes, coisas nos cantos
  e decalques no piso. O MEIO da sala e a frente das portas ficam livres; nada cai em cima do que a IA ja pos.
- Topo `detalhes` (leve/normal/cheio) espalha tufos, pedrinhas e folhas no chao aberto do bioma, fora de salas,
  estradas, paredes e agua.

Tudo sai do seed: o mesmo JSON gera o mesmo mapa."""
import math

from . import catalogo as C
from . import sprites
from .geradores import _dentro_forma, _dentro_sala, _perto_linha, AGUA_ETC

DENS = {"leve": .55, "normal": 1.0, "cheio": 1.6}

# (tipo, opcoes, peso). parede: encostados na parede, eixo longo paralelo a ela. canto: nos quatro cantos.
# piso: decalques (camada piso). tapete: True = um tapete no centro em salas grandes.
AMBIENTES = {
    "taverna": dict(parede=[("barril", {}, 3), ("caixote", {}, 2), ("prateleira", {"larg": 1.6}, 2), ("lenha", {}, 1), ("sacos", {"r": .45}, 1), ("potes", {"r": .4}, 1)],
                    canto=[("barril", {}, 2), ("vaso", {}, 1), ("velas", {}, 1)], piso=[("mancha", {"estilo": "oleo", "r": .35}, 1)], tapete=False),
    "casa": dict(parede=[("armario", {}, 2), ("prateleira", {"larg": 1.4}, 2), ("bau", {}, 1), ("vaso", {}, 1), ("lenha", {"larg": 1}, 1)],
                 canto=[("vaso", {}, 1), ("potes", {"r": .35}, 1), ("velas", {}, 1)], piso=[], tapete=True),
    "quarto": dict(parede=[("bau", {}, 2), ("armario", {}, 2), ("prateleira", {"larg": 1.2}, 1)],
                   canto=[("vaso", {}, 1), ("velas", {}, 1), ("livros", {}, 1)], piso=[], tapete=True),
    "cozinha": dict(parede=[("prateleira", {"larg": 1.6}, 3), ("sacos", {"r": .45}, 2), ("barril", {}, 2), ("lenha", {"larg": 1}, 1), ("potes", {"r": .4}, 2)],
                    canto=[("potes", {"r": .35}, 2), ("balde", {}, 1), ("sacos", {"r": .4}, 1)], piso=[("mancha", {"estilo": "oleo", "r": .3}, 1)], tapete=False),
    "armazem": dict(parede=[("caixote", {}, 4), ("barril", {}, 3), ("sacos", {"r": .5}, 2), ("potes", {"r": .45}, 1)],
                    canto=[("caixote", {}, 2), ("barril", {}, 2), ("teia", {"r": .7}, 1)], piso=[("seixos", {"r": .6}, 1)], tapete=False),
    "oficina": dict(parede=[("mesa_trabalho", {"larg": 1.8}, 2), ("prateleira", {"larg": 1.4}, 2), ("caixote", {}, 2), ("lenha", {"larg": 1}, 1), ("escada_mao", {"comp": 1.6}, 1)],
                    canto=[("corda", {}, 1), ("balde", {}, 1), ("sacos", {"r": .4}, 1)], piso=[("mancha", {"estilo": "oleo", "r": .35}, 1), ("gravetos", {"r": .3}, 1)], tapete=False),
    "forja": dict(parede=[("suporte_armas", {}, 2), ("barril", {}, 2), ("caixote", {}, 1), ("lenha", {}, 1), ("mesa_trabalho", {"larg": 1.6}, 1)],
                  canto=[("minerio", {"r": .45}, 2), ("balde", {}, 1)], piso=[("mancha", {"estilo": "queimado", "r": .5}, 2), ("brasas", {"r": .35}, 1)], tapete=False),
    "biblioteca": dict(parede=[("estante", {"larg": 2}, 6), ("prateleira", {"larg": 1.4}, 1)],
                       canto=[("livros", {}, 2), ("velas", {}, 1), ("vaso", {}, 1)], piso=[("livros", {}, 1)], tapete=True),
    "templo": dict(parede=[("candelabro", {}, 3), ("estatua", {"r": .45}, 1), ("vaso", {}, 1), ("velas", {}, 2)],
                   canto=[("velas", {}, 2), ("urna", {}, 1), ("vaso", {}, 1)], piso=[], tapete=True),
    "cripta": dict(parede=[("urna", {}, 2), ("cranios", {"r": .4}, 2), ("ossos", {}, 2), ("velas", {}, 1)],
                   canto=[("teia", {"r": .8}, 3), ("cranios", {"r": .35}, 1), ("ossos", {}, 1)], piso=[("mancha", {"estilo": "sangue", "r": .3}, 1), ("seixos", {"r": .5}, 1)], tapete=False),
    "masmorra": dict(parede=[("grilhoes", {}, 3), ("barril", {}, 1), ("caixote", {}, 1), ("ossos", {}, 1)],
                     canto=[("teia", {"r": .8}, 2), ("ossos", {}, 2), ("balde", {}, 1)], piso=[("mancha", {"estilo": "sangue", "r": .35}, 2), ("seixos", {"r": .5}, 1)], tapete=False),
    "prisao": dict(parede=[("grilhoes", {}, 3), ("saco_dormir", {"cor": [96, 86, 60]}, 2), ("balde", {}, 1)],
                   canto=[("ossos", {}, 1), ("balde", {}, 1), ("teia", {"r": .6}, 2)], piso=[("mancha", {"estilo": "limo", "r": .35}, 1), ("capim", {"r": .4}, 1)], tapete=False),
    "salao_nobre": dict(parede=[("estatua", {"r": .5}, 2), ("candelabro", {}, 3), ("armario", {}, 1), ("vaso", {}, 2)],
                        canto=[("vaso", {}, 2), ("candelabro", {}, 1)], piso=[], tapete=True),
    "alquimia": dict(parede=[("bancada_alquimia", {"larg": 1.8}, 2), ("prateleira", {"larg": 1.6}, 3), ("estante", {"larg": 1.6}, 1)],
                     canto=[("potes", {"r": .4}, 2), ("velas", {}, 1), ("livros", {}, 1)], piso=[("mancha", {"estilo": "limo", "r": .3}, 1)], tapete=False),
    "celeiro": dict(parede=[("feno", {}, 4), ("sacos", {"r": .5}, 2), ("lenha", {}, 1), ("escada_mao", {"comp": 2}, 1), ("caixote", {}, 1)],
                    canto=[("feno", {}, 2), ("sacos", {"r": .45}, 1)], piso=[("capim", {"r": .5}, 2)], tapete=False),
    "estabulo": dict(parede=[("cocho", {}, 2), ("feno", {}, 2), ("balde", {}, 1), ("sacos", {"r": .45}, 1)],
                     canto=[("feno", {}, 2), ("balde", {}, 1)], piso=[("capim", {"r": .5}, 3)], tapete=False),
    "quartel": dict(parede=[("suporte_armas", {}, 2), ("saco_dormir", {}, 3), ("bau", {}, 2), ("barril", {}, 1)],
                    canto=[("barril", {}, 1), ("caixote", {}, 1)], piso=[], tapete=False),
    "loja": dict(parede=[("prateleira", {"larg": 1.8}, 3), ("estante", {"larg": 1.6}, 1), ("caixote", {}, 2), ("barril", {}, 1), ("potes", {"r": .45}, 1), ("sacos", {"r": .45}, 1)],
                 canto=[("vaso", {}, 1), ("potes", {"r": .35}, 1)], piso=[], tapete=True),
    "ruina": dict(parede=[("entulho", {"r": .7}, 3), ("pedra", {"r": .4}, 2), ("coluna_caida", {"comp": 2}, 1)],
                  canto=[("entulho", {"r": .6}, 2), ("teia", {"r": .7}, 1)], piso=[("vinhas", {"r": .8}, 2), ("folhas", {"r": .7}, 1), ("raizes", {"r": .8}, 1), ("capim", {"r": .5}, 1)], tapete=False),
}

# detalhes do chao aberto por bioma: (tipo, opcoes, peso)
DETALHES = {
    "floresta": [("capim", {"r": .5}, 4), ("folhas", {"r": .6}, 3), ("gravetos", {"r": .3}, 1), ("pedra", {"r": .25}, 1), ("cogumelos", {"r": .35}, 1), ("samambaia", {"r": .5}, 1)],
    "planicie": [("capim", {"r": .5}, 5), ("flores", {"r": .5}, 2), ("pedra", {"r": .22}, 1), ("seixos", {"r": .5}, 1)],
    "deserto": [("seixos", {"r": .6}, 3), ("pedra", {"r": .25}, 2), ("cacto", {"r": .3}, 1)],
    "neve": [("pedra", {"r": .25}, 2), ("seixos", {"r": .5}, 2), ("gravetos", {"r": .3}, 1)],
    "pantano": [("capim", {"r": .5}, 4), ("raizes", {"r": .6}, 2), ("cogumelos", {"r": .3}, 1), ("folhas", {"r": .5, "cor": [96, 104, 50]}, 1)],
    "caverna": [("seixos", {"r": .6}, 4), ("pedra", {"r": .25}, 2), ("entulho", {"r": .4}, 1), ("cogumelos", {"r": .3, "cor": [90, 160, 200]}, 1)],
    "masmorra": [("seixos", {"r": .5}, 3), ("entulho", {"r": .35}, 1), ("ossos", {}, 1)],
    "cidade": [("seixos", {"r": .4}, 3), ("folhas", {"r": .4}, 1), ("capim", {"r": .3}, 1)],
    "vulcanico": [("seixos", {"r": .5}, 3), ("pedra", {"r": .25}, 2), ("brasas", {"r": .3}, 1)],
}

# itens que contam como 'ocupando' sem posicao x,y
_LINEARES = ("tronco", "escada")


def _escolhe(rnd, lista):
    tot = sum(w for _, _, w in lista)
    v = rnd.uniform(0, tot)
    for t, o, w in lista:
        v -= w
        if v <= 0:
            return t, dict(o)
    return lista[-1][0], dict(lista[-1][1])


def _raio(tipo, p):
    try:
        w, h = sprites._tam(tipo, p)
    except Exception:
        return .5
    return max(w, h) / 2 * .8


def _ocupados(itens):
    """Circulos (x, y, r) do que ja esta no mapa (mobilia da IA e geradores). Decalques de piso nao ocupam."""
    occ = []
    for tipo, o, _ in itens:
        if tipo == "forma":
            xs, ys = [p[0] for p in o["pontos"]], [p[1] for p in o["pontos"]]
            occ.append(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, max(max(xs) - min(xs), max(ys) - min(ys)) / 2))
            continue
        if tipo in _LINEARES:
            ax, ay, bx, by = o["x0"], o["y0"], o["x1"], o["y1"]
            n = max(1, int(math.hypot(bx - ax, by - ay)))
            for i in range(n + 1):
                occ.append((ax + (bx - ax) * i / n, ay + (by - ay) * i / n, .8))
            continue
        if "x" not in o or C.OBJETOS[tipo]["camada"] == "piso":
            continue
        occ.append((o["x"], o["y"], _raio(tipo, o)))
    return occ


def _livre(x, y, r, occ, zonas):
    if any((x - a) ** 2 + (y - b) ** 2 < (r + q) ** 2 for a, b, q in occ):
        return False
    return not any((x - a) ** 2 + (y - b) ** 2 < q * q for a, b, q in zonas)


def _sala(m, s, R, itens, occ, idx, out):
    amb = AMBIENTES[s["ambiente"]]
    dens = DENS[s.get("recheio", "normal")]
    rnd = m.rnd("recheio", idx)
    esp = s.get("espessura", 0.35)
    x0, y0 = min(s["x0"], s["x1"]) + esp, min(s["y0"], s["y1"]) + esp
    x1, y1 = max(s["x0"], s["x1"]) - esp, max(s["y0"], s["y1"]) - esp
    W, H = x1 - x0, y1 - y0
    if W < 1.5 or H < 1.5:
        return
    redonda = s.get("forma") == "redonda"
    # frente das portas desta sala: nada de enfeite ali
    zonas = []
    for p in R["estruturas"]:
        if p["tipo"] != "porta":
            continue
        if min(abs(p["x"] - s["x0"]), abs(p["x"] - s["x1"])) <= .8 and s["y0"] - .8 <= p["y"] <= s["y1"] + .8 \
                or min(abs(p["y"] - s["y0"]), abs(p["y"] - s["y1"])) <= .8 and s["x0"] - .8 <= p["x"] <= s["x1"] + .8:
            zonas.append((p["x"], p["y"], p.get("larg", 1) / 2 + 1.3))
    dentro = (lambda x, y: _dentro_sala(dict(s, x0=x0, y0=y0, x1=x1, y1=y1), x, y)) if redonda else (lambda x, y: x0 <= x <= x1 and y0 <= y <= y1)

    def por(tipo, o, x, y):
        r = _raio(tipo, dict(o, x=x, y=y))
        if not dentro(x, y) or not _livre(x, y, r * .9, occ, zonas):
            return False
        o.update(x=round(x, 3), y=round(y, 3))
        out.append((tipo, o, f"r{idx}.{len(out)}"))
        if C.OBJETOS[tipo]["camada"] != "piso":
            occ.append((x, y, r))
        return True

    # tapete central (decalque, fica por baixo da mobilia)
    if amb.get("tapete") and W >= 4 and H >= 4:
        cores = [[132, 40, 46], [40, 70, 120], [70, 100, 60], [120, 90, 40]]
        out.append(("tapete", {"x": (x0 + x1) / 2, "y": (y0 + y1) / 2, "larg": round(min(W * .5, 5), 2), "alt": round(min(H * .45, 3.4), 2),
                               "forma": "redonda" if redonda else "retangular", "cor": cores[rnd.randrange(len(cores))]}, f"r{idx}.tap"))

    # cantos (salas retangulares)
    if not redonda and amb["canto"]:
        cantos = [(x0, y0), (x1, y0), (x0, y1), (x1, y1)]
        rnd.shuffle(cantos)
        for (cx, cy) in cantos[:max(1, round(4 * dens * .75))]:
            tipo, o = _escolhe(rnd, amb["canto"])
            r = _raio(tipo, o) + .05
            por(tipo, o, cx + (r if cx == x0 else -r), cy + (r if cy == y0 else -r))

    # ao longo das paredes
    if amb["parede"]:
        perim = 2 * (W + H)
        quer = max(1, round(perim / 3.2 * dens))
        lados = [("n", W), ("s", W), ("o", H), ("l", H)]
        feitos, tent = 0, 0
        while feitos < quer and tent < quer * 25:
            tent += 1
            lado = rnd.choices([l for l, _ in lados], weights=[c for _, c in lados])[0]
            tipo, o = _escolhe(rnd, amb["parede"])
            campos = C.OBJETOS[tipo]
            w, h = sprites._tam(tipo, o)
            prof = min(w, h) if "rot" in campos else max(w, h)
            if redonda:
                a = rnd.uniform(0, 2 * math.pi)
                rx, ry = W / 2 - prof / 2 - .05, H / 2 - prof / 2 - .05
                x, y = (x0 + x1) / 2 + rx * math.cos(a), (y0 + y1) / 2 + ry * math.sin(a)
                if "rot" in campos:
                    o["rot"] = round(math.degrees(a) + 90, 1)
            else:
                d = (h if "rot" in campos else max(w, h)) / 2 + .06
                if lado in ("n", "s"):
                    x, y = rnd.uniform(x0 + w / 2, x1 - w / 2), (y0 + d if lado == "n" else y1 - d)
                    if "rot" in campos:
                        o["rot"] = 0 if lado == "n" else 180
                else:
                    x, y = (x0 + d if lado == "o" else x1 - d), rnd.uniform(y0 + w / 2, y1 - w / 2)
                    if "rot" in campos:
                        o["rot"] = 90 if lado == "l" else 270
            if por(tipo, o, x, y):
                feitos += 1

    # decalques no piso (qualquer lugar da sala)
    if amb["piso"]:
        for _ in range(round(W * H / 32 * dens)):
            tipo, o = _escolhe(rnd, amb["piso"])
            por(tipo, o, rnd.uniform(x0 + .4, x1 - .4), rnd.uniform(y0 + .4, y1 - .4))


def _detalhes(m, R, terr, occ, out):
    nivel = m.spec.get("detalhes")
    if not nivel or nivel == "nenhum":
        return
    lista = DETALHES[m.spec["bioma"]]
    rnd = m.rnd("detalhes")
    salas = [e for e in R["estruturas"] if e["tipo"] == "sala"]
    quer = int(m.GW * m.GH / 9 * DENS[nivel])
    bloq, S = terr.bloqueio, m.S
    for _ in range(quer * 4):
        if quer <= 0:
            break
        x, y = rnd.uniform(.3, m.GW - .3), rnd.uniform(.3, m.GH - .3)
        if bloq[min(m.H - 1, int(y * S)), min(m.W - 1, int(x * S))]:
            continue
        if any(_dentro_sala(s, x, y) for s in salas):
            continue
        if any(g["material"] in AGUA_ETC + ("pedra", "madeira", "marmore") and _dentro_forma(g, x, y) for g in R["regioes"]):
            continue
        if any(l["tipo"] in ("rio", "riacho") and _perto_linha(l["pontos"], x, y, l.get("largura", 3 if l["tipo"] == "rio" else 1.5) / 2 + .3) for l in R["linhas"]):
            continue
        tipo, o = _escolhe(rnd, lista)
        r = _raio(tipo, o)
        if not _livre(x, y, r, occ, []):
            continue
        o.update(x=round(x, 3), y=round(y, 3))
        if tipo == "pedra":
            o["r"] = round(o.get("r", .25) * rnd.uniform(.7, 1.3), 2)
        out.append((tipo, o, f"d{len(out)}"))
        occ.append((x, y, r * .6))
        quer -= 1


def gerar(m, R, terr, itens):
    """Itens extras [(tipo, dict, indice)] de recheio de salas e de detalhes do chao."""
    occ = _ocupados(itens)
    out = []
    for s in R["estruturas"]:
        if s["tipo"] == "sala" and s.get("ambiente"):
            _sala(m, s, R, itens, occ, s["_i"], out)
    _detalhes(m, R, terr, occ, out)
    return out
