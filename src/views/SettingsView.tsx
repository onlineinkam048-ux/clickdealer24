import React, { useState, useRef } from 'react';
import {
  Settings,
  Shield,
  Save,
  Check,
  RotateCcw,
  Cloud,
  CheckCircle2,
  User as UserIcon,
  Camera,
  Upload,
  MapPin,
  Phone,
  Mail,
  Send,
  MessageCircle,
  Globe,
  Briefcase,
  DollarSign,
  Link2,
  Copy,
  Sparkles,
  Building,
  AlertCircle,
  Image as ImageIcon,
  Trash2,
  Tag,
  Plus,
  Clock,
  Wrench,
  LogIn,
  LogOut,
  RefreshCw,
  Database,
  UploadCloud,
  Download,
  ShieldCheck,
} from 'lucide-react';
import { FIREBASE_APP_INFO } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { User, PlatformSettings, ManagerProfile } from '../types';
import { BrandName3D } from '../components/BrandName3D';
import {
  getPlatformSettings,
  updatePlatformSettings,
  resetStoreToDefaults,
  updateUserAccountProfile,
  getAllManagers,
  getCurrentUser,
  resetDatabase,
  sanitizeExternalUrl,
  getVerticalCategories,
  addVerticalCategory,
  deleteVerticalCategory,
  resetVerticalCategories,
  subscribeToStore,
  performDailyZeroReset,
  getAsiaDhakaCurrentDateString,
  syncConfigToServer,
  getConversionTypes,
  addConversionType,
  deleteConversionType,
  resetConversionTypes,
  exportPlatformSnapshot,
  importPlatformSnapshot,
} from '../lib/storage';

interface SettingsViewProps {
  currentUser: User;
}

