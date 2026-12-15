import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Users,
  Copy,
  Check,
  Plus,
  Send,
  MessageCircle,
  Edit2,
  Trash2,
  AlertTriangle,
  X,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  Globe,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  Home,
  Shield,
  CheckSquare,
  Zap,
  BarChart3,
  CreditCard,
  MessageSquare,
  FileText,
  UserCheck,
  Sliders,
  CheckCheck,
} from 'lucide-react';
import {
  User,
  ManagerProfile,
  UserStatus,
  ManagerPermissions,
  DEFAULT_MANAGER_PERMISSIONS,
} from '../types';
import {
  getAllManagers,
  getAllUsers,
  adminUpdateManager,
  deleteManagerProfile,
  adminCreateUser,
  subscribeToStore,
  getAppOrigin,
} from '../lib/storage';

interface PermissionConfig {
  key: keyof ManagerPermissions;
  titleBn: string;
  titleEn: string;
  descBn: string;
  icon: React.ReactNode;
  category: 'offers' | 'publishers' | 'tracking' | 'finance' | 'support';
}

const MANAGER_PERMISSION_CONFIGS: PermissionConfig[] = [
  {
    key: 'canApproveOffers',
    titleBn: 'অফার রিকোয়েস্ট অনুমোদন ও কন্ট্রোল',
    titleEn: 'Approve & Reject Offer Requests',
    descBn: 'আওতাভুক্ত ও রেফারেল পাবলিশারদের জন্য অফার রিকোয়েস্ট অনুমোদন ও বাতিল করার ক্ষমতা।',
    icon: <Briefcase className="w-4 h-4 text-indigo-400" />,
    category: 'offers',
  },
  {
    key: 'canApproveSmartlinks',
    titleBn: 'স্মার্টলিঙ্ক রিকোয়েস্ট অনুমোদন ও কন্ট্রোল',
    titleEn: 'Approve & Reject Smartlink Requests',
    descBn: 'আওতাভুক্ত ও রেফারেল পাবলিশারদের জন্য স্মার্টলিঙ্ক অ্যাক্সেস অনুমোদন ও বাতিল করার ক্ষমতা।',
    icon: <Zap className="w-4 h-4 text-amber-400" />,
    category: 'offers',
  },
  {
    key: 'canManageCatalog',
    titleBn: 'অফার ও স্মার্টলিঙ্ক মার্কেটপ্লেস ব্রাউজ',
    titleEn: 'Browse Offers & Smartlinks Catalog',
    descBn: 'নেটওয়ার্কের সকল সক্রিয় অফার ও স্মার্টলিঙ্ক ডিরেক্টরি ব্রাউজ করার অধিকার।',
    icon: <Globe className="w-4 h-4 text-purple-400" />,
    category: 'offers',
  },
  {
    key: 'canManagePublishers',
    titleBn: 'পাবলিশার ম্যানেজমেন্ট ও স্ট্যাটাস কন্ট্রোল',
    titleEn: 'Publisher Profile & Status Control',
    descBn: 'অধীনস্থ পাবলিশারদের প্রোফাইল দেখা, অ্যাক্টিভ/পেন্ডিং/সাসপেন্ড স্ট্যাটাস পরিবর্তন।',
    icon: <Users className="w-4 h-4 text-emerald-400" />,
    category: 'publishers',
  },
  {
    key: 'canCreatePublishers',
    titleBn: 'নতুন পাবলিশার অ্যাকাউন্ট তৈরি',
    titleEn: 'Create New Publishers Under Manager',
    descBn: 'সরাসরি নিজের রেফারেল নেটওয়ার্কে নতুন পাবলিশার তৈরি ও অনুমোদন দেওয়ার ক্ষমতা।',
    icon: <UserCheck className="w-4 h-4 text-cyan-400" />,
    category: 'publishers',
  },
  {
    key: 'canDeletePublishers',
    titleBn: 'পাবলিশার অ্যাকাউন্ট ডিলিট',
    titleEn: 'Delete Assigned Publishers',
    descBn: 'নিজের অধীনস্থ অবাঞ্ছিত বা স্প্যাম পাবলিশার অ্যাকাউন্ট স্থায়ীভাবে ডিলিট করার অধিকার।',
    icon: <Trash2 className="w-4 h-4 text-rose-400" />,
    category: 'publishers',
  },
  {
    key: 'canViewConversions',
    titleBn: 'কনভার্সন ট্র্যাকিং ও রিভিউ',
    titleEn: 'View & Review Conversions',
    descBn: 'পাবলিশারদের জেনারেট হওয়া কনভার্সন লিস্ট ও পেআউট ডাটা দেখা এবং অনুমোদন পর্যালোচনা।',
    icon: <CheckSquare className="w-4 h-4 text-purple-400" />,
    category: 'tracking',
  },
  {
    key: 'canViewClicks',
    titleBn: 'ক্লিক ট্র্যাকিং হিস্ট্রি ও লগ',
    titleEn: 'View Click Tracking Logs',
    descBn: 'রিয়েল-টাইম ক্লিক আইডি, আইপি, দেশ, সাবআইডি এবং ট্রাফিক অ্যানালিটিক্স হিস্ট্রি।',
    icon: <Globe className="w-4 h-4 text-sky-400" />,
    category: 'tracking',
  },
  {
    key: 'canViewReports',
    titleBn: 'পারফরম্যান্স রিপোর্ট ও অ্যানালিটিক্স',
    titleEn: 'Performance Analytics & Reports',
    descBn: 'টিম ও পাবলিশারদের দৈনিক, সাপ্তাহিক এবং মাসিক আর্নিং চার্ট ও বিস্তারিত রিপোর্ট।',
    icon: <BarChart3 className="w-4 h-4 text-blue-400" />,
    category: 'tracking',
  },
  {
    key: 'canViewPayments',
    titleBn: 'পেমেন্ট রিকোয়েস্ট ও ব্যালেন্স বিবরণ',
    titleEn: 'Payment Requests & Balance Ledger',
    descBn: 'পাবলিশারদের উত্তোলনের রিকোয়েস্ট, বিকাশ/নগদ/ব্যাংক ওয়ালেট ও ব্যালেন্স লেজার দেখা।',
    icon: <CreditCard className="w-4 h-4 text-teal-400" />,
    category: 'finance',
  },
  {
    key: 'canViewInvoices',
    titleBn: 'ইনভয়েস ও বিলিং ম্যানেজমেন্ট',
    titleEn: 'Publisher Invoices & Billing',
    descBn: 'পাবলিশারদের ইনভয়েস স্টেটমেন্ট ও পেমেন্ট ইনভয়েস ভিউ করার অনুমতি।',
    icon: <FileText className="w-4 h-4 text-amber-300" />,
    category: 'finance',
  },
  {
    key: 'canAccessLiveChat',
    titleBn: 'লাইভ চ্যাট সাপোর্ট সিস্টেম',
    titleEn: 'Live Chat Support Messaging',
    descBn: 'পাবলিশারদের সাথে সরাসরি মেসেজিং ও লাইভ চ্যাট সাপোর্ট দেওয়ার অ্যাক্সেস।',
    icon: <MessageSquare className="w-4 h-4 text-pink-400" />,
    category: 'support',
  },
];

