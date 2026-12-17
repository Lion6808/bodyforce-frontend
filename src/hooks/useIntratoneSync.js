// Lancement manuel de la synchro Intratone (admins), partagé par le Planning et l'accueil.
import { useState } from "react";
import { toast } from "react-toastify";
import { fmtTime, requestIntratoneSync } from "../components/planning/planningData";
import { useSyncStatus } from "../contexts/SyncStatusContext";

export default function useIntratoneSync() {
  const [syncing, setSyncing] = useState(false);
  const { running } = useSyncStatus();

  const launchSync = async () => {
    setSyncing(true);
    try {
      const res = await requestIntratoneSync();
      if (res.ok) toast.success("Synchronisation lancée : le bilan s'affichera à la fin, dans 8 à 9 minutes.");
      else if (res.reason === "delay") toast.info(`Déjà lancée récemment. Prochaine possible à ${fmtTime(res.nextAt)}.`);
      else if (res.reason === "config") toast.error("Synchronisation à la demande pas encore configurée.");
      else toast.error("Render n'a pas confirmé le lancement de la synchronisation.");
    } catch (e) {
      toast.error(`Synchronisation impossible : ${e.message}`);
    } finally {
      setSyncing(false);
    }
  };

  return { syncing, running, launchSync };
}
