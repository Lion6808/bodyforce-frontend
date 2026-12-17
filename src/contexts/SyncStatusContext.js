// État de la synchro Intratone partagé dans l'appli (admins) : alimenté par App.js
// à partir de la ligne intratone_sync suivie en realtime.
import { createContext, useContext } from "react";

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

export const SyncStatusContext = createContext({ running: false });

export const useSyncStatus = () => useContext(SyncStatusContext);
