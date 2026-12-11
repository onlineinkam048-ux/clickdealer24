import React, { useState } from 'react';
import { 
  Flame, 
  ArrowRight, 
  ShieldCheck, 
  Globe, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Zap, 
  Award, 
  CheckCircle2,
  Lock,
  UserPlus
} from 'lucide-react';
import { getAllUsers, getAllManagers, getAllConversions, getPlatformSettings } from '../lib/storage';
import { AuthModal } from './AuthModal';

interface LandingPageViewProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onSuccessLogin: (user: any) => void;
}

export const LandingPageView: React.FC<LandingPageViewProps> = ({
  onLoginClick,
  onRegisterClick,
  onSuccessLogin,
}) => {
  const settings = getPlatformSettings();
  const users = getAllUsers();
  const managers = getAllManagers();
  const conversions = getAllConversions();

  const totalPublishers = users.filter(u => u.role === 'publisher').length + 1420;
  const totalManagers = managers.length + 24;
  const totalPayoutPaid = conversions.reduce((acc, c) => acc + (c.status === 'approved' ? c.payout : 0), 0) + 284950;

  const [modalMode, setModalMode] = useState<'login' | 'register' | null>(null);

  return (
    <div className="min-h-screen bg-[#05070c] text-slate-100 flex flex-col font-sans selection:bg-indigo-600 selection:text-white antialiased overflow-x-hidden">
      {modalMode && (
        <AuthModal
          isOpen={true}
          isDedicatedPage={false}
          initialMode={modalMode}
          onClose={() => setModalMode(null)}
          onSuccessLogin={(u) => {
            setModalMode(null);
            onSuccessLogin(u);
          }}
        />
      )}

      {/* Top Header Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0b0f19]/80 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[2px] shadow-lg shadow-indigo-600/30">
            <div className="w-full h-full bg-[#05070c] rounded-[14px] flex items-center justify-center">
              <span className="text-xl">☄</span>
            </div>
          </div>
          <div>
            <h1 className="text-lg font-black tracking-wider bg-gradient-to-r from-white via-indigo-200 to-purple-300 bg-clip-text text-transparent">
              {settings.brandName || 'CLICKDEALER'}
            </h1>
            <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
              {settings.brandTagline || 'Global Performance Network'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 sm:space-x-4">
          <button
            onClick={() => setModalMode('login')}
            className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 text-slate-200 text-xs font-bold transition-all border border-slate-700/50 cursor-pointer"
          >
            লগইন (Login)
          </button>
          <button
            onClick={() => setModalMode('register')}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 cursor-pointer flex items-center space-x-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>সাইন আপ (Sign Up)</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 px-4 sm:px-8 max-w-7xl mx-auto text-center flex flex-col items-center">
        <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-25 pointer-events-none">
          <div className="w-[600px] h-[600px] bg-gradient-to-tr from-indigo-600/40 via-purple-600/30 to-pink-500/20 rounded-full blur-[120px]"></div>
        </div>

        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-semibold mb-6 shadow-inner">
          <Zap className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span>Premier CPA & Performance Affiliate Network</span>
        </div>

        <h2 className="text-4xl sm:text-6xl font-black text-white tracking-tight max-w-4xl leading-tight">
          আপনার ট্রাফিককে রূপান্তর করুন <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">সর্বোচ্চ আয়ে</span>
        </h2>

        <p className="mt-5 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
          বিশ্বমানের গ্লোবাল অফার, স্মার্টলিংক রোর্টিং, রিয়েল-টাইম ট্র্যাকিং এবং ২৪/৭ ডেডিকেটেড ম্যানেজার সাপোর্ট নিয়ে গঠিত প্রিমিয়াম সিপিএ নেটওয়ার্ক।
        </p>

        {/* Big Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md">
          <button
            onClick={() => setModalMode('register')}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-extrabold text-sm sm:text-base transition-all shadow-xl shadow-indigo-600/40 transform hover:-translate-y-0.5 cursor-pointer flex items-center justify-center space-x-2"
          >
            <span>ফ্রি অ্যাকাউন্ট সাইন আপ করুন</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          
          <button
            onClick={() => setModalMode('login')}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-sm sm:text-base transition-all border border-slate-700/80 cursor-pointer"
          >
            অ্যাডমিন / মেম্বার লগইন
          </button>
        </div>

        {/* Live Statistics Counter Bar */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-4xl">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 text-center shadow-xl backdrop-blur-sm">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center mx-auto text-indigo-400 mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-3xl font-black text-white font-mono">
              {totalPublishers.toLocaleString()}+
            </h3>
            <p className="text-xs text-slate-400 font-semibold mt-1">সক্রিয় পাবলিশার ও ইউজার</p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 text-center shadow-xl backdrop-blur-sm">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center mx-auto text-purple-400 mb-3">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-3xl font-black text-white font-mono">
              {totalManagers}+
            </h3>
            <p className="text-xs text-slate-400 font-semibold mt-1">ডেডিকেটেড ম্যানেজার টিম</p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 text-center shadow-xl backdrop-blur-sm">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400 mb-3">
              <DollarSign className="w-6 h-6" />
            </div>
            <h3 className="text-3xl font-black text-emerald-400 font-mono">
              ${totalPayoutPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-xs text-slate-400 font-semibold mt-1">মোট পরিশোধিত কমিশন (Total Paid)</p>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-12">
          <h3 className="text-2xl sm:text-3xl font-black text-white">কেন আমাদের সাথে কাজ করবেন?</h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">আমরা প্রদান করি ইন্ডাস্ট্রি সেরা কনভার্শন রেট এবং ফাস্ট পেমেন্ট সিস্টেম।</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-7">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white mb-2">স্মার্টলিংক এআই রাউটার</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              আপনার ট্রাফিকের জিও (GEO) এবং ডিভাইস অনুযায়ী স্বয়ংক্রয়ভাবে সেরা কনভার্টিং অফারটি সিলেক্ট করে সর্বোচ্চ ইপিসি (EPC) নিশ্চিত করে।
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-7">
            <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white mb-2">নিরাপদ ও রিয়েল-টাইম ট্র্যাকিং</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              শতভাগ নির্ভুল S2S পোস্টব্যাক এবং সাব-আইডি ট্র্যাকিং সিস্টেম যার মাধ্যমে প্রতিটি ক্লিক ও কনভার্শন চোখের পলকে আপডেট হয়।
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-7">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white mb-2">দ্রুত পেমেন্ট উইথড্রয়াল</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              বিকাশ, নগদ, রকেট, ব্যাংক ওয়্যার এবং ক্রিপ্টো (USDT)-এর মাধ্যমে অত্যন্ত দ্রুত ও নিরাপদ পেমেন্ট সুবিধা।
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800 bg-[#0b0f19] px-4 sm:px-8 py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} {settings.brandName || 'CLICKDEALER'}. All rights reserved. Powered by Performance Gateway.</p>
      </footer>
    </div>
  );
};
