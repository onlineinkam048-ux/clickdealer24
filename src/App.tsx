import React, { useState, useEffect } from 'react';
import { User } from './types';
import {
  getAuthenticatedUser,
  subscribeToStore,
  getAllUsers,
  syncConfigToServer,
  pullServerEvents,
  checkDailyResetAsiaDhaka,
  STORAGE_KEYS,
} from './lib/storage';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ContactModal } from './components/ContactModal';
import { SearchModal } from './components/SearchModal';
import { AuthModal } from './components/AuthModal';

// Views
import { AdminDashboardView } from './views/AdminDashboardView';
import { ManagerDashboardView } from './views/ManagerDashboardView';
import { PublisherDashboardView } from './views/PublisherDashboardView';
import { PendingAccountView } from './views/PendingAccountView';
import { OffersView } from './views/OffersView';
import { ConversionsView } from './views/ConversionsView';
import { ClickTrackingView } from './views/ClickTrackingView';
import { ReportsView } from './views/ReportsView';
import { PaymentsView } from './views/PaymentsView';
import { LiveChatView } from './views/LiveChatView';
import { UsersView } from './views/UsersView';
import { ManagersView } from './views/ManagersView';
import { FraudMonitoringView } from './views/FraudMonitoringView';
import { AuditLogsView } from './views/AuditLogsView';
import { SettingsView } from './views/SettingsView';
import { PostbackSettingsView } from './views/PostbackSettingsView';
import { InvoiceManagementView } from './views/InvoiceManagementView';
import { UserInvoiceView } from './views/UserInvoiceView';
import { SmartlinksView } from './views/SmartlinksView';
import { LandingPageView } from './components/LandingPageView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => getAuthenticatedUser());
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Modals
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Direct chat trigger from other tables
  const [directChatUserId, setDirectChatUserId] = useState<string | undefined>(undefined);

  // Subscribe to reactive store changes
  useEffect(() => {
    const unsubscribe = subscribeToStore(() => {
      setCurrentUser(getAuthenticatedUser());
    });
    return () => unsubscribe();
  }, []);

  // Pull server state & poll live HTTP clicks/postbacks/users/managers
  useEffect(() => {
    checkDailyResetAsiaDhaka();
    const authUser = getAuthenticatedUser();
    if (authUser?.role === 'super_admin') {
      void syncConfigToServer().then(() => pullServerEvents());
    } else {
      void pullServerEvents();
    }

    const intervalId = window.setInterval(() => {
      checkDailyResetAsiaDhaka();
      void pullServerEvents();
    }, 4000);

    const handleFocus = () => {
      checkDailyResetAsiaDhaka();
      void pullServerEvents();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // When Super Admin logs in, push Admin catalog/managers/settings and pull newly registered users
  useEffect(() => {
    if (currentUser?.role === 'super_admin') {
      void syncConfigToServer().then(() => pullServerEvents());
    }
  }, [currentUser?.id, currentUser?.role]);

  // Global keyboard shortcut for search (⌘K or Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Check if visitor arrived via a referral or signup link (e.g. ?ref=ADMIN100, ?signup=1, /register)
  const [isReferralLanding, setIsReferralLanding] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return Boolean(
        params.get('ref') ||
          params.get('ref_code') ||
          params.get('signup') ||
          window.location.pathname === '/register' ||
          window.location.pathname === '/signup'
      );
    } catch {
      return false;
    }
  });

  const handleStartChatWithUser = (targetUserId: string) => {
    setDirectChatUserId(targetUserId);
    setActiveView('live_chat');
  };

  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('register');

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
    setCurrentUser(null);
    setAuthModalMode('login');
    setIsAuthModalOpen(false);
  };

  const renderActiveView = () => {
    if (!currentUser) return null;

    switch (activeView) {
      case 'dashboard':
        if (currentUser.role === 'super_admin') {
          return (
            <AdminDashboardView
              currentUser={currentUser}
              onNavigate={(v) => setActiveView(v)}
            />
          );
        }
        if (currentUser.role === 'manager') {
          return (
            <ManagerDashboardView
              currentUser={currentUser}
              onNavigate={(v) => setActiveView(v)}
              onStartChatWithUser={handleStartChatWithUser}
            />
          );
        }
        return (
          <PublisherDashboardView
            currentUser={currentUser}
            onNavigate={(v) => setActiveView(v)}
          />
        );

      case 'offers':
        return <OffersView currentUser={currentUser} onNavigate={(v) => setActiveView(v)} />;

      case 'smartlinks':
        return <SmartlinksView currentUser={currentUser} onNavigate={(v) => setActiveView(v)} />;

      case 'conversions':
        return <ConversionsView currentUser={currentUser} />;

      case 'click_tracking':
        return <ClickTrackingView currentUser={currentUser} />;

      case 'reports':
        return <ReportsView currentUser={currentUser} />;

      case 'payments':
      case 'payment_history':
        return <PaymentsView currentUser={currentUser} />;

      case 'invoices':
        return <InvoiceManagementView currentUser={currentUser} />;

      case 'my_invoices':
        return <UserInvoiceView currentUser={currentUser} />;

      case 'live_chat':
        return (
          <LiveChatView
            currentUser={currentUser}
            initialTargetUserId={directChatUserId}
          />
        );

      case 'users':
      case 'my_publishers':
        return (
          <UsersView
            currentUser={currentUser}
            onStartChatWithUser={handleStartChatWithUser}
          />
        );

      case 'managers':
      case 'referral_links':
        return (
          <ManagersView
            currentUser={currentUser}
            onStartChatWithUser={handleStartChatWithUser}
          />
        );

      case 'fraud':
        return <FraudMonitoringView currentUser={currentUser} />;

      case 'audit_logs':
        return <AuditLogsView currentUser={currentUser} />;

      case 'postback_settings':
        return <PostbackSettingsView currentUser={currentUser} />;

      case 'settings':
        return <SettingsView currentUser={currentUser} />;

      default:
        return (
          <PublisherDashboardView
            currentUser={currentUser}
            onNavigate={(v) => setActiveView(v)}
          />
        );
    }
  };

  // DEDICATED REFERRAL REGISTRATION VIEW (If arrived via ?ref=...):
  if (isReferralLanding) {
    return (
      <AuthModal
        isOpen={true}
        isDedicatedPage={true}
        initialMode="register"
        onClose={() => {
          setIsReferralLanding(false);
          try {
            window.history.replaceState({}, '', '/');
          } catch {
            // ignore
          }
        }}
        onSuccessLogin={(u) => {
          setCurrentUser(u);
          setIsReferralLanding(false);
          setActiveView('dashboard');
          try {
            window.history.replaceState({}, '', '/');
          } catch {
            // ignore
          }
        }}
      />
    );
  }

  // PROFESSIONAL LANDING PAGE VIEW (If not logged in):
  if (!currentUser) {
    return (
      <LandingPageView
        onLoginClick={() => {
          // Open login modal
        }}
        onRegisterClick={() => {
          // Open register modal
        }}
        onSuccessLogin={(u) => {
          setCurrentUser(u);
          setActiveView('dashboard');
        }}
      />
    );
  }

  // CRITICAL SECURITY & ACCESS RESTRICTION:
  // If account is 'pending', block access to inside panel completely (No Navbar, No Sidebar)
  if (currentUser.status === 'pending') {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col antialiased selection:bg-indigo-600 selection:text-white">
        <PendingAccountView
          currentUser={currentUser}
          onRefresh={() => {
            void pullServerEvents().then(() => {
              setCurrentUser(getAuthenticatedUser());
            });
          }}
          onLogout={handleLogout}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccessLogin={(u) => {
            setCurrentUser(u);
            setActiveView('dashboard');
          }}
        />
      </div>
    );
  }

  // If account is 'suspended', block access to inside panel completely
  if (currentUser.status === 'suspended') {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col items-center justify-center p-4 antialiased">
        <div className="bg-slate-900 border border-rose-500/40 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
            <span className="text-2xl font-black">🚫</span>
          </div>
          <h2 className="text-2xl font-black text-white">Account Suspended</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your account ({currentUser.name}, {currentUser.role === 'manager' ? 'Manager' : 'Publisher'} ID: #{currentUser.accountNumber || 100}) has been temporarily suspended by network compliance.
          </p>
          {currentUser.statusReason && (
            <p className="text-xs text-rose-300/90 bg-rose-950/40 p-3 rounded-xl border border-rose-800/40 text-left">
              <strong>Reason:</strong> {currentUser.statusReason}
            </p>
          )}
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Sign Out
            </button>

          </div>
        </div>
        <AuthModal
          isOpen={isAuthModalOpen}
          initialMode={authModalMode}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccessLogin={(u) => {
            setCurrentUser(u);
            setActiveView('dashboard');
          }}
        />
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#0b0f19] text-slate-100 flex flex-col antialiased selection:bg-indigo-600 selection:text-white overflow-hidden">
      {/* Top Navbar spans 100% full width at the very top */}
      <Navbar
        currentUser={currentUser}
        onOpenContactModal={() => setIsContactModalOpen(true)}
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onSelectView={(v) => setActiveView(v)}
      />

      {/* Main Container below Navbar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar containing Admin Photo, Name, and Details under the Navbar */}
        <Sidebar
          currentUser={currentUser}
          activeView={activeView}
          onSelectView={(v) => {
            setDirectChatUserId(undefined);
            setActiveView(v);
          }}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onLogout={handleLogout}
          onOpenContactModal={() => setIsContactModalOpen(true)}
          onStartChatWithAdmin={() => {
            const admin = getAllUsers().find((u) => u.role === 'super_admin');
            if (admin) {
              setDirectChatUserId(admin.id);
              setActiveView('live_chat');
            }
          }}
        />

        {/* View Content Canvas */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6 w-full">
          {renderActiveView()}
        </main>
      </div>


      {/* Modals */}
      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        currentUser={currentUser}
      />

      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onNavigate={(v) => setActiveView(v)}
        currentUser={currentUser}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccessLogin={(u) => {
          setCurrentUser(u);
          setActiveView('dashboard');
        }}
      />
    </div>
  );
}
