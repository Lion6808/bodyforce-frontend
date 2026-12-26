// Chiffre qui défile jusqu'à sa valeur : depuis 0 à l'affichage, puis depuis l'ancienne valeur.
// Tout ce qui n'est pas un entier (texte, « - », montant formaté) est affiché tel quel.

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../utils/motion";

const DURATION_MS = 700;

export default function CountUp({ value }) {
  const animated = Number.isInteger(value) && !prefersReducedMotion();
  const [shown, setShown] = useState(animated ? 0 : value);
  const shownRef = useRef(0);

  useEffect(() => {
    if (!animated) return undefined;
    const from = shownRef.current;
    if (from === value) return undefined;
    let frame;
    let start;
    const step = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / DURATION_MS);
      shownRef.current = Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      setShown(shownRef.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, animated]);

  if (!animated) return value ?? null;
  return <span className="tabular-nums">{shown}</span>;
}
