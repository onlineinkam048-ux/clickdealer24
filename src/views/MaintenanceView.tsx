import React, { useState, useEffect } from 'react';
import { Wrench, RefreshCw, LogOut, Clock, ShieldCheck } from 'lucide-react';
import { User, PlatformSettings } from '../types';
import { getPlatformSettings, subscribeToStore } from '../lib/storage';

interface MaintenanceViewProps {
  currentUser: User;
  onRefresh: () => void;
  onLogout: () => void;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({
  currentUser,
  onRefresh,
  onLogout,
}) => {
  const [settings, setSettings] = useState<PlatformSettings>(() => getPlatformSettings());
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setSettings(getPlatformSettings());
    });
    return () => unsub();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    onRefresh();
    window.setTimeout(() => setIsRefreshing(false), 800);
  };

  const roleLabel =
    currentUser.role === 'manager'
      ? 'ম্যানেজার অ্যাকাউন্ট (Manager)'
      : currentUser.role === 'support'
      ? 'সাপোর্ট অ্যাকাউন্ট (Support)'
      : 'ইউজার / পাবলিশার অ্যাকাউন্ট (Publisher)';

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col items-center justify-center p-4 antialiased relative overflow-hidden">
      {/* Ambient Background Glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-rose-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-lg w-full bg-slate-900/90 backdrop-blur-xl border border-slate-700/70 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-center space-x-2.5">
          {settings.brandLogo ? (
            <img
              src={settings.brandLogo}
              alt={settings.brandName || 'CLICK☄DEALER'}
              className="w-9 h-9 rounded-xl object-cover border border-indigo-500/40"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center text-white text-lg shadow-lg">
              ☄
            </div>
          )}
          <span className="text-lg font-extrabold tracking-wider text-white">
            {settings.brandName || 'CLICK☄DEALER'}
          </span>
        </div>

        {/* Animated Maintenance Icon */}
        <div className="relative w-20 h-20 mx-auto">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-rose-600/30 to-emerald-600/30 blur-lg animate-pulse" />
          <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 border border-rose-500/40 flex items-center justify-center shadow-xl">
            <Wrench className="w-9 h-9 text-amber-400 animate-pulse" />
          </div>
        </div>

        {/* Status Pill */}
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-bold">
          <Clock className="w-3.5 h-3.5 animate-spin" />
          <span>ওয়েবসাইট আপডেট চলছে (System Update In Progress)</span>
        </div>

        {/* Main Bengali Notice Message */}
        <div className="space-y-3 bg-slate-950/75 border border-slate-800 rounded-2xl p-5 shadow-inner">
          <h1 className="font-bengali-fancy text-xl sm:text-2xl font-bold text-white leading-snug">
            এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন।
          </h1>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-medium">
            কিছুক্ষণ পর আপনার ড্যাশবোর্ডটি ওপেন হবে। আমাদের সাথে থাকার জন্য ধন্যবাদ।
          </p>
        </div>

        {/* User Info & Auto Open Note */}
        <div className="text-xs text-slate-400 space-y-1.5">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-slate-800/70 border border-slate-700/70 text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold text-white">{currentUser.name}</span>
            <span>•</span>
            <span>{roleLabel}</span>
          </div>
          <p className="text-[11px] text-emerald-400/90 pt-1">
            অ্যাডমিন আপডেট সম্পন্ন করলে আপনার ড্যাশবোর্ড স্বয়ংক্রিয়ভাবে ওপেন হয়ে যাবে।
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'যাচাই করা হচ্ছে...' : 'স্ট্যাটাস রিফ্রেশ করুন'}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট (Sign Out)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
