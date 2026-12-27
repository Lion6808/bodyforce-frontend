// Fenêtre en verre commune (confirmations, outils, installation, diffusion…)
// Mobile et tablette : feuille qui monte du bas et se ferme en la tirant vers le bas.
// Grand écran : fenêtre centrée. Tirer, toucher à côté ou Échap = onClose (jamais une validation).

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { prefersReducedMotion } from "../../utils/motion";

const SPRING = "cubic-bezier(0.25, 1.25, 0.4, 1)";
const DRAG_START_PX = 8;
const CLOSE_DISTANCE_PX = 110;
const FLICK_DISTANCE_PX = 30;
const FLICK_SPEED = 0.4; // px/ms

const isLargeScreen = () => Boolean(window.matchMedia?.("(min-width: 1024px)").matches);

/**
 * @param {Object} props
 * @param {boolean} props.open
 * @param {Function} props.onClose
 * @param {string} props.label nom lu par les lecteurs d'écran
 * @param {string} [props.role="dialog"]
 * @param {string} [props.maxWidth="max-w-md"]
 */
export default function GlassSheet({ open, onClose, label, role = "dialog", maxWidth = "max-w-md", children }) {
  const [closing, setClosing] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    setClosing(!open);
  }

  // Pendant la fermeture, on garde le dernier contenu : la page a souvent déjà vidé le sien
  const contentRef = useRef(null);
  if (open) contentRef.current = { label, role, maxWidth, children };

  if (!open && !closing) return null;
  return createPortal(
    <Sheet open={open} onClose={onClose} onClosed={() => setClosing(false)} {...contentRef.current} />,
    document.body
  );
}

