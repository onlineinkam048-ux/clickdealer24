import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  Ban,
  Search,
  Lock,
  Unlock,
  Smartphone,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { TrackedDevice, User } from '../types';
import {
  getAllClicks,
  getAllConversions,
  getAllDevices,
  getAllUsers,
  lockDeviceByAdmin,
  subscribeToStore,
  unlockDeviceByAdmin,
} from '../lib/storage';

interface FraudMonitoringViewProps {
  currentUser: User;
}

type DeviceFilterTab = 'all' | 'multi' | 'locked';

export const FraudMonitoringView: React.FC<FraudMonitoringViewProps> = ({ currentUser }) => {
  const [clicks, setClicks] = useState(getAllClicks());
  const [conversions, setConversions] = useState(getAllConversions());
  const [users, setUsers] = useState(getAllUsers());
  const [devices, setDevices] = useState<TrackedDevice[]>(getAllDevices());
  const [deviceFilter, setDeviceFilter] = useState<DeviceFilterTab>('all');
  const [deviceSearch, setDeviceSearch] = useState('');
  const [lockModalDevice, setLockModalDevice] = useState<TrackedDevice | null>(null);
  const [lockReasonInput, setLockReasonInput] = useState(
    'একই ডিভাইস থেকে বারবার/একাধিক অ্যাকাউন্ট তৈরির কারণে ডিভাইস লক করা হয়েছে।'
  );
  const [busyDeviceId, setBusyDeviceId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const isSuperAdmin = currentUser.role === 'super_admin';

  useEffect(() => {
    const unsubscribe = subscribeToStore(() => {
      setClicks(getAllClicks());
      setConversions(getAllConversions());
      setUsers(getAllUsers());
      setDevices(getAllDevices());
    });
    return () => unsubscribe();
  }, []);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setActionNotice({ type, message });
    setTimeout(() => setActionNotice(null), 4500);
  };

  const suspendedCount = users.filter((u) => u.status === 'suspended').length;
  const multiAccountDevicesCount = devices.filter((d) => d.accountCount >= 2).length;
  const lockedDevicesCount = devices.filter((d) => d.locked).length;
  const duplicateClicksEstimate = clicks.filter((c) => !c.isUnique).length;
  const rejectedConvCount = conversions.filter((c) => c.status === 'rejected').length;

  const usersById = useMemo(() => {
    const map = new Map<string, User>();
    users.forEach((u) => {
      map.set(u.id, u);
      if (u.email) map.set(u.email.trim().toLowerCase(), u);
    });
    return map;
  }, [users]);

  const getLinkedAccounts = (device: TrackedDevice): User[] => {
    const found = new Map<string, User>();
    (device.userIds || []).forEach((uid) => {
      const u = usersById.get(uid);
      if (u && u.role !== 'super_admin') found.set(u.id, u);
    });
    (device.userEmails || []).forEach((em) => {
      const u = usersById.get(String(em || '').trim().toLowerCase());
      if (u && u.role !== 'super_admin') found.set(u.id, u);
    });
    users.forEach((u) => {
      if (
        u.role !== 'super_admin' &&
        (u.deviceId === device.id ||
          (device.hardwareHash && u.hardwareHash === device.hardwareHash))
      ) {
        found.set(u.id, u);
      }
    });
    return Array.from(found.values());
  };

  const filteredDevices = useMemo(() => {
    const q = deviceSearch.trim().toLowerCase();
    return devices.filter((d) => {
      if (deviceFilter === 'multi' && d.accountCount < 2) return false;
      if (deviceFilter === 'locked' && !d.locked) return false;
      if (!q) return true;
      const linked = getLinkedAccounts(d);
      const matchesLinked = linked.some(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          String(u.accountNumber || '').includes(q)
      );
      return (
        d.id.toLowerCase().includes(q) ||
        (d.hardwareHash || '').toLowerCase().includes(q) ||
        (d.deviceLabel || '').toLowerCase().includes(q) ||
        (d.lastIp || '').toLowerCase().includes(q) ||
        (d.userEmails || []).some((e) => e.toLowerCase().includes(q)) ||
        matchesLinked
      );
    });
  }, [devices, deviceFilter, deviceSearch, usersById]);

  const handleConfirmLockDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockModalDevice || !isSuperAdmin) return;
    setBusyDeviceId(lockModalDevice.id);
    const res = await lockDeviceByAdmin(
      {
        deviceId: lockModalDevice.id,
        hardwareHash: lockModalDevice.hardwareHash,
        deviceLabel: lockModalDevice.deviceLabel,
        reason: lockReasonInput.trim(),
      },
      currentUser
    );
    setBusyDeviceId(null);
    if (res.success) {
      setDevices(getAllDevices());
      showNotice(
        'success',
        `ডিভাইস ${lockModalDevice.id} সফলভাবে লক করা হয়েছে। আনলক না করা পর্যন্ত নতুন একাউন্ট খোলা যাবে না।`
      );
      setLockModalDevice(null);
    } else {
      showNotice('error', res.error || 'ডিভাইস লক করা সম্ভব হয়নি।');
    }
  };

  const handleUnlockDevice = async (device: TrackedDevice) => {
    if (!isSuperAdmin) return;
    setBusyDeviceId(device.id);
    const res = await unlockDeviceByAdmin(device.id, currentUser);
    setBusyDeviceId(null);
    if (res.success) {
      setDevices(getAllDevices());
      showNotice(
        'success',
        `ডিভাইস ${device.id} আনলক করা হয়েছে। এখন এই ডিভাইস থেকে পুনরায় রেজিস্ট্রেশন করা যাবে।`
      );
    } else {
      showNotice('error', res.error || 'ডিভাইস আনলক করা সম্ভব হয়নি।');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          <span>Fraud Monitoring & Device Lock Control</span>
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          একই ডিভাইস থেকে একাধিক একাউন্ট তৈরি শনাক্ত করুন এবং সন্দেহজনক ডিভাইস লক বা আনলক করুন।
        </p>
      </div>

      {actionNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center space-x-2 ${
            actionNotice.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/70 border-rose-500/40 text-rose-200'
          }`}
        >
          {actionNotice.type === 'success' ? (
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <Ban className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{actionNotice.message}</span>
        </div>
      )}

      {/* Fraud & Device KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Multi-Account Devices (2+)</span>
          <p className="text-2xl font-black text-amber-300 font-mono mt-1">
            {multiAccountDevicesCount}
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">
            একই ডিভাইসে একাধিক একাউন্ট
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Locked Devices</span>
          <p className="text-2xl font-black text-rose-400 font-mono mt-1">{lockedDevicesCount}</p>
          <span className="text-[10px] text-rose-300/90 mt-1 block">
            নতুন রেজিস্ট্রেশন সম্পূর্ণ বন্ধ
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Repeat Clicks Filtered</span>
          <p className="text-2xl font-black text-indigo-300 font-mono mt-1">
            {duplicateClicksEstimate}
          </p>
          <span className="text-[10px] text-emerald-400 mt-1 block">
            Rejected conversions: {rejectedConvCount}
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
          <span className="text-[11px] font-semibold text-slate-400">Suspended Fraud Accounts</span>
          <p className="text-2xl font-black text-white font-mono mt-1">{suspendedCount}</p>
          <span className="text-[10px] text-rose-400 mt-1 block">Balances locked</span>
        </div>
      </div>

      {/* Multi-Account & Device Lock Control Panel */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Smartphone className="w-4 h-4 text-indigo-400" />
              <span>ডিভাইস লক ও মাল্টি-একাউন্ট মনিটর (Device Security Registry)</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              যেসব ডিভাইস থেকে একের বেশি একাউন্ট খোলা হয়েছে সেগুলো এখানে স্বয়ংক্রিয়ভাবে চিহ্নিত থাকে। অ্যাডমিন লক করলে আনলক না করা পর্যন্ত ওই ডিভাইস থেকে আর একাউন্ট করা যাবে না।
            </p>
          </div>

          <div className="flex items-center space-x-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start">
            {(
              [
                { id: 'all', label: `All (${devices.length})` },
                { id: 'multi', label: `Multi-Account (${multiAccountDevicesCount})` },
                { id: 'locked', label: `Locked (${lockedDevicesCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDeviceFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                  deviceFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search box */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={deviceSearch}
            onChange={(e) => setDeviceSearch(e.target.value)}
            placeholder="ডিভাইস আইডি, ইমেইল, ইউজারের নাম, আইপি বা ব্রাউজার লেবেল দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {filteredDevices.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400">
            কোনো ডিভাইস রেকর্ড পাওয়া যায়নি। নতুন ইউজার রেজিস্ট্রেশন বা লগইন করলে ডিভাইসগুলো এখানে দেখা যাবে।
          </div>
        ) : (
          <div className="space-y-3">
            {filteredDevices.map((device) => {
              const linkedAccounts = getLinkedAccounts(device);
              const isMulti = device.accountCount >= 2 || linkedAccounts.length >= 2;
              const isBusy = busyDeviceId === device.id;

              return (
                <div
                  key={device.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    device.locked
                      ? 'bg-rose-950/20 border-rose-500/40'
                      : isMulti
                      ? 'bg-amber-950/15 border-amber-500/40'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs text-white flex items-center space-x-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          <span>{device.deviceLabel || 'Web Device'}</span>
                        </span>

                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                          {device.id}
                        </span>

                        {device.lastIp && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-300">
                            IP: {device.lastIp}
                          </span>
                        )}

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border flex items-center space-x-1 ${
                            isMulti
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          <Users className="w-3 h-3" />
                          <span>
                            {Math.max(device.accountCount, linkedAccounts.length)} Accounts
                            {isMulti ? ' (Multi-Account)' : ''}
                          </span>
                        </span>

                        {device.locked ? (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center space-x-1">
                            <Lock className="w-3 h-3" />
                            <span>Locked</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center space-x-1">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        )}

                        {(device.blockedAttempts || 0) > 0 && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950/70 text-rose-300 border border-rose-500/30">
                            Blocked Attempts: {device.blockedAttempts}
                          </span>
                        )}
                      </div>

                      {device.locked && (
                        <p className="text-[11px] text-rose-200/90 bg-rose-950/40 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                          <strong>লক কারণ:</strong> {device.lockReason || 'Admin security lock'}{' '}
                          {device.lockedBy ? `• By: ${device.lockedBy}` : ''}
                        </p>
                      )}

                      {/* Linked Accounts */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {linkedAccounts.length > 0 ? (
                          linkedAccounts.map((u) => (
                            <span
                              key={u.id}
                              className="inline-flex items-center space-x-1.5 text-[10px] px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-200"
                            >
                              <span className="font-mono text-indigo-300 font-bold">
                                #{u.accountNumber || 100}
                              </span>
                              <span className="font-medium">{u.name}</span>
                              <span className="text-slate-400 font-mono">({u.email})</span>
                              <span
                                className={`uppercase text-[9px] px-1 rounded ${
                                  u.status === 'active'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : u.status === 'pending'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {u.status}
                              </span>
                            </span>
                          ))
                        ) : (
                          (device.userEmails || []).map((em) => (
                            <span
                              key={em}
                              className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300"
                            >
                              {em}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    {isSuperAdmin && (
                      <div className="flex items-center space-x-2 shrink-0">
                        {device.locked ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUnlockDevice(device)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center space-x-1.5 shadow-lg shadow-emerald-600/20 transition-colors"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>{isBusy ? 'প্রসেসিং...' : 'ডিভাইস আনলক করুন (Unlock)'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setLockReasonInput(
                                'একই ডিভাইস থেকে বারবার/একাধিক অ্যাকাউন্ট তৈরির কারণে ডিভাইস লক করা হয়েছে।'
                              );
                              setLockModalDevice(device);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold flex items-center space-x-1.5 shadow-lg shadow-rose-600/20 transition-colors"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>ডিভাইস লক করুন (Lock)</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
                    Platform fraud firewall is active and clean.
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
        </div>
      </div>

      {/* Lock Device Modal */}
      {lockModalDevice && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">ডিভাইস লক নিশ্চিত করুন</h3>
                <p className="text-[11px] text-slate-400 font-mono">{lockModalDevice.id}</p>
              </div>
            </div>

            <form onSubmit={handleConfirmLockDevice} className="space-y-3 text-xs">
              <p className="text-[11px] text-rose-200 bg-rose-950/40 border border-rose-500/30 rounded-xl p-3 leading-relaxed">
                এই ডিভাইসটি লক করলে অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস থেকে কেউ নতুন অ্যাকাউন্ট রেজিস্ট্রেশন করতে পারবে না।
              </p>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  লক করার কারণ (Lock Reason)
                </label>
                <textarea
                  value={lockReasonInput}
                  onChange={(e) => setLockReasonInput(e.target.value)}
                  required
                  rows={2}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLockModalDevice(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={busyDeviceId === lockModalDevice.id}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white rounded-xl font-bold flex items-center space-x-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>ডিভাইস লক করুন</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
