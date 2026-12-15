import React, { useState, useEffect } from 'react';
import {
  Flame,
  Search,
  Bell,
  Clock,
  Shield,
  UserCheck,
  Briefcase,
  ChevronDown,
  RefreshCw,
  LogOut,
  Headphones,
  CheckCircle,
  ExternalLink,
  Sliders,
  DollarSign,
  AlertCircle,
  MapPin,
  Phone,
  Mail,
  Copy,
  Check,
  Edit2,
  X,
  Globe,
  Sparkles,
  Lock,
  Menu,
} from 'lucide-react';
import { User, UserRole, PlatformSettings } from '../types';
import { ThemeToggle } from './ThemeToggle';
import { BalanceDisplay } from './BalanceDisplay';
import { BrandName3D } from './BrandName3D';
import {
  getCurrentUser,
  getAllUsers,
  setCurrentUserId,
  getAsiaDhakaTimeString,
  getAsiaDhakaCurrentDateString,
  getPlatformSettings,
  checkDailyResetAsiaDhaka,
  subscribeToStore,
  toggleAdminOnlineStatus,
} from '../lib/storage';


interface NavbarProps {
  currentUser: User;
  onOpenContactModal: () => void;
  onOpenSearchModal: () => void;
  onOpenAuthModal: () => void;
  onSelectView: (view: string) => void;
  sidebarPosition?: 'side' | 'top';
  onToggleSidebarPosition?: () => void;
  isMobileSidebarOpen?: boolean;
  onToggleMobileSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onOpenContactModal,
  onOpenSearchModal,
  onOpenAuthModal,
  onSelectView,
  isMobileSidebarOpen = false,
  onToggleMobileSidebar,
}) => {
  const [dhakaTime, setDhakaTime] = useState<string>(getAsiaDhakaTimeString());
  const [dhakaDate, setDhakaDate] = useState<string>(getAsiaDhakaCurrentDateString());
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>(getAllUsers());
  const [adminPassPromptTarget, setAdminPassPromptTarget] = useState<User | null>(null);
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminPassError, setAdminPassError] = useState('');
  const [settings, setSettings] = useState<PlatformSettings>(() => getPlatformSettings());
  const isSuperAdmin = currentUser.role === 'super_admin';

  useEffect(() => {
    const timer = setInterval(() => {
      setDhakaTime(getAsiaDhakaTimeString());
      setDhakaDate(getAsiaDhakaCurrentDateString());
      checkDailyResetAsiaDhaka();
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setAllUsers(getAllUsers());
      setSettings(getPlatformSettings());
    });
    return () => unsub();
  }, []);

  const handleRoleSwitch = (targetUser: User) => {
    if (targetUser.role === 'super_admin' && currentUser.role !== 'super_admin') {
      setAdminPassPromptTarget(targetUser);
      setAdminPassInput('');
      setAdminPassError('');
      setShowRoleMenu(false);
      return;
    }
    setCurrentUserId(targetUser.id);
    setShowRoleMenu(false);
  };

  const handleConfirmAdminPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassPromptTarget) return;

    const entered = adminPassInput.trim();
    const correctPassword = adminPassPromptTarget.password || 'Clickdealeradmin@#7080';
    if (entered === correctPassword) {
      setCurrentUserId(adminPassPromptTarget.id);
      setAdminPassPromptTarget(null);
      setAdminPassInput('');
      setAdminPassError('');
    } else {
      setAdminPassError('ভুল পাসওয়ার্ড! সঠিক অ্যাডমিন পাসওয়ার্ড প্রদান করুন।');
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'super_admin':
        return {
          label: 'Super Admin',
          bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
          icon: <Shield className="w-3.5 h-3.5 text-rose-400 mr-1" />,
        };
      case 'manager':
        return {
          label: 'Affiliate Manager',
          bg: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
          icon: <Briefcase className="w-3.5 h-3.5 text-purple-400 mr-1" />,
        };
      case 'publisher':
        return {
          label: 'Publisher (Active)',
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
          icon: <UserCheck className="w-3.5 h-3.5 text-emerald-400 mr-1" />,
        };
      case 'support':
        return {
          label: 'Support Staff',
          bg: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
          icon: <Headphones className="w-3.5 h-3.5 text-sky-400 mr-1" />,
        };
    }
  };

  const roleMeta = getRoleBadge(currentUser.role)!;

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0d1322]/90 backdrop-blur-md border-b border-slate-800/80 px-2.5 sm:px-6 py-2 sm:py-2.5 transition-all">
      <div className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Mobile Menu Button + Brand & Logo */}
        <div className="flex items-center space-x-2 min-w-0">
          {onToggleMobileSidebar && (
            <button
              type="button"
              onClick={onToggleMobileSidebar}
              className="md:hidden w-10 h-10 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-200 hover:bg-slate-800 hover:text-white flex items-center justify-center shrink-0 transition-colors"
              aria-label={isMobileSidebarOpen ? 'Close menu' : 'Open menu'}
              title={isMobileSidebarOpen ? 'Close Menu' : 'Open Menu'}
            >
              {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <div
            onClick={() => onSelectView('dashboard')}
            className="flex items-center space-x-2 sm:space-x-2.5 cursor-pointer group min-w-0"
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelectView('dashboard');
              }}
              className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[1.5px] shadow-lg shadow-indigo-500/25 transition-transform group-hover:scale-105 shrink-0"
            >
              <div className="w-full h-full bg-[#0b0f19] rounded-[10px] flex items-center justify-center overflow-hidden">
                {settings.brandLogo ? (
                  <img
                    src={settings.brandLogo}
                    alt={settings.brandName || 'Brand Logo'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg sm:text-xl leading-none">☄</span>
                )}
              </div>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelectView('dashboard');
              }}
              className="text-left min-w-0 max-w-[115px] min-[390px]:max-w-[155px] sm:max-w-none"
            >
              <div className="flex items-center min-w-0">
                <BrandName3D name={settings.brandName || 'CLICK☄DEALER'} size="md" truncate />
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block tracking-wide truncate">
                {settings.brandTagline || 'PERFORMANCE AFFILIATE NETWORK'}
              </p>
            </button>
          </div>
        </div>

        {/* Global Search Bar Trigger (Desktop) */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
          <button
            onClick={onOpenSearchModal}
            className="w-full flex items-center justify-between px-3.5 py-1.5 text-xs text-slate-400 bg-slate-900/80 hover:bg-slate-850 border border-slate-800 rounded-lg transition-colors group shadow-inner"
          >
            <div className="flex items-center space-x-2">
              <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-400" />
              <span>Search offers, publishers, click IDs, conversions...</span>
            </div>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Action Icons & Profile */}
        <div className="flex items-center space-x-1.5 sm:space-x-3.5 shrink-0">
          {/* Mobile Search Icon */}
          <button
            type="button"
            onClick={onOpenSearchModal}
            className="md:hidden w-9 h-9 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
            title="Search"
            aria-label="Search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Live Asia/Dhaka Time Display */}
          <div
            className="hidden lg:flex items-center space-x-2 px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800/80 text-xs text-slate-300 shadow-sm"
            title="Server timezone: Asia/Dhaka (UTC+6) - Midnight reset automatically occurs at 12:00 AM BD time"
          >
            <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse-slow" />
            <div className="flex flex-col text-right">
              <span className="font-mono font-medium text-slate-200 text-[11px] leading-none">
                {dhakaTime}
              </span>
              <span className="text-[9px] text-slate-400 leading-tight">Dhaka (UTC+6)</span>
            </div>
          </div>

          {/* Theme & Balance Container */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <BalanceDisplay user={currentUser} />
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
          </div>

          {/* Contact Admin or Manager Button */}
          <button
            onClick={onOpenContactModal}
            className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 transition-all hover:scale-102"
            title={
              currentUser.role === 'publisher' &&
              Boolean(currentUser.assignedManagerId || currentUser.referredByManagerId)
                ? 'View Network Manager contacts and physical address'
                : 'View Admin Support contacts and physical address'
            }
          >
            <Headphones className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">
              {currentUser.role === 'publisher' &&
              Boolean(currentUser.assignedManagerId || currentUser.referredByManagerId)
                ? 'Manager Support'
                : 'Admin Support'}
            </span>
          </button>

          {/* Quick Role Switcher Dropdown (Available for testing all demo users and managers) */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className={`flex items-center space-x-1 sm:space-x-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all ${roleMeta.bg} hover:brightness-110`}
              title="Switch demo persona to test Super Admin, Manager, and Publisher views"
            >
              {roleMeta.icon}
              <span className="hidden md:inline">{roleMeta.label}</span>
              <span className="text-[10px] font-mono bg-slate-900/60 text-slate-200 px-1 sm:px-1.5 py-0.2 rounded font-bold border border-slate-700/60">
                #{currentUser.accountNumber || 100}
              </span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-1rem)] max-w-[336px] bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-2.5 py-1.5 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Switch Role / User</span>
                  <span className="text-[10px] text-indigo-400">All Accounts Active</span>
                </div>
                <div className="py-1 space-y-1 max-h-80 overflow-y-auto divide-y divide-slate-800/40">
                  {/* Managers Section */}
                  <div className="pt-1">
                    <span className="px-2.5 py-1 text-[10px] font-bold text-purple-400 uppercase tracking-wider block">
                      Affiliate Managers (ম্যানেজার)
                    </span>
                    {allUsers
                      .filter((u) => u.role === 'manager')
                      .map((u) => {
                        const isSelected = u.id === currentUser.id;
                        return (
                          <button
                            key={u.id}
                            onClick={() => handleRoleSwitch(u)}
                            className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors my-0.5 ${
                              isSelected
                                ? 'bg-purple-600/20 text-white border border-purple-500/40'
                                : 'text-slate-300 hover:bg-slate-800/80'
                            }`}
                          >
                            <img
                              src={u.avatar}
                              alt={u.name}
                              className="w-7 h-7 rounded-full object-cover border border-slate-700 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-1.5">
                                <p className="font-medium truncate text-slate-200">{u.name}</p>
                                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-purple-950/60 text-purple-300 font-bold border border-purple-800/60 shrink-0">
                                  #{u.accountNumber || 100}
                                </span>
                              </div>
                              <div className="flex items-center space-x-1.5 text-[10px] text-slate-400">
                                <span className="text-purple-300 font-medium">{u.email}</span>
                                <span>•</span>
                                <span
                                  className={`capitalize ${
                                    u.status === 'active'
                                      ? 'text-emerald-400'
                                      : u.status === 'pending'
                                      ? 'text-amber-400'
                                      : 'text-rose-400'
                                  }`}
                                >
                                  {u.status}
                                </span>
                              </div>
                            </div>
                            {isSelected && <CheckCircle className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                          </button>
                        );
                      })}
                  </div>

                  {/* Publishers Section */}
                  <div className="pt-1.5">
                    <span className="px-2.5 py-1 text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                      Publishers & Users (ইউজার)
                    </span>
                    {allUsers
                      .filter((u) => u.role === 'publisher')
                      .map((u) => {
                        const isSelected = u.id === currentUser.id;
                        return (
                          <button
                            key={u.id}
                            onClick={() => handleRoleSwitch(u)}
                            className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors my-0.5 ${
                              isSelected
                                ? 'bg-emerald-600/20 text-white border border-emerald-500/40'
                                : 'text-slate-300 hover:bg-slate-800/80'
                            }`}
                          >
                            <img
                              src={u.avatar}
                              alt={u.name}
                              className="w-7 h-7 rounded-full object-cover border border-slate-700 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-1.5">
                                <p className="font-medium truncate text-slate-200">{u.name}</p>
                                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-950/60 text-emerald-300 font-bold border border-emerald-800/60 shrink-0">
                                  #{u.accountNumber || 100}
                                </span>
                              </div>
                              <div className="flex items-center space-x-1.5 text-[10px] text-slate-400">
                                <span className="truncate text-slate-400">{u.email}</span>
                                <span>•</span>
                                <span
                                  className={`capitalize ${
                                    u.status === 'active'
                                      ? 'text-emerald-400'
                                      : u.status === 'pending'
                                      ? 'text-amber-400'
                                      : 'text-rose-400'
                                  }`}
                                >
                                  {u.status}
                                </span>
                              </div>
                            </div>
                            {isSelected && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </button>
                        );
                      })}
                  </div>

                  {/* Super Admin Section (Protected) */}
                  <div className="pt-1.5">
                    <span className="px-2.5 py-1 text-[10px] font-bold text-rose-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Super Admin (পাসওয়ার্ড সুরক্ষিত)</span>
                      <Lock className="w-3 h-3 text-rose-400" />
                    </span>
                    {allUsers
                      .filter((u) => u.role === 'super_admin')
                      .map((u) => {
                        const isSelected = u.id === currentUser.id;
                        return (
                          <button
                            key={u.id}
                            onClick={() => handleRoleSwitch(u)}
                            className={`w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-colors my-0.5 ${
                              isSelected
                                ? 'bg-rose-600/20 text-white border border-rose-500/40'
                                : 'text-slate-300 hover:bg-slate-800/80'
                            }`}
                          >
                            <img
                              src={u.avatar}
                              alt={u.name}
                              className="w-7 h-7 rounded-full object-cover border border-slate-700 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-1.5">
                                <p className="font-medium truncate text-slate-200">{u.name}</p>
                                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-rose-950/60 text-rose-300 font-bold border border-rose-800/60 shrink-0">
                                  #{u.accountNumber || 100}
                                </span>
                              </div>
                              <div className="flex items-center space-x-1 text-[10px] text-slate-400">
                                <span className="text-rose-300 font-medium truncate">{u.email}</span>
                              </div>
                            </div>
                            {isSelected ? (
                              <CheckCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            ) : (
                              <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-800/80 px-2 flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">New publisher?</span>
                  <button
                    onClick={() => {
                      setShowRoleMenu(false);
                      onOpenAuthModal();
                    }}
                    className="text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    Register Account
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar & Name */}
          <div
            onClick={() => onSelectView('settings')}
            className="flex items-center space-x-2 pl-1.5 sm:pl-2 border-l border-slate-800 cursor-pointer group hover:opacity-95 transition-opacity shrink-0"
            title="Profile & Settings"
          >
            <div className="relative">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full object-cover border-2 border-indigo-500/40 group-hover:border-indigo-400 transition-colors shadow-sm shrink-0"
              />
              <button
                type="button"
                onClick={(e) => {
                  if (currentUser.role === 'super_admin') {
                    e.stopPropagation();
                    toggleAdminOnlineStatus(undefined, currentUser);
                  }
                }}
                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#0b0f19] ${
                  currentUser.isOnline ? 'bg-emerald-500 ring-1 ring-emerald-500/50' : 'bg-slate-500'
                } ${currentUser.role === 'super_admin' ? 'cursor-pointer hover:scale-125 transition-transform' : ''}`}
                title={
                  currentUser.role === 'super_admin'
                    ? `Admin: ${currentUser.isOnline ? 'Online' : 'Offline'} (Click to toggle)`
                    : currentUser.isOnline
                    ? 'Online'
                    : 'Offline'
                }
              />
            </div>

            <div className="hidden xl:block text-left">
              <div className="flex items-center space-x-1.5">
                <p className="text-xs font-semibold text-slate-200 leading-tight truncate max-w-[120px] group-hover:text-indigo-300 transition-colors">
                  {currentUser.name}
                </p>
                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold shrink-0">
                  #{currentUser.accountNumber || 100}
                </span>
              </div>
              <div className="flex items-center space-x-1 text-[10px] text-slate-400 leading-tight mt-0.5">
                <span className="capitalize text-indigo-300 font-medium">
                  {currentUser.role.replace('_', ' ')}
                </span>
                <span>•</span>
                <span className="truncate max-w-[70px]">{currentUser.city || currentUser.country}</span>
              </div>
            </div>

            <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-slate-200 hidden xl:block" />
          </div>
        </div>
      </div>

      {/* Admin Password Security Verification Modal */}
      {adminPassPromptTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Admin Verification
                  </h3>
                  <p className="text-[10px] text-slate-400">সুপার অ্যাডমিন নিরাপত্তা যাচাই</p>
                </div>
              </div>
              <button
                onClick={() => setAdminPassPromptTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAdminPassword} className="mt-4 space-y-3">
              <p className="text-xs text-slate-300">
                <strong className="text-white">{adminPassPromptTarget.name}</strong> ({adminPassPromptTarget.email}) অ্যাডমিন প্যানেলে প্রবেশ করার জন্য পাসওয়ার্ড প্রদান করুন:
              </p>

              <div>
                <input
                  type="password"
                  required
                  autoFocus
                  value={adminPassInput}
                  onChange={(e) => {
                    setAdminPassInput(e.target.value);
                    setAdminPassError('');
                  }}
                  placeholder="Enter Admin Password"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:border-rose-500 focus:outline-none font-mono"
                />
              </div>

              {adminPassError && (
                <div className="p-2 rounded-lg bg-rose-950/80 border border-rose-500/40 text-[11px] text-rose-300 flex items-center space-x-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>{adminPassError}</span>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setAdminPassPromptTarget(null)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white rounded-lg text-xs font-bold shadow-md shadow-rose-600/20"
                >
                  প্রবেশ করুন (Confirm)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
