import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  DollarSign,
  Briefcase,
  Copy,
  Check,
  TrendingUp,
  MessageSquare,
  ArrowUpRight,
  ExternalLink,
  ShieldCheck,
  Activity,
  CheckCircle2,
  Clock,
  Layers,
  AlertTriangle,
  Trash2,
  Search,
  X,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { User, ManagerProfile, Conversion, Offer } from '../types';
import {
  getAllUsers,
  getAllManagers,
  getAllOffers,
  getAllConversions,
  getAllClicks,
  updateUserStatus,
  deleteUser,
  subscribeToStore,
} from '../lib/storage';
import { ManagerContactCard } from '../components/ManagerContactCard';
import { KeyMetricsGrid } from '../components/KeyMetricsGrid';

interface ManagerDashboardViewProps {
  currentUser: User;
  onNavigate: (view: string) => void;
  onStartChatWithUser?: (userId: string) => void;
}

export const ManagerDashboardView: React.FC<ManagerDashboardViewProps> = ({
  currentUser,
  onNavigate,
  onStartChatWithUser,
}) => {


  const [managers, setManagers] = useState<ManagerProfile[]>(() => getAllManagers());
  const [users, setUsers] = useState<User[]>(() => getAllUsers());
  const [offers, setOffers] = useState<Offer[]>(() => getAllOffers());
  const [allClicks, setAllClicks] = useState(() => getAllClicks());
  const [allConversions, setAllConversions] = useState(() => getAllConversions());

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setUsers(getAllUsers());
      setManagers(getAllManagers());
      setOffers(getAllOffers());
      setAllClicks(getAllClicks());
      setAllConversions(getAllConversions());
    });
    return () => unsub();
  }, []);

  const currentManager =
    managers.find((m) => m.userId === currentUser.id) ||
    managers.find((m) => m.email.toLowerCase() === currentUser.email.toLowerCase()) ||
    managers[0];

  // Filter ONLY publishers assigned to or referred by this manager (for roster management)
  const assignedPublishers = users.filter(
    (u) =>
      u.role === 'publisher' &&
      (u.assignedManagerId === currentUser.id || u.referredByManagerId === currentUser.id)
  );

  // Strict Account Isolation: Manager's OWN personal clicks, conversions & earnings
  const myClicks = allClicks.filter((c) => c.publisherId === currentUser.id);
  const myConversions = allConversions.filter((c) => c.publisherId === currentUser.id);
  const totalClicksCount = myClicks.length;
  const uniqueClicksCount = myClicks.filter((c) => c.isUnique).length;
  const conversionsCount = myConversions.length;
  const myApprovedCount = myConversions.filter((c) => c.status === 'approved').length;
  const myPendingCount = myConversions.filter((c) => c.status === 'pending').length;
  const myRejectedCount = myConversions.filter((c) => c.status === 'rejected').length;
  const conversionRate = totalClicksCount > 0 ? ((myApprovedCount / totalClicksCount) * 100).toFixed(2) : '0.00';
  const approvedPayout = myConversions
    .filter((c) => c.status === 'approved')
    .reduce((sum, c) => sum + c.payout, 0);

  // Separate team revenue summary (read-only info for assigned publishers roster)
  const assignedPublisherIds = assignedPublishers.map((p) => p.id);
  const teamApprovedRev = allConversions
    .filter((c) => assignedPublisherIds.includes(c.publisherId) && c.status === 'approved')
    .reduce((sum, c) => sum + c.payout, 0);

  const displayAssignedPublishers = assignedPublishers.length;
  const displayManagerCommission = teamApprovedRev * 0.05;

  const [copiedLink, setCopiedLink] = useState(false);
  const [searchPub, setSearchPub] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Status Action Modal
  const [actionTarget, setActionTarget] = useState<{
    user: User;
    action: 'approve' | 'pending' | 'suspend';
  } | null>(null);
  const [actionReason, setActionReason] = useState('');

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const handleCopyInvite = () => {
    if (!currentManager?.referralUrl) return;
    navigator.clipboard.writeText(currentManager.referralUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Filtered assigned publishers for search & status
  const filteredPublishers = assignedPublishers.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchPub.toLowerCase()) ||
      p.email.toLowerCase().includes(searchPub.toLowerCase()) ||
      p.country.toLowerCase().includes(searchPub.toLowerCase()) ||
      (p.trafficSource && p.trafficSource.toLowerCase().includes(searchPub.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTarget) return;

    const { user, action } = actionTarget;
    const targetStatus = action === 'approve' ? 'active' : action === 'pending' ? 'pending' : 'suspended';
    const res = updateUserStatus(user.id, targetStatus, actionReason || `Manager status change to ${targetStatus}`, currentUser);

    if (res.success) {
      const actionName = action === 'approve' ? 'অ্যাপ্রুভ (Active)' : action === 'pending' ? 'পেন্ডিং (Pending)' : 'সাসপেন্ড (Suspended)';
      showToast('success', `${user.name}-এর একাউন্ট সফলভাবে ${actionName} করা হয়েছে।`);
      setActionTarget(null);
      setActionReason('');
    } else {
      showToast('error', res.error || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে');
    }
  };

  const handleConfirmDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    const res = deleteUser(deleteTarget.id, currentUser, deleteReason || 'Publisher account removed by assigned manager');
    if (res.success) {
      showToast('success', `পাবলিশার "${deleteTarget.name}" (${deleteTarget.email}) সফলভাবে একাউন্ট থেকে ডিলেট করা হয়েছে।`);
      setDeleteTarget(null);
      setDeleteReason('');
    } else {
      showToast('error', res.error || 'পাবলিশার ডিলেট করতে ব্যর্থ হয়েছে');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* Manager Profile Header Card */}
      <ManagerContactCard currentUser={currentUser} manager={currentManager} />

      {/* 5 Core Performance Metrics — Strictly Manager's Own Account */}
      <KeyMetricsGrid
        totalClicks={totalClicksCount}
        uniqueClicks={uniqueClicksCount}
        conversions={conversionsCount}
        conversionRate={conversionRate}
        approvedPayout={approvedPayout}
        title="My Account Performance (আমার নিজস্ব হিসাব)"
        subtitle="Clicks, conversions and approved payout generated strictly from your own tracking links"
      />

      {/* 5 Secondary Operational Metrics: Available Balance, Pending Earning, Approved Conversion, Pending Conversion, Result Conversion */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Available Balance */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Available Balance</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-white font-mono">
              ${(currentUser.balance?.available ?? 0).toFixed(2)}
            </p>
            <button
              onClick={() => onNavigate('payments')}
              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold mt-1 inline-flex items-center"
            >
              Withdraw <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Pending Earning */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Pending Earning</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-amber-300 font-mono">
              ${(currentUser.balance?.pending ?? 0).toFixed(2)}
            </p>
            <span className="text-[10px] text-slate-400 mt-1 block">In review hold</span>
          </div>
        </div>

        {/* Approved Conversion */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Approved Conversion</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-emerald-400 font-mono">
              {myApprovedCount}
            </p>
            <span className="text-[10px] text-emerald-400/80 mt-1 block">My verified leads</span>
          </div>
        </div>

        {/* Pending Conversion */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Pending Conversion</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-amber-300 font-mono">
              {myPendingCount}
            </p>
            <span className="text-[10px] text-amber-400/80 mt-1 block">Awaiting lead check</span>
          </div>
        </div>

        {/* Result Conversion */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Rejected Conversion</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-rose-400 font-mono">
              {myRejectedCount}
            </p>
            <span className="text-[10px] text-slate-400 mt-1 block">Rejected / Scrubbed</span>
          </div>
        </div>
      </div>

      {/* My Direct Earnings & Assigned Publishers Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">Assigned Publishers</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-white">
              {displayAssignedPublishers}
            </span>
            <p className="text-[11px] text-purple-300 mt-0.5 font-medium">Under direct management</p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">My Approved Earnings</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-emerald-300 font-mono">
              ${approvedPayout.toFixed(2)}
            </span>
            <p className="text-[11px] text-emerald-400 mt-0.5 font-medium">From my own links</p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">My Total Conversions</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-indigo-300">
              {conversionsCount}
            </span>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">My registered leads</p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">Manager Commission (5%)</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-amber-300 font-mono">
              ${displayManagerCommission.toFixed(2)}
            </span>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">From assigned publishers</p>
          </div>
        </div>
      </div>

      {/* PERFORMANCE TREND (LAST 7 DAYS) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              PERFORMANCE TREND (LAST 7 DAYS)
            </h4>
            <p className="text-[11px] text-slate-400">Clicks, Conversions &amp; Earnings Progression</p>
          </div>
          <button
            onClick={() => onNavigate('reports')}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
          >
            Detailed Analytics
          </button>
        </div>

        <div className="mt-4 h-48 w-full relative">
          {(() => {
            const today = new Date();
            const counts = Array.from({ length: 7 }, (_, i) => {
              const d = new Date(today);
              d.setDate(d.getDate() - (6 - i));
              const ds = d.toISOString().split('T')[0];
              const dayClks = myClicks.filter((c) => c.timestamp?.startsWith(ds)).length;
              const dayConvs = myConversions.filter((c) => c.timestamp?.startsWith(ds)).length;
              return dayClks + dayConvs * 5;
            });
            const maxVal = Math.max(...counts, 0);
            const pts = counts.map((v, i) => ({
              x: (i / 6) * 700,
              y: maxVal === 0 ? 175 : 175 - (v / maxVal) * 140,
            }));
            const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            const areaPath = `${linePath} L700,175 L0,175 Z`;
            return (
              <svg className="w-full h-full overflow-visible" viewBox="0 0 700 180" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="mgrChartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#818cf8" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="35" x2="700" y2="35" stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1="85" x2="700" y2="85" stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1="135" x2="700" y2="135" stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1="175" x2="700" y2="175" stroke="#334155" />

                <path d={areaPath} fill="url(#mgrChartGrad)" />
                <path d={linePath} fill="none" stroke="#818cf8" strokeWidth="2.5" />
              </svg>
            );
          })()}
          <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-2">
            <span>6 Days Ago</span>
            <span>5 Days</span>
            <span>4 Days</span>
            <span>3 Days</span>
            <span>2 Days</span>
            <span>Yesterday</span>
            <span>Today (Dhaka)</span>
          </div>
        </div>
      </div>

      {/* Referral Invite Link Bar */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-indigo-950/40 border border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">
            Your Affiliate Recruitment Link
          </h4>
          <p className="text-xs text-slate-400">
            Publishers registering via this link are permanently bound to your manager account.
          </p>
        </div>
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <input
            type="text"
            readOnly
            value={currentManager?.referralUrl || ''}
            className="flex-1 sm:w-64 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-purple-300"
          />
          <button
            onClick={handleCopyInvite}
            className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors shrink-0"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between shadow-lg animate-in slide-in-from-top-2 duration-200 ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2 text-xs font-medium">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-300"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Assigned Publishers Roster with Complete Manager Control */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide flex items-center space-x-2">
              <Users className="w-4 h-4 text-purple-400" />
              <span>আমার পাবলিশার কন্ট্রোল প্যানেল ({assignedPublishers.length})</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              ম্যানেজার শুধুমাত্র তার একাউন্টের ইউজার কন্ট্রোল করতে পারবেন: পেন্ডিং, অ্যাপ্রুভ, সাসপেন্ড এবং ডিলিট।
            </p>
          </div>
          <button
            onClick={() => onNavigate('users')}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1 shrink-0 self-start sm:self-auto"
          >
            <span>সম্পূর্ণ লিস্ট দেখুন (All Users)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchPub}
              onChange={(e) => setSearchPub(e.target.value)}
              placeholder="পাবলিশারের নাম, ইমেইল, দেশ বা ট্রাফিক সোর্স..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:border-purple-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center space-x-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
            >
              <option value="all">সকল স্ট্যাটাস (All Status)</option>
              <option value="active">অ্যাক্টিভ (Active)</option>
              <option value="pending">পেন্ডিং (Pending)</option>
              <option value="suspended">সাসপেন্ড (Suspended)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3">Publisher</th>
                <th className="pb-3">Country & Traffic</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Total Approved</th>
                <th className="pb-3">Available</th>
                <th className="pb-3 text-right">Publisher Control (পদক্ষেপ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredPublishers.map((pub) => (
                <tr key={pub.id} className="hover:bg-slate-850/50 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center space-x-2.5">
                      <img
                        src={pub.avatar}
                        alt={pub.name}
                        className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-200 truncate">{pub.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{pub.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-slate-300">
                    <p>{pub.country}</p>
                    <p className="text-[10px] text-slate-500 truncate max-w-[150px]">{pub.trafficSource || 'Direct Media'}</p>
                  </td>
                  <td className="py-3">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        pub.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : pub.status === 'pending'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {pub.status}
                    </span>
                  </td>
                  <td className="py-3 font-mono font-semibold text-white">
                    ${pub.balance.total.toFixed(2)}
                  </td>
                  <td className="py-3 font-mono text-emerald-400">
                    ${pub.balance.available.toFixed(2)}
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end space-x-1.5 flex-wrap gap-y-1">
                      {/* Approve button: if pending or suspended */}
                      {(pub.status === 'pending' || pub.status === 'suspended') && (
                        <button
                          onClick={() => {
                            setActionTarget({ user: pub, action: 'approve' });
                            setActionReason('Verified traffic channels and website compliance.');
                          }}
                          className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold flex items-center space-x-1 shadow-sm transition-all"
                          title="অ্যাকাউন্ট অনুমোদন করুন (Approve Account)"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Approve</span>
                        </button>
                      )}

                      {/* Pending button: if active or suspended */}
                      {(pub.status === 'active' || pub.status === 'suspended') && (
                        <button
                          onClick={() => {
                            setActionTarget({ user: pub, action: 'pending' });
                            setActionReason('Account moved to compliance review / verification.');
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-semibold flex items-center space-x-1 transition-all"
                          title="পেন্ডিং রিভিউতে নিন (Set Pending Review)"
                        >
                          <Clock className="w-3 h-3" />
                          <span>Pending</span>
                        </button>
                      )}

                      {/* Suspend button: if active or pending */}
                      {(pub.status === 'active' || pub.status === 'pending') && (
                        <button
                          onClick={() => {
                            setActionTarget({ user: pub, action: 'suspend' });
                            setActionReason('Suspicious click patterns or compliance violation detected.');
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-semibold flex items-center space-x-1 transition-all"
                          title="সাসপেন্ড করুন (Suspend Account)"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          <span>Suspend</span>
                        </button>
                      )}

                      {/* Delete button */}
                      <button
                        onClick={() => {
                          setDeleteTarget(pub);
                          setDeleteReason('Account deactivated and removed by manager');
                        }}
                        className="p-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 transition-colors"
                        title="পাবলিশার অ্যাকাউন্ট স্থায়ীভাবে ডিলেট করুন (Delete Permanently)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Chat button */}
                      <button
                        onClick={() => {
                          if (onStartChatWithUser) {
                            onStartChatWithUser(pub.id);
                          } else {
                            onNavigate('live_chat');
                          }
                        }}
                        className="px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-[10px] font-medium inline-flex items-center space-x-1 transition-colors"
                        title="মেসেজ পাঠান (Chat)"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Chat</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredPublishers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    {searchPub || statusFilter !== 'all'
                      ? 'ফিল্টারের সাথে কোনো পাবলিশার মিলেনি।'
                      : 'আপনার ম্যানেজার অ্যাকাউন্টের অধীনে বর্তমানে কোনো পাবলিশার যুক্ত নেই। আপনার রেফারেল লিংক শেয়ার করে পাবলিশার যুক্ত করুন।'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Reason Modal */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-sm font-bold text-white mb-1">
              পাবলিশার স্ট্যাটাস পরিবর্তন:{' '}
              <span className="uppercase text-purple-400">{actionTarget.action}</span>
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              ইউজার: <strong className="text-white">{actionTarget.user.name}</strong> ({actionTarget.user.email})
            </p>

            <form onSubmit={handleConfirmAction} className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-semibold text-slate-400 block mb-1">
                  কারণ / অডিট নোট (Reason Note) *
                </label>
                <textarea
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  required
                  rows={2}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-purple-500 focus:outline-none"
                  placeholder="স্ট্যাটাস পরিবর্তনের কারণ লিখুন..."
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setActionTarget(null)}
                  className="px-3.5 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-xs hover:bg-slate-700"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold shadow"
                >
                  নিশ্চিত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Publisher Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start space-x-3 mb-4">
              <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  পাবলিশার একাউন্ট স্থায়ীভাবে ডিলেট
                </h3>
                <p className="text-xs text-rose-300/80 mt-1">
                  Permanent Publisher Termination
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
                <span className="text-slate-400">ব্যালেন্স:</span>
                <span className="font-mono font-bold text-emerald-400">
                  ${deleteTarget.balance.available.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 mb-3 leading-relaxed">
              সতর্কতা: এই পাবলিশারটিকে ডিলেট করলে তার অ্যাকাউন্ট আপনার ড্যাশবোর্ড ও সিস্টেম থেকে স্থায়ীভাবে মুছে যাবে।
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
                  placeholder="যেমন: ট্রাফিক পলিসি লঙ্ঘন বা একাউন্ট বাতিল"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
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

      {/* Top Active CPA Offers */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Top Active CPA Offers
              </h4>
            </div>
            <button
              onClick={() => onNavigate('offers')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              Browse Marketplace
            </button>
          </div>

          <div className="mt-3 divide-y divide-slate-800/60">
            {offers.length === 0 ? (
              <div className="py-6 text-center text-slate-500 text-xs">
                কোনো অফার নেই — অ্যাডমিন থেকে নতুন অফার যোগ করুন
              </div>
            ) : (
              offers.slice(0, 4).map((off) => (
                <div key={off.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-semibold text-slate-200 truncate">{off.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                        {off.offerCode}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {off.countries.join(', ')} • EPC: ${off.epc.toFixed(2)} • CR: {off.cr}%
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-extrabold text-emerald-400 font-mono text-xs">
                      ${off.payout.toFixed(2)}
                    </span>
                    <p className="text-[10px] text-slate-400 uppercase font-mono">
                      {off.approvalMode}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
