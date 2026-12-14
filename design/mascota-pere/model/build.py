"""Construeix el model animable d'en Pere a partir del dibuix OFICIAL.

No redibuixa en Pere: vectoritza el retall oficial «saluda» (i trets de cara
de «riu» i «pensa") en colors plans de la paleta, el talla en peces (cap,
tors, braç, ulls, celles, boques), reconstrueix el que queda tapat sota les
juntes i escriu:

  public/mascot/pere/model/pere-master.svg   model mestre amb grups i pivots
  public/mascot/pere/model/parts/*.svg       cada peça sola (mateix viewBox)
  public/mascot/pere/model/face/*.svg        ulls, celles i boques
  public/mascot/pere/rig.json                esquelet: pares, pivots, límits

Necessita: pip install opencv-python-headless numpy
Ús: python3 design/mascota-pere/model/build.py
Coordenades: el doble del retall «saluda» (880 x 650).
"""
import copy
import json
import os
import xml.etree.ElementTree as ET

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
RETALLS = os.path.join(HERE, "..", "retalls")
OUT = os.path.join(ROOT, "public", "mascot", "pere")
S = 2  # màscares a 4x del retall = 2x les coordenades de sortida

# Paleta mostrejada del dibuix oficial (ordre = classes)
HEX = ["#1B1410", "#35231C", "#FBC082", "#F2956A", "#EE7A4E", "#F5C21B", "#F6F0E8", "#E64719"]
INK, FILL, SKIN, BLUSH, CORAL, GOLD, WHITE, RED = range(8)
NONE = 255


def h2bgr(h):
    h = h.lstrip("#")
    return [int(h[4:6], 16), int(h[2:4], 16), int(h[0:2], 16)]


PAL = np.array([cv2.cvtColor(np.uint8([[h2bgr(h)]]), cv2.COLOR_BGR2LAB)[0, 0] for h in HEX], np.float32)


def classify(name):
    """Retall oficial -> mapa de classes de color a 4x (NONE = transparent)."""
    im = cv2.imread(os.path.join(RETALLS, name), cv2.IMREAD_UNCHANGED)
    big = cv2.resize(im, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
    rgb = cv2.bilateralFilter(big[:, :, :3], 9, 40, 9)
    lab = cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB).astype(np.float32)
    cls = ((lab[:, :, None, :] - PAL[None, None]) ** 2).sum(-1).argmin(-1).astype(np.uint8)
    fg = cv2.morphologyEx((big[:, :, 3] > 150).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    cls[fg == 0] = NONE
    return cls


def poly(points, shape):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [(np.array(points, np.float32) * S).astype(np.int32)], 1)
    return m > 0


def spline(pts, n=12):
    p = np.array(pts, float)
    out = []
    for i in range(len(p) - 1):
        p0, p1, p2, p3 = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(p[-1])
    return (np.array(out) * S).astype(np.int32)


def fill_holes(m):
    cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    o = np.zeros(m.shape, np.uint8)
    cv2.drawContours(o, cs, -1, 1, -1)
    return o > 0


def ink_feature(cls, box):
    """Trets de cara: components de tinta dins la caixa (+ el que tanquen)."""
    ink = (cls == INK).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink)
    x0, y0, x1, y1 = [v * S for v in box]
    ids = [i for i in range(1, n) if st[i][0] >= x0 and st[i][1] >= y0
           and st[i][0] + st[i][2] <= x1 and st[i][1] + st[i][3] <= y1 and st[i][4] > 50]
    assert ids, f"cap tret a {box}"
    return fill_holes(np.isin(lab, ids))


def only(cls, m):
    return np.where(m & (cls != NONE), cls, NONE).astype(np.uint8)


def place(fmap, src_eyes, dst_eyes, shape):
    """Porta un tret d'un altre retall a la cara de «saluda» alineant els ulls."""
    a, b = [np.array(v, float) * S for v in src_eyes]
    c, d = [np.array(v, float) * S for v in dst_eyes]
    v1, v2 = b - a, d - c
    s = np.linalg.norm(v2) / np.linalg.norm(v1)
    ang = np.arctan2(v2[1], v2[0]) - np.arctan2(v1[1], v1[0])
    R = np.array([[np.cos(ang), -np.sin(ang)], [np.sin(ang), np.cos(ang)]]) * s
    M = np.hstack([R, (c - R @ a)[:, None]])
    return cv2.warpAffine(fmap, M, (shape[1], shape[0]), flags=cv2.INTER_NEAREST, borderValue=NONE)


