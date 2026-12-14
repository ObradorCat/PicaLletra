# En Pere · model animable

La previsualització és a **/mascota** (no surt als cercadors).

## Com està fet

En Pere **no està redibuixat**. `design/mascota-pere/model/build.py` agafa el
retall oficial «saluda», el vectoritza amb els colors plans de la paleta i el
talla en peces. Els trets de cara que no surten a «saluda» (ulls que riuen,
boca rient, boca de dubte) es treuen dels retalls oficials «riu» i «pensa» i
s'alineen amb els ulls.

Només s'afegeix a mà el que el dibuix no té:
- l'espatlla amb el braç avall (al dibuix oficial el braç saluda);
- el coll i la caputxa que queden tapats sota el cap, perquè no hi hagi forats quan gira;
- els cordons, redibuixats com a traç net sobre la línia dels oficials.

```bash
pip install opencv-python-headless numpy
python3 design/mascota-pere/model/build.py
```

## Fitxers

- `model/pere-master.svg` — model mestre. Cada `<g data-pivot="x y">` és una peça amb el seu punt de gir.
- `model/parts/` — tors, cap i el braç oficial de saludar (amagat de moment).
- `model/face/` — ulls (oberts, riu), celles i boques (somriure, parla, riu, dubte).
- `rig.json` — jerarquia, pivots, límits i peces de recanvi.
- `reference/` — imatge mestra i retall «saluda».

Esquerra/dreta des del punt de vista d'en Pere: l'arracada és a la seva orella dreta. No reflectir mai el model.

## Codi

- `src/lib/pere/rig.ts` — pivots, expressions i l'animació de repòs (GSAP, 6 s, sense atzar).
- `src/components/pere/Pere.tsx` — component reutilitzable. Amb «reduir el moviment» en Pere es queda quiet (`gsap.matchMedia`).
- `src/components/pere/PerePreview.tsx` — pàgina de prova amb control de fotogrames.

## Pendent

Saludar (cal partir el braç oficial en braç, avantbraç i mà), gravar, pensar, celebrar i confusió.
