"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import {
  applyPivots,
  createIdle,
  DEFAULT_FACE,
  resetRig,
  setFace,
  setHeadTilt,
  type FaceState,
} from "@/lib/pere/rig";

type Props = {
  /** Contingut de public/mascot/pere/model/pere-master.svg */
  svg: string;
  /** "idle" anima en Pere; "static" el deixa quiet amb la cara i la inclinació indicades. */
  mode?: "idle" | "static";
  paused?: boolean;
  speed?: number;
  /** Si es dona (segons), l'animació s'atura en aquest instant. Serveix per revisar fotogrames. */
  seek?: number;
  face?: Partial<FaceState>;
  headTilt?: number;
  /** Mostra els punts de gir (només per a la previsualització). */
  showPivots?: boolean;
  className?: string;
};

export function Pere({
  svg,
  mode = "idle",
  paused = false,
  speed = 1,
  seek,
  face,
  headTilt = 0,
  showPivots = false,
  className,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const full: FaceState = { ...DEFAULT_FACE, ...face };
  const faceKey = `${full.eyes}|${full.brows}|${full.mouth}`;

  useEffect(() => {
    const root = host.current?.querySelector("svg");
    if (!root) return;
    applyPivots(root);
    resetRig(root);
    setFace(root, full);

    if (mode !== "idle") {
      setHeadTilt(root, headTilt);
      return;
    }
    // Amb «reduir el moviment», en Pere es queda quiet (gsap.matchMedia ho reverteix sol).
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      tl.current = createIdle(root);
      return () => {
        tl.current = null;
        resetRig(root);
        setFace(root, full);
      };
    });
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, faceKey, mode === "static" ? headTilt : 0]);

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    t.timeScale(speed);
    if (seek !== undefined) t.pause(seek);
    else t.paused(paused);
  }, [paused, speed, seek, faceKey, mode]);

  useEffect(() => {
    const root = host.current?.querySelector("svg");
    if (!root) return;
    root.querySelector("#pere-pivots")?.remove();
    if (!showPivots) return;
    const ns = "http://www.w3.org/2000/svg";
    const layer = document.createElementNS(ns, "g");
    layer.id = "pere-pivots";
    root.querySelectorAll<SVGGElement>("[data-pivot]").forEach((g) => {
      if (g.style.display === "none") return;
      const [x, y] = (g.dataset.pivot ?? "0 0").split(" ").map(Number);
      const c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", String(x));
      c.setAttribute("cy", String(y));
      c.setAttribute("r", "6");
      c.setAttribute("fill", "#FFC531");
      c.setAttribute("stroke", "#1B1410");
      c.setAttribute("stroke-width", "3");
      const t = document.createElementNS(ns, "title");
      t.textContent = g.id;
      c.appendChild(t);
      layer.appendChild(c);
    });
    root.appendChild(layer);
  });

  return (
    <div
      ref={host}
      className={className}
      // L'SVG és un fitxer nostre del repositori, no contingut d'usuaris.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
