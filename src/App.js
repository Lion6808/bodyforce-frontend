// =============================================================================
// App.js — Point d'entree principal BodyForce
// =============================================================================
//
// Responsabilites :
//   - Routing (React Router) avec protection par authentification
//   - Layout responsive : sidebar desktop, bottom nav + menu mobile
//   - Theme dark/light/auto (hook useDarkMode)
//   - PWA : install prompt, toast, service worker
//   - Realtime : toast Supabase sur nouveau passage badge
//
// Sections :
//   1. Imports
//   2. Constants & Configuration
//   3. Composants et hooks extraits (voir liste)
//   4. AppRoutes (layout principal authentifie)
//   5. App (racine)
// =============================================================================

// =============================================================================
// SECTION 1 — Imports
// =============================================================================

import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { FaBars, FaDownload } from "react-icons/fa";
import { supabase } from "./supabaseClient";
import { useAuth } from "./contexts/AuthContext";
import { SyncStatusContext, isSyncRunning } from "./contexts/SyncStatusContext";
import { notifyPresencesUpdated } from "./utils/presencesRefresh";

// Composant de header (léger, chargé immédiatement)
import NotificationBell from "./components/NotificationBell";
import useUnreadMessages from "./hooks/useUnreadMessages";
import { BottomNavigationBar, EnhancedSidebar, AnimatedMobileMenu } from "./components/layout/Navigation";
import { InstallPrompt, PWAToast } from "./components/layout/PwaBanners";
import PageTransition from "./components/layout/PageTransition";
import { usePWA } from "./hooks/usePWA";
import { useDarkMode } from "./hooks/useDarkMode";
import { LoginPage } from "./components/auth/LoginPage";
import { fetchUserPhoto } from "./utils/userPhoto";

// Pages chargées à la demande (code splitting) — allège fortement le bundle initial.
// Chaque page ne se télécharge que lorsqu'on la visite.
const MessagesPage = lazy(() => import("./pages/MessagesPage"));
const HomePage = lazy(() => import("./pages/HomePage"));
const MembersPage = lazy(() => import("./pages/MembersPage"));
const PlanningPage = lazy(() => import("./pages/PlanningPage"));
const PaymentsPage = lazy(() => import("./pages/PaymentsPage"));
const StatisticsPage = lazy(() => import("./pages/StatisticsPage"));
const UserManagementPage = lazy(() => import("./pages/UserManagementPage"));
const UserProfilePage = lazy(() => import("./pages/UserProfilePage"));
const MyAttendancesPage = lazy(() => import("./pages/MyAttendancesPage"));
const InvitationsPage = lazy(() => import("./pages/InvitationsPage"));
const InvitationSignupPage = lazy(() => import("./pages/InvitationSignupPage"));
const MemberFormPage = lazy(() => import("./pages/MemberFormPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const WorkoutEndPage = lazy(() => import("./pages/WorkoutEndPage"));

// Styles & notifications
import { ToastContainer, toast as showToast } from "react-toastify";
import { batchEvents } from "./utils/batchEvents";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";

// =============================================================================
// SECTION 2 — Constants & Configuration
// =============================================================================

/** Indicateur affiché pendant le chargement paresseux d'une page (Suspense). */
function PageFallback() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
    </div>
  );
}

const APP_VERSION = "2.14.28";