# ---------------------------------------------------------------- traçat
def mask_path(m, eps=1.4, blur=15):
    m = cv2.GaussianBlur(m.astype(np.uint8) * 255, (blur, blur), 0) > 127
    cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        if cv2.contourArea(c) < 6:
            continue
        p = cv2.approxPolyDP(c, eps, True)[:, 0, :].astype(float) / S
        n = len(p)
        if n < 3:
            continue
        s = "M%.1f %.1f" % tuple(p[0])
        for i in range(n):
            p0, p1, p2, p3 = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
            b1, b2 = p1 + (p2 - p0) / 6, p2 - (p3 - p1) / 6
            s += "C%.1f %.1f %.1f %.1f %.1f %.1f" % (*b1, *b2, *p2)
        out.append(s + "Z")
    return "".join(out)


def layer_svg(L):
    """Silueta de tinta a sota i, a sobre, cada color pla."""
    fg = L != NONE
    if not fg.any():
        return ""
    parts = [f'<path fill="{HEX[INK]}" fill-rule="evenodd" d="{mask_path(fg, 1.6, 25)}"/>']
    for i in range(1, len(HEX)):
        m = L == i
        if m.sum() >= 20:
            parts.append(f'<path fill="{HEX[i]}" fill-rule="evenodd" d="{mask_path(m)}"/>')
    return "".join(parts)


def centroid(m):
    ys, xs = np.nonzero(m)
    return round(xs.mean() / S, 1), round(ys.mean() / S, 1)


# ---------------------------------------------------------------- peces
cls = classify("saluda.png")
H, W = cls.shape
fg = cls != NONE

HEAD = [(150, 0), (660, 0), (650, 300), (628, 370), (600, 415), (560, 446), (500, 462), (440, 462), (405, 446),
        (360, 452), (320, 452), (285, 434), (240, 420), (190, 380), (150, 300)]
ARM = [(612, 280), (880, 280), (880, 650), (712, 650), (690, 575), (660, 540), (625, 510), (604, 470), (600, 420)]
FX = [(0, 0), (160, 0), (160, 340), (0, 340)]  # ratlletes de moviment: no formen part d'en Pere
head_r = poly(HEAD, (H, W))
# El cap acaba a la línia de la mandíbula: el coll (pell sota la mandíbula), la
# caputxa i la falca fosca de sota l'orella són del tors.
_n, _lab, _st, _ = cv2.connectedComponentsWithStats((cls == SKIN).astype(np.uint8))
neck_skin = (_lab == _lab[495 * S, 445 * S]) & poly([(390, 444), (470, 463), (570, 450), (570, 560), (390, 560)], (H, W))
_n, _lab, _st, _ = cv2.connectedComponentsWithStats((cls == FILL).astype(np.uint8))
hood_fill = (_lab == _lab[520 * S, 300 * S]) & poly([(150, 430), (660, 430), (660, 650), (150, 650)], (H, W))
WEDGE = [(352, 446), (350, 404), (366, 400), (404, 432), (404, 470), (470, 535), (330, 535)]
head_r &= ~neck_skin & ~hood_fill & ~poly(WEDGE, (H, W))
# Treu restes petites que quedin soltes del cap.
_n, _lab, _st, _ = cv2.connectedComponentsWithStats((head_r & (cls != NONE)).astype(np.uint8))
_big = 1 + np.argmax(_st[1:, 4])
head_r &= ~((_lab != _big) & (_lab != 0))
arm_r = poly(ARM, (H, W)) & ~head_r
fx_r = poly(FX, (H, W))

feats = {
    "eye-right": ink_feature(cls, (405, 235, 460, 305)),
    "eye-left": ink_feature(cls, (522, 222, 572, 290)),
    "brow-left": ink_feature(cls, (500, 165, 570, 208)),
    "mouth-smile": ink_feature(cls, (436, 305, 582, 425)),
}
# La cella dreta s'uneix a un floc de cabell: només en separem la part de la cella.
m = np.zeros((H, W), bool)
m[193 * S:222 * S, 392 * S:441 * S] = True
feats["brow-right"] = m & (cls == INK) & head_r
feats = {k: cv2.dilate(v.astype(np.uint8), np.ones((11, 11), np.uint8)) > 0 for k, v in feats.items()}

