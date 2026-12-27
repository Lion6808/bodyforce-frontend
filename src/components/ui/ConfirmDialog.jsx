// Fenêtre de confirmation commune : toujours nommer ce qui va être supprimé ou modifié

import { FaQuestion, FaTimes, FaTrash } from "react-icons/fa";
import GlassSheet, { SHEET_BUTTON } from "./GlassSheet";

const TYPES = {
  danger: {
    Icon: FaTrash,
    tone: "bg-red-500/15 text-red-700 dark:text-red-300",
    confirmLabel: "Supprimer",
  },
  warning: {
    Icon: FaTimes,
    tone: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
    confirmLabel: "Confirmer",
  },
  info: {
    Icon: FaQuestion,
    tone: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    confirmLabel: "Confirmer",
  },
};

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {Function} props.onConfirm
 * @param {Function} props.onCancel aussi appelé en tirant la fenêtre ou en touchant à côté
 * @param {string} props.title
 * @param {string} props.message
 * @param {"danger"|"warning"|"info"} [props.type="danger"]
 * @param {string} [props.confirmLabel]
 * @param {string} [props.cancelLabel="Annuler"]
 */
export function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  title,
  message,
  type = "danger",
  confirmLabel,
  cancelLabel = "Annuler",
}) {
  const { Icon, tone, confirmLabel: defaultLabel } = TYPES[type];

  return (
    <GlassSheet open={isOpen} onClose={onCancel} label={title} role="alertdialog">
      <div className="flex items-center gap-4 mb-3">
        <span className={`w-12 h-12 flex-shrink-0 rounded-full flex items-center justify-center ${tone}`}>
          <Icon className="w-5 h-5" />
        </span>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
      </div>

      <p className="text-gray-700 dark:text-gray-200 mb-5 whitespace-pre-line break-words">{message}</p>

      <div className="flex gap-3">
        <button type="button" data-autofocus onClick={onCancel} className={SHEET_BUTTON.neutral}>
          {cancelLabel}
        </button>
        <button type="button" onClick={onConfirm} className={SHEET_BUTTON[type]}>
          {confirmLabel || defaultLabel}
        </button>
      </div>
    </GlassSheet>
  );
}