const CHANGELOG = {
  version: "2.14.28",
  date: "Décembre 2026",
  changes: [
    "Barre du bas : la pastille tient dans la barre et gonfle quand elle se déplace ; elle glisse aussi quand le menu des 3 points est ouvert",
    "Menu « Plus » (3 points) : panneau en verre qui courbe la page sur ses bords (Android et Chrome)",
    "Barre du bas affinée et sélecteur Actifs / Total : la pastille devient une loupe de verre (pastille claire sur iPhone)",
    "Barre du bas : la pastille rouge devient translucide",
    "Messages sur téléphone : retrait des boutons Diffusion et Nouveau groupe (toujours sur tablette et PC)",
    "Fenêtres en verre (confirmations, outils, messages, installation) : tirez vers le bas pour fermer",
    "Fiche membre : la photo s'agrandit depuis la liste et y revient, et le retour retrouve le membre sur mobile",
    "Barre du bas aux couleurs du club : pastille rouge et, sur Android, effet loupe sur les bords",
    "Mouvements : les pages glissent du côté de l'onglet choisi, les chiffres défilent, les boutons et tuiles réagissent au doigt",
    "Nouvel habillage : fond coloré doux, en-tête et menu en verre (glissez le menu vers la droite pour le fermer)",
    "Mobile : glissez le doigt sur la barre du bas pour changer d'onglet, la page s'ouvre au relâchement",
    "Mobile : barre du bas et menu « Plus » en verre liquide, avec une pastille qui glisse d'un onglet à l'autre",
    "Données toujours à jour : l'appli ne réaffiche plus d'anciens passages après une synchro",
    "Passages : l'accueil et le Planning se mettent à jour à la fin d'une synchro et au retour dans l'appli, sans F5",
    "Paiements : confirmation avant suppression, avec le montant et la date",
    "Membres et utilisateurs : la confirmation de suppression affiche le nom des personnes",
    "Menu PC : pastille rouge avec le nombre de messages non lus à côté de « Messages »",
    "« Dernière synchro » sous le bouton Synchroniser (accueil et Planning) : quand, par qui ou automatique, et si elle a échoué",
    "Synchronisation par le bouton : notification dès la première lecture qui trouve des passages (environ 4 minutes), mise à jour à chaque lecture puis remplacée par le bilan",
    "Page « Emails » retirée (l'envoi ne fonctionnait plus depuis juillet)",
    "Cloche dans « Derniers passages » : bilan de synchronisation et derniers passages en notification, même appli fermée",
    "« Synchronisation en cours » affiché sur le bouton de tous les admins pendant une synchro",
    "Bouton « Synchroniser » plus visible (bleu plein) sur l'accueil et le Planning",
    "Synchronisation lancée par le bouton : une notification de bilan à la fin (passages, sorties, refus ou échec)",
    "Accueil : bouton « Synchroniser » dans le widget des derniers passages (admins)",
    "Notifications de passage regroupées en une seule quand plusieurs arrivent ensemble",
    "Planning : bouton « Synchroniser » en haut de la liste (admins, une fois toutes les 10 minutes)",
    "Intratone : la récupération des passages n'est plus lancée toutes les 5 minutes",
    "Le rappel de fin d'entraînement à 1h30 est suspendu",
  ],
};

// =============================================================================
// SECTION 3 — Composants et hooks extraits (refacto UI, 2026-10)
// =============================================================================
//   - hooks/useDarkMode.js, hooks/usePWA.js
//   - components/auth/LoginPage.jsx
//   - components/layout/Navigation.jsx (barre du bas, sidebar, menu mobile)
//   - components/layout/PwaBanners.jsx (InstallPrompt, PWAToast)
//
// Navigation par swipe RETIRÉE (v2.8) : le décalage horizontal appliqué pendant
// le geste se déclenchait aussi sur les scrolls verticaux (tremblement latéral).
// Les classes CSS .swipe-container / .swipe-content sont conservées.

// =============================================================================
// SECTION 4 — AppRoutes (layout principal authentifie)
// =============================================================================