head = only(cls, head_r)
# Mandíbula: al dibuix oficial queda tapada per la taca fosca; la tanquem amb la mateixa línia.
jaw = np.zeros((H, W), np.uint8)
cv2.polylines(jaw, [spline([(348, 432), (372, 446), (410, 456), (452, 458)])], False, 1, 22, cv2.LINE_AA)
_under = poly([(340, 380), (470, 380), (470, 470), (340, 470)], (H, W)) & (head == NONE)
head[(jaw > 0) & ((head != NONE) | _under)] = INK
_fillin = fill_holes((head != NONE)) & (head == NONE)
head[_fillin] = SKIN
# Arracada penjant neta: sense la taca fosca de sota el lòbul.
yy, xx = np.mgrid[0:H, 0:W]
E = ((xx - 333 * S) ** 2 + (yy - 430 * S) ** 2 < (28 * S) ** 2) & ~(((xx - 333 * S) / (24 * S)) ** 2 + ((yy - 398 * S) / (14 * S)) ** 2 < 1)
gold = head == GOLD
ring = cv2.dilate(gold.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
head[E & ~ring] = NONE  # darrere hi ha la caputxa (al tors)
head[E & ring & ~gold] = INK
for _box in [(395, 425, 418, 447), (352, 388, 370, 405)]:
    _b = poly([(_box[0], _box[1]), (_box[2], _box[1]), (_box[2], _box[3]), (_box[0], _box[3])], (H, W))
    head[_b & np.isin(head, [INK, FILL, BLUSH, CORAL, RED]) & ~(jaw > 0)] = SKIN
# Restes de tinta soltes a la galta i la mandíbula.
_zone = poly([(345, 380), (470, 380), (470, 449), (345, 449)], (H, W))
_n, _lab, _st, _ = cv2.connectedComponentsWithStats((head == INK).astype(np.uint8))
for _i in range(1, _n):
    if _st[_i][4] < 2500 and _zone[_lab == _i].all():
        head[_lab == _i] = SKIN
layers = {}
for k, fm in feats.items():
    layers[k] = only(cls, fm)
    if not k.startswith("mouth"):
        layers[k][layers[k] != INK] = NONE  # ulls i celles: només tinta, sense vores clares
    head[fm] = SKIN  # a sota del tret hi queda pell

arm = only(cls, arm_r & ~fx_r)
torso = only(cls, ~head_r & ~arm_r & ~fx_r)

# Sota el cap: coll i caputxa continuen, perquè quan el cap gira no hi hagi forats.
band = head_r & (head != NONE) & (cv2.dilate((torso != NONE).astype(np.uint8), np.ones((121, 121), np.uint8)) > 0)
neck = poly([(400, 370), (565, 370), (525, 470), (470, 485), (415, 462)], (H, W))
band &= ~poly([(480, 300), (700, 300), (700, 458), (480, 466)], (H, W)) | neck
torso[band] = FILL
torso[band & neck] = SKIN

# Coll net: al dibuix oficial la zona entre l'orella, el coll i la caputxa és una
# taca fosca confusa. La refem: caputxa (color pla), coll de pell i les vores.
zone = poly([(352, 380), (580, 380), (580, 482), (352, 482)], (H, W)) & ((torso != NONE) | band)
torso[zone] = FILL
torso[poly([(398, 400), (520, 400), (520, 440), (505, 470), (483, 497), (463, 523), (423, 487), (400, 463)], (H, W))] = SKIN
lines = np.zeros((H, W), np.uint8)
for pts in ([(398, 420), (400, 463), (423, 487), (463, 525)], [(463, 525), (483, 497), (505, 470), (514, 446)],
            [(338, 452), (370, 457), (400, 463)], [(505, 469), (540, 462), (578, 452)]):
    cv2.polylines(lines, [spline(pts)], False, 1, 22, cv2.LINE_AA)
torso[(lines > 0) & (torso != NONE)] = INK

# Darrere l'arracada: la caputxa puja fins sota l'orella.
_behind = (E | poly([(305, 430), (362, 430), (362, 470), (305, 470)], (H, W)))
torso[_behind & ((torso == NONE) | band)] = FILL

# Espatlla esquerra amb el braç avall (al dibuix oficial el braç saluda).
edge_pts = [(560, 489), (600, 500), (636, 514), (688, 553), (721, 606), (740, 660)]
sh = np.zeros((H, W), np.uint8)
cv2.fillPoly(sh, [np.concatenate([spline(edge_pts), (np.array([[600, 660], [612, 546]]) * S).astype(np.int32)])], 1)
torso[(sh > 0) & ((torso == NONE) | arm_r)] = FILL
# Neteja les restes de la màniga oficial (el braç pujat) a l'espatlla.
torso[(sh > 0) & poly([(606, 500), (780, 500), (780, 660), (630, 660), (624, 600), (614, 548)], (H, W))] = FILL
edge = np.zeros((H, W), np.uint8)
cv2.polylines(edge, [spline(edge_pts)], False, 1, 24, cv2.LINE_AA)
cv2.polylines(edge, [spline([(614, 546), (628, 598), (634, 660)])], False, 1, 13, cv2.LINE_AA)
torso[edge > 0] = INK

# Cap forat dins del tors.
torso[fill_holes(torso != NONE) & (torso == NONE)] = FILL

# Tall net a baix
CUT = 630 * S
for L in [torso, head, arm, *layers.values()]:
    L[CUT:] = NONE

# Cordons: el blanc quantitzat queda tremolós; els redibuixem com a traç net
# sobre la mateixa línia central dels cordons oficials (mesurada al retall).
STRINGS = [[(416, 527), (418, 575), (420, 626)], [(509, 526), (514, 575), (518, 624)]]
STRING_W = 10
zone = np.zeros((H, W), np.uint8)
for pts in STRINGS:
    cv2.polylines(zone, [spline(pts)], False, 1, int(STRING_W * S + 14))
torso[(zone > 0) & (torso == WHITE)] = FILL
torso[(zone > 0) & ~np.isin(torso, [INK, FILL, NONE])] = FILL
torso[torso == WHITE] = FILL


def strings_svg():
    out = []
    for (x0, y0), (x1, y1), (x2, y2) in STRINGS:
        d = f"M{x0} {y0}Q{2 * x1 - (x0 + x2) / 2:.1f} {2 * y1 - (y0 + y2) / 2:.1f} {x2} {y2}"
        out.append(f'<path d="{d}" fill="none" stroke="{HEX[WHITE]}" stroke-width="{STRING_W}" stroke-linecap="round"/>')
    return "".join(out)


# Biblioteca de cara a partir d'altres retalls oficials, alineada amb els ulls de «saluda».
EYES = ((430, 272), (546, 256))
riu = classify("riu.png")
RIU_EYES = ((380, 218), (490, 193))
eyes_happy = np.minimum(place(only(riu, ink_feature(riu, (330, 180, 425, 255))), RIU_EYES, EYES, (H, W)),
                        place(only(riu, ink_feature(riu, (455, 165, 530, 220))), RIU_EYES, EYES, (H, W)))
eyes_happy[eyes_happy != INK] = NONE
mouth_laugh = place(only(riu, ink_feature(riu, (392, 236, 572, 368))), RIU_EYES, EYES, (H, W))
pensa = classify("pensa.png")
mouth_small = place(only(pensa, ink_feature(pensa, (450, 410, 512, 450))), ((378, 350), (485, 330)), EYES, (H, W))

piv = {k: centroid(v != NONE) for k, v in layers.items()}
mouth_top = (piv["mouth-smile"][0], round(np.nonzero((layers["mouth-smile"] != NONE).any(1))[0].min() / S, 1))


def g(id_, inner, pivot=None, part=True, face=None, hidden=False, extra=""):
    a = f' id="{id_}"'
    if part:
        a += f' data-part="{id_}"'
    if face:
        a += f' data-face="{face}"'
    if pivot:
        a += f' data-pivot="{pivot[0]} {pivot[1]}"'
    if hidden:
        a += ' style="display:none"'
    return f"<g{a}{extra}>{inner}</g>"


cheeks = (
    '<defs><radialGradient id="pere-blush"><stop offset="0" stop-color="#F2876A" stop-opacity=".55"/>'
    '<stop offset="1" stop-color="#F2876A" stop-opacity="0"/></radialGradient></defs>'
    '<ellipse cx="402" cy="322" rx="40" ry="24" fill="url(#pere-blush)"/>'
    '<ellipse cx="588" cy="300" rx="20" ry="16" fill="url(#pere-blush)"/>'
)
mt = mouth_top
face = (
    g("eyes", g("eyes-open",
                g("eye-right", layer_svg(layers["eye-right"]), piv["eye-right"], part=False)
                + g("eye-left", layer_svg(layers["eye-left"]), piv["eye-left"], part=False), part=False, face="eyes-open")
      + g("eyes-happy", layer_svg(eyes_happy), part=False, face="eyes-happy", hidden=True))
    + g("brows", g("brow-right", layer_svg(layers["brow-right"]), piv["brow-right"], part=False)
        + g("brow-left", layer_svg(layers["brow-left"]), piv["brow-left"], part=False))
    + g("mouth", g("mouth-smile", layer_svg(layers["mouth-smile"]), part=False, face="mouth-smile")
        + g("mouth-talk", layer_svg(layers["mouth-smile"]), part=False, face="mouth-talk", hidden=True,
            extra=f' transform="translate({mt[0]} {mt[1]}) scale(.86 .58) translate({-mt[0]} {-mt[1]})"')
        + g("mouth-laugh", layer_svg(mouth_laugh), part=False, face="mouth-laugh", hidden=True)
        + g("mouth-small", layer_svg(mouth_small), part=False, face="mouth-small", hidden=True), mt)
)

VB = "140 0 640 630"
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" id="pere" role="img" aria-labelledby="pere-title">'
    '<title id="pere-title">En Pere, la mascota de Picalletra</title>'
    "<!-- Generat per design/mascota-pere/model/build.py a partir del full oficial. No editar a mà. "
    "Esquerra/dreta = punt de vista d'en Pere. data-pivot = punt de gir en coordenades del viewBox. -->"
    + g("pere-root",
        g("body",
          g("torso", layer_svg(torso) + g("hoodie-strings", strings_svg(), part=False) + '<rect x="140" y="630" width="640" height="40" fill="none"/>', (450, 640))
          + g("arm-left-wave", layer_svg(arm), (612, 540), hidden=True)
          + g("head", layer_svg(head) + cheeks + g("face", face), (470, 452)),
          (450, 640)),
        (450, 640))
    + "</svg>"
)
os.makedirs(os.path.join(OUT, "model", "parts"), exist_ok=True)
os.makedirs(os.path.join(OUT, "model", "face"), exist_ok=True)
open(os.path.join(OUT, "model", "pere-master.svg"), "w").write(svg)

