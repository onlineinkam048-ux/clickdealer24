import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Filter,
  ArrowUpDown,
  Search,
  Globe,
  Layers,
  Users,
  Smartphone,
  Share2,
  DollarSign,
  Activity,
  FileSpreadsheet,
  Clock
} from 'lucide-react';
import { User, TrackingClick, Conversion, Offer } from '../types';
import {
  getAllClicks,
  getAllConversions,
  getAllOffers,
  getAllUsers,
  subscribeToStore,
} from '../lib/storage';

interface ReportsViewProps {
  currentUser: User;
}

type DatePreset =
  | 'Today'
  | 'Yesterday'
  | 'Last 7 Days'
  | 'Last 30 Days'
  | 'This Month'
  | 'Last Month'
  | 'Last 3 Months'
  | 'Custom';

type GroupBy = 'Date' | 'Country' | 'Offer' | 'Publisher' | 'Manager' | 'Device' | 'Traffic source';

interface DateRangeResult {
  start: Date;
  end: Date;
  formatted: string;
}

const computeDhakaDateRange = (
  preset: DatePreset,
  customStart: string,
  customEnd: string
): DateRangeResult => {
  const now = new Date();

  // Format current date in Asia/Dhaka timezone (UTC+6)
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [y, m, d] = formatter.format(now).split('-').map(Number);
  const currentYear = y;
  const currentMonth = m - 1; // 0-indexed
  const currentDay = d;

  const toDhakaStart = (yr: number, mo: number, dy: number) => {
    return new Date(Date.UTC(yr, mo, dy, 0, 0, 0, 0) - 6 * 3600 * 1000);
  };

  const toDhakaEnd = (yr: number, mo: number, dy: number) => {
    return new Date(Date.UTC(yr, mo, dy, 23, 59, 59, 999) - 6 * 3600 * 1000);
  };

  const formatDateStr = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  if (preset === 'Today') {
    const start = toDhakaStart(currentYear, currentMonth, currentDay);
    const end = toDhakaEnd(currentYear, currentMonth, currentDay);
    return {
      start,
      end,
      formatted: `Today (${formatDateStr(start)})`,
    };
  }

  if (preset === 'Yesterday') {
    const yesterdayDate = new Date(Date.UTC(currentYear, currentMonth, currentDay - 1));
    const start = toDhakaStart(
      yesterdayDate.getUTCFullYear(),
      yesterdayDate.getUTCMonth(),
      yesterdayDate.getUTCDate()
    );
    const end = toDhakaEnd(
      yesterdayDate.getUTCFullYear(),
      yesterdayDate.getUTCMonth(),
      yesterdayDate.getUTCDate()
    );
    return {
      start,
      end,
      formatted: `Yesterday (${formatDateStr(start)})`,
    };
  }

  if (preset === 'Last 7 Days') {
    const prev7 = new Date(Date.UTC(currentYear, currentMonth, currentDay - 6));
    const start = toDhakaStart(
      prev7.getUTCFullYear(),
      prev7.getUTCMonth(),
      prev7.getUTCDate()
    );
    const end = toDhakaEnd(currentYear, currentMonth, currentDay);
    return {
      start,
      end,
      formatted: `${formatDateStr(start)} – ${formatDateStr(end)}`,
    };
  }

  if (preset === 'Last 30 Days') {
    const prev30 = new Date(Date.UTC(currentYear, currentMonth, currentDay - 29));
    const start = toDhakaStart(
      prev30.getUTCFullYear(),
      prev30.getUTCMonth(),
      prev30.getUTCDate()
    );
    const end = toDhakaEnd(currentYear, currentMonth, currentDay);
    return {
      start,
      end,
      formatted: `${formatDateStr(start)} – ${formatDateStr(end)}`,
    };
  }

  if (preset === 'This Month') {
    const start = toDhakaStart(currentYear, currentMonth, 1);
    const end = toDhakaEnd(currentYear, currentMonth, currentDay);
    return {
      start,
      end,
      formatted: `${formatDateStr(start)} – ${formatDateStr(end)}`,
    };
  }

  if (preset === 'Last Month') {
    const firstOfLast = new Date(Date.UTC(currentYear, currentMonth - 1, 1));
    const lastOfLast = new Date(Date.UTC(currentYear, currentMonth, 0));
    const start = toDhakaStart(
      firstOfLast.getUTCFullYear(),
      firstOfLast.getUTCMonth(),
      1
    );
    const end = toDhakaEnd(
      lastOfLast.getUTCFullYear(),
      lastOfLast.getUTCMonth(),
      lastOfLast.getUTCDate()
    );
    return {
      start,
      end,
      formatted: `${formatDateStr(start)} – ${formatDateStr(end)}`,
    };
  }

  if (preset === 'Last 3 Months') {
    const start3M = new Date(Date.UTC(currentYear, currentMonth - 2, 1));
    const start = toDhakaStart(
      start3M.getUTCFullYear(),
      start3M.getUTCMonth(),
      1
    );
    const end = toDhakaEnd(currentYear, currentMonth, currentDay);
    return {
      start,
      end,
      formatted: `${formatDateStr(start)} – ${formatDateStr(end)}`,
    };
  }

  if (preset === 'Custom') {
    const sParts = customStart.split('-').map(Number);
    const eParts = customEnd.split('-').map(Number);
    const start =
      sParts.length === 3
        ? toDhakaStart(sParts[0], sParts[1] - 1, sParts[2])
        : toDhakaStart(currentYear, currentMonth, currentDay - 7);
    const end =
      eParts.length === 3
        ? toDhakaEnd(eParts[0], eParts[1] - 1, eParts[2])
        : toDhakaEnd(currentYear, currentMonth, currentDay);
    return {
      start,
      end,
      formatted: `${formatDateStr(start)} – ${formatDateStr(end)}`,
    };
  }

  const defaultStart = toDhakaStart(currentYear, currentMonth, currentDay - 6);
  const defaultEnd = toDhakaEnd(currentYear, currentMonth, currentDay);
  return {
    start: defaultStart,
    end: defaultEnd,
    formatted: `${formatDateStr(defaultStart)} – ${formatDateStr(defaultEnd)}`,
  };
};

