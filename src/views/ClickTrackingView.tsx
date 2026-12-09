import React, { useState, useEffect } from 'react';
import {
  MousePointer,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Globe,
  Smartphone,
  Monitor,
  Radio
} from 'lucide-react';
import { User, TrackingClick } from '../types';
import { getAllClicks, getAllOffers, getAllUsers, recordClick, subscribeToStore } from '../lib/storage';

interface ClickTrackingViewProps {
  currentUser: User;
}

export const ClickTrackingView: React.FC<ClickTrackingViewProps> = ({ currentUser }) => {
  const [clicks, setClicks] = useState<TrackingClick[]>(getAllClicks());
  const [offers, setOffers] = useState(getAllOffers());
  const [allUsers, setAllUsers] = useState<User[]>(getAllUsers());
  const [search, setSearch] = useState('');
  const [convertedFilter, setConvertedFilter] = useState<string>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [simulatedClickNotice, setSimulatedClickNotice] = useState<string | null>(null);

  const isSuperAdmin = currentUser.role === 'super_admin';

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setClicks(getAllClicks());
      setOffers(getAllOffers());
      setAllUsers(getAllUsers());
    });
    return () => unsub();
  }, []);

  // Strict per-account isolation: Manager and Publisher ONLY see their own account clicks.
  // Super Admin sees all clicks and can filter by any account.
  const visibleClicks = clicks.filter((c) => {
    if (!isSuperAdmin) {
      return c.publisherId === currentUser.id;
    }
    if (accountFilter !== 'all') {
      return c.publisherId === accountFilter;
    }
    return true;
  });

  const filtered = visibleClicks.filter((c) => {
    const matchesSearch =
      c.clickId.toLowerCase().includes(search.toLowerCase()) ||
      c.offerName.toLowerCase().includes(search.toLowerCase()) ||
      c.ip.toLowerCase().includes(search.toLowerCase()) ||
      (c.sub1 && c.sub1.toLowerCase().includes(search.toLowerCase()));

    const matchesConverted =
      convertedFilter === 'all' ||
      (convertedFilter === 'yes' && c.converted) ||
      (convertedFilter === 'no' && !c.converted);

    return matchesSearch && matchesConverted;
  });

  const handleSimulateLiveClick = () => {
    if (offers.length === 0) return;
    const randomOffer = offers[Math.floor(Math.random() * offers.length)];
    const res = recordClick({
      offerId: randomOffer.id,
      publisherId: currentUser.id,
      sub1: 'live_test',
      sub2: 'direct_stream',
      ip: `103.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      country: ['US', 'GB', 'DE', 'AU', 'BD', 'CA'][Math.floor(Math.random() * 6)],
      device: ['Mobile iOS', 'Mobile Android', 'Desktop Chrome'][Math.floor(Math.random() * 3)],
      trafficSource: 'Live Simulator',
    });
    setClicks(getAllClicks());
    setSimulatedClickNotice(`New visitor click registered! Generated Click ID: ${res.clickId}`);
    setTimeout(() => setSimulatedClickNotice(null), 4000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
            <MousePointer className="w-5 h-5 text-indigo-400" />
            <span>Real-Time Click Tracking Stream</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isSuperAdmin
              ? 'Full network clickstream visibility across all accounts with per-account filtering.'
              : 'Your private clickstream logs — only clicks generated from your own links appear here.'}
          </p>
        </div>

        <button
          onClick={handleSimulateLiveClick}
          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-md shadow-indigo-600/30 self-start sm:self-auto"
        >
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Simulate Live Visitor Click</span>
        </button>
      </div>

      {simulatedClickNotice && (
        <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{simulatedClickNotice}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clicks by Click ID, offer title, IP, or subID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300"
            >
              <option value="all">All Accounts (সবাই)</option>
              <option value={currentUser.id}>My Own Clicks ({currentUser.name})</option>
              {allUsers
                .filter((u) => u.id !== currentUser.id)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role.replace('_', ' ')})
                  </option>
                ))}
            </select>
          )}

          <select
            value={convertedFilter}
            onChange={(e) => setConvertedFilter(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300"
          >
            <option value="all">All Clicks ({visibleClicks.length})</option>
            <option value="yes">Converted Clicks Only</option>
            <option value="no">Unconverted Clicks</option>
          </select>
        </div>
      </div>

      {/* Clicks Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Click ID</th>
                <th className="py-3.5 px-4">Offer & Vertical</th>
                <th className="py-3.5 px-4">Publisher</th>
                <th className="py-3.5 px-4">Visitor & Device</th>
                <th className="py-3.5 px-4">SubIDs</th>
                <th className="py-3.5 px-4">Converted</th>
                <th className="py-3.5 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filtered.map((clk) => (
                <tr key={clk.id} className="hover:bg-slate-850/50 transition-colors">
                  <td className="py-3 px-4 font-bold text-indigo-400">{clk.clickId}</td>
                  <td className="py-3 px-4 font-sans">
                    <p className="font-semibold text-slate-200">{clk.offerName}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{clk.offerId}</span>
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-300">
                    <p className="font-medium">{clk.publisherName}</p>
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-300">
                    <div className="flex items-center space-x-1.5">
                      <span className="px-1.5 py-0.2 rounded bg-slate-800 font-mono font-bold text-indigo-300 text-[10px]">
                        {clk.country}
                      </span>
                      <span className="text-[11px] text-slate-400">{clk.ip}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">{clk.device}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-400 text-[11px]">
                    {clk.sub1 ? (
                      <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-indigo-300">
                        {clk.sub1}
                      </span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-sans">
                    {clk.converted ? (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Converted</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-slate-500">Unconverted</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400 text-[11px]">
                    {new Date(clk.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs font-sans">
                    No clicks recorded matching this filter.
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
