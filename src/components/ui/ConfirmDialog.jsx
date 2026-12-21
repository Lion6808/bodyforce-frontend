// Fenêtre de confirmation commune (suppressions) : toujours nommer ce qui va être supprimé

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { FaTrash, FaTimes } from "react-icons/fa";

/**
 * Generic confirmation dialog for destructive actions (delete photo, file, etc.).
 *
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Function} props.onConfirm
 * @param {Function} props.onCancel
 * @param {string} props.title
 * @param {string} props.message
 * @param {"danger"|"warning"} [props.type="danger"]
 */
export function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  title,
  message,
  type = "danger",
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  // Portail : la page est animée (transform), un "fixed" y serait calé sur la page et non sur l'écran
  return createPortal(
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div role="alertdialog" aria-modal="true" aria-label={title} className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full">
        <div className="p-6">
          {/* Icon and title */}
          <div className="flex items-center gap-4 mb-4">
            <div
              className={`p-3 rounded-full ${
                type === "danger"
                  ? "bg-red-100 dark:bg-red-900/30"
                  : "bg-orange-100 dark:bg-orange-900/30"
              }`}
            >
              {type === "danger" ? (
                <FaTrash className="w-6 h-6 text-red-600 dark:text-red-400" />
              ) : (
                <FaTimes className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {title}
              </h3>
            </div>
          </div>

          <p className="text-gray-600 dark:text-gray-300 mb-6 whitespace-pre-line break-words">{message}</p>

          {/* Action buttons */}
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              autoFocus
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`px-4 py-2 text-white rounded-lg transition-colors ${
                type === "danger"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-orange-600 hover:bg-orange-700"
              }`}
            >
              {type === "danger" ? "Supprimer" : "Confirmer"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
