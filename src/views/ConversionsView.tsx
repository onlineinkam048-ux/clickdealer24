import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Search,
  Filter,
  Check,
  X,
  RotateCcw,
  Zap,
  Clock,
  AlertTriangle,
  Send,
  HelpCircle,
  ExternalLink,
  ChevronDown,
  ShieldCheck,
  Info,
  LayoutGrid,
  List
} from 'lucide-react';
import { User, Conversion, ConversionStatus } from '../types';
import {
  getAllConversions,
  getAllClicks,
  getAllUsers,
  updateConversionStatus,
  processPostback,
  subscribeToStore,
} from '../lib/storage';

interface ConversionsViewProps {
  currentUser: User;
}

export const ConversionsView: React.FC<ConversionsViewProps> = ({ currentUser }) => {
  const [conversions, setConversions] = useState<Conversion[]>(getAllConversions());
  const [clicks, setClicks] = useState(getAllClicks());
  const [allUsers, setAllUsers] = useState<User[]>(getAllUsers());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [managerConvScope, setManagerConvScope] = useState<'mine' | 'referred'>('mine');
  const [viewLayout, setViewLayout] = useState<'stacked' | 'table'>('stacked');

  // Modal state for Admin status adjustment (approved, pending, rejected, reversed)
  const [activeConversionForReason, setActiveConversionForReason] = useState<{
    conversion: Conversion;
    newStatus: 'approved' | 'pending' | 'rejected' | 'reversed';
  } | null>(null);
  const [reasonInput, setReasonInput] = useState('');

  const isSuperAdmin = currentUser.role === 'super_admin';
  const isManager = currentUser.role === 'manager';

  // Publishers strictly referred by / assigned to this manager
  const teamPublisherIds = new Set(
    allUsers
      .filter(
        (u) =>
          u.role === 'publisher' &&
          (u.assignedManagerId === currentUser.id || u.referredByManagerId === currentUser.id)
      )
      .map((u) => u.id)
  );

  // Isolated clicks available for current account (Admin sees all, Manager/Publisher only own)
  const visibleAccountClicks = isSuperAdmin
    ? clicks
    : clicks.filter((c) => c.publisherId === currentUser.id);

  // Postback Simulator tool
  const [isTesterOpen, setIsTesterOpen] = useState(false);
  const [testClickId, setTestClickId] = useState(visibleAccountClicks[0]?.clickId || '');
  const [testPayout, setTestPayout] = useState<number>(35.0);
  const [testTxid, setTestTxid] = useState(`TXN-${Date.now().toString(36).toUpperCase()}`);
  const [postbackResponse, setPostbackResponse] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // Real-time synchronization with localStorage store
  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setConversions(getAllConversions());
      setClicks(getAllClicks());
      setAllUsers(getAllUsers());
    });
    return () => unsub();
  }, []);

  // Visible conversions based on strict account & referral control:
  // - Super Admin sees all conversions (with optional account filter).
  // - Manager sees strictly EITHER their own conversions ('mine') OR referred publishers' conversions to review ('referred').
  // - Publisher sees ONLY their own conversions.
  const myOwnMgrConvsCount = conversions.filter((c) => c.publisherId === currentUser.id).length;
  const referredMgrConvsCount = conversions.filter(
    (c) => c.publisherId !== currentUser.id && teamPublisherIds.has(c.publisherId)
  ).length;

  const visibleConversions = conversions.filter((c) => {
    if (isSuperAdmin) {
      if (accountFilter !== 'all') {
        return c.publisherId === accountFilter;
      }
      return true;
    }
    if (isManager) {
      if (managerConvScope === 'referred') {
        return c.publisherId !== currentUser.id && teamPublisherIds.has(c.publisherId);
      }
      return c.publisherId === currentUser.id;
    }
    return c.publisherId === currentUser.id;
  });

  const countApproved = visibleConversions.filter((c) => c.status === 'approved').length;
  const countPending = visibleConversions.filter((c) => c.status === 'pending').length;
  const countRejected = visibleConversions.filter((c) => c.status === 'rejected').length;
  const countReversed = visibleConversions.filter((c) => c.status === 'reversed').length;

  const filtered = visibleConversions.filter((c) => {
    const matchesSearch =
      c.clickId.toLowerCase().includes(search.toLowerCase()) ||
      c.offerName.toLowerCase().includes(search.toLowerCase()) ||
      c.publisherName.toLowerCase().includes(search.toLowerCase()) ||
      c.txid.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenReasonModal = (
    conv: Conversion,
    newStatus: 'approved' | 'pending' | 'rejected' | 'reversed'
  ) => {
    setActiveConversionForReason({ conversion: conv, newStatus });
    if (newStatus === 'approved') {
      setReasonInput('Manual lead verification passed with advertiser');
    } else if (newStatus === 'pending') {
      setReasonInput('Held for manual review & traffic quality verification');
    } else if (newStatus === 'rejected') {
      setReasonInput('Lead scrubbed: duplicate registration or invalid contact info');
    } else {
      setReasonInput('Advertiser credit chargeback / refund reversal');
    }
  };

  const handleConfirmStatusChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversionForReason) return;

    updateConversionStatus(
      activeConversionForReason.conversion.id,
      activeConversionForReason.newStatus,
      currentUser,
      reasonInput
    );
    setConversions(getAllConversions());
    setActiveConversionForReason(null);
  };

  const handleRunPostbackTest = (e: React.FormEvent) => {
    e.preventDefault();
    const res = processPostback({
      clickId: testClickId,
      payout: testPayout,
      txid: testTxid,
      note: 'Simulated via Live S2S Postback Tester',
    });
    setPostbackResponse(res);
    setConversions(getAllConversions());
  };

  const quickReasonPresets = {
    approved: [
      'Manual lead verification passed with advertiser',
      'Advertiser confirmed valid customer lead',
      'Quality score verified & approved by Admin',
    ],
    pending: [
      'Held for manual review & traffic quality verification',
      'Pending 3-day verification hold per offer terms',
      'Temporarily held for advertiser scrub confirmation',
    ],
    rejected: [
      'Lead scrubbed: duplicate registration or invalid contact info',
      'Proxy/VPN detected or suspicious traffic pattern',
      'Advertiser rejected: non-converting or test click',
    ],
    reversed: [
      'Advertiser credit chargeback / refund reversal',
      'Chargeback claim received from advertiser billing',
    ],
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
            <CheckSquare className="w-5 h-5 text-indigo-400" />
            <span>Conversion Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable lead attribution records, review queues, and administrative status controls.
          </p>
        </div>

        <button
          onClick={() => setIsTesterOpen(!isTesterOpen)}
          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-lg shadow-purple-600/25 self-start sm:self-auto cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>{isTesterOpen ? 'Hide Postback Tester' : 'Test S2S Postback'}</span>
        </button>
      </div>

      {/* S2S Postback Simulator Drawer */}
      {isTesterOpen && (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-[#101426] to-purple-950/40 border border-purple-500/40 shadow-2xl animate-in slide-in-from-top-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <Zap className="w-4 h-4 text-purple-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Live Server-to-Server (S2S) Postback Simulator
              </h3>
            </div>
            <span className="text-[10px] text-purple-300 font-mono">
              Idempotency & Duplicate Prevention Active
            </span>
          </div>

          <form onSubmit={handleRunPostbackTest} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Select Click ID</label>
              <select
                value={testClickId}
                onChange={(e) => setTestClickId(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 font-mono"
              >
                {visibleAccountClicks.map((clk) => (
                  <option key={clk.clickId} value={clk.clickId}>
                    {clk.clickId} ({clk.offerName.substring(0, 20)}...)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Payout Amount ($)</label>
              <input
                type="number"
                step="0.01"
                value={testPayout}
                onChange={(e) => setTestPayout(parseFloat(e.target.value) || 0)}
                className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Transaction ID (TXID)</label>
              <div className="flex items-center space-x-1.5 mt-1">
                <input
                  type="text"
                  value={testTxid}
                  onChange={(e) => setTestTxid(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-semibold shrink-0 cursor-pointer"
                >
                  Fire Postback
                </button>
              </div>
            </div>
          </form>

          {postbackResponse && (
            <div
              className={`mt-4 p-3 rounded-xl text-xs flex items-center space-x-2 ${
                postbackResponse.success
                  ? 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/70 border border-rose-500/40 text-rose-200'
              }`}
            >
              {postbackResponse.success ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{postbackResponse.message}</span>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400">
            Endpoint template:{' '}
            <code className="text-purple-300 font-mono break-all">
              GET {typeof window !== 'undefined' ? window.location.origin : ''}/api/postback?click_id={'{sid}'}&payout={'{payout}'}&status={'{status}'}&txid={'{code}'}
            </code>
          </div>
        </div>
      )}

      {/* Filter and Quick Status Tabs */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by click ID, offer title, publisher, or TXID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {isManager && (
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 space-x-1">
            <button
              type="button"
              onClick={() => setManagerConvScope('mine')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                managerConvScope === 'mine'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              আমার নিজের কনভার্সন ({myOwnMgrConvsCount})
            </button>
            <button
              type="button"
              onClick={() => setManagerConvScope('referred')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                managerConvScope === 'referred'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              রেফার করা ইউজার রিভিউ ({referredMgrConvsCount})
            </button>
          </div>
        )}

        {isSuperAdmin && (
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Accounts (সবাই)</option>
            <option value={currentUser.id}>My Own ({currentUser.name})</option>
            {allUsers
              .filter((u) => u.id !== currentUser.id)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role.replace('_', ' ')})
                </option>
              ))}
          </select>
        )}

        {/* Quick Filter Status Badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 hover:bg-slate-800'
            }`}
          >
            All ({visibleConversions.length})
          </button>
          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
              statusFilter === 'approved'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20'
            }`}
          >
            <Check className="w-3 h-3" />
            <span>Approved ({countApproved})</span>
          </button>
          <button
            onClick={() => setStatusFilter('pending')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
              statusFilter === 'pending'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                : 'text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>Pending Review ({countPending})</span>
          </button>
          <button
            onClick={() => setStatusFilter('rejected')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
              statusFilter === 'rejected'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                : 'text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20'
            }`}
          >
            <X className="w-3 h-3" />
            <span>Rejected ({countRejected})</span>
          </button>
          {countReversed > 0 && (
            <button
              onClick={() => setStatusFilter('reversed')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
                statusFilter === 'reversed'
                  ? 'bg-purple-600 text-white'
                  : 'text-purple-400 bg-purple-500/10 border border-purple-500/20'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reversed ({countReversed})</span>
            </button>
          )}
        </div>
      </div>

      {/* Conversions Container - Zero Horizontal Scroll Stacked View by Default */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {/* Header with View Mode Switcher */}
        <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between flex-wrap gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              <span>Conversion Records (কনভার্সন লগ ও রেকর্ড)</span>
            </span>
            <span className="text-[10px] text-indigo-300 bg-indigo-950/80 border border-indigo-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
              {filtered.length} conversions
            </span>
          </div>

          <div className="flex items-center space-x-2 flex-wrap">
            <span className="text-[11px] text-slate-400 hidden sm:inline">ভিউ মোড:</span>
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 space-x-1">
              <button
                type="button"
                onClick={() => setViewLayout('stacked')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                  viewLayout === 'stacked'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                title="উপরে-নিচে সাজানো: ডানে-বামে কোনো স্ক্রোলিং ছাড়াই সব তথ্য উপরে দেখা যাবে"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>কার্ড ভিউ (উপরে-নিচে • নো স্ক্রোল)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('table')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                  viewLayout === 'table'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                title="ওয়াইড টেবিল ভিউ"
              >
                <List className="w-3.5 h-3.5" />
                <span>টেবিল ভিউ</span>
              </button>
            </div>
          </div>
        </div>

        {/* View Mode Notice */}
        <div className="px-3 py-1.5 bg-indigo-950/30 border-b border-indigo-500/20 text-[10px] text-indigo-200/90 flex items-center justify-between flex-wrap gap-2">
          <span>
            ✨ <strong>কমপ্যাক্ট স্মার্ট ভিউ (উপরে সাজানো):</strong> কোনো বাম-ডান স্ক্রোল ছাড়াই প্রতিটি কনভার্সনের অফার, ক্লিক আইডি, পেআউট, পাবলিশার, ট্রাফিক, দেশ/আইপি ও অ্যাডমিন অ্যাকশন সরাসরি উপরে দৃশ্যমান।
          </span>
          <span className="text-[10px] text-slate-400">
            অ্যাডমিন, ম্যানেজার ও পাবলিশার — সকল একাউন্টের জন্যই কমপ্যাক্ট সাইজ সক্রিয়।
          </span>
        </div>

        {/* ================= COMPACT STACKED VIEW (DEFAULT - ZERO HORIZONTAL SCROLL) ================= */}
        {viewLayout === 'stacked' ? (
          <div className="p-2 sm:p-2.5 space-y-2">
            {filtered.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800">
                কোনো কনভার্সন পাওয়া যায়নি (No conversions match the current filter criteria).
              </div>
            ) : (
              filtered.map((conv) => {
                const getStatusBadge = (status: ConversionStatus) => {
                  switch (status) {
                    case 'approved':
                      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
                    case 'pending':
                      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
                    case 'rejected':
                      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
                    case 'reversed':
                      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
                  }
                };

                return (
                  <div
                    key={conv.id}
                    className="bg-slate-950/80 border border-slate-800/90 hover:border-slate-700/80 hover:bg-slate-950/95 rounded-xl p-2.5 sm:p-3 transition-all space-y-2 shadow-xs"
                  >
                    {/* ROW 1: Status, Offer Name, Click ID, TXID & Payout */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1 min-w-0 flex-1">
                        {/* Status Badge */}
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border uppercase inline-flex items-center space-x-1 shrink-0 ${getStatusBadge(
                            conv.status
                          )}`}
                        >
                          {conv.status === 'approved' && <Check className="w-2.5 h-2.5 mr-0.5" />}
                          {conv.status === 'pending' && <Clock className="w-2.5 h-2.5 mr-0.5" />}
                          {conv.status === 'rejected' && <X className="w-2.5 h-2.5 mr-0.5" />}
                          {conv.status === 'reversed' && <RotateCcw className="w-2.5 h-2.5 mr-0.5" />}
                          <span>{conv.status === 'pending' ? 'Pending Review' : conv.status}</span>
                        </span>

                        {/* Offer Name */}
                        <span className="font-bold text-white text-xs sm:text-sm truncate">
                          {conv.offerName}
                        </span>

                        {/* Click ID & TXID */}
                        <span className="font-mono text-indigo-300 font-semibold text-[10px] bg-indigo-950/80 border border-indigo-500/30 px-1.5 py-0.5 rounded shrink-0">
                          {conv.clickId}
                        </span>
                        <span className="font-mono text-slate-500 text-[10px] truncate max-w-[140px] hidden sm:inline">
                          TX: {conv.txid}
                        </span>
                      </div>

                      {/* Right: Payout */}
                      <div className="flex items-center space-x-2 self-end sm:self-center shrink-0 bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                        <span className="text-[9px] text-slate-400 uppercase font-semibold block leading-none">Lead Payout</span>
                        <span className="font-mono font-black text-emerald-400 text-sm sm:text-base tabular-nums">
                          ${conv.payout.toFixed(2)}
                        </span>
                        <span className="text-[9px] text-slate-400 uppercase font-sans font-medium">{conv.currency}</span>
                      </div>
                    </div>

                    {/* ROW 2: Compact Inline Metadata Chips (Publisher, Traffic, Geo/IP, Timestamp, Review Note) */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-1.5 border-t border-slate-850 text-[10px]">
                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1 text-slate-300 min-w-0">
                        {/* Publisher */}
                        <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                          <span className="text-slate-400 font-medium">👤 Publisher:</span>
                          <span className="font-semibold text-slate-200">{conv.publisherName}</span>
                          <span className="text-slate-500 font-mono">({conv.trafficSource || 'Direct'})</span>
                          {isManager && teamPublisherIds.has(conv.publisherId) && (
                            <span className="px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-semibold">
                              Referral Team
                            </span>
                          )}
                        </div>

                        {/* Geo & IP */}
                        <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                          <span className="text-slate-400">🌍</span>
                          <span className="font-mono font-bold text-indigo-300">{conv.country}</span>
                          <span className="text-slate-500 font-mono text-[9px]">({conv.ip})</span>
                        </div>

                        {/* Timestamp */}
                        <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800 text-slate-400 font-mono">
                          <Clock className="w-2.5 h-2.5 text-slate-400" />
                          <span>
                            {new Date(conv.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(conv.timestamp).toLocaleDateString()}
                          </span>
                        </div>

                        {/* Review Reason if any */}
                        {conv.reviewReason && (
                          <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800 text-slate-300 text-[10px]">
                            <Info className="w-2.5 h-2.5 text-indigo-400 shrink-0" />
                            <span className="truncate max-w-[260px]" title={conv.reviewReason}>
                              {conv.reviewReason}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* ROW 3 / Right: Review Action Toolbar (Admin for all; Manager strictly for their referred publishers) */}
                      {(isSuperAdmin || (isManager && teamPublisherIds.has(conv.publisherId))) && (
                        <div className="flex items-center space-x-1 shrink-0 self-end lg:self-center p-0.5 rounded-lg bg-slate-900/90 border border-slate-800">
                          <button
                            onClick={() => handleOpenReasonModal(conv, 'approved')}
                            disabled={conv.status === 'approved'}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                              conv.status === 'approved'
                                ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50'
                                : 'text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10'
                            }`}
                            title={conv.status === 'approved' ? 'Currently Approved' : 'Mark as Approved'}
                          >
                            <Check className="w-2.5 h-2.5 text-emerald-400" />
                            <span>Approved</span>
                          </button>

                          <button
                            onClick={() => handleOpenReasonModal(conv, 'pending')}
                            disabled={conv.status === 'pending'}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                              conv.status === 'pending'
                                ? 'bg-amber-600/30 text-amber-300 border border-amber-500/50'
                                : 'text-slate-400 hover:text-amber-300 hover:bg-amber-500/10'
                            }`}
                            title={conv.status === 'pending' ? 'Currently in Pending Review' : 'Mark as Pending'}
                          >
                            <Clock className="w-2.5 h-2.5 text-amber-400" />
                            <span>Pending</span>
                          </button>

                          <button
                            onClick={() => handleOpenReasonModal(conv, 'rejected')}
                            disabled={conv.status === 'rejected'}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                              conv.status === 'rejected'
                                ? 'bg-rose-600/30 text-rose-300 border border-rose-500/50'
                                : 'text-slate-400 hover:text-rose-300 hover:bg-rose-500/10'
                            }`}
                            title={conv.status === 'rejected' ? 'Currently Rejected' : 'Mark as Rejected'}
                          >
                            <X className="w-2.5 h-2.5 text-rose-400" />
                            <span>Rejected</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* ================= TABLE VIEW (ALTERNATIVE FOR WIDE SCREENS) ================= */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-3.5 px-4">Click ID & Offer</th>
                  <th className="py-3.5 px-4">Publisher</th>
                  <th className="py-3.5 px-4">Payout</th>
                  <th className="py-3.5 px-4">Current Status</th>
                  <th className="py-3.5 px-4">Geos & IP</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                  {(isSuperAdmin || isManager) && (
                    <th className="py-3.5 px-4 text-center min-w-[240px]">
                      Review Action (Approved / Pending / Rejected)
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((conv) => {
                  const getStatusBadge = (status: ConversionStatus) => {
                    switch (status) {
                      case 'approved':
                        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
                      case 'pending':
                        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
                      case 'rejected':
                        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
                      case 'reversed':
                        return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
                    }
                  };

                  return (
                    <tr key={conv.id} className="hover:bg-slate-850/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-200">{conv.offerName}</p>
                          <div className="flex items-center space-x-1.5 font-mono text-[10px] text-slate-400">
                            <span className="text-indigo-400 font-medium">{conv.clickId}</span>
                            <span>•</span>
                            <span className="text-slate-500 truncate max-w-[120px]">{conv.txid}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        <p className="font-medium">{conv.publisherName}</p>
                        <p className="text-[10px] text-slate-500">{conv.trafficSource || 'Direct'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-white font-mono text-sm">
                          ${conv.payout.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1 uppercase">{conv.currency}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase inline-flex items-center space-x-1 ${getStatusBadge(
                            conv.status
                          )}`}
                        >
                          {conv.status === 'approved' && <Check className="w-2.5 h-2.5 mr-0.5" />}
                          {conv.status === 'pending' && <Clock className="w-2.5 h-2.5 mr-0.5" />}
                          {conv.status === 'rejected' && <X className="w-2.5 h-2.5 mr-0.5" />}
                          {conv.status === 'reversed' && <RotateCcw className="w-2.5 h-2.5 mr-0.5" />}
                          <span>{conv.status === 'pending' ? 'Pending Review' : conv.status}</span>
                        </span>
                        {conv.reviewReason && (
                          <p className="text-[10px] text-slate-400 mt-1 max-w-[170px] truncate" title={conv.reviewReason}>
                            {conv.reviewReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        <div className="flex items-center space-x-1">
                          <span className="font-mono font-bold text-indigo-300">{conv.country}</span>
                          <span className="text-[10px] text-slate-500">({conv.ip})</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px] font-mono">
                        {new Date(conv.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        <div className="text-[10px] text-slate-500">
                          {new Date(conv.timestamp).toLocaleDateString()}
                        </div>
                      </td>

                      {/* Review Action Control: Approved, Pending Review, Rejected */}
                      {(isSuperAdmin || isManager) && (
                        <td className="py-3 px-4 text-center">
                          {isSuperAdmin || teamPublisherIds.has(conv.publisherId) ? (
                          <div className="inline-flex items-center p-1 rounded-xl bg-slate-950/80 border border-slate-800 gap-1 shadow-inner">
                            {/* 1. Approved Option */}
                            <button
                              onClick={() => handleOpenReasonModal(conv, 'approved')}
                              disabled={conv.status === 'approved'}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                                conv.status === 'approved'
                                  ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50 shadow-sm'
                                  : 'text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10'
                              }`}
                              title={conv.status === 'approved' ? 'Currently Approved' : 'Mark as Approved (ক্রেডিট ব্যালেন্স যোগ হবে)'}
                            >
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>Approved</span>
                            </button>

                            {/* 2. Pending Review Option */}
                            <button
                              onClick={() => handleOpenReasonModal(conv, 'pending')}
                              disabled={conv.status === 'pending'}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                                conv.status === 'pending'
                                  ? 'bg-amber-600/30 text-amber-300 border border-amber-500/50 shadow-sm'
                                  : 'text-slate-400 hover:text-amber-300 hover:bg-amber-500/10'
                              }`}
                              title={conv.status === 'pending' ? 'Currently in Pending Review' : 'Mark as Pending Review (পেন্ডিং রিভিউতে রাখুন)'}
                            >
                              <Clock className="w-3 h-3 text-amber-400" />
                              <span>Pending</span>
                            </button>

                            {/* 3. Rejected Option */}
                            <button
                              onClick={() => handleOpenReasonModal(conv, 'rejected')}
                              disabled={conv.status === 'rejected'}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center space-x-1 transition-all cursor-pointer ${
                                conv.status === 'rejected'
                                  ? 'bg-rose-600/30 text-rose-300 border border-rose-500/50 shadow-sm'
                                  : 'text-slate-400 hover:text-rose-300 hover:bg-rose-500/10'
                              }`}
                              title={conv.status === 'rejected' ? 'Currently Rejected' : 'Mark as Rejected (বাতিল করুন)'}
                            >
                              <X className="w-3 h-3 text-rose-400" />
                              <span>Rejected</span>
                            </button>
                          </div>
                          ) : (
                            <span className="text-[10px] text-slate-500 italic">Own Conversion (Admin Review)</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={isSuperAdmin || isManager ? 7 : 6} className="py-8 text-center text-slate-500 text-xs">
                      No conversions match the current filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation & Audit Reason Modal for Admin Status Adjustments */}
      {activeConversionForReason && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in zoom-in-95">
            {/* Modal Title */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">
                  Update Conversion Status
                </h3>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase border ${
                  activeConversionForReason.newStatus === 'approved'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : activeConversionForReason.newStatus === 'pending'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                Target: {activeConversionForReason.newStatus === 'pending' ? 'Pending Review' : activeConversionForReason.newStatus}
              </span>
            </div>

            {/* Target Conversion Snapshot Card */}
            <div className="my-4 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-slate-200">{activeConversionForReason.conversion.offerName}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Publisher: <span className="text-white font-medium">{activeConversionForReason.conversion.publisherName}</span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-400 font-mono text-sm">
                    ${activeConversionForReason.conversion.payout.toFixed(2)} USD
                  </span>
                  <p className="text-[10px] text-slate-500 font-mono">
                    TXID: {activeConversionForReason.conversion.txid.substring(0, 16)}...
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  Current Status: <strong className="text-slate-200 uppercase">{activeConversionForReason.conversion.status}</strong>
                </span>
                <span className="text-indigo-400 font-mono">
                  Click: {activeConversionForReason.conversion.clickId}
                </span>
              </div>
            </div>

            {/* Financial & Accounting Implication Notice */}
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 flex items-start space-x-2">
              <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                {activeConversionForReason.newStatus === 'approved' && (
                  <p>
                    <strong>Approved:</strong> পাবলিশারের Available Balance-এ <strong>${activeConversionForReason.conversion.payout.toFixed(2)}</strong> যোগ হবে এবং নেটওয়ার্ক রেভিনিউ যুক্ত হবে।
                  </p>
                )}
                {activeConversionForReason.newStatus === 'pending' && (
                  <p>
                    <strong>Pending Review:</strong> টাকাটি Pending Balance-এ সংরক্ষিত থাকবে। পাবলিশার এটি তুলতে পারবে না যতক্ষণ না Approved করা হয়।
                  </p>
                )}
                {activeConversionForReason.newStatus === 'rejected' && (
                  <p>
                    <strong>Rejected:</strong> কনভার্সনটি বাতিল হয়ে যাবে এবং কোনো ব্যালেন্স প্রদান করা হবে না (আগে যোগ হয়ে থাকলে কেটে নেওয়া হবে)।
                  </p>
                )}
              </div>
            </div>

            {/* Quick Reason Presets */}
            <div className="mt-4">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                Quick Reason Presets (ক্লিক করে নির্বাচন করুন):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {quickReasonPresets[activeConversionForReason.newStatus]?.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setReasonInput(preset)}
                    className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 transition-colors text-left cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleConfirmStatusChange} className="mt-4 space-y-3">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">
                  Audit / Review Reason (আবশ্যক কারণ)
                </label>
                <textarea
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  required
                  rows={2}
                  placeholder="Enter reason for this status modification..."
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveConversionForReason(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-lg cursor-pointer transition-all ${
                    activeConversionForReason.newStatus === 'approved'
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30'
                      : activeConversionForReason.newStatus === 'pending'
                      ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/30'
                      : 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
                  }`}
                >
                  Confirm & Set {activeConversionForReason.newStatus === 'pending' ? 'Pending Review' : activeConversionForReason.newStatus.toUpperCase()}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
