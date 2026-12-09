import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Layers,
  Tag,
  CheckSquare,
  MousePointer,
  BarChart3,
  CreditCard,
  History,
  MessageSquare,
  ShieldAlert,
  Cpu,
  FileText,
  Settings,
  UserCheck,
  Link2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Flame,
  HelpCircle,
  FolderTree,
  Mail,
  Send,
  MessageCircle,
  Shield,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ExternalLink,
  Headphones,
  Sparkles,
  Receipt,
  Zap,
  Terminal,
} from 'lucide-react';
import { User, UserRole, PlatformSettings } from '../types';
import {
  getPlatformSettings,
  subscribeToStore,
  getAllUsers,
  getAllConversions,
  getPaymentRequests,
} from '../lib/storage';

interface SidebarProps {
  currentUser: User;
  activeView: string;
  onSelectView: (view: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onLogout: () => void;
  onOpenContactModal?: () => void;
  onStartChatWithAdmin?: () => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  badgeColor?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeView,
  onSelectView,
  isCollapsed,
  onToggleCollapse,
  onLogout,
  onOpenContactModal,
  onStartChatWithAdmin,
}) => {
  const [settings, setSettings] = useState<PlatformSettings>(getPlatformSettings());
  const [counts, setCounts] = useState({ users: 0, conversions: 0, payments: 0 });
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedTelegram, setCopiedTelegram] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  useEffect(() => {
    const syncCounts = () => {
      setSettings(getPlatformSettings());
      const users = getAllUsers();
      const conversions = getAllConversions();
      const payments = getPaymentRequests();
      const isAdmin = currentUser.role === 'super_admin';
      const isMgr = currentUser.role === 'manager';
      const scopedUsers = isAdmin
        ? users
        : isMgr
        ? users.filter(
            (u) =>
              u.role === 'publisher' &&
              (u.assignedManagerId === currentUser.id || u.referredByManagerId === currentUser.id)
          )
        : [];
      const scopedPayments = isAdmin
        ? payments
        : payments.filter((p) => p.publisherId === currentUser.id);
      const scopedConversions = isAdmin
        ? conversions
        : conversions.filter((c) => c.publisherId === currentUser.id);
      setCounts({
        users: scopedUsers.filter((u) => u.status === 'pending').length,
        conversions: scopedConversions.filter((c) => c.status === 'pending').length,
        payments: scopedPayments.filter((p) => p.status === 'pending').length,
      });
    };
    syncCounts();
    const unsub = subscribeToStore(syncCounts);
    return () => unsub();
  }, [currentUser.id, currentUser.role]);

  const adminProfile = settings.adminProfile;

  const handleCopy = (text: string, type: 'email' | 'telegram' | 'whatsapp') => {
    navigator.clipboard.writeText(text);
    if (type === 'email') {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } else if (type === 'telegram') {
      setCopiedTelegram(true);
      setTimeout(() => setCopiedTelegram(false), 2000);
    } else {
      setCopiedWhatsApp(true);
      setTimeout(() => setCopiedWhatsApp(false), 2000);
    }
  };

  const getNavItems = (role: UserRole): { section: string; items: NavItem[] }[] => {
    switch (role) {
      case 'super_admin':
        return [
          {
            section: 'CORE PLATFORM',
            items: [
              { id: 'dashboard', label: 'Admin Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'users', label: 'Users & Publishers', icon: <Users className="w-4 h-4" />, badge: counts.users || undefined, badgeColor: 'bg-indigo-500' },
              { id: 'managers', label: 'Managers', icon: <Briefcase className="w-4 h-4" /> },
            ],
          },
          {
            section: 'OFFERS & TRACKING',
            items: [
              { id: 'offers', label: 'Offers Marketplace', icon: <Layers className="w-4 h-4" /> },
              { id: 'smartlinks', label: 'Smartlinks', icon: <Zap className="w-4 h-4" /> },
              { id: 'conversions', label: 'Conversions', icon: <CheckSquare className="w-4 h-4" />, badge: counts.conversions || undefined, badgeColor: 'bg-indigo-500' },
              { id: 'click_tracking', label: 'Click Tracking', icon: <MousePointer className="w-4 h-4" /> },
              { id: 'reports', label: 'Performance Reports', icon: <BarChart3 className="w-4 h-4" /> },
            ],
          },
          {
            section: 'FINANCE & COMMUNICATIONS',
            items: [
              { id: 'payments', label: 'Payment Requests', icon: <CreditCard className="w-4 h-4" />, badge: counts.payments || undefined, badgeColor: 'bg-indigo-500' },
              { id: 'invoices', label: 'Invoice Management', icon: <FileText className="w-4 h-4" /> },
              { id: 'live_chat', label: 'Live Chat', icon: <MessageSquare className="w-4 h-4" /> },
            ],
          },
          {
            section: 'SECURITY & SYSTEM',
            items: [
              { id: 'fraud', label: 'Fraud Monitoring', icon: <ShieldAlert className="w-4 h-4" /> },
              { id: 'audit_logs', label: 'Audit Logs', icon: <FileText className="w-4 h-4" /> },
              { id: 'postback_settings', label: 'Postback Settings', icon: <Terminal className="w-4 h-4" /> },
              { id: 'settings', label: 'Admin Profile & Settings', icon: <Settings className="w-4 h-4" /> },
            ],
          },
        ];

      case 'manager':
        return [
          {
            section: 'OVERVIEW',
            items: [
              { id: 'dashboard', label: 'Manager Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'my_publishers', label: 'My Publishers', icon: <UserCheck className="w-4 h-4" /> },
              { id: 'referral_links', label: 'Referral Invite Links', icon: <Link2 className="w-4 h-4" /> },
            ],
          },
          {
            section: 'PERFORMANCE',
            items: [
              { id: 'offers', label: 'Offers Directory', icon: <Layers className="w-4 h-4" /> },
              { id: 'smartlinks', label: 'Smartlinks', icon: <Zap className="w-4 h-4" /> },
              { id: 'click_tracking', label: 'My Click Tracking', icon: <MousePointer className="w-4 h-4" /> },
              { id: 'conversions', label: 'My Conversions & Review', icon: <CheckSquare className="w-4 h-4" /> },
              { id: 'reports', label: 'Manager Reports', icon: <BarChart3 className="w-4 h-4" /> },
            ],
          },
          {
            section: 'COMMUNICATION',
            items: [
              { id: 'payments', label: 'Payment Overview', icon: <CreditCard className="w-4 h-4" />, badge: counts.payments || undefined, badgeColor: 'bg-indigo-500' },
              { id: 'live_chat', label: 'Live Chat', icon: <MessageSquare className="w-4 h-4" /> },
              { id: 'settings', label: 'Manager Profile & Address', icon: <Settings className="w-4 h-4" /> },
            ],
          },
        ];

      case 'publisher':
      default:
        return [
          {
            section: 'MY WORKSPACE',
            items: [
              { id: 'dashboard', label: 'Publisher Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'offers', label: 'Offers Marketplace', icon: <Layers className="w-4 h-4" /> },
              { id: 'smartlinks', label: 'Smartlinks', icon: <Zap className="w-4 h-4" /> },
              { id: 'click_tracking', label: 'Tracking & Test Postback', icon: <Link2 className="w-4 h-4" /> },
            ],
          },
          {
            section: 'RESULTS & EARNINGS',
            items: [
              { id: 'conversions', label: 'My Conversions', icon: <CheckSquare className="w-4 h-4" /> },
              { id: 'reports', label: 'Analytics & Reports', icon: <BarChart3 className="w-4 h-4" /> },
              { id: 'payments', label: 'Withdrawal & Ledger', icon: <CreditCard className="w-4 h-4" /> },
              { id: 'my_invoices', label: 'My Invoices', icon: <Receipt className="w-4 h-4" /> },
            ],
          },
          {
            section: 'ASSISTANCE',
            items: [
              { id: 'live_chat', label: 'Live Chat & Support', icon: <MessageSquare className="w-4 h-4" /> },
              { id: 'settings', label: 'Account Profile & Address', icon: <Settings className="w-4 h-4" /> },
            ],
          },
        ];
    }
  };

  const navGroups = getNavItems(currentUser.role);

  return (
    <aside
      className={`relative z-30 flex flex-col bg-[#050608] border-r border-slate-800/80 transition-all duration-300 select-none h-full shrink-0 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Faded Brand Name */}
      <div className="absolute top-4 left-6 pointer-events-none opacity-[0.08] select-none text-2xl font-black text-white tracking-widest rotate-90 transform origin-left">
        {settings.brandName || 'CLICK☄DEALER'}
      </div>
      {/* Collapse Toggle Button */}
      <button
        onClick={onToggleCollapse}
        className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 transition-colors shadow-md z-40 hidden md:flex"
      >
        {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      {/* TOP SECTION: Official Admin Profile Card with Name, Photo, and Complete Address (As in screenshot) */}
      <div className="p-3.5 border-b border-slate-800/80 bg-gradient-to-b from-slate-900/90 to-[#0b0f1a]">
        {!isCollapsed ? (
          <div className="flex flex-col items-center text-center">
            {/* Admin Photo with Online Badge */}
            <div className="relative group cursor-pointer" onClick={() => setShowFullDetails(!showFullDetails)}>
              <img
                src={adminProfile.photo}
                alt={adminProfile.fullName}
                className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover shadow-lg border-2 border-indigo-500/40 group-hover:border-indigo-400 transition-all"
              />
              <span
                className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-[#0b0f1a] ${
                  adminProfile.isOnline ? 'bg-emerald-500 ring-2 ring-emerald-500/40' : 'bg-slate-500'
                }`}
                title={adminProfile.isOnline ? 'Online now (Asia/Dhaka)' : 'Offline'}
              />
            </div>

            {/* Name */}
            <h3
              onClick={() => setShowFullDetails(!showFullDetails)}
              className="text-xs sm:text-sm font-bold text-white tracking-wide mt-2 hover:text-indigo-300 cursor-pointer transition-colors"
            >
              {adminProfile.fullName}
            </h3>

            {/* Role Subtitle */}
            <div className="flex items-center space-x-1 mt-0.5">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full border bg-rose-500/10 text-rose-300 border-rose-500/30">
                Network ☄Admin
              </span>
            </div>

            {/* Action Buttons: Email, Telegram, WhatsApp, & Details */}
            <div className="flex items-center space-x-2 mt-2.5">
              {/* Red Square "G" Button (Gmail / Google / Direct Mail) */}
              <a
                href={`mailto:${adminProfile.email}?subject=ClickDealer%20Inquiry%20from%20${encodeURIComponent(currentUser.name)}`}
                className="w-7 h-7 rounded-lg bg-[#ea4335] hover:bg-[#d93025] text-white flex items-center justify-center font-black text-xs shadow-md transition-all hover:scale-110 active:scale-95"
                title={`Email: ${adminProfile.email}`}
              >
                G
              </a>

              {/* Blue Square Telegram Button */}
              {adminProfile.telegram && (
                <a
                  href={adminProfile.telegramUrl || `https://t.me/${adminProfile.telegram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-lg bg-[#0088cc] hover:bg-[#0099e6] text-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95"
                  title={`Telegram: ${adminProfile.telegram}`}
                >
                  <Send className="w-3.5 h-3.5" />
                </a>
              )}

              {/* Green Square WhatsApp Button */}
              {adminProfile.whatsapp && (
                <a
                  href={adminProfile.whatsappUrl || `https://wa.me/${adminProfile.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-lg bg-[#25D366] hover:bg-[#20ba5a] text-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95"
                  title={`WhatsApp: ${adminProfile.whatsapp}`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </a>
              )}

              {/* Indigo Square Details Trigger Button */}
              <button
                onClick={() => setShowFullDetails(!showFullDetails)}
                className="w-7 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95"
                title="View Admin Profile"
              >
                <Headphones className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Details accordion toggle button */}
            <button
              onClick={() => setShowFullDetails(!showFullDetails)}
              className="mt-2 text-[10px] text-slate-400 hover:text-indigo-300 flex items-center space-x-1 font-medium transition-colors"
            >
              <span>{showFullDetails ? 'Hide Info' : 'Show All Profile Info'}</span>
              {showFullDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {/* EXPANDED FULL DETAILS DRAWER WITH ALL ADMIN ADDRESS DETAILS */}
            {showFullDetails && (
              <div className="mt-3 w-full p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-left space-y-2 text-[11px] animate-in fade-in duration-200 shadow-xl">
                {/* Official Email with copy */}
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Official Email</span>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-slate-200 truncate font-mono text-[10px]">{adminProfile.email}</span>
                    <button
                      onClick={() => handleCopy(adminProfile.email, 'email')}
                      className="p-1 text-slate-400 hover:text-indigo-300"
                      title="Copy email"
                    >
                      {copiedEmail ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                {/* Phone */}
                {adminProfile.phone && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Phone / Mobile</span>
                    <span className="text-slate-200 font-mono text-[10px] block mt-0.5">{adminProfile.phone}</span>
                  </div>
                )}

                {/* Telegram */}
                {adminProfile.telegram && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Telegram</span>
                    <div className="flex items-center justify-between mt-0.5">
                      <a
                        href={adminProfile.telegramUrl || `https://t.me/${adminProfile.telegram.replace('@', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:underline flex items-center space-x-1"
                      >
                        <span>{adminProfile.telegram}</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                      </a>
                    </div>
                  </div>
                )}

                {/* WhatsApp */}
                {adminProfile.whatsapp && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">WhatsApp</span>
                    <div className="flex items-center justify-between mt-0.5">
                      <a
                        href={adminProfile.whatsappUrl || `https://wa.me/${adminProfile.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-400 hover:underline flex items-center space-x-1"
                      >
                        <span>{adminProfile.whatsapp}</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                      </a>
                    </div>
                  </div>
                )}

                {/* Edit Profile Link (for Super Admin) or Support Contact */}
                {currentUser.role === 'super_admin' ? (
                  <button
                    onClick={() => onSelectView('settings')}
                    className="w-full mt-1.5 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-[10px] font-bold flex items-center justify-center space-x-1 transition-colors"
                  >
                    <Settings className="w-3 h-3 mr-1 text-indigo-400" />
                    <span>প্রোফাইল এডিট করুন</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onOpenContactModal && onOpenContactModal()}
                    className="w-full mt-1.5 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-[10px] font-bold flex items-center justify-center space-x-1 transition-colors"
                  >
                    <Headphones className="w-3 h-3 mr-1 text-indigo-400" />
                    <span>অ্যাডমিনের সাথে সরাসরি যোগাযোগ</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Collapsed View: Compact Admin Avatar with Online Dot */
          <div className="flex flex-col items-center">
            <div
              className="relative cursor-pointer group"
              onClick={onToggleCollapse}
              title={`Network Admin: ${adminProfile.fullName} (${adminProfile.email})`}
            >
              <img
                src={adminProfile.photo}
                alt={adminProfile.fullName}
                className="w-10 h-10 rounded-xl object-cover border border-indigo-500/50 group-hover:scale-105 transition-transform"
              />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#0b0f1a] ${
                  adminProfile.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                }`}
              />
            </div>
            {/* Quick mini contact icon buttons when collapsed */}
            <div className="flex flex-col items-center space-y-1.5 mt-2">
              <a
                href={`mailto:${adminProfile.email}`}
                className="w-6 h-6 rounded-md bg-[#ea4335] text-white flex items-center justify-center text-[10px] font-black shadow hover:scale-110"
                title={`Email: ${adminProfile.email}`}
              >
                G
              </a>
              {adminProfile.telegram && (
                <a
                  href={adminProfile.telegramUrl || `https://t.me/${adminProfile.telegram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-6 h-6 rounded-md bg-[#0088cc] text-white flex items-center justify-center text-[10px] shadow hover:scale-110"
                  title={`Telegram: ${adminProfile.telegram}`}
                >
                  <Send className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group, idx) => (
          <div key={idx} className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                {group.section}
              </p>
            )}
            {group.items.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectView(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } py-2 rounded-xl text-xs font-semibold transition-all group ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600/90 to-purple-600/90 text-white shadow-lg shadow-indigo-600/25'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span
                      className={`transition-colors ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-400'
                      }`}
                    >
                      {item.icon}
                    </span>
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!isCollapsed && item.badge && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white ${
                        item.badgeColor || 'bg-indigo-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer Info & Logout */}
      <div className="p-3 border-t border-slate-800/80">
        <button
          onClick={onLogout}
          className={`w-full flex items-center ${
            isCollapsed ? 'justify-center' : 'space-x-2 px-3'
          } py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors`}
        >
          <LogOut className="w-4 h-4" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};
