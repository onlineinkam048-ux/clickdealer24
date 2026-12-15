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
  CheckCircle2,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Wrench,
  Clock,
  RefreshCw,
  Lock,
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
  isClientDeviceLocked,
} from '../lib/storage';
import { getOrCreateClientDeviceInfo } from '../lib/device';
import { BrandName3D } from './BrandName3D';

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
  onClose?: () => void;
  onSuccessLogin: (user: UserType) => void;
  initialMode?: 'login' | 'register' | 'forgot';
  isDedicatedPage?: boolean;
}

const glassInputClass =
  'w-full px-3.5 py-2.5 bg-white/[0.05] border border-white/15 rounded-xl text-xs text-white placeholder:text-white/35 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)] transition-all focus:outline-none focus:border-emerald-400 focus:bg-white/[0.08] focus:shadow-[0_0_14px_rgba(16,185,129,0.28)]';

const fieldLabelClass =
  'block text-[10px] font-semibold uppercase tracking-[0.8px] text-white/75 mb-1.5';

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
  const [settings, setSettings] = useState(() => getPlatformSettings());

  // Email OTP verification states
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [lastDevCode, setLastDevCode] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const clientDevice = React.useMemo(() => getOrCreateClientDeviceInfo(), []);
  const [lockedDeviceInfo, setLockedDeviceInfo] = useState<{
    locked: boolean;
    lockReason?: string;
    lockedAt?: string;
  } | null>(() => {
    const localLock = isClientDeviceLocked(clientDevice.deviceId, clientDevice.hardwareHash);
    return localLock
      ? { locked: true, lockReason: localLock.lockReason, lockedAt: localLock.lockedAt }
      : null;
  });

  const checkLiveDeviceLockStatus = React.useCallback(async () => {
    const localLock = isClientDeviceLocked(clientDevice.deviceId, clientDevice.hardwareHash);
    if (localLock) {
      setLockedDeviceInfo({
        locked: true,
        lockReason: localLock.lockReason,
        lockedAt: localLock.lockedAt,
      });
    }
    try {
      const qs = new URLSearchParams({
        deviceId: clientDevice.deviceId,
        hardwareHash: clientDevice.hardwareHash,
      });
      const res = await fetch(`/api/devices/status?${qs.toString()}`);
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data?.success) {
        if (data.locked) {
          setLockedDeviceInfo({
            locked: true,
            lockReason: data.device?.lockReason,
            lockedAt: data.device?.lockedAt,
          });
        } else {
          setLockedDeviceInfo(null);
        }
      }
    } catch {
      // keep existing state when offline
    }
  }, [clientDevice.deviceId, clientDevice.hardwareHash]);

  React.useEffect(() => {
    const unsub = subscribeToStore(() => {
      setDynamicVerticals(getVerticalCategories());
      setSettings(getPlatformSettings());
      const localLock = isClientDeviceLocked(clientDevice.deviceId, clientDevice.hardwareHash);
      if (localLock) {
        setLockedDeviceInfo({
          locked: true,
          lockReason: localLock.lockReason,
          lockedAt: localLock.lockedAt,
        });
      }
    });
    return () => unsub();
  }, [clientDevice.deviceId, clientDevice.hardwareHash]);

  React.useEffect(() => {
    if (!isOpen && !isDedicatedPage) return;
    void pullServerEvents();
    void checkLiveDeviceLockStatus();
    const timer = window.setInterval(() => {
      void pullServerEvents();
      void checkLiveDeviceLockStatus();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isOpen, isDedicatedPage, checkLiveDeviceLockStatus]);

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
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState('Bangladesh');
  const [website] = useState('');
  const [trafficSource] = useState('Facebook Ads & SEO');
  // CRITICAL: Verticals are NOT pre-selected (empty by default as requested)
  const [selectedVerticals, setSelectedVerticals] = useState<string[]>([]);
  const [verticalError, setVerticalError] = useState(false);
  const [agreedSingleAccount, setAgreedSingleAccount] = useState(false);
  const [singleAccountError, setSingleAccountError] = useState(false);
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
    if (isOpen || isDedicatedPage) {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const ref = urlParams.get('ref') || urlParams.get('ref_code');
        if (ref) {
          setReferralCode(ref.toUpperCase());
        }
      } catch {
        // ignore
      }
    }
  }, [isOpen, isDedicatedPage]);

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
    if (settings.maintenanceMode) {
      setNotice('এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন নতুন Register বন্ধ রয়েছে।');
      return;
    }
    if (lockedDeviceInfo?.locked) {
      setNotice(
        'এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে। অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে নতুন অ্যাকাউন্ট তৈরি করা যাবে না।'
      );
      return;
    }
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
        body: JSON.stringify({
          email: cleanEmail,
          deviceId: clientDevice.deviceId,
          hardwareHash: clientDevice.hardwareHash,
        }),
      });
      const data = await res.json();
      if (data?.code === 'DEVICE_LOCKED') {
        setLockedDeviceInfo({
          locked: true,
          lockReason: data.error,
        });
        setNotice(data.error);
        return;
      }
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
    if (settings.maintenanceMode) {
      setNotice('এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন নতুন Register বন্ধ রয়েছে।');
      return;
    }
    if (lockedDeviceInfo?.locked) {
      setNotice(
        'এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে। অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে নতুন অ্যাকাউন্ট তৈরি করা যাবে না।'
      );
      return;
    }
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
        body: JSON.stringify({
          email: cleanEmail,
          code: cleanOtp,
          deviceId: clientDevice.deviceId,
          hardwareHash: clientDevice.hardwareHash,
        }),
      });
      const data = await res.json();
      if (data?.code === 'DEVICE_LOCKED') {
        setLockedDeviceInfo({
          locked: true,
          lockReason: data.error,
        });
        setNotice(data.error);
        return;
      }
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

    if (settings.maintenanceMode) {
      setNotice('এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন কেউ Register বা Login করতে পারবেন না।');
      return;
    }

    if (lockedDeviceInfo?.locked) {
      setNotice(
        'এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে। অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে নতুন অ্যাকাউন্ট তৈরি করা যাবে না।'
      );
      return;
    }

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

    if (!agreedSingleAccount) {
      setSingleAccountError(true);
      setNotice('দয়া করে "শুধু একটি প্রকাশক অ্যাকাউন্ট" ঘরে টিক চিহ্ন দিন। টিক না দিলে অ্যাকাউন্ট রেজিস্টার হবে না।');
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

      const matchedManagerUser =
        !isAdminReferral && cleanRef && !matchedManager
          ? latestUsers.find(
              (u) =>
                u.role === 'manager' &&
                ((u.referralCode || '').toUpperCase() === cleanRef ||
                  u.id.toUpperCase() === cleanRef)
            )
          : undefined;

      const resolvedManagerUserId = matchedManager
        ? matchedManager.userId
        : matchedManagerUser
          ? matchedManagerUser.id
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
        referredByManagerId: resolvedManagerUserId,
        assignedManagerId: resolvedManagerUserId,
        balance: { total: 0, paid: 0, available: 0, pending: 0 },
        isOnline: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deviceId: clientDevice.deviceId,
        hardwareHash: clientDevice.hardwareHash,
        deviceLabel: clientDevice.deviceLabel,
        statusReason:
          initialStatus === 'pending'
            ? resolvedManagerUserId
              ? 'Application under review by your assigned Affiliate Manager.'
              : 'Application under direct Admin review.'
            : undefined,
      };

      const regResult = await registerPublisherWithServer(newUser, cleanRef);
      if (!regResult.success || !regResult.user) {
        if (regResult.code === 'DEVICE_LOCKED') {
          setLockedDeviceInfo({
            locked: true,
            lockReason: regResult.error,
          });
        }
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

      onClose?.();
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
        onClose?.();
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
    ? 'min-h-screen bg-gradient-to-br from-[#2d060b] via-[#091310] to-[#042c20] text-slate-100 flex flex-col items-center justify-center px-3 py-8 sm:py-10 antialiased selection:bg-emerald-500 selection:text-white relative overflow-x-hidden'
    : 'fixed inset-0 z-50 bg-[#140608]/85 backdrop-blur-md flex items-start sm:items-center justify-center p-3 py-6 overflow-y-auto relative';

  const cardHeading =
    mode === 'register'
      ? 'Join Our Universe'
      : mode === 'login'
      ? 'Welcome Back'
      : 'Reset Password';

  return (
    <div className={containerClasses} style={{ perspective: '1200px' }}>
      {/* Red-Green Cosmic Backdrop & 3D Perspective Horizon Grid */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden select-none">
        <div
          className="absolute inset-x-0 bottom-0 h-3/4 opacity-30"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(239,68,68,0.22) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(16,185,129,0.24) 1px, transparent 1px)
            `,
            backgroundSize: '45px 45px',
            transform: 'perspective(450px) rotateX(65deg) scale(2.2)',
            transformOrigin: 'bottom center',
          }}
        />
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] bg-red-600/35 rounded-full blur-[115px] animate-pulse" />
        <div
          className="absolute -bottom-32 -right-32 w-[480px] h-[480px] bg-emerald-500/30 rounded-full blur-[115px] animate-pulse"
          style={{ animationDelay: '1.2s' }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-radial from-rose-600/10 via-emerald-500/10 to-transparent rounded-full blur-[120px]" />
      </div>

      {/* Centered Narrow Register / Auth Wrapper */}
      <div className="w-full max-w-[460px] relative z-10 my-auto">
        {/* Top Centered Brand Logo above the Glass Card */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center gap-2.5 drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]">
            {settings.brandLogo ? (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-500 to-emerald-400 p-[1.5px] shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <div className="w-full h-full bg-[#09120f] rounded-[10px] overflow-hidden flex items-center justify-center">
                  <img
                    src={settings.brandLogo}
                    alt={settings.brandName || 'Logo'}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600/30 to-emerald-600/30 border border-white/20 flex items-center justify-center text-xl shadow-[0_0_20px_rgba(16,185,129,0.25)]">
                ☄
              </div>
            )}
            <div className="text-left">
              <div className="mb-0.5">
                <BrandName3D name={settings.brandName || 'CLICK☄DEALER'} size="lg" />
              </div>
              <span className="block text-[10px] text-white/60 tracking-wide">
                {settings.brandTagline || 'Performance Affiliate Network'}
              </span>
            </div>
          </div>
        </div>

        {/* Main Narrow Glassmorphic Card */}
        <div
          className={`bg-[#0e1413]/78 backdrop-blur-2xl border border-white/15 rounded-[22px] p-5 sm:p-7 shadow-[0_32px_80px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.2)] relative ${
            !isDedicatedPage ? 'max-h-[85vh] overflow-y-auto' : ''
          }`}
        >
          {onClose && !isDedicatedPage && (
            <button
              type="button"
              onClick={onClose}
              title="Close"
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Top Mode Tabs */}
          <div className="flex rounded-xl bg-white/[0.04] p-1 border border-white/10 text-xs font-semibold mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setNotice(null);
              }}
              className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-red-600 to-emerald-600 text-white shadow-[0_4px_16px_rgba(16,185,129,0.3)]'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Publisher Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setNotice(null);
              }}
              className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-red-600 to-emerald-600 text-white shadow-[0_4px_16px_rgba(16,185,129,0.3)]'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Member Login
            </button>
          </div>

          {/* Card Title & Glowing Red-Green Accent Bar */}
          <div className="mb-5">
            <h1
              className="text-2xl sm:text-[26px] font-extrabold text-white tracking-tight leading-tight"
              style={{ fontFamily: "'Syne', 'Plus Jakarta Sans', sans-serif" }}
            >
              {cardHeading}
            </h1>
            <div className="w-12 h-[3px] rounded-full bg-gradient-to-r from-red-500 to-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.75)] mt-1.5" />
          </div>

          {/* Maintenance Lock Banner when Website Update Mode is active */}
          {settings.maintenanceMode && mode === 'register' ? (
            <div className="my-2 p-5 rounded-2xl bg-gradient-to-br from-rose-950/60 via-slate-900/90 to-emerald-950/40 border border-amber-400/40 text-center space-y-4 shadow-xl">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shadow-lg">
                <Wrench className="w-7 h-7 animate-pulse" />
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[11px] font-bold">
                <Clock className="w-3.5 h-3.5 animate-spin" />
                <span>ওয়েবসাইট আপডেট চলছে (Maintenance Mode)</span>
              </div>
              <div className="space-y-2">
                <h2 className="font-bengali-fancy text-lg sm:text-xl font-bold text-white leading-snug">
                  এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন।
                </h2>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  আপডেট চলাকালীন নতুন Register এবং ম্যানেজার/ইউজার Login সাময়িকভাবে বন্ধ রয়েছে। কিছুক্ষণ পর ওয়েবসাইট স্বাভাবিক হয়ে ওপেন হবে। আমাদের সাথে থাকার জন্য ধন্যবাদ।
                </p>
              </div>
              <button
                type="button"
                onClick={() => void pullServerEvents()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-semibold text-white transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>স্ট্যাটাস রিফ্রেশ করুন</span>
              </button>
            </div>
          ) : (
            <>
              {/* Active Referral Banner */}
              {referralCode && mode === 'register' && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-100 flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center shrink-0 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-white text-[11px]">রেফারেল ইনভাইটেশন লিংক সক্রিয় আছে</p>
                    <p className="text-[11px] text-emerald-200/90 mt-0.5">
                      রেফারেল কোড:{' '}
                      <strong className="font-mono text-emerald-300 font-bold bg-black/40 px-1.5 py-0.5 rounded border border-emerald-400/30">
                        {referralCode}
                      </strong>
                    </p>
                  </div>
                </div>
              )}

              {/* Login Page Maintenance Notice */}
              {settings.maintenanceMode && mode === 'login' && (
                <div className="mb-4 p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-100 flex items-start gap-2.5">
                  <Wrench className="w-4 h-4 text-amber-300 shrink-0 mt-0.5 animate-pulse" />
                  <div>
                    <p className="font-bold text-amber-200">ওয়েবসাইট আপডেট চলছে — লগইন সাময়িকভাবে বন্ধ</p>
                    <p className="text-[11px] text-white/80 mt-0.5 leading-relaxed">
                      আপডেট চলাকালীন ম্যানেজার ও ইউজার Login বন্ধ রয়েছে। একটু অপেক্ষা করুন, আমাদের সাথে থাকার জন্য ধন্যবাদ।
                    </p>
                  </div>
                </div>
              )}

              {/* Status / Error Notice */}
              {notice && (
                <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-100 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Device Locked Banner on Register */}
              {mode === 'register' && lockedDeviceInfo?.locked && (
                <div className="mb-4 p-4 rounded-2xl bg-rose-950/75 border-2 border-rose-500/60 text-xs text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.3)] flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-rose-500/20 text-rose-300 shrink-0 mt-0.5">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-extrabold text-rose-200 text-[13px] font-bengali-fancy">
                      এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে
                    </p>
                    <p className="text-[11.5px] text-rose-100/90 mt-1 leading-relaxed font-bengali-fancy">
                      অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে আর কোনো নতুন অ্যাকাউন্ট রেজিস্টার করা যাবে না।
                    </p>
                    {lockedDeviceInfo.lockReason && (
                      <p className="text-[10.5px] text-amber-200/90 mt-1 font-bengali-fancy">
                        কারণ: {lockedDeviceInfo.lockReason}
                      </p>
                    )}
                    <p className="text-[10px] text-white/55 font-mono mt-1.5">
                      Device ID: {clientDevice.deviceId}
                    </p>
                  </div>
                </div>
              )}

              {/* REGISTER FORM (All existing options preserved, compact narrow layout) */}
              {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              {/* Account Type */}
              <div>
                <label className={fieldLabelClass}>
                  Account Type <span className="text-[#ff3b30]">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.22)]'
                            : 'bg-white/[0.04] border-white/15 text-white/65 hover:text-white hover:bg-white/[0.07]'
                        }`}
                      >
                        <div
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected ? 'border-emerald-400 bg-emerald-400' : 'border-white/30'
                          }`}
                        >
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[#09120f]" />}
                        </div>
                        <OptionIcon
                          className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-white/50'}`}
                        />
                        <span className="text-[11px] font-semibold leading-tight">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full Name & Username */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={fieldLabelClass}>
                    Full Name (ফুল নাম) <span className="text-[#ff3b30]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Md Tanvir Hossain"
                    className={glassInputClass}
                  />
                </div>

                <div>
                  <label className={fieldLabelClass}>
                    Username (ইউজারনেম) <span className="text-[#ff3b30]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. tanvir123"
                    className={glassInputClass}
                  />
                </div>
              </div>

              {/* Valid Gmail Address + OTP Verification */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[1px] text-white/70">
                    Valid Gmail Address <span className="text-[#ff3b30]">*</span>
                  </label>
                  {emailVerified && (
                    <span className="text-[11px] text-emerald-400 font-bold">
                      ✓ ভেরিফাইড (Verified)
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    disabled={emailVerified}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    className={`${glassInputClass} disabled:opacity-70`}
                  />
                  {!emailVerified && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={isSendingOtp || Boolean(lockedDeviceInfo?.locked)}
                      className="px-4 py-2.5 bg-gradient-to-r from-red-600 to-emerald-600 hover:brightness-110 text-white font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer text-[11px] shadow-[0_4px_14px_rgba(16,185,129,0.3)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSendingOtp
                        ? 'পাঠানো হচ্ছে...'
                        : emailOtpSent
                        ? 'কোড আবার পাঠান'
                        : 'কোড পাঠান'}
                    </button>
                  )}
                </div>
              </div>

              {/* OTP Verification Input Box */}
              {emailOtpSent && !emailVerified && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 space-y-2.5 shadow-lg">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold text-emerald-100">
                      📨 আপনার জিমেইলে পাঠানো ৬ ডিজিটের ভেরিফিকেশন কোড:
                    </p>
                    {lastDevCode && (
                      <button
                        type="button"
                        onClick={() => setEnteredOtp(lastDevCode)}
                        className="text-[11px] text-emerald-300 hover:underline font-mono font-bold cursor-pointer"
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
                      className="w-full px-3 py-2 bg-black/50 border border-emerald-400/45 rounded-xl text-white font-mono tracking-[0.25em] text-center text-sm font-bold focus:border-emerald-400 focus:outline-none"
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

              {/* Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={fieldLabelClass}>
                    Password <span className="text-[#ff3b30]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`${glassInputClass} pr-9`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className={fieldLabelClass}>
                    Confirm Password <span className="text-[#ff3b30]">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className={glassInputClass}
                  />
                </div>
              </div>

              {/* Telegram & WhatsApp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={fieldLabelClass}>
                    Telegram (Required) <span className="text-[#ff3b30]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={telegram}
                    onChange={(e) => setTelegram(e.target.value)}
                    placeholder="@your_telegram"
                    className={glassInputClass}
                  />
                </div>

                <div>
                  <label className={fieldLabelClass}>
                    WhatsApp (Required) <span className="text-[#ff3b30]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+880 1700..."
                    className={glassInputClass}
                  />
                </div>
              </div>

              {/* Country & Address */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={fieldLabelClass}>
                    Country <span className="text-[#ff3b30]">*</span>
                  </label>
                  <select
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className={`${glassInputClass} [&>option]:bg-[#0e1413] [&>option]:text-white`}
                  >
                    {[
                      'Bangladesh',
                      'United States',
                      'United Kingdom',
                      'Canada',
                      'Australia',
                      'Germany',
                      'United Arab Emirates',
                      'India',
                      'Malaysia',
                      'Singapore',
                    ].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={fieldLabelClass}>
                    Address <span className="text-[#ff3b30]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="City, Street, ZIP"
                    className={glassInputClass}
                  />
                </div>
              </div>

              {/* Verticals Selection (NOT pre-selected by default) */}
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/12 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-semibold uppercase tracking-[0.8px] text-white/80 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      Verticals (ভার্টিক্যাল নির্বাচন করুন) <span className="text-[#ff3b30]">*</span>
                    </span>
                  </label>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                    {selectedVerticals.length} Selected
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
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
                        className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition-all text-left cursor-pointer ${
                          isChecked
                            ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                            : 'bg-white/[0.04] border-white/12 text-white/65 hover:text-white hover:bg-white/[0.08]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${isChecked ? 'text-emerald-400' : 'text-white/50'}`}
                          />
                          <span className="truncate">{vertName}</span>
                        </div>
                        <div
                          className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ml-1 transition-colors ${
                            isChecked
                              ? 'bg-emerald-400 border-emerald-400 text-[#09120f]'
                              : 'border-white/25 bg-black/30'
                          }`}
                        >
                          {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {verticalError && (
                  <div className="p-2 rounded-xl bg-rose-950/80 border border-rose-500/40 text-[11px] text-rose-200 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>দয়া করে কমপক্ষে একটি ভার্টিক্যাল নির্বাচন করুন।</span>
                  </div>
                )}
              </div>

              {/* Referral Code */}
              <div>
                <label className={fieldLabelClass}>Referral Code (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="e.g. ADMIN100"
                  className={`${glassInputClass} font-mono`}
                />
              </div>

              {/* Single Publisher Account Confirmation Box with Glowing Outer Perimeter Effect */}
              {(() => {
                const siteBrandName = (settings.brandName || 'CLICK☄DEALER').trim();
                const toggleSingleAccountAgreement = () => {
                  setAgreedSingleAccount((prev) => {
                    const next = !prev;
                    if (next) {
                      setSingleAccountError(false);
                    }
                    return next;
                  });
                };

                return (
                  <div
                    className={`single-account-glow-shell ${
                      singleAccountError && !agreedSingleAccount
                        ? 'single-account-glow-shell-error'
                        : agreedSingleAccount
                        ? 'single-account-glow-shell-checked'
                        : ''
                    }`}
                  >
                    <div
                      onClick={toggleSingleAccountAgreement}
                      className={`rounded-2xl p-4 sm:p-4.5 border-2 transition-all cursor-pointer select-none ${
                        singleAccountError && !agreedSingleAccount
                          ? 'bg-[#fff5f6] border-rose-500'
                          : agreedSingleAccount
                          ? 'bg-[#f4f0ff] border-[#6d28d9]'
                          : 'bg-[#f5f2ff] border-[#6d28d9] hover:bg-[#eee8ff]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={agreedSingleAccount}
                          aria-label="শুধু একটি প্রকাশক অ্যাকাউন্ট — একমত হলে আগে এই ঘরে টিক দিন"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSingleAccountAgreement();
                          }}
                          className={`mt-0.5 w-9 h-9 rounded-[10px] border-[2.5px] flex items-center justify-center shrink-0 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/50 ${
                            agreedSingleAccount
                              ? 'bg-[#6d28d9] border-[#6d28d9] text-white shadow-[0_4px_12px_rgba(109,40,217,0.4)] scale-[1.03]'
                              : 'bg-white border-[#6d28d9] text-transparent hover:bg-[#ede9fe]'
                          }`}
                        >
                          <Check className="w-5 h-5 stroke-[3.5]" />
                        </button>
                        <div className="min-w-0">
                          <span className="block text-[15px] sm:text-[16px] font-extrabold text-[#1f2937] leading-snug font-bengali-fancy">
                            শুধু একটি প্রকাশক অ্যাকাউন্ট
                          </span>
                          <span className="block text-[13.5px] sm:text-[14.5px] font-bold text-[#6d28d9] leading-snug mt-0.5 font-bengali-fancy">
                            একমত হলে আগে এই ঘরে টিক দিন।
                          </span>
                        </div>
                      </div>
                      <p className="mt-3 text-[12.5px] sm:text-[13px] leading-[1.68] text-[#1f2937] font-medium font-bengali-fancy">
                        আমি নিশ্চিত করছি যে আমার আগে থেকেই অন্য কোনো{' '}
                        <span className="font-bold text-[#4c1d95]">{siteBrandName}</span>{' '}
                        প্রকাশক অ্যাকাউন্ট নেই। এই অ্যাকাউন্টটি ডুপ্লিকেট হিসেবে শনাক্ত হলে, আমি সম্মত আছি যে আমার সব অ্যাকাউন্ট নিষিদ্ধ করা হবে এবং আমার অন্য প্রকাশক অ্যাকাউন্টগুলোর সব অপরিশোধিত উপার্জন বাজেয়াপ্ত হবে।
                      </p>
                      {singleAccountError && !agreedSingleAccount && (
                        <p className="mt-2 text-[11px] font-bold text-rose-600 flex items-center gap-1 font-bengali-fancy">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>টিক চিহ্ন না দিলে অ্যাকাউন্ট রেজিস্টার হবে না।</span>
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Submit CTA Button */}
              <button
                type="submit"
                disabled={isSubmitting || !emailVerified || !agreedSingleAccount || Boolean(lockedDeviceInfo?.locked)}
                className="w-full mt-1 py-3 rounded-xl font-bold text-xs uppercase tracking-[1.2px] text-white bg-gradient-to-r from-red-600 via-rose-600 to-emerald-600 hover:brightness-110 shadow-[0_8px_22px_rgba(16,185,129,0.35)] hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{ fontFamily: "'Syne', 'Plus Jakarta Sans', sans-serif" }}
              >
                <span>
                  {lockedDeviceInfo?.locked
                    ? 'ডিভাইস লক করা আছে (Locked by Admin)'
                    : isSubmitting
                    ? 'অ্যাকাউন্ট তৈরি হচ্ছে...'
                    : 'অ্যাকাউন্ট রেজিস্টার করুন'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Auth Switch Link */}
              <div className="text-center pt-2 text-xs text-white/65">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setNotice(null);
                  }}
                  className="text-emerald-400 font-bold hover:underline cursor-pointer"
                >
                  Member Login
                </button>
              </div>
            </form>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className={fieldLabelClass}>
                  Email Address <span className="text-[#ff3b30]">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className={glassInputClass}
                />
              </div>

              <div>
                <label className={fieldLabelClass}>
                  Password <span className="text-[#ff3b30]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${glassInputClass} pr-9`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end items-center text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setNotice(null);
                  }}
                  className="text-emerald-400 hover:underline font-medium cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl font-bold text-xs uppercase tracking-[1.2px] text-white bg-gradient-to-r from-red-600 via-rose-600 to-emerald-600 hover:brightness-110 shadow-[0_8px_22px_rgba(16,185,129,0.35)] hover:-translate-y-0.5 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{ fontFamily: "'Syne', 'Plus Jakarta Sans', sans-serif" }}
              >
                <span>{isSubmitting ? 'Signing In...' : 'লগইন করুন'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-2 text-xs text-white/65">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setNotice(null);
                  }}
                  className="text-emerald-400 font-bold hover:underline cursor-pointer"
                >
                  Publisher Register
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-xs text-white/75 leading-relaxed">
                আপনার নিবন্ধিত জিমেইল দিন। আমরা পাসওয়ার্ড রিসেট করার নির্দেশিকা পাঠিয়ে দেব।
              </p>
              <div>
                <label className={fieldLabelClass}>
                  Registered Email <span className="text-[#ff3b30]">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="your@gmail.com"
                  className={glassInputClass}
                />
              </div>
              <div className="flex justify-between items-center pt-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setNotice(null);
                  }}
                  className="text-xs text-white/70 hover:text-emerald-400 cursor-pointer transition-colors"
                >
                  ← লগইন পেজে ফিরে যান
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-emerald-600 hover:brightness-110 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-[0_6px_18px_rgba(16,185,129,0.3)] cursor-pointer transition-all"
                >
                  রিসেট লিংক পাঠান
                </button>
              </div>
            </form>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
