// Fenêtre d'installation PWA et toast PWA — extrait de App.js

import { FaTimes, FaDownload, FaCheck, FaTimes as FaTimesIcon } from "react-icons/fa";
import GlassSheet, { SHEET_BUTTON } from "../ui/GlassSheet";

/** Fenêtre d'invitation à installer la PWA */
export function InstallPrompt({ show, onInstall, onDismiss }) {
  return (
    <GlassSheet open={Boolean(show)} onClose={onDismiss} label="Installer Body Force">
      <div className="flex items-center gap-4 mb-3">
        <img
          src="/images/logo.png"
          alt=""
          className="w-12 h-12 flex-shrink-0 rounded-xl object-contain"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Installer Body Force</h3>
      </div>
      <p className="text-gray-700 dark:text-gray-200 mb-5">
        Accédez rapidement à l'application depuis votre écran d'accueil
      </p>
      <div className="flex gap-3">
        <button type="button" onClick={onDismiss} className={SHEET_BUTTON.neutral}>
          Plus tard
        </button>
        <button type="button" onClick={onInstall} className={SHEET_BUTTON.danger}>
          Installer
        </button>
      </div>
    </GlassSheet>
  );
}

/** Toast de feedback PWA (install success, etc.) */
export function PWAToast({ toast, onClose }) {
  if (!toast) return null;

  const bgColor = toast.type === "success" ? "bg-green-500" : "bg-blue-500";

  return (
    <div
      className={`fixed top-4 right-4 ${bgColor} text-white px-6 py-4 rounded-lg shadow-lg z-50 animate-slide-down flex items-center gap-3`}
    >
      {toast.type === "success" ? <FaCheck /> : <FaDownload />}
      <span>{toast.message}</span>
      <button
        onClick={onClose}
        className="ml-2 hover:bg-white/20 rounded p-1 transition-colors"
        aria-label="Fermer"
      >
        <FaTimesIcon />
      </button>
    </div>
  );
}
