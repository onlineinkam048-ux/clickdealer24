import React, { useState } from 'react';
import {
  Flame,
  X,
  Mail,
  User,
  Heart,
  Gift,
  ShoppingBag,
  DollarSign,
  AlertCircle,
  Layers,
  Building2,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LogIn,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { User as UserType } from '../types';
import {
  getAllUsers,
  getAllManagers,
  registerPublisherWithServer,
  loginUserWithServer,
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

  // Email OTP verification states
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [lastDevCode, setLastDevCode] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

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
  const [fullName, setFullName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState('Bangladesh');
  const [website, setWebsite] = useState('');
  const [trafficSource, setTrafficSource] = useState('Facebook Ads & SEO');
  // CRITICAL: Verticals are NOT pre-selected (empty by default as requested)
  const [selectedVerticals, setSelectedVerticals] = useState<string[]>([]);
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

  // Auto-detect referral code from URL parameter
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

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setNotice('অনুগ্রহ করে প্রথমে একটি সঠিক ও ভ্যালিড জিমেইল লিখুন।');
      return;
    }

    setIsSendingOtp(true);
    setNotice(null);

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailOtpSent(true);
        if (data.devCode) {
          setLastDevCode(data.devCode);
        }
        setNotice(data.message + (data.devCode ? ` (ভেরিফিকেশন কোড: ${data.devCode})` : ''));
      } else {
        setNotice(data.error || 'কোড পাঠানো যায়নি।');
      }
    } catch {
      setNotice('সার্ভার সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = enteredOtp.trim();
    if (!cleanOtp) {
      setNotice('দয়া করে ৬ ডিজিটের কোডটি লিখুন।');
      return;
    }

    setIsVerifyingOtp(true);
    setNotice(null);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, code: cleanOtp }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailVerified(true);
        setNotice('✅ জিমেইল সফলভাবে ভেরিফাই হয়েছে!');
      } else {
        setNotice(data.error || 'ভুল কোড দেওয়া হয়েছে।');
      }
    } catch {
      setNotice('ভেরিফিকেশন সম্পন্ন করা যায়নি।');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!emailVerified) {
      setNotice('দয়া করে আপনার জিমেইলে কোড পাঠিয়ে অ্যাকাউন্টটি ভেরিফাই করুন।');
      return;
    }

    if (password !== confirmPassword) {
      setNotice('পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড একই হতে হবে।');
      return;
    }

    if (!telegram.trim()) {
      setNotice('দয়া করে আপনার Telegram ইউজারনেম দিন।');
      return;
    }

    if (!whatsapp.trim()) {
      setNotice('দয়া করে আপনার WhatsApp নম্বর দিন।');
      return;
    }

    if (selectedVerticals.length === 0) {
      setVerticalError(true);
      setNotice('দয়া করে কমপক্ষে একটি ভার্টিক্যাল নির্বাচন করুন।');
      return;
    }

    setIsSubmitting(true);
    setNotice(null);

    try {
      const latestUsers = getAllUsers();
      const latestManagers = getAllManagers();
      const latestSettings = getPlatformSettings();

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

      const initialStatus = latestSettings.registrationMode === 'auto_approval' ? 'active' : 'pending';
      const newAccountNumber = getNextUserAccountNumber();

      const newUser: UserType = {
        id: `user_pub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        accountNumber: newAccountNumber,
        name: fullName.trim() || name.trim(),
        username: name.trim(),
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
        details: `New publisher application submitted (${accountType}). Country: ${country}. Status: ${createdUser.status}. Telegram: ${telegram}. WhatsApp: ${whatsapp}`,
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
    setNotice(null);

    try {
      const res = await loginUserWithServer(loginEmail.trim(), loginPassword);
      if (res.success && res.user) {
        onSuccessLogin(res.user);
        onClose();
      } else {
        setNotice(res.error || 'Account not found with this email. Please check credentials or register.');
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

  const containerClasses = isDedicatedPage
    ? "min-h-screen bg-[#080a18] text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 py-10 antialiased selection:bg-[#9b72ff] selection:text-white relative overflow-hidden"
    : "fixed inset-0 z-50 bg-[#080a18]/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto relative";

  return (
    <div className={containerClasses} style={{ perspective: '1200px' }}>
      {/* 3D animated cosmic backdrop & perspective horizon grid */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {/* 3D Perspective Horizon Grid */}
        <div
          className="absolute inset-x-0 bottom-0 h-3/4 opacity-30"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(66,221,245,0.2) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(155,114,255,0.2) 1px, transparent 1px)
            `,
            backgroundSize: '45px 45px',
            transform: 'perspective(450px) rotateX(65deg) scale(2.2)',
            transformOrigin: 'bottom center',
          }}
        />
        {/* 3D Luminous neon spheres & ambient glow */}
        <div className="absolute -top-32 -left-32 w-[450px] h-[450px] bg-[#9b72ff]/30 rounded-full blur-[110px] animate-pulse" />
        <div className="absolute -bottom-32 -right-32 w-[450px] h-[450px] bg-[#42ddf5]/25 rounded-full blur-[110px] animate-pulse" style={{ animationDelay: '1.2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-radial from-[#9b72ff]/10 via-[#42ddf5]/5 to-transparent rounded-full blur-[120px]" />
      </div>

      <div className="bg-[#12162d]/95 backdrop-blur-2xl border border-white/20 rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_50px_rgba(155,114,255,0.25)] relative z-10 my-auto transition-all">
        {onClose && (
          <button
            onClick={onClose}
            title="হোমপেজে ফিরে যান"
            className="absolute top-5 right-5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white cursor-pointer flex items-center gap-1.5 text-xs transition-colors"
          >
            <span>হোম</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Brand header */}
        <div className="text-center pb-4 border-b border-white/10">
          <div className="inline-flex items-center space-x-2.5">
            {settings.brandLogo ? (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#9b72ff] to-[#42ddf5] p-[1.5px] shrink-0">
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
            <span className="text-xl font-extrabold tracking-wider bg-gradient-to-r from-white via-[#c7b5ff] to-[#42ddf5] bg-clip-text text-transparent">
              {settings.brandName || 'CLICKDEALER'}
            </span>
          </div>
          <p className="text-xs text-[#a9aec8] mt-1">
            {settings.brandTagline || 'Secure Affiliate Registration Gateway'}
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
        <div className="mt-4 flex rounded-xl bg-[#0b0d20] p-1 border border-white/10 text-xs font-semibold">
          <button
            onClick={() => setMode('register')}
            className={`flex-1 py-2 rounded-lg transition-colors ${
              mode === 'register' ? 'bg-gradient-to-r from-[#8755ff] to-[#24c9ec] text-white shadow-md' : 'text-[#a9aec8] hover:text-white'
            }`}
          >
            Publisher Register
          </button>
          <button
            onClick={() => setMode('login')}
            className={`flex-1 py-2 rounded-lg transition-colors ${
              mode === 'login' ? 'bg-gradient-to-r from-[#8755ff] to-[#24c9ec] text-white shadow-md' : 'text-[#a9aec8] hover:text-white'
            }`}
          >
            Member Login
          </button>
        </div>

        {/* Register Form */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="mt-4 space-y-3 text-xs">
            {/* Account Type */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-[#a9aec8] block">
                Account Type *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    {
                      value: 'Individual / Affiliate Team Representative',
                      label: 'Individual / Affiliate Team',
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
                          ? 'bg-[#9b72ff]/20 border-[#9b72ff] text-white shadow-sm'
                          : 'bg-[#0b0d20] border-white/10 text-[#a9aec8] hover:text-white'
                      }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-[#42ddf5] bg-[#42ddf5]' : 'border-white/20'
                        }`}
                      >
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[#080a18]" />}
                      </div>
                      <OptionIcon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#42ddf5]' : 'text-[#a9aec8]'}`} />
                      <span className="text-[11px] font-semibold leading-tight">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Full Name (ফুল নাম) *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Md Tanvir Hossain"
                  className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:border-[#42ddf5] focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Username (ইউজারনেম) *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. tanvir123"
                  className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:border-[#42ddf5] focus:outline-none font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Email with OTP Verification Button */}
              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8] flex items-center justify-between">
                  <span>Valid Gmail Address *</span>
                  {emailVerified && <span className="text-emerald-400 font-bold">✓ ভেরিফাইড (Verified)</span>}
                </label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    type="email"
                    required
                    disabled={emailVerified}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    className="w-full px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:border-[#42ddf5] focus:outline-none disabled:opacity-75"
                  />
                  {!emailVerified && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={isSendingOtp}
                      className="px-3 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 text-white font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer text-[11px] shadow-md"
                    >
                      {isSendingOtp ? 'পাঠানো হচ্ছে...' : emailOtpSent ? 'কোড আবার পাঠান' : 'কোড পাঠান'}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full mt-1 pl-3 pr-8 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-3 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* OTP Verification Input Box (Appears after code is sent) */}
            {emailOtpSent && !emailVerified && (
              <div className="p-3.5 rounded-2xl bg-indigo-950/70 border border-indigo-500/50 space-y-2.5 shadow-lg animate-in fade-in">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-indigo-200">
                    📨 আপনার জিমেইলে পাঠানো ৬ ডিজিটের ভেরিফিকেশন কোড:
                  </p>
                  {lastDevCode && (
                    <button
                      type="button"
                      onClick={() => setEnteredOtp(lastDevCode)}
                      className="text-[10px] text-[#42ddf5] hover:underline font-mono font-bold cursor-pointer"
                    >
                      কোড বসান ({lastDevCode})
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={enteredOtp}
                    onChange={(e) => setEnteredOtp(e.target.value)}
                    placeholder="কোড লিখুন (যেমন: 123456)"
                    className="w-full px-3 py-2 bg-[#0b0d20] border border-indigo-400 rounded-xl text-white font-mono tracking-widest text-center text-sm font-bold focus:border-[#42ddf5] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={isVerifyingOtp}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white font-bold rounded-xl whitespace-nowrap shrink-0 text-xs cursor-pointer shadow-md"
                  >
                    {isVerifyingOtp ? 'যাচাই হচ্ছে...' : 'ভেরিফাই করুন'}
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full mt-1 pl-3 pr-8 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-3 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Confirm Password *</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Telegram (Required) *</label>
                <input
                  type="text"
                  required
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder="@your_telegram"
                  className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">WhatsApp (Required) *</label>
                <input
                  type="text"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+880 1700..."
                  className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Country *</label>
                <select
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
                >
                  {['Bangladesh', 'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'United Arab Emirates', 'India', 'Malaysia', 'Singapore'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-[#a9aec8]">Address *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="City, Street, ZIP"
                    className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Verticals Selection - CRITICAL: NOT pre-selected by default */}
            <div className="p-3 rounded-2xl bg-[#0b0d20] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-white flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#42ddf5]" />
                  <span>Verticals (ভার্টিক্যাল নির্বাচন করুন) *</span>
                </label>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-[#9b72ff]/20 text-[#c7b5ff] border border-[#9b72ff]/40">
                  {selectedVerticals.length} Selected
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {dynamicVerticals.map((vertName) => {
                  const preset = PUBLISHER_VERTICAL_OPTIONS.find(
                    (p) => p.id.toLowerCase() === vertName.toLowerCase()
                  );
                  const isChecked = selectedVerticals.includes(vertName);
                  const Icon = preset ? preset.icon : Layers;
                  return (
                    <button
                      type="button"
                      key={vertName}
                      onClick={() => toggleVertical(vertName)}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all text-left cursor-pointer ${
                        isChecked
                          ? 'bg-[#9b72ff]/30 border-[#9b72ff] text-white shadow-sm'
                          : 'bg-[#12162d] border-white/10 text-[#a9aec8] hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5 min-w-0">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${isChecked ? 'text-white' : 'text-[#42ddf5]'}`} />
                        <span className="truncate">{vertName}</span>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ml-1 transition-colors ${
                          isChecked ? 'bg-[#42ddf5] border-[#42ddf5] text-[#080a18]' : 'border-white/20 bg-black/40'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {verticalError && (
                <div className="mt-1.5 p-2 rounded-xl bg-rose-950/80 border border-rose-500/40 text-[11px] text-rose-300 flex items-center space-x-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>দয়া করে কমপক্ষে একটি ভার্টিক্যাল নির্বাচন করুন।</span>
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] font-semibold text-[#c7b5ff]">Referral Code (ঐচ্ছিক)</label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="e.g. ADMIN100"
                className="w-full mt-1 px-3 py-2 bg-[#0b0d20] border border-white/15 rounded-xl text-white font-mono text-xs focus:border-[#42ddf5] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !emailVerified}
              className="w-full mt-4 py-3 bg-gradient-to-r from-[#8755ff] to-[#24c9ec] hover:brightness-110 disabled:opacity-50 text-white rounded-xl font-bold transition-all shadow-[0_10px_25px_rgba(120,74,255,0.35)] flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>{isSubmitting ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'অ্যাকাউন্ট রেজিস্টার করুন'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Login Form */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-4 space-y-3.5 text-xs">
            <div>
              <label className="text-[10px] font-semibold text-[#a9aec8]">Email Address</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="w-full mt-1 px-3 py-2.5 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-[#a9aec8]">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full mt-1 px-3 py-2.5 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
              />
            </div>

            <div className="flex justify-end items-center text-[11px]">
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-[#42ddf5] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-[#8755ff] to-[#24c9ec] hover:brightness-110 disabled:opacity-60 text-white rounded-xl font-bold transition-all shadow-[0_10px_25px_rgba(120,74,255,0.35)] cursor-pointer"
            >
              {isSubmitting ? 'Signing In...' : 'লগইন করুন'}
            </button>
          </form>
        )}

        {/* Forgot Password Flow */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="mt-4 space-y-3.5 text-xs">
            <p className="text-[#a9aec8]">
              আপনার নিবন্ধিত জিমেইল দিন। আমরা পাসওয়ার্ড রিসেট করার নির্দেশিকা পাঠিয়ে দেব।
            </p>
            <div>
              <label className="text-[10px] font-semibold text-[#a9aec8]">Registered Email</label>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="your@gmail.com"
                className="w-full mt-1 px-3 py-2.5 bg-[#0b0d20] border border-white/15 rounded-xl text-white focus:border-[#42ddf5] focus:outline-none"
              />
            </div>
            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-[#a9aec8] hover:text-white cursor-pointer"
              >
                ← লগইন পেজে ফিরে যান
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-gradient-to-r from-[#8755ff] to-[#24c9ec] text-white rounded-xl font-bold cursor-pointer"
              >
                রিসেট লিংক পাঠান
              </button>
            </div>
          </form>
        )}

        {onClose && (
          <div className="mt-5 text-center pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-[#a9aec8] hover:text-[#42ddf5] transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>← হোমপেজে ফিরে যান (Back to Homepage)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