function Sheet({ open, onClose, onClosed, label, role, maxWidth, children }) {
  const areaRef = useRef(null);
  const veilRef = useRef(null);
  const panelRef = useRef(null);
  const scrollRef = useRef(null);
  const offsetRef = useRef(0);
  const gestureRef = useRef(null);
  const skipClickRef = useRef(false);
  const callbacksRef = useRef({});
  callbacksRef.current = { onClose, onClosed };

  const veilAt = (y) => Math.max(0, 1 - Math.max(0, y) / panelRef.current.offsetHeight);

  const stopAnimations = () =>
    [panelRef.current, veilRef.current].forEach((el) => el.getAnimations?.().forEach((a) => a.cancel()));

  const place = (y) => {
    offsetRef.current = y;
    panelRef.current.style.transform = y ? `translateY(${y}px)` : "";
    veilRef.current.style.opacity = veilAt(y);
  };

  /** Pose l'état final puis anime depuis le départ : rien ne « saute » à la fin de l'animation. */
  const slide = (from, to, options, onEnd) => {
    stopAnimations();
    place(to);
    if (prefersReducedMotion() || !panelRef.current.animate) return onEnd?.();
    veilRef.current.animate([{ opacity: veilAt(from) }, { opacity: veilAt(to) }], { duration: options.duration });
    panelRef.current.animate(
      [{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }],
      options
    ).onfinish = () => onEnd?.();
    return undefined;
  };

  const fade = (visible, onEnd) => {
    stopAnimations();
    const states = [
      { opacity: 0, transform: "scale(0.95)" },
      { opacity: 1, transform: "none" },
    ];
    const [from, to] = visible ? states : [...states].reverse();
    panelRef.current.style.opacity = to.opacity;
    panelRef.current.style.transform = "";
    veilRef.current.style.opacity = to.opacity;
    if (prefersReducedMotion() || !panelRef.current.animate) return onEnd?.();
    const options = { duration: visible ? 200 : 140, easing: "ease-out" };
    veilRef.current.animate([{ opacity: from.opacity }, { opacity: to.opacity }], options);
    panelRef.current.animate([from, to], options).onfinish = () => onEnd?.();
    return undefined;
  };

  // Entrée et sortie
  useLayoutEffect(() => {
    const large = isLargeScreen();
    const hidden = panelRef.current.offsetHeight + 40;
    gestureRef.current = null;
    if (open) {
      if (large) fade(true);
      else slide(hidden, 0, { duration: 480, easing: SPRING });
    } else {
      const end = () => callbacksRef.current.onClosed();
      if (large) fade(false, end);
      else slide(offsetRef.current, hidden, { duration: 240, easing: "cubic-bezier(0.4, 0, 1, 1)" }, end);
    }
  }, [open]);

  // Clavier : Échap ferme ; le focus entre dans la fenêtre puis revient d'où il venait
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const panel = panelRef.current;
    (panel.querySelector("[data-autofocus]") || panel).focus({ preventScroll: true });
    const onKey = (e) => e.key === "Escape" && callbacksRef.current.onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (previous?.isConnected && !panel.contains(previous)) previous.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Clavier virtuel ouvert : la fenêtre reste dans la partie visible de l'écran
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const fit = () => {
      const keyboard = viewport.scale <= 1.01 && window.innerHeight - viewport.height > 120;
      areaRef.current.style.top = keyboard ? `${viewport.offsetTop}px` : "";
      areaRef.current.style.height = keyboard ? `${viewport.height}px` : "";
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, []);

  // Contenu plus haut que l'écran : le doigt le fait défiler, et la poignée sert à fermer
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!window.ResizeObserver) return undefined;
    const observer = new ResizeObserver(() => {
      scroller.style.touchAction = scroller.scrollHeight > scroller.clientHeight + 1 ? "pan-y" : "none";
    });
    observer.observe(scroller);
    observer.observe(scroller.firstElementChild);
    return () => observer.disconnect();
  }, []);

  const onPointerDown = (e) => {
    if (!open || !e.isPrimary || e.button !== 0 || isLargeScreen()) return;
    if (e.target.closest("input, textarea, select, [data-sheet-scroll]")) return;
    const scroller = scrollRef.current;
    if (scroller.contains(e.target) && scroller.scrollHeight > scroller.clientHeight + 1) return;
    gestureRef.current = { id: e.pointerId, startY: e.clientY, startTime: e.timeStamp, dragging: false };
  };

  const onPointerMove = (e) => {
    const gesture = gestureRef.current;
    if (gesture?.id !== e.pointerId) return;
    const delta = e.clientY - gesture.startY;
    if (!gesture.dragging) {
      if (Math.abs(delta) < DRAG_START_PX) return;
      gesture.dragging = true;
      stopAnimations();
      panelRef.current.setPointerCapture(e.pointerId);
    }
    place(delta > 0 ? delta : delta / 6); // vers le haut : résiste
  };

  const onPointerEnd = (e) => {
    const gesture = gestureRef.current;
    if (gesture?.id !== e.pointerId) return;
    gestureRef.current = null;
    if (!gesture.dragging) return;
    // Le relâchement ne doit pas compter comme un appui sur un bouton
    skipClickRef.current = true;
    setTimeout(() => {
      skipClickRef.current = false;
    }, 50);
    const delta = e.clientY - gesture.startY;
    const speed = delta / Math.max(1, e.timeStamp - gesture.startTime);
    const dismissed =
      e.type === "pointerup" && (delta > CLOSE_DISTANCE_PX || (delta > FLICK_DISTANCE_PX && speed > FLICK_SPEED));
    if (dismissed) onClose();
    else slide(offsetRef.current, 0, { duration: 380, easing: SPRING });
  };

  const onClickCapture = (e) => {
    if (!skipClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    // Les clics ne remontent pas à la page qui a ouvert la fenêtre (portail React)
    <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} onClick={(e) => e.stopPropagation()}>
      <div ref={veilRef} aria-hidden="true" onClick={onClose} className="absolute inset-0 touch-none bg-black/30 dark:bg-black/50" />
      <div
        ref={areaRef}
        className="absolute inset-x-0 top-0 h-full flex items-end lg:items-center justify-center px-3 pt-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pointer-events-none"
      >
        <section
          ref={panelRef}
          role={role}
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={onClickCapture}
          className={`liquid-glass liquid-glass-menu w-full ${maxWidth} max-h-full flex flex-col rounded-[2rem] outline-none touch-none lg:touch-auto ${
            open ? "pointer-events-auto" : ""
          }`}
        >
          <span aria-hidden="true" className="block flex-shrink-0 mx-auto mt-3 w-10 h-1.5 rounded-full bg-gray-500/40 lg:hidden" />
          <div ref={scrollRef} className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-5 lg:pt-6">
            <div>{children}</div>
          </div>
        </section>
      </div>
    </div>
  );
}

const BUTTON =
  "flex-1 min-h-[48px] px-4 py-2 rounded-2xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

/** Boutons des fenêtres en verre */
export const SHEET_BUTTON = {
  neutral: `${BUTTON} bg-white/60 hover:bg-white/80 text-gray-900 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white`,
  danger: `${BUTTON} bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/25`,
  warning: `${BUTTON} bg-orange-700 hover:bg-orange-800 text-white shadow-lg shadow-orange-700/25`,
  info: `${BUTTON} bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/25`,
};
