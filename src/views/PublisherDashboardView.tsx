import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  Clock,
  CheckCircle,
  XCircle,
  MousePointer,
  Layers,
  ArrowUpRight,
  Copy,
  Check,
  Headphones,
  Link2,
  ExternalLink,
  ChevronRight,
  Activity,
  UserCheck,
  Lock,
  Send
} from 'lucide-react';
import { User, Offer, Conversion } from '../types';
import {
  getAllOffers,
  getAllConversions,
  getAllClicks,
  getPaymentRequests,
  getAllManagers,
  getCurrentUser,
  recordClick,
  subscribeToStore,
  getAppOrigin,
} from '../lib/storage';
import { ManagerContactCard } from '../components/ManagerContactCard';
import { KeyMetricsGrid } from '../components/KeyMetricsGrid';

interface PublisherDashboardViewProps {
  currentUser: User;
  onNavigate: (view: string) => void;
}

export const PublisherDashboardView: React.FC<PublisherDashboardViewProps> = ({
  currentUser,
  onNavigate,
}) => {
  const [liveUser, setLiveUser] = useState<User>(() => getCurrentUser() || currentUser);
  const [offers, setOffers] = useState(getAllOffers());
  const [conversions, setConversions] = useState(
    getAllConversions().filter((c) => c.publisherId === currentUser.id)
  );
  const [clicks, setClicks] = useState(
    getAllClicks().filter((c) => c.publisherId === currentUser.id)
  );
  const [payments, setPayments] = useState(
    getPaymentRequests().filter((p) => p.publisherId === currentUser.id)
  );

  useEffect(() => {
    const sync = () => {
      setLiveUser(getCurrentUser() || currentUser);
      setOffers(getAllOffers());
      setConversions(getAllConversions().filter((c) => c.publisherId === currentUser.id));
      setClicks(getAllClicks().filter((c) => c.publisherId === currentUser.id));
      setPayments(getPaymentRequests().filter((p) => p.publisherId === currentUser.id));
    };
    sync();
    const unsub = subscribeToStore(sync);
    return () => unsub();
  }, [currentUser.id]);

  const isSuperAdmin = liveUser.role === 'super_admin';
  const approvedOfferIds = liveUser.approvedOffers || [];
  const approvedActiveOffers = offers.filter(
    (o) => o.status === 'active' && (isSuperAdmin || approvedOfferIds.includes(o.id))
  );

  const [selectedOfferForLink, setSelectedOfferForLink] = useState(
    approvedActiveOffers[0]?.id || ''
  );
  const [sub1, setSub1] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const activeApprovedOfferId = approvedActiveOffers.some((o) => o.id === selectedOfferForLink)
    ? selectedOfferForLink
    : approvedActiveOffers[0]?.id || '';

  // Stats calculation
  const approvedConversionsCount = conversions.filter((c) => c.status === 'approved').length;
  const pendingConversionsCount = conversions.filter((c) => c.status === 'pending').length;
  const rejectedConversionsCount = conversions.filter((c) => c.status === 'rejected').length;

  const clicksCount = clicks.length;
  const uniqueClicksCount = clicks.filter((c) => c.isUnique).length;

  const totalRevenue = liveUser.balance.total;
  const calculatedCR = clicksCount > 0 ? ((approvedConversionsCount / clicksCount) * 100).toFixed(2) : '0.00';
  const generatedTrackingUrl = activeApprovedOfferId
    ? `${getAppOrigin()}/click?offer_id=${activeApprovedOfferId}&pub_id=${liveUser.id}${sub1.trim() ? `&sub1=${encodeURIComponent(sub1.trim())}` : ''}`
    : '';

  const handleCopyLink = () => {
    if (!generatedTrackingUrl) return;
    navigator.clipboard.writeText(generatedTrackingUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* YOUR DEDICATED AFFILIATE MANAGER — Displayed at the very top of every publisher account */}
      <ManagerContactCard currentUser={currentUser} />



      {/* REQUIRED PROMINENT TOP CARDS: Total Balance & Paid Balance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Total Balance */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900/90 via-indigo-950/90 to-[#0e1628] border border-indigo-500/40 p-6 shadow-xl shadow-indigo-950/50 group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Total Balance (All-Time Approved)
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline space-x-3">
            <span className="text-4xl sm:text-5xl font-black text-white tracking-tight font-mono">
              ${currentUser.balance.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-indigo-300 font-semibold uppercase">USD</span>
          </div>
          <div className="mt-4 pt-4 border-t border-indigo-500/20 flex items-center justify-between text-xs text-indigo-200">
            <span>Accumulated approved earnings</span>
            <span className="flex items-center text-emerald-400 font-semibold">
              <TrendingUp className="w-3.5 h-3.5 mr-1" />
              Active CPA
            </span>
          </div>
          <div className="absolute -bottom-10 -right-10 w-36 h-36 bg-indigo-500/15 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* Card 2: Paid Balance */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-emerald-950/40 border border-emerald-500/30 p-6 shadow-xl shadow-slate-950/50 group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Paid Balance (Disbursed Payouts)
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline space-x-3">
            <span className="text-4xl sm:text-5xl font-black text-emerald-300 tracking-tight font-mono">
              ${currentUser.balance.paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-emerald-400 font-semibold uppercase">USD</span>
          </div>
          <div className="mt-4 pt-4 border-t border-emerald-500/20 flex items-center justify-between text-xs text-slate-300">
            <span>Successfully processed withdrawals</span>
            <button
              onClick={() => onNavigate('payments')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center"
            >
              <span>View History</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
          <div className="absolute -bottom-10 -right-10 w-36 h-36 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
        </div>
      </div>

      {/* 5 Core Performance Metrics (Total Clicks, Unique Clicks, Conversions, Conversion Rate, Approved Payout) */}
      <KeyMetricsGrid
        totalClicks={clicksCount}
        uniqueClicks={uniqueClicksCount}
        conversions={conversions.length}
        conversionRate={calculatedCR}
        approvedPayout={currentUser.balance.total}
        title="Publisher Performance Metrics"
        subtitle="Realtime tracked clicks, conversions and approved payout"
      />

      {/* Secondary Metrics Row: Available Balance, Pending Earnings, Conversions & Traffic */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Available Balance */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Available Balance</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-white font-mono">
              ${currentUser.balance.available.toFixed(2)}
            </p>
            <button
              onClick={() => onNavigate('payments')}
              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold mt-1 inline-flex items-center"
            >
              Withdraw <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Pending Earnings */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Pending Earning</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-amber-300 font-mono">
              ${currentUser.balance.pending.toFixed(2)}
            </p>
            <span className="text-[10px] text-slate-400 mt-1 block">In review hold</span>
          </div>
        </div>

        {/* Approved Conversions */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Approved Conversion</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-emerald-400 font-mono">
              {approvedConversionsCount}
            </p>
            <span className="text-[10px] text-emerald-400/80 mt-1 block">Verified</span>
          </div>
        </div>

        {/* Pending Conversions */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Pending Conversion</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-amber-300 font-mono">
              {pendingConversionsCount}
            </p>
            <span className="text-[10px] text-amber-400/80 mt-1 block">Awaiting lead check</span>
          </div>
        </div>

        {/* Result Conversions */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Result Conversion</span>
          <div className="mt-2">
            <p className="text-xl font-extrabold text-rose-400 font-mono">
              {rejectedConversionsCount}
            </p>
            <span className="text-[10px] text-slate-400 mt-1 block">Rejected / Scrubbed</span>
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
              const dayClks = clicks.filter((c) => c.timestamp?.startsWith(ds)).length;
              const dayConvs = conversions.filter((c) => c.timestamp?.startsWith(ds)).length;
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
                  <linearGradient id="pubChartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#818cf8" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="35" x2="700" y2="35" stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1="85" x2="700" y2="85" stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1="135" x2="700" y2="135" stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1="175" x2="700" y2="175" stroke="#334155" />

                <path d={areaPath} fill="url(#pubChartGrad)" />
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

      {/* Quick Tracking Link Generator Widget */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Link2 className="w-4 h-4 text-indigo-400" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Instant Publisher Tracking Link Generator
            </h4>
          </div>
          <button
            onClick={() => onNavigate('offers')}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
          >
            Browse All Offers ({offers.length})
          </button>
        </div>

        {approvedActiveOffers.length === 0 ? (
          <div className="mt-4 p-4 rounded-xl bg-slate-950/90 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-amber-300">
                  এখনো কোনো অফার অ্যাপ্রুভ হয়নি (Admin Approval Required)
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  প্রতিটি অফারে কাজ শুরু করতে আগে Offers Marketplace থেকে Request পাঠান। অ্যাডমিন অ্যাপ্রুভ করলে এখানে আপনার ট্র্যাকিং লিংক জেনারেট করতে পারবেন।
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('offers')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shrink-0 shadow-lg shadow-emerald-600/25 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Request Offer Access</span>
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="text-[10px] font-semibold text-slate-400">
                  Select Approved CPA Offer ({approvedActiveOffers.length} Approved)
                </label>
                <select
                  value={activeApprovedOfferId}
                  onChange={(e) => setSelectedOfferForLink(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200"
                >
                  {approvedActiveOffers.map((off) => (
                    <option key={off.id} value={off.id}>
                      [{off.offerCode}] {off.name} — Payout: ${off.payout.toFixed(2)} ({off.category})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400">SubID 1 (Traffic Tag)</label>
                <input
                  type="text"
                  value={sub1}
                  onChange={(e) => setSub1(e.target.value)}
                  placeholder="e.g. fb_campaign_01"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={generatedTrackingUrl}
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-indigo-300"
              />
              <button
                onClick={handleCopyLink}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-lg shadow-indigo-600/30"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied Link' : 'Copy Link'}</span>
              </button>
              <a
                href={generatedTrackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open live tracking link"
                className="px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open</span>
              </a>
            </div>
          </>
        )}
      </div>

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
            {offers.slice(0, 4).map((off) => {
              const myOffClicks = clicks.filter((c) => c.offerId === off.id || c.offerId === off.offerCode);
              const myOffConvs = conversions.filter((c) => c.offerId === off.id || c.offerId === off.offerCode);
              const myOffApproved = myOffConvs.filter((c) => c.status === 'approved');
              const myOffRev = myOffApproved.reduce((sum, c) => sum + c.payout, 0);
              const myOffEpc = myOffClicks.length > 0 ? myOffRev / myOffClicks.length : 0;
              const myOffCr = myOffClicks.length > 0 ? (myOffApproved.length / myOffClicks.length) * 100 : 0;
              const isOfferApproved = isSuperAdmin || approvedOfferIds.includes(off.id);
              const isOfferPending = (liveUser.pendingOffers || []).some((r) => r.offerId === off.id);

              return (
                <div key={off.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-semibold text-slate-200 truncate">{off.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                        {off.offerCode}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {off.countries.join(', ')} • My Clicks: {myOffClicks.length} • My EPC: ${myOffEpc.toFixed(2)} • CR: {myOffCr.toFixed(1)}%
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-extrabold text-emerald-400 font-mono text-xs">
                      ${off.payout.toFixed(2)}
                    </span>
                    <div className="mt-0.5">
                      {isOfferApproved ? (
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
                          ✓ Approved
                        </span>
                      ) : isOfferPending ? (
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-500/30">
                          ⏳ Pending
                        </span>
                      ) : (
                        <button
                          onClick={() => onNavigate('offers')}
                          className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-950/80 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/30 transition-colors"
                        >
                          🔒 Request Access
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
