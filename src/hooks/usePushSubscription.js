// Abonnement de cet appareil aux notifications push (table push_subscriptions).
// Un abonnement par appareil : il sert au bilan de synchro (comité) et, s'il est
// réactivé, au rappel de fin d'entraînement.
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { supabase } from "../supabaseClient";

const VAPID_PUBLIC_KEY =
  process.env.REACT_APP_VAPID_PUBLIC_KEY ||
  "BFm-sjydQw6LfYtniSytrr9K7WU_WHzgWvj95tw7YWfchRokgQXjTwbETOWrlSJhXe9c5ohTr0Z_d4hm2JADVec";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) output[i] = rawData.charCodeAt(i);
  return output;
}

/** status : loading | unsupported | denied | inactive | active */
export default function usePushSubscription({ memberId, userId }) {
  const [status, setStatus] = useState("loading");
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !VAPID_PUBLIC_KEY) {
      setStatus("unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setStatus(sub ? "active" : "inactive");
    } catch {
      setStatus("inactive");
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const activate = async () => {
    if (!memberId || !userId) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      // Désinscrire toute subscription existante pour éviter les conflits
      const existing = await reg.pushManager.getSubscription();
      if (existing) await existing.unsubscribe();

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      const { endpoint, keys } = sub.toJSON();
      const { error } = await supabase
        .from("push_subscriptions")
        .upsert(
          { member_id: memberId, user_id: userId, endpoint, p256dh: keys.p256dh, auth: keys.auth },
          { onConflict: "endpoint" }
        );
      if (error) throw error;
      setStatus("active");
      toast.success("Notifications activées sur cet appareil.");
    } catch (err) {
      if (err.name === "AbortError") {
        toast.error(
          "Activation impossible. Sur Brave, activer « Use Google services for push messaging » dans brave://settings/privacy, ou utiliser l'appli mobile.",
          { autoClose: 8000 }
        );
      } else {
        console.error("Push activation:", err);
        toast.error("Activation des notifications impossible.");
      }
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("inactive");
      toast.info("Notifications désactivées sur cet appareil.");
    } catch (err) {
      console.error("Push deactivation:", err);
    } finally {
      setBusy(false);
    }
  };

  return { status, busy, activate, deactivate };
}
