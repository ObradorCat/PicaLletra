"use client";

import { useEffect } from "react";

/** Només per triar el fons: ?fons=a, ?fons=b, ?fons=c o ?fons=ab a l'adreça canvia el fons de les seccions vermelles. */
export function FonsPreview() {
  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get("fons");
    if (f === "a" || f === "b" || f === "c" || f === "ab") document.documentElement.dataset.fons = f;
  }, []);
  return null;
}
