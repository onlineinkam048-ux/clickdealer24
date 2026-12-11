import React, { useState } from 'react';
import { 
  ArrowRight, 
  ShieldCheck, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Zap, 
  Award, 
  UserPlus,
  Globe,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles
} from 'lucide-react';
import { getPlatformSettings } from '../lib/storage';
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
  const [modalMode, setModalMode] = useState<'login' | 'register' | null>(null);

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col font-sans selection:bg-indigo-600 selection:text-white antialiased overflow-x-hidden">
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
      <header className="border-b border-slate-800/60 bg-[#050b18]/90 backdrop-blur-xl sticky top-0 z-40 px-4 sm:px-12 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[2px] shadow-lg shadow-indigo-600/30">
            <div className="w-full h-full bg-[#030712] rounded-[14px] flex items-center justify-center">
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
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold transition-all border border-slate-700/60 shadow-md cursor-pointer"
          >
            লগইন (Login)
          </button>
          <button
            onClick={() => setModalMode('register')}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white text-xs font-extrabold transition-all shadow-lg shadow-indigo-600/40 cursor-pointer flex items-center space-x-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>সাইন আপ (Sign Up)</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 px-4 sm:px-8 max-w-7xl mx-auto text-center flex flex-col items-center">
        <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-30 pointer-events-none">
          <div className="w-[700px] h-[700px] bg-gradient-to-tr from-indigo-600/30 via-purple-600/20 to-pink-500/10 rounded-full blur-[140px]"></div>
        </div>

        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-semibold mb-6 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span>Next-Gen CPA Affiliate Network & Smartlink Platform</span>
        </div>

        <h2 className="text-4xl sm:text-7xl font-black text-white tracking-tight max-w-5xl leading-[1.1]">
          আপনার গ্লোবাল ট্রাফিককে করুন <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">সর্বোচ্চ লাভজনক</span>
        </h2>

        <p className="mt-6 text-sm sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
          প্রিমিয়াম অফার, রিয়েল-টাইম S2S পোস্টব্যাক ট্র্যাকিং, স্মার্টলিংক অপ্টিমাইজেশন এবং ২৪/৭ ডেডিকেটেড ম্যানেজার সাপোর্ট।
        </p>

        {/* Big Action Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-lg">
          <button
            onClick={() => setModalMode('register')}
            className="w-full sm:w-auto px-9 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-extrabold text-base transition-all shadow-2xl shadow-indigo-600/50 transform hover:-translate-y-0.5 cursor-pointer flex items-center justify-center space-x-2.5"
          >
            <span>ফ্রি অ্যাকাউন্ট সাইন আপ করুন</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          
          <button
            onClick={() => setModalMode('login')}
            className="w-full sm:w-auto px-9 py-4 rounded-2xl bg-slate-900 hover:bg-slate-850 text-slate-200 font-bold text-base transition-all border border-slate-700/80 shadow-lg cursor-pointer"
          >
            অ্যাডমিন ও মেম্বার লগইন
          </button>
        </div>

        {/* Clean Professional Stats Bar */}
        <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-4xl">
          <div className="bg-gradient-to-b from-slate-900 to-[#0b0f19] border border-slate-800/80 rounded-3xl p-7 text-center shadow-2xl backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center mx-auto text-indigo-400 mb-4">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-3xl font-black text-white font-mono">100%</h3>
            <p className="text-xs text-slate-400 font-semibold mt-1">স্বচ্ছ ট্র্যাকিং ও অডিট সিস্টেম</p>
          </div>

          <div className="bg-gradient-to-b from-slate-900 to-[#0b0f19] border border-slate-800/80 rounded-3xl p-7 text-center shadow-2xl backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center mx-auto text-purple-400 mb-4">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-3xl font-black text-white font-mono">24/7</h3>
            <p className="text-xs text-slate-400 font-semibold mt-1">ডেডিকেটেড ম্যানেজার সাপোর্ট</p>
          </div>

          <div className="bg-gradient-to-b from-slate-900 to-[#0b0f19] border border-slate-800/80 rounded-3xl p-7 text-center shadow-2xl backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400 mb-4">
              <DollarSign className="w-6 h-6" />
            </div>
            <h3 className="text-3xl font-black text-emerald-400 font-mono">Fast Payout</h3>
            <p className="text-xs text-slate-400 font-semibold mt-1">বিকাশ, নগদ ও ক্রিপ্টো পেআউট</p>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section className="py-20 px-4 sm:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-14">
          <h3 className="text-2xl sm:text-4xl font-black text-white">কেন আমাদের প্ল্যাটফর্ম বেছে নেবেন?</h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">অ্যাফিলিয়েট মার্কেটারদের জন্য আধুনিক প্রযুক্তিতে তৈরি সম্পূর্ণ সিক্যুর নেটওয়ার্ক।</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-gradient-to-br from-slate-900/80 to-[#0b0f19] border border-slate-800/80 rounded-3xl p-8 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-5">
              <Zap className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-extrabold text-white mb-3">স্মার্টলিংক অপ্টিমাইজার</h4>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              একটিমাত্র লিংকের মাধ্যমে বিশ্বমানের বিভিন্ন অফার রোটেট করে আপনার ভিজিটরের লোকেশন ও ডিভাইস অনুযায়ী সর্বোচ্চ ইপিসি (EPC) নিশ্চিত করে।
            </p>
          </div>

          <div className="bg-gradient-to-br from-slate-900/80 to-[#0b0f19] border border-slate-800/80 rounded-3xl p-8 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-5">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-extrabold text-white mb-3">রিয়েল-টাইম S2S ট্র্যাকিং</h4>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              শতভাগ নিখুঁত ক্লিক ও কনভার্শন পোস্টব্যাক হ্যান্ডলিং। সাব-আইডি (Sub1, Sub2) ট্র্যাকিংয়ের মাধ্যমে ক্যাম্পেইন নিখুঁতভাবে অপ্টিমাইজ করুন।
            </p>
          </div>

          <div className="bg-gradient-to-br from-slate-900/80 to-[#0b0f19] border border-slate-800/80 rounded-3xl p-8 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-5">
              <TrendingUp className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-extrabold text-white mb-3">স্বচ্ছ পেমেন্ট সিস্টেম</h4>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              প্রতিটি উইথড্রয়াল রিকোয়েস্ট অ্যাডমিনের মাধ্যমে সুরক্ষিতভাবে যাচাই করে বিকাশ, নগদ, ব্যাংক বা ক্রিপ্টোতে পরিশোধ করা হয়।
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 bg-[#050b18] px-4 sm:px-12 py-8 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>© {new Date().getFullYear()} {settings.brandName || 'CLICKDEALER'}. All rights reserved.</p>
        <p className="text-slate-400">Official Performance Affiliate Network Gateway</p>
      </footer>
    </div>
  );
};