/** Layout principal avec sidebar, header mobile, routes protegees et bottom nav */
function AppRoutes() {
  const { user, role, setUser, userMemberData } = useAuth();
  const isAdmin = role === "admin";
  const unreadMessages = useUnreadMessages(user ? userMemberData?.id : null);

  // Charger la photo utilisateur si manquante
  useEffect(() => {
    const updateUserPhoto = async () => {
      if (user && !user.photo) {
        const photoUrl = await fetchUserPhoto(user.email);
        if (photoUrl) {
          setUser((prev) => ({ ...prev, photo: photoUrl }));
        }
      }
    };
    updateUserPhoto();
  }, [user, setUser]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const {
    isInstallable,
    isInstalled,
    installApp,
    toast,
    closeToast,
    showInstallPrompt,
    dismissInstallPrompt,
  } = usePWA();

  const handleInstallFromPrompt = () => {
    installApp();
    dismissInstallPrompt();
  };

  const { toggleDarkMode, getDarkModeIcon, getDarkModeLabel } = useDarkMode();

  // Detection mobile (breakpoint 768px)
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      navigate("/login");
    } catch (error) {
      console.error("Erreur déconnexion:", error);
    }
  };

  // Redirection si non connecte
  if (!user) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="app-ambient relative flex flex-col lg:flex-row h-screen overflow-hidden">
      {/* Header mobile en verre : posé par-dessus <main>, dont le contenu défile derrière
          (hauteur 4.75rem, réservée par le pt-[5.75rem] de <main>) */}
      <div className="lg:hidden absolute top-0 inset-x-0 z-40">
      <div className="liquid-glass h-[4.75rem] px-4 rounded-b-3xl flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="mobile-header-logo-3d">
            <img
              src="/images/logo.png"
              alt="Logo BodyForce"
              className="h-8 w-auto"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          </div>
          <h1 className="text-lg font-bold text-red-600 dark:text-red-400">
            BODY FORCE
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <NotificationBell unread={unreadMessages} />
          <button
            onClick={toggleDarkMode}
            className="text-xl text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg inline-flex items-center justify-center min-w-[44px] min-h-[44px]"
            title={getDarkModeLabel()}
            aria-label={getDarkModeLabel()}
          >
            {getDarkModeIcon()}
          </button>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="text-2xl text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg inline-flex items-center justify-center min-w-[44px] min-h-[44px]"
            aria-label="Ouvrir le menu"
          >
            <FaBars />
          </button>
        </div>
      </div>
      </div>

      {/* Sidebar desktop */}
      <EnhancedSidebar
        user={user}
        isAdmin={isAdmin}
        unreadMessages={unreadMessages}
        onLogout={handleLogout}
        toggleDarkMode={toggleDarkMode}
        getDarkModeIcon={getDarkModeIcon}
        getDarkModeLabel={getDarkModeLabel}
      />

      {/* Menu mobile (slide-in) */}
      <AnimatedMobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        user={user}
        isAdmin={isAdmin}
        onLogout={handleLogout}
        toggleDarkMode={toggleDarkMode}
        getDarkModeIcon={getDarkModeIcon}
        getDarkModeLabel={getDarkModeLabel}
      />

      {/* Bouton install PWA */}
      {isInstallable && !isInstalled && (
        <button
          onClick={installApp}
          className="pwa-install-button"
          title="Installer Body Force"
          aria-label="Installer l'application"
        >
          <FaDownload />
          <span className="hidden sm:inline">Installer l'app</span>
        </button>
      )}

      <PWAToast toast={toast} onClose={closeToast} />

      {/* Zone de contenu principal */}
      <main className="flex-1 overflow-y-auto p-4 pt-[5.75rem] scroll-pt-[5.75rem] lg:pt-4 lg:scroll-pt-0">
        <div className={isMobile ? "swipe-container pb-20" : ""}>
          <div className="swipe-content">
            {/* Definitions des routes */}
            <Suspense fallback={<PageFallback />}>
            <PageTransition path={location.pathname} slide={isMobile}>
            <Routes>
              <Route path="/" element={<HomePage />} />

              {/* Routes admin uniquement */}
              {isAdmin && (
                <>
                  <Route path="/members" element={<MembersPage />} />
                  <Route path="/members/new" element={<MemberFormPage />} />
                  <Route path="/members/edit" element={<MemberFormPage />} />
                  <Route path="/planning" element={<PlanningPage />} />
                  <Route path="/payments" element={<PaymentsPage />} />
                  <Route path="/statistics" element={<StatisticsPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/admin/users" element={<UserManagementPage />} />
                  <Route path="/invitations" element={<InvitationsPage />} />
                </>
              )}

              {/* Routes partagees */}
              <Route path="/my-attendances" element={<MyAttendancesPage />} />
              <Route path="/profile" element={<UserProfilePage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/workout-end" element={<WorkoutEndPage />} />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
            </PageTransition>
            </Suspense>
          </div>
        </div>
      </main>

      {/* Bottom nav mobile — floating bar */}
      {isMobile && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
          <BottomNavigationBar
            isAdmin={isAdmin}
            currentPath={location.pathname}
          />
        </div>
      )}
    </div>
  );
}

