"""Calca el cabell i el contorn del cap d'en Pere del retall oficial «saluda».

Necessita opencv-python-headless i numpy. Desa traced.json al costat d'aquest
fitxer; després cal executar build.py.
Ús: python3 design/mascota-pere/model/trace.py
Coordenades de sortida: el doble de les del retall (880 x 650).
"""
import json
import os

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "retalls", "saluda.png")
S = 4  # les màscares es treballen a 4x; la sortida és a 2x

im = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)
big = cv2.resize(im, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
alpha = big[:, :, 3]
gray = cv2.cvtColor(big[:, :, :3], cv2.COLOR_BGR2GRAY)
dark = ((gray < 90) & (alpha > 128)).astype(np.uint8) * 255
light = cv2.bitwise_and((alpha > 128).astype(np.uint8) * 255, cv2.bitwise_not(dark))


def disk(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def smooth_path(pts, eps):
    """Contorn -> camí SVG suau (Catmull-Rom a Bézier), en coordenades 2x."""
    c = cv2.approxPolyDP(pts.reshape(-1, 1, 2).astype(np.int32), eps, True)[:, 0, :].astype(float) / 2.0
    n = len(c)
    s = ""
    for i in range(n):
        p0, p1, p2, p3 = c[i - 1], c[i], c[(i + 1) % n], c[(i + 2) % n]
        if i == 0:
            s += "M%.1f %.1f" % tuple(p1)
        b1 = p1 + (p2 - p0) / 6
        b2 = p2 - (p3 - p1) / 6
        s += "C%.1f %.1f %.1f %.1f %.1f %.1f" % (*b1, *b2, *p2)
    return s + "Z"


def biggest(m):
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    return max(cs, key=cv2.contourArea)[:, 0, :]


# Cabell: la taca fosca més gran de la zona del cap, sense les línies primes de la cara.
region = np.zeros_like(dark)
region[: 200 * S, 70 * S : 325 * S] = 255
d = cv2.morphologyEx(cv2.bitwise_and(dark, region), cv2.MORPH_OPEN, disk(36))
n, lab, st, _ = cv2.connectedComponentsWithStats(d)
hair = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8) * 255
hair = cv2.erode(hair, disk(7))

# Cap: la pell visible + mandíbula i orella arrodonides + crani reconstruït sota el cabell.
n, lab, st, _ = cv2.connectedComponentsWithStats(light)
face = (lab == lab[300 * 2, 450 * 2]).astype(np.uint8) * 255
cs, _ = cv2.findContours(face, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
face = np.zeros_like(face)
cv2.drawContours(face, cs, -1, 255, -1)
face = cv2.dilate(face, disk(13))
face[380 * 2 :, :] = 0
cv2.ellipse(face, (478 * 2, 318 * 2), (138 * 2, 134 * 2), -8, 0, 360, 255, -1)
cv2.ellipse(face, (306 * 2, 368 * 2), (46 * 2, 50 * 2), -20, 0, 360, 255, -1)
skull = np.zeros_like(face)
cv2.ellipse(skull, (455 * 2, 270 * 2), (165 * 2, 175 * 2), 0, 0, 360, 255, -1)
face = cv2.bitwise_or(face, cv2.bitwise_and(skull, cv2.erode(hair, disk(41))))
face = cv2.morphologyEx(face, cv2.MORPH_CLOSE, disk(31))

out = {"hair": smooth_path(biggest(hair), 3.5), "head": smooth_path(biggest(face), 3)}
json.dump(out, open(os.path.join(HERE, "traced.json"), "w"))
print("traced.json:", {k: len(v) for k, v in out.items()})
