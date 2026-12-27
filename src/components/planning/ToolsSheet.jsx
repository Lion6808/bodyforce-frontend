// ===================================================================
// Planning — feuille « Outils »
// -------------------------------------------------------------------
// État de la synchronisation Intratone (lancée depuis la page Planning),
// import d'un export Excel (admin), export Excel de la journée
// affichée, affichage des sorties (bouton poussoir).
// Feuille du bas sur mobile, fenêtre centrée sur grand écran.
// ===================================================================

import { useRef } from "react";
import * as XLSX from "xlsx";
import { Download, RefreshCw, Upload, X } from "lucide-react";
import GlassSheet from "../ui/GlassSheet";
import { toDateString } from "../../utils/dateUtils";
import { importPresencesFromExcel } from "./importPresences";
import { fmtDayLong, fmtRelative, fmtTime, fullName, passageKind, isInvalidPassage } from "./planningData";

const KIND_LABELS = {
  adherent: "Adhérent",
  comite: "Comité",
  maintenance: "Maintenance",
  inconnu: "Badge inconnu",
  exit: "Sortie",
};

function exportDay(day, passages) {
  const rows = [...passages].reverse().map((p) => {
    const kind = passageKind(p);
    return {
      Heure: fmtTime(p.ts),
      Nom: kind === "inconnu" || kind === "exit" ? "" : fullName(p),
      Badge: p.badge_id,
      Type: KIND_LABELS[kind] || kind,
      "Abonnement valide": kind === "adherent" ? (isInvalidPassage(p) ? "Non" : "Oui") : "",
    };
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Passages");
  XLSX.writeFile(wb, `passages_${toDateString(day)}.xlsx`);
}

export default function ToolsSheet({ open, onClose, isAdmin, day, passages, lastReceived, showExits, onToggleExits, onImported }) {
  const fileRef = useRef(null);

  const fresh = lastReceived && Date.now() - new Date(lastReceived).getTime() < 24 * 3600 * 1000;

  return (
    <GlassSheet open={open} onClose={onClose} label="Outils du planning">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Outils</h2>
          <button
            data-autofocus
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-gray-600 dark:text-gray-300 bg-white/50 hover:bg-white/80 dark:bg-white/10 dark:hover:bg-white/20"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Synchronisation */}
        <div className="rounded-2xl bg-white/50 dark:bg-white/5 p-3.5 flex items-center gap-2.5">
          <span
            className={
              fresh
                ? "w-10 h-10 rounded-2xl bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 flex items-center justify-center flex-shrink-0"
                : "w-10 h-10 rounded-2xl bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 flex items-center justify-center flex-shrink-0"
            }
          >
            <RefreshCw className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-gray-900 dark:text-white">Synchronisation Intratone</div>
            <div
              className={
                fresh
                  ? "text-sm font-semibold text-green-800 dark:text-green-300"
                  : "text-sm font-semibold text-orange-800 dark:text-orange-300"
              }
            >
              {lastReceived
                ? `Dernier passage reçu : ${fmtRelative(lastReceived).toLowerCase()}`
                : "Aucun passage reçu"}
            </div>
          </div>
        </div>

        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full text-left flex items-center gap-3 min-h-[60px] px-1 py-2 border-b border-gray-900/10 dark:border-white/10"
            >
              <span className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 flex items-center justify-center flex-shrink-0">
                <Upload className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-gray-900 dark:text-white">Importer des passages</span>
                <span className="block text-sm text-gray-700 dark:text-gray-300">Fichier Excel exporté d'Intratone</span>
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => importPresencesFromExcel(e, onImported)}
            />
          </>
        )}

        <button
          type="button"
          disabled={passages.length === 0}
          onClick={() => exportDay(day, passages)}
          className="w-full text-left flex items-center gap-3 min-h-[60px] px-1 py-2 border-b border-gray-900/10 dark:border-white/10 disabled:opacity-50"
        >
          <span className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 flex items-center justify-center flex-shrink-0">
            <Download className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold text-gray-900 dark:text-white">Exporter la journée</span>
            <span className="block text-sm text-gray-700 dark:text-gray-300">
              {fmtDayLong(day)} · passages en Excel
            </span>
          </span>
        </button>

        <div className="flex items-center gap-3 min-h-[60px] px-1 py-2">
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-gray-900 dark:text-white">Afficher les sorties</span>
            <span className="block text-sm text-gray-700 dark:text-gray-300">
              Appuis sur le bouton poussoir (non comptés)
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={showExits}
            aria-label="Afficher les sorties"
            onClick={onToggleExits}
            className={`flex-shrink-0 w-[52px] h-8 rounded-full p-[3px] flex transition-colors ${
              showExits ? "bg-red-600 justify-end" : "bg-gray-500/50 justify-start"
            }`}
          >
            <span className="w-[26px] h-[26px] rounded-full bg-white shadow" />
          </button>
        </div>
      </div>
    </GlassSheet>
  );
}
