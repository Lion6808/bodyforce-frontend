// Navigation de l'application : barre du bas (mobile), barre latérale (desktop), menu mobile — extrait de App.js

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  FaHome,
  FaUser,
  FaUserFriends,
  FaUsersCog,
  FaUserPlus,
  FaChartBar,
  FaCalendarAlt,
  FaTimes,
  FaUserCircle,
  FaSignOutAlt,
  FaCreditCard,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
  FaClipboardList,
  FaComments,
  FaEllipsisH,
  FaFilePdf,
} from "react-icons/fa";
import useGlassLens from "./useGlassLens";
import GlassPanel from "../ui/GlassPanel";
import LiquidPill from "../ui/LiquidPill";

/**
 * Retourne les onglets de la barre de navigation mobile selon le role.
 * Admin : Accueil, Membres, Planning, Paiements, Plus
 * Membre : Accueil, Messages, Presences, Profil
 */
export const getBottomNavTabs = (isAdmin) => {
  if (isAdmin) {
    return [
      { id: "home", name: "Accueil", path: "/", icon: FaHome, color: "text-red-500" },
      { id: "members", name: "Membres", path: "/members", icon: FaUserFriends, color: "text-green-500" },
      { id: "planning", name: "Planning", path: "/planning", icon: FaCalendarAlt, color: "text-yellow-500" },
      { id: "payments", name: "Paiements", path: "/payments", icon: FaCreditCard, color: "text-purple-500" },
      { id: "more", name: "Plus", path: "/more", icon: FaEllipsisH, color: "text-gray-500", isMore: true },
    ];
  }
  return [
    { id: "home", name: "Accueil", path: "/", icon: FaHome, color: "text-red-500" },
    { id: "messages", name: "Messages", path: "/messages", icon: FaComments, color: "text-blue-500" },
    { id: "attendances", name: "Présences", path: "/my-attendances", icon: FaClipboardList, color: "text-green-500" },
    { id: "profile", name: "Profil", path: "/profile", icon: FaUser, color: "text-purple-500" },
  ];
};

/** Elements du menu "Plus" (admin, mobile) */
export const getMoreMenuItems = () => [
  { id: "statistics", name: "Statistiques", path: "/statistics", icon: FaChartBar, color: "text-blue-500" },
  { id: "reports", name: "Rapports PDF", path: "/reports", icon: FaFilePdf, color: "text-red-500" },
  { id: "messages", name: "Messages", path: "/messages", icon: FaComments, color: "text-sky-500" },
  { id: "invitations", name: "Invitations", path: "/invitations", icon: FaUserPlus, color: "text-orange-500" },
];

/**
 * Retourne les liens de navigation (sidebar desktop + menu mobile).
 * Factorise la liste dupliquee entre EnhancedSidebar et AnimatedMobileMenu.
 * @param {boolean} isDesktop - true pour la sidebar PC : ajoute les entrees
 *                              reservees au desktop (ex. Gestion des utilisateurs).
 */
export const getMenuItems = (isAdmin, isDesktop = false) => [
  { path: "/", icon: FaHome, label: "Accueil" },
  ...(isAdmin
    ? [
        { path: "/members", icon: FaUserFriends, label: "Membres" },
        { path: "/planning", icon: FaCalendarAlt, label: "Planning" },
        { path: "/payments", icon: FaCreditCard, label: "Paiements" },
        { path: "/statistics", icon: FaChartBar, label: "Statistiques" },
        { path: "/reports", icon: FaFilePdf, label: "Rapports PDF" },
        { path: "/invitations", icon: FaUserPlus, label: "Invitations" },
        { path: "/messages", icon: FaComments, label: "Messages" },
        // Reserve au desktop : absent du menu mobile
        ...(isDesktop
          ? [{ path: "/admin/users", icon: FaUsersCog, label: "Utilisateurs" }]
          : []),
      ]
    : [
        { path: "/messages", icon: FaComments, label: "Messages" },
        { path: "/my-attendances", icon: FaClipboardList, label: "Mes présences" },
        { path: "/profile", icon: FaUser, label: "Mon profil" },
      ]),
];

/** Déplacement du doigt à partir duquel un appui sur la barre devient un glissement */
const DRAG_THRESHOLD_PX = 8;

