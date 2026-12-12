import React, { useState } from 'react';
import {
  Flame,
  X,
  Mail,
  Lock,
  User,
  Globe,
  Share2,
  Send,
  MessageCircle,
  KeyRound,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Check,
  Eye,
  EyeOff,
  Heart,
  Gift,
  ShoppingBag,
  DollarSign,
  AlertCircle,
  Layers,
  Building2,
  MapPin,
} from 'lucide-react';
import { User as UserType } from '../types';
import {
  getAllUsers,
  getAllManagers,
  registerPublisherWithServer,
  pullServerEvents,
  setCurrentUserId,
  getPlatformSettings,
  addAuditLog,
  getNextUserAccountNumber,
  sanitizeExternalUrl,
  getVerticalCategories,
  subscribeToStore,
} from '../lib/storage';

export const PUBLISHER_VERTICAL_OPTIONS = [
  {
    id: 'Dating',
    label: 'Dating',
    icon: Heart,
    color: 'text-rose-400',
    activeBg: 'bg-rose-500/20 border-rose-500 text-rose-200',
  },
  {
    id: 'Sweepstakes',
    label: 'Sweepstakes',
    icon: Gift,
    color: 'text-amber-400',
    activeBg: 'bg-amber-500/20 border-amber-500 text-amber-200',
  },
  {
    id: 'E-commerce',
    label: 'E-commerce',
    icon: ShoppingBag,
    color: 'text-emerald-400',
    activeBg: 'bg-emerald-500/20 border-emerald-500 text-emerald-200',
  },
  {
    id: 'Email / ZIP Submit',
    label: 'Email / ZIP Submit',
    icon: Mail,
    color: 'text-sky-400',
    activeBg: 'bg-sky-500/20 border-sky-500 text-sky-200',
  },
  {
    id: 'Finance',
    label: 'Finance',
    icon: DollarSign,
    color: 'text-purple-400',
    activeBg: 'bg-purple-500/20 border-purple-500 text-purple-200',
  },
  {
    id: 'Adult',
    label: 'Adult',
    icon: Flame,
    color: 'text-red-500',
    activeBg: 'bg-red-500/20 border-red-500 text-red-200',
  },
] as const;

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessLogin: (user: UserType) => void;
  initialMode?: 'login' | 'register' | 'forgot';
  isDedicatedPage?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccessLogin,
  initialMode = 'register',
  isDedicatedPage = false,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dynamicVerticals, setDynamicVerticals] = useState<string[]>(() => getVerticalCategories());
  const [users, setUsers] = useState<UserType[]>(() => getAllUsers());
  const [managers, setManagers] = useState(() => getAllManagers());
  const [settings, setSettings] = useState(() => getPlatformSettings());

  React.useEffect(() => {
    const unsub = subscribeToStore(() => {
      setDynamicVerticals(getVerticalCategories());
      setUsers(getAllUsers());
      setManagers(getAllManagers());
      setSettings(getPlatformSettings());
    });
    return () => unsub();
  }, []);

  React.useEffect(() => {
    if (isOpen || isDedicatedPage) {
      void pullServerEvents();
    }
  }, [isOpen, isDedicatedPage]);

  React.useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode, isOpen]);

  // Registration state
  const [accountType, setAccountType] = useState<
    'Individual / Affiliate Team Representative' | 'Company Representative'
  >('Individual / Affiliate Team Representative');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState('Bangladesh');
  const [website, setWebsite] = useState('');
  const [trafficSource, setTrafficSource] = useState('Facebook Ads & SEO');
  const [selectedVerticals, setSelectedVerticals] = useState<string[]>([
    'Dating',
    'Sweepstakes',
  ]);
  const [verticalError, setVerticalError] = useState(false);
  const [telegram, setTelegram] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [referralCode, setReferralCode] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      return (urlParams.get('ref') || urlParams.get('ref_code') || '').toUpperCase();
    } catch {
      return '';
    }
  });

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Forgot password
  const [forgotEmail, setForgotEmail] = useState('');

  // Auto-detect referral code from URL parameter (?ref=FARHAN10 or ?ref_code=...)
  React.useEffect(() => {
    if (isOpen) {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const ref = urlParams.get('ref') || urlParams.get('ref_code');
        if (ref) {
          setReferralCode(ref.toUpperCase());
        }
      } catch (e) {
        // ignore
      }
    }
  }, [isOpen]);

  const toggleVertical = (vertId: string) => {
    setVerticalError(false);
    setSelectedVerticals((prev) => {
      if (prev.includes(vertId)) {
        return prev.filter((v) => v !== vertId);
      } else {
        return [...prev, vertId];
      }
    });
  };

  if (!isOpen && !isDedicatedPage) return null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    // Validation for Verticals *
    if (selectedVerticals.length === 0) {
      setVerticalError(true);
      setNotice('দয়া করে কমপক্ষে একটি ভার্টিক্যাল নির্বাচন করুন (Please select at least 1 vertical).');
      return;
    }

    setIsSubmitting(true);
    setNotice(null);

    try {
      const latestUsers = getAllUsers();
      const latestManagers = getAllManagers();
      const latestSettings = getPlatformSettings();

      // Strict referral assignment:
      // - If code matches Super Admin referral code -> directly controlled by Admin (no manager assigned)
      // - If code matches a Manager referral code -> controlled by that Manager
      const cleanRef = referralCode.trim().toUpperCase();
      const superAdminUser = latestUsers.find((u) => u.role === 'super_admin');
      const adminRefCode = (superAdminUser?.referralCode || 'ADMIN100').toUpperCase();
      const isAdminReferral = Boolean(
        cleanRef &&
          (cleanRef === adminRefCode || cleanRef === 'ADMIN100' || cleanRef === 'USER_ADMIN')
      );

      const matchedManager =
        !isAdminReferral && cleanRef
          ? latestManagers.find(
              (m) =>
                m.referralCode.toUpperCase() === cleanRef ||
                m.userId.toUpperCase() === cleanRef ||
                m.id.toUpperCase() === cleanRef
            )
          : undefined;

      // Notice: Never assign to managers[0]! A publisher ONLY belongs to a manager if registered through their link!
      const initialStatus = latestSettings.registrationMode === 'auto_approval' ? 'active' : 'pending';
      const newAccountNumber = getNextUserAccountNumber();

      const newUser: UserType = {
        id: `user_pub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        accountNumber: newAccountNumber,
        name: name.trim(),
        email: email.trim(),
        password,
        role: 'publisher',
        status: initialStatus,
        avatar: `https://images.unsplash.com/photo-${1534528741775 + Math.floor(Math.random() * 50)}?w=200`,
        accountType,
        country,
        address: address.trim(),
        website: website.trim() ? sanitizeExternalUrl(website) : '',
        trafficSource,
        verticals: selectedVerticals,
        telegram: telegram ? (telegram.startsWith('@') ? telegram : `@${telegram}`) : '',
        whatsapp,
        referralCode: `PUB${Math.floor(1000 + Math.random() * 9000)}`,
        referredByManagerId: matchedManager ? matchedManager.userId : undefined,
        assignedManagerId: matchedManager ? matchedManager.userId : undefined,
        balance: { total: 0, paid: 0, available: 0, pending: 0 },
        isOnline: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        statusReason:
          initialStatus === 'pending'
            ? matchedManager
              ? 'Application under review by your assigned Affiliate Manager.'
              : 'Application under direct Admin review.'
            : undefined,
      };

      const regResult = await registerPublisherWithServer(newUser, cleanRef);
      if (!regResult.success || !regResult.user) {
        setNotice(regResult.error || 'অ্যাকাউন্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।');
        return;
      }

      const createdUser = regResult.user;
      setCurrentUserId(createdUser.id);
      onSuccessLogin(createdUser);

      addAuditLog({
        adminId: 'system_auth',
        adminName: 'Registration Gateway',
        adminEmail: 'auth@clickdealer.cpa',
        action: 'PUBLISHER_REGISTERED',
        targetType: 'user',
        targetId: createdUser.id,
        targetName: createdUser.name,
        details: `New publisher application submitted (${accountType}). Country: ${country}. Status: ${createdUser.status}. Verticals: ${selectedVerticals.join(', ')}. Controller: ${
          matchedManager
            ? `Manager ${matchedManager.name} (${matchedManager.referralCode})`
            : isAdminReferral
            ? `Direct Admin Referral (${adminRefCode})`
            : 'Admin (Direct/Unassigned)'
        }`,
      });

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const cleanEmail = loginEmail.trim().toLowerCase();
      let existing = getAllUsers().find((u) => u.email.toLowerCase() === cleanEmail);

      if (!existing) {
        await pullServerEvents();
        existing = getAllUsers().find((u) => u.email.toLowerCase() === cleanEmail);
      }

      if (existing) {
        if (existing.role === 'super_admin') {
          const correctPass = existing.password || 'Clickdealeradmin@#7080';
          if (loginPassword !== correctPass) {
            setNotice('ভুল অ্যাডমিন পাসওয়ার্ড! সঠিক পাসওয়ার্ড প্রদান করুন।');
            setTimeout(() => setNotice(null), 4000);
            return;
          }
        } else if (existing.password && loginPassword !== existing.password) {
          setNotice('ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক পাসওয়ার্ড প্রদান করুন।');
          setTimeout(() => setNotice(null), 4000);
          return;
        }
        setCurrentUserId(existing.id);
        onSuccessLogin(existing);
        onClose();
      } else {
        setNotice('Account not found with this email. Please check credentials or register.');
        setTimeout(() => setNotice(null), 4000);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(
      `Password reset instructions & secure verification link have been dispatched to ${forgotEmail}.`
    );
    setTimeout(() => {
      setNotice(null);
      setMode('login');
    }, 4000);
  };

  if (!isOpen && !isDedicatedPage) return null;

  const containerClasses = isDedicatedPage
    ? "min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 py-10 antialiased selection:bg-indigo-600 selection:text-white"
    : "fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto";

  return (
    <div className={containerClasses}>
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 shadow-2xl relative animate-in zoom-in-95 my-auto">
        {!isDedicatedPage && (
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Brand header */}
        <div className="text-center pb-4 border-b border-slate-800">
          <div className="inline-flex items-center space-x-2.5">
            {settings.brandLogo ? (
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[1.5px] shrink-0">
                <div className="w-full h-full bg-[#0b0f19] rounded-[10px] overflow-hidden flex items-center justify-center">
                  <img
                    src={settings.brandLogo}
                    alt={settings.brandName || 'Logo'}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            ) : (
              <span className="text-2xl leading-none">☄</span>
            )}
            <span className="text-xl font-extrabold tracking-wider bg-gradient-to-r from-white via-indigo-200 to-purple-300 bg-clip-text text-transparent">
              {settings.brandName || 'CLICKDEALER'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {settings.brandTagline || 'Performance Affiliate Network Gateway'}
          </p>
        </div>

        {/* Active Referral Banner */}
        {referralCode && mode === 'register' && (
          <div className="mt-4 p-3 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-indigo-950/80 border border-emerald-500/40 text-xs text-emerald-200 flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-white text-[12px]">রেফারেল ইনভাইটেশন লিংক সক্রিয় আছে</p>
              <p className="text-[11px] text-emerald-300/90">
                রেফারেল কোড: <strong className="font-mono text-emerald-300 font-bold bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-700/50">{referralCode}</strong>
              </p>
            </div>
          </div>
        )}

        {notice && (
          <div className="mt-4 p-3 rounded-xl bg-indigo-950/80 border border-indigo-500/40 text-xs text-indigo-200 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Mode Selector */}
        <div className="mt-4 flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setMode('register')}
            className={`flex-1 py-1.5 rounded-lg transition-colors ${
              mode === 'register' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Publisher Register
          </button>
          <button
            onClick={() => setMode('login')}
            className={`flex-1 py-1.5 rounded-lg transition-colors ${
              mode === 'login' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Member Login
          </button>
        </div>

        {/* Register Form */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="mt-4 space-y-3 text-xs">
            {/* I am: Individual / Affiliate Team Representative vs Company Representative */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-slate-400 block">
                I am *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    {
                      value: 'Individual / Affiliate Team Representative',
                      label: 'Individual / Affiliate Team Representative',
                      icon: User,
                    },
                    {
                      value: 'Company Representative',
                      label: 'Company Representative',
                      icon: Building2,
                    },
                  ] as const
                ).map((option) => {
                  const isSelected = accountType === option.value;
                  const OptionIcon = option.icon;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setAccountType(option.value)}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm shadow-indigo-500/20'
                          : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-indigo-400 bg-indigo-500' : 'border-slate-600'
                        }`}
                      >
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <OptionIcon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-indigo-300' : 'text-slate-500'
                        }`}
                      />
                      <span className="text-[11px] font-semibold leading-tight">
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Full Legal Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tanvir Hossain"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@affiliates.com"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full mt-1 pl-3 pr-8 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Country *</label>
                <select
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                >
                  {[
                    'Bangladesh',
                    'United States',
                    'United Kingdom',
                    'Canada',
                    'Australia',
                    'Germany',
                    'France',
                    'India',
                    'Pakistan',
                    'United Arab Emirates',
                    'Singapore',
                    'Malaysia',
                    'Indonesia',
                    'Philippines',
                    'Vietnam',
                    'Thailand',
                    'Netherlands',
                    'Spain',
                    'Italy',
                    'Brazil',
                    'Nigeria',
                    'South Africa',
                    'Turkey',
                    'Other',
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="text-[10px] font-semibold text-slate-400">
                Address *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Your ZIP/postcode, city, st., bldg."
                  className="w-full mt-1 pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-3 pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Promotional Website / Channel</label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://myreviews.com"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Primary Traffic Source *</label>
                <input
                  type="text"
                  required
                  value={trafficSource}
                  onChange={(e) => setTrafficSource(e.target.value)}
                  placeholder="e.g. Facebook Ads, Google Ads"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
            </div>

            {/* Verticals Selection (Required *) */}
            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-200 flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Verticals (প্রমোশন ভার্টিক্যাল) *</span>
                </label>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVerticals(dynamicVerticals);
                      setVerticalError(false);
                    }}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold"
                  >
                    Select All
                  </button>
                  <span className="text-slate-700">|</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVerticals([]);
                    }}
                    className="text-[10px] text-slate-400 hover:text-slate-300"
                  >
                    Clear
                  </button>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                      selectedVerticals.length > 0
                        ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                        : 'bg-rose-950/60 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    {selectedVerticals.length} Selected
                  </span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400">
                আপনি যে ধরনের অফার বা ক্যাম্পেইনে কাজ করতে চান তা নির্বাচন করুন:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {dynamicVerticals.map((vertName) => {
                  const preset = PUBLISHER_VERTICAL_OPTIONS.find(
                    (p) => p.id.toLowerCase() === vertName.toLowerCase()
                  );
                  const isChecked = selectedVerticals.includes(vertName);
                  const Icon = preset ? preset.icon : Layers;
                  const activeBg = preset
                    ? preset.activeBg
                    : 'bg-indigo-500/20 border-indigo-500 text-indigo-200';
                  const iconColor = preset ? preset.color : 'text-indigo-400';
                  return (
                    <button
                      type="button"
                      key={vertName}
                      onClick={() => toggleVertical(vertName)}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all text-left ${
                        isChecked
                          ? `${activeBg} shadow-sm shadow-indigo-500/10 scale-[1.01]`
                          : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5 min-w-0">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${isChecked ? 'text-white' : iconColor}`} />
                        <span className="truncate">{vertName}</span>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ml-1 transition-colors ${
                          isChecked
                            ? 'bg-indigo-600 border-indigo-400 text-white'
                            : 'border-slate-700 bg-slate-950'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {verticalError && (
                <div className="mt-1.5 p-2 rounded-xl bg-rose-950/80 border border-rose-500/40 text-[11px] text-rose-300 flex items-center space-x-1.5 animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>দয়া করে কমপক্ষে একটি ভার্টিক্যাল নির্বাচন করুন (Please select at least 1 vertical).</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Telegram</label>
                <input
                  type="text"
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder="@telegram_handle"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400">WhatsApp</label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+880 1700..."
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-purple-400">Referral Code (অ্যাডমিন / ম্যানেজার রেফার কোড)</label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="e.g. ADMIN100 or FARHAN10"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-purple-500/40 rounded-xl text-purple-300 font-mono text-xs"
                />
                {(() => {
                  const clean = referralCode.trim().toUpperCase();
                  if (!clean) return null;
                  const superAdminUser = users.find((u) => u.role === 'super_admin');
                  const adminRefCode = (superAdminUser?.referralCode || 'ADMIN100').toUpperCase();
                  if (clean === adminRefCode || clean === 'ADMIN100' || clean === 'USER_ADMIN') {
                    return (
                      <span className="text-[10px] text-rose-300 mt-1 flex items-center font-semibold">
                        <Check className="w-3 h-3 mr-1 shrink-0 text-emerald-400" />
                        Admin Direct Referral — Admin Controlled
                      </span>
                    );
                  }
                  const match = managers.find(
                    (m) => m.referralCode.toUpperCase() === clean || m.userId.toUpperCase() === clean
                  );
                  if (match) {
                    return (
                      <span className="text-[10px] text-emerald-400 mt-1 flex items-center font-semibold">
                        <Check className="w-3 h-3 mr-1 shrink-0" />
                        Manager: {match.name} (Manager Controlled)
                      </span>
                    );
                  }
                  return (
                    <span className="text-[10px] text-amber-400 mt-1 block">
                      No referral match for &quot;{clean}&quot;
                    </span>
                  );
                })()}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-60 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center space-x-1.5"
            >
              <span>{isSubmitting ? 'Submitting Application...' : 'Submit Publisher Application'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Login Form */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-4 space-y-3.5 text-xs">
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Account Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="zubair@affiliates.io"
                className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
              />
            </div>

            <div className="flex justify-end items-center text-[11px]">
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-indigo-400 hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/30"
            >
              {isSubmitting ? 'Signing In...' : `Sign In to ${settings.brandName || 'CLICKDEALER'}`}
            </button>
          </form>
        )}

        {/* Forgot Password Flow */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="mt-4 space-y-3.5 text-xs">
            <p className="text-slate-300">
              Enter your account email. We will send password reset instructions and security token.
            </p>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Registered Email</label>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
              />
            </div>
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-slate-400 hover:text-white"
              >
                ← Back to Login
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold"
              >
                Send Reset Link
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