# Peces soltes
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
root = ET.fromstring(svg)


def export(id_, folder):
    el = copy.deepcopy(next(e for e in root.iter() if e.get("id") == id_))
    for parent in list(el.iter()):
        for ch in list(parent):
            if ch.get("data-part"):
                parent.remove(ch)
    for x in el.iter():
        if x.get("style") == "display:none":
            del x.attrib["style"]
    out = ET.Element(f"{{{NS}}}svg", {"viewBox": VB})
    out.append(el)
    ET.ElementTree(out).write(os.path.join(OUT, "model", folder, id_ + ".svg"), encoding="unicode")


for p in ["torso", "head", "arm-left-wave"]:
    export(p, "parts")
for f in ["eyes-open", "eyes-happy", "brow-right", "brow-left", "mouth-smile", "mouth-talk", "mouth-laugh", "mouth-small"]:
    export(f, "face")

rig = {
    "character": "En Pere",
    "source": "design/mascota-pere/retalls/saluda.png (+ riu.png, pensa.png per a la cara)",
    "viewBox": VB,
    "convention": "Esquerra/dreta des del punt de vista d'en Pere (l'arracada és a la seva orella dreta). "
                  "Pivots en coordenades del viewBox; rotació en graus, positiu = sentit horari. No reflectir.",
    "hierarchy": {"pere-root": ["body"], "body": ["torso", "arm-left-wave", "head"], "head": ["face"],
                  "face": ["eyes", "brows", "mouth"]},
    "pivots": {"pere-root": [450, 640], "body": [450, 640], "torso": [450, 640], "head": [470, 452],
               "arm-left-wave": [612, 540], "mouth": list(mt), **{k: list(v) for k, v in piv.items() if k != "mouth-smile"}},
    "limits": {"head": {"rotation": [-4, 4], "y": [-6, 4]}, "torso": {"scaleY": [1, 1.015]},
               "eye-right": {"scaleY": [0.08, 1]}, "eye-left": {"scaleY": [0.08, 1]},
               "brow-right": {"y": [-8, 4], "rotation": [-12, 12]}, "brow-left": {"y": [-8, 4], "rotation": [-12, 12]}},
    "restPose": "tots els valors a 0 / escala 1; cara: eyes-open, mouth-smile",
    "replacements": {"eyes": ["eyes-open", "eyes-happy"], "mouth": ["mouth-smile", "mouth-talk", "mouth-laugh", "mouth-small"]},
    "pending": ["arm-left-wave és el braç oficial sencer (saluda); caldrà partir-lo en braç/avantbraç/mà per al gest de saludar"],
}
json.dump(rig, open(os.path.join(OUT, "rig.json"), "w"), indent=2, ensure_ascii=False)
print("ok", len(svg) // 1024, "KB")
