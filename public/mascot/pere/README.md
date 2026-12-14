# En Pere · model animable

Primer pas de l'animació d'en Pere, seguint la bíblia (`design/mascota-pere/`).
La previsualització és a **/mascota** (no surt als cercadors).

## Què hi ha

- `model/pere-master.svg` — el model mestre. Cada `<g data-part>` és una peça i
  `data-pivot="x y"` n'és el punt de gir (coordenades del viewBox).
- `model/parts/` — cada peça sola (cap, cabell, tors, coll, cordons, arracada,
  braç, avantbraç, mà, mòbil), amb el mateix viewBox perquè encaixin.
- `model/face/` — ulls (oberts, tancats, contents), celles (normals, alçades,
  preocupades) i boques (somriure, repòs, parla 1, parla 2, o).
- `rig.json` — l'esquelet: pares, pivots, límits de gir i pose de repòs.
- `reference/` — la imatge mestra de la bíblia i el retall «saluda».

Esquerra/dreta sempre des del punt de vista d'en Pere: l'arracada és a la seva
orella dreta (a l'esquerra de la pantalla). No es pot reflectir el model.

## D'on surt

El cabell i el contorn del cap es calquen del retall oficial «saluda»
(`design/mascota-pere/model/trace.py`, amb OpenCV). La resta es dibuixa a
`design/mascota-pere/model/build.py`, que genera tots els fitxers d'aquesta
carpeta:

```bash
python3 design/mascota-pere/model/build.py
```

## Codi

- `src/lib/pere/rig.ts` — pivots, cares, poses i l'animació de repòs (GSAP).
- `src/components/pere/Pere.tsx` — component reutilitzable. Respecta
  «reduir el moviment»: en aquest cas en Pere es queda quiet.
- `src/components/pere/PerePreview.tsx` — pàgina de prova.

## Pendent (quan es validi aquest pas)

Saludar, gravar, pensar, celebrar i confusió. Per saludar caldrà una peça
d'espatlla que tapi la junta quan el braç puja molt.
