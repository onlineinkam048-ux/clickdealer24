import React, { useState } from 'react';
import { Copy, Check, Terminal, Info, Zap, Layers, Globe, AlertTriangle } from 'lucide-react';
import { User } from '../types';
import { getAppOrigin, sanitizeExternalUrl } from '../lib/storage';

interface PostbackSettingsViewProps {
  currentUser: User;
}

type NetworkPreset = 'flexmediax' | 'cpajunkie' | 'universal';

const SHARED_APP_ORIGIN = 'https://ais-pre-4ud4o7hqpyznsyncvaifpj-890834148732.asia-east1.run.app';

export const PostbackSettingsView: React.FC<PostbackSettingsViewProps> = ({ currentUser: _currentUser }) => {
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkPreset>('flexmediax');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const currentBrowserOrigin = getAppOrigin();
  const [postbackOrigin, setPostbackOrigin] = useState<string>(
    currentBrowserOrigin.includes('ais-dev-') ? SHARED_APP_ORIGIN : currentBrowserOrigin
  );

  const normalizedOrigin = (() => {
    const cleaned = sanitizeExternalUrl(postbackOrigin || SHARED_APP_ORIGIN).replace(/\/+$/, '');
    return /^https?:\/\//i.test(cleaned) ? cleaned : SHARED_APP_ORIGIN;
  })();

  const basePostbackUrl = `${normalizedOrigin}/api/postback`;

  const presets: Record<
    NetworkPreset,
    {
      label: string;
      badge: string;
      postbackUrl: string;
      altPostbackUrl?: string;
      altLabel?: string;
      offerLinkExample: string;
      smartlinkExample: string;
      steps: string[];
    }
  > = {
    flexmediax: {
      label: 'FlexMediaX',
      badge: 'FlexMediaX Ready',
      postbackUrl: `${normalizedOrigin}/api/postback?click_id={sub1}&payout={payout}&status={status}&offer_id={offer_id}&txid={txid}`,
      altPostbackUrl: `${normalizedOrigin}/api/postback?click_id={aff_sub}&payout={payout}&status={status}&offer_id={offer_id}&txid={transaction_id}`,
      altLabel: 'বিকল্প (যদি FlexMediaX প্যানেলে {aff_sub} / {s1} ম্যাক্রো থাকে)',
      offerLinkExample: 'https://flexmediax-link.com/click?offer_id=123&aff_id=456&sub1={click_id}',
      smartlinkExample: 'https://flexmediax-link.com/smartlink?id=789&sub1={click_id}',
      steps: [
        'ধাপ ১: FlexMediaX একাউন্টে লগইন করে যে Offer বা Smartlink-টি নিবেন, তার Tracking Link কপি করুন।',
        'ধাপ ২: আপনার সাইটের Offers Marketplace বা Smartlinks পেজে গিয়ে "+ Add Offer" বা "+ Create Smartlink" এ ক্লিক করুন।',
        'ধাপ ৩: FlexMediaX-এর লিংকটি External URL / Offer URL ঘরে পেস্ট করুন (শুরুতে অবশ্যই https:// থাকতে হবে) এবং লিংকের শেষে &sub1={click_id} (অথবা s1= থাকলে &s1={click_id}, aff_sub= থাকলে &aff_sub={click_id}) যোগ করে সেভ করুন।',
        'ধাপ ৪: উপরের সবুজ বক্স থেকে সম্পূর্ণ Global Postback URL-টি "Copy" বাটনে ক্লিক করে কপি করুন (অবশ্যই https:// দিয়ে শুরু হতে হবে, ... দিয়ে নয়) এবং FlexMediaX-এর Global Postback সেটিংসে পেস্ট করে সেভ করুন।',
        'ধাপ ৫: এখন আপনার সাইট থেকে ম্যানেজার বা ইউজার নিজ নিজ ট্র্যাকিং লিংকে কাজ করলে প্রতিটি ক্লিক ও লিড অটোমেটিক তাদের আলাদা একাউন্টে যোগ হবে!',
      ],
    },
    cpajunkie: {
      label: 'CPAJunkie',
      badge: 'CPAJunkie Verified',
      postbackUrl: `${normalizedOrigin}/api/postback?click_id={sid}&payout={payout}&status={status}&offer_id={offer_id}&txid={code}`,
      offerLinkExample: 'https://cpajunkie.trcpa.link/click?camp=2391&pubid=9375&sub1={sid}',
      smartlinkExample: 'https://cpajunkie.trcpa.link/click?camp=2391&pubid=9375&sub1={sid}',
      steps: [
        'CPAJunkie-এর Global Postback URL সেটিংসে উপরের Ready-to-Use Postback URL কপি করে সেভ করুন।',
        'Offers অথবা Smartlinks পেজে CPAJunkie-এর লিংক পেস্ট করার সময় শেষে &sub1={sid} রাখুন।',
        'ভিজিটর ক্লিক করলে আমাদের সার্ভার অটোমেটিক ইউনিক click_id পাঠিয়ে দেবে এবং CPAJunkie লিড কনফার্ম (status=1) করলে সাথে সাথেই সংশ্লিষ্ট অ্যাকাউন্টে ডলার যোগ হবে।',
      ],
    },
    universal: {
      label: 'Other / Universal S2S',
      badge: 'All CPA Networks',
      postbackUrl: `${normalizedOrigin}/api/postback?click_id={click_id}&payout={payout}&status={status}&offer_id={offer_id}&txid={txid}`,
      offerLinkExample: 'https://network-domain.com/click?offer=101&aff=202&sub1={click_id}',
      smartlinkExample: 'https://network-domain.com/smartlink?pub=202&sub1={click_id}',
      steps: [
        'যেকোনো অ্যাফিলিয়েট নেটওয়ার্কের অফার/স্মার্টলিংক URL-এ আমাদের সাপোর্টেড ম্যাক্রো {click_id}, {sid}, {s1}, বা {aff_sub} যোগ করুন।',
        'আমাদের সার্ভার স্বয়ংক্রিয়ভাবে sub1, s1, aff_sub, sid, click_id, txid, payout এবং status গ্রহণ করে।',
      ],
    },
  };

  const active = presets[selectedNetwork];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Terminal className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Postback &amp; External Network Integration (S2S)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                FlexMediaX, CPAJunkie বা যেকোনো নেটওয়ার্ক থেকে Smartlink ও Offer যুক্ত করে সরাসরি লাইভ কনভার্সন রিসিভ করুন।
              </p>
            </div>
          </div>

          {/* Network Switcher */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {(
              [
                { id: 'flexmediax', label: 'FlexMediaX' },
                { id: 'cpajunkie', label: 'CPAJunkie' },
                { id: 'universal', label: 'Other Network' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedNetwork(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  selectedNetwork === tab.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Postback Domain Selector & Protocol Warning */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <span>Your Website / Postback Domain (অবশ্যই https:// সহ)</span>
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPostbackOrigin(SHARED_APP_ORIGIN)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  normalizedOrigin === SHARED_APP_ORIGIN
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                Live Public URL (Recommended)
              </button>
              {currentBrowserOrigin !== SHARED_APP_ORIGIN && (
                <button
                  type="button"
                  onClick={() => setPostbackOrigin(currentBrowserOrigin)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    normalizedOrigin === currentBrowserOrigin
                      ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  Current Tab URL
                </button>
              )}
            </div>
          </div>
          <input
            type="text"
            value={postbackOrigin}
            onChange={(e) => setPostbackOrigin(e.target.value)}
            placeholder="https://your-domain.com"
            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-indigo-200 focus:outline-none focus:border-indigo-500"
          />
          <p className="text-[11px] text-amber-300/90 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
            <span>
              গুরুত্বপূর্ণ: {active.label}-এ পেস্ট করার সময় অবশ্যই শুরুতে <code className="text-emerald-300 font-bold">https://</code> থাকতে হবে (যেমন নিচের সবুজ বক্সের পুরো লিংকটি কপি করে বসাবেন)। শুধু <code className="text-rose-300">.../api/postback</code> বসালে &quot;Please enter a valid URL including http:// or https://&quot; এরর দেখাবে।
            </span>
          </p>
        </div>

        <div className="space-y-4">
          {/* Primary Postback URL */}
          <div>
            <label className="flex items-center justify-between text-xs font-semibold text-emerald-300 mb-2">
              <span className="flex items-center gap-1.5">
                <Zap className="w-4 h-4" />
                <span>{active.label} Global Postback URL (এটা কপি করে {active.label}-এ বসান)</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                {active.badge}
              </span>
            </label>
            <div className="flex items-center gap-2 bg-slate-950 border border-emerald-500/30 rounded-xl p-3.5">
              <input
                type="text"
                readOnly
                value={active.postbackUrl}
                className="flex-1 bg-transparent text-emerald-300 font-mono text-xs select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleCopy(active.postbackUrl, 'primary')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition shrink-0"
              >
                {copiedId === 'primary' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'primary' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Alternative Postback URL if applicable (e.g. FlexMediaX aff_sub) */}
          {active.altPostbackUrl && (
            <div>
              <label className="block text-xs font-semibold text-indigo-300 mb-1.5">
                {active.altLabel}
              </label>
              <div className="flex items-center gap-2 bg-slate-950 border border-indigo-500/30 rounded-xl p-3">
                <input
                  type="text"
                  readOnly
                  value={active.altPostbackUrl}
                  className="flex-1 bg-transparent text-indigo-300 font-mono text-xs select-all focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(active.altPostbackUrl!, 'alt')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition shrink-0"
                >
                  {copiedId === 'alt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'alt' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Base Postback URL */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Base Postback Endpoint (Parameters ছাড়া শুধু Endpoint)
            </label>
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
              <input
                type="text"
                readOnly
                value={basePostbackUrl}
                className="flex-1 bg-transparent text-slate-300 font-mono text-xs select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleCopy(basePostbackUrl, 'base')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition shrink-0"
              >
                {copiedId === 'base' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'base' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Link Format Examples */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
              <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Offer URL ফরম্যাট ({active.label})</span>
              </span>
              <code className="block text-[11px] font-mono text-slate-300 break-all bg-slate-900 p-2 rounded-lg border border-slate-800/80">
                {active.offerLinkExample}
              </code>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
              <span className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>Smartlink URL ফরম্যাট ({active.label})</span>
              </span>
              <code className="block text-[11px] font-mono text-slate-300 break-all bg-slate-900 p-2 rounded-lg border border-slate-800/80">
                {active.smartlinkExample}
              </code>
            </div>
          </div>

          {/* Step-by-Step Guide */}
          <div className="bg-indigo-950/30 border border-indigo-900/50 rounded-xl p-4 flex gap-3 text-sm">
            <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-indigo-200/90 space-y-2">
              <p className="font-bold text-indigo-100 text-xs sm:text-sm">
                {active.label} থেকে Offer ও Smartlink যুক্ত করার সহজ নিয়ম:
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed">
                {active.steps.map((step, idx) => (
                  <li key={idx} className="text-indigo-200/90">
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
