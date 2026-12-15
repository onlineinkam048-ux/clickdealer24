import React, { useState, useEffect } from 'react';
import {
  Layers,
  Search,
  Filter,
  Plus,
  Link2,
  ExternalLink,
  Copy,
  Check,
  Edit2,
  Trash2,
  Globe,
  Smartphone,
  Monitor,
  DollarSign,
  AlertCircle,
  Download,
  Upload,
  CheckCircle2,
  X,
  Heart,
  Gift,
  ShoppingBag,
  Mail,
  Sparkles,
  Tag,
  Zap,
  Send,
  Clock,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  TrendingUp,
  BarChart3,
  LayoutGrid,
  List,
  Lock,
} from 'lucide-react';
import { User, Offer, OfferStatus, OfferApprovalMode, PendingOfferRequest, TrackingClick, Conversion } from '../types';
import {
  getAllOffers,
  saveOffer,
  deleteOffer,
  getAllUsers,
  getCurrentUser,
  getAllClicks,
  getAllConversions,
  recordClick,
  subscribeToStore,
  requestOfferAccess,
  approveOfferAccess,
  rejectOfferAccess,
  getAppOrigin,
  sanitizeExternalUrl,
  getVerticalCategories,
  addVerticalCategory,
  deleteVerticalCategory,
  resetVerticalCategories,
  getConversionTypes,
  addConversionType,
  deleteConversionType,
  resetConversionTypes,
} from '../lib/storage';

interface OffersViewProps {
  currentUser: User;
  onNavigate?: (view: string) => void;
}

const getVerticalIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n === 'all') return Layers;
  if (n === 'soi' || n.includes('dating')) return Heart;
  if (n === 'doi') return CheckCircle2;
  if (n.includes('sweep')) return Gift;
  if (n.includes('commerce') || n.includes('shop')) return ShoppingBag;
  if (n.includes('email') || n.includes('zip')) return Mail;
  if (n.includes('crypto') || n.includes('finance') || n.includes('loan')) return DollarSign;
  if (n.includes('nutra') || n.includes('health')) return Sparkles;
  if (n.includes('gaming') || n.includes('cpi') || n.includes('app')) return Smartphone;
  if (n.includes('software') || n.includes('util') || n.includes('vpn')) return Monitor;
  return Tag;
};

