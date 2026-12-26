/** Vrai si l'utilisateur a demandé moins d'animations dans les réglages de son appareil. */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
