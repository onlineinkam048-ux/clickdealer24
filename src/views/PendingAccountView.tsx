import React, { useState, useEffect } from 'react';
import { Hourglass, Send, MessageCircle } from 'lucide-react';
import { User } from '../types';
import { getPlatformSettings, getAllManagers, getAllUsers, subscribeToStore } from '../lib/storage';

interface PendingAccountViewProps {
  currentUser: User;
  onRefresh?: () => void;
  onLogout?: () => void;
}

export const PendingAccountView: React.FC<PendingAccountViewProps> = ({
  currentUser,
  onLogout,
}) => {
  const [settings, setSettings] = useState(() => getPlatformSettings());
  const [managers, setManagers] = useState(() => getAllManagers());
  const [allUsers, setAllUsers] = useState(() => getAllUsers());
  const adminProfile = settings.adminProfile;

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setSettings(getPlatformSettings());
      setManagers(getAllManagers());
      setAllUsers(getAllUsers());
    });
    return () => unsub();
  }, []);

  const targetManagerId =
    currentUser.role === 'publisher'
      ? currentUser.referredByManagerId || currentUser.assignedManagerId
      : undefined;
  const assignedManagerProfile = targetManagerId
    ? managers.find((m) => m.userId === targetManagerId || m.id === targetManagerId)
    : undefined;
  const assignedManagerUser = targetManagerId
    ? allUsers.find((u) => u.id === targetManagerId)
    : undefined;
  const contactTelegram = targetManagerId
    ? assignedManagerUser?.telegram || assignedManagerProfile?.telegram || ''
    : adminProfile?.telegram || '';
  const contactWhatsapp = targetManagerId
    ? assignedManagerUser?.whatsapp || assignedManagerProfile?.whatsapp || ''
    : adminProfile?.whatsapp || '';
  const contactName = targetManagerId
    ? assignedManagerUser?.name || assignedManagerProfile?.name || 'নেটওয়ার্ক ম্যানেজার'
    : 'নেটওয়ার্ক অ্যাডমিন';

  // Determine display role label
  const roleLabel = currentUser.role === 'manager' ? 'Manager' : 'Publisher';
  const panelLabel = currentUser.role === 'manager' ? 'manager panel' : 'full publisher panel';

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center py-10 px-4 select-none animate-in fade-in duration-300">
      {/* Brand logo at top */}
      <div className="mb-6 flex items-center space-x-2.5">
        {settings.brandLogo ? (
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[1.5px] shrink-0">
            <div className="w-full h-full bg-[#0b0f19] rounded-[10px] overflow-hidden flex items-center justify-center">
              <img
                src={settings.brandLogo}
                alt={settings.brandName || 'Logo'}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        ) : (
          <span className="text-2xl">☄</span>
        )}
        <span className="text-xl font-black tracking-wider text-white">
          {settings.brandName || 'CLICKDEALER'}
        </span>
      </div>

      {/* Main Review Card — EXACT MATCH to reference screenshot */}
      <div className="bg-[#fafafa] text-slate-900 border border-slate-300/80 rounded-[32px] p-8 sm:p-12 max-w-lg w-full text-center shadow-2xl relative overflow-hidden">
        {/* Top Circular Badge with Sand/Gold Hourglass */}
        <div className="w-20 h-20 rounded-full bg-[#f4ebd0] border border-[#ebd8ad] flex items-center justify-center mx-auto mb-7 shadow-sm">
          <Hourglass className="w-10 h-10 text-[#a36822] animate-pulse" />
        </div>

        {/* Main Title */}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-4">
          Application Under Review
        </h1>

        {/* Informative Subtitle */}
        <p className="text-sm sm:text-[15px] text-slate-600 font-normal leading-relaxed max-w-md mx-auto mb-8">
          Your {roleLabel.toLowerCase()} application has been received and is currently being reviewed by the network team. You will be able to access the {panelLabel} after your account is approved.
        </p>

        {/* Centered User Details Block */}
        <div className="space-y-1 text-center py-2 mb-8 bg-slate-100/60 rounded-2xl p-4 border border-slate-200/60">
          <p className="text-base sm:text-lg font-bold text-slate-900">
            {currentUser.name}
          </p>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            {currentUser.email}
          </p>
          <p className="text-xs sm:text-sm text-slate-700 font-semibold tracking-wide">
            {roleLabel} ID: #{currentUser.accountNumber || 100}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-amber-700">
            Status: On Moderation
          </p>
        </div>

        {/* Action Button */}
        <div className="flex flex-col items-center justify-center gap-3">
          <p className="text-xs text-slate-500">
            অ্যাডমিন অনুমোদন করলে আপনার Gmail ও পাসওয়ার্ড দিয়ে সরাসরি লগইন করতে পারবেন।
          </p>
          <button
            onClick={onLogout}
            className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors cursor-pointer"
          >
            লগইন পেজে ফিরে যান (Sign Out)
          </button>
        </div>
      </div>

      {/* Support & Admin Testing Utility Bar below the card */}
      <div className="mt-8 max-w-lg w-full space-y-3">




        {/* Immediate Activation Contact Drawer */}
        <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-2xl text-center space-y-2">
          <p className="text-xs text-slate-300 font-medium">
            জরুরী অনুমোদনের জন্য {contactName}-এর সাথে যোগাযোগ করুন (Need Fast Approval?)
          </p>
          <div className="flex items-center justify-center space-x-3 text-xs">
            {contactTelegram && (
              <a
                href={`https://t.me/${contactTelegram.replace('@', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 flex items-center space-x-1.5 transition-colors font-semibold"
              >
                <Send className="w-3 h-3" />
                <span>Telegram: {contactTelegram}</span>
              </a>
            )}
            {contactWhatsapp && (
              <a
                href={`https://wa.me/${contactWhatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 flex items-center space-x-1.5 transition-colors font-semibold"
              >
                <MessageCircle className="w-3 h-3" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