/** Temps laissé à la loupe pour arriver sur l'icône avant que le nom de l'onglet se déplie */
const NAME_DELAY_MS = 260;

/** Marge intérieure de la barre à gauche et à droite */
const BAR_PADDING_PX = 4;

/** Écart entre la pastille et les bords de la barre : le même sur les quatre côtés */
const PILL_INSET_PX = 4;

/** Gonflement de la pastille pendant son déplacement : elle dépasse alors de la barre */
const PILL_SWELL_PX = 8;

/** Barre de navigation fixee en bas sur mobile avec menu "Plus" pour admin */
export function BottomNavigationBar({ isAdmin, currentPath }) {
  const tabs = getBottomNavTabs(isAdmin);
  const navigate = useNavigate();
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuItems = getMoreMenuItems();

  const handleTabClick = (tab) => {
    if (tab.isMore) {
      setShowMoreMenu(!showMoreMenu);
    } else {
      navigate(tab.path);
      setShowMoreMenu(false);
    }
  };

  const handleMoreItemClick = (item) => {
    navigate(item.path);
    setShowMoreMenu(false);
  };

  const isActive = (path) => {
    if (path === "/") return currentPath === "/";
    return currentPath.startsWith(path);
  };

  // Glissement du doigt sur la barre : { id: onglet survolé, x: doigt dans la barre }
  const [drag, setDrag] = useState(null);
  const gestureRef = useRef(null);
  const ignoreClickRef = useRef(false);

  // Un seul onglet actif : celui sous le doigt pendant un glissement, "Plus" tant que
  // son menu est ouvert, sinon la page courante
  const activeId =
    drag?.id ??
    (showMoreMenu ? "more" : tabs.find((tab) => !tab.isMore && isActive(tab.path))?.id);

  // Onglet dont le nom est déplié : aucun pendant le trajet, la loupe passe sur les icônes seules
  const dragging = Boolean(drag);
  const [namedId, setNamedId] = useState(activeId);
  useEffect(() => {
    if (dragging) {
      setNamedId(null);
      return undefined;
    }
    const timer = setTimeout(() => setNamedId(activeId), NAME_DELAY_MS);
    return () => clearTimeout(timer);
  }, [activeId, dragging]);

  // Bords de la barre en loupe (navigateurs Chromium)
  const navRef = useRef(null);
  const lens = useGlassLens(navRef, "bottom-bar-lens");

  // Pastille active : calée sur l'onglet actif, elle glisse de l'un à l'autre (CSS)
  const barRef = useRef(null);
  const activeTabRef = useRef(null);
  const [pill, setPill] = useState(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = activeTabRef.current;
      const bar = barRef.current;
      setPill(
        el
          ? { left: el.offsetLeft, width: el.offsetWidth, trackWidth: bar.offsetWidth, trackHeight: bar.offsetHeight }
          : null
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    // Rotation de l'écran, police chargée après coup, nom d'un onglet qui se plie ou se déplie
    const observer = new ResizeObserver(measure);
    observer.observe(barRef.current);
    barRef.current.querySelectorAll("button > div").forEach((tab) => observer.observe(tab));
    return () => observer.disconnect();
  }, [activeId, isAdmin]);

  // Onglet sous le doigt : parts égales de la barre, car la largeur des onglets change
  // avec le nom affiché (la sélection sautillerait à la limite entre deux onglets)
  const dragAt = (clientX) => {
    const rect = barRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const index = Math.floor((x / rect.width) * tabs.length);
    return { id: tabs[Math.min(tabs.length - 1, Math.max(0, index))].id, x };
  };

  const handlePointerDown = (e) => {
    ignoreClickRef.current = false;
    if (!e.isPrimary || e.button !== 0) return;
    gestureRef.current = { pointerId: e.pointerId, startX: e.clientX, dragging: false };
  };

  const handlePointerMove = (e) => {
    const gesture = gestureRef.current;
    if (gesture?.pointerId !== e.pointerId) return;
    if (!gesture.dragging) {
      if (Math.abs(e.clientX - gesture.startX) < DRAG_THRESHOLD_PX) return; // simple appui
      gesture.dragging = true;
      barRef.current.setPointerCapture(e.pointerId);
    }
    setDrag(dragAt(e.clientX));
  };

  // La page ne s'ouvre qu'au relâchement : rien n'est chargé pour les onglets survolés
  const handlePointerUp = (e) => {
    const gesture = gestureRef.current;
    if (gesture?.pointerId !== e.pointerId) return;
    gestureRef.current = null;
    if (!gesture.dragging) return;
    ignoreClickRef.current = true; // le navigateur peut envoyer un clic après le glissement
    const tab = tabs.find(({ id }) => id === dragAt(e.clientX).id);
    setDrag(null);
    if (tab.isMore) {
      setShowMoreMenu(true);
    } else {
      setShowMoreMenu(false);
      if (!isActive(tab.path)) navigate(tab.path);
    }
  };

  const handlePointerCancel = () => {
    gestureRef.current = null;
    setDrag(null);
  };

  const handleClickCapture = (e) => {
    if (!ignoreClickRef.current) return;
    ignoreClickRef.current = false;
    e.stopPropagation();
  };

  // Pendant le glissement, la pastille est centrée sous le doigt sans sortir de la barre
  const pillLeft =
    drag && pill
      ? Math.min(pill.trackWidth - pill.width - BAR_PADDING_PX, Math.max(BAR_PADDING_PX, drag.x - pill.width / 2))
      : pill?.left;

  return (
    <>
      {/* Backdrop du menu "Plus" */}
      {showMoreMenu && (
        <div
          className="fixed inset-0 bg-black/10 dark:bg-black/25 z-40"
          onClick={() => setShowMoreMenu(false)}
        />
      )}

      {/* Menu "Plus" (overflow) — verre à part (GlassPanel), sous les libellés */}
      {showMoreMenu && (
        <div className="fixed bottom-20 left-0 right-0 z-50 mx-auto w-[calc(100%-2rem)] max-w-md mb-2">
          <div className="relative isolate">
            <GlassPanel />
            <div className="relative p-2">
              {moreMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleMoreItemClick(item)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                      isActive(item.path)
                        ? "bg-red-500/15 dark:bg-red-400/20"
                        : "hover:bg-gray-500/10 dark:hover:bg-gray-400/10"
                    }`}
                  >
                    <Icon
                      className={`text-xl ${
                        isActive(item.path)
                          ? "text-red-700 dark:text-red-300"
                          : item.color
                      }`}
                    />
                    <span
                      className={`font-medium ${
                        isActive(item.path)
                          ? "text-red-700 dark:text-red-300"
                          : "text-gray-800 dark:text-gray-100"
                      }`}
                    >
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Barre d'onglets — pilule flottante en verre liquide, au-dessus du voile du menu */}
      {lens.filter}
      <nav className="relative z-50 mx-auto w-[calc(100%-2rem)] max-w-md mb-3">
        {/* Verre de la barre à part : posé sur <nav>, il masquerait la page à la loupe */}
        <div
          ref={navRef}
          aria-hidden="true"
          style={{ ...lens.style, position: "absolute", inset: 0 }}
          className={`liquid-glass liquid-glass-bar ${lens.style ? "has-lens" : ""} rounded-full`}
        />
        <div
          ref={barRef}
          style={{ paddingInline: BAR_PADDING_PX }}
          className="relative isolate flex items-center h-[52px] touch-none select-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onClickCapture={handleClickCapture}
        >
          {pill && (
            <LiquidPill
              left={pillLeft}
              width={pill.width}
              trackWidth={pill.trackWidth}
              trackHeight={pill.trackHeight}
              over={BAR_PADDING_PX - PILL_INSET_PX}
              cross={-PILL_INSET_PX}
              swell={PILL_SWELL_PX}
              held={dragging}
            />
          )}
          {/* Écarts égaux entre les onglets ; le premier et le dernier touchent la marge */}
          {tabs.map((tab, index) => {
            const Icon = tab.icon;
            const active = tab.id === activeId;
            const place =
              index === 0
                ? "grow justify-start"
                : index === tabs.length - 1
                  ? "grow justify-end"
                  : "grow-[2] justify-center";

            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab)}
                aria-label={tab.name}
                aria-current={active && !tab.isMore ? "page" : undefined}
                aria-expanded={tab.isMore ? showMoreMenu : undefined}
                className={`flex items-center h-full py-2 transition-all ${place}`}
              >
                <div
                  ref={active ? activeTabRef : undefined}
                  className={`flex items-center justify-center h-11 min-w-[40px] min-[360px]:min-w-[50px] px-2.5 rounded-full transition-transform duration-200 ${
                    drag && active ? "scale-110" : ""
                  }`}
                >
                  <Icon
                    className={`text-xl transition-colors duration-300 ${
                      active ? "text-red-700 dark:text-red-300" : "text-gray-700 dark:text-gray-200"
                    }`}
                  />
                  {!tab.isMore && (
                    <span
                      className={`overflow-hidden whitespace-nowrap text-sm font-semibold text-red-700 dark:text-red-300 transition-all duration-300 motion-reduce:transition-none ${
                        active && !dragging && namedId === tab.id
                          ? "max-w-[6rem] ml-1.5 opacity-100"
                          : "max-w-0 ml-0 opacity-0"
                      }`}
                    >
                      {tab.name}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

/** Sidebar retractable pour la navigation desktop */
export function EnhancedSidebar({
  user,
  isAdmin,
  unreadMessages = 0,
  onLogout,
  toggleDarkMode,
  getDarkModeIcon,
  getDarkModeLabel,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();
  const menuItems = getMenuItems(isAdmin, true); // true = sidebar PC (inclut Utilisateurs)

  return (
    <aside
      className={`hidden lg:flex flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Header : logo + bouton collapse */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <img
                src="/images/logo.png"
                alt="Logo"
                className="h-8 w-auto"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
              <h1 className="text-lg font-bold text-red-600 dark:text-red-400">
                BODY FORCE
              </h1>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            aria-label={isCollapsed ? "Étendre le menu" : "Réduire le menu"}
          >
            {isCollapsed ? (
              <FaAngleDoubleRight className="text-gray-600 dark:text-gray-400" />
            ) : (
              <FaAngleDoubleLeft className="text-gray-600 dark:text-gray-400" />
            )}
          </button>
        </div>
      </div>

      {/* Liens de navigation */}
      <nav className="flex-1 overflow-y-auto p-4">
        <div className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path);
            const unread = item.path === "/messages" ? unreadMessages : 0;
            const unreadLabel = `${unread} non lu${unread > 1 ? "s" : ""}`;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  isActive
                    ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
                title={isCollapsed ? (unread > 0 ? `${item.label} : ${unreadLabel}` : item.label) : ""}
              >
                <Icon className="text-xl flex-shrink-0" />
                {!isCollapsed && (
                  <span className="font-medium">{item.label}</span>
                )}
                {unread > 0 && (
                  <span
                    aria-label={unreadLabel}
                    className={`min-w-[20px] h-[20px] px-1 text-xs font-semibold rounded-full bg-red-600 text-white flex items-center justify-center ${
                      isCollapsed ? "absolute top-1 right-1" : "ml-auto"
                    }`}
                  >
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer : user info, dark mode, deconnexion */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div
          className={`flex items-center gap-3 mb-4 ${
            isCollapsed ? "justify-center" : ""
          }`}
        >
          {user?.photo ? (
            <img
              src={user.photo}
              alt="Profil"
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <FaUserCircle className="w-10 h-10 text-gray-400" />
          )}
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {user?.email}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isAdmin ? "Administrateur" : "Membre"}
              </p>
            </div>
          )}
        </div>

        <button
          onClick={toggleDarkMode}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 mb-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          title={getDarkModeLabel()}
        >
          {getDarkModeIcon()}
          {!isCollapsed && (
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {getDarkModeLabel()}
            </span>
          )}
        </button>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
        >
          <FaSignOutAlt />
          {!isCollapsed && (
            <span className="text-sm font-medium">Déconnexion</span>
          )}
        </button>
      </div>
    </aside>
  );
}