// =============================================================================
// SECTION 5 — App (composant racine)
// =============================================================================

/** Composant racine : routing de premier niveau, realtime toasts, PWA, version */
function App() {
  const { user, role, loading } = useAuth();
  const [showChangelog, setShowChangelog] = useState(false);

  const {
    isInstallable,
    isInstalled,
    installApp,
    toast,
    closeToast,
    showInstallPrompt,
    dismissInstallPrompt,
  } = usePWA();

  // Synchro Intratone (admins) : bilan en fin de run lancé par le bouton, et pas de
  // toast par lecture tant qu'un run est en cours (ligne intratone_sync, realtime)
  const syncStatusRef = useRef(null);
  const [syncStatus, setSyncStatus] = useState(null);
  const [syncNow, setSyncNow] = useState(() => Date.now());
  useEffect(() => {
    syncStatusRef.current = null;
    setSyncStatus(null);
    if (!user || role !== "admin") return;
    let alive = true;

    const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
    const notifySyncResult = (row) => {
      if (!row.run_ok) {
        showToast.error(`Synchronisation échouée : ${row.run_error || "erreur inconnue"}`, { autoClose: 10000 });
        return;
      }
      const parts = [];
      if (row.run_passages) parts.push(plural(row.run_passages, "passage"));
      if (row.run_sorties) parts.push(plural(row.run_sorties, "sortie"));
      if (row.run_refus) parts.push(`${row.run_refus} refus`);
      showToast.success(
        parts.length ? `Synchronisation terminée : ${parts.join(", ")}` : "Synchronisation terminée : aucun nouveau passage",
        { autoClose: 8000 }
      );
    };

    supabase
      .from("intratone_sync")
      .select("last_requested_at, last_requested_by, run_started_at, run_finished_at, run_manual, run_ok")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        if (alive && data && !syncStatusRef.current) {
          syncStatusRef.current = data;
          setSyncStatus(data);
          setSyncNow(Date.now());
        }
      });

    const channel = supabase
      .channel("intratone-sync-status")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "intratone_sync" }, (payload) => {
        const prev = syncStatusRef.current;
        const row = payload.new;
        syncStatusRef.current = row;
        setSyncStatus(row);
        setSyncNow(Date.now());
        if (row.run_finished_at && row.run_finished_at !== prev?.run_finished_at) {
          notifyPresencesUpdated();
          if (row.run_manual) notifySyncResult(row);
        }
      })
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, [user, role]);

  // « Synchronisation en cours » sur les boutons de tous les admins ; le minuteur fait
  // expirer un run interrompu (voir isSyncRunning)
  const syncRunning = isSyncRunning(syncStatus, syncNow);

  // Nom du dernier admin qui a lancé une synchro (« Dernière synchro : … par Lionel S. »)
  const lastRequester = syncStatus?.last_requested_by || null;
  const [requesterName, setRequesterName] = useState(null);
  useEffect(() => {
    setRequesterName(null);
    if (!lastRequester) return undefined;
    let alive = true;
    supabase
      .from("members")
      .select("firstName, name")
      .eq("user_id", lastRequester)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data) return;
        const initial = data.name ? ` ${data.name.trim().charAt(0).toUpperCase()}.` : "";
        setRequesterName(`${(data.firstName || "").trim()}${initial}`.trim() || null);
      });
    return () => {
      alive = false;
    };
  }, [lastRequester]);
  useEffect(() => {
    if (!syncRunning) return;
    const id = setInterval(() => setSyncNow(Date.now()), 20000);
    return () => clearInterval(id);
  }, [syncRunning]);

  // Realtime : toast sur un nouveau passage badge, un seul toast si plusieurs arrivent ensemble
  useEffect(() => {
    const notifyOne = async (row) => {
      try {
        const { badgeId, timestamp } = row;
        const time = new Date(timestamp).toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        });

        // Bouton Poussoir (pas de badgeId)
        if (!badgeId) {
          showToast.info(`BP (Sortie) à ${time}`, { autoClose: 5000 });
          return;
        }

        // Chercher le membre par badgeId
        let memberName = badgeId;
        const { data: member } = await supabase
          .from("members")
          .select("name, firstName")
          .eq("badgeId", badgeId)
          .maybeSingle();

        if (member) {
          memberName = `${member.firstName || ""} ${member.name || ""}`.trim();
        } else {
          // Fallback : chercher dans badge_history
          const { data: bh } = await supabase
            .from("badge_history")
            .select("member_id")
            .eq("badge_real_id", badgeId)
            .order("date_attribution", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (bh?.member_id) {
            const { data: m } = await supabase
              .from("members")
              .select("name, firstName")
              .eq("id", bh.member_id)
              .maybeSingle();
            if (m) {
              memberName = `${m.firstName || ""} ${m.name || ""}`.trim();
            }
          }
        }

        showToast.info(`Passage : ${memberName} à ${time}`, {
          autoClose: 5000,
        });
      } catch (err) {
        console.error("Erreur toast presence:", err);
      }
    };

    const notifyMany = (rows) => {
      const passages = rows.filter((r) => r.badgeId).length;
      const exits = rows.length - passages;
      const parts = [];
      if (passages) parts.push(`${passages} passage${passages > 1 ? "s" : ""}`);
      if (exits) parts.push(`${exits} sortie${exits > 1 ? "s" : ""}`);
      showToast.info(`Synchronisation : ${parts.join(" et ")}`, { autoClose: 5000 });
    };

    const batch = batchEvents((rows) => (rows.length === 1 ? notifyOne(rows[0]) : notifyMany(rows)));

    // Run de synchro en cours (vu par les admins) : le bilan de fin remplace ces toasts.
    // Au-delà de 15 minutes, le run est considéré comme interrompu.
    const channel = supabase
      .channel("presences-inserts")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "presences" }, (payload) => {
        if (!isSyncRunning(syncStatusRef.current)) batch.push(payload.new);
      })
      .subscribe();

    return () => {
      batch.cancel();
      supabase.removeChannel(channel);
    };
  }, []);

  const handleInstallFromPrompt = () => {
    installApp();
    dismissInstallPrompt();
  };

  // Ecran de chargement initial
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <SyncStatusContext.Provider value={{ running: syncRunning, last: syncStatus, requester: requesterName }}>
    <Router>
      {/* Routes de premier niveau */}
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route
            path="/login"
            element={user ? <Navigate to="/" /> : <LoginPage />}
          />
          <Route path="/invitation" element={<InvitationSignupPage />} />
          <Route path="/*" element={<AppRoutes />} />
        </Routes>
      </Suspense>

      {/* Fenêtre d'installation PWA */}
      <InstallPrompt
        show={showInstallPrompt && isInstallable && !isInstalled}
        onInstall={handleInstallFromPrompt}
        onDismiss={dismissInstallPrompt}
      />

      {/* Toast PWA */}
      <PWAToast toast={toast} onClose={closeToast} />

      {/* Container global des toasts react-toastify */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />

      {/* Badge de version - positionné plus haut sur mobile pour éviter la bottom nav */}
      <div className="fixed bottom-20 lg:bottom-3 right-3 z-40">
        {showChangelog && (
          <div className="absolute bottom-9 right-0 w-72 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 mb-1">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                Nouveautés v{CHANGELOG.version}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{CHANGELOG.date}</span>
            </div>
            <ul className="space-y-2">
              {CHANGELOG.changes.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-gray-700 dark:text-gray-300">
                  <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0" />
                  {c}
                </li>
              ))}
            </ul>
            <button
              onClick={() => setShowChangelog(false)}
              className="mt-3 w-full text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              Fermer
            </button>
          </div>
        )}
        <button
          onClick={() => setShowChangelog((v) => !v)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium shadow-lg bg-gray-800 dark:bg-gray-700 text-gray-100 hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
          title="Voir les nouveautés"
        >
          v{APP_VERSION}
        </button>
      </div>
    </Router>
    </SyncStatusContext.Provider>
  );
}

export default App;