const PRESET_AVATARS = [
  { label: 'Executive Male 1', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80' },
  { label: 'Executive Male 2', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80' },
  { label: 'Executive Male 3', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80' },
  { label: 'Media Buyer 1', url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&auto=format&fit=crop&q=80' },
  { label: 'Media Buyer 2', url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&auto=format&fit=crop&q=80' },
  { label: 'Corporate Female', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({ currentUser: initialUser }) => {
  const [currentUser, setCurrentUser] = useState<User>(() => getCurrentUser() || initialUser);
  const [settings, setSettings] = useState<PlatformSettings>(getPlatformSettings());
  const [activeTab, setActiveTab] = useState<'profile' | 'platform' | 'firebase'>('profile');
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [brandLogoError, setBrandLogoError] = useState('');
  const [verticalCategories, setVerticalCategories] = useState<string[]>(() => getVerticalCategories());
  const [newVerticalInput, setNewVerticalInput] = useState('');
  const [verticalNotice, setVerticalNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [conversionTypes, setConversionTypes] = useState<string[]>(() => getConversionTypes());
  const [newConvTypeInput, setNewConvTypeInput] = useState('');
  const [convTypeNotice, setConvTypeNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const brandLogoFileRef = useRef<HTMLInputElement>(null);
  const backupFileRef = useRef<HTMLInputElement>(null);
  const {
    firebaseUser,
    authReady,
    isAdminEmail,
    isConnected,
    isSyncing,
    lastSyncedAt,
    lastSyncSummary,
    syncError,
    signInWithGoogle,
    signOutFirebase,
    backupNow,
    restoreNow,
    clearSyncError,
  } = useFirebase();
  const [firebaseNotice, setFirebaseNotice] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  React.useEffect(() => {
    const unsub = subscribeToStore(() => {
      setVerticalCategories(getVerticalCategories());
      setConversionTypes(getConversionTypes());
      setSettings((prev) => ({ ...prev, maintenanceMode: getPlatformSettings().maintenanceMode }));
    });
    return () => unsub();
  }, []);

  const isSuperAdmin = currentUser.role === 'super_admin';
  const isManager = currentUser.role === 'manager';
  const isPublisher = currentUser.role === 'publisher';

  // Find manager profile if manager
  const managerProfile = isManager
    ? getAllManagers().find((m) => m.userId === currentUser.id) || getAllManagers()[0]
    : undefined;

  // Profile Form State initialized from currentUser
  const [name, setName] = useState(currentUser.name || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [avatar, setAvatar] = useState(currentUser.avatar || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [whatsapp, setWhatsapp] = useState(currentUser.whatsapp || '');
  const [telegram, setTelegram] = useState(currentUser.telegram || '');
  
  // Address Fields ("সকল ঠিকানা")
  const [address, setAddress] = useState(currentUser.address || '');
  const [city, setCity] = useState(currentUser.city || '');
  const [state, setState] = useState(currentUser.state || '');
  const [zipCode, setZipCode] = useState(currentUser.zipCode || '');
  const [country, setCountry] = useState(currentUser.country || 'Bangladesh');

  // Additional Fields
  const [bio, setBio] = useState(currentUser.bio || '');
  const [website, setWebsite] = useState(currentUser.website || '');
  const [trafficSource, setTrafficSource] = useState(currentUser.trafficSource || '');

  const compressImageFile = (file: File, maxDim = 420): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        if (!result) {
          reject(new Error('Empty image result'));
          return;
        }
        // Keep SVGs or already-small images (<150KB) untouched to preserve crisp vector/alpha
        if (file.type === 'image/svg+xml' || result.length < 180_000) {
          resolve(result);
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(result);
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const outputType = file.type === 'image/png' || file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
          const compressed = canvas.toDataURL(outputType, 0.86);
          resolve(compressed.length < result.length ? compressed : result);
        };
        img.src = result;
      };
      reader.readAsDataURL(file);
    });
  };

  // Handle Photo File Upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Please choose an image under 5MB.');
        return;
      }
      void compressImageFile(file, 400).then((dataUrl) => {
        setAvatar(dataUrl);
      });
    }
  };

  // Save Profile Changes
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateUserAccountProfile(currentUser.id, {
      name,
      email,
      avatar,
      phone,
      whatsapp,
      telegram,
      address,
      city,
      state,
      zipCode,
      country,
      bio,
      website: website.trim() ? sanitizeExternalUrl(website) : '',
      trafficSource,
    });

    setCurrentUser(updated);
    setSettings(getPlatformSettings());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  // Handle Brand Logo File Upload
  const handleBrandLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setBrandLogoError('ছবির সাইজ ৫ মেগাবাইটের কম হতে হবে (Max 5MB)।');
      return;
    }
    setBrandLogoError('');
    void compressImageFile(file, 420)
      .then((dataUrl) => {
        setSettings((prev) => ({ ...prev, brandLogo: dataUrl }));
      })
      .catch(() => {
        setBrandLogoError('ছবিটি প্রসেস করা যায়নি। অন্য ছবি বা লিংক ব্যবহার করুন।');
      });
  };

  // Super Admin: Save General Platform Settings
  const handleSavePlatform = (e: React.FormEvent) => {
    e.preventDefault();
    const { adminProfile: _staleAdminProfile, ...platformUpdates } = settings;
    const saved = updatePlatformSettings(platformUpdates, currentUser);
    setSettings(saved);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleAddVerticalSetting = () => {
    const res = addVerticalCategory(newVerticalInput, currentUser);
    setVerticalNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setNewVerticalInput('');
      setVerticalCategories(res.categories);
      setSettings(getPlatformSettings());
    }
    setTimeout(() => setVerticalNotice(null), 3500);
  };

  const handleDeleteVerticalSetting = (cat: string) => {
    const res = deleteVerticalCategory(cat, currentUser);
    setVerticalNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setVerticalCategories(res.categories);
      setSettings(getPlatformSettings());
    }
    setTimeout(() => setVerticalNotice(null), 3500);
  };

  const handleResetVerticalsSetting = () => {
    const defaults = resetVerticalCategories(currentUser);
    setVerticalCategories(defaults);
    setSettings(getPlatformSettings());
    setVerticalNotice({ type: 'success', text: 'ডিফল্ট Verticals & Categories ফিরিয়ে আনা হয়েছে।' });
    setTimeout(() => setVerticalNotice(null), 3500);
  };

  const handleAddConvTypeSetting = () => {
    const res = addConversionType(newConvTypeInput, currentUser);
    setConvTypeNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setNewConvTypeInput('');
      setConversionTypes(res.types);
      setSettings(getPlatformSettings());
    }
    setTimeout(() => setConvTypeNotice(null), 3500);
  };

  const handleDeleteConvTypeSetting = (type: string) => {
    const res = deleteConversionType(type, currentUser);
    setConvTypeNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setConversionTypes(res.types);
      setSettings(getPlatformSettings());
    }
    setTimeout(() => setConvTypeNotice(null), 3500);
  };

  const handleResetConvTypesSetting = () => {
    const defaults = resetConversionTypes(currentUser);
    setConversionTypes(defaults);
    setSettings(getPlatformSettings());
    setConvTypeNotice({ type: 'success', text: 'ডিফল্ট Conversion Types ফিরিয়ে আনা হয়েছে।' });
    setTimeout(() => setConvTypeNotice(null), 3500);
  };

  const handleResetDefaults = () => {
    if (confirm('Reset demo data back to clean factory defaults?')) {
      resetStoreToDefaults();
      window.location.reload();
    }
  };

  const handleCopyManagerLink = () => {
    if (managerProfile?.referralUrl) {
      navigator.clipboard.writeText(managerProfile.referralUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
            <UserIcon className="w-5 h-5 text-indigo-400" />
            <span>
              {isSuperAdmin
                ? 'Admin Profile & System Settings'
                : isManager
                ? 'Affiliate Manager Account Profile'
                : 'Publisher Account Profile'}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isSuperAdmin
              ? 'Update your official network admin photo, headquarters address, support details, and network policies.'
              : isManager
              ? 'Update your manager photo, personal and office address, WhatsApp and Telegram support channels.'
              : 'Update your publisher profile photo, complete physical address, payment contact, and traffic sources.'}
          </p>
        </div>

        {isSuperAdmin && (
          <button
            onClick={() => {
              if (confirm('Are you sure you want to completely wipe all data? This will reset the platform.')) {
                resetDatabase();
              }
            }}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border border-rose-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Database (Fresh)</span>
          </button>
        )}
        {isSuperAdmin && (
          <button
            onClick={handleResetDefaults}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Store</span>
          </button>
        )}
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-xs text-emerald-200 flex items-center space-x-2 shadow-lg shadow-emerald-950/40">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Profile and address details saved and updated successfully across the network!</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
            activeTab === 'profile'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>
            {isSuperAdmin ? 'Admin Account & Address' : isManager ? 'Manager Profile & Address' : 'My Account & Address'}
          </span>
        </button>

        {isSuperAdmin && (
          <>
            <button
              onClick={() => setActiveTab('platform')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
                activeTab === 'platform'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Platform Policies & Rates</span>
            </button>
            <button
              onClick={() => setActiveTab('firebase')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
                activeTab === 'firebase'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Firebase Cloud Architecture</span>
            </button>
          </>
        )}
      </div>

      {/* TAB 1: Profile & Complete Address Editor (For Everyone: Admin, Manager, Publisher) */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {/* Role Status Badge Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
                {isSuperAdmin ? (
                  <Shield className="w-5 h-5 text-rose-400" />
                ) : isManager ? (
                  <Briefcase className="w-5 h-5 text-purple-400" />
                ) : (
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                )}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-bold text-white tracking-wide">{currentUser.name}</h3>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      isSuperAdmin
                        ? 'font-bengali-fancy bg-gradient-to-r from-red-700 via-rose-700 to-emerald-700 text-white border-emerald-400/40 shadow-sm'
                        : isManager
                        ? 'uppercase bg-purple-500/15 text-purple-300 border-purple-500/30'
                        : 'uppercase bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {isSuperAdmin ? 'নেটওয়ার্ক অ্যাডমিন' : isManager ? 'Affiliate Manager' : 'Active Publisher'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  User ID: <span className="font-mono text-slate-300">{currentUser.id}</span> • Email: {currentUser.email}
                </p>
              </div>
            </div>

            {/* Quick Metrics / Referral for Role */}
            {isManager && managerProfile && (
              <div className="flex items-center space-x-2 w-full sm:w-auto min-w-0">
                <input
                  type="text"
                  readOnly
                  value={managerProfile.referralUrl}
                  className="min-w-0 flex-1 sm:max-w-[200px] px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-purple-300 truncate"
                />
                <button
                  type="button"
                  onClick={handleCopyManagerLink}
                  className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center space-x-1 shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}

            {isPublisher && (
              <div className="flex items-center space-x-3 text-xs bg-slate-950/70 px-3 py-1.5 rounded-xl border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 block">Available Balance</span>
                  <span className="font-mono font-bold text-emerald-400">
                    ${currentUser.balance.available.toFixed(2)}
                  </span>
                </div>
                <div className="border-l border-slate-800 pl-3">
                  <span className="text-[10px] text-slate-400 block">Status</span>
                  <span className="capitalize font-semibold text-white">{currentUser.status}</span>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 1: PHOTO & AVATAR MANAGEMENT (ফটো যুক্ত ও পরিবর্তন) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
              <Camera className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Account Profile Photo (প্রোফাইল ছবি / ফটো)
              </h3>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Photo Live Preview */}
              <div className="relative group shrink-0">
                <img
                  src={avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                  alt={name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-indigo-500/50 shadow-xl shadow-indigo-950/50 group-hover:border-indigo-400 transition-all"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-slate-950/60 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[11px] font-semibold transition-opacity"
                  title="Upload New Photo"
                >
                  <Upload className="w-5 h-5 mb-1 text-indigo-300" />
                  <span>Change Photo</span>
                </button>
              </div>

              {/* Upload & Photo URL controls */}
              <div className="flex-1 w-full space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handlePhotoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-md shadow-indigo-600/25"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image from Computer / Phone</span>
                  </button>
                  <span className="text-[11px] text-slate-400">JPG, PNG, WebP (Max 2MB)</span>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Or Paste Direct Photo URL</label>
                  <input
                    type="text"
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value)}
                    placeholder="https://..."
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 font-mono"
                  />
                </div>

                {/* Quick Preset Avatars */}
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 block mb-1.5">
                    Or Pick from Professional Preset Avatars:
                  </span>
                  <div className="flex items-center space-x-2 overflow-x-auto pb-1">
                    {PRESET_AVATARS.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAvatar(p.url)}
                        className={`relative rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                          avatar === p.url ? 'border-indigo-500 ring-2 ring-indigo-500/40' : 'border-slate-800 hover:border-slate-600'
                        }`}
                        title={p.label}
                      >
                        <img src={p.url} alt={p.label} className="w-9 h-9 object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: PERSONAL & CONTACT INFORMATION */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
              <Mail className="w-4 h-4 text-purple-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Personal & Direct Contact Information (যোগাযোগের তথ্য)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Full Name (পূর্ণ নাম) *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">Account Email (ইমেইল) *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">Mobile / Phone (ফোন নম্বর)</label>
                <div className="relative mt-1">
                  <Phone className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1711-xxxxxx"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">WhatsApp (হোয়াটসঅ্যাপ)</label>
                <div className="relative mt-1">
                  <MessageCircle className="w-3.5 h-3.5 absolute left-3 top-3 text-emerald-400" />
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+880 1711-xxxxxx"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">Telegram Username (টেলিগ্রাম)</label>
                <div className="relative mt-1">
                  <Send className="w-3.5 h-3.5 absolute left-3 top-3 text-sky-400" />
                  <input
                    type="text"
                    value={telegram}
                    onChange={(e) => setTelegram(e.target.value)}
                    placeholder="@username"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">Country of Residence (দেশ) *</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. Bangladesh"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: COMPLETE PHYSICAL ADDRESS (সকল ঠিকানা) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
              <MapPin className="w-4 h-4 text-rose-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Complete Address Details (সম্পূর্ণ ঠিকানা)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="text-[10px] font-semibold text-slate-400">
                  Street Address / House & Road (বাসা / রোড / গ্রাম / মহল্লা / এলাকা) *
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. House #14, Road #27, Sector 3 / গুলশান-২, রোড ৪৫, টাওয়ার ৯"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">City / District (শহর / জেলা) *</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Dhaka / Chittagong / Sylhet"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">State / Division (বিভাগ / স্টেট)</label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="e.g. Dhaka Division"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">Postal / Zip Code (পোস্টাল / জিপ কোড)</label>
                <input
                  type="text"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  placeholder="e.g. 1212"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: ROLE SPECIFIC DETAILS (Website, Traffic, Bio, Notes) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
              <Globe className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                {isPublisher
                  ? 'Traffic Sources & Marketing Channels'
                  : isManager
                  ? 'Manager Specialization & Support Bio'
                  : 'Administrator Bio & System Notes'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {isPublisher && (
                <>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">Website / Primary Landing Page</label>
                    <input
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://..."
                      className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">Primary Traffic Sources</label>
                    <input
                      type="text"
                      value={trafficSource}
                      onChange={(e) => setTrafficSource(e.target.value)}
                      placeholder="e.g. Facebook Ads, Native Ads, TikTok, Google Search"
                      className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="text-[10px] font-semibold text-slate-400">About / Bio / Profile Note</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="A short description of your experience, promotional channels, or support notes..."
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all shadow-lg shadow-indigo-600/30 hover:scale-102"
            >
              <Save className="w-4 h-4" />
              <span>Save Profile & Address (সংরক্ষণ করুন)</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Super Admin Platform Policies */}
      {activeTab === 'platform' && isSuperAdmin && (
        <form onSubmit={handleSavePlatform} className="space-y-6">
          {/* Brand Logo & Platform Name Card */}
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
              <ImageIcon className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Brand Logo &amp; Platform Name (নামের পাশে লোগো যুক্ত করুন)
              </h3>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Live Brand Header Preview */}
              <div className="p-3 rounded-2xl bg-[#0d1322] border border-slate-800 flex items-center space-x-3 shrink-0 min-w-[220px]">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[1.5px] shrink-0">
                  <div className="w-full h-full bg-[#0b0f19] rounded-[10px] flex items-center justify-center overflow-hidden">
                    {settings.brandLogo ? (
                      <img src={settings.brandLogo} alt="Brand Logo" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl leading-none">☄</span>
                    )}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="mb-0.5">
                    <BrandName3D name={settings.brandName || 'CLICK☄DEALER'} size="sm" truncate />
                  </div>
                  <span className="text-[9px] text-slate-400 block truncate">
                    {settings.brandTagline || 'PERFORMANCE AFFILIATE NETWORK'}
                  </span>
                </div>
              </div>

              {/* Upload & Inputs */}
              <div className="flex-1 w-full space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    ref={brandLogoFileRef}
                    onChange={handleBrandLogoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => brandLogoFileRef.current?.click()}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-md shadow-indigo-600/25"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>লোগো আপলোড করুন (Upload Logo)</span>
                  </button>
                  {settings.brandLogo && (
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, brandLogo: '' })}
                      className="px-3 py-2 bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center space-x-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Logo</span>
                    </button>
                  )}
                  <span className="text-[11px] text-slate-400">PNG, JPG, WebP, SVG (Max 2MB)</span>
                </div>

                {brandLogoError && (
                  <p className="text-[11px] text-rose-400 font-medium">{brandLogoError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">Logo Image URL (অথবা লিংক)</label>
                    <input
                      type="text"
                      value={settings.brandLogo || ''}
                      onChange={(e) => setSettings({ ...settings, brandLogo: e.target.value })}
                      placeholder="https://.../logo.png"
                      className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">Brand Name (নাম)</label>
                    <input
                      type="text"
                      value={settings.brandName ?? 'CLICK☄DEALER'}
                      onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                      placeholder="CLICK☄DEALER"
                      className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">Tagline (নিচের ছোট লেখা)</label>
                    <input
                      type="text"
                      value={settings.brandTagline ?? 'PERFORMANCE AFFILIATE NETWORK'}
                      onChange={(e) => setSettings({ ...settings, brandTagline: e.target.value })}
                      placeholder="PERFORMANCE AFFILIATE NETWORK"
                      className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider pb-3 border-b border-slate-800">
              Network Financial Policies & Exchange Rates
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-semibold text-emerald-400">Admin Withdrawal Commission (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="50"
                  value={settings.adminCommissionRatePercent ?? 5}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      adminCommissionRatePercent: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-emerald-500/50 rounded-xl text-emerald-400 font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Deducted from each user &amp; manager withdrawal
                </span>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">Min. Withdrawal ($ USD)</label>
                <input
                  type="number"
                  value={settings.minWithdrawalUSD}
                  onChange={(e) =>
                    setSettings({ ...settings, minWithdrawalUSD: parseFloat(e.target.value) || 50 })
                  }
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">BDT Exchange Rate (per $1 USD)</label>
                <input
                  type="number"
                  step="0.1"
                  value={settings.bdtExchangeRate}
                  onChange={(e) =>
                    setSettings({ ...settings, bdtExchangeRate: parseFloat(e.target.value) || 122.5 })
                  }
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400">Publisher Registration Mode</label>
                <select
                  value={settings.registrationMode}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      registrationMode: e.target.value as 'manual_approval' | 'auto_approval',
                    })
                  }
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                >
                  <option value="manual_approval">Manual Compliance Approval (Recommended)</option>
                  <option value="auto_approval">Instant Automatic Activation</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-semibold text-slate-400">System Announcement Notice Banner</label>
              <input
                type="text"
                value={settings.systemNotice}
                onChange={(e) => setSettings({ ...settings, systemNotice: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
              />
            </div>

            {/* Website Update / Maintenance Mode Control (Admin Toggle) */}
            <div
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                settings.maintenanceMode
                  ? 'bg-rose-950/35 border-rose-500/50'
                  : 'bg-slate-950/90 border-emerald-500/30'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Wrench className={`w-4 h-4 ${settings.maintenanceMode ? 'text-rose-400' : 'text-emerald-400'}`} />
                  <span className="text-xs font-bold text-white">
                    ওয়েবসাইট আপডেট / মেইনটেন্যান্স মোড (Website Update Control)
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  টিক চিহ্ন দিলে কেউ Register বা Login করতে পারবে না এবং ম্যানেজার ও ইউজারদের অ্যাকাউন্টে “এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন...” বার্তা দেখাবে। টিক চিহ্ন তুলে দিলে সবার ড্যাশবোর্ড আবার ওপেন হয়ে যাবে।
                </p>
              </div>
              <label className="flex items-center space-x-2.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 cursor-pointer shrink-0 select-none hover:border-indigo-500/50 transition-colors">
                <input
                  type="checkbox"
                  checked={Boolean(settings.maintenanceMode)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSettings((prev) => ({ ...prev, maintenanceMode: checked }));
                    updatePlatformSettings({ maintenanceMode: checked }, currentUser);
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 3000);
                  }}
                  className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
                />
                <span className={`text-xs font-bold ${settings.maintenanceMode ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {settings.maintenanceMode ? 'আপডেট মোড চালু (লকড)' : 'ড্যাশবোর্ড ওপেন (স্বাভাবিক)'}
                </span>
              </label>
            </div>

            {/* Automatic 12:00 AM Daily Zero Reset Policy */}
            <div className="p-4 rounded-xl bg-slate-950/90 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-amber-200">
                    Automatic 12:00 AM Daily Zero Reset (রাত ১২টার পর সব 0 হয়ে যাওয়ার অটো সিস্টেম)
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  প্রতিদিন রাত ১২:০০ টার (Asia/Dhaka) পর সব একাউন্টের ক্লিক, কনভার্শোন, এবং ব্যালেন্স স্বয়ংক্রিয়ভাবে 0 হয়ে নতুন দিনের কাজ শুরু হবে। শেষ রিসেট তারিখ:{' '}
                  <span className="text-indigo-300 font-mono font-semibold">
                    {settings.lastDailyResetAsiaDhaka}
                  </span>
                </p>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = settings.autoDailyMidnightReset === false;
                    const updated = { ...settings, autoDailyMidnightReset: nextVal };
                    setSettings(updated);
                    updatePlatformSettings({ autoDailyMidnightReset: nextVal }, currentUser);
                    void syncConfigToServer();
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    settings.autoDailyMidnightReset !== false
                      ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {settings.autoDailyMidnightReset !== false ? '✓ Active (ON)' : 'Paused (OFF)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    performDailyZeroReset(getAsiaDhakaCurrentDateString(), currentUser);
                    setSettings(getPlatformSettings());
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 3000);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition shadow-md shadow-amber-600/20"
                >
                  Reset All to 0 Now
                </button>
              </div>
            </div>
          </div>

          {/* Verticals & Categories Management */}
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Tag className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Verticals &amp; Categories Management (ভার্টিক্যাল ও ক্যাটাগরি যোগ/ডিলিট)
                </h3>
              </div>
              <button
                type="button"
                onClick={handleResetVerticalsSetting}
                className="text-[11px] text-slate-400 hover:text-indigo-300 underline"
              >
                Restore Defaults
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newVerticalInput}
                onChange={(e) => setNewVerticalInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddVerticalSetting();
                  }
                }}
                placeholder="নতুন Vertical / Category নাম লিখুন (যেমন: iGaming, Loan, Utilities)..."
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddVerticalSetting}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </div>

            {verticalNotice && (
              <div
                className={`px-3 py-2 rounded-xl text-xs font-medium border ${
                  verticalNotice.type === 'success'
                    ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                }`}
              >
                {verticalNotice.text}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {verticalCategories.length === 0 ? (
                <span className="text-xs text-slate-500 italic">
                  কোনো Vertical / Category নেই — উপরে নতুন নাম লিখে Add করুন।
                </span>
              ) : (
                verticalCategories.map((cat) => (
                  <div
                    key={cat}
                    className="flex items-center space-x-2 pl-3 pr-2 py-1.5 rounded-xl bg-slate-950 border border-slate-700/80 text-xs text-slate-200"
                  >
                    <span>{cat}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteVerticalSetting(cat)}
                      title={`Delete ${cat}`}
                      className="p-0.5 rounded text-rose-400 hover:text-white hover:bg-rose-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Conversion Types Management */}
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Tag className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Conversion Types Management (কনভার্সন টাইপ – CPA, CPL, CPS, CPI যোগ/ডিলিট)
                </h3>
              </div>
              <button
                type="button"
                onClick={handleResetConvTypesSetting}
                className="text-[11px] text-slate-400 hover:text-indigo-300 underline"
              >
                Restore Defaults
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newConvTypeInput}
                onChange={(e) => setNewConvTypeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddConvTypeSetting();
                  }
                }}
                placeholder="নতুন Conversion Type লিখুন (যেমন: FTD, COD, CPC, RevShare)..."
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddConvTypeSetting}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Type</span>
              </button>
            </div>

            {convTypeNotice && (
              <div
                className={`px-3 py-2 rounded-xl text-xs font-medium border ${
                  convTypeNotice.type === 'success'
                    ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                }`}
              >
                {convTypeNotice.text}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {conversionTypes.length === 0 ? (
                <span className="text-xs text-slate-500 italic">
                  কোনো Conversion Type নেই — উপরে নতুন নাম লিখে Add করুন।
                </span>
              ) : (
                conversionTypes.map((type) => (
                  <div
                    key={type}
                    className="flex items-center space-x-2 pl-3 pr-2 py-1.5 rounded-xl bg-slate-950 border border-slate-700/80 text-xs text-slate-200 font-semibold"
                  >
                    <span>{type}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteConvTypeSetting(type)}
                      title={`Delete ${type}`}
                      className="p-0.5 rounded text-rose-400 hover:text-white hover:bg-rose-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all shadow-lg shadow-indigo-600/30"
            >
              <Save className="w-4 h-4" />
              <span>Save Platform Settings</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: Firebase Cloud Database & Sync */}
      {activeTab === 'firebase' && isSuperAdmin && (() => {
        const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
        const isRenderOrExternalHost = Boolean(
          currentHost &&
            !currentHost.endsWith('.run.app') &&
            currentHost !== 'localhost' &&
            currentHost !== '127.0.0.1'
        );

        const handleCopyDomain = () => {
          if (!currentHost || typeof navigator === 'undefined' || !navigator.clipboard) return;
          void navigator.clipboard.writeText(currentHost).then(() => {
            setCopiedDomain(true);
            window.setTimeout(() => setCopiedDomain(false), 2000);
          });
        };

        const handleDownloadSnapshot = () => {
          setBackupError(null);
          setFirebaseNotice(null);
          try {
            const snapshot = exportPlatformSnapshot();
            const jsonText = JSON.stringify(snapshot, null, 2);
            const blob = new Blob([jsonText], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const dateStr = new Date().toISOString().slice(0, 10);
            const a = document.createElement('a');
            a.href = url;
            a.download = `clickdealer-backup-${dateStr}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setFirebaseNotice(
              'সম্পূর্ণ প্ল্যাটফর্ম ব্যাকআপ (.json) ফাইল ডাউনলোড হয়েছে। Render রিডেপ্লয় বা সার্ভার রিস্টার্টের পর এটি রিস্টোর করতে পারবেন।'
            );
          } catch {
            setBackupError('ব্যাকআপ ফাইল তৈরি করতে সমস্যা হয়েছে।');
          }
        };

        const handleImportSnapshotFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          setBackupError(null);
          setFirebaseNotice(null);
          try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            const result = await importPlatformSnapshot(parsed);
            if (!result.success) {
              setBackupError(result.error || 'ব্যাকআপ ফাইল রিস্টোর করা যায়নি।');
              return;
            }
            setFirebaseNotice(
              `সফলভাবে ${result.restoredKeys}টি ডেটা সেকশন রিস্টোর এবং সার্ভারে সিঙ্ক করা হয়েছে।`
            );
          } catch {
            setBackupError('সঠিক JSON ব্যাকআপ ফাইল নির্বাচন করুন।');
          }
        };

        return (
          <div className="space-y-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <Database className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Cloud Firestore Database & Auto-Sync
                  </h3>
                </div>

                {authReady && (
                  <div className="flex items-center space-x-2">
                    {firebaseUser ? (
                      <button
                        type="button"
                        onClick={() => {
                          setFirebaseNotice(null);
                          setBackupError(null);
                          void signOutFirebase();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out ({firebaseUser.email})</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setFirebaseNotice(null);
                          setBackupError(null);
                          void signInWithGoogle();
                        }}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition shadow-lg shadow-indigo-600/30"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Google দিয়ে সাইন ইন করুন</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {(isRenderOrExternalHost || (syncError && syncError.includes('unauthorized-domain'))) && (
                <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-500/40 text-xs text-amber-100 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center space-x-2 font-bold text-amber-300">
                      <Globe className="w-4 h-4 shrink-0" />
                      <span>Render / Custom Domain Notice (auth/unauthorized-domain)</span>
                    </div>
                    {currentHost && (
                      <div className="flex items-center space-x-1.5 bg-slate-950/90 border border-amber-500/30 rounded-lg px-2.5 py-1">
                        <span className="text-[11px] text-slate-400">Current Domain:</span>
                        <code className="font-mono text-[11px] text-amber-300 select-all">
                          {currentHost}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyDomain}
                          className="ml-1 p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                          title="Copy domain"
                        >
                          {copiedDomain ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-amber-100/90 leading-relaxed">
                    Google-এর বিল্ট-ইন প্রজেক্টে কেবল <code className="font-mono text-amber-300">*.run.app</code> ও <code className="font-mono text-amber-300">localhost</code> অনুমোদিত থাকে। তাই Render ডোমেইন (<code className="font-mono text-amber-300">{currentHost}</code>) থেকে সরাসরি Google Sign-In চালাতে চাইলে:
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-amber-200/90">
                    <li>
                      Render Dashboard-এর <span className="font-semibold text-white">Environment Variables</span>-এ আপনার নিজস্ব Firebase প্রজেক্টের <code className="font-mono">VITE_FIREBASE_*</code> ভ্যালুগুলো সেট করে রিডেপ্লয় করুন এবং আপনার Firebase Console &gt; Authentication &gt; Settings &gt; Authorized domains-এ <code className="font-mono">{currentHost}</code> যোগ করুন।
                    </li>
                    <li>
                      অথবা AI Studio অ্যাপ URL (<code className="font-mono">*.run.app</code>) থেকে Cloud Firestore Sync ব্যবহার করুন, এবং Render-এর জন্য নিচের <span className="font-semibold text-white">JSON Backup & Restore</span> ব্যবহার করুন।
                    </li>
                  </ul>
                </div>
              )}

              {syncError && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-start justify-between gap-2">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{syncError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearSyncError}
                    className="text-[11px] text-rose-300 hover:text-white underline shrink-0"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              )}

              {backupError && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-start justify-between gap-2">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{backupError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBackupError(null)}
                    className="text-[11px] text-rose-300 hover:text-white underline shrink-0"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              )}

              {firebaseNotice && (
                <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{firebaseNotice}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Project ID</span>
                  <p className="text-slate-200 font-mono text-[11px] mt-1 break-all">
                    {FIREBASE_APP_INFO.projectId}
                  </p>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Firestore Database</span>
                  <p className="text-indigo-300 font-mono text-[11px] mt-1 break-all">
                    {FIREBASE_APP_INFO.databaseId}
                  </p>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Sync Account Status</span>
                  <p
                    className={`font-semibold text-[11px] mt-1 ${
                      firebaseUser && isAdminEmail
                        ? 'text-emerald-400'
                        : firebaseUser
                        ? 'text-amber-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {firebaseUser && isAdminEmail
                      ? `সংযুক্ত (${firebaseUser.email})`
                      : firebaseUser
                      ? `ভিন্ন ইমেইল (${firebaseUser.email}) — অ্যাডমিন ইমেইল নয়`
                      : isConnected
                      ? 'সাইন ইন করা নেই'
                      : 'অফলাইন / কনফিগারেশন ত্রুটি'}
                  </p>
                </div>
              </div>

              {firebaseUser && !isAdminEmail && (
                <div className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-500/40 text-xs text-amber-200 leading-relaxed">
                  বর্তমানে আপনি <span className="font-mono font-semibold">{firebaseUser.email}</span> দিয়ে সাইন ইন করেছেন। ক্লাউড ডেটাবেজ সিঙ্ক করার জন্য অনুগ্রহ করে Sign Out করে আপনার অ্যাডমিন Google অ্যাকাউন্ট (<span className="font-mono">onlineinkam048@gmail.com</span> অথবা <span className="font-mono">clickdealeradmin@gmail.com</span>) দিয়ে সাইন ইন করুন।
                </div>
              )}

              {firebaseUser && isAdminEmail && (
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400">
                        <ShieldCheck className="w-4 h-4" />
                        <span>অটো-সিঙ্ক চালু আছে (সকল পরিবর্তন স্বয়ংক্রিয়ভাবে Firestore-এ সেভ হয়)</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {lastSyncedAt
                          ? `সর্বশেষ সিঙ্ক: ${new Date(lastSyncedAt).toLocaleString()}`
                          : 'যেকোনো পরিবর্তন ২.৫ সেকেন্ডের মধ্যে স্বয়ংক্রিয়ভাবে ব্যাকআপ হবে।'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={() => {
                          setFirebaseNotice(null);
                          setBackupError(null);
                          void backupNow(true).then((res) => {
                            if (res) {
                              setFirebaseNotice(
                                `সফলভাবে ক্লাউডে ব্যাকআপ হয়েছে (আপডেট: ${res.pushedDocs} ডকুমেন্ট, মুছে ফেলা: ${res.deletedDocs})।`
                              );
                            }
                          });
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center space-x-1.5 transition"
                      >
                        {isSyncing ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5" />
                        )}
                        <span>এখনই ক্লাউডে সেভ করুন</span>
                      </button>

                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={() => {
                          setFirebaseNotice(null);
                          setBackupError(null);
                          void restoreNow(true).then((res) => {
                            if (res) {
                              setFirebaseNotice(
                                res.pulledDocs > 0
                                  ? `ক্লাউড থেকে সফলভাবে ${res.pulledDocs}টি রেকর্ড রিস্টোর করা হয়েছে এবং সার্ভারে সিঙ্ক হয়েছে।`
                                  : 'ক্লাউডে এখনো কোনো সংরক্ষিত ডেটা নেই।'
                              );
                            }
                          });
                        }}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center space-x-1.5 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>ক্লাউড থেকে রিস্টোর করুন</span>
                      </button>
                    </div>
                  </div>

                  {lastSyncSummary && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                      <div className="p-2 rounded-lg bg-slate-900 text-slate-300">
                        Users: <span className="font-bold text-white">{lastSyncSummary.collections.users}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-900 text-slate-300">
                        Managers: <span className="font-bold text-white">{lastSyncSummary.collections.managers}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-900 text-slate-300">
                        Offers: <span className="font-bold text-white">{lastSyncSummary.collections.offers}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-900 text-slate-300">
                        Smartlinks: <span className="font-bold text-white">{lastSyncSummary.collections.smartlinks}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Full Network Backup & Restore (.json Snapshot) - Works everywhere including Render */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-indigo-500/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center space-x-2 text-xs font-bold text-indigo-300">
                      <Cloud className="w-4 h-4" />
                      <span>Full Network Backup & Restore (.json Snapshot)</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      Google Sign-In ছাড়াই Render বা যেকোনো ডোমেইন থেকে সকল ইউজার, ম্যানেজার, অফার, স্মার্টলিঙ্ক, পেমেন্ট ও সেটিংস এক ক্লিকে JSON ফাইলে ব্যাকআপ ও রিস্টোর করুন।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadSnapshot}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>সম্পূর্ণ ব্যাকআপ ডাউনলোড (.json)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => backupFileRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>ব্যাকআপ ফাইল রিস্টোর করুন (.json)</span>
                    </button>

                    <input
                      ref={backupFileRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportSnapshotFile}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-1.5">
                <p className="font-semibold text-slate-200">গুরুত্বপূর্ণ তথ্য (Render Free & Starter Tier):</p>
                <p>
                  ১) এই প্রজেক্টে Firebase Firestore Security Rules (`firestore.rules`) ও Google Sign-In সক্রিয় করা হয়েছে।
                </p>
                <p>
                  ২) ব্রাউজার থেকে অ্যাডমিন Google অ্যাকাউন্টে সাইন ইন থাকলে সকল ইউজার, ম্যানেজার, অফার, স্মার্টলিঙ্ক, পেমেন্ট, কনভার্সন ও সেটিংস Cloud Firestore-এ স্থায়ীভাবে সংরক্ষিত থাকে এবং Render-এর সার্ভার রিস্টার্ট হলেও রিস্টোর হয়ে যায়।
                </p>
                <p className="text-slate-400">
                  ৩) Render-এ নিজস্ব Firebase প্রজেক্ট ব্যবহার করতে চাইলে `.env.example` অনুযায়ী Render Environment Variables-এ `VITE_FIREBASE_*` সেট করুন এবং সেই প্রজেক্টে Render ডোমেইনটি Authorized Domains-এ যোগ করুন।
                </p>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
