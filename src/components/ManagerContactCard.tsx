import React, { useState } from 'react';
import {
  Send,
  MessageCircle,
  Mail,
  Copy,
  Check,
  ExternalLink,
  Briefcase,
  MapPin,
  Phone,
} from 'lucide-react';
import { ManagerProfile, User } from '../types';
import { getAllManagers, getAllUsers } from '../lib/storage';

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
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedTelegram, setCopiedTelegram] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  const managers = getAllManagers();
  const allUsers = getAllUsers();

  // Find manager:
  // Priority 1: explicitly passed manager prop
  let activeManager = manager;

  if (!activeManager) {
    if (currentUser.role === 'manager') {
      activeManager = managers.find((m) => m.userId === currentUser.id || m.id === currentUser.id);
    } else {
      // 1. Check if user was referred by a manager (Referred Manager takes top priority per request)
      if (currentUser.referredByManagerId) {
        activeManager = managers.find(
          (m) =>
            m.userId === currentUser.referredByManagerId ||
            m.id === currentUser.referredByManagerId
        );
      }
      // 2. Check if user has an assigned manager
      if (!activeManager && currentUser.assignedManagerId) {
        activeManager = managers.find(
          (m) =>
            m.userId === currentUser.assignedManagerId ||
            m.id === currentUser.assignedManagerId
        );
      }
    }
  }

  // Fallback to first manager if none assigned so card is never blank
  if (!activeManager && managers.length > 0) {
    activeManager = managers[0];
  }

  if (!activeManager) return null;

  // Enrich with user account details if available
  const managerUser = allUsers.find(
    (u) => u.id === activeManager?.userId || u.email.toLowerCase() === activeManager?.email.toLowerCase()
  );

  const streetAddress =
    activeManager.address || managerUser?.address || 'বনানী সি/এ, রোড ১১, সুইট ৪বি (Banani C/A, Road 11)';
  const city = activeManager.city || managerUser?.city || 'ঢাকা (Dhaka)';
  const state = activeManager.state || managerUser?.state || 'ঢাকা বিভাগ (Dhaka Division)';
  const zipCode = activeManager.zipCode || managerUser?.zipCode || '1213';
  const country = activeManager.country || managerUser?.country || 'বাংলাদেশ (Bangladesh)';
  const phone = activeManager.phone || managerUser?.phone || '+880 1711-002233';

  const handleCopy = (text: string, type: 'link' | 'email' | 'phone' | 'telegram' | 'whatsapp') => {
    navigator.clipboard.writeText(text);
    if (type === 'link') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } else if (type === 'email') {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } else if (type === 'phone') {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } else if (type === 'telegram') {
      setCopiedTelegram(true);
      setTimeout(() => setCopiedTelegram(false), 2000);
    } else if (type === 'whatsapp') {
      setCopiedWhatsApp(true);
      setTimeout(() => setCopiedWhatsApp(false), 2000);
    }
  };

  if (compact) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-2.5">
          <div className="relative">
            <img
              src={activeManager.photo}
              alt={activeManager.name}
              className="w-9 h-9 rounded-full object-cover border border-purple-500/40"
            />
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full border-2 border-slate-900 bg-emerald-500" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-slate-200">{activeManager.name}</span>
              <span className="text-[9px] bg-purple-500/20 text-purple-300 font-semibold px-1.5 py-0.2 rounded border border-purple-500/30">
                Dedicated Manager
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{activeManager.email}</p>
          </div>
        </div>
        <div className="flex items-center space-x-1.5">
          <a
            href={`https://t.me/${activeManager.telegram.replace('@', '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 rounded-lg border border-sky-500/20 transition-all hover:scale-105"
            title={`Telegram: ${activeManager.telegram}`}
          >
            <Send className="w-3.5 h-3.5" />
          </a>
          <a
            href={`https://wa.me/${activeManager.whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/20 transition-all hover:scale-105"
            title={`WhatsApp: ${activeManager.whatsapp}`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900/95 via-[#101426] to-[#181329] border border-purple-500/30 p-3 sm:p-3.5 shadow-xl transition-all">
      <div className="absolute top-0 right-0 w-44 h-44 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* TOP HEADER ROW: TITLE + BADGES + REF CODE */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 mb-2 border-b border-purple-500/20">
        <div className="flex items-center space-x-2">
          <div className="p-1 rounded-lg bg-purple-500/20 text-purple-300">
            <Briefcase className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white flex items-center space-x-1.5">
            <span>Your Dedicated Affiliate Manager</span>
          </h2>
          <span className="inline-flex items-center space-x-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Referred Manager</span>
          </span>
        </div>

        <div className="flex items-center space-x-1.5 text-[10px]">
          <span className="text-slate-400 hidden sm:inline">রেফারেল কোড:</span>
          <span className="font-mono font-bold px-1.5 py-0.5 rounded-md bg-purple-950/80 text-purple-300 border border-purple-500/30">
            {activeManager.referralCode}
          </span>
        </div>
      </div>

      {/* MANAGER IDENTITY, CONTACTS & ACTION BUTTONS ROW */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center space-x-3 min-w-0">
          <div className="relative shrink-0">
            <img
              src={activeManager.photo}
              alt={activeManager.name}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover border border-purple-500/50 shadow-sm"
            />
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#101426] bg-emerald-500"
              title="Online Active"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center space-x-1.5 flex-wrap">
              <h3 className="text-xs sm:text-sm font-bold text-white truncate">{activeManager.name}</h3>
              <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                Affiliate Manager
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-[11px] text-slate-300">
              <div className="flex items-center space-x-1">
                <Mail className="w-3 h-3 text-purple-400 shrink-0" />
                <a
                  href={`mailto:${activeManager.email}`}
                  className="hover:text-purple-300 truncate max-w-[150px] sm:max-w-none"
                  title="Send Email"
                >
                  {activeManager.email}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(activeManager.email, 'email')}
                  className="text-slate-500 hover:text-slate-300 p-0.5"
                  title="Copy email"
                >
                  {copiedEmail ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                </button>
              </div>

              {phone && (
                <div className="flex items-center space-x-1 font-mono">
                  <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                  <a href={`tel:${phone}`} className="hover:text-emerald-300">
                    {phone}
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(phone, 'phone')}
                    className="text-slate-500 hover:text-slate-300 p-0.5"
                    title="Copy phone"
                  >
                    {copiedPhone ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Contact Action Buttons */}
        <div className="flex items-center space-x-2 shrink-0 flex-wrap">
          <a
            href={`https://t.me/${activeManager.telegram.replace('@', '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 border border-sky-500/30 text-[11px] font-semibold transition-all hover:scale-102"
          >
            <Send className="w-3 h-3" />
            <span>{activeManager.telegram}</span>
          </a>

          <a
            href={`https://wa.me/${activeManager.whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold transition-all hover:scale-102"
          >
            <MessageCircle className="w-3 h-3" />
            <span>{activeManager.whatsapp}</span>
          </a>

          {currentUser.role === 'manager' && (
            <button
              onClick={() => handleCopy(activeManager.referralUrl || '', 'link')}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-[11px] font-semibold"
            >
              {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>Ref Link</span>
            </button>
          )}
        </div>
      </div>

      {/* COMPACT ADDRESS & LOCATION STRIP — All details preserved in a sleek, space-saving format */}
      <div className="mt-2 pt-2 border-t border-purple-500/15 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-slate-300">
        <div className="flex items-center space-x-1 text-purple-400 font-semibold shrink-0">
          <MapPin className="w-3 h-3" />
          <span>অফিস ঠিকানা:</span>
        </div>
        <span className="text-white font-medium">{streetAddress}</span>
        <span className="text-slate-600 hidden sm:inline">•</span>
        <span>শহর: <strong className="text-slate-200">{city}</strong></span>
        <span className="text-slate-600 hidden sm:inline">•</span>
        <span>বিভাগ: <strong className="text-slate-200">{state}</strong></span>
        <span className="text-slate-600 hidden sm:inline">•</span>
        <span>কোড: <strong className="font-mono text-slate-200">{zipCode}</strong></span>
        <span className="text-slate-600 hidden sm:inline">•</span>
        <span>দেশ: <strong className="text-emerald-400">{country}</strong></span>
      </div>
    </div>
  );
};