export const OffersView: React.FC<OffersViewProps> = ({ currentUser: initialUser }) => {
  const [currentUser, setCurrentUser] = useState<User>(() => getCurrentUser() || initialUser);
  const isSuperAdmin = currentUser.role === 'super_admin';
  const [allUsers, setAllUsers] = useState<User[]>(() => getAllUsers());
  const [offers, setOffers] = useState<Offer[]>(() => getAllOffers());
  const [clicks, setClicks] = useState<TrackingClick[]>(() => getAllClicks());
  const [conversions, setConversions] = useState<Conversion[]>(() => getAllConversions());
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [verticalCategories, setVerticalCategories] = useState<string[]>(() => getVerticalCategories());
  const [showManageVerticals, setShowManageVerticals] = useState(false);
  const [newVerticalInput, setNewVerticalInput] = useState('');
  const [verticalNotice, setVerticalNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [statsAccountId, setStatsAccountId] = useState<string>(initialUser.id);

  // Real-time synchronization
  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setOffers(getAllOffers());
      setCurrentUser(getCurrentUser() || initialUser);
      setAllUsers(getAllUsers());
      setClicks(getAllClicks());
      setConversions(getAllConversions());
      setVerticalCategories(getVerticalCategories());
      setConversionTypes(getConversionTypes());
    });
    return () => unsub();
  }, []);

  const handleAddVertical = () => {
    const res = addVerticalCategory(newVerticalInput, currentUser);
    setVerticalNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setNewVerticalInput('');
      setVerticalCategories(res.categories);
    }
    setTimeout(() => setVerticalNotice(null), 3500);
  };

  const handleDeleteVertical = (name: string) => {
    const res = deleteVerticalCategory(name, currentUser);
    setVerticalNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setVerticalCategories(res.categories);
      if (selectedCategory.toLowerCase() === name.toLowerCase()) {
        setSelectedCategory('all');
      }
    }
    setTimeout(() => setVerticalNotice(null), 3500);
  };

  const handleResetVerticals = () => {
    const defaults = resetVerticalCategories(currentUser);
    setVerticalCategories(defaults);
    setVerticalNotice({ type: 'success', text: 'ডিফল্ট Verticals & Categories ফিরিয়ে আনা হয়েছে।' });
    setTimeout(() => setVerticalNotice(null), 3500);
  };

  const getAccountOfferStats = (off: Offer) => {
    const targetId = isSuperAdmin ? statsAccountId : currentUser.id;
    const matchOffer = (offerId: string) => offerId === off.id || offerId === off.offerCode;

    const scopedClicks = clicks.filter(
      (c) => matchOffer(c.offerId) && (targetId === 'all' || c.publisherId === targetId)
    );
    const scopedConvs = conversions.filter(
      (c) => matchOffer(c.offerId) && (targetId === 'all' || c.publisherId === targetId)
    );
    const approvedConvs = scopedConvs.filter((c) => c.status === 'approved');
    const approvedRev = approvedConvs.reduce((sum, c) => sum + c.payout, 0);
    const clkLen = scopedClicks.length;
    const uniqLen = scopedClicks.filter((c) => c.isUnique).length;
    const cnvLen = scopedConvs.length;
    return {
      clicks: clkLen,
      uniqueClicks: uniqLen,
      conversions: cnvLen,
      revenue: approvedRev,
      epc: clkLen > 0 ? Number((approvedRev / clkLen).toFixed(2)) : 0,
      cr: clkLen > 0 ? Number(((approvedConvs.length / clkLen) * 100).toFixed(1)) : 0,
    };
  };

  // Modals
  const [activeOfferForLink, setActiveOfferForLink] = useState<Offer | null>(null);
  const [activeOfferForDetail, setActiveOfferForDetail] = useState<Offer | null>(null);
  const [activeOfferForRequest, setActiveOfferForRequest] = useState<Offer | null>(null);
  const [offerToDelete, setOfferToDelete] = useState<Offer | null>(null);
  const [requestMessage, setRequestMessage] = useState('');
  const [isEditingOffer, setIsEditingOffer] = useState<Offer | null>(null);
  const [isCreatingOffer, setIsCreatingOffer] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Constants for Offer Form
  const DEVICE_OPTIONS = ['Windows', 'Android', 'iPhone', 'iPad', 'MacOS'];
  const TRAFFIC_OPTIONS = ['Facebook', 'Google', 'TikTok', 'Website', 'Native Ads', 'Search Ads', 'Social Media', 'Email Marketing', 'Push Notifications'];
  const RESTRICTED_OPTIONS = ['Adult Traffic', 'Bot / Proxy', 'Incent / Motivated', 'Fraud / Spam', 'Pop / Under', 'Re-brokering'];
  const [conversionTypes, setConversionTypes] = useState<string[]>(() => getConversionTypes());
  const [showManageConvTypes, setShowManageConvTypes] = useState(false);
  const [newConvTypeInput, setNewConvTypeInput] = useState('');
  const [convTypeNotice, setConvTypeNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formDevices, setFormDevices] = useState<string[]>(DEVICE_OPTIONS);
  const [formAllowedTraffic, setFormAllowedTraffic] = useState<string[]>(['Facebook', 'Google', 'TikTok', 'Website']);
  const [formRestrictedTraffic, setFormRestrictedTraffic] = useState<string[]>(['Adult Traffic', 'Bot / Proxy', 'Incent / Motivated', 'Fraud / Spam']);
  const [formConversionType, setFormConversionType] = useState<string>(() => getConversionTypes()[0] || 'CPA');
  const [customTrafficInput, setCustomTrafficInput] = useState('');
  const [customRestrictedInput, setCustomRestrictedInput] = useState('');

  const handleAddConvType = () => {
    const res = addConversionType(newConvTypeInput, currentUser);
    setConvTypeNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      const added = newConvTypeInput.trim();
      setNewConvTypeInput('');
      setConversionTypes(res.types);
      setFormConversionType(added);
    }
    setTimeout(() => setConvTypeNotice(null), 3500);
  };

  const handleDeleteConvType = (name: string) => {
    const res = deleteConversionType(name, currentUser);
    setConvTypeNotice({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setConversionTypes(res.types);
      if (formConversionType.toLowerCase() === name.toLowerCase()) {
        setFormConversionType(res.types[0] || '');
      }
    }
    setTimeout(() => setConvTypeNotice(null), 3500);
  };

  const handleResetConvTypes = () => {
    const defaults = resetConversionTypes(currentUser);
    setConversionTypes(defaults);
    if (!formConversionType) setFormConversionType(defaults[0] || 'CPA');
    setConvTypeNotice({ type: 'success', text: 'ডিফল্ট Conversion Types ফিরিয়ে আনা হয়েছে।' });
    setTimeout(() => setConvTypeNotice(null), 3500);
  };

  // Synchronize form states when editing or creating
  useEffect(() => {
    if (isEditingOffer) {
      setFormDevices(
        isEditingOffer.allowedDevices && isEditingOffer.allowedDevices.length > 0
          ? isEditingOffer.allowedDevices
          : DEVICE_OPTIONS
      );
      setFormAllowedTraffic(
        isEditingOffer.allowedTraffic && isEditingOffer.allowedTraffic.length > 0
          ? isEditingOffer.allowedTraffic
          : ['Facebook', 'Google', 'TikTok', 'Website']
      );
      setFormRestrictedTraffic(
        isEditingOffer.restrictedTraffic && isEditingOffer.restrictedTraffic.length > 0
          ? isEditingOffer.restrictedTraffic
          : ['Adult Traffic', 'Bot / Proxy', 'Incent / Motivated', 'Fraud / Spam']
      );
      setFormConversionType(isEditingOffer.conversionType || isEditingOffer.conversionEvent || conversionTypes[0] || 'CPA');
      setCustomTrafficInput('');
      setCustomRestrictedInput('');
    } else if (isCreatingOffer) {
      setFormDevices(DEVICE_OPTIONS);
      setFormAllowedTraffic(['Facebook', 'Google', 'TikTok', 'Website']);
      setFormRestrictedTraffic(['Adult Traffic', 'Bot / Proxy', 'Incent / Motivated', 'Fraud / Spam']);
      setFormConversionType(conversionTypes[0] || 'CPA');
      setCustomTrafficInput('');
      setCustomRestrictedInput('');
    }
  }, [isEditingOffer, isCreatingOffer]);

  // Link generator state (empty by default so user/manager/admin chooses their own SubIDs)
  const [sub1, setSub1] = useState('');
  const [sub2, setSub2] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOfferId, setCopiedOfferId] = useState<string | null>(null);
  const [expandedOfferId, setExpandedOfferId] = useState<string | null>(null);
  const [viewLayout, setViewLayout] = useState<'stacked' | 'table'>('stacked');
  const [testClickResult, setTestClickResult] = useState<string | null>(null);
  const [requestSuccessNotice, setRequestSuccessNotice] = useState<string | null>(null);

  const buildOfferTrackingUrl = (offerId: string, s1 = '', s2 = '') => {
    let url = `${getAppOrigin()}/click?offer_id=${offerId}&pub_id=${currentUser.id}`;
    if (s1.trim()) url += `&sub1=${encodeURIComponent(s1.trim())}`;
    if (s2.trim()) url += `&sub2=${encodeURIComponent(s2.trim())}`;
    return url;
  };

  const hasAssignedManager =
    currentUser.role === 'publisher' &&
    Boolean(currentUser.assignedManagerId || currentUser.referredByManagerId);

  const openOfferLinkModal = (off: Offer) => {
    const isOfferApproved =
      isSuperAdmin ||
      off.approvalMode === 'instant' ||
      off.requiresApplication === false ||
      (currentUser.approvedOffers || []).includes(off.id);
    if (!isOfferApproved) {
      setActiveOfferForRequest(off);
      return;
    }
    setSub1('');
    setSub2('');
    setCopiedLink(false);
    setActiveOfferForLink(off);
  };

  const handleRequestAccess = () => {
    if (activeOfferForRequest) {
      requestOfferAccess(currentUser.id, activeOfferForRequest.id, requestMessage);
      setRequestSuccessNotice(
        `Request submitted for ${activeOfferForRequest.name}! ${
          hasAssignedManager
            ? 'আপনার ম্যানেজারের অনুমোদনের (Manager Approval) জন্য অপেক্ষমান।'
            : 'Waiting for Admin approval.'
        }`
      );
      setActiveOfferForRequest(null);
      setRequestMessage('');
      setTimeout(() => setRequestSuccessNotice(null), 4000);
    }
  };

  const handleApproveRequest = (userId: string, offerId: string) => {
    approveOfferAccess(userId, offerId, currentUser);
  };

  const handleRejectRequest = (userId: string, offerId: string) => {
    rejectOfferAccess(userId, offerId, currentUser);
  };
  // Categories list
  const categories = ['all', ...Array.from(new Set(offers.map((o) => o.category)))];

  const getCategoryBadgeStyle = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat === 'soi' || cat.includes('single opt')) return 'bg-pink-950/90 text-pink-300 border-pink-500/40';
    if (cat === 'doi' || cat.includes('double opt')) return 'bg-cyan-950/90 text-cyan-300 border-cyan-500/40';
    if (cat.includes('dating')) return 'bg-rose-950/90 text-rose-300 border-rose-500/40';
    if (cat.includes('sweep') || cat.includes('giveaway')) return 'bg-amber-950/90 text-amber-300 border-amber-500/40';
    if (cat.includes('commerce') || cat.includes('shop')) return 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40';
    if (cat.includes('email') || cat.includes('zip')) return 'bg-sky-950/90 text-sky-300 border-sky-500/40';
    if (cat.includes('crypto') || cat.includes('finance')) return 'bg-violet-950/90 text-violet-300 border-violet-500/40';
    if (cat.includes('nutra') || cat.includes('health')) return 'bg-teal-950/90 text-teal-300 border-teal-500/40';
    if (cat.includes('gaming') || cat.includes('cpi')) return 'bg-fuchsia-950/90 text-fuchsia-300 border-fuchsia-500/40';
    return 'bg-slate-900/90 text-purple-300 border-purple-500/30';
  };

  const matchesOfferCategory = (o: Offer, catFilter: string) => {
    if (catFilter === 'all') return true;
    const f = catFilter.toLowerCase();
    const oCat = (o.category || '').toLowerCase();
    const oType = (o.conversionType || o.conversionEvent || '').toLowerCase();
    if (f === 'soi') return oCat === 'soi' || oCat.includes('soi') || oType.includes('soi');
    if (f === 'doi') return oCat === 'doi' || oCat.includes('doi') || oType.includes('doi');
    return oCat.includes(f) || f.includes(oCat);
  };

  // Filtering
  const filteredOffers = offers.filter((o) => {
    const matchesSearch =
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.offerCode.toLowerCase().includes(search.toLowerCase()) ||
      (o.conversionType && o.conversionType.toLowerCase().includes(search.toLowerCase())) ||
      (o.advertiser && o.advertiser.toLowerCase().includes(search.toLowerCase()));

    const matchesCat = matchesOfferCategory(o, selectedCategory);

    const matchesCountry =
      selectedCountry === 'all' || o.countries.includes(selectedCountry) || o.countries.includes('Global');
    const matchesStatus = selectedStatus === 'all' || o.status === selectedStatus;

    if (!isSuperAdmin && o.status === 'archived') return false;

    return matchesSearch && matchesCat && matchesCountry && matchesStatus;
  });

  const handleTestClick = (offerId: string) => {
    const res = recordClick({
      offerId,
      publisherId: currentUser.id,
      sub1: sub1.trim() || undefined,
      sub2: sub2.trim() || undefined,
      country: 'US',
      device: 'Mobile Android',
      trafficSource: 'Direct Link Test',
    });
    setTestClickResult(`Test click recorded! Click ID: ${res.clickId}`);
    setTimeout(() => setTestClickResult(null), 5000);
  };

  const handleSaveOffer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const offerCode = (formData.get('offerCode') as string) || `CD-${Math.floor(100 + Math.random() * 900)}`;
    const name = formData.get('name') as string;
    const category = formData.get('category') as string;
    const payout = parseFloat(formData.get('payout') as string) || 10.0;
    const currency = (formData.get('currency') as string) || 'USD';
    const status = (formData.get('status') as OfferStatus) || 'active';
    const approvalMode = (formData.get('approvalMode') as OfferApprovalMode) || 'instant';
    const description = (formData.get('description') as string) || '';
    const rawOfferUrl = (formData.get('offerUrl') as string) || '';
    const offerUrl = rawOfferUrl ? sanitizeExternalUrl(rawOfferUrl) : '';
    const rawPreviewUrl = (formData.get('previewUrl') as string) || '';
    const previewUrl = rawPreviewUrl ? sanitizeExternalUrl(rawPreviewUrl) : '';
    const termsAndConditions = (formData.get('termsAndConditions') as string) || '';
    const countriesRaw = (formData.get('countries') as string) || 'US, GB, CA';
    const countries = countriesRaw.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
    const image = (formData.get('image') as string) || 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400';

    // Combine standard pills with custom traffic input if provided
    let finalAllowedTraffic = [...formAllowedTraffic];
    if (customTrafficInput.trim()) {
      const customs = customTrafficInput.split(',').map((t) => t.trim()).filter(Boolean);
      customs.forEach((c) => {
        if (!finalAllowedTraffic.includes(c)) finalAllowedTraffic.push(c);
      });
    }

    let finalRestrictedTraffic = [...formRestrictedTraffic];
    if (customRestrictedInput.trim()) {
      const customs = customRestrictedInput.split(',').map((t) => t.trim()).filter(Boolean);
      customs.forEach((c) => {
        if (!finalRestrictedTraffic.includes(c)) finalRestrictedTraffic.push(c);
      });
    }

    const offerId = isEditingOffer ? isEditingOffer.id : `off_${Date.now()}`;
    const trackingTemplate = `${getAppOrigin()}/click?offer_id=${offerId}&pub_id={pub_id}&sub1={sub1}&sub2={sub2}`;

    const targetOffer: Offer = {
      id: offerId,
      offerCode,
      name,
      category,
      description,
      countries: countries.length > 0 ? countries : ['GLOBAL'],
      allowedDevices: formDevices.length > 0 ? formDevices : DEVICE_OPTIONS,
      allowedTraffic: finalAllowedTraffic.length > 0 ? finalAllowedTraffic : ['Facebook', 'Google', 'TikTok', 'Website'],
      restrictedTraffic: finalRestrictedTraffic,
      payout,
      currency,
      conversionType: formConversionType,
      conversionEvent: formConversionType,
      offerUrl,
      previewUrl,
      termsAndConditions,
      trackingUrlTemplate: trackingTemplate,
      status,
      approvalMode,
      requiresApplication: approvalMode !== 'instant',
      hits: isEditingOffer ? isEditingOffer.hits : 0,
      clicks: isEditingOffer ? isEditingOffer.clicks : 0,
      uniqueClicks: isEditingOffer ? isEditingOffer.uniqueClicks : 0,
      conversions: isEditingOffer ? isEditingOffer.conversions : 0,
      revenue: isEditingOffer ? isEditingOffer.revenue : 0,
      epc: isEditingOffer ? isEditingOffer.epc : 0,
      cr: isEditingOffer ? isEditingOffer.cr : 0,
      image,
      createdAt: isEditingOffer ? isEditingOffer.createdAt : new Date().toISOString(),
    };

    saveOffer(targetOffer, currentUser);
    setOffers(getAllOffers());
    setIsCreatingOffer(false);
    setIsEditingOffer(null);
  };

  const confirmDeleteOffer = (offer: Offer) => {
    deleteOffer(offer.id, currentUser);
    setOffers(getAllOffers());
    setOfferToDelete(null);
  };

  const handleDeleteOffer = (offerId: string) => {
    const target = offers.find((o) => o.id === offerId);
    if (target) {
      setOfferToDelete(target);
    } else {
      deleteOffer(offerId, currentUser);
      setOffers(getAllOffers());
    }
  };

  const handleSimulateApiImport = () => {
    const importedOffers: Offer[] = [
      {
        id: `off_imp_${Date.now()}_1`,
        offerCode: `CD-${Math.floor(200 + Math.random() * 800)}`,
        name: 'Apex Forex VIP Signals Trial (Tier 1)',
        advertiser: 'Apex Global Financials API Feed',
        category: 'Crypto & Finance',
        description: 'Auto-synchronized via Authorized Advertiser API. First deposit trigger.',
        countries: ['US', 'GB', 'AU', 'DE', 'AE'],
        allowedDevices: ['Desktop', 'Mobile'],
        allowedTraffic: ['Facebook Ads', 'Google Ads', 'Native Ads'],
        payout: 55.0,
        currency: 'USD',
        conversionEvent: 'First Deposit $250',
        trackingUrlTemplate: `${getAppOrigin()}/click?offer_id={id}&pub_id={pub_id}`,
        status: 'active',
        approvalMode: 'instant',
        requiresApplication: false,
        hits: 120,
        clicks: 95,
        uniqueClicks: 82,
        conversions: 4,
        revenue: 220.0,
        epc: 2.31,
        cr: 4.21,
        image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400',
        createdAt: new Date().toISOString(),
      },
    ];

    importedOffers.forEach((o) => saveOffer(o, currentUser));
    setOffers(getAllOffers());
    setIsImportModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center space-x-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <span>Offers Marketplace</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verified CPA, CPI, CPL and CPS campaigns with real-time tracking links & postback hooks.
          </p>
        </div>

        {isSuperAdmin && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import API Offers</span>
            </button>
            <button
              onClick={() => setIsCreatingOffer(true)}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-lg shadow-indigo-600/30"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Offer</span>
            </button>
          </div>
        )}
      </div>

      {testClickResult && (
        <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{testClickResult}</span>
          </div>
          <button onClick={() => setTestClickResult(null)} className="text-emerald-400">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Category Pills Quick Navigation */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <span className="font-semibold text-slate-300 flex items-center space-x-1.5">
              <Tag className="w-3.5 h-3.5 text-indigo-400" />
              <span>Verticals & Categories (ভার্টিক্যাল ও অফার ক্যাটাগরি)</span>
            </span>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setShowManageVerticals((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center space-x-1 border transition ${
                  showManageVerticals
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/25'
                    : 'bg-slate-900 text-indigo-300 border-indigo-500/35 hover:bg-indigo-600/20'
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>{showManageVerticals ? 'Close Manager' : 'Add / Delete Verticals'}</span>
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-400">
            Showing <strong className="text-white">{filteredOffers.length}</strong> of {offers.length} campaigns
          </span>
        </div>

        {/* Admin Inline Vertical / Category Manager */}
        {isSuperAdmin && showManageVerticals && (
          <div className="p-3.5 rounded-2xl bg-slate-900/95 border border-indigo-500/40 space-y-3 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-200 flex items-center space-x-1.5">
                <Tag className="w-3.5 h-3.5 text-indigo-400" />
                <span>Manage Verticals & Categories (নতুন যোগ বা ডিলিট করুন)</span>
              </span>
              <button
                type="button"
                onClick={handleResetVerticals}
                className="text-[11px] text-slate-400 hover:text-indigo-300 underline self-start sm:self-auto"
              >
                Restore Defaults
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newVerticalInput}
                onChange={(e) => setNewVerticalInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddVertical();
                  }
                }}
                placeholder="নতুন Vertical / Category লিখুন (যেমন: Casino & iGaming, Loan, CPA Apps)..."
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddVertical}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </div>

            {verticalNotice && (
              <div
                className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border ${
                  verticalNotice.type === 'success'
                    ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                }`}
              >
                {verticalNotice.text}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {verticalCategories.length === 0 ? (
                <span className="text-[11px] text-slate-500 italic">
                  কোনো Vertical / Category নেই — উপরে নতুন নাম লিখে Add করুন।
                </span>
              ) : (
                verticalCategories.map((cat) => (
                  <div
                    key={cat}
                    className="flex items-center space-x-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700/80 text-xs text-slate-200"
                  >
                    <span>{cat}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteVertical(cat)}
                      title={`Delete ${cat}`}
                      className="p-0.5 rounded text-rose-400 hover:text-white hover:bg-rose-600/80 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-800">
          {['all', ...verticalCategories].map((vertName) => {
            const Icon = getVerticalIcon(vertName);
            const label = vertName === 'all' ? 'All Verticals' : vertName;
            const isSelected =
              vertName === 'all'
                ? selectedCategory === 'all'
                : selectedCategory.toLowerCase() === vertName.toLowerCase();

            const count =
              vertName === 'all'
                ? offers.filter((o) => isSuperAdmin || o.status !== 'archived').length
                : offers.filter(
                    (o) =>
                      (isSuperAdmin || o.status !== 'archived') &&
                      matchesOfferCategory(o, vertName)
                  ).length;

            return (
              <button
                key={vertName}
                type="button"
                onClick={() => setSelectedCategory(vertName === 'all' ? 'all' : vertName)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border shrink-0 ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white border-indigo-400 shadow-lg shadow-indigo-600/30'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white hover:border-slate-700'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-indigo-400'}`} />
                <span>{label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {requestSuccessNotice && (
        <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{requestSuccessNotice}</span>
          </div>
          <button onClick={() => setRequestSuccessNotice(null)} className="text-emerald-400">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {(() => {
        const isSuperAdmin = currentUser.role === 'super_admin';
        const isMgr = currentUser.role === 'manager';
        const canApprove = isSuperAdmin || (isMgr && (currentUser.permissions?.canApproveOffers ?? true));
        if (!canApprove) return null;

        const pendingList = allUsers
          .filter((u) => {
            if (isSuperAdmin) {
              return (
                u.role === 'manager' ||
                (u.role === 'publisher' && !u.assignedManagerId && !u.referredByManagerId)
              );
            }
            if (isMgr) {
              return (
                u.role === 'publisher' &&
                (u.assignedManagerId === currentUser.id || u.referredByManagerId === currentUser.id)
              );
            }
            return false;
          })
          .flatMap((u) =>
            (u.pendingOffers || []).map((req) => ({
              user: u,
              request: req,
              offer: offers.find((o) => o.id === req.offerId),
            }))
          )
          .filter((item): item is { user: User; request: PendingOfferRequest; offer: Offer } => Boolean(item.offer));

        if (pendingList.length === 0) return null;

        return (
          <div className="bg-amber-950/25 p-4 rounded-2xl border border-amber-500/35 space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-amber-300 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Pending Offer Access Requests ({pendingList.length})</span>
              </h3>
              <span className="text-[10px] text-amber-200/70">
                {isSuperAdmin
                  ? 'Review direct publisher & manager applications'
                  : "Review your referred publishers' offer applications"}
              </span>
            </div>

            <div className="space-y-2">
              {pendingList.map(({ user: reqUser, request: req, offer: reqOffer }) => (
                <div
                  key={`${reqUser.id}-${reqOffer.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-slate-950/90 p-3.5 rounded-xl border border-slate-800"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 flex-wrap">
                      <span className="font-bold text-white">{reqUser.name}</span>
                      <span className="px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px]">
                        #{reqUser.accountNumber || 100}
                      </span>
                      <span className="text-[10px] text-slate-400 capitalize">({reqUser.role.replace('_', ' ')})</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-400 font-mono text-[11px]">{reqUser.email}</span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Requested Offer:{' '}
                      <strong className="text-indigo-300">
                        {reqOffer.name} ({reqOffer.offerCode})
                      </strong>{' '}
                      — Payout: <strong className="text-emerald-400">${reqOffer.payout.toFixed(2)}</strong>
                    </div>
                    {req.message && (
                      <div className="text-[11px] text-amber-200/90 bg-amber-950/40 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                        <span className="text-amber-400 font-medium">Message:</span> "{req.message}"
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => handleRejectRequest(reqUser.id, reqOffer.id)}
                      className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 rounded-lg font-semibold text-xs transition-colors"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApproveRequest(reqUser.id, reqOffer.id)}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs shadow-md shadow-emerald-600/30 flex items-center space-x-1 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve Access</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center gap-3 shadow-md">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by offer title, ID, vertical or advertiser..."
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center space-x-2 flex-wrap gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:border-indigo-500"
          >
            <option value="all">All Verticals</option>
            {verticalCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            {categories
              .filter(
                (c) =>
                  c !== 'all' &&
                  !verticalCategories.some((vc) => vc.toLowerCase() === c.toLowerCase())
              )
              .map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
          </select>

          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300"
          >
            <option value="all">All Geos</option>
            <option value="US">United States (US)</option>
            <option value="GB">United Kingdom (GB)</option>
            <option value="CA">Canada (CA)</option>
            <option value="AU">Australia (AU)</option>
            <option value="DE">Germany (DE)</option>
            <option value="BD">Bangladesh (BD)</option>
            <option value="Global">Worldwide (Global)</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="paused">Paused</option>
            {isSuperAdmin && <option value="archived">Archived</option>}
          </select>

          {isSuperAdmin && (
            <select
              value={statsAccountId}
              onChange={(e) => setStatsAccountId(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-indigo-500/40 rounded-xl text-xs text-indigo-200 font-semibold"
              title="হিসাব দেখার অ্যাকাউন্ট নির্বাচন করুন"
            >
              <option value={currentUser.id}>My Own Account ({currentUser.name})</option>
              <option value="all">Network Total (সব অ্যাকাউন্টের মোট)</option>
              {allUsers
                .filter((u) => u.id !== currentUser.id)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role.replace('_', ' ')})
                  </option>
                ))}
            </select>
          )}

          {selectedCategory !== 'all' && (
            <button
              onClick={() => setSelectedCategory('all')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 flex items-center space-x-1"
            >
              <X className="w-3 h-3" />
              <span>Reset Vertical</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Quick Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-slate-900/80 border border-slate-800/80 px-3 py-2 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Campaigns</span>
            <div className="text-sm font-bold text-white font-mono mt-0.5">{filteredOffers.length}</div>
          </div>
          <Layers className="w-4 h-4 text-indigo-400/80" />
        </div>
        <div className="bg-slate-900/80 border border-slate-800/80 px-3 py-2 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Offers</span>
            <div className="text-sm font-bold text-emerald-400 font-mono mt-0.5">
              {filteredOffers.filter((o) => o.status === 'active').length}
            </div>
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-400/80" />
        </div>
        <div className="bg-slate-900/80 border border-slate-800/80 px-3 py-2 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Average Payout</span>
            <div className="text-sm font-bold text-emerald-300 font-mono mt-0.5">
              $
              {(
                filteredOffers.reduce((acc, o) => acc + o.payout, 0) / (filteredOffers.length || 1)
              ).toFixed(2)}
            </div>
          </div>
          <DollarSign className="w-4 h-4 text-emerald-400/80" />
        </div>
        <div className="bg-slate-900/80 border border-slate-800/80 px-3 py-2 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">
              {isSuperAdmin && statsAccountId === 'all' ? 'Network Earned' : 'My Earned (Offers)'}
            </span>
            <div className="text-sm font-bold text-purple-300 font-mono mt-0.5">
              ${filteredOffers.reduce((sum, o) => sum + getAccountOfferStats(o).revenue, 0).toFixed(2)}
            </div>
          </div>
          <TrendingUp className="w-4 h-4 text-purple-400/80" />
        </div>
      </div>

      {/* Offers Container - Zero Horizontal Scroll Stacked View by Default */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {/* Section Header with View Mode Switcher */}
        <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between flex-wrap gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>CPA Offers Marketplace (লাইভ ক্যাম্পেইন তালিকা)</span>
            </span>
            <span className="text-[10px] text-indigo-300 bg-indigo-950/80 border border-indigo-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
              {filteredOffers.length} offers
            </span>
          </div>

          <div className="flex items-center space-x-2 flex-wrap">
            <span className="text-[11px] text-slate-400 hidden sm:inline">ভিউ মোড:</span>
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 space-x-1">
              <button
                type="button"
                onClick={() => setViewLayout('stacked')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                  viewLayout === 'stacked'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                title="উপরে-নিচে সাজানো: ডানে-বামে কোনো স্ক্রোলিং ছাড়াই সব তথ্য উপরে দেখা যাবে"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>কার্ড ভিউ (উপরে-নিচে • নো স্ক্রোল)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('table')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                  viewLayout === 'table'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                title="ওয়াইড টেবিল ভিউ"
              >
                <List className="w-3.5 h-3.5" />
                <span>টেবিল ভিউ</span>
              </button>
            </div>
          </div>
        </div>

        {/* View Mode Notice */}
        <div className="px-3 py-1.5 bg-indigo-950/30 border-b border-indigo-500/20 text-[10px] text-indigo-200/90 flex items-center justify-between flex-wrap gap-2">
          <span>
            ✨ <strong>কমপ্যাক্ট স্মার্ট অফার লিস্ট:</strong> অফারগুলো ছোট ও পরিচ্ছন্ন আকারে উপরে সাজানো — কোনো বাম-ডান স্ক্রোলিং নেই।
          </span>
          <span className="text-[10px] text-slate-400">
            অ্যাডমিন, ম্যানেজার ও পাবলিশার — সকল একাউন্টের জন্যই কমপ্যাক্ট সাইজ সক্রিয়।
          </span>
        </div>

        {/* ================= COMPACT STACKED CARDS VIEW (ZERO HORIZONTAL SCROLL & DENSE HEIGHT) ================= */}
        {viewLayout === 'stacked' ? (
          <div className="p-2 sm:p-2.5 space-y-2">
            {filteredOffers.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs bg-slate-950/40 rounded-xl border border-slate-800">
                কোনো অফার পাওয়া যায়নি। অনুগ্রহ করে ফিল্টার অথবা সার্চ পরিবর্তন করুন।
              </div>
            ) : (
              filteredOffers.map((off) => {
                const isApproved =
                  isSuperAdmin ||
                  off.approvalMode === 'instant' ||
                  off.requiresApplication === false ||
                  (currentUser.approvedOffers || []).includes(off.id);
                const isPending = (currentUser.pendingOffers || []).some((r) => r.offerId === off.id);
                const stats = getAccountOfferStats(off);

                return (
                  <div
                    key={off.id}
                    className="bg-slate-950/80 border border-slate-800/90 hover:border-slate-700/80 hover:bg-slate-950/95 rounded-xl p-2.5 sm:p-3 transition-all shadow-xs space-y-2"
                  >
                    {/* ROW 1: Compact Header (Thumbnail, Badges, Title, Advertiser & Payout) */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      {/* Left: Thumbnail & Offer Metadata */}
                      <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                        <img
                          src={off.image || 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=100'}
                          alt={off.name}
                          className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-700/60"
                        />
                        <div className="min-w-0 flex-1">
                          {/* Badges line */}
                          <div className="flex items-center space-x-1.5 flex-wrap gap-y-0.5">
                            <span className="font-mono font-bold text-indigo-300 text-[10px] px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-500/30">
                              {off.offerCode}
                            </span>
                            <span
                              className={`inline-flex items-center space-x-1 text-[9px] font-semibold px-1.5 py-0.5 rounded ${
                                off.status === 'active'
                                  ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                                  : off.status === 'paused'
                                  ? 'bg-amber-950/80 text-amber-400 border border-amber-500/30'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  off.status === 'active'
                                    ? 'bg-emerald-400 animate-pulse'
                                    : off.status === 'paused'
                                    ? 'bg-amber-400'
                                    : 'bg-slate-400'
                                }`}
                              />
                              <span className="capitalize">{off.status}</span>
                            </span>
                            {isSuperAdmin ? (
                              <span
                                className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                                  off.approvalMode === 'instant' || off.requiresApplication === false
                                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
                                }`}
                                title={
                                  off.approvalMode === 'instant' || off.requiresApplication === false
                                    ? 'Open to all publishers, managers, and referred accounts'
                                    : 'Publishers & managers must request offer access before running'
                                }
                              >
                                {off.approvalMode === 'instant' || off.requiresApplication === false
                                  ? '🔓 Instant Auto'
                                  : '🔒 Req Access'}
                              </span>
                            ) : (
                              <span
                                className={`text-[9px] px-1.5 py-0.5 rounded font-semibold ${
                                  isApproved
                                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                                    : isPending
                                    ? 'bg-amber-950/70 text-amber-300 border border-amber-500/30'
                                    : 'bg-rose-950/60 text-rose-300 border border-rose-500/30'
                                }`}
                              >
                                {isApproved ? '✓ Approved' : isPending ? '⏳ Pending' : '🔒 Request Needed'}
                              </span>
                            )}
                            {off.isPromoted && (
                              <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded text-[9px] font-bold inline-flex items-center space-x-0.5">
                                <Flame className="w-2.5 h-2.5 text-rose-400" />
                                <span>Hot</span>
                              </span>
                            )}
                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-medium ${getCategoryBadgeStyle(off.category)}`}>
                              {off.category}
                            </span>
                          </div>

                          {/* Offer Title & Advertiser */}
                          <div className="flex items-baseline space-x-2 mt-0.5 min-w-0">
                            <button
                              onClick={() => setActiveOfferForDetail(off)}
                              className="font-bold text-white hover:text-indigo-300 transition-colors text-left text-xs sm:text-sm truncate"
                              title="Click for full details modal"
                            >
                              {off.name}
                            </button>
                            <span className="text-[10px] text-indigo-300 shrink-0 hidden md:inline font-mono">
                              Type: <strong className="text-white font-bold">{off.conversionType || off.conversionEvent || 'CPA'}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Compact Payout & Stats */}
                      <div className="flex items-center space-x-2.5 self-end sm:self-center shrink-0 bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                        <div className="text-right">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold block leading-none">Payout</span>
                          <div className="font-mono font-black text-emerald-400 text-sm sm:text-base tabular-nums leading-tight">
                            ${off.payout.toFixed(2)}{' '}
                            <span className="text-[9px] text-slate-400 font-sans font-medium">{off.currency}</span>
                          </div>
                        </div>

                        <div className="h-6 w-px bg-slate-800" />

                        <div className="text-right leading-none space-y-0.5">
                          <div className="font-mono font-bold text-purple-300 text-[10px] tabular-nums">
                            EPC: ${stats.epc.toFixed(2)}
                          </div>
                          <div className="text-[10px] font-mono text-sky-300 font-semibold">
                            CR: {stats.cr.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ROW 2: Compact Inline Targeting Strip & Quick Actions (Zero Scroll) */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-1.5 border-t border-slate-850 text-[11px]">
                      {/* Left: Compact Inline Targeting Chips */}
                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1 text-[10px] text-slate-300 min-w-0">
                        {/* Target Geos */}
                        <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                          <span className="text-slate-400 font-medium text-[9px]">🌍 Geos:</span>
                          {off.countries.slice(0, 3).map((c) => (
                            <span key={c} className="inline-flex items-center space-x-0.5 font-mono text-slate-200">
                              <img
                                src={`https://flagcdn.com/16x12/${c.toLowerCase() === 'global' ? 'un' : c.toLowerCase()}.png`}
                                alt={c}
                                className="w-3 h-2 object-cover rounded-xs"
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              />
                              <span>{c}</span>
                            </span>
                          ))}
                          {off.countries.length > 3 && (
                            <span className="text-slate-400 font-mono text-[9px]">+{off.countries.length - 3}</span>
                          )}
                        </div>

                        {/* Devices */}
                        <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                          <Smartphone className="w-2.5 h-2.5 text-sky-400" />
                          <span>{(off.allowedDevices && off.allowedDevices.length > 0 ? off.allowedDevices.slice(0, 2).join(', ') : 'All Devices')}</span>
                          {off.allowedDevices && off.allowedDevices.length > 2 && (
                            <span className="text-slate-400 font-mono text-[9px]">+{off.allowedDevices.length - 2}</span>
                          )}
                        </div>

                        {/* Allowed Traffic */}
                        <div className="inline-flex items-center space-x-1 bg-emerald-950/50 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          <span className="text-emerald-400 font-bold text-[9px]">✓</span>
                          <span>{(off.allowedTraffic && off.allowedTraffic.length > 0 ? off.allowedTraffic.slice(0, 2).join(', ') : 'Open Traffic')}</span>
                          {off.allowedTraffic && off.allowedTraffic.length > 2 && (
                            <span className="text-emerald-400/70 font-mono text-[9px]">+{off.allowedTraffic.length - 2}</span>
                          )}
                        </div>

                        {/* Goal */}
                        <div className="inline-flex items-center space-x-1 bg-indigo-950/60 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/30 font-semibold text-[10px]">
                          <span>🎯 {off.conversionType || off.conversionEvent || 'CPA'}</span>
                        </div>

                        {/* Isolated Per-Account Clicks, Conversions & Earnings */}
                        <div className="inline-flex items-center space-x-1 bg-emerald-950/40 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/25 font-mono font-semibold text-[10px]">
                          <span>
                            {stats.clicks} Clicks • {stats.conversions} Conv • ${stats.revenue.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Right: Quick Action Buttons */}
                      <div className="flex items-center space-x-1.5 shrink-0 flex-wrap gap-y-1">
                        {isApproved ? (
                          <button
                            onClick={() => openOfferLinkModal(off)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold inline-flex items-center space-x-1 shadow-xs transition-all"
                            title="Customize SubIDs & Postbacks"
                          >
                            <Link2 className="w-3 h-3" />
                            <span>Get Link & SubIDs</span>
                          </button>
                        ) : isPending ? (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-950/70 text-amber-300 border border-amber-500/30 text-[10px] font-semibold inline-flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-amber-400" />
                            <span>Pending</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => setActiveOfferForRequest(off)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold inline-flex items-center space-x-1 shadow-xs transition-all"
                            title="Request access to this offer"
                          >
                            <Send className="w-3 h-3" />
                            <span>Request Access</span>
                          </button>
                        )}

                        {off.previewUrl && (
                          <a
                            href={off.previewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white text-[10px] inline-flex items-center space-x-1 transition-colors border border-slate-700/60"
                            title="Open Landing Page Preview"
                          >
                            <Eye className="w-3 h-3 text-indigo-400" />
                            <span>Preview</span>
                            <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
                          </a>
                        )}

                        <button
                          onClick={() => setActiveOfferForDetail(off)}
                          className="px-2 py-1 rounded-lg bg-slate-850 hover:bg-slate-800 text-slate-300 text-[10px] font-medium transition-colors border border-slate-700/60"
                          title="Full Details"
                        >
                          Details
                        </button>

                        {isSuperAdmin && (
                          <div className="flex items-center space-x-1 pl-1 border-l border-slate-800">
                            <button
                              onClick={() => setIsEditingOffer(off)}
                              className="p-1 rounded bg-slate-850 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700/60"
                              title="Edit Offer"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => setOfferToDelete(off)}
                              className="p-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 transition-colors border border-rose-500/30"
                              title="Delete Offer Permanently"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* ================= TABLE VIEW (ALTERNATIVE FOR WIDE SCREENS) ================= */
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-300 min-w-[1020px]">
              <thead className="bg-slate-950/90 text-slate-400 uppercase text-[9px] font-bold border-b border-slate-800 tracking-wider">
                <tr>
                  <th className="px-2 py-2.5 text-center w-8">Exp</th>
                  <th className="px-2.5 py-2.5">ID & Status</th>
                  <th className="px-2.5 py-2.5">Offer</th>
                  <th className="px-2.5 py-2.5">Countries (Geos)</th>
                  <th className="px-2.5 py-2.5">Devices</th>
                  <th className="px-2.5 py-2.5">Allowed Traffic</th>
                  <th className="px-2.5 py-2.5">Conversion Type</th>
                  <th className="px-2.5 py-2.5 text-right">Payout</th>
                  <th className="px-2.5 py-2.5 text-right">CR% & EPC</th>
                  <th className="px-2.5 py-2.5 text-center">Preview</th>
                  <th className="px-2.5 py-2.5 text-center">Tracking Link</th>
                  <th className="px-2.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-[11px]">
                {filteredOffers.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-8 text-center text-slate-400 text-xs">
                      কোনো অফার পাওয়া যায়নি। অনুগ্রহ করে ফিল্টার অথবা সার্চ পরিবর্তন করুন।
                    </td>
                  </tr>
                ) : (
                  filteredOffers.map((off) => {
                    const isApproved =
                      isSuperAdmin ||
                      off.approvalMode === 'instant' ||
                      off.requiresApplication === false ||
                      (currentUser.approvedOffers || []).includes(off.id);
                    const isPending = (currentUser.pendingOffers || []).some((r) => r.offerId === off.id);
                    const isExpanded = expandedOfferId === off.id;
                    const directTrackingUrl = buildOfferTrackingUrl(off.id);
                    const stats = getAccountOfferStats(off);

                    return (
                      <React.Fragment key={off.id}>
                        <tr
                          className={`hover:bg-slate-800/40 transition-colors ${
                            isExpanded ? 'bg-indigo-950/20 border-l-2 border-l-indigo-500' : ''
                          }`}
                        >
                          {/* Expand Toggle */}
                          <td className="px-2 py-2 text-center align-middle">
                            <button
                              onClick={() => setExpandedOfferId(isExpanded ? null : off.id)}
                              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                              title={isExpanded ? 'Collapse' : 'Expand all details'}
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 text-indigo-400" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                          </td>

                          {/* ID, Status & Approval */}
                          <td className="px-2.5 py-2 align-middle whitespace-nowrap">
                            <div className="font-mono font-bold text-indigo-300 text-[11px]">
                              {off.offerCode}
                            </div>
                            <div className="flex items-center space-x-1.5 mt-0.5">
                              <span
                                className={`inline-flex items-center space-x-1 text-[9px] font-semibold px-1.5 py-0.2 rounded ${
                                  off.status === 'active'
                                    ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                                    : off.status === 'paused'
                                    ? 'bg-amber-950/80 text-amber-400 border border-amber-500/30'
                                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    off.status === 'active'
                                      ? 'bg-emerald-400 animate-pulse'
                                      : off.status === 'paused'
                                      ? 'bg-amber-400'
                                      : 'bg-slate-400'
                                  }`}
                                />
                                <span className="capitalize">{off.status}</span>
                              </span>
                              {isSuperAdmin ? (
                                <span
                                  className={`text-[9px] px-1 py-0.2 rounded font-medium ${
                                    off.approvalMode === 'instant' || off.requiresApplication === false
                                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                                      : 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
                                  }`}
                                >
                                  {off.approvalMode === 'instant' || off.requiresApplication === false
                                    ? '🔓 Instant'
                                    : '🔒 Req'}
                                </span>
                              ) : (
                                <span
                                  className={`text-[9px] px-1 py-0.2 rounded font-semibold ${
                                    isApproved
                                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                                      : isPending
                                      ? 'bg-amber-950/70 text-amber-300 border border-amber-500/30'
                                      : 'bg-rose-950/60 text-rose-300 border border-rose-500/30'
                                  }`}
                                >
                                  {isApproved ? 'Approved' : isPending ? 'Pending' : '🔒 Req'}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Offer & Advertiser */}
                          <td className="px-2.5 py-2 align-middle min-w-[200px] max-w-[250px]">
                            <div className="flex items-center space-x-2.5">
                              <img
                                src={off.image || 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=100'}
                                alt={off.name}
                                className="w-8 h-8 rounded-lg object-cover shrink-0 border border-slate-700/60 shadow-sm"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center space-x-1.5">
                                  <button
                                    onClick={() => setActiveOfferForDetail(off)}
                                    className="font-bold text-white hover:text-indigo-300 transition-colors text-left truncate block text-[11px]"
                                    title={off.name}
                                  >
                                    {off.name}
                                  </button>
                                  {off.isPromoted && (
                                    <span
                                      className="shrink-0 px-1 py-0.2 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded text-[9px] font-bold flex items-center space-x-0.5"
                                      title="Top Promoted Offer"
                                    >
                                      <Flame className="w-2.5 h-2.5 text-rose-400" />
                                      <span>Hot</span>
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center space-x-1.5 text-[9px] text-slate-400 mt-0.5">
                                  <span
                                    className={`px-1.5 py-0.2 rounded border font-medium truncate ${getCategoryBadgeStyle(
                                      off.category
                                    )}`}
                                  >
                                    {off.category}
                                  </span>
                                  <span>•</span>
                                  <span className="truncate text-indigo-300 font-mono font-medium">
                                    {off.conversionType || off.conversionEvent || 'CPA'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Target Countries (Geos) */}
                          <td className="px-2 py-2 align-middle">
                            <div className="flex items-center space-x-1 flex-wrap gap-1 max-w-[120px]">
                              {off.countries.slice(0, 3).map((c) => (
                                <span
                                  key={c}
                                  className="inline-flex items-center space-x-1 bg-slate-950/90 border border-slate-800 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-300 shadow-xs"
                                  title={c}
                                >
                                  <img
                                    src={`https://flagcdn.com/16x12/${
                                      c.toLowerCase() === 'global' ? 'un' : c.toLowerCase()
                                    }.png`}
                                    alt={c}
                                    className="w-3.5 h-2.5 object-cover rounded-xs"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                  <span>{c}</span>
                                </span>
                              ))}
                              {off.countries.length > 3 && (
                                <span
                                  className="text-[9px] text-slate-400 px-1 py-0.5 bg-slate-800/90 border border-slate-700/60 rounded font-mono"
                                  title={off.countries.slice(3).join(', ')}
                                >
                                  +{off.countries.length - 3}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Allowed Devices */}
                          <td className="px-2 py-2 align-middle">
                            <div className="flex items-center space-x-1 flex-wrap gap-1">
                              {off.allowedDevices && off.allowedDevices.length > 0 ? (
                                off.allowedDevices.map((dev) => {
                                  const dLower = dev.toLowerCase();
                                  const isMobile = dLower.includes('mobile') || dLower.includes('ios') || dLower.includes('android');
                                  return (
                                    <span
                                      key={dev}
                                      className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-medium border ${
                                        isMobile
                                          ? 'bg-sky-950/70 border-sky-500/30 text-sky-300'
                                          : 'bg-slate-950/80 border-slate-800 text-slate-300'
                                      }`}
                                    >
                                      {isMobile ? (
                                        <Smartphone className="w-2.5 h-2.5 text-sky-400" />
                                      ) : (
                                        <Monitor className="w-2.5 h-2.5 text-slate-400" />
                                      )}
                                      <span className="truncate max-w-[55px]">
                                        {dev.replace('Mobile ', '').replace('Desktop', 'Desk')}
                                      </span>
                                    </span>
                                  );
                                })
                              ) : (
                                <span className="text-[9px] text-slate-400">All Devices</span>
                              )}
                            </div>
                          </td>

                          {/* Allowed Traffic Sources */}
                          <td className="px-2 py-2 align-middle">
                            <div className="flex items-center space-x-1 flex-wrap gap-1 max-w-[130px]">
                              {off.allowedTraffic && off.allowedTraffic.length > 0 ? (
                                <>
                                  {off.allowedTraffic.slice(0, 2).map((tr) => (
                                    <span
                                      key={tr}
                                      className="px-1.5 py-0.5 bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 rounded text-[9px] font-medium whitespace-nowrap"
                                    >
                                      {tr.replace(' Ads', '').replace(' Traffic', '')}
                                    </span>
                                  ))}
                                  {off.allowedTraffic.length > 2 && (
                                    <span
                                      className="text-[9px] text-slate-400 px-1 py-0.5 bg-slate-800/80 rounded font-mono"
                                      title={off.allowedTraffic.slice(2).join(', ')}
                                    >
                                      +{off.allowedTraffic.length - 2}
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-[9px] text-emerald-400/90 font-mono">Open Traffic</span>
                              )}
                            </div>
                          </td>

                          {/* Conversion Goal / Flow */}
                          <td className="px-2 py-2 align-middle whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 text-[10px] font-medium inline-block">
                              {off.conversionType || off.conversionEvent || 'CPA'}
                            </span>
                          </td>

                          {/* Payout */}
                          <td className="px-2.5 py-2 align-middle text-right whitespace-nowrap">
                            <div className="font-mono font-black text-emerald-400 text-xs tabular-nums">
                              ${off.payout.toFixed(2)}
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono font-medium">{off.currency}</div>
                          </td>

                          {/* Performance: Isolated Account Earn, CR% & EPC */}
                          <td className="px-2.5 py-2 align-middle text-right whitespace-nowrap">
                            <div className="font-mono font-bold text-emerald-300 text-[11px] tabular-nums">
                              Earn: ${stats.revenue.toFixed(2)}
                            </div>
                            <div className="flex items-center justify-end space-x-1 text-[9px] font-mono text-slate-400 mt-0.5">
                              <span className="text-purple-300">EPC: ${stats.epc.toFixed(2)}</span>
                              <span>•</span>
                              <span className="text-sky-300 font-semibold">CR: {stats.cr.toFixed(1)}%</span>
                              <span>•</span>
                              <span title="Clicks / Conversions">
                                {stats.clicks}c/{stats.conversions}cv
                              </span>
                            </div>
                          </td>

                          {/* Preview Landing Page Link */}
                          <td className="px-2 py-2 align-middle text-center whitespace-nowrap">
                            {off.previewUrl ? (
                              <a
                                href={off.previewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[10px] inline-flex items-center space-x-1 transition-colors border border-slate-700/60"
                                title="Landing page preview"
                              >
                                <Eye className="w-3 h-3 text-indigo-400" />
                                <span className="hidden sm:inline">Preview</span>
                                <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
                              </a>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-mono">None</span>
                            )}
                          </td>

                          {/* Tracking Link / Access */}
                          <td className="px-2.5 py-2 align-middle text-center whitespace-nowrap">
                            {isApproved ? (
                              <div className="flex items-center justify-center">
                                <button
                                  onClick={() => openOfferLinkModal(off)}
                                  className="px-2 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold inline-flex items-center space-x-1 shadow-sm shadow-indigo-600/30 transition-all"
                                  title="Customize SubIDs & Postbacks"
                                >
                                  <Link2 className="w-3 h-3" />
                                  <span>Get Link</span>
                                </button>
                              </div>
                            ) : isPending ? (
                              <span className="px-2 py-1 rounded-md bg-amber-950/70 text-amber-300 border border-amber-500/30 text-[10px] font-semibold inline-flex items-center space-x-1">
                                <Clock className="w-3 h-3 text-amber-400" />
                                <span>Pending</span>
                              </span>
                            ) : (
                              <button
                                onClick={() => setActiveOfferForRequest(off)}
                                className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold inline-flex items-center space-x-1 shadow-sm shadow-emerald-600/25 transition-all"
                                title="Request access to this offer"
                              >
                                <Send className="w-3 h-3" />
                                <span>Request</span>
                              </button>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-2.5 py-2 align-middle text-right whitespace-nowrap">
                            <div className="flex items-center justify-end space-x-1">
                              <button
                                onClick={() => setActiveOfferForDetail(off)}
                                className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium transition-colors border border-slate-700/60"
                                title="Full Offer Details Modal"
                              >
                                Details
                              </button>
                              {isSuperAdmin && (
                                <>
                                  <button
                                    onClick={() => setIsEditingOffer(off)}
                                    className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700/60"
                                    title="Edit Offer"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => setOfferToDelete(off)}
                                    className="p-1 rounded-md bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 transition-colors border border-rose-500/30"
                                    title="Delete Offer Permanently"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Expandable Inline Row Drawer */}
                        {isExpanded && (
                          <tr className="bg-slate-950/80 border-b border-indigo-500/30">
                            <td colSpan={12} className="p-3.5">
                              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 text-xs bg-slate-900/95 p-3.5 rounded-xl border border-slate-800 shadow-inner">
                                {/* Col 1: Overview & Rules */}
                                <div className="space-y-2.5">
                                  <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 flex items-center space-x-1">
                                      <Sparkles className="w-3 h-3" />
                                      <span>Campaign Description & Rules</span>
                                    </span>
                                    <p className="text-[11px] text-slate-300 leading-relaxed mt-1">
                                      {off.description || 'No special terms provided. Standard CPA terms apply.'}
                                    </p>
                                  </div>

                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                                      Allowed Traffic Sources:
                                    </span>
                                    <div className="flex flex-wrap gap-1">
                                      {(off.allowedTraffic || ['Facebook Ads', 'Google Ads', 'Native', 'Email']).map(
                                        (t) => (
                                          <span
                                            key={t}
                                            className="px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-[9px] font-medium"
                                          >
                                            ✓ {t}
                                          </span>
                                        )
                                      )}
                                    </div>
                                  </div>

                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                                      Target Geos & Devices:
                                    </span>
                                    <div className="flex flex-wrap gap-1 text-[10px] text-slate-300 font-mono">
                                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                                        Geos: {off.countries.join(', ')}
                                      </span>
                                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                                        Devices: {(off.allowedDevices || ['Desktop', 'Mobile']).join(', ')}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Col 2: Tracking Setup & Links */}
                                <div className="space-y-2.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center space-x-1">
                                    <Link2 className="w-3 h-3" />
                                    <span>Live Tracking Link & Landing Page</span>
                                  </span>

                                  {isApproved ? (
                                    <>
                                      <div>
                                        <label className="text-[10px] text-slate-400 block mb-0.5">
                                          Your Direct Tracking URL:
                                        </label>
                                        <div className="flex items-center space-x-1.5">
                                          <input
                                            type="text"
                                            readOnly
                                            value={directTrackingUrl}
                                            className="flex-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-[10px] font-mono text-indigo-300 select-all"
                                          />
                                          <button
                                            onClick={() => {
                                              navigator.clipboard.writeText(directTrackingUrl);
                                              setCopiedOfferId(off.id);
                                              setTimeout(() => setCopiedOfferId(null), 2000);
                                            }}
                                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold shrink-0 flex items-center space-x-1 shadow-sm"
                                          >
                                            {copiedOfferId === off.id ? (
                                              <>
                                                <Check className="w-3 h-3" />
                                                <span>Copied!</span>
                                              </>
                                            ) : (
                                              <>
                                                <Copy className="w-3 h-3" />
                                                <span>Copy</span>
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </div>

                                      <div className="pt-1 flex items-center space-x-2">
                                        <button
                                          onClick={() => handleTestClick(off.id)}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center space-x-1 transition-colors"
                                        >
                                          <Zap className="w-3 h-3 text-emerald-400" />
                                          <span>Simulate Test Click (+1 Click)</span>
                                        </button>
                                        <button
                                          onClick={() => openOfferLinkModal(off)}
                                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium transition-colors"
                                        >
                                          SubID Builder & Postback
                                        </button>
                                      </div>
                                    </>
                                  ) : (
                                    <div className="p-3 rounded-xl bg-slate-950/90 border border-amber-500/30 space-y-2">
                                      <div className="flex items-center space-x-1.5 text-amber-300 font-bold text-[11px]">
                                        <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                          <span>
                                            {isPending
                                              ? 'Approval Pending (অপেক্ষমান)'
                                              : hasAssignedManager
                                              ? 'Manager Approval Required (ম্যানেজার অ্যাপ্রুভাল প্রয়োজন)'
                                              : 'Admin Approval Required (অ্যাপ্রুভাল প্রয়োজন)'}
                                          </span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 leading-relaxed">
                                          {isPending
                                            ? hasAssignedManager
                                              ? 'আপনার রিকোয়েস্ট আপনার ম্যানেজারের কাছে পাঠানো হয়েছে। অ্যাপ্রুভ হওয়ার সাথে সাথেই এখানে আপনার ট্র্যাকিং লিংক চালু হবে।'
                                              : 'আপনার রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে। অ্যাপ্রুভ হওয়ার সাথে সাথেই এখানে আপনার ট্র্যাকিং লিংক চালু হবে।'
                                            : hasAssignedManager
                                            ? 'এই অফারটি সরাসরি চালানো যাবে না। প্রথমে Request পাঠান, আপনার ম্যানেজার অ্যাপ্রুভ করলে ট্র্যাকিং লিংক পাবেন।'
                                            : 'এই অফারটি সরাসরি চালানো যাবে না। প্রথমে Request পাঠান, অ্যাডমিন অ্যাপ্রুভ করলে ট্র্যাকিং লিংক পাবেন।'}
                                        </p>
                                      {!isPending && (
                                        <button
                                          onClick={() => setActiveOfferForRequest(off)}
                                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold inline-flex items-center space-x-1 shadow-sm"
                                        >
                                          <Send className="w-3 h-3" />
                                          <span>Request Access (আবেদন করুন)</span>
                                        </button>
                                      )}
                                    </div>
                                  )}

                                  {off.previewUrl && (
                                    <div>
                                      <label className="text-[10px] text-slate-400 block mb-0.5">
                                        Advertiser Landing Page:
                                      </label>
                                      <a
                                        href={off.previewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[10px] text-indigo-400 hover:underline flex items-center space-x-1 font-mono break-all"
                                      >
                                        <span>{off.previewUrl}</span>
                                        <ExternalLink className="w-3 h-3 shrink-0" />
                                      </a>
                                    </div>
                                  )}
                                </div>

                                {/* Col 3: Real-Time Performance Stats */}
                                <div className="space-y-2 bg-slate-950/80 p-3 rounded-xl border border-slate-800/80">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 flex items-center space-x-1">
                                    <BarChart3 className="w-3 h-3" />
                                    <span>Campaign Performance Metrics</span>
                                  </span>

                                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                                    <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                                      <span className="text-slate-400 block text-[9px]">
                                        {isSuperAdmin ? 'Total Clicks' : 'My Clicks'}
                                      </span>
                                      <span className="text-sm font-bold text-white font-mono">{stats.clicks}</span>
                                    </div>
                                    <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                                      <span className="text-slate-400 block text-[9px]">
                                        {isSuperAdmin ? 'Unique Clicks' : 'My Unique'}
                                      </span>
                                      <span className="text-sm font-bold text-sky-400 font-mono">
                                        {stats.uniqueClicks}
                                      </span>
                                    </div>
                                    <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                                      <span className="text-slate-400 block text-[9px]">
                                        {isSuperAdmin ? 'Conversions' : 'My Conv.'}
                                      </span>
                                      <span className="text-sm font-bold text-emerald-400 font-mono">
                                        {stats.conversions}
                                      </span>
                                    </div>
                                    <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                                      <span className="text-slate-400 block text-[9px]">
                                        {isSuperAdmin ? 'CR Rate' : 'My Earnings'}
                                      </span>
                                      <span className="text-sm font-bold text-indigo-400 font-mono">
                                        {isSuperAdmin ? `${stats.cr.toFixed(1)}%` : `$${stats.revenue.toFixed(2)}`}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-800/80">
                                    <span>
                                      Payout: <strong className="text-emerald-400">${off.payout.toFixed(2)}</strong>
                                    </span>
                                    <span>
                                      {isSuperAdmin ? 'Network EPC' : 'My EPC'}:{' '}
                                      <strong className="text-purple-300">${stats.epc.toFixed(2)}</strong>
                                    </span>
                                    <span>
                                      Type: <strong className="text-indigo-300 font-mono">{off.conversionType || off.conversionEvent || 'CPA'}</strong>
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tracking Link Generator Modal */}
      {activeOfferForLink && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase font-bold">
                  {activeOfferForLink.offerCode} Tracking Setup
                </span>
                <h3 className="text-sm font-bold text-white mt-0.5">{activeOfferForLink.name}</h3>
              </div>
              <button
                onClick={() => setActiveOfferForLink(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">SubID 1 (Source)</label>
                <input
                  type="text"
                  value={sub1}
                  onChange={(e) => setSub1(e.target.value)}
                  placeholder="e.g. fb_campaign"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400">SubID 2 (Adset/Creative)</label>
                <input
                  type="text"
                  value={sub2}
                  onChange={(e) => setSub2(e.target.value)}
                  placeholder="e.g. creative_02"
                  className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-semibold text-slate-400">Your Unique Tracking Link (Live Updated)</label>
              <div className="mt-1 flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={buildOfferTrackingUrl(activeOfferForLink.id, sub1, sub2)}
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs font-mono text-indigo-300 select-all"
                />
                <button
                  onClick={() => {
                    const finalLink = buildOfferTrackingUrl(activeOfferForLink.id, sub1, sub2);
                    navigator.clipboard.writeText(finalLink);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold flex items-center space-x-1"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="mt-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <p>
                  • Payout:{' '}
                  <strong className="text-emerald-400">
                    ${activeOfferForLink.payout.toFixed(2)} USD
                  </strong>{' '}
                  per {activeOfferForLink.conversionType || activeOfferForLink.conversionEvent || 'conversion'}
                </p>
                <p>
                  • Approval Mode:{' '}
                  <strong className="text-slate-200">
                    {activeOfferForLink.approvalMode.toUpperCase()}
                  </strong>
                </p>
                <p>
                  • Postback URL pattern:{' '}
                  <span className="font-mono text-slate-300 break-all">
                    {getAppOrigin()}/api/postback?click_id={'{sid}'}&payout={activeOfferForLink.payout}&status={'{status}'}
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-end pt-3">
                <button
                  onClick={() => setActiveOfferForLink(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Offer Details Modal */}
      {activeOfferForDetail && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase font-bold">
                  {activeOfferForDetail.offerCode} • {activeOfferForDetail.category}
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">{activeOfferForDetail.name}</h3>
              </div>
              <button onClick={() => setActiveOfferForDetail(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <p className="text-slate-300 leading-relaxed">{activeOfferForDetail.description}</p>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Payout</span>
                  <span className="text-lg font-black text-emerald-400 font-mono">
                    ${activeOfferForDetail.payout.toFixed(2)} USD
                  </span>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Conversion Type</span>
                  <span className="text-base font-bold text-indigo-300 font-mono">
                    {activeOfferForDetail.conversionType || activeOfferForDetail.conversionEvent || 'CPA'}
                  </span>
                </div>
              </div>

              {/* Preview Link */}
              {activeOfferForDetail.previewUrl && (
                <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold mb-1">
                    Preview URL (অফারের Preview Link)
                  </span>
                  <a
                    href={activeOfferForDetail.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline flex items-center space-x-1 font-mono break-all"
                  >
                    <span>{activeOfferForDetail.previewUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              )}

              {/* Allowed Devices */}
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <div>
                  <h4 className="font-bold text-slate-200 text-xs">Allowed Devices</h4>
                  <p className="text-[10px] text-indigo-400 font-medium">Conversions track on these platforms:</p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(activeOfferForDetail.allowedDevices || ['Windows', 'Android', 'iPhone', 'iPad', 'MacOS']).map((dev) => (
                    <span key={dev} className="px-2.5 py-1 bg-slate-900 border border-indigo-500/30 text-indigo-300 rounded-lg font-medium text-[11px] flex items-center space-x-1">
                      <span>✓</span>
                      <span>{dev}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Target Countries */}
              <div>
                <h4 className="font-semibold text-slate-300 mb-1">Target Countries (Geos)</h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeOfferForDetail.countries.map((c) => (
                    <span key={c} className="px-2 py-0.5 bg-slate-800 text-indigo-300 rounded font-mono">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              {/* Allowed Traffic */}
              <div>
                <h4 className="font-semibold text-slate-300 mb-1">Allowed Traffic (অনুমোদিত ট্রাফিক সোর্স)</h4>
                <div className="flex flex-wrap gap-1.5">
                  {(activeOfferForDetail.allowedTraffic || ['Facebook', 'Google', 'TikTok', 'Website']).map((t) => (
                    <span key={t} className="px-2.5 py-1 bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 rounded-lg">
                      ✓ {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Restricted Traffic */}
              {(activeOfferForDetail.restrictedTraffic && activeOfferForDetail.restrictedTraffic.length > 0) && (
                <div>
                  <h4 className="font-semibold text-rose-300 mb-1">Restricted Traffic (নিষিদ্ধ ট্রাফিক সোর্স)</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activeOfferForDetail.restrictedTraffic.map((r) => (
                      <span key={r} className="px-2.5 py-1 bg-rose-950/60 text-rose-300 border border-rose-500/30 rounded-lg">
                        ✕ {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Terms & Conditions */}
              {activeOfferForDetail.termsAndConditions && (
                <div className="p-3.5 bg-amber-950/30 border border-amber-500/30 rounded-xl space-y-1.5">
                  <div className="flex items-center space-x-1.5 text-amber-400 font-bold text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Terms & Conditions (অফারের নিয়ম ও শর্ত)</span>
                  </div>
                  <p className="text-xs text-amber-200/90 whitespace-pre-line leading-relaxed font-sans">
                    {activeOfferForDetail.termsAndConditions}
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 flex justify-end space-x-2">
                <button
                  onClick={() => setActiveOfferForDetail(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium"
                >
                  Close
                </button>
                {(() => {
                  const isApproved =
                    isSuperAdmin ||
                    activeOfferForDetail.approvalMode === 'instant' ||
                    activeOfferForDetail.requiresApplication === false ||
                    (currentUser.approvedOffers || []).includes(activeOfferForDetail.id);
                  const isPending = (currentUser.pendingOffers || []).some((r) => r.offerId === activeOfferForDetail.id);

                  if (isApproved) {
                    return (
                      <button
                        onClick={() => {
                          setActiveOfferForDetail(null);
                          openOfferLinkModal(activeOfferForDetail);
                        }}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold flex items-center space-x-1.5"
                      >
                        <Link2 className="w-4 h-4" />
                        <span>Get Tracking Link</span>
                      </button>
                    );
                  }

                  if (isPending) {
                    return (
                      <span className="px-3.5 py-2 rounded-lg bg-amber-950/70 text-amber-300 border border-amber-500/30 text-xs font-semibold inline-flex items-center space-x-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Application Pending (অপেক্ষমান)</span>
                      </span>
                    );
                  }

                  return (
                    <button
                      onClick={() => {
                        setActiveOfferForDetail(null);
                        setActiveOfferForRequest(activeOfferForDetail);
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold flex items-center space-x-1.5 shadow-md shadow-emerald-600/30"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Request Access (আবেদন করুন)</span>
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Offer Modal (Admin only) */}
      {(isCreatingOffer || isEditingOffer) && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Layers className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  {isEditingOffer ? `Edit Offer: ${isEditingOffer.offerCode}` : 'Create New CPA Offer'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsCreatingOffer(false);
                  setIsEditingOffer(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="mt-4 space-y-4 text-xs">
              {/* Offer Title */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Offer Title (অফারের নাম) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  defaultValue={isEditingOffer?.name || ''}
                  required
                  placeholder="e.g. Crypto Signals VIP Masterclass"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Offer Code & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">Offer Code</label>
                  <input
                    type="text"
                    name="offerCode"
                    defaultValue={isEditingOffer?.offerCode || `CD-${Math.floor(100 + Math.random() * 900)}`}
                    required
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">Vertical / Category</label>
                  <select
                    name="category"
                    defaultValue={isEditingOffer?.category || verticalCategories[0] || 'SOI'}
                    required
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    {verticalCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    {isEditingOffer?.category &&
                      !verticalCategories.some(
                        (cat) => cat.toLowerCase() === isEditingOffer.category.toLowerCase()
                      ) && (
                        <option value={isEditingOffer.category}>{isEditingOffer.category}</option>
                      )}
                  </select>
                </div>
              </div>

              {/* Conversion Type – CPA, CPL, CPS, CPI ইত্যাদি */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-300 block">
                    Conversion Type (কনভার্সন টাইপ – CPA, CPL, CPS, CPI ইত্যাদি) <span className="text-rose-400">*</span>
                  </label>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowManageConvTypes((prev) => !prev)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border flex items-center space-x-1 transition ${
                        showManageConvTypes
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-slate-950 text-indigo-300 border-indigo-500/40 hover:bg-indigo-600/20'
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      <span>{showManageConvTypes ? 'Close' : 'Add / Delete Types'}</span>
                    </button>
                  )}
                </div>

                {isSuperAdmin && showManageConvTypes && (
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-indigo-500/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-indigo-200">
                        Conversion Type যোগ বা ডিলিট করুন
                      </span>
                      <button
                        type="button"
                        onClick={handleResetConvTypes}
                        className="text-[10px] text-slate-400 hover:text-indigo-300 underline"
                      >
                        Restore Defaults
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newConvTypeInput}
                        onChange={(e) => setNewConvTypeInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddConvType();
                          }
                        }}
                        placeholder="নতুন Conversion Type লিখুন (যেমন: FTD, COD, CPC, RevShare)..."
                        className="flex-1 px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddConvType}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center space-x-1 shrink-0"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add</span>
                      </button>
                    </div>
                    {convTypeNotice && (
                      <div
                        className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                          convTypeNotice.type === 'success'
                            ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                            : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {convTypeNotice.text}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {conversionTypes.map((type) => (
                        <div
                          key={type}
                          className="flex items-center space-x-1 pl-2 pr-1 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[11px] text-slate-200"
                        >
                          <span>{type}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteConvType(type)}
                            title={`Delete ${type}`}
                            className="p-0.5 rounded text-rose-400 hover:text-white hover:bg-rose-600 transition"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {Array.from(
                    new Set(
                      formConversionType && !conversionTypes.includes(formConversionType)
                        ? [...conversionTypes, formConversionType]
                        : conversionTypes
                    )
                  ).map((type) => {
                    const isSelected = formConversionType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFormConversionType(type)}
                        className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all border ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Offer URL – Tracking বা Affiliate Link */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-semibold text-slate-300 block">
                    Offer URL – Tracking বা Affiliate Link <span className="text-rose-400">*</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] text-slate-500">Quick macro:</span>
                    {[
                      { label: '+ sub1={click_id}', tag: 'sub1={click_id}' },
                      { label: '+ s1={click_id}', tag: 's1={click_id}' },
                      { label: '+ aff_sub={click_id}', tag: 'aff_sub={click_id}' },
                      { label: '+ sub1={sid}', tag: 'sub1={sid}' },
                    ].map((m) => (
                      <button
                        key={m.tag}
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('offer-url-input') as HTMLInputElement | null;
                          if (!el) return;
                          const val = el.value.trim();
                          if (!val) return;
                          const sep = val.includes('?') ? '&' : '?';
                          el.value = `${val}${sep}${m.tag}`;
                        }}
                        className="px-1.5 py-0.5 rounded bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-700/40 font-mono text-[10px] transition"
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="offer-url-input"
                    type="text"
                    name="offerUrl"
                    defaultValue={isEditingOffer?.offerUrl || ''}
                    required
                    placeholder="https://flexmediax-link.com/click?offer_id=123&aff_id=456&sub1={click_id}"
                    className="w-full pl-3 pr-8 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500"
                  />
                  <Link2 className="w-4 h-4 text-slate-500 absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  FlexMediaX বা CPAJunkie থেকে নেওয়া লিংক দিন—ভিজিটর ক্লিক করলে আমাদের সার্ভার অটোমেটিক ইউনিক <code className="text-indigo-300">click_id</code> পাঠিয়ে দেবে।
                </p>
              </div>

              {/* Preview URL – অফারের Preview Link (যদি থাকে) */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Preview URL – অফারের Preview Link (যদি থাকে)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="previewUrl"
                    defaultValue={isEditingOffer?.previewUrl || ''}
                    placeholder="https://brand.com/landing-page"
                    className="w-full pl-3 pr-8 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500"
                  />
                  <ExternalLink className="w-4 h-4 text-slate-500 absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  পাবলিশাররা অফারটি প্রিভিউ দেখার জন্য ল্যান্ডিং পেজের লিঙ্ক।
                </p>
              </div>

              {/* Payout & Status & Approval Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">Payout ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    name="payout"
                    defaultValue={isEditingOffer?.payout || 25.0}
                    required
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-emerald-400 font-mono font-bold text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">Status</label>
                  <select
                    name="status"
                    defaultValue={isEditingOffer?.status || 'active'}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">Approval Mode</label>
                  <select
                    name="approvalMode"
                    defaultValue={isEditingOffer?.approvalMode || 'instant'}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="instant">Instant Auto</option>
                    <option value="manual">Manual Review</option>
                    <option value="auto_period">Auto Hold (3d)</option>
                  </select>
                </div>
              </div>

              {/* Allowed Devices */}
              <div className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-200 block">Allowed Devices</label>
                  <p className="text-[10px] text-indigo-400 font-medium">Conversions track on these platforms:</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                  {DEVICE_OPTIONS.map((dev) => {
                    const isChecked = formDevices.includes(dev);
                    return (
                      <button
                        key={dev}
                        type="button"
                        onClick={() => {
                          if (isChecked) {
                            if (formDevices.length > 1) {
                              setFormDevices(formDevices.filter((d) => d !== dev));
                            }
                          } else {
                            setFormDevices([...formDevices, dev]);
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all border ${
                          isChecked
                            ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50 shadow-sm'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                        }`}
                      >
                        <span>{isChecked ? '✓' : '+'}</span>
                        <span>{dev}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Allowed Traffic */}
              <div className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-200 block">Allowed Traffic (অনুমোদিত ট্রাফিক সোর্স)</label>
                  <p className="text-[10px] text-slate-400">Traffic Source – Facebook, Google, TikTok, Website ইত্যাদি</p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {TRAFFIC_OPTIONS.map((src) => {
                    const isChecked = formAllowedTraffic.includes(src);
                    return (
                      <button
                        key={src}
                        type="button"
                        onClick={() => {
                          if (isChecked) {
                            setFormAllowedTraffic(formAllowedTraffic.filter((s) => s !== src));
                          } else {
                            setFormAllowedTraffic([...formAllowedTraffic, src]);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center space-x-1 transition-all border ${
                          isChecked
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                        }`}
                      >
                        <span>{isChecked ? '✓' : '+'}</span>
                        <span>{src}</span>
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={customTrafficInput}
                  onChange={(e) => setCustomTrafficInput(e.target.value)}
                  placeholder="অন্যান্য অনুমোদিত ট্রাফিক থাকলে কমা দিয়ে লিখুন (e.g. YouTube, Telegram, Pinterest)..."
                  className="w-full mt-1.5 px-3 py-1.5 bg-slate-900 border border-slate-700/80 rounded-lg text-slate-200 text-xs placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Restricted Traffic */}
              <div className="p-3.5 bg-rose-950/10 rounded-xl border border-rose-500/20 space-y-2">
                <div>
                  <label className="text-[11px] font-bold text-rose-300 block">Restricted Traffic (নিষিদ্ধ ট্রাফিক সোর্স)</label>
                  <p className="text-[10px] text-rose-300/70">এই ট্রাফিকগুলো কঠোরভাবে নিষিদ্ধ:</p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {RESTRICTED_OPTIONS.map((res) => {
                    const isChecked = formRestrictedTraffic.includes(res);
                    return (
                      <button
                        key={res}
                        type="button"
                        onClick={() => {
                          if (isChecked) {
                            setFormRestrictedTraffic(formRestrictedTraffic.filter((r) => r !== res));
                          } else {
                            setFormRestrictedTraffic([...formRestrictedTraffic, res]);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center space-x-1 transition-all border ${
                          isChecked
                            ? 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
                        }`}
                      >
                        <span>{isChecked ? '✕' : '+'}</span>
                        <span>{res}</span>
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={customRestrictedInput}
                  onChange={(e) => setCustomRestrictedInput(e.target.value)}
                  placeholder="অন্যান্য নিষিদ্ধ ট্রাফিক থাকলে কমা দিয়ে লিখুন..."
                  className="w-full mt-1.5 px-3 py-1.5 bg-slate-900 border border-slate-700/80 rounded-lg text-slate-200 text-xs placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              {/* Target Geos */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Allowed Geos / Countries (কমা দিয়ে দেশের কোড দিন, e.g. US, GB, CA, AU, BD)
                </label>
                <input
                  type="text"
                  name="countries"
                  defaultValue={isEditingOffer?.countries.join(', ') || 'US, GB, CA, AU'}
                  required
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 uppercase font-mono text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Terms & Conditions – অফারের নিয়ম ও শর্ত */}
              <div>
                <label className="text-[11px] font-semibold text-amber-300 block mb-1">
                  Terms & Conditions – অফারের নিয়ম ও শর্ত
                </label>
                <textarea
                  name="termsAndConditions"
                  rows={3}
                  defaultValue={
                    isEditingOffer?.termsAndConditions ||
                    '১. কোনো প্রকার বট, প্রক্সি বা ভিপিএন ট্রাফিক গ্রহণযোগ্য নয়।\n২. ফেক বা ফ্রড লিড পাওয়া গেলে পেমেন্ট বাতিল ও অ্যাকাউন্ট ব্যান হতে পারে।\n৩. শুধুমাত্র অনুমোদিত ট্রাফিক সোর্স থেকেই ট্রাফিক পাঠাতে হবে।'
                  }
                  placeholder="অফারের নিয়ম ও শর্তাবলী লিখুন..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Offer Image */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Offer Image (Upload from phone/PC)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        const hiddenInput = document.getElementById('image-url') as HTMLInputElement;
                        if (hiddenInput) hiddenInput.value = reader.result as string;
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-300 text-xs"
                />
                <input
                  type="hidden"
                  id="image-url"
                  name="image"
                  defaultValue={isEditingOffer?.image || ''}
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Description (বিবরণ)</label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={isEditingOffer?.description || ''}
                  placeholder="অফারের বিস্তারিত বিবরণ লিখুন..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingOffer(false);
                    setIsEditingOffer(null);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-lg shadow-indigo-600/30"
                >
                  {isEditingOffer ? 'Save Changes' : 'Create Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import API Offers Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-sm font-bold text-white mb-2">Import Offers via Authorized Network API</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Synchronize approved CPA feeds and campaigns using documented API endpoints and authorized token credentials.
            </p>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-slate-300 text-[11px]">
                Feed: https://api.advertiser-network.com/v2/offers/feed?auth=token_cd_live
              </div>
              <div className="flex items-center space-x-2 text-emerald-400 text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified 1 live campaign ready to synchronize</span>
              </div>
            </div>
            <div className="mt-5 flex justify-end space-x-2">
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="px-3.5 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleSimulateApiImport}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
              >
                Sync Offers Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Access & Notice Board Modal */}
      {activeOfferForRequest && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center space-x-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Offer Access Notice Board • রিকোয়েস্ট অ্যাক্সেস ও নটিশ</span>
                </span>
                <h3 className="text-sm font-bold text-white mt-1">
                  {activeOfferForRequest.name}
                </h3>
              </div>
              <button
                onClick={() => {
                  setActiveOfferForRequest(null);
                  setRequestMessage('');
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Applicant Identity Card (Manager or User Name and ID) */}
              <div className="p-3.5 bg-slate-950/90 rounded-xl border border-indigo-500/25 space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase font-bold text-indigo-400 tracking-wider">
                  <span>Applicant Information (আবেদনকারীর পরিচয়)</span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-mono">
                    ID: #{currentUser.accountNumber || (currentUser.role === 'super_admin' ? 100 : 570)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-400 block text-[10px]">User / Manager Name:</span>
                    <span className="font-bold text-white text-xs">{currentUser.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Account ID (ইউজার আইডি):</span>
                    <span className="font-mono font-bold text-emerald-400">
                      #{currentUser.accountNumber || (currentUser.role === 'super_admin' ? 100 : 570)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Role (অ্যাকাউন্ট টাইপ):</span>
                    <span className="font-semibold text-slate-300 capitalize">{currentUser.role.replace('_', ' ')}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Email Address:</span>
                    <span className="font-mono text-slate-300 text-[10px] truncate block">{currentUser.email}</span>
                  </div>
                </div>
              </div>

              {/* Offer Summary Card */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px]">
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src={activeOfferForRequest.image || 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=100'}
                    alt={activeOfferForRequest.name}
                    className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono text-indigo-400 uppercase font-semibold">
                      {activeOfferForRequest.offerCode} • {activeOfferForRequest.category}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono font-medium">{activeOfferForRequest.conversionType || activeOfferForRequest.conversionEvent || 'CPA'}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-2">
                  <div className="text-sm font-black text-emerald-400 font-mono">
                    ${activeOfferForRequest.payout.toFixed(2)} USD
                  </div>
                  <div className="text-[9px] text-slate-400">Payout per lead</div>
                </div>
              </div>

              {/* Message / Notice Textarea */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between mb-1.5">
                  <span>Notice / Traffic Source & Details (আপনার বার্তা বা ট্রাফিকের বিবরণ)</span>
                  <span className="text-[10px] text-slate-400">Optional</span>
                </label>
                <textarea
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  placeholder={
                    hasAssignedManager
                      ? 'আপনার ম্যানেজারের জন্য কিছু বলুন (যেমন: আপনার ট্রাফিক সোর্স, প্রচার পদ্ধতি বা আনুমানিক ডেইলি লিড সংখ্যা)...'
                      : 'অ্যাডমিনের জন্য কিছু বলুন (যেমন: আপনার ট্রাফিক সোর্স, প্রচার পদ্ধতি বা আনুমানিক ডেইলি লিড সংখ্যা)...'
                  }
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-2 border-t border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveOfferForRequest(null);
                    setRequestMessage('');
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium text-xs transition-colors"
                >
                  Cancel (বন্ধ করুন)
                </button>
                <button
                  type="button"
                  onClick={handleRequestAccess}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Request (আবেদন পাঠান)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (Admin only, iframe-safe) */}
      {offerToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start space-x-3 text-rose-400 mb-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 shrink-0">
                <Trash2 className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Permanently Delete Offer?</h3>
                <span className="text-[11px] text-rose-300/80 font-mono">
                  {offerToDelete.offerCode} • {offerToDelete.name}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/70 p-3 rounded-xl border border-slate-800 mb-4">
              এই অফারটি স্থায়ীভাবে মুছে ফেলা হবে। অ্যাডমিন প্যানেল, ম্যানেজার ও পাবলিশার অ্যাকাউন্ট সহ পুরো প্ল্যাটফর্ম থেকে অফারটি রিমুভ হয়ে যাবে এবং আর কখনোই ফিরে আসবে না।
            </p>

            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setOfferToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
              >
                Cancel (বাতিল)
              </button>
              <button
                type="button"
                onClick={() => confirmDeleteOffer(offerToDelete)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-rose-600/30 transition-colors"
              >
                Yes, Delete Permanently (মুছে ফেলুন)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
