import React, { useState, useEffect } from 'react';
import {
  Users,
  Briefcase,
  DollarSign,
  Globe,
  ShieldCheck,
  BarChart3,
  Handshake,
  MonitorSmartphone,
  Target,
  Lock,
  ChevronDown,
  Menu,
  X,
  Send,
  MessageCircle,
  LogIn,
  UserPlus,
} from 'lucide-react';
import {
  getPlatformSettings,
  getPublicNetworkStats,
  subscribeToStore,
} from '../lib/storage';
import { AuthModal } from './AuthModal';

interface LandingPageViewProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onSuccessLogin: (user: any) => void;
}

interface FaqItem {
  question: string;
  answer: string;
}

export const LandingPageView: React.FC<LandingPageViewProps> = ({
  onLoginClick,
  onRegisterClick,
  onSuccessLogin,
}) => {
  const [settings, setSettings] = useState(() => getPlatformSettings());
  const [stats, setStats] = useState(() => getPublicNetworkStats());
  const [modalMode, setModalMode] = useState<'login' | 'register' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  useEffect(() => {
    const syncState = () => {
      setSettings(getPlatformSettings());
      setStats(getPublicNetworkStats());
    };
    syncState();
    const unsub = subscribeToStore(syncState);
    return () => unsub();
  }, []);

  const brandName = settings.brandName || 'CLICKDEALER';
  const adminProfile = settings.adminProfile;
  const currentYear = new Date().getFullYear();

  const openLogin = () => {
    setMobileMenuOpen(false);
    onLoginClick();
    setModalMode('login');
  };

  const openRegister = () => {
    setMobileMenuOpen(false);
    onRegisterClick();
    setModalMode('register');
  };

  const closeMobileNav = () => setMobileMenuOpen(false);

  const features = [
    {
      icon: ShieldCheck,
      title: 'স্বচ্ছ নিয়মনীতি',
      description: 'ক্যাম্পেইনের শর্ত, যোগ্যতা ও নীতিমালা পরিষ্কারভাবে উপস্থাপন।',
    },
    {
      icon: BarChart3,
      title: 'পরিসংখ্যান',
      description: 'যাচাইকৃত কার্যক্রম ও পেমেন্টের তথ্য প্রদর্শন।',
    },
    {
      icon: Handshake,
      title: 'সহযোগিতা',
      description: 'প্রয়োজনীয় তথ্য ও যোগাযোগের মাধ্যমে সহযোগিতা।',
    },
    {
      icon: MonitorSmartphone,
      title: 'সহজ ব্যবহার',
      description: 'মোবাইল ও কম্পিউটারে ব্যবহার উপযোগী ডিজাইন।',
    },
    {
      icon: Target,
      title: 'ক্যাম্পেইন তথ্য',
      description: 'প্রতিটি অফারের লক্ষ্য, শর্ত ও নির্দেশনা জানার সুবিধা।',
    },
    {
      icon: Lock,
      title: 'দায়িত্বশীল প্রচারণা',
      description: 'অনুমোদিত ট্রাফিক ও নেটওয়ার্কের নীতিমালা অনুসরণ।',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'পরিচিত হোন',
      description: 'নেটওয়ার্ক ও ক্যাম্পেইন সম্পর্কে জানুন।',
    },
    {
      num: '02',
      title: 'যোগ্যতা যাচাই',
      description: 'বয়স, দেশ ও অফারের শর্ত যাচাই করুন।',
    },
    {
      num: '03',
      title: 'অনুমোদিত প্রচারণা',
      description: 'নীতিমালা মেনে অনুমোদিত পদ্ধতিতে প্রচারণা করুন।',
    },
  ];

  const faqs: FaqItem[] = [
    {
      question: `${brandName} কী?`,
      answer: `${brandName} এটি CPA মার্কেটিং নেটওয়ার্ক সম্পর্কিত তথ্য ও ক্যাম্পেইন উপস্থাপনের প্ল্যাটফর্ম।`,
    },
    {
      question: 'CPA মার্কেটিং কী?',
      answer: 'CPA হলো Cost Per Action। নির্দিষ্ট অনুমোদিত কাজ সম্পন্ন হলে কমিশন পাওয়া যেতে পারে।',
    },
    {
      question: 'কোন ট্রাফিক গ্রহণযোগ্য?',
      answer: 'প্রতিটি ক্যাম্পেইনের অনুমোদিত ট্রাফিক সোর্স ও প্রচারণার নিয়ম আলাদা হতে পারে।',
    },
    {
      question: 'পেমেন্ট কখন পাওয়া যায়?',
      answer: 'পেমেন্টের সময় ও যোগ্যতা সংশ্লিষ্ট নেটওয়ার্কের নিয়মের ওপর নির্ভর করে।',
    },
  ];

  // If User chooses Sign Up or Login, display ONLY the Sign Up / Login page without Landing Page
  if (modalMode) {
    return (
      <AuthModal
        isOpen={true}
        isDedicatedPage={true}
        initialMode={modalMode}
        onClose={() => setModalMode(null)}
        onSuccessLogin={(u) => {
          setModalMode(null);
          onSuccessLogin(u);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#080a18] text-[#f5f4ff] flex flex-col font-sans selection:bg-[#9b72ff] selection:text-white antialiased overflow-x-hidden">

      {/* Header exactly matching provided CSS structure */}
      <header className="h-[76px] sticky top-0 z-[100] bg-[#0b0d20ed] backdrop-blur-[18px] border-b border-white/[0.07]">
        <div className="w-[90%] max-w-[1180px] mx-auto h-full flex justify-between items-center">
          <a
            href="#home"
            className="text-[23px] font-bold text-white flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42ddf5] rounded-xl"
          >
            {settings.brandLogo ? (
              <span className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-white/20 bg-[#080a18]">
                <img
                  src={settings.brandLogo}
                  alt={brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </span>
            ) : null}
            <span>
              # CLICK<span className="text-[#9b72ff]">☄</span>DEALER
            </span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="মেনু"
            className="lg:hidden bg-transparent border-0 text-white text-[27px] cursor-pointer"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>

          <nav
            id="navLinks"
            className={`lg:flex items-center gap-6 ${
              mobileMenuOpen
                ? 'absolute top-[76px] left-0 right-0 bg-[#11132c] flex flex-col p-[22px] border-b border-white/10 shadow-2xl z-50'
                : 'hidden lg:flex'
            }`}
          >
            <a
              href="#home"
              onClick={closeMobileNav}
              className="text-[14px] text-[#d2d3e6] hover:text-[#42ddf5] transition-colors py-1 lg:py-0"
            >
              হোম
            </a>
            <a
              href="#about"
              onClick={closeMobileNav}
              className="text-[14px] text-[#d2d3e6] hover:text-[#42ddf5] transition-colors py-1 lg:py-0"
            >
              আমাদের সম্পর্কে
            </a>
            <a
              href="#features"
              onClick={closeMobileNav}
              className="text-[14px] text-[#d2d3e6] hover:text-[#42ddf5] transition-colors py-1 lg:py-0"
            >
              সুবিধাসমূহ
            </a>
            <a
              href="#payment"
              onClick={closeMobileNav}
              className="text-[14px] text-[#d2d3e6] hover:text-[#42ddf5] transition-colors py-1 lg:py-0"
            >
              পেমেন্ট
            </a>
            <a
              href="#contact"
              onClick={closeMobileNav}
              className="text-[14px] text-[#d2d3e6] hover:text-[#42ddf5] transition-colors py-1 lg:py-0"
            >
              যোগাযোগ
            </a>

            <div className="flex items-center gap-3 mt-2 lg:mt-0">
              <button
                type="button"
                onClick={openRegister}
                className="px-[18px] py-[10px] rounded-[12px] bg-gradient-to-r from-[#8755ff] to-[#24c9ec] text-white font-bold text-xs shadow-[0_8px_25px_rgba(120,74,255,0.22)] cursor-pointer flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>সাইন আপ করুন</span>
              </button>

              <button
                type="button"
                onClick={openLogin}
                className="px-[18px] py-[10px] rounded-[12px] border border-[#8172b6] text-white font-semibold text-xs bg-[#12162d]/60 cursor-pointer flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>লগইন করুন</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section strictly adhering to user's provided clean HTML/CSS code structure (no people / no dollars image) */}
        <section
          id="home"
          className="min-h-[670px] flex items-center relative overflow-hidden py-16 lg:py-0"
          style={{
            background:
              'radial-gradient(ellipse at 75% 35%, rgba(72,43,145,0.44), transparent 40%), radial-gradient(ellipse at 20% 80%, rgba(10,96,117,0.28), transparent 40%)',
          }}
        >
          <div className="w-[90%] max-w-[1180px] mx-auto grid grid-cols-1 lg:grid-cols-[1.15fr_.85fr] items-center gap-10 py-16">
            <div>
              <span className="inline-block text-[#c7b5ff] bg-[#8d62ff1b] border border-[#a17aff55] rounded-[30px] px-[17px] py-[8px] text-[13px] mb-[23px]">
                ✦ আধুনিক CPA মার্কেটিং নেটওয়ার্ক
              </span>

              <h1 className="text-[clamp(37px,5vw,65px)] leading-[1.3] mb-[20px] font-extrabold tracking-tight [text-wrap:balance]">
                আপনার ডিজিটাল যাত্রার{' '}
                <span className="bg-gradient-to-r from-[#b89aff] to-[#4de6f5] bg-clip-text text-transparent">
                  নতুন ঠিকানা
                </span>
              </h1>

              <p className="text-[#a9aec8] leading-[2] text-[16px] max-w-[590px]">
                {brandName}-এর সঙ্গে পরিচিত হোন আধুনিক CPA মার্কেটিং ও ডিজিটাল অফারের জগতে। আমাদের লক্ষ্য হলো স্বচ্ছ তথ্য, সহজ অভিজ্ঞতা এবং দায়িত্বশীল সহযোগিতার মাধ্যমে একটি উন্নত ডিজিটাল পরিবেশ তৈরি করা।
              </p>

              <div className="flex flex-wrap gap-[14px] mt-[30px]">
                <button
                  type="button"
                  onClick={openRegister}
                  className="px-[22px] py-[12px] rounded-[12px] bg-gradient-to-r from-[#8755ff] to-[#24c9ec] text-white font-bold border-0 shadow-[0_8px_25px_rgba(120,74,255,0.25)] cursor-pointer flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>সাইন আপ করুন</span>
                </button>

                <button
                  type="button"
                  onClick={openLogin}
                  className="px-[22px] py-[12px] border border-[#8172b6] rounded-[12px] text-white font-semibold bg-[#12162d]/50 cursor-pointer flex items-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>লগইন করুন</span>
                </button>
              </div>
            </div>

            {/* Hero Right: 3D "Welcome to CLICK☄DEALER" Card with Mirror Reflection as in user's photo */}
            <div className="flex items-center justify-center relative perspective-[1000px] w-full py-4">
              <div className="w-full max-w-[460px] rounded-[32px] p-6 sm:p-8 bg-gradient-to-b from-[#142672] via-[#09133b] to-[#04081c] border-2 border-[#2f43a0]/50 shadow-[0_30px_70px_rgba(0,0,0,0.85),0_0_50px_rgba(35,65,180,0.35)] relative overflow-hidden transition-all duration-300 hover:scale-[1.02]">
                {/* Subtle top gloss glare */}
                <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-white/10 to-transparent pointer-events-none rounded-t-[32px]" />

                {/* Card Content Top: Welcome to */}
                <div className="text-center pt-3 pb-1">
                  <h2 className="text-white text-2xl sm:text-3xl font-extrabold tracking-wide drop-shadow-[0_2px_10px_rgba(66,221,245,0.45)]">
                    Welcome to
                  </h2>
                </div>

                {/* Central Horizontal Bar with 3D Title */}
                <div className="my-3 py-3 px-3 bg-black/45 border-y border-white/10 rounded-xl text-center backdrop-blur-sm shadow-inner">
                  <div className="inline-flex items-center justify-center gap-1 sm:gap-2 text-2xl sm:text-4xl md:text-[38px] font-black uppercase tracking-wider select-none">
                    <span
                      className="text-[#2ee6a8]"
                      style={{
                        textShadow:
                          '2px 2px 0px #064e3b, 4px 4px 0px #022c22, 0 0 20px rgba(46,230,168,0.6)',
                      }}
                    >
                      CLICK
                    </span>
                    <span className="text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)] text-2xl sm:text-3xl">
                      ☄
                    </span>
                    <span
                      className="text-[#facc15]"
                      style={{
                        textShadow:
                          '2px 2px 0px #713f12, 4px 4px 0px #422006, 0 0 20px rgba(250,204,21,0.6)',
                      }}
                    >
                      DEALER
                    </span>
                  </div>
                </div>

                {/* Mirror Floor Reflection Section below (Inverted Upside Down matching picture) */}
                <div
                  className="pt-1 text-center select-none pointer-events-none opacity-45 overflow-hidden"
                  style={{
                    transform: 'scaleY(-1)',
                    maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%)',
                    WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%)',
                  }}
                >
                  <div className="inline-flex items-center justify-center gap-1 sm:gap-2 text-2xl sm:text-4xl md:text-[38px] font-black uppercase tracking-wider text-blue-300 blur-[0.6px]">
                    <span className="text-[#2ee6a8]">CLICK</span>
                    <span className="text-amber-400">☄</span>
                    <span className="text-[#facc15]">DEALER</span>
                  </div>
                  <div className="text-blue-200/60 text-xl sm:text-2xl font-extrabold tracking-wide mt-1 blur-[0.8px]">
                    Welcome to
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-[85px]" id="stats">
          <div className="w-[90%] max-w-[1180px] mx-auto">
            <div className="text-center mb-[45px]">
              <small className="text-[#42ddf5] tracking-[2px] font-semibold text-xs">আমাদের নেটওয়ার্ক</small>
              <h2 className="text-[clamp(27px,4vw,39px)] my-[12px] font-bold">আমাদের পরিসংখ্যান</h2>
              <p className="text-[#a9aec8] leading-[1.8]">যাচাইকৃত তথ্যের ভিত্তিতে আমাদের কার্যক্রমের চিত্র।</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[18px]">
              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] transition-all duration-300 hover:-translate-y-2 hover:border-[#9972ff]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] rounded-[16px] grid place-items-center bg-[#8055ff]/22 text-[26px] mb-[19px]">
                  👥
                </div>
                <div className="text-[32px] font-bold text-[#42ddf5] font-mono tabular-nums">
                  {stats.totalUsers.toLocaleString('en-US')}
                </div>
                <h3 className="text-lg font-bold text-white mt-1">মোট ইউজার</h3>
                <p className="text-[#a9aec8] text-[14px] mt-[5px]">নিবন্ধিত ব্যবহারকারী</p>
              </div>

              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] transition-all duration-300 hover:-translate-y-2 hover:border-[#9972ff]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] rounded-[16px] grid place-items-center bg-[#8055ff]/22 text-[26px] mb-[19px]">
                  👨‍💼
                </div>
                <div className="text-[32px] font-bold text-[#42ddf5] font-mono tabular-nums">
                  {stats.totalManagers.toLocaleString('en-US')}
                </div>
                <h3 className="text-lg font-bold text-white mt-1">মোট ম্যানেজার</h3>
                <p className="text-[#a9aec8] text-[14px] mt-[5px]">দায়িত্বপ্রাপ্ত ম্যানেজার</p>
              </div>

              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] transition-all duration-300 hover:-translate-y-2 hover:border-[#9972ff]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] rounded-[16px] grid place-items-center bg-[#24c9ec]/22 text-[26px] mb-[19px]">
                  💵
                </div>
                <div className="text-[32px] font-bold text-[#42ddf5] font-mono tabular-nums">
                  ${stats.totalPaidUSD.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <h3 className="text-lg font-bold text-white mt-1">মোট পেমেন্ট</h3>
                <p className="text-[#a9aec8] text-[14px] mt-[5px]">যাচাইকৃত পেমেন্টের পরিমাণ</p>
              </div>

              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] transition-all duration-300 hover:-translate-y-2 hover:border-[#9972ff]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] rounded-[16px] grid place-items-center bg-[#8055ff]/22 text-[26px] mb-[19px]">
                  🌐
                </div>
                <div className="text-[32px] font-bold text-[#42ddf5] font-mono tabular-nums">
                  {stats.totalCountries.toLocaleString('en-US')}
                </div>
                <h3 className="text-lg font-bold text-white mt-1">মোট দেশ</h3>
                <p className="text-[#a9aec8] text-[14px] mt-[5px]">সক্রিয় দেশের সংখ্যা</p>
              </div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section className="py-[85px]" id="about">
          <div className="w-[90%] max-w-[1180px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-[40px] items-center p-[40px] rounded-[25px] bg-gradient-to-br from-[#171b3d] to-[#10142b] border border-white/[0.18]">
              <div>
                <span className="inline-block text-[#c7b5ff] bg-[#8d62ff1b] border border-[#a17aff55] rounded-[30px] px-[17px] py-[8px] text-[13px] mb-[20px]">
                  আমাদের পরিচিতি
                </span>
                <div className="flex items-center gap-3 mb-[18px]">
                  {settings.brandLogo && (
                    <img
                      src={settings.brandLogo}
                      alt={brandName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-xl object-cover border border-white/20"
                    />
                  )}
                  <h2 className="text-[32px] font-bold text-white"># {brandName}</h2>
                </div>
                <p className="text-[#a9aec8] leading-[2] text-[15px]">
                  {brandName} একটি CPA মার্কেটিং নেটওয়ার্ক পরিচিতি প্ল্যাটফর্ম। আমরা বিজ্ঞাপনদাতা ও প্রকাশকদের জন্য অফার, ক্যাম্পেইন, যোগ্যতা এবং প্রয়োজনীয় তথ্য সহজভাবে উপস্থাপন করতে চাই। আমাদের কাছে স্বচ্ছতা, দায়িত্বশীল প্রচারণা এবং ব্যবহারকারীর আস্থা গুরুত্বপূর্ণ।
                </p>
              </div>

              <div className="rounded-[20px] overflow-hidden flex items-center justify-center bg-gradient-to-tr from-[#12163b] to-[#25195e] border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.7)] group">
                <img
                  src="/assets/aistudio/file_000000005b2881fa9b84cbc0656ee33b_e31ae19a.png"
                  alt="CLICKDEALER CPA Network Banner"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-[85px]" id="features">
          <div className="w-[90%] max-w-[1180px] mx-auto">
            <div className="text-center mb-[45px]">
              <small className="text-[#42ddf5] tracking-[2px] font-semibold text-xs">আমাদের বিশেষত্ব</small>
              <h2 className="text-[clamp(27px,4vw,39px)] my-[12px] font-bold">আমাদের সঙ্গে কাজ করবেন কেন?</h2>
              <p className="text-[#a9aec8] leading-[1.8]">একটি ভালো CPA নেটওয়ার্কের গুরুত্বপূর্ণ বৈশিষ্ট্যগুলো।</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[20px]">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] transition-all duration-300 hover:-translate-y-2 hover:border-[#9972ff]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]"
                  >
                    <div className="text-[35px] mb-[17px] text-[#42ddf5]">
                      <Icon className="w-8 h-8" />
                    </div>
                    <h3 className="text-[19px] font-bold mb-[9px]">{feat.title}</h3>
                    <p className="text-[#a9aec8] text-[14px] leading-[1.8]">{feat.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-[85px]">
          <div className="w-[90%] max-w-[1180px] mx-auto">
            <div className="text-center mb-[45px]">
              <small className="text-[#42ddf5] tracking-[2px] font-semibold text-xs">সহজ প্রক্রিয়া</small>
              <h2 className="text-[clamp(27px,4vw,39px)] my-[12px] font-bold">কীভাবে কাজ করে?</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px]">
              {steps.map((step) => (
                <div
                  key={step.num}
                  className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] transition-all duration-300 hover:-translate-y-2 hover:border-[#9972ff]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]"
                >
                  <div className="text-[35px] mb-[17px] font-mono font-bold text-[#42ddf5]">{step.num}</div>
                  <h3 className="text-[19px] font-bold mb-[9px]">{step.title}</h3>
                  <p className="text-[#a9aec8] text-[14px] leading-[1.8]">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Payment Methods Section */}
        <section className="py-[85px]" id="payment">
          <div className="w-[90%] max-w-[1180px] mx-auto">
            <div className="text-center mb-[45px]">
              <small className="text-[#42ddf5] tracking-[2px] font-semibold text-xs">পেমেন্ট মেথড</small>
              <h2 className="text-[clamp(27px,4vw,39px)] my-[12px] font-bold">আমাদের পেমেন্ট পদ্ধতিসমূহ</h2>
              <p className="text-[#a9aec8] leading-[1.8]">সহজ ও নিরাপদ মাধ্যমে আপনার পেমেন্ট গ্রহণ করুন।</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-[18px]">
              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] text-center transition-all duration-300 hover:-translate-y-2 hover:border-[#e11d48]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] mx-auto rounded-[16px] grid place-items-center bg-[#e11d48]/22 text-rose-400 font-black text-xl mb-[15px]">
                  ৳
                </div>
                <h3 className="text-lg font-bold text-white">বিকাশ (bKash)</h3>
                <p className="text-[#a9aec8] text-[13px] mt-[6px]">মোবাইল ফিন্যান্সিয়াল সার্ভিস</p>
              </div>

              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] text-center transition-all duration-300 hover:-translate-y-2 hover:border-[#f97316]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] mx-auto rounded-[16px] grid place-items-center bg-[#f97316]/22 text-orange-400 font-black text-xl mb-[15px]">
                  ৳
                </div>
                <h3 className="text-lg font-bold text-white">নগদ (Nagad)</h3>
                <p className="text-[#a9aec8] text-[13px] mt-[6px]">ডাক অধিদপ্তর সেবা</p>
              </div>

              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] text-center transition-all duration-300 hover:-translate-y-2 hover:border-[#8b5cf6]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] mx-auto rounded-[16px] grid place-items-center bg-[#8b5cf6]/22 text-purple-400 font-black text-xl mb-[15px]">
                  ৳
                </div>
                <h3 className="text-lg font-bold text-white">রকেট (Rocket)</h3>
                <p className="text-[#a9aec8] text-[13px] mt-[6px]">ডাচ-বাংলা ব্যাংক</p>
              </div>

              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] text-center transition-all duration-300 hover:-translate-y-2 hover:border-[#3b82f6]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] mx-auto rounded-[16px] grid place-items-center bg-[#3b82f6]/22 text-blue-400 font-bold text-xl mb-[15px]">
                  🏛️
                </div>
                <h3 className="text-lg font-bold text-white">যেকোনো ব্যাংক</h3>
                <p className="text-[#a9aec8] text-[13px] mt-[6px]">লোকাল ব্যাংক ট্রান্সফার</p>
              </div>

              <div className="bg-gradient-to-br from-[#191d3b] to-[#101329] border border-white/[0.08] rounded-[20px] p-[27px_22px] text-center transition-all duration-300 hover:-translate-y-2 hover:border-[#10b981]/60 shadow-[0_15px_35px_rgba(0,0,0,0.2)]">
                <div className="w-[55px] h-[55px] mx-auto rounded-[16px] grid place-items-center bg-[#10b981]/22 text-emerald-400 font-bold text-xl mb-[15px]">
                  ₮
                </div>
                <h3 className="text-lg font-bold text-white">Crypto USD</h3>
                <p className="text-[#a9aec8] text-[13px] mt-[6px]">USDT (TRC20)</p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-[85px]">
          <div className="w-[90%] max-w-[1180px] mx-auto">
            <div className="text-center mb-[45px]">
              <small className="text-[#42ddf5] tracking-[2px] font-semibold text-xs">সাহায্য কেন্দ্র</small>
              <h2 className="text-[clamp(27px,4vw,39px)] my-[12px] font-bold">সচরাচর জিজ্ঞাসা</h2>
            </div>
            <div className="max-w-[800px] mx-auto space-y-[13px]">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="p-[20px] bg-[#171a35] border border-white/[0.15] rounded-[14px]"
                >
                  <summary className="cursor-pointer font-semibold text-[#d5c4ff]">
                    {faq.question}
                  </summary>
                  <p className="text-[#a9aec8] leading-[1.9] mt-[15px]">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="py-[85px]" id="contact">
          <div className="w-[90%] max-w-[1180px] mx-auto">
            <div className="text-center p-[45px_20px] bg-[#151a38] rounded-[24px] border border-white/[0.18]">
              <h2 className="text-2xl sm:text-3xl font-bold mb-3">আমাদের সঙ্গে যোগাযোগ করুন</h2>
              <p className="text-[#a9aec8] my-[15px]">
                যেকোনো তথ্য বা সহযোগিতার জন্য আমাদের সঙ্গে যোগাযোগ করুন অথবা অ্যাকাউন্ট তৈরি করুন।
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
                <button
                  type="button"
                  onClick={openRegister}
                  className="px-[22px] py-[12px] rounded-[12px] bg-gradient-to-r from-[#8755ff] to-[#24c9ec] text-white font-bold border-0 shadow-[0_8px_25px_rgba(120,74,255,0.25)] cursor-pointer"
                >
                  সাইন আপ করুন →
                </button>
                {adminProfile?.telegram && (
                  <a
                    href={
                      adminProfile.telegramUrl ||
                      `https://t.me/${adminProfile.telegram.replace('@', '')}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3 rounded-xl border border-[#8172b6] text-white text-sm font-semibold flex items-center gap-2 bg-[#12162d]"
                  >
                    <Send className="w-4 h-4 text-[#42ddf5]" />
                    <span>Telegram</span>
                  </a>
                )}
                {adminProfile?.whatsapp && (
                  <a
                    href={
                      adminProfile.whatsappUrl ||
                      `https://wa.me/${adminProfile.whatsapp.replace(/[^0-9]/g, '')}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3 rounded-xl border border-[#8172b6] text-white text-sm font-semibold flex items-center gap-2 bg-[#12162d]"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#080a17] border-t border-white/[0.15] py-[45px_0_20px]">
        <div className="w-[90%] max-w-[1180px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-[35px]">
            <div>
              <h3 className="mb-[15px] text-lg font-bold"># {brandName}</h3>
              <p className="text-[#a9aec8] leading-[2] text-[14px]">
                আধুনিক CPA মার্কেটিং ও ডিজিটাল ক্যাম্পেইন সম্পর্কিত তথ্যের একটি প্ল্যাটফর্ম।
              </p>
            </div>
            <div>
              <h3 className="mb-[15px] text-lg font-bold">গুরুত্বপূর্ণ লিংক</h3>
              <p>
                <a href="#about" className="text-[#a9aec8] hover:text-[#42ddf5]">
                  আমাদের সম্পর্কে
                </a>
              </p>
              <p>
                <a href="#contact" className="text-[#a9aec8] hover:text-[#42ddf5]">
                  যোগাযোগ
                </a>
              </p>
            </div>
            <div>
              <h3 className="mb-[15px] text-lg font-bold">অ্যাকাউন্ট</h3>
              <p>
                <button
                  type="button"
                  onClick={openRegister}
                  className="text-[#a9aec8] hover:text-[#42ddf5] bg-transparent border-0 cursor-pointer text-sm"
                >
                  সাইন আপ করুন
                </button>
              </p>
              <p>
                <button
                  type="button"
                  onClick={openLogin}
                  className="text-[#a9aec8] hover:text-[#42ddf5] bg-transparent border-0 cursor-pointer text-sm"
                >
                  লগইন করুন
                </button>
              </p>
            </div>
          </div>

          <div className="border-t border-white/[0.15] mt-[30px] pt-[20px] text-center text-[#a9aec8] text-[13px]">
            © {currentYear} {brandName}। সর্বস্বত্ব সংরক্ষিত।
          </div>
        </div>
      </footer>
    </div>
  );
};
