// ===================================================================
// Briques UI communes BodyForce
// -------------------------------------------------------------------
// Card        : conteneur blanc arrondi (rounded-3xl) avec titre optionnel
// MetricTile  : tuile horizontale icône + libellé + valeur (cliquable ou non)
// StatBox     : tuile verticale centrée icône / valeur / libellé
// Pill        : petite étiquette arrondie (statut)
// Skeleton    : bloc de chargement animé
// EmptyState  : message « aucune donnée »
// AccessTag   : passage accepté (coche verte) ou refusé (étiquette rouge) par le lecteur
// SyncButton  : bouton bleu plein « Synchroniser » (accueil et Planning),
//               « Synchronisation en cours » quand un run tourne
// SyncLastRun : ligne « Dernière synchro : quand, par qui, résultat » (admins)
// PushBell    : cloche d'abonnement de l'appareil aux notifications push
//
// Design repris à l'identique des pages existantes (voir tones.js).
// Les tuiles cliquables sont accessibles au clavier (Entrée / Espace).
// ===================================================================

import { Bell, BellOff, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { keyboardClickable } from "../../utils/a11y";
import { lastSyncLabel, useSyncStatus } from "../../contexts/SyncStatusContext";
import { getTone } from "./tones";
import CountUp from "./CountUp";

const cx = (...classes) => classes.filter(Boolean).join(" ");

/** Props d'interaction : cliquable au clavier seulement si onClick est fourni. */
const interactive = (onClick) => (onClick ? keyboardClickable(onClick) : {});

// -------------------------------------------------------------------
// Card
// -------------------------------------------------------------------
export function Card({ title, children, className = "" }) {
  return (
    <div
      className={cx(
        "bg-white dark:bg-gray-800 rounded-3xl shadow-lg border border-gray-100 dark:border-gray-700 p-6",
        className
      )}
    >
      {title && (
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{title}</h2>
      )}
      {children}
    </div>
  );
}

// -------------------------------------------------------------------
// MetricTile
// variant "soft"  : fond coloré, à l'intérieur d'une Card (Actifs / Expirés)
// variant "plain" : carte blanche autonome (filtres Badges récents, Comité…)
// -------------------------------------------------------------------
export function MetricTile({
  icon: Icon,
  label,
  value,
  tone = "gray",
  variant = "soft",
  active = false,
  onClick,
  className = "",
}) {
  const t = getTone(tone);
  const base =
    variant === "plain"
      ? cx(
          "rounded-3xl p-4 flex items-center gap-3",
          active
            ? t.active
            : cx("bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700", onClick && t.plainHover)
        )
      : cx("rounded-2xl p-4 flex items-center gap-3", active ? t.active : cx(t.soft, onClick && t.softHover));

  return (
    <div
      className={cx(base, onClick && "cursor-pointer transition-all duration-200", className)}
      {...interactive(onClick)}
      aria-pressed={onClick ? active : undefined}
    >
      <div className={cx("p-2 rounded-xl", t.iconBg)}>
        {Icon && <Icon className={t.text} size={18} />}
      </div>
      <div>
        <p className={cx("text-xs font-medium", t.text)}>{label}</p>
        <p className="text-xl font-bold text-gray-900 dark:text-white"><CountUp value={value} /></p>
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// StatBox — tuile verticale (Hommes / Femmes / Étudiants…)
// -------------------------------------------------------------------
export function StatBox({
  icon: Icon,
  label,
  value,
  subtitle,
  tone = "gray",
  active = false,
  onClick,
  className = "",
}) {
  const t = getTone(tone);
  return (
    <div
      className={cx(
        "rounded-2xl p-4 text-center",
        active ? t.active : cx(t.soft, onClick && t.softHover),
        onClick && "cursor-pointer transition-all duration-200",
        className
      )}
      {...interactive(onClick)}
      aria-pressed={onClick ? active : undefined}
    >
      <div
        className={cx("mx-auto w-10 h-10 rounded-xl flex items-center justify-center mb-2", t.iconBg)}
      >
        {Icon && <Icon className={t.text} size={18} />}
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white"><CountUp value={value} /></p>
      <p className={cx("text-xs font-medium mt-1", t.text)}>{label}</p>
      {subtitle && (
        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Pill — étiquette de statut
// -------------------------------------------------------------------
const PILL_TONES = {
  green: "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300",
  red: "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300",
  blue: "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300",
  orange: "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300",
  purple: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
  gray: "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300",
};

export function Pill({ tone = "gray", children, className = "" }) {
  return (
    <span
      className={cx(
        "px-2 py-1 rounded-full text-xs font-medium",
        PILL_TONES[tone] || PILL_TONES.gray,
        className
      )}
    >
      {children}
    </span>
  );
}

// -------------------------------------------------------------------
// Skeleton & EmptyState
// -------------------------------------------------------------------
export function Skeleton({ className = "" }) {
  return <div className={cx("bg-gray-200 dark:bg-gray-700 animate-pulse rounded", className)} />;
}

export function EmptyState({ icon: Icon, title = "Aucune donnée", children, className = "" }) {
  return (
    <div className={cx("text-center py-8 text-gray-500 dark:text-gray-400", className)}>
      {Icon && <Icon className="text-4xl mx-auto mb-2 opacity-50" />}
      <p className="font-medium">{title}</p>
      {children && <div className="text-sm mt-1">{children}</div>}
    </div>
  );
}

// -------------------------------------------------------------------
// AccessTag — résultat du lecteur de badge (presences.accepte)
// Accepté : coche verte discrète ; refusé : étiquette rouge « Refusé ».
// -------------------------------------------------------------------
export function AccessTag({ refused = false, className = "" }) {
  if (!refused) {
    return (
      <span
        className={cx("flex-shrink-0 inline-flex text-green-600 dark:text-green-400", className)}
        title="Accès accepté par le lecteur"
      >
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Accepté</span>
      </span>
    );
  }
  return (
    <span
      className={cx(
        "flex-shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
        className
      )}
    >
      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
      Refusé
    </span>
  );
}

// -------------------------------------------------------------------
// SyncButton — lancement de la synchro Intratone (ou rechargement)
// -------------------------------------------------------------------
export function SyncButton({ onClick, busy = false, disabled = false, running = false, label = "Synchroniser", className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || running}
      aria-live="polite"
      className={cx(
        "flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold",
        "bg-blue-600 text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 active:scale-95 transition",
        "disabled:opacity-60 disabled:active:scale-100",
        className
      )}
    >
      <RefreshCw className={cx("w-4 h-4", (busy || running) && "animate-spin")} aria-hidden="true" />
      {running ? "Synchronisation en cours" : label}
    </button>
  );
}

// -------------------------------------------------------------------
// SyncLastRun — dernière synchro terminée (état partagé par App.js, admins
// seulement : rien ne s'affiche pour les autres)
// -------------------------------------------------------------------
export function SyncLastRun({ className = "" }) {
  const { last, requester } = useSyncStatus();
  const label = lastSyncLabel(last, requester);
  if (!label) return null;
  return <p className={cx("text-xs text-gray-500 dark:text-gray-400", className)}>{label}</p>;
}

// -------------------------------------------------------------------
// PushBell — notifications push sur cet appareil (usePushSubscription)
// Masquée si le navigateur ne sait pas les recevoir (iPhone : appli ajoutée
// à l'écran d'accueil nécessaire).
// -------------------------------------------------------------------
export function PushBell({ status, busy = false, onActivate, onDeactivate, what = "les notifications", className = "" }) {
  if (status === "loading" || status === "unsupported") return null;
  const active = status === "active";
  const denied = status === "denied";
  const title = denied
    ? "Notifications bloquées dans les réglages du navigateur ou du téléphone"
    : active
      ? `Désactiver ${what} sur cet appareil`
      : `Activer ${what} sur cet appareil`;
  const Icon = denied ? BellOff : Bell;
  return (
    <button
      type="button"
      onClick={active ? onDeactivate : onActivate}
      disabled={busy || denied}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={cx(
        "flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-colors disabled:opacity-50",
        active
          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400"
          : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-400",
        className
      )}
    >
      <Icon className={cx("w-4 h-4", active && "fill-current")} aria-hidden="true" />
    </button>
  );
}
