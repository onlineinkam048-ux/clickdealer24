import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Briefcase,
  DollarSign,
  Edit2,
  Trash2,
  Plus,
  MessageSquare,
  X,
  Check,
  Shield,
  Phone,
  Mail,
  MapPin,
  Globe,
  AlertCircle,
  UserCheck,
  Lock,
  Unlock,
  Smartphone,
  Eye,
  EyeOff,
  Layers,
  Tag,
  Copy,
  Clock,
} from 'lucide-react';
import { TrackedDevice, User, UserRole, UserStatus } from '../types';
import {
  getAllUsers,
  getAllManagers,
  getAllDevices,
  lockDeviceByAdmin,
  unlockDeviceByAdmin,
  updateUserStatus,
  assignPublisherManager,
  adjustPublisherBalance,
  adminUpdateUser,
  deleteUser,
  adminCreateUser,
  subscribeToStore,
  getVerticalCategories,
} from '../lib/storage';

export const REGISTRATION_VERTICALS = [
  'Dating',
  'Sweepstakes',
  'E-commerce',
  'Email / ZIP Submit',
  'Finance',
  'Adult',
] as const;

interface UsersViewProps {
  currentUser: User;
  onStartChatWithUser?: (userId: string) => void;
}

export const UsersView: React.FC<UsersViewProps> = ({ currentUser, onStartChatWithUser }) => {
  const [users, setUsers] = useState<User[]>(getAllUsers());
  const [managers, setManagers] = useState(getAllManagers());
  const [devices, setDevices] = useState<TrackedDevice[]>(getAllDevices());
  const [verticalCategories, setVerticalCategories] = useState<string[]>(() => getVerticalCategories());
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Status/Balance/Manager/Device quick action modal
  const [actionTarget, setActionTarget] = useState<{
    user: User;
    action: 'approve' | 'reject' | 'suspend' | 'pending' | 'reactivate' | 'balance' | 'assign_mgr' | 'lock_device' | 'unlock_device';
  } | null>(null);
  const [reasonInput, setReasonInput] = useState('');
  const [balanceAmount, setBalanceAmount] = useState<number>(50);
  const [selectedManagerId, setSelectedManagerId] = useState<string>(managers[0]?.userId || '');

  // Edit User modal state
  const [editUser, setEditUser] = useState<User | null>(null);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<Record<string, boolean>>({});
  const [copiedCredKey, setCopiedCredKey] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<{
    name: string;
    email: string;
    password: string;
    role: UserRole;
    status: UserStatus;
    phone: string;
    telegram: string;
    whatsapp: string;
    country: string;
    city: string;
    state: string;
    address: string;
    zipCode: string;
    website: string;
    trafficSource: string;
    verticals: string[];
    bio: string;
    avatar: string;
    availableBalance: number;
    assignedManagerId: string;
    auditReason: string;
  }>({
    name: '',
    email: '',
    password: '',
    role: 'publisher',
    status: 'active',
    phone: '',
    telegram: '',
    whatsapp: '',
    country: '',
    city: '',
    state: '',
    address: '',
    zipCode: '',
    website: '',
    trafficSource: '',
    verticals: [],
    bio: '',
    avatar: '',
    availableBalance: 0,
    assignedManagerId: '',
    auditReason: '',
  });

  // Delete User confirmation state
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleteReason, setDeleteReason] = useState<string>('');

  // Create User modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'publisher' as UserRole,
    status: 'active' as UserStatus,
    country: 'Bangladesh',
    phone: '',
    telegram: '',
    whatsapp: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    trafficSource: 'Facebook / Native Ads',
    verticals: ['Dating', 'Sweepstakes'] as string[],
    avatar: '',
    initialBalance: 0,
    assignedManagerId: '',
  });

  const isSuperAdmin = currentUser.role === 'super_admin';
  const isManager = currentUser.role === 'manager';
  const currentManagerProfile = isManager ? managers.find((m) => m.userId === currentUser.id) : null;

  // Reactivity with local storage
  useEffect(() => {
    const unsubscribe = subscribeToStore(() => {
      setUsers(getAllUsers());
      setManagers(getAllManagers());
      setDevices(getAllDevices());
      setVerticalCategories(getVerticalCategories());
    });
    return () => unsubscribe();
  }, []);

  const deviceLookupMap = useMemo(() => {
    const map = new Map<string, TrackedDevice>();
    devices.forEach((d) => {
      map.set(d.id, d);
      if (d.hardwareHash) map.set(`hw:${d.hardwareHash}`, d);
      (d.userIds || []).forEach((uid) => {
        if (!map.has(`u:${uid}`)) map.set(`u:${uid}`, d);
      });
    });
    return map;
  }, [devices]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  // Strict manager scoping: Manager can ONLY view & control publishers assigned to or referred by them
  const scopedUsers = useMemo(() => {
    if (isManager) {
      return users.filter(
        (u) =>
          u.role === 'publisher' &&
          (u.assignedManagerId === currentUser.id || u.referredByManagerId === currentUser.id)
      );
    }
    return users;
  }, [users, isManager, currentUser.id]);

  const filteredUsers = scopedUsers.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.country.toLowerCase().includes(search.toLowerCase()) ||
      (u.trafficSource && u.trafficSource.toLowerCase().includes(search.toLowerCase()));

    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleCopyManagerLink = () => {
    if (!currentManagerProfile?.referralUrl) return;
    navigator.clipboard.writeText(currentManagerProfile.referralUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCredential = (key: string, value: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedCredKey(key);
    setTimeout(() => setCopiedCredKey(null), 1800);
  };

  // Open Edit User Modal
  const handleOpenEditModal = (user: User) => {
    setEditUser(user);
    setShowEditPassword(false);
    setEditFormData({
      name: user.name,
      email: user.email,
      password: user.password || '',
      role: user.role,
      status: user.status,
      phone: user.phone || '',
      telegram: user.telegram || '',
      whatsapp: user.whatsapp || '',
      country: user.country || 'Bangladesh',
      city: user.city || '',
      state: user.state || '',
      address: user.address || '',
      zipCode: user.zipCode || '',
      website: user.website || '',
      trafficSource: user.trafficSource || '',
      verticals: user.verticals || [],
      bio: user.bio || '',
      avatar: user.avatar || '',
      availableBalance: user.balance?.available || 0,
      assignedManagerId: user.assignedManagerId || '',
      auditReason: 'Super Admin manual account profile update',
    });
  };

  // Submit Edit User
  const handleSaveEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;

    const isTargetAdmin = editUser.id === 'user_admin' || editUser.role === 'super_admin';
    const res = adminUpdateUser(
      editUser.id,
      {
        name: editFormData.name.trim(),
        email: isTargetAdmin ? editUser.email : editFormData.email.trim(),
        ...(isSuperAdmin && !isTargetAdmin && editFormData.password.trim()
          ? { password: editFormData.password.trim() }
          : {}),
        role: editFormData.role,
        status: editFormData.status,
        phone: editFormData.phone.trim(),
        telegram: editFormData.telegram.trim(),
        whatsapp: editFormData.whatsapp.trim(),
        country: editFormData.country.trim(),
        city: editFormData.city.trim(),
        state: editFormData.state.trim(),
        address: editFormData.address.trim(),
        zipCode: editFormData.zipCode.trim(),
        website: editFormData.website.trim(),
        trafficSource: editFormData.trafficSource.trim(),
        verticals: editFormData.verticals,
        bio: editFormData.bio.trim(),
        avatar: editFormData.avatar.trim() || editUser.avatar,
        assignedManagerId: editFormData.assignedManagerId || undefined,
        balance: {
          ...editUser.balance,
          available: Number(editFormData.availableBalance) || 0,
          total: Math.max(editUser.balance?.total || 0, Number(editFormData.availableBalance) || 0),
        },
      },
      currentUser,
      editFormData.auditReason
    );

    if (res.success) {
      showToast('success', `${editFormData.name}-এর একাউন্ট সফলভাবে আপডেট ও সেভ হয়েছে!`);
      setEditUser(null);
      setUsers(getAllUsers());
      setManagers(getAllManagers());
    } else {
      showToast('error', res.error || 'আপডেট করতে ব্যর্থ হয়েছে');
    }
  };

  // Open Delete User Modal
  const handleOpenDeleteModal = (user: User) => {
    if (user.id === currentUser.id) {
      showToast('error', 'আপনি নিজের সক্রিয় সুপার অ্যাডমিন একাউন্ট ডিলেট করতে পারবেন না!');
      return;
    }
    setDeleteTarget(user);
    setDeleteReason('Super Admin policy review or inactive account termination');
  };

  // Submit Delete User
  const handleConfirmDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    const res = deleteUser(deleteTarget.id, currentUser, deleteReason);
    if (res.success) {
      showToast('success', `একাউন্ট "${deleteTarget.name}" (${deleteTarget.email}) সফলভাবে ডিলেট করা হয়েছে।`);
      setDeleteTarget(null);
      setUsers(getAllUsers());
      setManagers(getAllManagers());
    } else {
      showToast('error', res.error || 'একাউন্ট ডিলেট করা সম্ভব হয়নি');
    }
  };

  // Submit Create User
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminCreateUser(
      {
        name: createFormData.name.trim(),
        email: createFormData.email.trim(),
        password: createFormData.password.trim(),
        role: isManager ? 'publisher' : createFormData.role,
        status: createFormData.status,
        country: createFormData.country.trim(),
        city: createFormData.city.trim(),
        state: createFormData.state.trim(),
        address: createFormData.address.trim(),
        zipCode: createFormData.zipCode.trim(),
        phone: createFormData.phone.trim(),
        telegram: createFormData.telegram.trim(),
        whatsapp: createFormData.whatsapp.trim(),
        trafficSource: createFormData.trafficSource.trim(),
        verticals: createFormData.verticals,
        avatar: createFormData.avatar.trim() || undefined,
        initialBalance: isManager ? 0 : Number(createFormData.initialBalance) || 0,
        assignedManagerId: isManager ? currentUser.id : createFormData.assignedManagerId || undefined,
        referredByManagerId: isManager ? currentUser.id : createFormData.assignedManagerId || undefined,
      },
      currentUser
    );

    if (res.success) {
      showToast('success', `নতুন একাউন্ট "${createFormData.name}" সফলভাবে তৈরি হয়েছে!`);
      setIsCreateModalOpen(false);
      setCreateFormData({
        name: '',
        email: '',
        password: '',
        role: 'publisher',
        status: 'active',
        country: 'Bangladesh',
        phone: '',
        telegram: '',
        whatsapp: '',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        trafficSource: 'Facebook / Native Ads',
        verticals: ['Dating', 'Sweepstakes'],
        avatar: '',
        initialBalance: 0,
        assignedManagerId: '',
      });
      setUsers(getAllUsers());
      setManagers(getAllManagers());
    } else {
      showToast('error', res.error || 'একাউন্ট তৈরি করতে ব্যর্থ হয়েছে');
    }
  };

  // Handle quick action modals (approve, reject, suspend, pending, device lock/unlock, etc.)
  const handleOpenActionModal = (
    user: User,
    action: 'approve' | 'reject' | 'suspend' | 'pending' | 'reactivate' | 'balance' | 'assign_mgr' | 'lock_device' | 'unlock_device'
  ) => {
    setActionTarget({ user, action });
    if (action === 'approve') setReasonInput('Verified traffic channels and website compliance.');
    else if (action === 'pending') setReasonInput('Account placed under compliance review & verification.');
    else if (action === 'suspend') setReasonInput('Suspicious click patterns or bot proxy traffic detected.');
    else if (action === 'reject') setReasonInput('Application does not meet network traffic requirements.');
    else if (action === 'reactivate') setReasonInput('Account re-activated following manual compliance audit.');
    else if (action === 'balance') setReasonInput('Goodwill affiliate bonus / custom incentive.');
    else if (action === 'assign_mgr') setReasonInput('Assigned dedicated affiliate manager.');
    else if (action === 'lock_device')
      setReasonInput('একই ডিভাইস থেকে একাধিক অ্যাকাউন্ট তৈরির কারণে ডিভাইস লক করা হয়েছে।');
    else if (action === 'unlock_device')
      setReasonInput('Admin verified device and unlocked registration access.');
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTarget) return;

    const { user, action } = actionTarget;

    if (action === 'approve') {
      updateUserStatus(user.id, 'active', reasonInput, currentUser);
      showToast('success', `${user.name}-এর একাউন্ট অ্যাপ্রুভ (Active) করা হয়েছে।`);
    } else if (action === 'pending') {
      updateUserStatus(user.id, 'pending', reasonInput, currentUser);
      showToast('success', `${user.name}-এর একাউন্ট পেন্ডিং (Pending) রিভিউতে নেওয়া হয়েছে।`);
    } else if (action === 'reject') {
      updateUserStatus(user.id, 'rejected', reasonInput, currentUser);
      showToast('success', `${user.name}-এর আবেদন বাতিল করা হয়েছে।`);
    } else if (action === 'suspend') {
      updateUserStatus(user.id, 'suspended', reasonInput, currentUser);
      showToast('success', `${user.name}-এর একাউন্ট সাসপেন্ড (Suspended) করা হয়েছে।`);
    } else if (action === 'reactivate') {
      updateUserStatus(user.id, 'active', reasonInput, currentUser);
      showToast('success', `${user.name}-এর একাউন্ট রিঅ্যাক্টিভ করা হয়েছে।`);
    } else if (action === 'balance') {
      adjustPublisherBalance(user.id, balanceAmount, reasonInput, currentUser);
      showToast('success', `${user.name}-এর ব্যালেন্স সফলভাবে পরিবর্তন করা হয়েছে।`);
    } else if (action === 'assign_mgr') {
      assignPublisherManager(user.id, selectedManagerId, currentUser);
      showToast('success', `ম্যানেজার সফলভাবে নির্ধারণ করা হয়েছে।`);
    } else if (action === 'lock_device') {
      const targetDev =
        (user.deviceId ? deviceLookupMap.get(user.deviceId) : undefined) ||
        (user.hardwareHash ? deviceLookupMap.get(`hw:${user.hardwareHash}`) : undefined) ||
        deviceLookupMap.get(`u:${user.id}`);
      const deviceIdToLock = targetDev?.id || user.deviceId;
      if (!deviceIdToLock) {
        showToast('error', 'এই ইউজারের সাথে সংযুক্ত কোনো ডিভাইস আইডি পাওয়া যায়নি।');
        setActionTarget(null);
        return;
      }
      const res = await lockDeviceByAdmin(
        {
          deviceId: deviceIdToLock,
          hardwareHash: targetDev?.hardwareHash || user.hardwareHash,
          deviceLabel: targetDev?.deviceLabel || user.deviceLabel,
          userId: user.id,
          email: user.email,
          reason: reasonInput,
        },
        currentUser
      );
      if (res.success) {
        setDevices(getAllDevices());
        showToast(
          'success',
          `${user.name}-এর ডিভাইস (${deviceIdToLock}) লক করা হয়েছে। আনলক না করা পর্যন্ত এই ডিভাইস থেকে আর একাউন্ট করা যাবে না।`
        );
      } else {
        showToast('error', res.error || 'ডিভাইস লক করা সম্ভব হয়নি।');
      }
    } else if (action === 'unlock_device') {
      const targetDev =
        (user.deviceId ? deviceLookupMap.get(user.deviceId) : undefined) ||
        (user.hardwareHash ? deviceLookupMap.get(`hw:${user.hardwareHash}`) : undefined) ||
        deviceLookupMap.get(`u:${user.id}`);
      const deviceIdToUnlock = targetDev?.id || user.deviceId;
      if (!deviceIdToUnlock) {
        showToast('error', 'ডিভাইস আইডি পাওয়া যায়নি।');
        setActionTarget(null);
        return;
      }
      const res = await unlockDeviceByAdmin(deviceIdToUnlock, currentUser);
      if (res.success) {
        setDevices(getAllDevices());
        showToast('success', `ডিভাইস (${deviceIdToUnlock}) আনলক করা হয়েছে।`);
      } else {
        showToast('error', res.error || 'ডিভাইস আনলক করা সম্ভব হয়নি।');
      }
    }

    setUsers(getAllUsers());
    setActionTarget(null);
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

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
            <Users className="w-5 h-5 text-indigo-400" />
            <span>
              {isManager
                ? `আমার আওতাভুক্ত পাবলিশার কন্ট্রোল (${scopedUsers.length} জন)`
                : 'ইউজার ও পাবলিশার অ্যাকাউন্ট ম্যানেজমেন্ট (Accounts Control)'}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isManager
              ? 'আপনার রেফারেল লিংক থেকে রেজিস্ট্রেশন করা ইউজারদের নিয়ন্ত্রণ করুন: পেন্ডিং, অ্যাপ্রুভ, সাসপেন্ড এবং ডিলিট করার ক্ষমতা।'
              : 'অ্যাডমিন যেকোনো ম্যানেজার বা ইউজারের অ্যাকাউন্ট এডিট এবং সম্পূর্ণভাবে ডিলেট করতে পারেন।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
          {(isSuperAdmin || isManager) && (
            <button
              onClick={() => {
                setCreateFormData((prev) => ({
                  ...prev,
                  role: 'publisher',
                  assignedManagerId: isManager ? currentUser.id : '',
                }));
                setIsCreateModalOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-lg shadow-indigo-600/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>{isManager ? 'নতুন ইউজার যোগ করুন (Add User)' : 'নতুন অ্যাকাউন্ট যোগ করুন (Add Account)'}</span>
            </button>
          )}

          {isManager && currentManagerProfile && (
            <div className="flex items-center space-x-2 bg-gradient-to-r from-purple-950/60 to-indigo-950/60 border border-purple-500/30 px-3.5 py-2 rounded-xl shrink-0 shadow-md">
              <div className="text-[11px]">
                <span className="text-purple-300 font-semibold block text-[10px]">আপনার রেফারেল কোড (Auto Assign):</span>
                <span className="text-white font-mono text-xs font-bold">{currentManagerProfile.referralCode}</span>
              </div>
              <button
                onClick={handleCopyManagerLink}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all shadow"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'কপি হয়েছে' : 'লিংক কপি'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex-1 min-w-[220px] relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isManager ? "আপনার পাবলিশারের নাম, ইমেইল, দেশ বা ট্রাফিক সোর্স খুঁজুন..." : "নাম, ইমেইল, দেশ বা ট্রাফিক সোর্স দিয়ে খুঁজুন..."}
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2">
          {!isManager ? (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none"
            >
              <option value="all">সকল রোল (All Roles)</option>
              <option value="publisher">পাবলিশার (Publishers)</option>
              <option value="manager">ম্যানেজার (Managers)</option>
              <option value="super_admin">সুপার অ্যাডমিন (Super Admins)</option>
              <option value="support">সাপোর্ট (Support)</option>
            </select>
          ) : (
            <span className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-purple-300 font-medium">
              পাবলিশার (Publishers Only)
            </span>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none"
          >
            <option value="all">সকল স্ট্যাটাস (All Status)</option>
            <option value="active">অ্যাক্টিভ (Active)</option>
            <option value="pending">পেন্ডিং (Pending)</option>
            <option value="suspended">সাসপেন্ড (Suspended)</option>
            <option value="rejected">বাতিল (Rejected)</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">ইউজার / একাউন্ট</th>
                <th className="py-3.5 px-4">রোল ও স্ট্যাটাস</th>
                <th className="py-3.5 px-4">দেশ ও ট্রাফিক সোর্স</th>
                <th className="py-3.5 px-4">অ্যাসাইন্ড ম্যানেজার</th>
                <th className="py-3.5 px-4">ব্যালেন্স ($ USD)</th>
                <th className="py-3.5 px-4 text-right">অ্যাকশন (Actions)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    কোনো ইউজার বা অ্যাকাউন্ট পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const assignedMgr = managers.find((m) => m.userId === u.assignedManagerId);
                  const isCurrentActiveAdmin = u.id === currentUser.id;
                  const userDevice =
                    (u.deviceId ? deviceLookupMap.get(u.deviceId) : undefined) ||
                    (u.hardwareHash ? deviceLookupMap.get(`hw:${u.hardwareHash}`) : undefined) ||
                    deviceLookupMap.get(`u:${u.id}`);
                  const resolvedDeviceId = userDevice?.id || u.deviceId;

                  return (
                    <tr key={u.id} className="hover:bg-slate-850/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2.5">
                          <img
                            src={u.avatar}
                            alt={u.name}
                            className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center space-x-1.5">
                              <p className="font-semibold text-slate-200 truncate">{u.name}</p>
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/35 shrink-0">
                                #{u.accountNumber || 100}
                              </span>
                              {isCurrentActiveAdmin && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="flex items-center space-x-1.5 mt-0.5">
                              <p className="text-[11px] text-slate-400 truncate font-mono">{u.email}</p>
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyCredential(`email_${u.id}`, u.email)}
                                  className="p-0.5 text-slate-500 hover:text-indigo-300 transition-colors shrink-0"
                                  title="জিমেইল কপি করুন"
                                >
                                  {copiedCredKey === `email_${u.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500">
                              {u.role === 'publisher'
                                ? `Publisher ID: #${u.accountNumber || 100}`
                                : u.role === 'manager'
                                ? `Manager ID: #${u.accountNumber || 100}`
                                : `Admin ID: #${u.accountNumber || 100}`}
                            </p>
                            {isSuperAdmin && (
                              <div className="mt-1 inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[10px]">
                                <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                                <span className="text-slate-400">Pass:</span>
                                {u.password ? (
                                  <>
                                    <span className="font-mono text-amber-200 select-all">
                                      {revealedPasswordIds[u.id] ? u.password : '••••••••'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedPasswordIds((prev) => ({
                                          ...prev,
                                          [u.id]: !prev[u.id],
                                        }))
                                      }
                                      className="p-0.5 text-slate-400 hover:text-white transition-colors"
                                      title={revealedPasswordIds[u.id] ? 'লুকান' : 'পাসওয়ার্ড দেখুন'}
                                    >
                                      {revealedPasswordIds[u.id] ? (
                                        <EyeOff className="w-3 h-3" />
                                      ) : (
                                        <Eye className="w-3 h-3" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyCredential(`pwd_${u.id}`, u.password || '')}
                                      className="p-0.5 text-slate-400 hover:text-emerald-300 transition-colors"
                                      title="পাসওয়ার্ড কপি করুন"
                                    >
                                      {copiedCredKey === `pwd_${u.id}` ? (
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
                            {isSuperAdmin && u.role !== 'super_admin' && resolvedDeviceId && (
                              <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
                                <span
                                  className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700/80 text-slate-300 font-mono"
                                  title={u.deviceLabel || resolvedDeviceId}
                                >
                                  <Smartphone className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                                  <span>Device: {resolvedDeviceId.slice(0, 12)}</span>
                                </span>
                                {userDevice && userDevice.accountCount >= 2 && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                    Multi: {userDevice.accountCount}
                                  </span>
                                )}
                                {userDevice?.locked && (
                                  <span className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                                    <Lock className="w-2.5 h-2.5" />
                                    <span>Device Locked</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                            {u.role.replace('_', ' ')}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              u.status === 'active'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : u.status === 'pending'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {u.status}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        <p className="font-medium">{u.country || 'N/A'}</p>
                        {u.address && (
                          <p className="text-[10px] text-slate-400 truncate max-w-[170px]" title={u.address}>
                            {u.address}
                          </p>
                        )}
                        {u.accountType && (
                          <p className="text-[9px] text-cyan-300 font-medium truncate max-w-[170px]" title={u.accountType}>
                            {u.accountType}
                          </p>
                        )}
                        <p className="text-[10px] text-slate-500 truncate max-w-[150px]">
                          {u.trafficSource || 'Direct Traffic'}
                        </p>
                        {u.verticals && u.verticals.length > 0 && (
                          <div className="flex items-center flex-wrap gap-1 mt-1">
                            {u.verticals.map((v) => (
                              <span
                                key={v}
                                className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950/70 text-indigo-300 border border-indigo-500/30"
                              >
                                {v}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {u.role === 'manager' ? (
                          <div className="flex items-center space-x-1 text-rose-300 font-medium">
                            <Shield className="w-3 h-3 text-rose-400 shrink-0" />
                            <span className="truncate">নেটওয়ার্ক অ্যাডমিন (Admin)</span>
                          </div>
                        ) : assignedMgr ? (
                          <div className="flex items-center space-x-1 text-purple-300 font-medium">
                            <Briefcase className="w-3 h-3 text-purple-400 shrink-0" />
                            <span className="truncate">{assignedMgr.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Direct Network (Admin)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                        ${(u.balance?.available || 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-1.5 flex-wrap gap-y-1">
                          {(() => {
                            const canManage =
                              isSuperAdmin ||
                              (isManager &&
                                u.role === 'publisher' &&
                                (u.assignedManagerId === currentUser.id || u.referredByManagerId === currentUser.id));

                            if (!canManage) {
                              return (
                                <span className="text-slate-600 text-[11px] italic">No access</span>
                              );
                            }

                            return (
                              <>
                                {/* Approve Button: available if pending or suspended */}
                                {(u.status === 'pending' || u.status === 'suspended') && (
                                  <button
                                    onClick={() => handleOpenActionModal(u, 'approve')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center space-x-1 shadow-sm transition-colors"
                                    title="অনুমোদন / সক্রিয় করুন (Approve Account)"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Approve</span>
                                  </button>
                                )}

                                {/* Pending Button: available if active or suspended */}
                                {(u.status === 'active' || u.status === 'suspended') && (
                                  <button
                                    onClick={() => handleOpenActionModal(u, 'pending')}
                                    className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-semibold flex items-center space-x-1 transition-colors"
                                    title="পেন্ডিং রিভিউতে নিন (Set Pending Review)"
                                  >
                                    <Clock className="w-3 h-3" />
                                    <span>Pending</span>
                                  </button>
                                )}

                                {/* Suspend Button: available if active or pending */}
                                {(u.status === 'active' || u.status === 'pending') && (
                                  <button
                                    onClick={() => handleOpenActionModal(u, 'suspend')}
                                    className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[11px] font-semibold flex items-center space-x-1 transition-colors"
                                    title="সাসপেন্ড করুন (Suspend Account)"
                                  >
                                    <AlertTriangle className="w-3 h-3" />
                                    <span>Suspend</span>
                                  </button>
                                )}

                                {/* Super Admin only quick rejection for pending */}
                                {isSuperAdmin && u.status === 'pending' && (
                                  <button
                                    onClick={() => handleOpenActionModal(u, 'reject')}
                                    className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-[11px] font-medium"
                                    title="প্রত্যাখ্যান করুন (Reject)"
                                  >
                                    Reject
                                  </button>
                                )}

                                {/* Super Admin only: Balance & Manager Assignment */}
                                {isSuperAdmin && u.status === 'active' && (
                                  <>
                                    <button
                                      onClick={() => handleOpenActionModal(u, 'balance')}
                                      className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400"
                                      title="ব্যালেন্স সমন্বয় (Adjust Balance)"
                                    >
                                      <DollarSign className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleOpenActionModal(u, 'assign_mgr')}
                                      className="p-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-400"
                                      title="ম্যানেজার বরাদ্দ (Assign Manager)"
                                    >
                                      <Briefcase className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}

                                {/* Edit Account */}
                                <button
                                  onClick={() => handleOpenEditModal(u)}
                                  className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 transition-colors"
                                  title="একাউন্ট এডিট করুন (Edit Account Details)"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>

                                {/* Delete Account */}
                                {isCurrentActiveAdmin ? (
                                  <button
                                    disabled
                                    className="p-1.5 rounded-lg bg-slate-800 text-slate-600 cursor-not-allowed opacity-50"
                                    title="আপনার নিজের সক্রিয় একাউন্ট ডিলেট করা সম্ভব নয়"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleOpenDeleteModal(u)}
                                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 transition-colors"
                                    title="একাউন্ট স্থায়ীভাবে ডিলেট করুন (Delete Account Permanently)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {/* Quick chat */}
                                {onStartChatWithUser && u.id !== currentUser.id && (
                                  <button
                                    onClick={() => onStartChatWithUser(u.id)}
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                                    title="মেসেজ পাঠান (Chat)"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {/* Super Admin Quick Device Lock / Unlock */}
                                {isSuperAdmin && u.role !== 'super_admin' && resolvedDeviceId && (
                                  userDevice?.locked ? (
                                    <button
                                      onClick={() => handleOpenActionModal(u, 'unlock_device')}
                                      className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 text-[11px] font-semibold flex items-center space-x-1 transition-colors"
                                      title="ডিভাইস আনলক করুন (Unlock Device)"
                                    >
                                      <Unlock className="w-3 h-3" />
                                      <span>Unlock Device</span>
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleOpenActionModal(u, 'lock_device')}
                                      className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 border border-rose-500/40 text-[11px] font-semibold flex items-center space-x-1 transition-colors"
                                      title="ডিভাইস লক করুন (Lock Device)"
                                    >
                                      <Lock className="w-3 h-3" />
                                      <span>Lock Device</span>
                                    </button>
                                  )
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================== EDIT USER MODAL ===================== */}
      {editUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl animate-in zoom-in-95 my-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    একাউন্ট এডিট করুন (Edit Account: {editUser.name})
                  </h3>
                  <p className="text-xs text-slate-400">
                    User ID: <span className="font-mono text-indigo-300">{editUser.id}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditUser(null)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="mt-4 space-y-4 text-xs">
              {/* Basic Profile */}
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
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    জিমেইল / ইমেইল ঠিকানা (Gmail / Email Address) *
                  </label>
                  <input
                    type="email"
                    required
                    disabled={editUser.id === 'user_admin' || editUser.role === 'super_admin'}
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-60 font-mono"
                  />
                </div>
              </div>

              {isSuperAdmin && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    অ্যাকাউন্ট পাসওয়ার্ড (Password)
                  </label>
                  <div className="relative">
                    <input
                      type={showEditPassword ? 'text' : 'password'}
                      disabled={editUser.id === 'user_admin' || editUser.role === 'super_admin'}
                      value={editFormData.password}
                      onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                      placeholder="নতুন পাসওয়ার্ড দিন (খালি রাখলে আগেরটি থাকবে)"
                      className="w-full pl-3 pr-10 py-2 bg-slate-950 border border-slate-700 rounded-xl text-amber-200 focus:border-indigo-500 focus:outline-none disabled:opacity-60 font-mono text-xs"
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
                  {(editUser.id === 'user_admin' || editUser.role === 'super_admin') && (
                    <span className="text-[10px] text-amber-400 mt-1 block">
                      প্রধান সুপার অ্যাডমিনের লগইন জিমেইল ও পাসওয়ার্ড নিরাপত্তার কারণে পরিবর্তনযোগ্য নয়।
                    </span>
                  )}
                </div>
              )}

              {/* Roles & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    একাউন্ট রোল (Account Role)
                  </label>
                  <select
                    value={editFormData.role}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, role: e.target.value as UserRole })
                    }
                    disabled={editUser.id === currentUser.id || isManager}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
                  >
                    <option value="publisher">পাবলিশার (Publisher)</option>
                    <option value="manager">ম্যানেজার (Affiliate Manager)</option>
                    <option value="super_admin">সুপার অ্যাডমিন (Super Admin)</option>
                    <option value="support">সাপোর্ট কর্মী (Support Agent)</option>
                  </select>
                  {editUser.id === currentUser.id && (
                    <span className="text-[10px] text-amber-400 mt-1 block">
                      সক্রিয় সুপার অ্যাডমিন একাউন্টের রোল পরিবর্তন সম্ভব নয়।
                    </span>
                  )}
                  {isManager && (
                    <span className="text-[10px] text-purple-400 mt-1 block">
                      ম্যানেজার শুধুমাত্র তার পাবলিশারদের তথ্য পরিচালনা করতে পারেন।
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    স্ট্যাটাস (Account Status)
                  </label>
                  <select
                    value={editFormData.status}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, status: e.target.value as UserStatus })
                    }
                    disabled={editUser.id === currentUser.id}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
                  >
                    <option value="active">অ্যাক্টিভ (Active)</option>
                    <option value="pending">পেন্ডিং অনুমোদন (Pending)</option>
                    <option value="suspended">সাসপেন্ড (Suspended)</option>
                    <option value="rejected">বাতিল (Rejected)</option>
                  </select>
                </div>
              </div>

              {/* Contact info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    ফোন নম্বর (Phone)
                  </label>
                  <input
                    type="text"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    placeholder="+880 1712-345678"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    টেলিগ্রাম (Telegram)
                  </label>
                  <input
                    type="text"
                    value={editFormData.telegram}
                    onChange={(e) => setEditFormData({ ...editFormData, telegram: e.target.value })}
                    placeholder="@username"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    হোয়াটসঅ্যাপ (WhatsApp)
                  </label>
                  <input
                    type="text"
                    value={editFormData.whatsapp}
                    onChange={(e) => setEditFormData({ ...editFormData, whatsapp: e.target.value })}
                    placeholder="+8801700000000"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Location */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    দেশ (Country)
                  </label>
                  <input
                    type="text"
                    value={editFormData.country}
                    onChange={(e) => setEditFormData({ ...editFormData, country: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    শহর (City)
                  </label>
                  <input
                    type="text"
                    value={editFormData.city}
                    onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                    placeholder="Dhaka"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    ঠিকানা / বিভাগ (Address / State)
                  </label>
                  <input
                    type="text"
                    value={editFormData.address}
                    onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                    placeholder="Gulshan 2, Dhaka"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Financial & Assignment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    অ্যাভেইলেবল ব্যালেন্স ($ USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editFormData.availableBalance}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        availableBalance: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-emerald-400 font-mono font-bold focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    নির্ধারিত ম্যানেজার (Assigned Manager)
                  </label>
                  <select
                    disabled={isManager}
                    value={editFormData.assignedManagerId}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, assignedManagerId: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
                  >
                    <option value="">কোনো ম্যানেজার নেই (Direct Network)</option>
                    {managers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.name} ({m.email})
                      </option>
                    ))}
                  </select>
                  {isManager && (
                    <span className="text-[10px] text-purple-400 mt-1 block">
                      এই পাবলিশারটি আপনার একাউন্টের অধীনে স্থায়ীভাবে আবদ্ধ।
                    </span>
                  )}
                </div>
              </div>

              {/* Traffic source & Avatar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    ট্রাফিক চ্যানেল (Traffic Source)
                  </label>
                  <input
                    type="text"
                    value={editFormData.trafficSource}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, trafficSource: e.target.value })
                    }
                    placeholder="e.g. Facebook Ads, Google PPC, Native"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    প্রোফাইল ছবি URL (Avatar Photo)
                  </label>
                  <input
                    type="text"
                    value={editFormData.avatar}
                    onChange={(e) => setEditFormData({ ...editFormData, avatar: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none font-mono text-[11px]"
                  />
                </div>
              </div>

              {/* Verticals Selection */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>প্রমোশন ভার্টিক্যাল (Verticals)</span>
                  </label>
                  <span className="text-[10px] text-indigo-400 font-mono">
                    {editFormData.verticals.length} selected
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {Array.from(new Set([...verticalCategories, ...editFormData.verticals])).map((vert) => {
                    const isChecked = editFormData.verticals.includes(vert);
                    return (
                      <button
                        type="button"
                        key={vert}
                        onClick={() => {
                          const updated = isChecked
                            ? editFormData.verticals.filter((v) => v !== vert)
                            : [...editFormData.verticals, vert];
                          setEditFormData({ ...editFormData, verticals: updated });
                        }}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all text-left ${
                          isChecked
                            ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                            : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span className="truncate">{vert}</span>
                        <div
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ml-1 ${
                            isChecked
                              ? 'bg-indigo-600 border-indigo-400 text-white'
                              : 'border-slate-700 bg-slate-900'
                          }`}
                        >
                          {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Audit Reason */}
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  পরিবর্তনের কারণ (Audit Reason)
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.auditReason}
                  onChange={(e) => setEditFormData({ ...editFormData, auditReason: e.target.value })}
                  placeholder="একাউন্ট আপডেটের কারণ লিখুন..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditUser(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/20"
                >
                  পরিবর্তন সেভ করুন (Save Changes)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== DELETE CONFIRMATION MODAL ===================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start space-x-3 mb-4">
              <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  একাউন্ট স্থায়ীভাবে ডিলেট নিশ্চিতকরণ
                </h3>
                <p className="text-xs text-rose-300/80 mt-1">
                  Permanent Account Termination
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1.5 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-400">নাম:</span>
                <span className="font-semibold text-white">{deleteTarget.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ইমেইল:</span>
                <span className="font-mono text-slate-200">{deleteTarget.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">রোল:</span>
                <span className="font-semibold uppercase text-indigo-300">{deleteTarget.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ব্যালেন্স:</span>
                <span className="font-mono font-bold text-emerald-400">
                  ${(deleteTarget.balance?.available || 0).toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 mb-3 leading-relaxed">
              সতর্কতা: এই একাউন্টটি ডিলেট করলে এটি সিস্টেম থেকে পুরোপুরি মুছে যাবে।{' '}
              {deleteTarget.role === 'manager' && (
                <strong className="text-amber-400">
                  যেহেতু এটি একটি ম্যানেজার একাউন্ট, এর অধীনে থাকা সকল পাবলিশার স্বয়ংক্রিয়ভাবে ডিরেক্ট নেটওয়ার্কে চলে যাবে।
                </strong>
              )}
            </p>

            <form onSubmit={handleConfirmDelete} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  ডিলেট করার কারণ (Audit Log Reason) *
                </label>
                <input
                  type="text"
                  required
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="যেমন: পলিসি লঙ্ঘন বা অব্যবহৃত একাউন্ট অপসারণ"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-semibold flex items-center space-x-1.5 shadow-lg shadow-rose-600/20"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>স্থায়ীভাবে ডিলেট করুন</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== CREATE NEW ACCOUNT MODAL ===================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in zoom-in-95 my-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">নতুন একাউন্ট তৈরি করুন</h3>
                  <p className="text-xs text-slate-400">Create New Manager or Publisher Account</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    পুরো নাম (Full Name) *
                  </label>
                  <input
                    type="text"
                    required
                    value={createFormData.name}
                    onChange={(e) => setCreateFormData({ ...createFormData, name: e.target.value })}
                    placeholder="Tanvir Ahmed"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    ইমেইল (Email) *
                  </label>
                  <input
                    type="email"
                    required
                    value={createFormData.email}
                    onChange={(e) => setCreateFormData({ ...createFormData, email: e.target.value })}
                    placeholder="tanvir@example.com"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Password field */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  পাসওয়ার্ড (Password) *
                </label>
                <div className="relative">
                  <input
                    type={showCreatePassword ? 'text' : 'password'}
                    required
                    value={createFormData.password}
                    onChange={(e) => setCreateFormData({ ...createFormData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full pl-3 pr-10 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword(!showCreatePassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    রোল (Role) *
                  </label>
                  {isManager ? (
                    <div className="w-full px-3 py-2 bg-purple-950/40 border border-purple-500/40 rounded-xl text-purple-200 font-semibold">
                      পাবলিশার (আপনার অধীনে যুক্ত হবে)
                    </div>
                  ) : (
                    <select
                      value={createFormData.role}
                      onChange={(e) =>
                        setCreateFormData({ ...createFormData, role: e.target.value as UserRole })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="publisher">পাবলিশার (Publisher)</option>
                      <option value="manager">ম্যানেজার (Affiliate Manager)</option>
                      <option value="support">সাপোর্ট কর্মী (Support)</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    স্ট্যাটাস (Status) *
                  </label>
                  <select
                    value={createFormData.status}
                    onChange={(e) =>
                      setCreateFormData({ ...createFormData, status: e.target.value as UserStatus })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="active">সরাসরি অ্যাক্টিভ (Active)</option>
                    <option value="pending">পেন্ডিং অনুমোদন (Pending)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  ছবির লিংক (Photo / Avatar URL - ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={createFormData.avatar}
                  onChange={(e) => setCreateFormData({ ...createFormData, avatar: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    টেলিগ্রাম (Telegram)
                  </label>
                  <input
                    type="text"
                    value={createFormData.telegram}
                    onChange={(e) =>
                      setCreateFormData({ ...createFormData, telegram: e.target.value })
                    }
                    placeholder="@tanvir_cpa"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    হোয়াটসঅ্যাপ (WhatsApp)
                  </label>
                  <input
                    type="text"
                    value={createFormData.whatsapp}
                    onChange={(e) =>
                      setCreateFormData({ ...createFormData, whatsapp: e.target.value })
                    }
                    placeholder="+8801700000000"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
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
                    value={createFormData.country}
                    onChange={(e) =>
                      setCreateFormData({ ...createFormData, country: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {isSuperAdmin ? (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      প্রাথমিক ব্যালেন্স ($ USD)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={createFormData.initialBalance}
                      onChange={(e) =>
                        setCreateFormData({
                          ...createFormData,
                          initialBalance: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-emerald-400 font-mono font-bold focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      ফোন নম্বর (Phone)
                    </label>
                    <input
                      type="text"
                      value={createFormData.phone}
                      onChange={(e) =>
                        setCreateFormData({
                          ...createFormData,
                          phone: e.target.value,
                        })
                      }
                      placeholder="+8801700000000"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Full Address Details */}
              <div className="pt-2 border-t border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-2 flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>ঠিকানা ও লোকেশন তথ্য (Full Address Details)</span>
                </span>

                <div className="mb-2.5">
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    বাসা / রোড / এরিয়া ঠিকানা (Street Address)
                  </label>
                  <input
                    type="text"
                    value={createFormData.address}
                    onChange={(e) => setCreateFormData({ ...createFormData, address: e.target.value })}
                    placeholder="e.g. House #12, Road #4, Dhanmondi"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      শহর / জেলা (City)
                    </label>
                    <input
                      type="text"
                      value={createFormData.city}
                      onChange={(e) => setCreateFormData({ ...createFormData, city: e.target.value })}
                      placeholder="Dhaka"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      বিভাগ / রাজ্য (State)
                    </label>
                    <input
                      type="text"
                      value={createFormData.state}
                      onChange={(e) => setCreateFormData({ ...createFormData, state: e.target.value })}
                      placeholder="Dhaka Division"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      পোস্টাল কোড (Zip Code)
                    </label>
                    <input
                      type="text"
                      value={createFormData.zipCode}
                      onChange={(e) => setCreateFormData({ ...createFormData, zipCode: e.target.value })}
                      placeholder="1205"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-indigo-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Verticals Selection */}
              <div className="pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>প্রমোশন ভার্টিক্যাল (Verticals) *</span>
                  </label>
                  <span className="text-[10px] text-indigo-400 font-mono">
                    {createFormData.verticals.length} selected
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {Array.from(new Set([...verticalCategories, ...createFormData.verticals])).map((vert) => {
                    const isChecked = createFormData.verticals.includes(vert);
                    return (
                      <button
                        type="button"
                        key={vert}
                        onClick={() => {
                          const updated = isChecked
                            ? createFormData.verticals.filter((v) => v !== vert)
                            : [...createFormData.verticals, vert];
                          setCreateFormData({ ...createFormData, verticals: updated });
                        }}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all text-left ${
                          isChecked
                            ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                            : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span className="truncate">{vert}</span>
                        <div
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ml-1 ${
                            isChecked
                              ? 'bg-indigo-600 border-indigo-400 text-white'
                              : 'border-slate-700 bg-slate-900'
                          }`}
                        >
                          {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/20"
                >
                  একাউন্ট তৈরি করুন (Create Account)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MANDATORY ACTION REASON MODAL (Quick Action) ===================== */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-sm font-bold text-white mb-1">
              প্রশাসনিক পদক্ষেপ:{' '}
              <span className="uppercase text-indigo-400">{actionTarget.action.replace('_', ' ')}</span>
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              ইউজার: <strong className="text-white">{actionTarget.user.name}</strong> (
              {actionTarget.user.email})
            </p>

            <form onSubmit={handleConfirmAction} className="space-y-3 text-xs">
              {actionTarget.action === 'balance' && (
                <div>
                  <label className="text-[10px] font-semibold text-slate-400">
                    ব্যালেন্স পরিবর্তনের পরিমাণ ($ USD)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={balanceAmount}
                    onChange={(e) => setBalanceAmount(parseFloat(e.target.value) || 0)}
                    required
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono font-bold"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    যোগ করতে পজিটিভ (যেমন 50) অথবা কর্তন করতে নেগেটিভ (-50) লিখুন।
                  </span>
                </div>
              )}

              {actionTarget.action === 'assign_mgr' && (
                <div>
                  <label className="text-[10px] font-semibold text-slate-400">ম্যানেজার নির্বাচন করুন</label>
                  <select
                    value={selectedManagerId}
                    onChange={(e) => setSelectedManagerId(e.target.value)}
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                  >
                    {managers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.name} ({m.email}) — Ref: {m.referralCode}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-[10px] font-semibold text-slate-400">
                  অডিট কারণ (Compliance Reason)
                </label>
                <textarea
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  required
                  rows={2}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActionTarget(null)}
                  className="px-3.5 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-xs"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
                >
                  নিশ্চিত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== DELETE USER CONFIRMATION MODAL ===================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5 text-rose-400">
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30">
                  <Trash2 className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">একাউন্ট স্থায়ীভাবে ডিলেট (Delete Account)</h3>
                  <span className="text-[10px] text-rose-300 font-mono">
                    ID: #{deleteTarget.accountNumber || 100} • {deleteTarget.role.toUpperCase()}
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
                    src={deleteTarget.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                    alt={deleteTarget.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-700"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-white text-xs truncate">{deleteTarget.name}</p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">{deleteTarget.email}</p>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-500 mt-0.5">
                      <span className="capitalize">{deleteTarget.role.replace('_', ' ')}</span>
                      <span>•</span>
                      <span>ব্যালেন্স: ${(deleteTarget.balance?.available || 0).toFixed(2)} USD</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-200 leading-relaxed">
                ⚠️ <strong>সতর্কতা:</strong> এই ব্যবহারকারীর একাউন্ট স্থায়ীভাবে মুছে ফেলা হবে। সমস্ত লগইন অ্যাক্সেস বন্ধ হয়ে যাবে এবং এটি আর পুনরুদ্ধার করা যাবে না।
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 block mb-1">
                  ডিলেট করার কারণ (Audit / Compliance Reason)
                </label>
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="e.g. Inactive user / Policy violation / Admin cleanup"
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
