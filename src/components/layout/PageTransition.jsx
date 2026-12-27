// Transition entre les pages : sur mobile, la page arrive du côté de l'onglet choisi ;
// au-delà, simple fondu. À placer dans le <Suspense> des routes, pour que l'animation
// parte quand la page est prête et non pendant son chargement.

import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "../../utils/motion";

// Ordre des onglets et du menu, de gauche à droite (admin puis membre)
const PAGE_ORDER = [
  "/members",
  "/planning",
  "/payments",
  "/statistics",
  "/reports",
  "/messages",
  "/my-attendances",
  "/profile",
  "/invitations",
];

const rank = (path) => {
  if (path === "/") return -1;
  const index = PAGE_ORDER.findIndex((page) => path.startsWith(page));
  return index === -1 ? PAGE_ORDER.length : index;
};

/** 1 : la page arrive de droite, -1 : de gauche. Même rubrique : la page de détail est à droite. */
const direction = (from, to) => {
  const delta = rank(to) - rank(from) || to.length - from.length;
  return delta < 0 ? -1 : 1;
};

export default function PageTransition({ path, slide, children }) {
  const ref = useRef(null);
  const lastPathRef = useRef(path);

  useLayoutEffect(() => {
    const from = lastPathRef.current;
    lastPathRef.current = path;
    if (from === path || prefersReducedMotion() || !ref.current?.animate) return;
    // Pas de « fill » : aucun transform ne reste après l'animation, sinon les fenêtres
    // en position fixed se caleraient sur la page au lieu de l'écran
    ref.current.animate(
      [
        { opacity: 0, transform: slide ? `translateX(${direction(from, path) * 48}px)` : "none" },
        { opacity: 1, transform: "none" },
      ],
      { duration: slide ? 280 : 180, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
    );
    // slide ne doit pas relancer l'animation (rotation de l'écran)
  }, [path]);

  return <div ref={ref} data-page-transition>{children}</div>;
}
