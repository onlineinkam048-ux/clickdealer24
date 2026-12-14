import React, { useState, useEffect } from 'react';
import { Send, MessageCircle, Mail, Shield, Check, Edit2, ExternalLink, MapPin, Phone } from 'lucide-react';
import { getPlatformSettings, updatePlatformSettings, subscribeToStore, toggleAdminOnlineStatus } from '../lib/storage';
import { User } from '../types';

interface AdminContactCardProps {
  currentUser: User;
  compact?: boolean;
}

export const AdminContactCard: React.FC<AdminContactCardProps> = ({ currentUser, compact = false }) => {
  const [settings, setSettings] = useState(() => getPlatformSettings());
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(settings.adminProfile);
  const isSuperAdmin = currentUser.role === 'super_admin';

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      const latest = getPlatformSettings();
      setSettings(latest);
    });
    return () => unsub();
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updatePlatformSettings({ adminProfile: formData }, currentUser);
    setSettings(updated);
    setIsEditing(false);
  };

  if (compact) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <img
              src={settings.adminProfile.photo}
              alt={settings.adminProfile.fullName}
              className="w-10 h-10 rounded-full object-cover border border-purple-500/40"
            />
            <button
              type="button"
              onClick={() => {
                if (isSuperAdmin) toggleAdminOnlineStatus(undefined, currentUser);
              }}
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                settings.adminProfile.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
              } ${isSuperAdmin ? 'cursor-pointer hover:scale-125 transition-transform' : ''}`}
              title={
                isSuperAdmin
                  ? `Admin: ${settings.adminProfile.isOnline ? 'Online' : 'Offline'} (Click to toggle)`
                  : settings.adminProfile.isOnline
                  ? 'Online'
                  : 'Offline'
              }
            />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-slate-200">
                {settings.adminProfile.fullName}
              </span>
              <span className="text-[9px] bg-rose-500/15 text-rose-300 font-semibold px-1.5 py-0.2 rounded border border-rose-500/30">
                Network Chief
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{settings.adminProfile.email}</p>
          </div>
        </div>
        <div className="flex items-center space-x-1.5">
          <a
            href={settings.adminProfile.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 rounded-lg border border-sky-500/20 transition-all hover:scale-105"
            title={`Telegram: ${settings.adminProfile.telegram}`}
          >
            <Send className="w-3.5 h-3.5" />
          </a>
          <a
            href={settings.adminProfile.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/20 transition-all hover:scale-105"
            title={`WhatsApp: ${settings.adminProfile.whatsapp}`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
          </a>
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
              src={settings.adminProfile.photo}
              alt={settings.adminProfile.fullName}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-500/50 shadow-md"
            />
            <button
              type="button"
              onClick={() => {
                if (isSuperAdmin) toggleAdminOnlineStatus(undefined, currentUser);
              }}
              className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#0e1628] ${
                settings.adminProfile.isOnline ? 'bg-emerald-500 ring-2 ring-emerald-500/30' : 'bg-slate-500'
              } ${isSuperAdmin ? 'cursor-pointer hover:scale-125 transition-transform' : ''}`}
              title={
                isSuperAdmin
                  ? `Admin: ${settings.adminProfile.isOnline ? 'Online' : 'Offline'} (Click to toggle)`
                  : settings.adminProfile.isOnline
                  ? 'Online now'
                  : 'Offline'
              }
            />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-white tracking-wide">
                {settings.adminProfile.fullName}
              </h3>
              <span className="font-bengali-fancy flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-red-700 via-rose-700 to-emerald-700 text-white border border-emerald-400/40 shadow-sm">
                <Shield className="w-2.5 h-2.5 mr-0.5" />
                নেটওয়ার্ক অ্যাডমিন
              </span>
            </div>
            <p className="text-xs text-slate-300 flex items-center space-x-1 mt-0.5">
              <Mail className="w-3 h-3 text-slate-400" />
              <span>{settings.adminProfile.email}</span>
            </p>
            {settings.adminProfile.phone && (
              <p className="text-xs text-slate-300 flex items-center space-x-1 mt-0.5 font-mono">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{settings.adminProfile.phone}</span>
              </p>
            )}
            <p className="text-[10px] text-emerald-400 font-medium flex items-center space-x-1 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{settings.adminProfile.supportHours}</span>
            </p>
          </div>
        </div>

        {isSuperAdmin && (
          <button
            onClick={() => {
              if (!isEditing) {
                setFormData(settings.adminProfile);
              }
              setIsEditing(!isEditing);
            }}
            className="p-1.5 text-xs text-slate-400 hover:text-white rounded-lg bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 transition-colors"
            title="Edit Admin Support Details"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* FULL PHYSICAL ADDRESS BOX (সকল ঠিকানা) */}
      <div className="mt-3.5 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 space-y-1">
        <div className="flex items-center space-x-1.5 text-rose-400 font-bold text-[10px] uppercase">
          <MapPin className="w-3 h-3" />
          <span>অফিসিয়াল হেডকোয়ার্টার ঠিকানা (Official Address)</span>
        </div>
        <p className="font-semibold text-white">
          {settings.adminProfile.address || 'গুলশান ২, রোড ৪৫, টাওয়ার ৯ (Gulshan 2, Tower 9)'}
        </p>
        <p className="text-slate-400 text-[10px]">
          শহর: <span className="text-slate-200">{settings.adminProfile.city || 'ঢাকা (Dhaka)'}</span> • বিভাগ: <span className="text-slate-200">{settings.adminProfile.state || 'ঢাকা বিভাগ'}</span> • কোড: <span className="font-mono text-slate-200">{settings.adminProfile.zipCode || '1212'}</span> • দেশ: <span className="text-emerald-400 font-semibold">{settings.adminProfile.country || 'বাংলাদেশ'}</span>
        </p>
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="mt-4 pt-3 border-t border-slate-800 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Admin Full Name</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Admin Photo URL</label>
              <input
                type="text"
                value={formData.photo}
                onChange={(e) => setFormData({ ...formData, photo: e.target.value })}
                placeholder="https://..."
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Phone</label>
              <input
                type="text"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Street Address</label>
              <input
                type="text"
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">City & Zip</label>
              <input
                type="text"
                value={`${formData.city || 'Dhaka'}, ${formData.zipCode || '1212'}`}
                onChange={(e) => {
                  const parts = e.target.value.split(',');
                  setFormData({ ...formData, city: parts[0]?.trim(), zipCode: parts[1]?.trim() });
                }}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-slate-400">Telegram Username</label>
              <input
                type="text"
                value={formData.telegram}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    telegram: e.target.value,
                    telegramUrl: `https://t.me/${e.target.value.replace('@', '')}`,
                  })
                }
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-400">WhatsApp Number</label>
              <input
                type="text"
                value={formData.whatsapp}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    whatsapp: e.target.value,
                    whatsappUrl: `https://wa.me/${e.target.value.replace(/[^0-9]/g, '')}`,
                  })
                }
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
              />
            </div>
          </div>
          <div className="flex items-center space-x-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold text-xs transition-colors flex items-center justify-center space-x-1"
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Save Details
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="py-1.5 px-3 bg-slate-800 text-slate-300 rounded-lg text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <a
              href={settings.adminProfile.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 text-xs font-semibold transition-all hover:scale-102"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{settings.adminProfile.telegram}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60 ml-0.5" />
            </a>
            <a
              href={settings.adminProfile.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition-all hover:scale-102"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{settings.adminProfile.whatsapp}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60 ml-0.5" />
            </a>
          </div>
          <span className="text-[11px] text-slate-400 hidden sm:inline">Official Admin</span>
        </div>
      )}
    </div>
  );
};
