import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Layers,
  Tag,
  CheckSquare,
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
  X,
  Search,
} from 'lucide-react';
import { User, UserRole, PlatformSettings, ManagerProfile } from '../types';
import { ThemeToggle } from './ThemeToggle';
import {
  getPlatformSettings,
  subscribeToStore,
  getAllUsers,
  getAllManagers,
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
  onOpenSearchModal?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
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
  onOpenSearchModal,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [settings, setSettings] = useState<PlatformSettings>(getPlatformSettings());
  const [allUsers, setAllUsers] = useState<User[]>(() => getAllUsers());
  const [managers, setManagers] = useState<ManagerProfile[]>(() => getAllManagers());
  const [counts, setCounts] = useState({ users: 0, conversions: 0, payments: 0 });
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedTelegram, setCopiedTelegram] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  useEffect(() => {
    const syncCounts = () => {
      setSettings(getPlatformSettings());
      const users = getAllUsers();
      setAllUsers(users);
      setManagers(getAllManagers());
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
  const assignedMgrId =
    currentUser.role === 'publisher'
      ? currentUser.referredByManagerId || currentUser.assignedManagerId
      : undefined;
  const matchedMgrProfile = assignedMgrId
    ? managers.find((m) => m.userId === assignedMgrId || m.id === assignedMgrId)
    : undefined;
  const matchedMgrUser = assignedMgrId
    ? allUsers.find(
        (u) =>
          u.id === assignedMgrId ||
          (matchedMgrProfile &&
            (u.id === matchedMgrProfile.userId ||
              u.email.toLowerCase() === matchedMgrProfile.email.toLowerCase()))
      )
    : undefined;
  const isManagerAssignedUser = Boolean(assignedMgrId && (matchedMgrProfile || matchedMgrUser));

  const sidebarLeader = isManagerAssignedUser
    ? {
        isManagerLeader: true,
        name: matchedMgrUser?.name || matchedMgrProfile?.name || 'Affiliate Manager',
        badge: 'নেটওয়ার্ক ম্যানেজার',
        photo:
          matchedMgrUser?.avatar ||
          matchedMgrProfile?.photo ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
        isOnline: matchedMgrUser?.isOnline ?? true,
        email: matchedMgrUser?.email || matchedMgrProfile?.email || '',
        phone: matchedMgrUser?.phone || matchedMgrProfile?.phone || '',
        telegram: matchedMgrUser?.telegram || matchedMgrProfile?.telegram || '',
        telegramUrl: (matchedMgrUser?.telegram || matchedMgrProfile?.telegram)
          ? `https://t.me/${String(matchedMgrUser?.telegram || matchedMgrProfile?.telegram).replace('@', '')}`
          : '',
        whatsapp: matchedMgrUser?.whatsapp || matchedMgrProfile?.whatsapp || '',
        whatsappUrl: (matchedMgrUser?.whatsapp || matchedMgrProfile?.whatsapp)
          ? `https://wa.me/${String(matchedMgrUser?.whatsapp || matchedMgrProfile?.whatsapp).replace(/[^0-9]/g, '')}`
          : '',
        address: matchedMgrUser?.address || matchedMgrProfile?.address || '',
        city: matchedMgrUser?.city || matchedMgrProfile?.city || '',
        state: matchedMgrUser?.state || matchedMgrProfile?.state || '',
        zipCode: matchedMgrUser?.zipCode || matchedMgrProfile?.zipCode || '',
        country: matchedMgrUser?.country || matchedMgrProfile?.country || 'Bangladesh',
      }
    : {
        isManagerLeader: false,
        name: adminProfile.fullName,
        badge: 'নেটওয়ার্ক অ্যাডমিন',
        photo: adminProfile.photo,
        isOnline: adminProfile.isOnline,
        email: adminProfile.email,
        phone: adminProfile.phone || '',
        telegram: adminProfile.telegram || '',
        telegramUrl:
          adminProfile.telegramUrl ||
          (adminProfile.telegram ? `https://t.me/${adminProfile.telegram.replace('@', '')}` : ''),
        whatsapp: adminProfile.whatsapp || '',
        whatsappUrl:
          adminProfile.whatsappUrl ||
          (adminProfile.whatsapp ? `https://wa.me/${adminProfile.whatsapp.replace(/[^0-9]/g, '')}` : ''),
        address: adminProfile.address || '',
        city: adminProfile.city || '',
        state: adminProfile.state || '',
        zipCode: adminProfile.zipCode || '',
        country: adminProfile.country || 'বাংলাদেশ',
      };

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
              { id: 'reports', label: 'Performance Reports', icon: <BarChart3 className="w-4 h-4" /> },
              { id: 'link_breakdown', label: 'Per-Link Earnings', icon: <Link2 className="w-4 h-4" /> },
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

      case 'manager': {
        const p = currentUser.permissions || {
          canApproveOffers: true,
          canApproveSmartlinks: true,
          canManagePublishers: true,
          canCreatePublishers: true,
          canDeletePublishers: true,
          canViewConversions: true,
          canViewClicks: true,
          canViewReports: true,
          canViewPayments: true,
          canAccessLiveChat: true,
          canViewInvoices: true,
          canManageCatalog: true,
        };

        const overviewItems: NavItem[] = [
          { id: 'dashboard', label: 'Manager Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        ];
        if (p.canManagePublishers || p.canCreatePublishers || p.canDeletePublishers) {
          overviewItems.push({ id: 'my_publishers', label: 'My Publishers', icon: <UserCheck className="w-4 h-4" /> });
        }
        overviewItems.push({ id: 'referral_links', label: 'Referral Invite Links', icon: <Link2 className="w-4 h-4" /> });

        const perfItems: NavItem[] = [];
        if (p.canManageCatalog || p.canApproveOffers) {
          perfItems.push({ id: 'offers', label: 'Offers Directory', icon: <Layers className="w-4 h-4" /> });
        }
        if (p.canManageCatalog || p.canApproveSmartlinks) {
          perfItems.push({ id: 'smartlinks', label: 'Smartlinks', icon: <Zap className="w-4 h-4" /> });
        }
        if (p.canViewConversions || p.canApproveOffers || p.canApproveSmartlinks) {
          perfItems.push({ id: 'conversions', label: 'My Conversions & Review', icon: <CheckSquare className="w-4 h-4" /> });
        }
        if (p.canViewReports || p.canViewClicks) {
          perfItems.push({ id: 'reports', label: 'Manager Reports', icon: <BarChart3 className="w-4 h-4" /> });
        }

        const commItems: NavItem[] = [];
        if (p.canViewPayments || p.canViewInvoices) {
          commItems.push({ id: 'payments', label: 'Payment Overview', icon: <CreditCard className="w-4 h-4" />, badge: counts.payments || undefined, badgeColor: 'bg-indigo-500' });
        }
        if (p.canAccessLiveChat) {
          commItems.push({ id: 'live_chat', label: 'Live Chat', icon: <MessageSquare className="w-4 h-4" /> });
        }
        commItems.push({ id: 'settings', label: 'Manager Profile & Address', icon: <Settings className="w-4 h-4" /> });

        const groups = [
          { section: 'OVERVIEW', items: overviewItems },
          ...(perfItems.length > 0 ? [{ section: 'PERFORMANCE', items: perfItems }] : []),
          { section: 'COMMUNICATION', items: commItems },
        ];
        return groups;
      }

      case 'publisher':
      default:
        return [
          {
            section: 'MY WORKSPACE',
            items: [
              { id: 'dashboard', label: 'Publisher Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'offers', label: 'Offers Marketplace', icon: <Layers className="w-4 h-4" /> },
              { id: 'smartlinks', label: 'Smartlinks', icon: <Zap className="w-4 h-4" /> },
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
  const effectiveCollapsed = isCollapsed && !isMobileOpen;

  const handleNavClick = (viewId: string) => {
    onSelectView(viewId);
    onCloseMobile?.();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 md:static md:relative md:z-30 flex flex-col bg-[#050608] border-r border-slate-800/80 transition-all duration-300 select-none h-full shrink-0 w-72 max-w-[85vw] ${
          isCollapsed ? 'md:w-20' : 'md:w-64'
        } ${
          isMobileOpen
            ? 'translate-x-0 shadow-2xl shadow-black/80 pointer-events-auto'
            : '-translate-x-full pointer-events-none md:pointer-events-auto md:translate-x-0'
        }`}
      >
        {/* Mobile Drawer Header Bar */}
        <div className="flex md:hidden items-center justify-between px-3.5 py-2.5 border-b border-slate-800/80 bg-[#080b12]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Navigation Menu
          </span>
          <div className="flex items-center space-x-2">
            {onOpenSearchModal && (
              <button
                type="button"
                onClick={() => {
                  onCloseMobile?.();
                  onOpenSearchModal();
                }}
                className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white flex items-center justify-center"
                title="Search"
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
            <ThemeToggle />
            <button
              type="button"
              onClick={onCloseMobile}
              className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white flex items-center justify-center"
              title="Close Menu"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapse Toggle Button (Desktop Only) */}
        <button
          onClick={onToggleCollapse}
          className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 transition-colors shadow-md z-40 hidden md:flex"
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>

        {/* TOP SECTION: Official Network Admin or Network Manager Profile Card */}
        <div className="m-2.5 admin-profile-glow-frame">
          <div className="admin-profile-surface rounded-[15px] p-3.5">
          {!effectiveCollapsed ? (
          <div className="flex flex-col items-center text-center">
            {/* Photo with Online Badge */}
            <div className="relative group cursor-pointer" onClick={() => setShowFullDetails(!showFullDetails)}>
              <img
                src={sidebarLeader.photo}
                alt={sidebarLeader.name}
                className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover shadow-lg border-2 border-indigo-400/60 admin-photo-glow group-hover:border-teal-300 transition-all"
              />
              <span
                className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-[#0b1120] ${
                  sidebarLeader.isOnline ? 'bg-emerald-400 ring-2 ring-emerald-400/40' : 'bg-slate-500'
                }`}
                title={sidebarLeader.isOnline ? 'Online now (Asia/Dhaka)' : 'Offline'}
              />
            </div>

            {/* Name */}
            <h3
              onClick={() => setShowFullDetails(!showFullDetails)}
              className="text-xs sm:text-sm font-bold text-white tracking-wide mt-2 hover:text-teal-200 cursor-pointer transition-colors"
            >
              {sidebarLeader.name}
            </h3>

            {/* Role Subtitle */}
            <div className="flex items-center space-x-1 mt-1">
              <span className="font-bengali-fancy text-[12px] font-bold tracking-wide px-3.5 py-0.5 rounded-full border border-emerald-400/50 bg-gradient-to-r from-red-700 via-rose-700 to-emerald-700 text-white shadow-md shadow-emerald-950/50">
                {sidebarLeader.badge}
              </span>
            </div>

            {/* Action Buttons: Email, Telegram, WhatsApp, & Details */}
            <div className="flex items-center space-x-2 mt-2.5">
              {/* Red Square "G" Button (Gmail / Google / Direct Mail) */}
              {sidebarLeader.email && (
                <a
                  href={`mailto:${sidebarLeader.email}?subject=Inquiry%20from%20${encodeURIComponent(currentUser.name)}`}
                  className="w-7 h-7 rounded-lg bg-[#ea4335] hover:bg-[#d93025] text-white flex items-center justify-center font-black text-xs shadow-md transition-all hover:scale-110 active:scale-95"
                  title={`Email: ${sidebarLeader.email}`}
                >
                  G
                </a>
              )}

              {/* Blue Square Telegram Button */}
              {sidebarLeader.telegram && (
                <a
                  href={sidebarLeader.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-lg bg-[#0088cc] hover:bg-[#0099e6] text-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95"
                  title={`Telegram: ${sidebarLeader.telegram}`}
                >
                  <Send className="w-3.5 h-3.5" />
                </a>
              )}

              {/* Green Square WhatsApp Button */}
              {sidebarLeader.whatsapp && (
                <a
                  href={sidebarLeader.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-lg bg-[#25D366] hover:bg-[#20ba5a] text-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95"
                  title={`WhatsApp: ${sidebarLeader.whatsapp}`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </a>
              )}

              {/* Indigo Square Details Trigger Button */}
              <button
                onClick={() => setShowFullDetails(!showFullDetails)}
                className="w-7 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95"
                title={sidebarLeader.isManagerLeader ? 'View Manager Profile' : 'View Admin Profile'}
              >
                <Headphones className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Details accordion toggle button */}
            <button
              onClick={() => setShowFullDetails(!showFullDetails)}
              className="mt-2 text-[10px] text-slate-300 hover:text-teal-200 flex items-center space-x-1 font-medium transition-colors"
            >
              <span>{showFullDetails ? 'Hide Info' : 'Show All Profile Info'}</span>
              {showFullDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {/* EXPANDED FULL DETAILS DRAWER WITH ALL CONTACT & ADDRESS DETAILS */}
            {showFullDetails && (
              <div className="mt-3 w-full p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-left space-y-2 text-[11px] animate-in fade-in duration-200 shadow-xl">
                {/* Official Email with copy */}
                {sidebarLeader.email && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Official Email</span>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-slate-200 truncate font-mono text-[10px]">{sidebarLeader.email}</span>
                      <button
                        onClick={() => handleCopy(sidebarLeader.email, 'email')}
                        className="p-1 text-slate-400 hover:text-indigo-300"
                        title="Copy email"
                      >
                        {copiedEmail ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Phone */}
                {sidebarLeader.phone && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Phone / Mobile</span>
                    <span className="text-slate-200 font-mono text-[10px] block mt-0.5">{sidebarLeader.phone}</span>
                  </div>
                )}

                {/* Telegram */}
                {sidebarLeader.telegram && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Telegram</span>
                    <div className="flex items-center justify-between mt-0.5">
                      <a
                        href={sidebarLeader.telegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:underline flex items-center space-x-1"
                      >
                        <span>{sidebarLeader.telegram}</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                      </a>
                    </div>
                  </div>
                )}

                {/* WhatsApp */}
                {sidebarLeader.whatsapp && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">WhatsApp</span>
                    <div className="flex items-center justify-between mt-0.5">
                      <a
                        href={sidebarLeader.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-400 hover:underline flex items-center space-x-1"
                      >
                        <span>{sidebarLeader.whatsapp}</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                      </a>
                    </div>
                  </div>
                )}

                {/* Full Address Details (সকল ঠিকানা) */}
                {(sidebarLeader.address || sidebarLeader.city || sidebarLeader.state || sidebarLeader.zipCode || sidebarLeader.country) && (
                  <div className="pt-1.5 border-t border-slate-800/80 space-y-0.5">
                    <span className="text-[9px] uppercase font-bold text-rose-400 tracking-wider block">
                      অফিসিয়াল ঠিকানা (Address)
                    </span>
                    {sidebarLeader.address && (
                      <p className="text-[10px] font-semibold text-white leading-snug">{sidebarLeader.address}</p>
                    )}
                    <p className="text-[10px] text-slate-400 leading-snug">
                      {sidebarLeader.city ? `শহর: ${sidebarLeader.city}` : ''}
                      {sidebarLeader.state ? `${sidebarLeader.city ? ' • ' : ''}বিভাগ: ${sidebarLeader.state}` : ''}
                      {sidebarLeader.zipCode ? `${sidebarLeader.city || sidebarLeader.state ? ' • ' : ''}কোড: ${sidebarLeader.zipCode}` : ''}
                      {sidebarLeader.country ? `${sidebarLeader.city || sidebarLeader.state || sidebarLeader.zipCode ? ' • ' : ''}দেশ: ${sidebarLeader.country}` : ''}
                    </p>
                  </div>
                )}

                {/* Edit Profile Link (for Super Admin) or Direct Support Contact */}
                {currentUser.role === 'super_admin' ? (
                  <button
                    onClick={() => handleNavClick('settings')}
                    className="w-full mt-1.5 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-[10px] font-bold flex items-center justify-center space-x-1 transition-colors"
                  >
                    <Settings className="w-3 h-3 mr-1 text-indigo-400" />
                    <span>প্রোফাইল এডিট করুন</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      onCloseMobile?.();
                      onOpenContactModal && onOpenContactModal();
                    }}
                    className="w-full mt-1.5 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-[10px] font-bold flex items-center justify-center space-x-1 transition-colors"
                  >
                    <Headphones className="w-3 h-3 mr-1 text-indigo-400" />
                    <span>
                      {sidebarLeader.isManagerLeader
                        ? 'ম্যানেজারের সাথে সরাসরি যোগাযোগ'
                        : 'অ্যাডমিনের সাথে সরাসরি যোগাযোগ'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Collapsed View: Compact Avatar with Online Dot */
          <div className="flex flex-col items-center">
            <div
              className="relative cursor-pointer group"
              onClick={onToggleCollapse}
              title={`${sidebarLeader.badge}: ${sidebarLeader.name} (${sidebarLeader.email})`}
            >
              <img
                src={sidebarLeader.photo}
                alt={sidebarLeader.name}
                className="w-10 h-10 rounded-xl object-cover border border-indigo-500/50 group-hover:scale-105 transition-transform"
              />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#0b0f1a] ${
                  sidebarLeader.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                }`}
              />
            </div>
            {/* Quick mini contact icon buttons when collapsed */}
            <div className="flex flex-col items-center space-y-1.5 mt-2">
              {sidebarLeader.email && (
                <a
                  href={`mailto:${sidebarLeader.email}`}
                  className="w-6 h-6 rounded-md bg-[#ea4335] text-white flex items-center justify-center text-[10px] font-black shadow hover:scale-110"
                  title={`Email: ${sidebarLeader.email}`}
                >
                  G
                </a>
              )}
              {sidebarLeader.telegram && (
                <a
                  href={sidebarLeader.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-6 h-6 rounded-md bg-[#0088cc] text-white flex items-center justify-center text-[10px] shadow hover:scale-110"
                  title={`Telegram: ${sidebarLeader.telegram}`}
                >
                  <Send className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        )}
          </div>
        </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group, idx) => (
          <div key={idx} className="space-y-1">
            {!effectiveCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                {group.section}
              </p>
            )}
            {group.items.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  title={effectiveCollapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    effectiveCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } py-2.5 md:py-2 rounded-xl text-xs font-semibold transition-all group ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600/90 to-purple-600/90 text-white shadow-lg shadow-indigo-600/25'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <span
                      className={`transition-colors shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-400'
                      }`}
                    >
                      {item.icon}
                    </span>
                    {!effectiveCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!effectiveCollapsed && item.badge && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white shrink-0 ${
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
          onClick={() => {
            onCloseMobile?.();
            onLogout();
          }}
          className={`w-full flex items-center ${
            effectiveCollapsed ? 'justify-center' : 'space-x-2 px-3'
          } py-2.5 md:py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!effectiveCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
    </>
  );
};