export const ReportsView: React.FC<ReportsViewProps> = ({ currentUser }) => {
  const isSuperAdmin = currentUser.role === 'super_admin';
  const [clicks, setClicks] = useState<TrackingClick[]>(getAllClicks());
  const [conversions, setConversions] = useState<Conversion[]>(getAllConversions());
  const [allUsers, setAllUsers] = useState<User[]>(getAllUsers());
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('Last 7 Days');
  const [groupBy, setGroupBy] = useState<GroupBy>('Offer');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'clicks' | 'conversions' | 'totalRevenue' | 'epc'>('totalRevenue');
  const [sortAsc, setSortAsc] = useState(false);

  // Default custom date values formatted as YYYY-MM-DD
  const defaultToday = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const prev7Dhaka = new Date(Date.now() - 7 * 86400000);
  const default7DaysAgo = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(prev7Dhaka);

  const [customStartDate, setCustomStartDate] = useState(default7DaysAgo);
  const [customEndDate, setCustomEndDate] = useState(defaultToday);

  // Subscribe to storage changes for real-time reactivity
  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setClicks(getAllClicks());
      setConversions(getAllConversions());
      setAllUsers(getAllUsers());
    });
    return () => unsub();
  }, []);

  const reportDate = new Date().toISOString().split('T')[0];

  // Calculate active date boundaries
  const dateRange = useMemo(
    () => computeDhakaDateRange(datePreset, customStartDate, customEndDate),
    [datePreset, customStartDate, customEndDate]
  );

  // 1. Strict per-account isolation for clicks & conversions
  // Super Admin sees all (with optional account filter); Manager & Publisher ONLY see their own account!
  const roleBaseClicks = useMemo(() => {
    return clicks.filter((c) => {
      if (!isSuperAdmin) return c.publisherId === currentUser.id;
      if (accountFilter !== 'all') return c.publisherId === accountFilter;
      return true;
    });
  }, [clicks, currentUser, isSuperAdmin, accountFilter]);

  const roleBaseConversions = useMemo(() => {
    return conversions.filter((c) => {
      if (!isSuperAdmin) return c.publisherId === currentUser.id;
      if (accountFilter !== 'all') return c.publisherId === accountFilter;
      return true;
    });
  }, [conversions, currentUser, isSuperAdmin, accountFilter]);

  // 2. Filter by selected date range (Today, Yesterday, Last 7 Days, Last 30 Days, This Month, Last Month, Last 3 Months, Custom)
  const roleClicks = useMemo(() => {
    const startMs = dateRange.start.getTime();
    const endMs = dateRange.end.getTime();
    return roleBaseClicks.filter((c) => {
      if (!c.timestamp) return false;
      const t = new Date(c.timestamp).getTime();
      return !isNaN(t) && t >= startMs && t <= endMs;
    });
  }, [roleBaseClicks, dateRange]);

  const roleConversions = useMemo(() => {
    const startMs = dateRange.start.getTime();
    const endMs = dateRange.end.getTime();
    return roleBaseConversions.filter((c) => {
      if (!c.timestamp) return false;
      const t = new Date(c.timestamp).getTime();
      return !isNaN(t) && t >= startMs && t <= endMs;
    });
  }, [roleBaseConversions, dateRange]);

  // Build aggregated rows based on GroupBy
  interface ReportRow {
    key: string;
    label: string;
    hits: number;
    clicks: number;
    uniqueClicks: number;
    conversions: number;
    approvedRevenue: number;
    pendingRevenue: number;
    rejectedRevenue: number;
    totalRevenue: number;
    epc: number;
    cr: number;
  }

  const rowMap = new Map<string, ReportRow>();

  // Aggregate clicks
  roleClicks.forEach((clk) => {
    let groupKey = 'Other';
    if (groupBy === 'Offer') groupKey = clk.offerName || 'Unknown Offer';
    else if (groupBy === 'Country') groupKey = clk.country || 'Unknown Geo';
    else if (groupBy === 'Publisher') groupKey = clk.publisherName || 'Unknown Publisher';
    else if (groupBy === 'Device') groupKey = clk.device || 'Desktop';
    else if (groupBy === 'Traffic source') groupKey = clk.trafficSource || 'Direct';
    else if (groupBy === 'Date') groupKey = clk.timestamp.split('T')[0];
    else if (groupBy === 'Manager') groupKey = clk.managerId ? 'Assigned Manager' : 'Network Direct';

    if (!rowMap.has(groupKey)) {
      rowMap.set(groupKey, {
        key: groupKey,
        label: groupKey,
        hits: 0,
        clicks: 0,
        uniqueClicks: 0,
        conversions: 0,
        approvedRevenue: 0,
        pendingRevenue: 0,
        rejectedRevenue: 0,
        totalRevenue: 0,
        epc: 0,
        cr: 0,
      });
    }

    const row = rowMap.get(groupKey)!;
    row.hits += 1;
    row.clicks += 1;
    if (clk.isUnique) row.uniqueClicks += 1;
  });

  // Aggregate conversions
  roleConversions.forEach((cnv) => {
    let groupKey = 'Other';
    if (groupBy === 'Offer') groupKey = cnv.offerName || 'Unknown Offer';
    else if (groupBy === 'Country') groupKey = cnv.country || 'Unknown Geo';
    else if (groupBy === 'Publisher') groupKey = cnv.publisherName || 'Unknown Publisher';
    else if (groupBy === 'Device') groupKey = cnv.device || 'Desktop';
    else if (groupBy === 'Traffic source') groupKey = cnv.trafficSource || 'Direct';
    else if (groupBy === 'Date') groupKey = cnv.timestamp.split('T')[0];
    else if (groupBy === 'Manager') groupKey = cnv.managerId ? 'Assigned Manager' : 'Network Direct';

    if (!rowMap.has(groupKey)) {
      rowMap.set(groupKey, {
        key: groupKey,
        label: groupKey,
        hits: 1,
        clicks: 1,
        uniqueClicks: 1,
        conversions: 0,
        approvedRevenue: 0,
        pendingRevenue: 0,
        rejectedRevenue: 0,
        totalRevenue: 0,
        epc: 0,
        cr: 0,
      });
    }

    const row = rowMap.get(groupKey)!;
    row.conversions += 1;
    if (cnv.status === 'approved') {
      row.approvedRevenue += cnv.payout;
      row.totalRevenue += cnv.payout;
    } else if (cnv.status === 'pending') {
      row.pendingRevenue += cnv.payout;
    } else if (cnv.status === 'rejected') {
      row.rejectedRevenue += cnv.payout;
    }
  });

  // Finalize calculated metrics (EPC & CR)
  const rows: ReportRow[] = Array.from(rowMap.values()).map((r) => {
    const epc = r.clicks > 0 ? Number((r.approvedRevenue / r.clicks).toFixed(3)) : 0;
    const cr = r.clicks > 0 ? Number(((r.conversions / r.clicks) * 100).toFixed(2)) : 0;
    return { ...r, epc, cr };
  });

  // Search filtering & sorting
  const filteredRows = rows
    .filter((r) => r.label.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      return sortAsc ? valA - valB : valB - valA;
    });

  // Totals
  const totalHits = filteredRows.reduce((s, r) => s + r.hits, 0);
  const totalClicks = filteredRows.reduce((s, r) => s + r.clicks, 0);
  const totalUnique = filteredRows.reduce((s, r) => s + r.uniqueClicks, 0);
  const totalConv = filteredRows.reduce((s, r) => s + r.conversions, 0);
  const totalApprovedRev = filteredRows.reduce((s, r) => s + r.approvedRevenue, 0);
  const totalPendingRev = filteredRows.reduce((s, r) => s + r.pendingRevenue, 0);
  const totalOverallEPC = totalClicks > 0 ? (totalApprovedRev / totalClicks).toFixed(3) : '0.000';

  // Export CSV
  const handleExportCSV = (isExcel: boolean = false) => {
    const headers = [
      groupBy,
      'Hits',
      'Clicks',
      'Unique Clicks',
      'Conversions',
      'Approved Revenue ($)',
      'Pending Revenue ($)',
      'Rejected Revenue ($)',
      'EPC ($)',
      'CR (%)',
    ];

    const csvRows = [headers.join(',')];
    filteredRows.forEach((r) => {
      csvRows.push(
        [
          `"${r.label}"`,
          r.hits,
          r.clicks,
          r.uniqueClicks,
          r.conversions,
          r.approvedRevenue.toFixed(2),
          r.pendingRevenue.toFixed(2),
          r.rejectedRevenue.toFixed(2),
          r.epc.toFixed(3),
          r.cr.toFixed(2),
        ].join(',')
      );
    });

    const blob = new Blob([csvRows.join('\n')], {
      type: isExcel ? 'text/csv;charset=utf-8;' : 'text/csv',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ClickDealer_Report_${groupBy}_${datePreset.replace(/\s+/g, '_')}_${reportDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <span>Comprehensive Performance Reports</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time event ledger metrics calculated across attribution records in Asia/Dhaka timezone.
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            onClick={() => handleExportCSV(false)}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => handleExportCSV(true)}
            className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel CSV</span>
          </button>
        </div>
      </div>

      {/* Date Presets Bar (Today, Yesterday, Last 7 Days, Last 30 Days, This Month, Last Month, Last 3 Months, Custom) */}
      <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                'Today',
                'Yesterday',
                'Last 7 Days',
                'Last 30 Days',
                'This Month',
                'Last Month',
                'Last 3 Months',
                'Custom',
              ] as DatePreset[]
            ).map((preset) => {
              const isActive = datePreset === preset;
              return (
                <button
                  key={preset}
                  onClick={() => setDatePreset(preset)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 ring-1 ring-indigo-400'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 bg-slate-950/40'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          {/* Active Range & Timezone label */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-1.5 text-xs text-indigo-300 font-medium px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <span>{dateRange.formatted}</span>
            </div>
            <div className="flex items-center space-x-1.5 text-xs text-amber-300/90 font-mono px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Asia/Dhaka (UTC+6)</span>
            </div>
          </div>
        </div>

        {/* Custom Date Pickers when 'Custom' is selected */}
        {datePreset === 'Custom' && (
          <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-950/40 p-2.5 rounded-xl">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 font-medium">Start Date (শুরু):</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 font-medium">End Date (শেষ):</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
              </div>
            </div>
            <span className="text-xs text-emerald-400 font-medium flex items-center space-x-1">
              <span>● Selected: {customStartDate} to {customEndDate}</span>
            </span>
          </div>
        )}
      </div>

      {/* Grouping Selectors & Search */}
      <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Group By:</span>
          {(
            (isSuperAdmin
              ? ['Offer', 'Publisher', 'Country', 'Device', 'Traffic source', 'Date']
              : ['Offer', 'Country', 'Device', 'Traffic source', 'Date']) as GroupBy[]
          ).map((gb) => {
            const isActive = groupBy === gb;
            return (
              <button
                key={gb}
                onClick={() => setGroupBy(gb)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-purple-600/30 text-purple-200 border border-purple-500/40 font-semibold'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {gb}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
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

          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Filter by ${groupBy}...`}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Total Hits</span>
          <p className="text-lg font-bold text-white font-mono mt-0.5">{totalHits}</p>
        </div>
        <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Clicks</span>
          <p className="text-lg font-bold text-indigo-300 font-mono mt-0.5">{totalClicks}</p>
        </div>
        <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Unique Clicks</span>
          <p className="text-lg font-bold text-purple-300 font-mono mt-0.5">{totalUnique}</p>
        </div>
        <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Conversions</span>
          <p className="text-lg font-bold text-emerald-400 font-mono mt-0.5">{totalConv}</p>
        </div>
        <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Approved Rev</span>
          <p className="text-lg font-bold text-emerald-300 font-mono mt-0.5">
            ${totalApprovedRev.toFixed(2)}
          </p>
        </div>
        <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Average EPC</span>
          <p className="text-lg font-bold text-indigo-400 font-mono mt-0.5">${totalOverallEPC}</p>
        </div>
      </div>

      {/* Detailed Reports Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">{groupBy}</th>
                <th className="py-3.5 px-3">Hits</th>
                <th className="py-3.5 px-3">Clicks</th>
                <th className="py-3.5 px-3">Unique</th>
                <th className="py-3.5 px-3">Conv.</th>
                <th className="py-3.5 px-3">CR (%)</th>
                <th className="py-3.5 px-3">EPC ($)</th>
                <th className="py-3.5 px-3">Approved Rev</th>
                <th className="py-3.5 px-3">Pending Rev</th>
                <th className="py-3.5 px-4 text-right">Total Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-850/50 transition-colors">
                  <td className="py-3 px-4 font-sans font-semibold text-slate-200">
                    {r.label}
                  </td>
                  <td className="py-3 px-3 text-slate-400">{r.hits}</td>
                  <td className="py-3 px-3 text-indigo-300 font-bold">{r.clicks}</td>
                  <td className="py-3 px-3 text-purple-300">{r.uniqueClicks}</td>
                  <td className="py-3 px-3 text-emerald-400 font-bold">{r.conversions}</td>
                  <td className="py-3 px-3 text-slate-300">{r.cr.toFixed(2)}%</td>
                  <td className="py-3 px-3 text-indigo-300 font-bold">${r.epc.toFixed(3)}</td>
                  <td className="py-3 px-3 text-emerald-400 font-bold">
                    ${r.approvedRevenue.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-amber-300">
                    ${r.pendingRevenue.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right text-white font-extrabold">
                    ${(r.approvedRevenue + r.pendingRevenue).toFixed(2)}
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500 font-sans text-xs">
                    No records found for the selected reporting group and date filter ({dateRange.formatted}).
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
