// Nombre de messages non lus du membre connecté, tenu à jour en realtime.
// Appelé une seule fois (App.js), puis transmis à la cloche mobile et au menu PC.
import { useEffect, useState } from "react";
import { countUnread, subscribeInbox } from "../services/messagesService";

export default function useUnreadMessages(memberId) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    setUnread(0);
    if (!memberId) return undefined;
    let alive = true;
    const refresh = async () => {
      try {
        const n = await countUnread(memberId);
        if (alive) setUnread(n || 0);
      } catch (e) {
        console.error("Erreur comptage des messages non lus:", e);
      }
    };
    refresh();
    const sub = subscribeInbox(memberId, refresh);
    return () => {
      alive = false;
      sub.unsubscribe();
    };
  }, [memberId]);

  return unread;
}
