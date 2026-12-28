// ===================================================================
// MembersStatsWidget — widget « Membres » de la page d'accueil
// -------------------------------------------------------------------
// Regroupe dans une seule carte la synthèse des adhérents actifs
// (ActiveMembersSummary) et le total (MembersOverview), avec un
// sélecteur Actifs / Total. Actifs est affiché par défaut.
// La page Membres garde les deux blocs séparés (tuiles = filtres).
// ===================================================================

import { useLayoutEffect, useRef, useState } from "react";
import { Card } from "./ui";
import LiquidPill from "./ui/LiquidPill";
import ActiveMembersSummary from "./ActiveMembersSummary";
import MembersOverview from "./MembersOverview";

const cx = (...classes) => classes.filter(Boolean).join(" ");

const VIEWS = [
  ["actifs", "Actifs"],
  ["total", "Total"],
];

/**
 * @param {object} props
 * @param {object} props.stats    - { total, actifs, expires, hommes, femmes, etudiants }
 * @param {object} [props.synthese] - synthèse des adhérents actifs (get_statistics)
 * @param {string} [props.className]
 */
export default function MembersStatsWidget({
  stats,
  synthese,
  className = "",
}) {
  const [view, setView] = useState("actifs");
  // Sans synthèse (ancienne RPC), seul le total est disponible
  const current = synthese ? view : "total";

  const trackRef = useRef(null);
  const [track, setTrack] = useState(null);
  const hasSwitch = Boolean(synthese);
  useLayoutEffect(() => {
    const element = trackRef.current;
    if (!element) return undefined;
    const measure = () => setTrack({ width: element.offsetWidth, height: element.offsetHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasSwitch]);

  return (
    <Card className={className}>
      {synthese && (
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Membres
          </h2>
          <div
            ref={trackRef}
            role="group"
            aria-label="Affichage des membres"
            className="relative isolate grid grid-cols-2 bg-gray-200/80 dark:bg-gray-700 rounded-full flex-1 min-w-0 max-w-[14rem]"
          >
            {track && (
              <LiquidPill
                left={current === "total" ? track.width / 2 : 0}
                width={track.width / 2}
                trackWidth={track.width}
                trackHeight={track.height}
                over={4}
                cross={4}
              />
            )}
            {VIEWS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={current === id}
                onClick={() => setView(id)}
                className={cx(
                  "h-9 rounded-full text-sm transition-colors duration-300",
                  current === id
                    ? "font-semibold text-red-700 dark:text-red-300"
                    : "font-medium text-gray-600 dark:text-gray-300",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {current === "actifs" ? (
        <ActiveMembersSummary {...synthese} bare />
      ) : (
        <MembersOverview stats={stats} bare />
      )}
    </Card>
  );
}
