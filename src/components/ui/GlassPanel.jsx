// Fond en verre d'un panneau flottant, à placer dans un parent positionné, sous le contenu.
// Chromium : loupe vaso, la page se courbe sur les bords. Ailleurs : verre flouté (.liquid-glass).

import { useLayoutEffect, useRef } from "react";
import { isLensSupported } from "../layout/useGlassLens";

export default function GlassPanel({ radius = 32 }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    if (!isLensSupported()) return undefined;
    const element = ref.current;
    let glass = null;
    let unmounted = false;
    import("vaso/core")
      .then(({ createGlass }) => {
        if (unmounted) return;
        element.classList.add("is-glass");
        glass = createGlass(element, {
          refraction: -1.6,
          frost: 6,
          dispersion: 0.3,
          specular: 0.7,
          light: 315,
          radius,
          tint: "var(--glass-tint)",
        });
      })
      .catch(() => element.classList.remove("is-glass"));
    return () => {
      unmounted = true;
      glass?.destroy();
    };
  }, [radius]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="liquid-glass liquid-glass-menu"
      style={{ position: "absolute", inset: 0, borderRadius: radius }}
    />
  );
}
