// Les insertions realtime de presences se perdent quand l'appli est en arrière-plan
// (connexion coupée par le téléphone) : on recharge aussi en fin de synchro Intratone
// et au retour au premier plan.
export const PRESENCES_UPDATED = "bf:presences-updated";

export function notifyPresencesUpdated() {
  window.dispatchEvent(new Event(PRESENCES_UPDATED));
}

/** Appelle onStale en fin de synchro et au retour au premier plan. Renvoie le nettoyage. */
export function onPresencesStale(onStale) {
  const onVisible = () => {
    if (document.visibilityState === "visible") onStale();
  };
  window.addEventListener(PRESENCES_UPDATED, onStale);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.removeEventListener(PRESENCES_UPDATED, onStale);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
