"use client";

import { useEffect, useRef } from "react";
import type { gsap } from "gsap";

import {
  applyPivots,
  createIdle,
  DEFAULT_FACE,
  resetRig,
  setFace,
  setPose,
  type FaceState,
  type Pose,
} from "@/lib/pere/rig";

type Props = {
  /** Contingut de public/mascot/pere/model/pere-master.svg */
  svg: string;
  /** "idle" anima en Pere; "static" el deixa quiet (p. ex. per a proves del rig). */
  mode?: "idle" | "static";
  paused?: boolean;
  speed?: number;
  face?: Partial<FaceState>;
  pose?: Pose;
  /** Mostra els punts de gir (només per a la previsualització). */
  showPivots?: boolean;
  className?: string;
};

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function Pere({
  svg,
  mode = "idle",
  paused = false,
  speed = 1,
  face,
  pose,
  showPivots = false,
  className,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const fullFace: FaceState = { ...DEFAULT_FACE, ...face };
  const faceKey = `${fullFace.eyes}|${fullFace.brows}|${fullFace.mouth}`;

  // Munta el rig i l'animació.
  useEffect(() => {
    const root = host.current?.querySelector("svg");
    if (!root) return;
    applyPivots(root);
    resetRig(root);
    setFace(root, fullFace);
    if (pose) setPose(root, pose);
    if (mode !== "idle") return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = () => {
      tl.current?.kill();
      resetRig(root);
      setFace(root, fullFace);
      // Amb moviment reduït en Pere es queda quiet (sense respiració ni parpellejos).
      tl.current = prefersReducedMotion() ? null : createIdle(root, fullFace);
    };
    start();
    media.addEventListener("change", start);
    return () => {
      media.removeEventListener("change", start);
      tl.current?.kill();
      tl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, faceKey, pose && JSON.stringify(pose)]);

  useEffect(() => {
    tl.current?.paused(paused);
  }, [paused, faceKey, mode]);

  useEffect(() => {
    tl.current?.timeScale(speed);
  }, [speed, faceKey, mode]);

  // Punts de gir visibles per revisar el rig.
  useEffect(() => {
    const root = host.current?.querySelector("svg");
    if (!root) return;
    root.querySelector("#pere-pivots")?.remove();
    if (!showPivots) return;
    const ns = "http://www.w3.org/2000/svg";
    const layer = document.createElementNS(ns, "g");
    layer.id = "pere-pivots";
    root.querySelectorAll<SVGGElement>("g[data-part][data-pivot]").forEach((g) => {
      const [x, y] = (g.dataset.pivot ?? "0 0").split(" ").map(Number);
      const m = g.getCTM();
      const r = root.getCTM();
      let px = x;
      let py = y;
      if (m && r) {
        const pt = new DOMPoint(x, y).matrixTransform(r.inverse().multiply(m));
        px = pt.x;
        py = pt.y;
      }
      const c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", String(px));
      c.setAttribute("cy", String(py));
      c.setAttribute("r", "7");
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
      // L'SVG és un fitxer nostre del repositori (no contingut d'usuaris).
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
