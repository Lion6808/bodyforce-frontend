// État de la synchro Intratone partagé dans l'appli (admins) : alimenté par App.js
// à partir de la ligne intratone_sync suivie en realtime.
import { createContext, useContext } from "react";
import { format, isSameDay, subDays } from "date-fns";

const RUN_MAX_MS = 15 * 60 * 1000;
const START_MAX_MS = 3 * 60 * 1000;

/**
 * Synchro en cours : run démarré et pas fini (moins de 15 minutes), ou lancement
 * demandé par un admin que Render n'a pas encore démarré (moins de 3 minutes).
 */
export function isSyncRunning(s, now = Date.now()) {
  if (!s) return false;
  const started = s.run_started_at ? new Date(s.run_started_at).getTime() : 0;
  const requested = s.last_requested_at ? new Date(s.last_requested_at).getTime() : 0;
  if (started && !s.run_finished_at && now - started < RUN_MAX_MS) return true;
  return requested > started && now - requested < START_MAX_MS;
}

/**
 * « Dernière synchro : aujourd'hui 14:52 par Lionel S., 2 passages ».
 * requester : nom du compte qui a cliqué (run manuel), null sinon.
 */
export function lastSyncLabel(s, requester, now = new Date()) {
  if (!s || !s.run_finished_at) return null;
  const d = new Date(s.run_finished_at);
  const time = format(d, "HH:mm");
  const when = isSameDay(d, now)
    ? `aujourd'hui ${time}`
    : isSameDay(d, subDays(now, 1))
      ? `hier ${time}`
      : `le ${format(d, "dd/MM")} ${time}`;
  const parts = [s.run_manual && requester ? `${when} par ${requester}` : when];
  if (!s.run_manual) parts.push("automatique");
  else if (!requester) parts.push("manuelle");
  if (s.run_ok === false) parts.push("échouée");
  else if (s.run_passages) parts.push(`${s.run_passages} passage${s.run_passages > 1 ? "s" : ""}`);
  else parts.push("aucun passage");
  return `Dernière synchro : ${parts.join(", ")}`;
}

export const SyncStatusContext = createContext({ running: false, last: null, requester: null });

export const useSyncStatus = () => useContext(SyncStatusContext);
