// Effet loupe du verre : l'image derrière l'élément se courbe près de ses bords.
// Repose sur un filtre SVG dans backdrop-filter, que seuls les navigateurs Chromium (Chrome,
// Brave, Edge, Samsung Internet…) appliquent. Ailleurs, iPhone compris, le verre reste celui
// de .liquid-glass.

import { useLayoutEffect, useState } from "react";

const EDGE_PX = 24; // largeur de la zone courbée
const STRENGTH_PX = 60; // amplitude du filtre (déplacement maximal : la moitié)

export const isLensSupported = () =>
  /Chrome\//.test(navigator.userAgent) &&
  !window.matchMedia?.("(prefers-reduced-transparency: reduce)").matches &&
  !(navigator.deviceMemory < 4); // téléphones modestes : on garde un défilement fluide

/**
 * Carte de déplacement d'une pilule : rouge = décalage horizontal, vert = vertical,
 * 128 = aucun. Neutre au centre, elle pousse l'image vers l'intérieur près du bord.
 */
function drawLensMap(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(width, height);
  const radius = height / 2;
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const x = col + 0.5;
      const dx = x - Math.min(width - radius, Math.max(radius, x));
      const dy = row + 0.5 - radius;
      const distance = Math.hypot(dx, dy) || 1;
      const depth = Math.min(1, Math.max(0, 1 - (radius - distance) / EDGE_PX));
      const push = (depth * depth * 127) / distance;
      image.data.set([128 - dx * push, 128 - dy * push, 128, 255], (row * width + col) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/**
 * @param {object} ref - ref de l'élément en verre, arrondi en pilule (rounded-full)
 * @param {string} id  - identifiant du filtre, unique dans la page
 * @returns {{ style?: object, filter: JSX.Element|null }} style à poser sur l'élément, et
 *          filtre à rendre à côté ; sans effet si le navigateur ne gère pas la loupe.
 */
export default function useGlassLens(ref, id) {
  const [lens, setLens] = useState(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !isLensSupported() || typeof ResizeObserver === "undefined") return undefined;
    const update = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return;
      setLens((previous) => {
        if (previous?.width === width && previous?.height === height) return previous;
        const map = drawLensMap(width, height);
        return map ? { width, height, map } : null;
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  if (!lens) return { filter: null };

  const area = { x: 0, y: 0, width: lens.width, height: lens.height };
  return {
    style: { backdropFilter: `url(#${id})` },
    filter: (
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter
          id={id}
          {...area}
          filterUnits="userSpaceOnUse"
          primitiveUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feImage href={lens.map} {...area} preserveAspectRatio="none" result="map" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="soft" />
          <feDisplacementMap
            in="soft"
            in2="map"
            scale={STRENGTH_PX}
            xChannelSelector="R"
            yChannelSelector="G"
            result="bent"
          />
          <feColorMatrix in="bent" type="saturate" values="1.5" />
        </filter>
      </svg>
    ),
  };
}
