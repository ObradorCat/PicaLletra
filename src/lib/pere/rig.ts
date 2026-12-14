import { gsap } from "gsap";

/**
 * Rig 2D d'en Pere.
 *
 * El model és un SVG (public/mascot/pere/model/pere-master.svg) on cada
 * `<g data-part>` és una peça i `data-pivot="x y"` n'és el punt de gir, en
 * coordenades del viewBox. Esquerra/dreta = des del punt de vista d'en Pere.
 */

export type EyesState = "eyes-open" | "eyes-closed" | "eyes-happy";
export type BrowsState = "brows-neutral" | "brows-happy" | "brows-worried";
export type MouthState =
  | "mouth-smile"
  | "mouth-rest"
  | "mouth-talk-01"
  | "mouth-talk-02"
  | "mouth-o";

export type FaceState = {
  eyes: EyesState;
  brows: BrowsState;
  mouth: MouthState;
};

export const FACE_GROUPS = {
  eyes: ["eyes-open", "eyes-closed", "eyes-happy"],
  brows: ["brows-neutral", "brows-happy", "brows-worried"],
  mouth: ["mouth-smile", "mouth-rest", "mouth-talk-01", "mouth-talk-02", "mouth-o"],
} as const satisfies Record<keyof FaceState, readonly string[]>;

export const DEFAULT_FACE: FaceState = {
  eyes: "eyes-open",
  brows: "brows-neutral",
  mouth: "mouth-smile",
};

/** Peces que es poden girar a mà (proves del rig) i els seus límits en graus. */
export const JOINTS = {
  head: { label: "Cap", min: -12, max: 12 },
  "arm-upper-left": { label: "Espatlla", min: -150, max: 20 },
  "arm-lower-left": { label: "Colze", min: -30, max: 140 },
  "hand-left": { label: "Canell", min: -35, max: 35 },
} as const;

export type JointId = keyof typeof JOINTS;
export type Pose = Partial<Record<JointId, number>>;

function part(root: SVGSVGElement, id: string) {
  return root.querySelector<SVGGraphicsElement>(`#${CSS.escape(id)}`);
}

/** Fixa el punt de gir de cada peça segons el seu data-pivot. */
export function applyPivots(root: SVGSVGElement) {
  root.querySelectorAll<SVGGraphicsElement>("[data-pivot]").forEach((el) => {
    gsap.set(el, { svgOrigin: el.dataset.pivot });
  });
}

/** Mostra una sola variant de cada grup de la cara (ulls, celles, boca). */
export function setFace(root: SVGSVGElement, face: Partial<FaceState>) {
  (Object.keys(face) as (keyof FaceState)[]).forEach((group) => {
    const wanted = face[group];
    if (!wanted) return;
    FACE_GROUPS[group].forEach((id) => {
      const el = part(root, id);
      if (el) el.style.display = id === wanted ? "" : "none";
    });
  });
}

export function setPose(root: SVGSVGElement, pose: Pose) {
  (Object.keys(pose) as JointId[]).forEach((id) => {
    const el = part(root, id);
    const { min, max } = JOINTS[id];
    const value = Math.min(max, Math.max(min, pose[id] ?? 0));
    if (el) gsap.set(el, { rotation: value });
  });
}

/**
 * Animació de repòs (idle): respiració gairebé imperceptible, micro-moviment
 * de cap amb el cabell i l'arracada que el segueixen amb retard, i
 * parpellejos de tant en tant. Loop de 6 s, sense bot constant.
 */
export function createIdle(root: SVGSVGElement, face: FaceState) {
  const q = (id: string) => part(root, id);
  const breath = 3; // segons per respiració
  const tl = gsap.timeline({ repeat: -1, defaults: { ease: "sine.inOut" } });

  // Respiració: el tors s'eixampla una mica des de baix; cap i braç pugen amb ell.
  tl.to(q("torso"), { scaleY: 1.012, scaleX: 1.006, duration: breath / 2, yoyo: true, repeat: 1 }, 0)
    .to(q("head"), { y: -3, duration: breath / 2, yoyo: true, repeat: 1 }, 0.08)
    .to(q("neck"), { y: -2, duration: breath / 2, yoyo: true, repeat: 1 }, 0.05)
    .to(q("arm-upper-left"), { y: -2.5, rotation: -0.8, duration: breath / 2, yoyo: true, repeat: 1 }, 0.1)
    .to(q("torso"), { scaleY: 1.012, scaleX: 1.006, duration: breath / 2, yoyo: true, repeat: 1 }, breath)
    .to(q("head"), { y: -3, duration: breath / 2, yoyo: true, repeat: 1 }, breath + 0.08)
    .to(q("neck"), { y: -2, duration: breath / 2, yoyo: true, repeat: 1 }, breath + 0.05)
    .to(q("arm-upper-left"), { y: -2.5, rotation: -0.8, duration: breath / 2, yoyo: true, repeat: 1 }, breath + 0.1);

  // Cap: mira lleugerament a un costat, pausa, i torna (amb una mica de seguiment al cabell).
  tl.to(q("head"), { rotation: 2.2, duration: 1.1 }, 0.4)
    .to(q("head"), { rotation: -1.2, duration: 1.4 }, 3.2)
    .to(q("head"), { rotation: 0, duration: 1.0 }, 5.0)
    .to(q("hair"), { rotation: -0.9, duration: 0.9 }, 0.7)
    .to(q("hair"), { rotation: 0.6, duration: 1.2 }, 3.5)
    .to(q("hair"), { rotation: 0, duration: 1.0 }, 5.2)
    .to(q("earring"), { rotation: -7, duration: 0.8 }, 0.75)
    .to(q("earring"), { rotation: 5, duration: 1.1 }, 3.5)
    .to(q("earring"), { rotation: 0, duration: 1.0, ease: "back.out(2)" }, 5.0)
    .to([q("string-right"), q("string-left")], { rotation: 1.2, duration: 1.5, stagger: 0.12 }, 0.3)
    .to([q("string-right"), q("string-left")], { rotation: 0, duration: 1.5, stagger: 0.12 }, 3.3)
    .to(q("hand-left"), { rotation: -2, duration: 1.6 }, 0.6)
    .to(q("hand-left"), { rotation: 0, duration: 1.6 }, 3.6);

  // Parpellejos: un a l'inici del segon terç i un doble cap al final.
  const blink = (at: number) => {
    tl.call(() => setFace(root, { eyes: "eyes-closed" }), undefined, at).call(
      () => setFace(root, { eyes: face.eyes }),
      undefined,
      at + 0.11,
    );
  };
  blink(1.9);
  blink(4.6);
  blink(4.85);
  tl.set({}, {}, breath * 2); // durada exacta del loop

  return tl;
}

/** Torna totes les peces a la pose neutra. */
export function resetRig(root: SVGSVGElement) {
  root.querySelectorAll<SVGGraphicsElement>("[data-pivot]").forEach((el) => {
    gsap.set(el, { rotation: 0, x: 0, y: 0, scaleX: 1, scaleY: 1 });
  });
}
