import React, { useState, useEffect } from 'react';
import {
  Send,
  MessageCircle,
  Mail,
  Briefcase,
  ExternalLink,
  MapPin,
  Phone,
} from 'lucide-react';
import { ManagerProfile, User } from '../types';
import { getAllManagers, getAllUsers, subscribeToStore } from '../lib/storage';

interface ManagerContactCardProps {
  currentUser: User;
  manager?: ManagerProfile;
  compact?: boolean;
}

export const ManagerContactCard: React.FC<ManagerContactCardProps> = ({
  currentUser,
  manager,
  compact = false,
}) => {
  const [managers, setManagers] = useState<ManagerProfile[]>(() => getAllManagers());
  const [allUsers, setAllUsers] = useState<User[]>(() => getAllUsers());

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setManagers(getAllManagers());
      setAllUsers(getAllUsers());
    });
    return () => unsub();
  }, []);

  // Resolve target manager ID (referredByManagerId takes priority, then assignedManagerId)
  const targetManagerId =
    currentUser.role === 'manager'
      ? currentUser.id
      : currentUser.referredByManagerId || currentUser.assignedManagerId;

  let activeManager: ManagerProfile | undefined = manager;
  if (!activeManager && targetManagerId) {
    activeManager = managers.find(
      (m) => m.userId === targetManagerId || m.id === targetManagerId
    );
  }

  // Enrich / fallback from live user record so photo, name, and address updates reflect immediately
  const managerUser = allUsers.find(
    (u) =>
      (targetManagerId && u.id === targetManagerId) ||
      (activeManager &&
        (u.id === activeManager.userId ||
          u.email.toLowerCase() === activeManager.email.toLowerCase()))
  );

  if (!activeManager && !managerUser) return null;

  const displayName = managerUser?.name || activeManager?.name || 'Affiliate Manager';
  const displayEmail = managerUser?.email || activeManager?.email || '';
  const displayPhoto =
    managerUser?.avatar ||
    activeManager?.photo ||
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200';
  const isOnline = managerUser?.isOnline ?? true;

  const phone = managerUser?.phone || activeManager?.phone || '+880 1711-002233';
  const telegram = managerUser?.telegram || activeManager?.telegram || '';
  const whatsapp = managerUser?.whatsapp || activeManager?.whatsapp || '';

  const streetAddress =
    managerUser?.address ||
    activeManager?.address ||
    'বনানী সি/এ, রোড ১১, সুইট ৪বি (Banani C/A, Road 11)';
  const city = managerUser?.city || activeManager?.city || 'ঢাকা (Dhaka)';
  const state = managerUser?.state || activeManager?.state || 'ঢাকা বিভাগ (Dhaka Division)';
  const zipCode = managerUser?.zipCode || activeManager?.zipCode || '1213';
  const country = managerUser?.country || activeManager?.country || 'বাংলাদেশ (Bangladesh)';

  const telegramUrl = telegram
    ? `https://t.me/${telegram.replace('@', '')}`
    : '#';
  const whatsappUrl = whatsapp
    ? `https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`
    : '#';

  if (compact) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <img
              src={displayPhoto}
              alt={displayName}
              className="w-10 h-10 rounded-full object-cover border border-purple-500/40"
            />
            <span
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                isOnline ? 'bg-emerald-500' : 'bg-slate-500'
              }`}
            />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-slate-200">{displayName}</span>
              <span className="font-bengali-fancy text-[9px] bg-gradient-to-r from-red-700 to-emerald-700 text-white font-semibold px-1.5 py-0.2 rounded-full border border-emerald-400/30">
                নেটওয়ার্ক ম্যানেজার
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{displayEmail}</p>
          </div>
        </div>
        <div className="flex items-center space-x-1.5">
          {telegram && (
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 rounded-lg border border-sky-500/20 transition-all hover:scale-105"
              title={`Telegram: ${telegram}`}
            >
              <Send className="w-3.5 h-3.5" />
            </a>
          )}
          {whatsapp && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/20 transition-all hover:scale-105"
              title={`WhatsApp: ${whatsapp}`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900/95 via-[#0e1628]/90 to-[#13132e]/90 border border-slate-700/60 p-4 sm:p-5 shadow-xl">
      {/* Background ambient glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="relative">
            <img
              src={displayPhoto}
              alt={displayName}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-500/50 shadow-md"
            />
            <span
              className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#0e1628] ${
                isOnline ? 'bg-emerald-500 ring-2 ring-emerald-500/30' : 'bg-slate-500'
              }`}
              title={isOnline ? 'Online now' : 'Offline'}
            />
          </div>
          <div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <h3 className="text-sm font-bold text-white tracking-wide">{displayName}</h3>
              <span className="font-bengali-fancy flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-red-700 via-rose-700 to-emerald-700 text-white border border-emerald-400/40 shadow-sm">
                <Briefcase className="w-2.5 h-2.5 mr-0.5" />
                নেটওয়ার্ক ম্যানেজার
              </span>
            </div>
            <p className="text-xs text-slate-300 flex items-center space-x-1 mt-0.5">
              <Mail className="w-3 h-3 text-slate-400" />
              <span>{displayEmail}</span>
            </p>
            {phone && (
              <p className="text-xs text-slate-300 flex items-center space-x-1 mt-0.5 font-mono">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{phone}</span>
              </p>
            )}
            <p className="text-[10px] text-emerald-400 font-medium flex items-center space-x-1 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>24/7 Active Manager Support</span>
            </p>
          </div>
        </div>
      </div>

      {/* FULL PHYSICAL ADDRESS BOX (সকল ঠিকানা) — Identical layout to AdminContactCard */}
      <div className="mt-3.5 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 space-y-1">
        <div className="flex items-center space-x-1.5 text-rose-400 font-bold text-[10px] uppercase">
          <MapPin className="w-3 h-3" />
          <span>অফিসিয়াল ঠিকানা (Official Address)</span>
        </div>
        <p className="font-semibold text-white">{streetAddress}</p>
        <p className="text-slate-400 text-[10px]">
          শহর: <span className="text-slate-200">{city}</span> • বিভাগ:{' '}
          <span className="text-slate-200">{state}</span> • কোড:{' '}
          <span className="font-mono text-slate-200">{zipCode}</span> • দেশ:{' '}
          <span className="text-emerald-400 font-semibold">{country}</span>
        </p>
      </div>

      {/* BOTTOM ACTION ROW — Identical layout to AdminContactCard */}
      <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
          {telegram && (
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 text-xs font-semibold transition-all hover:scale-102"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{telegram}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60 ml-0.5" />
            </a>
          )}
          {whatsapp && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition-all hover:scale-102"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{whatsapp}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60 ml-0.5" />
            </a>
          )}
        </div>
        <span className="text-[11px] text-slate-400 hidden sm:inline">Official Manager</span>
      </div>
    </div>
  );
};
