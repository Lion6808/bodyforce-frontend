// Photo de membre qui « vole » d'un endroit à l'autre : de la liste à la fiche et retour,
// et de la fiche à l'affichage en grand.
//
// Une copie de l'image est posée au-dessus de la page. Entre deux pages, elle attend à sa
// place de départ (startPhotoFlight) que la page suivante montre la photo d'arrivée
// (landPhotoFlight). Sans arrivée, elle s'efface d'elle-même.

import { prefersReducedMotion } from "./motion";

const DURATION_MS = 420;
const MAX_WAIT_MS = 2500;

let pending = null; // { id, src, clone, timer }

/** Position et contour de l'image, sous une forme animable. */
function frameOf(image) {
  const rect = image.getBoundingClientRect();
  const style = getComputedStyle(image);
  // Page en cours de transition (PageTransition) : viser sa position finale
  const page = image.closest("[data-page-transition]");
  const shift = page ? new DOMMatrix(getComputedStyle(page).transform).m41 : 0;
  return {
    transform: `translate(${rect.left - shift}px, ${rect.top}px)`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    // rounded-full vaut 9999px : ramené au rayon réel, sinon le rond reste rond jusqu'au bout
    borderRadius: `${Math.min(parseFloat(style.borderTopLeftRadius) || 0, rect.width / 2)}px`,
    borderWidth: style.borderTopWidth,
    borderColor: style.borderTopColor,
  };
}

function createClone(src, frame, zIndex) {
  const clone = document.createElement("img");
  clone.src = src;
  clone.alt = "";
  clone.className = "photo-flight";
  Object.assign(clone.style, frame, { zIndex });
  document.body.append(clone);
  return clone;
}

function flyTo(clone, target) {
  const from = { ...pickFrame(clone.style) };
  target.style.visibility = "hidden";
  const animation = clone.animate([from, frameOf(target)], {
    duration: DURATION_MS,
    easing: "cubic-bezier(0.25, 1.15, 0.4, 1)",
    fill: "forwards",
  });
  const finish = () => {
    target.style.visibility = "";
    clone.remove();
  };
  animation.onfinish = finish;
  animation.oncancel = finish;
}

const pickFrame = ({ transform, width, height, borderRadius, borderWidth, borderColor }) => ({
  transform,
  width,
  height,
  borderRadius,
  borderWidth,
  borderColor,
});

export function cancelPhotoFlight() {
  if (!pending) return;
  clearTimeout(pending.timer);
  pending.clone.remove();
  pending = null;
}

/** Départ vers une autre page. Sans effet si le membre n'a pas de photo (image absente). */
export function startPhotoFlight(id, image) {
  cancelPhotoFlight();
  if (!image || prefersReducedMotion() || !image.animate) return;
  pending = {
    id: String(id),
    src: image.src,
    clone: createClone(image.src, frameOf(image), 45),
    timer: setTimeout(cancelPhotoFlight, MAX_WAIT_MS),
  };
}

/** Photo en route pour ce membre : à afficher en attendant le chargement de sa fiche. */
export const pendingPhoto = (id) => (pending && pending.id === String(id) ? pending.src : null);

/** Arrivée sur la nouvelle page. */
export function landPhotoFlight(id, target) {
  if (!pending) return;
  if (pending.id !== String(id) || !target) {
    cancelPhotoFlight();
    return;
  }
  const { clone, timer } = pending;
  clearTimeout(timer);
  pending = null;
  flyTo(clone, target);
}

/** Vol immédiat dans la même page : à préparer avant le changement, à lancer après. */
export function preparePhotoFlight(image) {
  if (!image || prefersReducedMotion() || !image.animate) return () => {};
  const { src } = image;
  const frame = frameOf(image);
  return (target) => target && flyTo(createClone(src, frame, 70), target);
}
