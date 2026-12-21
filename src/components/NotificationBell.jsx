// 📄 src/components/NotificationBell.jsx
import React from "react";
import { FaBell } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function NotificationBell({ unread = 0 }) {
  const { user, userMemberData: member } = useAuth();
  const navigate = useNavigate();

  if (!user || !member?.id) return null;

  return (
    <button
      onClick={() => navigate("/messages")}
      className="relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition"
      aria-label="Messages"
      title="Messages"
      type="button"
    >
      <FaBell className="w-6 h-6 text-gray-700 dark:text-gray-200" />
      {unread > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 text-xs rounded-full bg-red-600 text-white flex items-center justify-center">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}
