// Petits composants de la fiche membre (badge de statut) — extraits de MemberFormPage

import { FaGraduationCap, FaTimes } from "react-icons/fa";

/**
 * Inline badge showing subscription expiry and/or student status.
 */
export function StatusBadge({ isExpired, isStudent }) {
  return (
    <div className="flex gap-2">
      {isExpired && (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-300">
          <FaTimes className="w-3 h-3 mr-1" />
          Expire
        </span>
      )}
      {isStudent && (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300">
          <FaGraduationCap className="w-3 h-3 mr-1" />
          Etudiant
        </span>
      )}
    </div>
  );
}
