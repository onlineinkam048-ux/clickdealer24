import React, { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp,
  Users,
  Layers,
  CheckSquare,
  DollarSign,
  AlertTriangle,
  Activity,
  Clock,
  Check,
  X,
  ArrowUpRight,
  MousePointer,
  Sparkles,
  ExternalLink,
  Shield,
  Zap,
  BarChart3,
  Calendar,
  Percent,
  Coins,
  Briefcase,
  UserCheck,
  UserX,
  UserMinus,
  Sliders,
  Save,
  CreditCard,
  Receipt,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  Copy,
  Search,
  Link2,
  Wrench,
} from 'lucide-react';
import { User, Conversion, TrackingClick, Smartlink } from '../types';
import {
  getAllUsers,
  getAllOffers,
  getAllSmartlinks,
  getAllConversions,
  getAllClicks,
  getPaymentRequests,
  getPlatformSettings,
  updatePlatformSettings,
  updateConversionStatus,
  getAsiaDhakaTimeString,
  getAsiaDhakaCurrentDateString,
  getAdminCommissionRate,
  updateAdminCommissionRate,
  getAdminCommissionStats,
  subscribeToStore,
  createInvoice,
  getAllInvoices,
  approveInvoice,
  generateMonthlyInvoices,
  getAppOrigin,
} from '../lib/storage';
import { KeyMetricsGrid } from '../components/KeyMetricsGrid';

interface AdminDashboardViewProps {
  currentUser: User;
  onNavigate: (view: string) => void;
}

