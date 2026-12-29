// Pastille en verre liquide d'un sélecteur ou d'une barre d'onglets : une loupe (vaso) qui
// s'étire vers sa cible puis rebondit. Avec « swell », elle gonfle pendant le trajet et
// reprend sa taille à l'arrivée.
// Les libellés passent dessous : la loupe les courbe en glissant, et l'onglet actif reste net
// au centre, où le verre est plat. La barre elle-même ne doit pas porter de
// backdrop-filter : la loupe ne verrait plus ce qu'il y a derrière.

import { useLayoutEffect, useRef } from "react";
import { isLensSupported } from "../layout/useGlassLens";

const TENSION = 300;
const FRICTION = 17; // sous-amorti : la pastille dépasse sa cible avant de se poser
const STRETCH = 0.35; // allongement par pixel restant à parcourir
const MAX_STRETCH = 36;
const TRAVEL_PX = 24; // en dessous, un simple ajustement (nom qui se déplie) : pas de gonflement

/**
 * @param {object} props
 * @param {number} props.left        - position de l'onglet actif dans la barre
 * @param {number} props.width       - largeur de l'onglet actif
 * @param {number} props.trackWidth  - largeur de la barre
 * @param {number} props.trackHeight - hauteur de la barre
 * @param {number} [props.over]      - dépassement à gauche et à droite de l'onglet
 * @param {number} [props.cross]     - dépassement au-dessus et au-dessous de la barre
 * @param {number} [props.swell]     - gonflement de chaque côté pendant un déplacement
 * @param {boolean} [props.held]     - tenue par le doigt : reste gonflée même immobile
 */
export default function LiquidPill({ left, width, trackWidth, trackHeight, over = 6, cross = 6, swell = 0, held = false }) {
  const ref = useRef(null);
  const moveRef = useRef(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const state = { x: 0, w: 0, vx: 0, vw: 0, lift: 0, vl: 0, goal: null, frame: 0, last: 0, glass: null };

    const draw = () => {
      const { goal, x, w } = state;
      const rest = goal.x - x;
      const room = rest < 0 ? x - goal.min : goal.max - (x + w);
      const stretch = Math.max(0, Math.min(MAX_STRETCH, Math.abs(rest) * STRETCH, room));
      const squash = Math.min(6, stretch * 0.2);
      const grow = state.lift * goal.swell;
      const height = goal.height - squash + grow * 2;
      element.style.width = `${w + stretch + grow * 2}px`;
      element.style.height = `${height}px`;
      element.style.transform = `translate(${x - (rest < 0 ? stretch : 0) - grow}px, ${goal.y + squash / 2 - grow}px)`;
      state.glass?.update({ refraction: 1.4 + stretch * 0.04, radius: height / 2 });
    };

    const step = (now) => {
      const { goal } = state;
      const dt = Math.min(0.032, (now - state.last) / 1000) / 4;
      state.last = now;
      const lifted = goal.swell > 0 && (goal.held || Math.abs(goal.x - state.x) > TRAVEL_PX) ? 1 : 0;
      for (let i = 0; i < 4; i++) {
        state.vx += ((goal.x - state.x) * TENSION - state.vx * FRICTION) * dt;
        state.x += state.vx * dt;
        state.vw += ((goal.w - state.w) * TENSION - state.vw * FRICTION) * dt;
        state.w += state.vw * dt;
        state.vl += ((lifted - state.lift) * TENSION - state.vl * FRICTION) * dt;
        state.lift += state.vl * dt;
      }
      const settled =
        Math.abs(goal.x - state.x) + Math.abs(goal.w - state.w) < 0.1 &&
        Math.abs(state.vx) + Math.abs(state.vw) < 2 &&
        Math.abs(lifted - state.lift) < 0.01 &&
        Math.abs(state.vl) < 0.1;
      if (settled) Object.assign(state, { x: goal.x, w: goal.w, vx: 0, vw: 0, lift: lifted, vl: 0 });
      draw();
      state.frame = settled ? 0 : requestAnimationFrame(step);
    };

    moveRef.current = (goal) => {
      const first = !state.goal;
      state.goal = goal;
      if (first || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        Object.assign(state, { x: goal.x, w: goal.w, vx: 0, vw: 0, lift: 0, vl: 0 });
        draw();
      } else if (!state.frame) {
        state.last = performance.now();
        state.frame = requestAnimationFrame(step);
      }
    };

    let unmounted = false;
    // Loupe réservée à Chromium : sur Safari, vaso déforme une copie de la barre qui prend du
    // retard et montre le nom de l'onglet précédent. Sans loupe, la pastille est une surface
    // claire placée sous les libellés (.liquid-pill).
    const loading = isLensSupported() ? import("vaso/core") : Promise.resolve(null);
    loading
      .then((vaso) => {
        if (unmounted || !vaso) return;
        const { createGlass } = vaso;
        state.glass = createGlass(element, {
          refraction: 1.4,
          frost: 0.1,
          dispersion: 0.5,
          specular: 0.5,
          radius: element.offsetHeight / 2,
        });
        element.classList.add("is-glass");
      })
      .catch(() => {});

    return () => {
      unmounted = true;
      cancelAnimationFrame(state.frame);
      state.glass?.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    moveRef.current({
      x: left - over,
      w: width + over * 2,
      y: -cross,
      height: trackHeight + cross * 2,
      min: -over,
      max: trackWidth + over,
      swell,
      held,
    });
  }, [left, width, trackWidth, trackHeight, over, cross, swell, held]);

  return <div ref={ref} aria-hidden="true" className="liquid-pill" />;
}