/** Menu lateral anime (slide-in) pour mobile */
export function AnimatedMobileMenu({
  isOpen,
  onClose,
  user,
  isAdmin,
  onLogout,
  toggleDarkMode,
  getDarkModeIcon,
  getDarkModeLabel,
}) {
  const location = useLocation();
  const menuItems = getMenuItems(isAdmin);

  // Fermeture au doigt : le panneau suit le glissement vers la droite
  const [dragX, setDragX] = useState(null);
  const gestureRef = useRef(null);
  const ignoreClickRef = useRef(false);

  const handlePointerDown = (e) => {
    ignoreClickRef.current = false;
    if (!isOpen || !e.isPrimary || e.pointerType === "mouse") return;
    gestureRef.current = { pointerId: e.pointerId, startX: e.clientX, startTime: e.timeStamp, dragging: false };
  };

  const handlePointerMove = (e) => {
    const gesture = gestureRef.current;
    if (gesture?.pointerId !== e.pointerId) return;
    const dx = e.clientX - gesture.startX;
    if (!gesture.dragging) {
      if (dx < DRAG_THRESHOLD_PX) return;
      gesture.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setDragX(Math.max(0, dx));
  };

  const handlePointerUp = (e) => {
    const gesture = gestureRef.current;
    if (gesture?.pointerId !== e.pointerId) return;
    gestureRef.current = null;
    if (!gesture.dragging) return;
    ignoreClickRef.current = true;
    const dx = e.clientX - gesture.startX;
    const speed = dx / Math.max(1, e.timeStamp - gesture.startTime); // px/ms
    setDragX(null);
    if (dx > 100 || (dx > 30 && speed > 0.25)) onClose();
  };

  // Défilement vertical de la liste : le navigateur reprend la main
  const handlePointerCancel = () => {
    gestureRef.current = null;
    setDragX(null);
  };

  const handleClickCapture = (e) => {
    if (!ignoreClickRef.current) return;
    ignoreClickRef.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/25 dark:bg-black/40 z-40"
          onClick={onClose}
        />
      )}

      {/* Panneau lateral en verre (invisible une fois fermé : ni flou à calculer, ni focus) */}
      <div
        className={`lg:hidden fixed top-0 right-0 h-full w-80 max-w-[88vw] z-50 touch-pan-y transform ${
          dragX === null ? "transition-[transform,visibility] duration-300 ease-out" : ""
        } ${isOpen ? "translate-x-0" : "translate-x-full invisible"}`}
        style={dragX === null ? undefined : { transform: `translateX(${dragX}px)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClickCapture={handleClickCapture}
      >
        <div className="liquid-glass liquid-glass-menu rounded-l-3xl flex flex-col h-full">
          {/* Header du panneau */}
          <div className="p-4 border-b border-gray-500/20 flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Menu
            </h2>
            <button
              onClick={onClose}
              className="p-2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full hover:bg-gray-500/10 transition-colors"
              aria-label="Fermer le menu"
            >
              <FaTimes className="text-xl text-gray-600 dark:text-gray-400" />
            </button>
          </div>

          {/* Infos utilisateur + navigation */}
          {/* touch-pan-y à répéter ici : une zone défilante n'hérite pas de celui du panneau */}
          <div className="flex-1 overflow-y-auto touch-pan-y p-4">
            <div className="flex items-center gap-3 p-4 mb-4 bg-white/50 dark:bg-white/10 rounded-2xl">
              {user?.photo ? (
                <img
                  src={user.photo}
                  alt="Profil"
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <FaUserCircle className="w-12 h-12 text-gray-400" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.email}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  {isAdmin ? "Administrateur" : "Membre"}
                </p>
              </div>
            </div>

            <nav className="space-y-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.path === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(item.path);

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                      isActive
                        ? "bg-blue-500/15 dark:bg-blue-400/20 text-blue-700 dark:text-blue-300"
                        : "text-gray-800 dark:text-gray-100 hover:bg-gray-500/10"
                    }`}
                  >
                    <Icon className="text-xl" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Footer : dark mode + deconnexion */}
          <div className="p-4 pb-24 border-t border-gray-500/20 space-y-2">
            <button
              onClick={toggleDarkMode}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-gray-800 dark:text-gray-100 bg-white/50 dark:bg-white/10 hover:bg-white/70 dark:hover:bg-white/20 transition-colors"
            >
              {getDarkModeIcon()}
              <span className="text-sm font-medium text-gray-800 dark:text-gray-100">
                {getDarkModeLabel()}
              </span>
            </button>

            <button
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-red-500/15 text-red-700 dark:text-red-300 hover:bg-red-500/25 transition-colors"
            >
              <FaSignOutAlt />
              <span className="text-sm font-medium">Déconnexion</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
