import React, { useEffect, useMemo, useState } from 'react';
import {
  Link2,
  Search,
  Users,
  MousePointer,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { User, Smartlink } from '../types';
import {
  getAllUsers,
  getAllOffers,
  getAllSmartlinks,
  getAllConversions,
  getAllClicks,
  subscribeToStore,
} from '../lib/storage';

interface AccountLinkBreakdownViewProps {
  currentUser: User;
}

export const AccountLinkBreakdownView: React.FC<AccountLinkBreakdownViewProps> = ({
  currentUser,
}) => {
  const [users, setUsers] = useState(getAllUsers());
  const [offers, setOffers] = useState(getAllOffers());
  const [smartlinks, setSmartlinks] = useState<Smartlink[]>(() => getAllSmartlinks());
  const [conversions, setConversions] = useState(getAllConversions());
  const [clicks, setClicks] = useState(getAllClicks());
  const [accountRoleFilter, setAccountRoleFilter] = useState<
    'all' | 'super_admin' | 'manager' | 'publisher'
  >('all');
  const [accountSearch, setAccountSearch] = useState('');

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setUsers(getAllUsers());
      setOffers(getAllOffers());
      setSmartlinks(getAllSmartlinks());
      setConversions(getAllConversions());
      setClicks(getAllClicks());
    });
    return () => unsub();
  }, []);

  const scopedUsers = useMemo(() => {
    if (currentUser.role === 'super_admin') return users;
    if (currentUser.role === 'manager') {
      return users.filter(
        (u) =>
          u.id === currentUser.id ||
          (u.role === 'publisher' &&
            (u.assignedManagerId === currentUser.id || u.referredByManagerId === currentUser.id))
      );
    }
    return users.filter((u) => u.id === currentUser.id);
  }, [users, currentUser.id, currentUser.role]);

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

    return scopedUsers.map((u) => {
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
        const isSmart =
          smartlinkIds.has(lid) ||
          clk.sub2 === 'smartlink' ||
          clk.offerName?.toLowerCase().includes('smartlink');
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
        const isSmart =
          smartlinkIds.has(lid) || cnv.offerName?.toLowerCase().includes('smartlink');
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
  }, [scopedUsers, clicks, conversions, offers, smartlinks]);

  const filteredAccountBreakdown = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return perAccountBreakdown
      .filter((row) => {
        if (accountRoleFilter !== 'all' && row.user.role !== accountRoleFilter) return false;
        if (!q) return true;
        return (
          row.user.name.toLowerCase().includes(q) ||
          row.user.email.toLowerCase().includes(q) ||
          (row.user.accountNumber !== undefined &&
            `#${row.user.accountNumber}`.toLowerCase().includes(q)) ||
          row.user.id.toLowerCase().includes(q) ||
          row.links.some((l) => l.linkName.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.approvedRevenue - a.approvedRevenue || b.totalClicks - a.totalClicks);
  }, [perAccountBreakdown, accountRoleFilter, accountSearch]);

  const summary = useMemo(() => {
    return filteredAccountBreakdown.reduce(
      (acc, row) => {
        acc.totalClicks += row.totalClicks;
        acc.todayClicks += row.todayClicks;
        acc.todayEarnings += row.todayEarnings;
        acc.approvedRevenue += row.approvedRevenue;
        acc.totalLinks += row.links.length;
        return acc;
      },
      { totalClicks: 0, todayClicks: 0, todayEarnings: 0, approvedRevenue: 0, totalLinks: 0 }
    );
  }, [filteredAccountBreakdown]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
            <Link2 className="w-5 h-5 text-indigo-400" />
            <span>Per-Account &amp; Per-Link Earnings Breakdown</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            কে কোন লিংক নিয়ে কত ডলার ইনকাম করলো — প্রতিটি অ্যাকাউন্টের নিজস্ব ক্লিক, আজকের কাজ ও লিংক-ভিত্তিক আয়ের পূর্ণ হিসাব।
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Filtered Accounts</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2 font-mono">
            {filteredAccountBreakdown.length}
          </p>
          <span className="text-[11px] text-slate-400">Active tracked profiles</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Today (Dhaka)</span>
            <TrendingUp className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-black text-cyan-300 mt-2 font-mono">
            ${summary.todayEarnings.toFixed(2)}
          </p>
          <span className="text-[11px] text-slate-400">{summary.todayClicks} clicks today</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Total Clicks</span>
            <MousePointer className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-purple-300 mt-2 font-mono">
            {summary.totalClicks}
          </p>
          <span className="text-[11px] text-slate-400">{summary.totalLinks} active link entries</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Total Approved Earned</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2 font-mono">
            ${summary.approvedRevenue.toFixed(2)}
          </p>
          <span className="text-[11px] text-slate-400">Verified link payouts</span>
        </div>
      </div>

      {/* Main Breakdown Card */}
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
                className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 w-56"
              />
            </div>
            {currentUser.role === 'super_admin' && (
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
            )}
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
                          <span className="text-[10px] font-mono text-slate-400">
                            #{row.user.accountNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 block truncate">
                        {row.user.email}
                      </span>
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
                      <span className="font-bold text-emerald-400">
                        {row.approvedConversions} Appr
                      </span>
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
                                <span
                                  className="font-semibold text-slate-200 truncate max-w-[150px]"
                                  title={lnk.linkName}
                                >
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
    </div>
  );
};