interface ManagersViewProps {
  currentUser: User;
  onStartChatWithUser?: (userId: string) => void;
}

export const ManagersView: React.FC<ManagersViewProps> = ({ currentUser, onStartChatWithUser }) => {
  const [managers, setManagers] = useState<ManagerProfile[]>(getAllManagers());
  const [users, setUsers] = useState<User[]>(getAllUsers());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Edit Manager state
  const [editManager, setEditManager] = useState<ManagerProfile | null>(null);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<Record<string, boolean>>({});
  const [copiedCredKey, setCopiedCredKey] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<{
    name: string;
    email: string;
    password: string;
    photo: string;
    status: UserStatus;
    telegram: string;
    whatsapp: string;
    phone: string;
    country: string;
    city: string;
    state: string;
    address: string;
    zipCode: string;
    referralCode: string;
    bio: string;
    auditReason: string;
    permissions: ManagerPermissions;
  }>({
    name: '',
    email: '',
    password: '',
    photo: '',
    status: 'active',
    telegram: '',
    whatsapp: '',
    phone: '',
    country: 'Bangladesh',
    city: '',
    state: '',
    address: '',
    zipCode: '',
    referralCode: '',
    bio: '',
    auditReason: '',
    permissions: { ...DEFAULT_MANAGER_PERMISSIONS },
  });

  // Delete Manager state
  const [deleteTarget, setDeleteTarget] = useState<ManagerProfile | null>(null);
  const [deleteReason, setDeleteReason] = useState<string>('');

  // Add Manager modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [addFormData, setAddFormData] = useState({
    name: '',
    email: '',
    password: '',
    photo: '',
    phone: '',
    telegram: '@manager',
    whatsapp: '+8801700000000',
    country: 'Bangladesh',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    status: 'active' as UserStatus,
    permissions: { ...DEFAULT_MANAGER_PERMISSIONS } as ManagerPermissions,
  });

  const toggleAllAddPermissions = (state: boolean) => {
    const nextPerms = {} as ManagerPermissions;
    MANAGER_PERMISSION_CONFIGS.forEach((cfg) => {
      nextPerms[cfg.key] = state;
    });
    setAddFormData((prev) => ({ ...prev, permissions: nextPerms }));
  };

  const toggleAllEditPermissions = (state: boolean) => {
    const nextPerms = {} as ManagerPermissions;
    MANAGER_PERMISSION_CONFIGS.forEach((cfg) => {
      nextPerms[cfg.key] = state;
    });
    setEditFormData((prev) => ({ ...prev, permissions: nextPerms }));
  };

  const isSuperAdmin = currentUser.role === 'super_admin';

  // Real-time synchronization
  useEffect(() => {
    const unsubscribe = subscribeToStore(() => {
      setManagers(getAllManagers());
      setUsers(getAllUsers());
    });
    return () => unsubscribe();
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleCopyLink = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyCredential = (key: string, value: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedCredKey(key);
    setTimeout(() => setCopiedCredKey(null), 1800);
  };

  // Open Edit Modal
  const handleOpenEdit = (m: ManagerProfile) => {
    const matchedUser = users.find(
      (u) => u.id === m.userId || u.email.trim().toLowerCase() === (m.email || '').trim().toLowerCase()
    );
    const initialPerms: ManagerPermissions = m.permissions
      ? { ...DEFAULT_MANAGER_PERMISSIONS, ...m.permissions }
      : matchedUser?.permissions
      ? { ...DEFAULT_MANAGER_PERMISSIONS, ...matchedUser.permissions }
      : { ...DEFAULT_MANAGER_PERMISSIONS };

    setEditManager(m);
    setShowEditPassword(false);
    setEditFormData({
      name: m.name,
      email: m.email,
      password: m.password || matchedUser?.password || '',
      photo: m.photo || '',
      status: m.status || 'active',
      telegram: m.telegram || '',
      whatsapp: m.whatsapp || '',
      phone: m.phone || '',
      country: m.country || 'Bangladesh',
      city: m.city || '',
      state: m.state || '',
      address: m.address || '',
      zipCode: m.zipCode || '',
      referralCode: m.referralCode || '',
      bio: m.bio || '',
      auditReason: 'Super Admin updated affiliate manager details & permissions',
      permissions: initialPerms,
    });
  };

  // Submit Edit
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editManager) return;

    const res = adminUpdateManager(
      editManager.id,
      {
        name: editFormData.name.trim(),
        email: editFormData.email.trim(),
        ...(editFormData.password.trim() ? { password: editFormData.password.trim() } : {}),
        photo: editFormData.photo.trim() || editManager.photo,
        status: editFormData.status,
        telegram: editFormData.telegram.trim(),
        whatsapp: editFormData.whatsapp.trim(),
        phone: editFormData.phone.trim(),
        country: editFormData.country.trim(),
        city: editFormData.city.trim(),
        state: editFormData.state.trim(),
        address: editFormData.address.trim(),
        zipCode: editFormData.zipCode.trim(),
        referralCode: editFormData.referralCode.trim(),
        referralUrl: `${getAppOrigin()}/?ref=${editFormData.referralCode.trim()}`,
        bio: editFormData.bio.trim(),
        permissions: editFormData.permissions,
      },
      currentUser,
      editFormData.auditReason
    );

    if (res.success) {
      showToast('success', `ম্যানেজার "${editFormData.name}"-এর তথ্য ও পারমিশন সফলভাবে আপডেট হয়েছে!`);
      setEditManager(null);
      setManagers(getAllManagers());
      setUsers(getAllUsers());
    } else {
      showToast('error', res.error || 'আপডেট করতে ব্যর্থ হয়েছে');
    }
  };

  // Open Delete Modal
  const handleOpenDelete = (m: ManagerProfile) => {
    if (m.userId === currentUser.id) {
      showToast('error', 'আপনি নিজের অ্যাকাউন্ট ডিলেট করতে পারবেন না!');
      return;
    }
    setDeleteTarget(m);
    setDeleteReason('Management restructuring / inactive manager termination');
  };

  // Submit Delete
  const handleConfirmDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    const res = deleteManagerProfile(deleteTarget.id, currentUser, deleteReason);
    if (res.success) {
      showToast(
        'success',
        `ম্যানেজার "${deleteTarget.name}" (${deleteTarget.email}) এবং তার অ্যাকাউন্ট স্থায়ীভাবে ডিলেট করা হয়েছে।`
      );
      setDeleteTarget(null);
      setManagers(getAllManagers());
      setUsers(getAllUsers());
    } else {
      showToast('error', res.error || 'ম্যানেজার ডিলেট করা যায়নি');
    }
  };

  // Create Manager
  const handleCreateManager = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addFormData.name.trim() || !addFormData.email.trim() || !addFormData.password.trim()) {
      showToast('error', 'পুরো নাম, ইমেইল এবং পাসওয়ার্ড পূরণ করা আবশ্যক!');
      return;
    }

    const res = adminCreateUser(
      {
        name: addFormData.name.trim(),
        email: addFormData.email.trim(),
        password: addFormData.password.trim(),
        avatar: addFormData.photo.trim() || undefined,
        role: 'manager',
        status: addFormData.status,
        country: addFormData.country.trim() || 'Bangladesh',
        city: addFormData.city.trim(),
        state: addFormData.state.trim(),
        address: addFormData.address.trim(),
        zipCode: addFormData.zipCode.trim(),
        phone: addFormData.phone.trim(),
        telegram: addFormData.telegram.trim(),
        whatsapp: addFormData.whatsapp.trim(),
        bio: 'Affiliate Account Manager',
        permissions: addFormData.permissions,
      },
      currentUser
    );

    if (res.success) {
      showToast('success', `নতুন ম্যানেজার "${addFormData.name}" সফলভাবে পারমিশনসহ যুক্ত করা হয়েছে!`);
      setIsAddModalOpen(false);
      setAddFormData({
        name: '',
        email: '',
        password: '',
        photo: '',
        phone: '',
        telegram: '@manager',
        whatsapp: '+8801700000000',
        country: 'Bangladesh',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        status: 'active',
        permissions: { ...DEFAULT_MANAGER_PERMISSIONS },
      });
      setManagers(getAllManagers());
      setUsers(getAllUsers());
    } else {
      showToast('error', res.error || 'ম্যানেজার তৈরি করা যায়নি');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between shadow-lg animate-in slide-in-from-top-2 duration-200 ${
            notification.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/80 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span className="text-xs font-medium">{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-300"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
              <Briefcase className="w-5 h-5 text-purple-400" />
              <span>অ্যাফিলিয়েট ম্যানেজার প্যানেল (Managers Roster &amp; Control)</span>
            </h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
              মোট: {managers.length} জন (Unlimited)
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            ম্যানেজারদের বিবরণ, রেফারেল লিংক, পাবলিশার সংখ্যা পর্যবেক্ষণ, এডিট ও ডিলেট নিয়ন্ত্রণ — অ্যাডমিন আনলিমিটেড ম্যানেজার যোগ করতে পারবেন।
          </p>
        </div>

        {isSuperAdmin && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-lg shadow-purple-600/20 transition-all shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন ম্যানেজার যোগ করুন (Add Manager)</span>
          </button>
        )}
      </div>

      {/* Managers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {managers.length === 0 ? (
          <div className="col-span-2 py-12 text-center text-slate-500 text-xs bg-slate-900/50 rounded-2xl border border-slate-800">
            কোনো ম্যানেজার অ্যাকাউন্ট পাওয়া যায়নি।
          </div>
        ) : (
          managers.map((m) => {
            const isSelf = m.userId === currentUser.id;
            const matchedUser = users.find(
              (u) =>
                u.id === m.userId ||
                u.email.trim().toLowerCase() === (m.email || '').trim().toLowerCase()
            );
            const resolvedPassword = m.password || matchedUser?.password || '';
            return (
              <div
                key={m.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4 hover:border-slate-700 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <img
                      src={m.photo}
                      alt={m.name}
                      className="w-12 h-12 rounded-xl object-cover border border-purple-500/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <h3 className="text-sm font-bold text-white truncate">{m.name}</h3>
                        {isSelf && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-mono">
                            You
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        <p className="text-xs text-slate-400 truncate font-mono">{m.email}</p>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleCopyCredential(`mgr_email_${m.id}`, m.email)}
                            className="p-0.5 text-slate-500 hover:text-purple-300 transition-colors shrink-0"
                            title="জিমেইল কপি করুন"
                          >
                            {copiedCredKey === `mgr_email_${m.id}` ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-[10px] text-purple-300 font-semibold mt-0.5">
                        <span>Code: {m.referralCode}</span>
                        <span>•</span>
                        <span>{m.assignedPublisherCount} পাবলিশার বরাদ্দ</span>
                      </div>
                      {isSuperAdmin && (
                        <div className="mt-1.5 inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[10px]">
                          <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                          <span className="text-slate-400">Pass:</span>
                          {resolvedPassword ? (
                            <>
                              <span className="font-mono text-amber-200 select-all">
                                {revealedPasswordIds[m.id] ? resolvedPassword : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedPasswordIds((prev) => ({
                                    ...prev,
                                    [m.id]: !prev[m.id],
                                  }))
                                }
                                className="p-0.5 text-slate-400 hover:text-white transition-colors"
                                title={revealedPasswordIds[m.id] ? 'লুকান' : 'পাসওয়ার্ড দেখুন'}
                              >
                                {revealedPasswordIds[m.id] ? (
                                  <EyeOff className="w-3 h-3" />
                                ) : (
                                  <Eye className="w-3 h-3" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyCredential(`mgr_pwd_${m.id}`, resolvedPassword)}
                                className="p-0.5 text-slate-400 hover:text-emerald-300 transition-colors"
                                title="পাসওয়ার্ড কপি করুন"
                              >
                                {copiedCredKey === `mgr_pwd_${m.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </>
                          ) : (
                            <span className="text-rose-400 font-medium">সেট নেই</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                        m.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : m.status === 'pending'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {m.status}
                    </span>

                    {/* Admin Action Buttons */}
                    {isSuperAdmin && (
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleOpenEdit(m)}
                          className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 transition-colors"
                          title="ম্যানেজার এডিট করুন (Edit Manager)"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {isSelf ? (
                          <button
                            disabled
                            className="p-1.5 rounded-lg bg-slate-800 text-slate-600 cursor-not-allowed opacity-50"
                            title="আপনার নিজের একাউন্ট ডিলেট করা সম্ভব নয়"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleOpenDelete(m)}
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 transition-colors"
                            title="ম্যানেজার ডিলেট করুন (Delete Manager)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Referral Link Box */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                    রিক্রুটমেন্ট রেফারেল URL (Recruitment Referral Link)
                  </span>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      readOnly
                      value={m.referralUrl}
                      className="flex-1 bg-transparent border-none text-indigo-300 font-mono text-xs focus:outline-none"
                    />
                    <button
                      onClick={() => handleCopyLink(m.id, m.referralUrl)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 transition-colors shrink-0"
                      title="Copy Link"
                    >
                      {copiedId === m.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Contact and Chat Row */}
                <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-2">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    {m.telegram && (
                      <a
                        href={`https://t.me/${m.telegram.replace('@', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center space-x-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>{m.telegram}</span>
                      </a>
                    )}
                    {m.whatsapp && (
                      <a
                        href={`https://wa.me/${m.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    {m.phone && (
                      <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-400 flex items-center space-x-1 text-[11px]">
                        <Phone className="w-3 h-3" />
                        <span>{m.phone}</span>
                      </span>
                    )}
                  </div>

                  {onStartChatWithUser && (
                    <button
                      onClick={() => onStartChatWithUser(m.userId)}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
                    >
                      ম্যানেজারের সাথে চ্যাট
                    </button>
                  )}
                </div>

                {/* Manager Permission Indicators */}
                <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-semibold flex items-center space-x-1.5">
                      <Sliders className="w-3.5 h-3.5 text-purple-400" />
                      <span>ম্যানেজার কন্ট্রোল পারমিশন:</span>
                    </span>
                    {(() => {
                      const perms = m.permissions || DEFAULT_MANAGER_PERMISSIONS;
                      const activeCount = Object.values(perms).filter(Boolean).length;
                      const totalCount = MANAGER_PERMISSION_CONFIGS.length;
                      return (
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono border ${
                            activeCount === totalCount
                              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                              : activeCount > 0
                              ? 'bg-purple-950/70 border-purple-500/40 text-purple-300'
                              : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          {activeCount}/{totalCount} ফিচার অ্যাক্টিভ
                        </span>
                      );
                    })()}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(() => {
                      const perms = m.permissions || DEFAULT_MANAGER_PERMISSIONS;
                      return (
                        <>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                              perms.canApproveOffers
                                ? 'bg-indigo-950/60 border-indigo-500/40 text-indigo-300'
                                : 'bg-slate-950/60 border-slate-800 text-slate-600 line-through'
                            }`}
                            title={perms.canApproveOffers ? 'অফার অনুমোদন সক্রিয়' : 'অফার অনুমোদন বন্ধ'}
                          >
                            অফার অনুমোদন
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                              perms.canApproveSmartlinks
                                ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                                : 'bg-slate-950/60 border-slate-800 text-slate-600 line-through'
                            }`}
                            title={perms.canApproveSmartlinks ? 'স্মার্টলিঙ্ক অনুমোদন সক্রিয়' : 'স্মার্টলিঙ্ক অনুমোদন বন্ধ'}
                          >
                            স্মার্টলিঙ্ক অনুমোদন
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                              perms.canManagePublishers
                                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                                : 'bg-slate-950/60 border-slate-800 text-slate-600 line-through'
                            }`}
                            title={perms.canManagePublishers ? 'পাবলিশার কন্ট্রোল সক্রিয়' : 'পাবলিশার কন্ট্রোল বন্ধ'}
                          >
                            পাবলিশার কন্ট্রোল
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                              perms.canViewConversions
                                ? 'bg-purple-950/60 border-purple-500/40 text-purple-300'
                                : 'bg-slate-950/60 border-slate-800 text-slate-600 line-through'
                            }`}
                            title={perms.canViewConversions ? 'কনভার্সন ভিউ সক্রিয়' : 'কনভার্সন ভিউ বন্ধ'}
                          >
                            কনভার্সন
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                              perms.canViewPayments
                                ? 'bg-teal-950/60 border-teal-500/40 text-teal-300'
                                : 'bg-slate-950/60 border-slate-800 text-slate-600 line-through'
                            }`}
                            title={perms.canViewPayments ? 'পেমেন্ট ভিউ সক্রিয়' : 'পেমেন্ট ভিউ বন্ধ'}
                          >
                            পেমেন্ট
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                              perms.canAccessLiveChat
                                ? 'bg-pink-950/60 border-pink-500/40 text-pink-300'
                                : 'bg-slate-950/60 border-slate-800 text-slate-600 line-through'
                            }`}
                            title={perms.canAccessLiveChat ? 'লাইভ চ্যাট সক্রিয়' : 'লাইভ চ্যাট বন্ধ'}
                          >
                            লাইভ চ্যাট
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ===================== EDIT MANAGER MODAL ===================== */}
      {editManager && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl animate-in zoom-in-95 my-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    ম্যানেজার এডিট করুন (Edit Manager: {editManager.name})
                  </h3>
                  <p className="text-xs text-slate-400">Manager ID: {editManager.id}</p>
                </div>
              </div>
              <button
                onClick={() => setEditManager(null)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    পুরো নাম (Full Name) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    জিমেইল / ইমেইল (Gmail / Email) *
                  </label>
                  <input
                    type="email"
                    required
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  অ্যাকাউন্ট পাসওয়ার্ড (Password)
                </label>
                <div className="relative">
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    value={editFormData.password}
                    onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                    placeholder="নতুন পাসওয়ার্ড দিন (খালি রাখলে আগেরটি থাকবে)"
                    className="w-full pl-3 pr-10 py-2 bg-slate-950 border border-slate-700 rounded-xl text-amber-200 focus:border-purple-500 focus:outline-none font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword(!showEditPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                    title={showEditPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  >
                    {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    স্ট্যাটাস (Status)
                  </label>
                  <select
                    value={editFormData.status}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, status: e.target.value as UserStatus })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  >
                    <option value="active">অ্যাক্টিভ (Active)</option>
                    <option value="pending">পেন্ডিং (Pending)</option>
                    <option value="suspended">সাসপেন্ড (Suspended)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    রেফারেল কোড (Referral Code) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.referralCode}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, referralCode: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-indigo-300 font-mono font-bold focus:border-purple-500 focus:outline-none uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    টেলিগ্রাম (Telegram)
                  </label>
                  <input
                    type="text"
                    value={editFormData.telegram}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, telegram: e.target.value })
                    }
                    placeholder="@username"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    হোয়াটসঅ্যাপ (WhatsApp)
                  </label>
                  <input
                    type="text"
                    value={editFormData.whatsapp}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, whatsapp: e.target.value })
                    }
                    placeholder="+8801700000000"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    ফোন নম্বর (Phone)
                  </label>
                  <input
                    type="text"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    placeholder="+880 1712-345678"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    দেশ (Country)
                  </label>
                  <input
                    type="text"
                    value={editFormData.country}
                    onChange={(e) => setEditFormData({ ...editFormData, country: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    ছবি URL (Photo Avatar)
                  </label>
                  <input
                    type="text"
                    value={editFormData.photo}
                    onChange={(e) => setEditFormData({ ...editFormData, photo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none font-mono text-[11px]"
                  />
                </div>
              </div>

              {/* Address Fields */}
              <div className="space-y-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[11px] font-bold text-purple-300 uppercase block">
                  ঠিকানা ও লোকেশন তথ্য (Full Address Details)
                </span>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    বাসা / রোড / এরিয়া ঠিকানা (Street Address)
                  </label>
                  <input
                    type="text"
                    value={editFormData.address}
                    onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                    placeholder="House #12, Road #4, Sector 7"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      শহর / জেলা (City)
                    </label>
                    <input
                      type="text"
                      value={editFormData.city}
                      onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                      placeholder="Dhaka"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      বিভাগ / রাজ্য (State)
                    </label>
                    <input
                      type="text"
                      value={editFormData.state}
                      onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                      placeholder="Dhaka Division"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      পোস্টাল কোড (Zip Code)
                    </label>
                    <input
                      type="text"
                      value={editFormData.zipCode}
                      onChange={(e) => setEditFormData({ ...editFormData, zipCode: e.target.value })}
                      placeholder="1230"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: Manager Feature Permissions & Access Controls */}
              <div className="space-y-3 p-3.5 bg-slate-950/80 rounded-xl border border-purple-500/30">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gradient-to-r from-purple-950/50 via-slate-900 to-indigo-950/40 p-3 rounded-lg border border-purple-500/25">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <Sliders className="w-4 h-4 text-purple-400 shrink-0" />
                      <span className="text-xs font-bold text-white">
                        ম্যানেজার কন্ট্রোল ও পারমিশন সিস্টেম (Feature Controls)
                      </span>
                    </div>
                    <p className="text-[11px] text-purple-200/80">
                      অ্যাডমিন যা যা সিলেক্ট করবেন, এই ম্যানেজার শুধুমাত্র সেই সেই ফিচারগুলো নিয়ন্ত্রণ ও দেখতে পারবেন।
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => toggleAllEditPermissions(true)}
                      className="px-2.5 py-1 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 text-[10px] font-bold flex items-center space-x-1 transition-colors"
                    >
                      <CheckCheck className="w-3 h-3 text-purple-300" />
                      <span>সব সিলেক্ট (All)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAllEditPermissions(false)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 text-[10px] font-bold transition-colors"
                    >
                      সব আনসিলেক্ট
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {MANAGER_PERMISSION_CONFIGS.map((cfg) => {
                    const isEnabled = Boolean(editFormData.permissions[cfg.key]);
                    return (
                      <label
                        key={cfg.key}
                        className={`flex items-start space-x-3 p-2.5 rounded-xl border cursor-pointer select-none transition-all ${
                          isEnabled
                            ? 'bg-purple-950/35 border-purple-500/40 shadow-sm shadow-purple-950/20'
                            : 'bg-slate-950/60 border-slate-800 opacity-60 hover:opacity-90'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={(e) =>
                            setEditFormData((prev) => ({
                              ...prev,
                              permissions: {
                                ...prev.permissions,
                                [cfg.key]: e.target.checked,
                              },
                            }))
                          }
                          className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-900 text-purple-600 focus:ring-purple-500 shrink-0 cursor-pointer"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center space-x-1.5">
                            {cfg.icon}
                            <span className={`text-[11px] font-bold truncate ${isEnabled ? 'text-white' : 'text-slate-400'}`}>
                              {cfg.titleBn}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 line-clamp-2 leading-tight">
                            {cfg.descBn}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  পরিবর্তনের কারণ (Audit Reason)
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.auditReason}
                  onChange={(e) => setEditFormData({ ...editFormData, auditReason: e.target.value })}
                  placeholder="ম্যানেজার প্রোফাইল আপডেটের কারণ লিখুন..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditManager(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold shadow-lg shadow-purple-600/20"
                >
                  পরিবর্তন সেভ করুন (Save Changes)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* ===================== ADD NEW MANAGER MODAL ===================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in zoom-in-95 my-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">নতুন ম্যানেজার অ্যাকাউন্ট তৈরি করুন</h3>
                  <p className="text-xs text-slate-400">Create New Affiliate Manager Account with Full Profile & Address</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManager} className="mt-4 space-y-4 text-xs">
              {/* SECTION 1: Credentials */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 block mb-2 flex items-center space-x-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>অ্যাকাউন্ট ও লগইন তথ্য (Credentials)</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      পুরো নাম (Full Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={addFormData.name}
                      onChange={(e) => setAddFormData({ ...addFormData, name: e.target.value })}
                      placeholder="e.g. Tanvir Ahmed"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      ইমেইল (Email) *
                    </label>
                    <input
                      type="email"
                      required
                      value={addFormData.email}
                      onChange={(e) => setAddFormData({ ...addFormData, email: e.target.value })}
                      placeholder="e.g. tanvir@clickdealer.cpa"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      পাসওয়ার্ড (Password) *
                    </label>
                    <div className="relative">
                      <input
                        type={showAddPassword ? 'text' : 'password'}
                        required
                        value={addFormData.password}
                        onChange={(e) => setAddFormData({ ...addFormData, password: e.target.value })}
                        placeholder="••••••••"
                        className="w-full pl-3 pr-10 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAddPassword(!showAddPassword)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        {showAddPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      স্ট্যাটাস (Status)
                    </label>
                    <select
                      value={addFormData.status}
                      onChange={(e) => setAddFormData({ ...addFormData, status: e.target.value as UserStatus })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    >
                      <option value="active">Active (সক্রিয়)</option>
                      <option value="pending">Pending (অপেক্ষমান)</option>
                      <option value="suspended">Suspended (স্থগিত)</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3">
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    ম্যানেজার ছবির লিংক (Photo URL - ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={addFormData.photo}
                    onChange={(e) => setAddFormData({ ...addFormData, photo: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* SECTION 2: Contact Info */}
              <div className="pt-2 border-t border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block mb-2 flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  <span>যোগাযোগের তথ্য (Contact Information)</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      ফোন নম্বর (Phone)
                    </label>
                    <input
                      type="text"
                      value={addFormData.phone}
                      onChange={(e) => setAddFormData({ ...addFormData, phone: e.target.value })}
                      placeholder="+880 1712-345678"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      দেশ (Country)
                    </label>
                    <input
                      type="text"
                      value={addFormData.country}
                      onChange={(e) => setAddFormData({ ...addFormData, country: e.target.value })}
                      placeholder="Bangladesh"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      টেলিগ্রাম (Telegram)
                    </label>
                    <input
                      type="text"
                      value={addFormData.telegram}
                      onChange={(e) => setAddFormData({ ...addFormData, telegram: e.target.value })}
                      placeholder="@tanvir_cpa"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      হোয়াটসঅ্যাপ (WhatsApp)
                    </label>
                    <input
                      type="text"
                      value={addFormData.whatsapp}
                      onChange={(e) => setAddFormData({ ...addFormData, whatsapp: e.target.value })}
                      placeholder="+8801700000000"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: Full Address Details */}
              <div className="pt-2 border-t border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-2 flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>ঠিকানা ও লোকেশন তথ্য (Full Address Details)</span>
                </span>

                <div className="mb-3">
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    বাসা / রোড / এরিয়া ঠিকানা (Street Address)
                  </label>
                  <input
                    type="text"
                    value={addFormData.address}
                    onChange={(e) => setAddFormData({ ...addFormData, address: e.target.value })}
                    placeholder="e.g. House #14, Road #07, Sector #03, Uttara"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      শহর / জেলা (City)
                    </label>
                    <input
                      type="text"
                      value={addFormData.city}
                      onChange={(e) => setAddFormData({ ...addFormData, city: e.target.value })}
                      placeholder="e.g. Dhaka"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      বিভাগ / রাজ্য (State)
                    </label>
                    <input
                      type="text"
                      value={addFormData.state}
                      onChange={(e) => setAddFormData({ ...addFormData, state: e.target.value })}
                      placeholder="e.g. Dhaka Division"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      পোস্টাল কোড (Zip Code)
                    </label>
                    <input
                      type="text"
                      value={addFormData.zipCode}
                      onChange={(e) => setAddFormData({ ...addFormData, zipCode: e.target.value })}
                      placeholder="e.g. 1230"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: Manager Permissions Matrix */}
              <div className="space-y-3 p-3.5 bg-slate-950/80 rounded-xl border border-purple-500/30 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gradient-to-r from-purple-950/50 via-slate-900 to-indigo-950/40 p-3 rounded-lg border border-purple-500/25">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <Sliders className="w-4 h-4 text-purple-400 shrink-0" />
                      <span className="text-xs font-bold text-white">
                        ম্যানেজার কন্ট্রোল ও পারমিশন সিস্টেম (Feature Controls)
                      </span>
                    </div>
                    <p className="text-[11px] text-purple-200/80">
                      অ্যাডমিন যা যা সিলেক্ট করবেন, এই ম্যানেজার শুধুমাত্র সেই সেই ফিচারগুলো নিয়ন্ত্রণ ও দেখতে পারবেন।
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => toggleAllAddPermissions(true)}
                      className="px-2.5 py-1 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 text-[10px] font-bold flex items-center space-x-1 transition-colors"
                    >
                      <CheckCheck className="w-3 h-3 text-purple-300" />
                      <span>সব সিলেক্ট (All)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAllAddPermissions(false)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 text-[10px] font-bold transition-colors"
                    >
                      সব আনসিলেক্ট
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {MANAGER_PERMISSION_CONFIGS.map((cfg) => {
                    const isEnabled = Boolean(addFormData.permissions[cfg.key]);
                    return (
                      <label
                        key={cfg.key}
                        className={`flex items-start space-x-3 p-2.5 rounded-xl border cursor-pointer select-none transition-all ${
                          isEnabled
                            ? 'bg-purple-950/35 border-purple-500/40 shadow-sm shadow-purple-950/20'
                            : 'bg-slate-950/60 border-slate-800 opacity-60 hover:opacity-90'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={(e) =>
                            setAddFormData((prev) => ({
                              ...prev,
                              permissions: {
                                ...prev.permissions,
                                [cfg.key]: e.target.checked,
                              },
                            }))
                          }
                          className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-900 text-purple-600 focus:ring-purple-500 shrink-0 cursor-pointer"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center space-x-1.5">
                            {cfg.icon}
                            <span className={`text-[11px] font-bold truncate ${isEnabled ? 'text-white' : 'text-slate-400'}`}>
                              {cfg.titleBn}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 line-clamp-2 leading-tight">
                            {cfg.descBn}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2.5 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl font-medium transition-colors cursor-pointer"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold shadow-lg shadow-purple-600/25 transition-all cursor-pointer"
                >
                  ম্যানেজার তৈরি করুন (Create Manager)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== DELETE MANAGER CONFIRMATION MODAL ===================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5 text-rose-400">
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30">
                  <Trash2 className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">ম্যানেজার স্থায়ীভাবে ডিলেট (Delete Manager)</h3>
                  <span className="text-[10px] text-rose-300 font-mono">
                    ID: #{deleteTarget.accountNumber || 100} • AFFILIATE MANAGER
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDelete} className="mt-4 space-y-3.5 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center space-x-3">
                  <img
                    src={deleteTarget.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt={deleteTarget.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-700"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-white text-xs truncate">{deleteTarget.name}</p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">{deleteTarget.email}</p>
                    <div className="flex items-center space-x-2 text-[10px] text-purple-300 mt-0.5">
                      <span>Ref Code: {deleteTarget.referralCode}</span>
                      <span>•</span>
                      <span>টিম মেম্বার: {deleteTarget.assignedPublisherCount || 0} পাবলিশার</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-200 leading-relaxed">
                ⚠️ <strong>সতর্কতা:</strong> এই ম্যানেজারের প্রোফাইল এবং লগইন অ্যাকাউন্ট প্ল্যাটফর্ম থেকে স্থায়ীভাবে মুছে ফেলা হবে। তার অধীনে থাকা পাবলিশাররা স্বয়ংক্রিয়ভাবে ডিরেক্ট নেটওয়ার্ক (Direct Network)-এ স্থানান্তরিত হবে।
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 block mb-1">
                  ডিলেট করার কারণ (Audit / Compliance Reason)
                </label>
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="e.g. Inactive / Management restructure / Terminated"
                  required
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-rose-500 text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-rose-600/30 transition-colors flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>স্থায়ীভাবে ডিলেট করুন</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
