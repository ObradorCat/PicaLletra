import { gsap } from "gsap";

/**
 * Rig 2D d'en Pere.
 *
 * El model (public/mascot/pere/model/pere-master.svg) està vectoritzat del
 * full oficial i tallat en peces. Cada peça té `data-pivot="x y"` (punt de
 * gir en coordenades del viewBox). Esquerra/dreta = punt de vista d'en Pere.
 * Detalls: public/mascot/pere/rig.json.
 */

export type EyesState = "eyes-open" | "eyes-closed" | "eyes-happy";
export type BrowsState = "brows-neutral" | "brows-up" | "brows-frown";
export type MouthState = "mouth-smile" | "mouth-talk" | "mouth-laugh" | "mouth-small";

export type FaceState = { eyes: EyesState; brows: BrowsState; mouth: MouthState };

export const FACE_OPTIONS = {
  eyes: ["eyes-open", "eyes-closed", "eyes-happy"],
  brows: ["brows-neutral", "brows-up", "brows-frown"],
  mouth: ["mouth-smile", "mouth-talk", "mouth-laugh", "mouth-small"],
} as const satisfies Record<keyof FaceState, readonly string[]>;

export const DEFAULT_FACE: FaceState = {
  eyes: "eyes-open",
  brows: "brows-neutral",
  mouth: "mouth-smile",
};

/** Durada del loop de repòs, en segons. */
export const IDLE_DURATION = 6;

type Root = SVGSVGElement;

function el(root: Root, id: string) {
  return root.querySelector<SVGGElement>(`#${CSS.escape(id)}`);
}

/** Fixa el punt de gir de cada peça segons el seu data-pivot. */
export function applyPivots(root: Root) {
  root.querySelectorAll<SVGGElement>("[data-pivot]").forEach((g) => {
    gsap.set(g, { svgOrigin: g.dataset.pivot });
  });
}

/** Torna totes les peces a la pose neutra. */
export function resetRig(root: Root) {
  root.querySelectorAll<SVGGElement>("[data-pivot]").forEach((g) => {
    gsap.set(g, { rotation: 0, x: 0, y: 0, scaleX: 1, scaleY: 1 });
  });
}

function show(root: Root, ids: readonly string[], visible: string) {
  ids.forEach((id) => {
    const g = el(root, id);
    if (g) g.style.display = id === visible ? "" : "none";
  });
}

/** Posa una expressió. Ulls i boques són peces de recanvi; les celles es mouen. */
export function setFace(root: Root, face: FaceState) {
  show(root, ["eyes-open", "eyes-happy"], face.eyes === "eyes-happy" ? "eyes-happy" : "eyes-open");
  gsap.set([el(root, "eye-right"), el(root, "eye-left")], {
    scaleY: face.eyes === "eyes-closed" ? 0.08 : 1,
  });
  show(root, FACE_OPTIONS.mouth, face.mouth);

  const right = el(root, "brow-right");
  const left = el(root, "brow-left");
  if (face.brows === "brows-up") {
    gsap.set([right, left], { y: -7, rotation: 0 });
  } else if (face.brows === "brows-frown") {
    gsap.set(right, { y: 3, rotation: 10 });
    gsap.set(left, { y: 3, rotation: -10 });
  } else {
    gsap.set([right, left], { y: 0, rotation: 0 });
  }
}

export function setHeadTilt(root: Root, degrees: number) {
  gsap.set(el(root, "head"), { rotation: Math.max(-4, Math.min(4, degrees)) });
}

/**
 * Repòs (idle), 6 s en loop i sempre igual (sense atzar):
 * - dues respiracions gairebé imperceptibles; el cap les segueix amb retard;
 * - el cap s'inclina una mica, aguanta, i torna (moviment amb pausa, no balanceig);
 * - parpelleig just quan el cap comença a moure's i un altre més tard;
 * - celles i mirada acompanyen el gest del cap.
 */
export function createIdle(root: Root) {
  const torso = el(root, "torso");
  const head = el(root, "head");
  const eyes = [el(root, "eye-right"), el(root, "eye-left")];
  const brows = [el(root, "brow-right"), el(root, "brow-left")];
  const eyesGroup = el(root, "eyes-open");

  const tl = gsap.timeline({ repeat: -1, defaults: { ease: "sine.inOut" } });

  // Respiració (inspira 1.4 s, expira 1.6 s), dues vegades.
  for (const t0 of [0, 3]) {
    tl.to(torso, { scaleY: 1.01, scaleX: 1.004, duration: 1.4 }, t0)
      .to(torso, { scaleY: 1, scaleX: 1, duration: 1.6 }, t0 + 1.4)
      .to(head, { y: -2.5, duration: 1.4 }, t0 + 0.12)
      .to(head, { y: 0, duration: 1.6 }, t0 + 1.52);
  }

  // Cap: inclina, aguanta, petit retorn passat de llarg i reposa.
  tl.to(head, { rotation: 1.8, duration: 0.9, ease: "power2.inOut" }, 1.15)
    .to(head, { rotation: -0.6, duration: 1.1, ease: "power2.inOut" }, 3.7)
    .to(head, { rotation: 0, duration: 0.9, ease: "power1.inOut" }, 5.0);

  // Mirada: els ulls van primer cap on gira el cap i tornen.
  tl.to(eyesGroup, { x: 3, y: -1, duration: 0.35, ease: "power2.out" }, 1.05)
    .to(eyesGroup, { x: 0, y: 0, duration: 0.5, ease: "power2.inOut" }, 3.6);

  // Celles: s'alcen una mica amb el gest i tornen.
  tl.to(brows, { y: -3.5, duration: 0.45, ease: "power2.out" }, 1.2)
    .to(brows, { y: 0, duration: 0.7, ease: "power2.inOut" }, 2.4);

  // Parpellejos: tancar ràpid, obrir una mica més lent.
  const blink = (t: number) =>
    tl.to(eyes, { scaleY: 0.08, duration: 0.07, ease: "power2.in" }, t)
      .to(eyes, { scaleY: 1, duration: 0.13, ease: "power2.out" }, t + 0.1);
  blink(1.05);
  blink(4.55);

  tl.set({}, {}, IDLE_DURATION);
  return tl;
}
