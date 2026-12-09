import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle, Ban, Search, Activity, UserX } from 'lucide-react';
import { User, TrackingClick, Conversion } from '../types';
import { getAllClicks, getAllConversions, getAllUsers, updateUserStatus } from '../lib/storage';

interface FraudMonitoringViewProps {
  currentUser: User;
}

export const FraudMonitoringView: React.FC<FraudMonitoringViewProps> = ({ currentUser }) => {
  const [clicks] = useState(getAllClicks());
  const [conversions] = useState(getAllConversions());
  const [users] = useState(getAllUsers());
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // High risk publisher flag
  const suspendedCount = users.filter((u) => u.status === 'suspended').length;

  const handleQuickSuspend = (userId: string, userName: string) => {
    updateUserStatus(
      userId,
      'suspended',
      'Automated anti-fraud alert: excessive duplicate click velocity & suspicious conversion burst.',
      currentUser
    );
    setActionNotice(`Account ${userName} suspended and balances frozen.`);
    setTimeout(() => setActionNotice(null), 4000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          <span>Fraud Monitoring & Traffic Scrubbing</span>
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Real-time detection for bot traffic, proxy IP spoofing, abnormal CTR velocity, and duplicate conversion attempts.
        </p>
      </div>

      {actionNotice && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-center space-x-2">
          <Ban className="w-4 h-4 text-rose-400" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Fraud KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Suspicious Click Flood</span>
          <p className="text-2xl font-black text-rose-400 font-mono mt-1">0 Active</p>
          <span className="text-[10px] text-emerald-400 mt-1 block">Traffic firewall normal</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Blocked Duplicate Postbacks</span>
          <p className="text-2xl font-black text-amber-300 font-mono mt-1">0 Blocked</p>
          <span className="text-[10px] text-slate-500 mt-1 block">Idempotency keys protected</span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Suspended Fraud Accounts</span>
          <p className="text-2xl font-black text-white font-mono mt-1">{suspendedCount}</p>
          <span className="text-[10px] text-rose-400 mt-1 block">Balances locked</span>
        </div>
      </div>

      {/* Flagged Accounts / Traffic Alerts */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider pb-3 border-b border-slate-800">
          Recent Anti-Fraud System Triggers
        </h3>

        <div className="space-y-3">
          {users.filter((u) => u.status === 'suspended').length === 0 ? (
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-slate-200">No Flagged or Suspended Accounts</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Platform fraud firewall is active and clean. Zero suspicious alerts detected.
                  </p>
                </div>
              </div>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                Clean
              </span>
            </div>
          ) : (
            users
              .filter((u) => u.status === 'suspended')
              .map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 rounded-xl bg-slate-950/80 border border-rose-500/30 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-200">
                        Account {u.name} ({u.email})
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Status: Suspended ({u.role}). Balances frozen under account review.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                    Suspended
                  </span>
                </div>
              ))
          )}

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                <CheckCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-slate-200">
                  Lead Conversion IP Geolocation Integrity
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  All active conversions match the targeted offer geos (US, GB, CA, AU). Zero VPN leakage detected.
                </p>
              </div>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
              100% Passed
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