interface TrendDayPoint {
  label: string;
  dayIndex: number;
  dateStr: string;
  clicks: number;
  conversions: number;
  revenue: number;
  x: number;
  y: number;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  currentUser,
  onNavigate,
}) => {
  const [users, setUsers] = useState(getAllUsers());
  const [offers, setOffers] = useState(getAllOffers());
  const [smartlinks, setSmartlinks] = useState<Smartlink[]>(() => getAllSmartlinks());
  const [conversions, setConversions] = useState(getAllConversions());
  const [clicks, setClicks] = useState(getAllClicks());
  const [payments, setPayments] = useState(getPaymentRequests());
  const [activeMetric, setActiveMetric] = useState<'revenue' | 'conversions' | 'clicks'>('revenue');
  const [hoveredPoint, setHoveredPoint] = useState<TrendDayPoint | null>(null);
  const [copiedAdminRef, setCopiedAdminRef] = useState(false);
  const [accountRoleFilter, setAccountRoleFilter] = useState<'all' | 'super_admin' | 'manager' | 'publisher'>('all');
  const [accountSearch, setAccountSearch] = useState('');
  const [settings, setSettings] = useState(getPlatformSettings());
  const adminRefCode = currentUser.referralCode || 'ADMIN100';
  const adminRefLink = `${getAppOrigin()}/?ref=${adminRefCode}`;

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setUsers(getAllUsers());
      setOffers(getAllOffers());
      setSmartlinks(getAllSmartlinks());
      setConversions(getAllConversions());
      setClicks(getAllClicks());
      setPayments(getPaymentRequests());
      setCommissionStats(getAdminCommissionStats());
      setSettings(getPlatformSettings());
    });
    return () => unsub();
  }, []);

  // Strict Account Isolation: Admin's OWN personal clicks, conversions & earnings
  const adminOwnClicks = useMemo(
    () => clicks.filter((c) => c.publisherId === currentUser.id),
    [clicks, currentUser.id]
  );
  const adminOwnConversions = useMemo(
    () => conversions.filter((c) => c.publisherId === currentUser.id),
    [conversions, currentUser.id]
  );
  const adminOwnClicksCount = adminOwnClicks.length;
  const adminOwnUniqueClicksCount = adminOwnClicks.filter((c) => c.isUnique).length;
  const adminOwnConversionsCount = adminOwnConversions.length;
  const adminOwnApprovedCount = adminOwnConversions.filter((c) => c.status === 'approved').length;
  const adminOwnPendingCount = adminOwnConversions.filter((c) => c.status === 'pending').length;
  const adminOwnApprovedRev = adminOwnConversions
    .filter((c) => c.status === 'approved')
    .reduce((sum, c) => sum + c.payout, 0);
  const adminOwnPendingRev = adminOwnConversions
    .filter((c) => c.status === 'pending')
    .reduce((sum, c) => sum + c.payout, 0);
  const adminOwnCR = adminOwnClicksCount > 0 ? ((adminOwnApprovedCount / adminOwnClicksCount) * 100).toFixed(2) : '0.00';
  const adminOwnEPC = adminOwnClicksCount > 0 ? (adminOwnApprovedRev / adminOwnClicksCount).toFixed(3) : '0.000';

  // Calculate network-wide aggregates (Admin Full Network Control)
  const totalRevenue = conversions
    .filter((c) => c.status === 'approved')
    .reduce((sum, c) => sum + c.payout, 0);

  const pendingRevenue = conversions
    .filter((c) => c.status === 'pending')
    .reduce((sum, c) => sum + c.payout, 0);

  const totalClicksCount = clicks.length;
  const uniqueClicksCount = clicks.filter((c) => c.isUnique).length;
  const totalConversionsCount = conversions.length;
  const totalApprovedConversions = conversions.filter((c) => c.status === 'approved').length;
  const totalPendingConversions = conversions.filter((c) => c.status === 'pending').length;

  // Per-Account & Per-Link Isolated Breakdown (কে কোন লিংক নিয়ে কত ডলার ইনকাম করলো)
  const perAccountBreakdown = useMemo(() => {
    const todayDhaka = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    const formatDhakaDate = (iso?: string) => {
      if (!iso) return '';
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(d);
    };

    const smartlinkIds = new Set(smartlinks.map((s) => s.id));
    const offerNameMap = new Map<string, string>();
    offers.forEach((o) => offerNameMap.set(o.id, o.name));
    smartlinks.forEach((s) => offerNameMap.set(s.id, s.name));

    return users.map((u) => {
      const uClicks = clicks.filter((c) => c.publisherId === u.id);
      const uConversions = conversions.filter((c) => c.publisherId === u.id);
      const uApprovedConvs = uConversions.filter((c) => c.status === 'approved');
      const uPendingConvs = uConversions.filter((c) => c.status === 'pending');

      const todayClicks = uClicks.filter((c) => formatDhakaDate(c.timestamp) === todayDhaka).length;
      const todayEarnings = uApprovedConvs
        .filter((c) => formatDhakaDate(c.timestamp) === todayDhaka)
        .reduce((sum, c) => sum + c.payout, 0);

      const approvedRev = uApprovedConvs.reduce((sum, c) => sum + c.payout, 0);
      const pendingRev = uPendingConvs.reduce((sum, c) => sum + c.payout, 0);

      // Build per-link (Offer / Smartlink) breakdown strictly for this account
      const linkMap = new Map<
        string,
        {
          linkId: string;
          linkName: string;
          linkType: 'offer' | 'smartlink';
          clicks: number;
          conversions: number;
          approvedConversions: number;
          approvedRevenue: number;
          pendingRevenue: number;
        }
      >();

      uClicks.forEach((clk) => {
        const lid = clk.offerId || 'unknown';
        const isSmart = smartlinkIds.has(lid) || clk.sub2 === 'smartlink' || clk.offerName?.toLowerCase().includes('smartlink');
        if (!linkMap.has(lid)) {
          linkMap.set(lid, {
            linkId: lid,
            linkName: offerNameMap.get(lid) || clk.offerName || lid,
            linkType: isSmart ? 'smartlink' : 'offer',
            clicks: 0,
            conversions: 0,
            approvedConversions: 0,
            approvedRevenue: 0,
            pendingRevenue: 0,
          });
        }
        linkMap.get(lid)!.clicks += 1;
      });

      uConversions.forEach((cnv) => {
        const lid = cnv.offerId || 'unknown';
        const isSmart = smartlinkIds.has(lid) || cnv.offerName?.toLowerCase().includes('smartlink');
        if (!linkMap.has(lid)) {
          linkMap.set(lid, {
            linkId: lid,
            linkName: offerNameMap.get(lid) || cnv.offerName || lid,
            linkType: isSmart ? 'smartlink' : 'offer',
            clicks: 0,
            conversions: 0,
            approvedConversions: 0,
            approvedRevenue: 0,
            pendingRevenue: 0,
          });
        }
        const entry = linkMap.get(lid)!;
        entry.conversions += 1;
        if (cnv.status === 'approved') {
          entry.approvedConversions += 1;
          entry.approvedRevenue += cnv.payout;
        } else if (cnv.status === 'pending') {
          entry.pendingRevenue += cnv.payout;
        }
      });

      const links = Array.from(linkMap.values()).sort(
        (a, b) => b.approvedRevenue - a.approvedRevenue || b.clicks - a.clicks
      );

      return {
        user: u,
        totalClicks: uClicks.length,
        uniqueClicks: uClicks.filter((c) => c.isUnique).length,
        todayClicks,
        todayEarnings,
        totalConversions: uConversions.length,
        approvedConversions: uApprovedConvs.length,
        pendingConversions: uPendingConvs.length,
        approvedRevenue: approvedRev,
        pendingRevenue: pendingRev,
        links,
      };
    });
  }, [users, clicks, conversions, offers, smartlinks]);

  const filteredAccountBreakdown = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return perAccountBreakdown
      .filter((row) => {
        if (accountRoleFilter !== 'all' && row.user.role !== accountRoleFilter) return false;
        if (!q) return true;
        return (
          row.user.name.toLowerCase().includes(q) ||
          row.user.email.toLowerCase().includes(q) ||
          (row.user.accountNumber !== undefined && `#${row.user.accountNumber}`.toLowerCase().includes(q)) ||
          row.user.id.toLowerCase().includes(q) ||
          row.links.some((l) => l.linkName.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.approvedRevenue - a.approvedRevenue || b.totalClicks - a.totalClicks);
  }, [perAccountBreakdown, accountRoleFilter, accountSearch]);

  // Commission settings & stats
  const [commissionRate, setCommissionRate] = useState<number>(() => getAdminCommissionRate());
  const [commissionNotice, setCommissionNotice] = useState<string | null>(null);
  const [commissionStats, setCommissionStats] = useState(() => getAdminCommissionStats());
  const [invoiceUserId, setInvoiceUserId] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState(0);
  const [invoicePeriod, setInvoicePeriod] = useState(getAsiaDhakaCurrentDateString().substring(0, 7)); // YYYY-MM

  const handleUpdateCommissionRate = (newRate: number) => {
    const updated = updateAdminCommissionRate(newRate, currentUser);
    setCommissionRate(updated);
    setCommissionStats(getAdminCommissionStats());
    setCommissionNotice(`অ্যাডমিন কমিশন রেট সফলভাবে ${updated}% এ পরিবর্তন ও সেভ করা হয়েছে!`);
    setTimeout(() => setCommissionNotice(null), 3500);
  };

  // Managers census breakdown (কত জন ম‍্যানেজার আছে, কত জন আকটিভ, পেন্ডিং, সাসপেন্ড)
  const managers = users.filter((u) => u.role === 'manager');
  const totalManagersCount = managers.length;
  const activeManagersCount = managers.filter((m) => m.status === 'active').length;
  const pendingManagersCount = managers.filter((m) => m.status === 'pending').length;
  const suspendedManagersCount = managers.filter((m) => m.status === 'suspended').length;

  // Publishers / Users census breakdown (কত জন উজার আছে, কত জন আকটিভ, পেন্ডিং, সাসপেন্ড)
  const publishers = users.filter((u) => u.role === 'publisher');
  const totalPublishersCount = publishers.length;
  const activePublishersCount = publishers.filter((p) => p.status === 'active').length;
  const pendingPublishersCount = publishers.filter((p) => p.status === 'pending').length;
  const suspendedPublishersCount = publishers.filter((p) => p.status === 'suspended').length;

  // Platform total accounts overview
  const totalAccountsCount = totalManagersCount + totalPublishersCount;
  const totalActiveAccounts = activeManagersCount + activePublishersCount;
  const totalPendingAccounts = pendingManagersCount + pendingPublishersCount;
  const totalSuspendedAccounts = suspendedManagersCount + suspendedPublishersCount;

  const pendingUsersCount = users.filter((u) => u.status === 'pending').length;
  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending').length;
  const totalPublishers = totalPublishersCount;

  // Network EPC calculation (zero-safe)
  const networkEPC = totalClicksCount > 0 ? (totalRevenue / totalClicksCount).toFixed(3) : '0.000';
  const networkCR = totalClicksCount > 0 ? ((totalApprovedConversions / totalClicksCount) * 100).toFixed(2) : '0.00';

  // Assigned team real metrics
  const assignedPublishersList = publishers.filter((p) => Boolean(p.assignedManagerId));
  const assignedPublisherIdSet = new Set(assignedPublishersList.map((p) => p.id));
  const teamConversionsList = conversions.filter((c) => assignedPublisherIdSet.has(c.publisherId));
  const teamApprovedRevenue = teamConversionsList
    .filter((c) => c.status === 'approved')
    .reduce((sum, c) => sum + c.payout, 0);
  const estimatedManagerCommission = teamApprovedRevenue * 0.05;

  // 7-day trend data using real clicks & conversions only
  const trendData = useMemo(() => {
    const labels = [
      '6 Days Ago',
      '5 Days',
      '4 Days',
      '3 Days',
      '2 Days',
      'Today (Dhaka)',
    ];

    const today = new Date();

    const daysData = labels.map((label, idx) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (5 - idx));
      const dateStr = d.toISOString().split('T')[0];

      const dayClicks = clicks.filter((c) => c.timestamp && c.timestamp.startsWith(dateStr)).length;
      const dayConversions = conversions.filter(
        (c) => c.timestamp && c.timestamp.startsWith(dateStr) && c.status === 'approved'
      );
      const dayRevenue = Number(dayConversions.reduce((sum, c) => sum + c.payout, 0).toFixed(2));

      return {
        label,
        dayIndex: idx,
        dateStr,
        clicks: dayClicks,
        conversions: dayConversions.length,
        revenue: dayRevenue,
        x: 0,
        y: 0,
      };
    });

    return daysData;
  }, [clicks, conversions]);

  // SVG Chart Dimensions & Smooth Bezier Curve Path
  const svgWidth = 1000;
  const svgHeight = 220;
  const paddingX = 40;
  const paddingTop = 25;
  const paddingBottom = 40;
  const innerWidth = svgWidth - paddingX * 2;
  const innerHeight = svgHeight - paddingTop - paddingBottom;

  const pointsWithCoords: TrendDayPoint[] = useMemo(() => {
    const values = trendData.map((d) => {
      if (activeMetric === 'revenue') return d.revenue;
      if (activeMetric === 'conversions') return d.conversions;
      return d.clicks;
    });

    const rawMax = Math.max(...values, 0);
    if (rawMax === 0) {
      return trendData.map((pt, idx) => ({
        ...pt,
        x: paddingX + (idx / (trendData.length - 1)) * innerWidth,
        y: paddingTop + innerHeight,
      }));
    }

    const minVal = 0;
    const maxVal = rawMax * 1.15;
    const range = maxVal - minVal || 1;

    return trendData.map((pt, idx) => {
      const val = values[idx];
      const x = paddingX + (idx / (trendData.length - 1)) * innerWidth;
      const normalized = (val - minVal) / range;
      const y = paddingTop + innerHeight - normalized * innerHeight;
      return { ...pt, x, y };
    });
  }, [trendData, activeMetric, innerWidth, innerHeight]);

  // Construct smooth cubic Bezier path
  const { strokePath, areaPath } = useMemo(() => {
    if (pointsWithCoords.length === 0) return { strokePath: '', areaPath: '' };

    let sPath = `M ${pointsWithCoords[0].x} ${pointsWithCoords[0].y}`;

    for (let i = 0; i < pointsWithCoords.length - 1; i++) {
      const p0 = pointsWithCoords[i];
      const p1 = pointsWithCoords[i + 1];
      const cp1x = p0.x + (p1.x - p0.x) * 0.5;
      const cp1y = p0.y;
      const cp2x = p0.x + (p1.x - p0.x) * 0.5;
      const cp2y = p1.y;
      sPath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
    }

    const firstPt = pointsWithCoords[0];
    const lastPt = pointsWithCoords[pointsWithCoords.length - 1];
    const baseY = svgHeight - paddingBottom + 10;
    const aPath = `${sPath} L ${lastPt.x} ${baseY} L ${firstPt.x} ${baseY} Z`;

    return { strokePath: sPath, areaPath: aPath };
  }, [pointsWithCoords, svgHeight, paddingBottom]);

  const handleApprove = (convId: string) => {
    updateConversionStatus(convId, 'approved', currentUser, 'Approved via Admin Dashboard Queue');
    setConversions(getAllConversions());
  };

  const handleReject = (convId: string) => {
    updateConversionStatus(convId, 'rejected', currentUser, 'Rejected via Admin Dashboard Queue');
    setConversions(getAllConversions());
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* Website Update / Maintenance Mode Control (Admin Quick Toggle) */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border text-xs shadow-sm transition-colors ${
          settings.maintenanceMode
            ? 'bg-rose-950/40 border-rose-500/50 text-rose-100'
            : 'bg-slate-900/90 border-emerald-500/30 text-slate-200'
        }`}
      >
        <div className="flex items-start sm:items-center space-x-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              settings.maintenanceMode
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <span className="font-bold text-white text-xs">
                ওয়েবসাইট আপডেট মোড কন্ট্রোল (Manager &amp; User Access)
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  settings.maintenanceMode
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                }`}
              >
                {settings.maintenanceMode ? 'আপডেট চলছে (লকড)' : 'সব ড্যাশবোর্ড ওপেন'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              টিক চিহ্ন দিলে ম্যানেজার ও ইউজারদের একাউন্টে আপডেট চলার নোটিশ দেখাবে; টিক চিহ্ন তুলে দিলে সাথে সাথে ড্যাশবোর্ড ওপেন হবে।
            </p>
          </div>
        </div>
        <label className="flex items-center space-x-2.5 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-indigo-500/50 cursor-pointer shrink-0 select-none transition-colors">
          <input
            type="checkbox"
            checked={Boolean(settings.maintenanceMode)}
            onChange={(e) => {
              const updated = updatePlatformSettings({ maintenanceMode: e.target.checked }, currentUser);
              setSettings(updated);
            }}
            className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
          />
          <span className="font-bold text-xs text-white">
            {settings.maintenanceMode ? 'আপডেট চালু আছে ✓' : 'ওয়েবসাইট আপডেট চালু করুন'}
          </span>
        </label>
      </div>

      {/* Notice Banner */}
      {settings.systemNotice && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-xs text-indigo-200 shadow-sm">
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="font-medium">{settings.systemNotice}</span>
          </div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            System Notice
          </span>
        </div>
      )}

      {/* Admin Direct Referral Code & Link Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-xl bg-slate-900/90 border border-rose-500/30 text-xs shadow-sm">
        <div className="flex items-center space-x-2.5 min-w-0">
          <span className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 font-mono font-bold text-[11px] shrink-0">
            Code: {adminRefCode}
          </span>
          <div className="min-w-0">
            <span className="font-bold text-white block text-xs">অ্যাডমিন রেফারেল কোড ও লিংক (Admin Direct Control)</span>
            <span className="text-[11px] text-slate-400 truncate block font-mono">{adminRefLink}</span>
          </div>
        </div>
        <button
          onClick={() => {
            navigator.clipboard.writeText(adminRefLink);
            setCopiedAdminRef(true);
            setTimeout(() => setCopiedAdminRef(false), 2000);
          }}
          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center space-x-1.5 transition shrink-0 self-start sm:self-center"
        >
          {copiedAdminRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedAdminRef ? 'লিংক কপি হয়েছে' : 'রেফার লিংক কপি করুন'}</span>
        </button>
      </div>

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Approved Rev</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-black text-white tracking-tight font-mono">
              ${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <p className="text-[10px] text-emerald-400 mt-1 flex items-center">
              <TrendingUp className="w-3 h-3 mr-1" />
              Network Net Earnings
            </p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Pending Review</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-black text-amber-300 tracking-tight font-mono">
              ${pendingRevenue.toFixed(2)}
            </span>
            <p className="text-[10px] text-amber-400 mt-1">
              {totalPendingConversions} conversions queued
            </p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Network EPC / CR</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-black text-indigo-300 tracking-tight font-mono">
              ${networkEPC}
            </span>
            <p className="text-[10px] text-indigo-400 mt-1">
              CR: <span className="font-semibold">{networkCR}%</span> ({totalApprovedConversions} cvs)
            </p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Action Items</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2.5">
            <span className="text-2xl font-black text-white font-mono">
              {pendingUsersCount + pendingPaymentsCount}
            </span>
            <p className="text-[10px] text-slate-400 mt-1">
              {pendingUsersCount} users, {pendingPaymentsCount} payouts
            </p>
          </div>
        </div>
      </div>

      {/* MANAGERS & USERS ACCOUNT STATUS BREAKDOWN (ম্যানেজার ও ইউজার অ্যাকাউন্ট পরিসংখ্যান) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-slate-800 gap-2">
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Network Account Census &amp; Status Breakdown (অ্যাকাউন্ট পরিসংখ্যান)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Total Registered Accounts:</span>
            <span className="font-mono font-black text-white px-2 py-0.5 rounded-lg bg-indigo-950/60 border border-indigo-500/30">
              {totalAccountsCount} Total
            </span>
            <span className="text-emerald-400 font-mono font-bold">({totalActiveAccounts} Active)</span>
            <span className="text-amber-400 font-mono font-bold">({totalPendingAccounts} Pending)</span>
            <span className="text-rose-400 font-mono font-bold">({totalSuspendedAccounts} Suspended)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Managers Card */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-purple-500/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <Briefcase className="w-4 h-4 text-purple-400" />
                  <span className="font-bold text-white text-xs">Affiliate Managers (ম্যানেজার)</span>
                </div>
                <span className="text-xs font-mono font-black px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  {totalManagersCount} Managers
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30">
                  <span className="text-[10px] text-emerald-300 font-semibold flex items-center justify-center">
                    <UserCheck className="w-3 h-3 mr-1" /> Active (সক্রিয়)
                  </span>
                  <p className="text-lg font-black font-mono text-emerald-400 mt-0.5">{activeManagersCount}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-500/30">
                  <span className="text-[10px] text-amber-300 font-semibold flex items-center justify-center">
                    <Clock className="w-3 h-3 mr-1" /> Pending (পেন্ডিং)
                  </span>
                  <p className="text-lg font-black font-mono text-amber-300 mt-0.5">{pendingManagersCount}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/30">
                  <span className="text-[10px] text-rose-300 font-semibold flex items-center justify-center">
                    <UserX className="w-3 h-3 mr-1" /> Suspended (সাসপেন্ড)
                  </span>
                  <p className="text-lg font-black font-mono text-rose-400 mt-0.5">{suspendedManagersCount}</p>
                </div>
              </div>
            </div>
            <div className="mt-3.5 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Team oversight &amp; assigned publishers</span>
              <button
                onClick={() => onNavigate('managers')}
                className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center space-x-1 transition-colors"
              >
                <span>Manage Managers</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Publishers / Users Card */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-indigo-500/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-indigo-400" />
                  <span className="font-bold text-white text-xs">Publishers &amp; Users (উজার)</span>
                </div>
                <span className="text-xs font-mono font-black px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {totalPublishersCount} Publishers
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30">
                  <span className="text-[10px] text-emerald-300 font-semibold flex items-center justify-center">
                    <UserCheck className="w-3 h-3 mr-1" /> Active (সক্রিয়)
                  </span>
                  <p className="text-lg font-black font-mono text-emerald-400 mt-0.5">{activePublishersCount}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-500/30">
                  <span className="text-[10px] text-amber-300 font-semibold flex items-center justify-center">
                    <Clock className="w-3 h-3 mr-1" /> Pending (পেন্ডিং)
                  </span>
                  <p className="text-lg font-black font-mono text-amber-300 mt-0.5">{pendingPublishersCount}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/30">
                  <span className="text-[10px] text-rose-300 font-semibold flex items-center justify-center">
                    <UserX className="w-3 h-3 mr-1" /> Suspended (সাসপেন্ড)
                  </span>
                  <p className="text-lg font-black font-mono text-rose-400 mt-0.5">{suspendedPublishersCount}</p>
                </div>
              </div>
            </div>
            <div className="mt-3.5 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Media buyers &amp; web affiliates</span>
              <button
                onClick={() => onNavigate('users')}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1 transition-colors"
              >
                <span>Manage Users</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* STRICTLY ISOLATED ADMIN OWN PERSONAL PERFORMANCE (অ্যাডমিনের নিজের অ্যাকাউন্টের হিসাব) */}
      <div className="p-4 rounded-2xl bg-slate-900/95 border border-rose-500/30 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-rose-400" />
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              My Own Admin Account Performance (আমার নিজস্ব কাজের হিসাব)
            </h3>
          </div>
          <div className="flex items-center space-x-2 text-[11px] font-mono">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
              EPC: ${adminOwnEPC}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
              Pending: ${adminOwnPendingRev.toFixed(2)} ({adminOwnPendingCount})
            </span>
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          শুধুমাত্র অ্যাডমিনের নিজের ট্র্যাকিং লিংক থেকে আসা ক্লিক, কনভার্সন ও আয়। ম্যানেজার বা ইউজারের কোনো ক্লিক/ইনকাম এখানে যোগ হবে না।
        </p>
        <KeyMetricsGrid
          totalClicks={adminOwnClicksCount}
          uniqueClicks={adminOwnUniqueClicksCount}
          conversions={adminOwnConversionsCount}
          conversionRate={adminOwnCR}
          approvedPayout={adminOwnApprovedRev}
          title="Admin Personal Link Metrics"
          subtitle={`Strictly isolated to ${currentUser.name} (#${currentUser.accountNumber ?? '100'})`}
        />
      </div>

      {/* Realtime Network Performance KPIs (Total Clicks, Unique Clicks, Conversions, Conversion Rate, Approved Payout) */}
      <KeyMetricsGrid
        totalClicks={totalClicksCount}
        uniqueClicks={uniqueClicksCount}
        conversions={totalConversionsCount}
        conversionRate={networkCR}
        approvedPayout={totalRevenue}
        title="Network Core Performance (All Accounts Control)"
        subtitle="Combined platform overview across Admin, all Managers, and all Publishers"
      />

      {/* PER-ACCOUNT & PER-LINK INCOME BREAKDOWN ("কে কোন লিংক নিয়ে কত ডলার ইনকাম করলো") */}
      <div className="bg-slate-900/95 border border-indigo-500/30 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <Link2 className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Per-Account &amp; Per-Link Earnings Breakdown (কে কোন লিংক নিয়ে কত ডলার ইনকাম করলো)
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              প্রতিটি অ্যাকাউন্টের (অ্যাডমিন, ম্যানেজার ও ইউজার) নিজস্ব ক্লিক, আজকের কাজ এবং কোন অফার/স্মার্টলিংক থেকে কত ডলার আয় হয়েছে তা আলাদাভাবে দেখুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="নাম, ইমেইল বা লিংকের নাম খুঁজুন..."
                className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 w-52"
              />
            </div>
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-[11px]">
              {(
                [
                  { id: 'all', label: 'সবাই' },
                  { id: 'super_admin', label: 'Admin' },
                  { id: 'manager', label: 'Managers' },
                  { id: 'publisher', label: 'Users' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAccountRoleFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    accountRoleFilter === tab.id
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/90 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Account &amp; Role</th>
                <th className="py-2.5 px-3 text-center">Today (Dhaka)</th>
                <th className="py-2.5 px-3 text-center">Total Clicks</th>
                <th className="py-2.5 px-3 text-center">Conversions</th>
                <th className="py-2.5 px-3 text-right">Approved Earned</th>
                <th className="py-2.5 px-3">Per-Link Breakdown (কোন লিংকে কত $)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredAccountBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    কোনো অ্যাকাউন্ট পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredAccountBreakdown.map((row) => (
                  <tr key={row.user.id} className="hover:bg-slate-950/60 transition-colors align-top">
                    <td className="py-3 px-3 min-w-[180px]">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-white truncate">{row.user.name}</span>
                        {row.user.accountNumber !== undefined && (
                          <span className="text-[10px] font-mono text-slate-400">#{row.user.accountNumber}</span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 block truncate">{row.user.email}</span>
                      <div className="flex items-center space-x-1.5 mt-1">
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded border uppercase ${
                            row.user.role === 'super_admin'
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              : row.user.role === 'manager'
                              ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                              : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                          }`}
                        >
                          {row.user.role === 'super_admin'
                            ? 'Admin'
                            : row.user.role === 'manager'
                            ? 'Manager'
                            : 'User'}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          Bal: ${(row.user.balance?.available ?? 0).toFixed(2)}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span className="font-mono font-bold text-indigo-300 block">
                        {row.todayClicks} Clicks
                      </span>
                      <span className="font-mono text-[11px] font-bold text-emerald-400">
                        ${row.todayEarnings.toFixed(2)}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center font-mono whitespace-nowrap">
                      <span className="font-bold text-white block">{row.totalClicks}</span>
                      <span className="text-[10px] text-slate-400">{row.uniqueClicks} uniq</span>
                    </td>

                    <td className="py-3 px-3 text-center font-mono whitespace-nowrap">
                      <span className="font-bold text-emerald-400">{row.approvedConversions} Appr</span>
                      <span className="text-[10px] text-amber-300 block">
                        {row.pendingConversions} Pend
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                      <span className="text-sm font-black text-emerald-400 block">
                        ${row.approvedRevenue.toFixed(2)}
                      </span>
                      {row.pendingRevenue > 0 && (
                        <span className="text-[10px] text-amber-300">
                          +${row.pendingRevenue.toFixed(2)} pend
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 min-w-[260px]">
                      {row.links.length === 0 ? (
                        <span className="text-[11px] text-slate-500 italic">No link traffic yet</span>
                      ) : (
                        <div className="space-y-1.5">
                          {row.links.map((lnk) => (
                            <div
                              key={lnk.linkId}
                              className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-800/80 text-[11px]"
                            >
                              <div className="flex items-center space-x-1.5 min-w-0">
                                <span
                                  className={`px-1 py-0.2 rounded text-[9px] font-bold uppercase shrink-0 ${
                                    lnk.linkType === 'smartlink'
                                      ? 'bg-purple-500/20 text-purple-300'
                                      : 'bg-indigo-500/20 text-indigo-300'
                                  }`}
                                >
                                  {lnk.linkType === 'smartlink' ? 'SL' : 'OFFER'}
                                </span>
                                <span className="font-semibold text-slate-200 truncate max-w-[150px]" title={lnk.linkName}>
                                  {lnk.linkName}
                                </span>
                              </div>
                              <div className="font-mono shrink-0 flex items-center space-x-2">
                                <span className="text-slate-400">
                                  {lnk.clicks}c / {lnk.approvedConversions}v
                                </span>
                                <span className="font-bold text-emerald-400">
                                  ${lnk.approvedRevenue.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assigned Publishers, Team Revenue, Team Conversions, Manager Commission (5%) — Real dynamic values */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">Assigned Publishers</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-white">
              {assignedPublishersList.length}
            </span>
            <p className="text-[11px] text-purple-300 mt-0.5 font-medium">Under direct management</p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">Team Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-emerald-300 font-mono">
              ${teamApprovedRevenue.toFixed(2)}
            </span>
            <p className="text-[11px] text-emerald-400 mt-0.5 font-medium">Approved team payouts</p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">Team Conversions</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-indigo-300">
              {teamConversionsList.length}
            </span>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Total registered leads</p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-slate-300">Manager Commission (5%)</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-amber-300 font-mono">
              ${estimatedManagerCommission.toFixed(2)}
            </span>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Estimated override</p>
          </div>
        </div>
      </div>

      {/* ADMIN WITHDRAWAL COMMISSION SYSTEM (অ্যাডমিন উইথড্রয়াল কমিশন ৫% এবং নিয়ন্ত্রণ অপশন) */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-950/30 border border-emerald-500/30 rounded-2xl p-5 shadow-2xl space-y-4">
        {/* Header & Live Rate Configurator */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-slate-800 gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <Coins className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Admin Withdrawal Commission System (অ্যাডমিন উইথড্রয়াল কমিশন)
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {commissionRate}% RATE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              ম্যানেজার বা ইউজার অ্যাকাউন্ট থেকে পেমেন্ট withdrawal করলে প্রতিটা একাউন্ট থেকে অ্যাডমিন {commissionRate}% কমিশন পাবে। আপনি চাইলে কমিশন বাড়াতে বা কমাতে পারেন।
            </p>
          </div>

          {/* Commission Rate Adjuster Controls */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-950/90 p-2.5 rounded-xl border border-slate-800 self-start lg:self-auto">
            <span className="text-[11px] font-semibold text-slate-300 mr-1 flex items-center">
              <Percent className="w-3 h-3 text-emerald-400 mr-1" />
              কমিশন রেট:
            </span>

            {/* Quick minus button */}
            <button
              type="button"
              onClick={() => handleUpdateCommissionRate(Math.max(0, commissionRate - 0.5))}
              title="Decrease 0.5%"
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold transition-colors"
            >
              -0.5%
            </button>

            {/* Number Input */}
            <div className="flex items-center space-x-1">
              <input
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={commissionRate}
                onChange={(e) => setCommissionRate(parseFloat(e.target.value) || 0)}
                className="w-16 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-center text-xs font-mono font-black text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
              <span className="text-xs text-slate-400 font-bold">%</span>
            </div>

            {/* Quick plus button */}
            <button
              type="button"
              onClick={() => handleUpdateCommissionRate(Math.min(50, commissionRate + 0.5))}
              title="Increase 0.5%"
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold transition-colors"
            >
              +0.5%
            </button>

            {/* Preset Pills */}
            <div className="hidden sm:flex items-center space-x-1 pl-1 border-l border-slate-800">
              {[3, 5, 8, 10].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleUpdateCommissionRate(preset)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold transition-all ${
                    commissionRate === preset
                      ? 'bg-emerald-600 text-white shadow'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>

            {/* Save Button */}
            <button
              type="button"
              onClick={() => handleUpdateCommissionRate(commissionRate)}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center space-x-1 transition-all shadow-md shadow-emerald-600/30"
            >
              <Save className="w-3.5 h-3.5" />
              <span>সেভ করুন</span>
            </button>
          </div>
        </div>

        {/* Notice Banner when updated */}
        {commissionNotice && (
          <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-center space-x-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{commissionNotice}</span>
          </div>
        )}

        {/* 4 Financial Commission Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1: Total Admin Commission Earned */}
          <div className="bg-slate-950/80 border border-emerald-500/40 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Total Commission Earned</span>
              <Coins className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight">
                ${commissionStats.totalEarnedCommission.toFixed(2)}
              </span>
              <p className="text-[10px] text-emerald-300/80 mt-1 flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" />
                Disbursed payouts fee ({commissionStats.paidWithdrawalsCount} paid)
              </p>
            </div>
          </div>

          {/* 2: Pending Commission Queued */}
          <div className="bg-slate-950/80 border border-amber-500/30 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Pending Commission Queue</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-black text-amber-300 font-mono tracking-tight">
                ${commissionStats.pendingCommission.toFixed(2)}
              </span>
              <p className="text-[10px] text-amber-400/80 mt-1">
                In {commissionStats.pendingWithdrawalsCount} queued withdrawal requests
              </p>
            </div>
          </div>

          {/* 3: Total Gross Withdrawals */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Gross Withdrawals</span>
              <DollarSign className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-black text-white font-mono tracking-tight">
                ${commissionStats.totalGrossWithdrawals.toFixed(2)}
              </span>
              <p className="text-[10px] text-slate-400 mt-1">
                Total requested by Users &amp; Managers
              </p>
            </div>
          </div>

          {/* 4: Net Paid to Users/Managers */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Net Paid to Users/Managers</span>
              <CreditCard className="w-4 h-4 text-purple-400" />
            </div>
            <div className="mt-2">
              <span className="text-2xl font-black text-purple-300 font-mono tracking-tight">
                ${commissionStats.totalNetPaidOut.toFixed(2)}
              </span>
              <p className="text-[10px] text-slate-400 mt-1">
                Net transferred (after {commissionRate}% commission)
              </p>
            </div>
          </div>
        </div>

        {/* Recent Withdrawal Commission Ledger & Breakdown Table */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl overflow-hidden mt-3">
          <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Receipt className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-slate-200">
                Withdrawal Commission Breakdown Log (উইথড্রয়াল কমিশন বিবরণী)
              </span>
            </div>
            <button
              onClick={() => onNavigate('payments')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1"
            >
              <span>View Full Payments &amp; Ledger</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-3">Account / User</th>
                  <th className="py-2.5 px-3">Gross Requested</th>
                  <th className="py-2.5 px-3 text-emerald-400 font-bold">Admin Commission ({commissionRate}%)</th>
                  <th className="py-2.5 px-3">Net Disbursed</th>
                  <th className="py-2.5 px-3">Gateway</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {payments.slice(0, 6).map((pay) => {
                  const fee = pay.fee ?? Number(((pay.amount * commissionRate) / 100).toFixed(2));
                  const net = pay.netAmount ?? Number((pay.amount - fee).toFixed(2));
                  const bdtRate = pay.bdtExchangeRate || settings.bdtExchangeRate || 122.5;
                  const bdt = pay.bdtAmount ?? Number((net * bdtRate).toFixed(2));
                  const isManager = pay.publisherName.toLowerCase().includes('manager') || pay.publisherId.includes('mgr') || pay.userRole === 'manager';

                  return (
                    <tr key={pay.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2">
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase border ${
                            isManager
                              ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                              : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                          }`}>
                            {isManager ? 'Manager' : 'User'}
                          </span>
                          <span className="font-semibold text-slate-200 truncate">{pay.publisherName}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 block mt-0.5">{pay.id}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-white text-xs">
                        ${pay.amount.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-extrabold text-emerald-400 text-xs">
                        +${fee.toFixed(2)} USD
                        <span className="text-[10px] font-normal text-emerald-500 block">
                          ({pay.adminCommissionRate ?? commissionRate}% fee)
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs">
                        <span className="font-bold text-slate-200">${net.toFixed(2)}</span>
                        <span className="text-[10px] text-emerald-400 block font-normal">
                          ≈ ৳{bdt.toLocaleString()} BDT
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          pay.paymentMethod === 'bKash'
                            ? 'bg-pink-950/60 text-pink-300 border-pink-500/40'
                            : pay.paymentMethod === 'Nagad'
                            ? 'bg-orange-950/60 text-orange-300 border-orange-500/40'
                            : pay.paymentMethod === 'Rocket'
                            ? 'bg-purple-950/60 text-purple-300 border-purple-500/40'
                            : pay.paymentMethod === 'Bangladeshi Bank'
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                          {pay.paymentMethod}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                          pay.status === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : pay.status === 'approved'
                            ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                            : pay.status === 'pending'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        }`}>
                          {pay.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => onNavigate('payments')}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white text-xs font-semibold transition-all inline-flex items-center space-x-1"
                        >
                          <span>{pay.status === 'pending' ? 'Pay Now' : 'Details'}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* PERFORMANCE TREND (LAST 7 DAYS) — Exactly matching Screenshot_4.png */}
      <div className="relative overflow-hidden bg-slate-900/95 border border-slate-800 rounded-2xl p-5 shadow-2xl transition-all">
        {/* Header Block from Screenshot */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-slate-800/80 gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-black text-white tracking-wider uppercase">
                PERFORMANCE TREND (LAST 7 DAYS)
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                LIVE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 tracking-wide">
              Clicks, Conversions &amp; Earnings Progression
            </p>
          </div>

          {/* Right Action: Detailed Analytics Link */}
          <div className="flex items-center space-x-3">
            {/* Metric Selector Pills */}
            <div className="hidden md:flex items-center space-x-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs">
              <button
                onClick={() => setActiveMetric('revenue')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeMetric === 'revenue'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Earnings ($)
              </button>
              <button
                onClick={() => setActiveMetric('conversions')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeMetric === 'conversions'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Conversions
              </button>
              <button
                onClick={() => setActiveMetric('clicks')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeMetric === 'clicks'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Clicks
              </button>
            </div>

            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center space-x-1 group"
            >
              <span>Detailed Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

        {/* Chart Viewport */}
        <div className="relative mt-4 w-full select-none">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-44 sm:h-56 md:h-64 overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              {/* Glowing Purple-Blue Gradient Fill */}
              <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" stopOpacity="0.45" />
                <stop offset="40%" stopColor="#a855f7" stopOpacity="0.25" />
                <stop offset="85%" stopColor="#6366f1" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#0b0f19" stopOpacity="0.0" />
              </linearGradient>

              {/* Glowing Line Gradient */}
              <linearGradient id="chartLineGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="40%" stopColor="#818cf8" />
                <stop offset="80%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#c084fc" />
              </linearGradient>

              {/* Filter for subtle line glow */}
              <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Horizontal Dashed Grid Lines matching Screenshot */}
            <line
              x1="20"
              y1="40"
              x2="980"
              y2="40"
              stroke="#1e293b"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <line
              x1="20"
              y1="90"
              x2="980"
              y2="90"
              stroke="#1e293b"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <line
              x1="20"
              y1="140"
              x2="980"
              y2="140"
              stroke="#1e293b"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <line
              x1="20"
              y1="185"
              x2="980"
              y2="185"
              stroke="#1e293b"
              strokeDasharray="4 4"
              strokeWidth="1"
            />

            {/* Area Under Curve */}
            {areaPath && (
              <path
                d={areaPath}
                fill="url(#chartAreaGradient)"
                className="transition-all duration-500 ease-out"
              />
            )}

            {/* Glowing Main Curve Line */}
            {strokePath && (
              <path
                d={strokePath}
                fill="none"
                stroke="url(#chartLineGradient)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#lineGlow)"
                className="transition-all duration-500 ease-out"
              />
            )}

            {/* Interactive Points on Curve */}
            {pointsWithCoords.map((pt) => {
              const isHovered = hoveredPoint?.label === pt.label;
              return (
                <g key={pt.label} className="cursor-pointer">
                  {/* Subtle vertical indicator on hover */}
                  {isHovered && (
                    <line
                      x1={pt.x}
                      y1={pt.y}
                      x2={pt.x}
                      y2={svgHeight - paddingBottom + 10}
                      stroke="#818cf8"
                      strokeDasharray="2 2"
                      strokeWidth="1.5"
                    />
                  )}
                  {/* Outer glow ring */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 8 : 4.5}
                    fill="#0b0f19"
                    stroke="#c084fc"
                    strokeWidth={isHovered ? 3 : 2}
                    className="transition-all duration-200"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                  {isHovered && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={3}
                      fill="#ffffff"
                    />
                  )}
                  {/* Invisible larger hover hit area */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={24}
                    fill="transparent"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                </g>
              );
            })}
          </svg>

          {/* Floating Tooltip when hovering over any point */}
          {hoveredPoint && (
            <div
              className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full bg-slate-950/95 border border-indigo-500/40 rounded-xl px-3 py-2 shadow-2xl backdrop-blur-md text-xs transition-all duration-150"
              style={{
                left: `${(hoveredPoint.x / svgWidth) * 100}%`,
                top: `${(hoveredPoint.y / svgHeight) * 100}%`,
                marginTop: '-12px',
              }}
            >
              <div className="flex items-center space-x-1.5 pb-1 border-b border-slate-800 text-[10px] font-mono text-indigo-300">
                <Calendar className="w-3 h-3 text-indigo-400" />
                <span>{hoveredPoint.label}</span>
                <span>•</span>
                <span>{hoveredPoint.dateStr}</span>
              </div>
              <div className="mt-1.5 space-y-0.5 font-mono text-[11px]">
                <div className="flex justify-between space-x-4 text-emerald-400 font-bold">
                  <span>Revenue:</span>
                  <span>${hoveredPoint.revenue.toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between space-x-4 text-slate-300">
                  <span>Conversions:</span>
                  <span>{hoveredPoint.conversions}</span>
                </div>
                <div className="flex justify-between space-x-4 text-indigo-300">
                  <span>Clicks:</span>
                  <span>{hoveredPoint.clicks}</span>
                </div>
              </div>
            </div>
          )}

          {/* X-Axis Labels Row — Exact layout from Screenshot_4.png */}
          <div className="flex items-center justify-between pt-1 px-1 text-[11px] font-mono text-slate-400 tracking-wider">
            {pointsWithCoords.map((pt, i) => (
              <button
                key={pt.label}
                onClick={() => setHoveredPoint(pt)}
                className={`transition-colors text-center ${
                  hoveredPoint?.label === pt.label
                    ? 'text-indigo-300 font-bold'
                    : i === pointsWithCoords.length - 1
                    ? 'text-indigo-400 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {pt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Two Column Grid: Pending Conversions to Review + Top Offers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Conversions Awaiting Review Queue */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <CheckSquare className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Conversions Awaiting Review ({totalPendingConversions})
                </h4>
              </div>
              <button
                onClick={() => onNavigate('conversions')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                View All
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-800/60">
              {conversions.filter((c) => c.status === 'pending').length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No pending conversions in queue. All clean!
                </div>
              ) : (
                conversions
                  .filter((c) => c.status === 'pending')
                  .slice(0, 4)
                  .map((conv) => (
                    <div key={conv.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="min-w-0 pr-3">
                        <p className="font-semibold text-slate-200 truncate">{conv.offerName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {conv.publisherName} • {conv.country} • {conv.txid}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 shrink-0">
                        <span className="font-bold text-amber-300 font-mono text-xs">
                          ${conv.payout.toFixed(2)}
                        </span>
                        <button
                          onClick={() => handleApprove(conv.id)}
                          title="Instant Approve"
                          className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleReject(conv.id)}
                          title="Reject Conversion"
                          className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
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
    </div>
  );
};
