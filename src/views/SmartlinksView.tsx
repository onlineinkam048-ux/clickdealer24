import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  Search,
  Filter,
  Plus,
  Copy,
  Check,
  Globe,
  Smartphone,
  Laptop,
  AlertTriangle,
  Info,
  Layers,
  ArrowRight,
  TrendingUp,
  Percent,
  DollarSign,
  ShieldCheck,
  ShieldAlert,
  Edit2,
  Trash2,
  X,
  RotateCw,
  Sparkles,
  CheckCircle,
  Link2,
  LayoutGrid,
  List,
  Upload,
  Image as ImageIcon,
  Lock,
  Send,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { Smartlink, User, PendingSmartlinkRequest, TrackingClick, Conversion } from '../types';
import {
  getAllSmartlinks,
  saveSmartlink,
  deleteSmartlink,
  subscribeToStore,
  getAllClicks,
  getAllConversions,
  getAllUsers,
  getCurrentUser,
  requestSmartlinkAccess,
  approveSmartlinkAccess,
  rejectSmartlinkAccess,
  getAppOrigin,
  sanitizeExternalUrl,
  getVerticalCategories,
  addVerticalCategory,
  deleteVerticalCategory,
  getConversionTypes,
} from '../lib/storage';

interface SmartlinksViewProps {
  currentUser: User;
  onNavigate?: (view: string) => void;
}

export const SmartlinksView: React.FC<SmartlinksViewProps> = ({ currentUser, onNavigate }) => {
  const [liveUser, setLiveUser] = useState<User>(() => getCurrentUser() || currentUser);
  const [smartlinks, setSmartlinks] = useState<Smartlink[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVertical, setSelectedVertical] = useState('ALL');
  const [selectedDeviceFilter, setSelectedDeviceFilter] = useState('ALL');
  
  // Link Generation Modal
  const [selectedForLink, setSelectedForLink] = useState<Smartlink | null>(null);
  const [sub1, setSub1] = useState('');
  const [sub2, setSub2] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [viewLayout, setViewLayout] = useState<'stacked' | 'grid'>('stacked');

  // Details Modal
  const [selectedForDetails, setSelectedForDetails] = useState<Smartlink | null>(null);

  // Admin Create / Edit Modal
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingSmartlink, setEditingSmartlink] = useState<Smartlink | null>(null);
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formVertical, setFormVertical] = useState('Dating / Adult');
  const [formPayoutModel, setFormPayoutModel] = useState('PREMIUM SMARTLINK Free SignUp');
  const [formGeos, setFormGeos] = useState('US, CA, UK, AU, DE');
  const [formAllowedDevices, setFormAllowedDevices] = useState<string[]>([
    'Windows',
    'Android',
    'iPhone',
    'iPad',
    'MacOS',
  ]);
  const [formAllowedTraffic, setFormAllowedTraffic] = useState<string[]>([
    'Facebook',
    'TikTok',
    'Google Ads',
    'Social',
    'Native',
    'Email',
  ]);
  const [formRestrictedTraffic, setFormRestrictedTraffic] = useState<string[]>([
    'Bot / Fraud',
    'Incentivized',
    'Misleading / Spam',
  ]);
  const [formFallbackUrl, setFormFallbackUrl] = useState('');
  const [formEpc, setFormEpc] = useState('0.45');
  const [formCr, setFormCr] = useState('8.5');
  const [formOfferCount, setFormOfferCount] = useState('35');
  const [formDescription, setFormDescription] = useState('');
  const [formTerms, setFormTerms] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formExternalUrl, setFormExternalUrl] = useState('');
  const [formStatus, setFormStatus] = useState<'active' | 'paused'>('active');
  const [formApprovalMode, setFormApprovalMode] = useState<'instant' | 'manual'>('manual');

  // Delete modal
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const smartlinkImageInputRef = useRef<HTMLInputElement>(null);

  // Access request modal & notice state
  const [activeSmartlinkForRequest, setActiveSmartlinkForRequest] = useState<Smartlink | null>(null);
  const [requestMessage, setRequestMessage] = useState('');
  const [requestSuccessNotice, setRequestSuccessNotice] = useState<string | null>(null);

  const isAdmin = liveUser.role === 'super_admin';
  const hasAssignedManager =
    liveUser.role === 'publisher' &&
    Boolean(liveUser.assignedManagerId || liveUser.referredByManagerId);

  const [clicks, setClicks] = useState<TrackingClick[]>(() => getAllClicks());
  const [conversions, setConversions] = useState<Conversion[]>(() => getAllConversions());
  const [allUsers, setAllUsers] = useState<User[]>(() => getAllUsers());
  const [statsAccountId, setStatsAccountId] = useState<string>(currentUser.id);
  const [verticalCategories, setVerticalCategories] = useState<string[]>(() => getVerticalCategories());
  const [conversionTypes, setConversionTypes] = useState<string[]>(() => getConversionTypes());
  const [showManageVerticals, setShowManageVerticals] = useState(false);
  const [newVerticalName, setNewVerticalName] = useState('');

  useEffect(() => {
    const load = () => {
      setLiveUser(getCurrentUser() || currentUser);
      setSmartlinks(getAllSmartlinks());
      setClicks(getAllClicks());
      setConversions(getAllConversions());
      setAllUsers(getAllUsers());
      setVerticalCategories(getVerticalCategories());
      setConversionTypes(getConversionTypes());
    };
    load();
    const unsub = subscribeToStore(load);
    return () => unsub();
  }, [currentUser.id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAddVertical = () => {
    const res = addVerticalCategory(newVerticalName, currentUser);
    showToast(res.message);
    if (res.success) {
      setNewVerticalName('');
      setVerticalCategories(res.categories);
    }
  };

  const handleDeleteVertical = (name: string) => {
    const res = deleteVerticalCategory(name, currentUser);
    showToast(res.message);
    if (res.success) {
      setVerticalCategories(res.categories);
      if (selectedVertical.toLowerCase() === name.toLowerCase()) {
        setSelectedVertical('ALL');
      }
    }
  };

  const verticalsList = ['ALL', ...verticalCategories];

  const matchesSmartlinkVertical = (slVertical: string, filterVert: string) => {
    if (filterVert === 'ALL') return true;
    const sv = (slVertical || '').toLowerCase();
    const fv = filterVert.toLowerCase();
    if (sv === fv || sv.includes(fv) || fv.includes(sv)) return true;
    if (fv.includes('crypto') && sv.includes('crypto')) return true;
    if (fv.includes('finance') && sv.includes('finance')) return true;
    if (fv.includes('gaming') && sv.includes('gaming')) return true;
    if (fv.includes('nutra') && sv.includes('nutra')) return true;
    if (fv.includes('commerce') && sv.includes('commerce')) return true;
    if (fv.includes('software') && sv.includes('utilities')) return true;
    return false;
  };

  const filteredSmartlinks = smartlinks.filter((sl) => {
    const matchesSearch =
      sl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sl.smartlinkCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sl.vertical.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sl.targetGeos.some((g) => g.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesVertical = matchesSmartlinkVertical(sl.vertical, selectedVertical);

    const matchesDevice =
      selectedDeviceFilter === 'ALL' ||
      sl.allowedDevices.some((d) => d.toLowerCase().includes(selectedDeviceFilter.toLowerCase()));

    return matchesSearch && matchesVertical && matchesDevice;
  });

  const getAccountSmartlinkStats = (sl: Smartlink) => {
    const targetId = isAdmin ? statsAccountId : liveUser.id;
    const matchSl = (offerId: string) => offerId === sl.id || offerId === sl.smartlinkCode;
    const slClicks = clicks.filter(
      (c) => matchSl(c.offerId) && (targetId === 'all' || c.publisherId === targetId)
    );
    const slConvs = conversions.filter(
      (c) => matchSl(c.offerId) && (targetId === 'all' || c.publisherId === targetId)
    );
    const approvedConvs = slConvs.filter((c) => c.status === 'approved');
    const rev = approvedConvs.reduce((sum, c) => sum + c.payout, 0);
    const clkLen = slClicks.length;
    return {
      clicks: clkLen,
      conversions: slConvs.length,
      approvedConversions: approvedConvs.length,
      revenue: rev,
      epc: clkLen > 0 ? rev / clkLen : 0,
      cr: clkLen > 0 ? (approvedConvs.length / clkLen) * 100 : 0,
    };
  };

  // KPI Calculations (strictly scoped to selected account / own account)
  const activeCount = smartlinks.filter((s) => s.status === 'active').length;
  const scopedSlTotals = smartlinks.reduce(
    (acc, sl) => {
      const st = getAccountSmartlinkStats(sl);
      acc.clicks += st.clicks;
      acc.conversions += st.conversions;
      acc.approvedConversions += st.approvedConversions;
      acc.revenue += st.revenue;
      return acc;
    },
    { clicks: 0, conversions: 0, approvedConversions: 0, revenue: 0 }
  );
  const scopedEpc =
    scopedSlTotals.clicks > 0 ? (scopedSlTotals.revenue / scopedSlTotals.clicks).toFixed(2) : '0.00';
  const scopedCr =
    scopedSlTotals.clicks > 0
      ? ((scopedSlTotals.approvedConversions / scopedSlTotals.clicks) * 100).toFixed(1)
      : '0.0';
  const totalPooledOffers = smartlinks.reduce((acc, s) => acc + s.activeOfferCount, 0);

  const getSmartlinkPayoutLabel = (sl: Smartlink) => {
    const val = (sl.payoutModel || '').trim();
    if (!val || val === 'CPA / CPL' || val === 'Revenue Share') {
      return 'PREMIUM SMARTLINK Free SignUp';
    }
    return val;
  };

  // Open Creator
  const handleOpenCreate = () => {
    setEditingSmartlink(null);
    setFormName('');
    setFormCode('');
    setFormVertical('Dating / Adult');
    setFormPayoutModel('PREMIUM SMARTLINK Free SignUp');
    setFormGeos('US, CA, UK, AU, DE, FR, IT, ES');
    setFormAllowedDevices(['Windows', 'Android', 'iPhone', 'iPad', 'MacOS']);
    setFormAllowedTraffic(['Facebook', 'TikTok', 'Google Ads', 'Social', 'Native', 'Email']);
    setFormRestrictedTraffic(['Bot / Fraud', 'Incentivized', 'Misleading / Spam']);
    setFormFallbackUrl('');
    setFormEpc('0.45');
    setFormCr('8.5');
    setFormOfferCount('32');
    setFormDescription(
      'AI dynamic auto-rotator linking top converting direct offers based on real-time user geo, device OS, and carrier parameters.'
    );
    setFormTerms('Real traffic only. No bots, emulators, or misleading deceptive promises.');
    setFormImage('https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80');
    setFormExternalUrl('');
    setFormStatus('active');
    setFormApprovalMode('manual');
    setIsEditorOpen(true);
  };

  // Open Editor
  const handleOpenEdit = (sl: Smartlink) => {
    setEditingSmartlink(sl);
    setFormName(sl.name);
    setFormCode(sl.smartlinkCode);
    setFormVertical(sl.vertical);
    setFormPayoutModel(getSmartlinkPayoutLabel(sl));
    setFormGeos(sl.targetGeos.join(', '));
    setFormAllowedDevices(sl.allowedDevices);
    setFormAllowedTraffic(sl.allowedTraffic);
    setFormRestrictedTraffic(sl.restrictedTraffic);
    setFormFallbackUrl(sl.fallbackUrl || '');
    setFormEpc(sl.epc.toString());
    setFormCr(sl.cr.toString());
    setFormOfferCount(sl.activeOfferCount.toString());
    setFormDescription(sl.description);
    setFormTerms(sl.termsAndConditions || '');
    setFormImage(sl.image || '');
    setFormExternalUrl(sl.externalBaseUrl || '');
    setFormStatus(sl.status === 'paused' ? 'paused' : 'active');
    setFormApprovalMode(sl.approvalMode === 'instant' || sl.requiresApplication === false ? 'instant' : 'manual');
    setIsEditorOpen(true);
  };

  const handleSmartlinkImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('অনুগ্রহ করে 2MB-এর কম সাইজের ছবি নির্বাচন করুন।');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setFormImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast('অনুগ্রহ করে Smartlink-এর নাম লিখুন।');
      return;
    }

    const geos = formGeos
      .split(',')
      .map((g) => g.trim().toUpperCase())
      .filter(Boolean);

    const cleanedExternalUrl = formExternalUrl.trim()
      ? sanitizeExternalUrl(formExternalUrl.trim())
      : undefined;

    const res = saveSmartlink(
      {
        id: editingSmartlink ? editingSmartlink.id : undefined,
        smartlinkCode: formCode.trim().toUpperCase() || undefined,
        name: formName.trim(),
        vertical: formVertical,
        payoutModel: formPayoutModel,
        targetGeos: geos.length ? geos : ['ALL'],
        allowedDevices: formAllowedDevices,
        allowedTraffic: formAllowedTraffic,
        restrictedTraffic: formRestrictedTraffic,
        fallbackUrl: formFallbackUrl.trim() ? sanitizeExternalUrl(formFallbackUrl.trim()) : '',
        epc: parseFloat(formEpc) || 0.4,
        cr: parseFloat(formCr) || 7.0,
        activeOfferCount: parseInt(formOfferCount, 10) || 20,
        status: formStatus,
        approvalMode: formApprovalMode,
        requiresApplication: formApprovalMode !== 'instant',
        description: formDescription.trim(),
        termsAndConditions: formTerms.trim(),
        image: formImage.trim() || undefined,
        externalBaseUrl: cleanedExternalUrl,
      },
      liveUser
    );

    if (res.success) {
      showToast(res.message);
      setIsEditorOpen(false);
    } else {
      showToast(res.message);
    }
  };

  const handleDelete = (id: string) => {
    const res = deleteSmartlink(id, liveUser);
    if (res.success) {
      showToast(res.message);
      setDeletingId(null);
    } else {
      showToast(res.message);
    }
  };

  const openSmartlinkLinkModal = (sl: Smartlink) => {
    const isSlApproved =
      isAdmin ||
      sl.approvalMode === 'instant' ||
      sl.requiresApplication === false ||
      (liveUser.approvedSmartlinks || []).includes(sl.id);
    if (!isSlApproved) {
      setActiveSmartlinkForRequest(sl);
      return;
    }
    setSelectedForLink(sl);
    setSub1('');
    setSub2('');
  };

  const handleRequestSmartlinkAccess = () => {
    if (activeSmartlinkForRequest) {
      requestSmartlinkAccess(liveUser.id, activeSmartlinkForRequest.id, requestMessage);
      setRequestSuccessNotice(
        `Request submitted for ${activeSmartlinkForRequest.name}! ${
          hasAssignedManager
            ? 'আপনার ম্যানেজারের অনুমোদনের (Manager Approval) জন্য অপেক্ষমান।'
            : 'Waiting for Admin approval.'
        }`
      );
      setActiveSmartlinkForRequest(null);
      setRequestMessage('');
      setTimeout(() => setRequestSuccessNotice(null), 4000);
    }
  };

  const handleApproveSmartlinkRequest = (userId: string, smartlinkId: string) => {
    approveSmartlinkAccess(userId, smartlinkId, liveUser);
    showToast('Smartlink অ্যাক্সেস অ্যাপ্রুভ করা হয়েছে!');
  };

  const handleRejectSmartlinkRequest = (userId: string, smartlinkId: string) => {
    rejectSmartlinkAccess(userId, smartlinkId, liveUser);
    showToast('Smartlink রিকোয়েস্ট বাতিল করা হয়েছে।');
  };

  // Generate Tracking Link strictly for the currently logged-in account (Admin / Manager / Publisher)
  const getGeneratedUrl = (sl: Smartlink) => {
    const pubId = liveUser.id;
    let url = `${getAppOrigin()}/go/${sl.smartlinkCode}?aff=${pubId}`;
    if (sub1.trim()) url += `&sub1=${encodeURIComponent(sub1.trim())}`;
    if (sub2.trim()) url += `&sub2=${encodeURIComponent(sub2.trim())}`;
    return url;
  };

  const handleCopyLink = (sl: Smartlink) => {
    const url = getGeneratedUrl(sl);
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const toggleArrayItem = (list: string[], item: string, setter: (val: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-emerald-600 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 border border-emerald-400/30 text-sm animate-bounce">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-900/30 p-6 rounded-2xl relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-gradient-to-l from-indigo-500/10 to-transparent pointer-events-none" />
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shadow-inner">
              <Zap className="w-6 h-6 fill-indigo-400" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              SMARTLINKS ENGINE
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                AI Dynamic Routing
              </span>
            </h1>
          </div>
          <p className="text-slate-400 text-sm max-w-2xl">
            Single multi-offer links that automatically direct global traffic to the highest-converting campaign
            in real-time based on visitor country, device OS, carrier, and conversion velocity.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          {isAdmin && (
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm rounded-xl transition-all shadow-lg shadow-indigo-600/30 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Smartlink</span>
            </button>
          )}
          {onNavigate && (
            <button
              onClick={() => onNavigate('click_tracking')}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-sm rounded-xl border border-slate-700/80 transition"
            >
              <RotateCw className="w-4 h-4 text-indigo-400" />
              <span>View Click Stream</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Smartlinks</span>
            <Zap className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">{activeCount}</div>
          <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> 100% Traffic Uptime
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isAdmin && statsAccountId === 'all' ? 'Network SL Earnings' : 'My Smartlink Earnings'}
            </span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">${scopedSlTotals.revenue.toFixed(2)}</div>
          <div className="text-xs text-slate-400 mt-1">EPC: ${scopedEpc} • {scopedSlTotals.clicks} clicks</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isAdmin && statsAccountId === 'all' ? 'Network SL Conv Rate' : 'My Conversion Rate'}
            </span>
            <Percent className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-indigo-300">{scopedCr}%</div>
          <div className="text-xs text-slate-400 mt-1">{scopedSlTotals.conversions} conversions ({scopedSlTotals.approvedConversions} approved)</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Pooled Campaigns</span>
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400">{totalPooledOffers}+ Offers</div>
          <div className="text-xs text-slate-400 mt-1">Direct Brand & Exclusive</div>
        </div>
      </div>

      {/* Request Success Notice Banner */}
      {requestSuccessNotice && (
        <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{requestSuccessNotice}</span>
          </div>
          <button onClick={() => setRequestSuccessNotice(null)} className="text-emerald-400">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Admin / Manager Pending Smartlink Access Requests Panel */}
      {(() => {
        const isSuperAdmin = liveUser.role === 'super_admin';
        const isMgr = liveUser.role === 'manager';
        const canApprove = isSuperAdmin || (isMgr && (liveUser.permissions?.canApproveSmartlinks ?? true));
        if (!canApprove) return null;

        const pendingSlList = allUsers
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
                (u.assignedManagerId === liveUser.id || u.referredByManagerId === liveUser.id)
              );
            }
            return false;
          })
          .flatMap((u) =>
            (u.pendingSmartlinks || []).map((req) => ({
              user: u,
              request: req,
              smartlink: smartlinks.find((s) => s.id === req.smartlinkId),
            }))
          )
          .filter(
            (item): item is { user: User; request: PendingSmartlinkRequest; smartlink: Smartlink } =>
              Boolean(item.smartlink)
          );

        if (pendingSlList.length === 0) return null;

        return (
          <div className="bg-amber-950/25 p-4 rounded-2xl border border-amber-500/35 space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-amber-300 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Pending Smartlink Access Requests ({pendingSlList.length})</span>
              </h3>
              <span className="text-[10px] text-amber-200/70">
                {isSuperAdmin
                  ? 'Review direct publisher & manager smartlink requests'
                  : "Review your referred publishers' smartlink requests"}
              </span>
            </div>

            <div className="space-y-2">
              {pendingSlList.map(({ user: reqUser, request: req, smartlink: reqSl }) => (
                <div
                  key={`${reqUser.id}-${reqSl.id}`}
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
                      Requested Smartlink:{' '}
                      <strong className="text-indigo-300">
                        {reqSl.name} ({reqSl.smartlinkCode})
                      </strong>{' '}
                      — Vertical: <strong className="text-emerald-400">{reqSl.vertical}</strong> ({getSmartlinkPayoutLabel(reqSl)})
                    </div>
                    {req.message && (
                      <div className="text-[11px] text-amber-200/90 bg-amber-950/40 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                        <span className="text-amber-400 font-medium">Message:</span> &ldquo;{req.message}&rdquo;
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => handleRejectSmartlinkRequest(reqUser.id, reqSl.id)}
                      className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 rounded-lg font-semibold text-xs transition-colors"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApproveSmartlinkRequest(reqUser.id, reqSl.id)}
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

      {/* Filter & Search Bar */}
      <div className="bg-slate-900/70 border border-slate-800/80 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search Smartlink name, code, vertical, or country (e.g. US, Dating, SL-SWEEPS)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/70 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isAdmin && (
            <select
              value={statsAccountId}
              onChange={(e) => setStatsAccountId(e.target.value)}
              className="bg-slate-950/70 border border-indigo-500/40 text-indigo-200 text-xs font-semibold rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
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

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 flex items-center gap-1 shrink-0">
              <Laptop className="w-3.5 h-3.5" /> Device:
            </span>
            <select
              value={selectedDeviceFilter}
              onChange={(e) => setSelectedDeviceFilter(e.target.value)}
              className="bg-slate-950/70 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Devices</option>
              <option value="Windows">Windows Desktop</option>
              <option value="MacOS">MacOS Desktop</option>
              <option value="Android">Android Mobile</option>
              <option value="iPhone">iPhone / iOS</option>
            </select>
          </div>
        </div>

        {/* Vertical Chips + Admin Manage Controls */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-slate-500 font-medium mr-1 shrink-0 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Verticals:
            </span>
            {verticalsList.map((vert) => (
              <button
                key={vert}
                onClick={() => setSelectedVertical(vert)}
                className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition shrink-0 ${
                  selectedVertical === vert
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {vert === 'ALL' ? '🔥 All Smartlinks' : vert}
              </button>
            ))}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowManageVerticals((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap border transition shrink-0 flex items-center gap-1 ${
                  showManageVerticals
                    ? 'bg-indigo-600 text-white border-indigo-400'
                    : 'bg-slate-950 text-indigo-300 border-indigo-500/40 hover:bg-indigo-600/20'
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>{showManageVerticals ? 'Close' : 'Add / Delete Verticals'}</span>
              </button>
            )}
          </div>

          {isAdmin && showManageVerticals && (
            <div className="p-3 rounded-xl bg-slate-950/90 border border-indigo-500/40 space-y-2.5 text-xs">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newVerticalName}
                  onChange={(e) => setNewVerticalName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddVertical();
                    }
                  }}
                  placeholder="নতুন Vertical / Category লিখুন..."
                  className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddVertical}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center justify-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Vertical</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {verticalCategories.map((vert) => (
                  <div
                    key={vert}
                    className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-200"
                  >
                    <span>{vert}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteVertical(vert)}
                      title={`Delete ${vert}`}
                      className="p-0.5 rounded text-rose-400 hover:text-white hover:bg-rose-600 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Smartlinks Container — Line-by-Line Offers-Style List by Default */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {/* Section Header with View Mode Switcher */}
        <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between flex-wrap gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>AI Smartlinks Marketplace (স্মার্টলিংক তালিকা)</span>
            </span>
            <span className="text-[10px] text-indigo-300 bg-indigo-950/80 border border-indigo-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
              {filteredSmartlinks.length} smartlinks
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
              >
                <List className="w-3.5 h-3.5" />
                <span>লাইন ভিউ (অফারের মতো)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('grid')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                  viewLayout === 'grid'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>কার্ড গ্রিড</span>
              </button>
            </div>
          </div>
        </div>

        {filteredSmartlinks.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Zap className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-semibold text-slate-200">No Smartlinks Found</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              No smartlinks match your search filters. Try clearing filters or create a new smartlink.
            </p>
            {isAdmin && (
              <button
                onClick={handleOpenCreate}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg"
              >
                <Plus className="w-4 h-4" /> Create Smartlink
              </button>
            )}
          </div>
        ) : viewLayout === 'stacked' ? (
          /* ================= LINE-BY-LINE STACKED VIEW (MATCHING OFFERS) ================= */
          <div className="p-2 sm:p-2.5 space-y-2">
            {filteredSmartlinks.map((sl) => {
              const isApproved =
                isAdmin ||
                sl.approvalMode === 'instant' ||
                sl.requiresApplication === false ||
                (liveUser.approvedSmartlinks || []).includes(sl.id);
              const isPending = (liveUser.pendingSmartlinks || []).some((r) => r.smartlinkId === sl.id);
              const st = getAccountSmartlinkStats(sl);
              const displayClicks = st.clicks;
              const displayConvs = st.conversions;
              const displayRev = st.revenue;
              const displayEpc = st.epc;
              const displayCr = st.cr;

              const verticalBadgeStyle = sl.vertical.toLowerCase().includes('dating')
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                : sl.vertical.toLowerCase().includes('crypto')
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                : sl.vertical.toLowerCase().includes('sweep')
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

              return (
                <div
                  key={sl.id}
                  className="bg-slate-950/80 border border-slate-800/90 hover:border-slate-700/80 hover:bg-slate-950/95 rounded-xl p-2.5 sm:p-3 transition-all shadow-xs space-y-2"
                >
                  {/* ROW 1: Thumbnail, Badges, Smartlink Name, Type & Payout/EPC/CR Box */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    {/* Left: Thumbnail & Metadata */}
                    <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                      <img
                        src={
                          sl.image ||
                          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=200&auto=format&fit=crop&q=80'
                        }
                        alt={sl.name}
                        className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-700/60"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=200&auto=format&fit=crop&q=80';
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        {/* Badges line */}
                        <div className="flex items-center space-x-1.5 flex-wrap gap-y-0.5">
                          <span className="font-mono font-bold text-indigo-300 text-[10px] px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-500/30">
                            {sl.smartlinkCode}
                          </span>
                          <span
                            className={`inline-flex items-center space-x-1 text-[9px] font-semibold px-1.5 py-0.5 rounded ${
                              sl.status === 'active'
                                ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-950/80 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                sl.status === 'active'
                                  ? 'bg-emerald-400 animate-pulse'
                                  : 'bg-amber-400'
                              }`}
                            />
                            <span className="capitalize">{sl.status}</span>
                          </span>
                          {isAdmin ? (
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                                sl.approvalMode === 'instant' || sl.requiresApplication === false
                                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-indigo-950/80 text-indigo-300 border border-indigo-500/30'
                              }`}
                              title={
                                sl.approvalMode === 'instant' || sl.requiresApplication === false
                                  ? 'Open immediately for all publishers, managers, and referred users'
                                  : 'Publishers & managers must request access before running'
                              }
                            >
                              {sl.approvalMode === 'instant' || sl.requiresApplication === false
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
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-medium ${verticalBadgeStyle}`}>
                            {sl.vertical}
                          </span>
                        </div>

                        {/* Title & Payout */}
                        <div className="flex items-baseline space-x-2 mt-0.5 min-w-0">
                          <button
                            onClick={() => setSelectedForDetails(sl)}
                            className="font-bold text-white hover:text-indigo-300 transition-colors text-left text-xs sm:text-sm truncate"
                            title="Click for full Smartlink details"
                          >
                            {sl.name}
                          </button>
                          <span className="text-[10px] text-indigo-300 shrink-0 hidden md:inline font-mono">
                            Payout: <strong className="text-emerald-300 font-bold">{getSmartlinkPayoutLabel(sl)}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Compact Payout + Earnings / EPC / CR Box */}
                    <div className="flex items-center space-x-2.5 self-end sm:self-center shrink-0 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                      <div className="text-right">
                        <span className="text-[9px] text-slate-400 uppercase font-semibold block leading-none">
                          PAYOUT
                        </span>
                        <div className="mt-0.5 text-[10px] sm:text-[11px] font-black tracking-wide text-amber-300 leading-tight whitespace-nowrap">
                          {getSmartlinkPayoutLabel(sl)}
                        </div>
                      </div>

                      <div className="h-6 w-px bg-slate-800" />

                      <div className="text-right">
                        <span className="text-[9px] text-slate-400 uppercase font-semibold block leading-none">
                          {isAdmin && statsAccountId === 'all' ? 'NET REV' : 'MY EARN'}
                        </span>
                        <div className="font-mono font-black text-emerald-400 text-sm sm:text-base tabular-nums leading-tight">
                          ${displayRev.toFixed(2)}{' '}
                          <span className="text-[9px] text-slate-400 font-sans font-medium">USD</span>
                        </div>
                      </div>

                      <div className="h-6 w-px bg-slate-800" />

                      <div className="text-right leading-none space-y-0.5">
                        <div className="font-mono font-bold text-purple-300 text-[10px] tabular-nums">
                          EPC: ${displayEpc.toFixed(2)}
                        </div>
                        <div className="text-[10px] font-mono text-sky-300 font-semibold">
                          CR: {displayCr.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ROW 2: Targeting Strip & Quick Action Buttons */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-[11px]">
                    {/* Left: Inline Targeting & Stats Chips */}
                    <div className="flex items-center space-x-1.5 flex-wrap gap-y-1 text-[10px] text-slate-300 min-w-0">
                      {/* Target Geos */}
                      <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                        <span className="text-slate-400 font-medium text-[9px]">🌍 Geos:</span>
                        {sl.targetGeos.slice(0, 3).map((g) => {
                          const code = g.toLowerCase() === 'uk' ? 'gb' : g.toLowerCase() === 'all' ? 'un' : g.toLowerCase();
                          return (
                            <span key={g} className="inline-flex items-center space-x-0.5 font-mono text-slate-200">
                              <img
                                src={`https://flagcdn.com/16x12/${code}.png`}
                                alt={g}
                                className="w-3 h-2 object-cover rounded-xs"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                              <span>{g}</span>
                            </span>
                          );
                        })}
                        {sl.targetGeos.length > 3 && (
                          <span className="text-slate-400 font-mono text-[9px]">+{sl.targetGeos.length - 3}</span>
                        )}
                      </div>

                      {/* Allowed Devices */}
                      <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                        <Smartphone className="w-2.5 h-2.5 text-sky-400" />
                        <span>
                          {sl.allowedDevices && sl.allowedDevices.length > 0
                            ? sl.allowedDevices.slice(0, 2).join(', ')
                            : 'All Devices'}
                        </span>
                        {sl.allowedDevices && sl.allowedDevices.length > 2 && (
                          <span className="text-slate-400 font-mono text-[9px]">+{sl.allowedDevices.length - 2}</span>
                        )}
                      </div>

                      {/* Allowed Traffic */}
                      <div className="inline-flex items-center space-x-1 bg-emerald-950/50 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/20">
                        <span className="text-emerald-400 font-bold text-[9px]">✓</span>
                        <span>
                          {sl.allowedTraffic && sl.allowedTraffic.length > 0
                            ? sl.allowedTraffic.slice(0, 2).join(', ')
                            : 'Open Traffic'}
                        </span>
                        {sl.allowedTraffic && sl.allowedTraffic.length > 2 && (
                          <span className="text-emerald-400/70 font-mono text-[9px]">
                            +{sl.allowedTraffic.length - 2}
                          </span>
                        )}
                      </div>

                      {/* Account-Isolated Clicks & Conversions Pill */}
                      <div className="inline-flex items-center space-x-1 bg-indigo-950/60 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/30 font-semibold text-[10px] font-mono">
                        <span>🎯 {displayClicks} Clicks • {displayConvs} Conv</span>
                      </div>
                    </div>

                    {/* Right: Quick Action Buttons (Matching Offers Row) */}
                    <div className="flex items-center space-x-1.5 shrink-0 flex-wrap gap-y-1">
                      {isApproved ? (
                        <button
                          onClick={() => openSmartlinkLinkModal(sl)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold inline-flex items-center space-x-1 shadow-xs transition-all"
                          title="Customize SubIDs & get tracking link"
                        >
                          <Link2 className="w-3 h-3" />
                          <span>Get Link & SubIDs</span>
                        </button>
                      ) : isPending ? (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-950/70 text-amber-300 border border-amber-500/30 text-[10px] font-semibold inline-flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-amber-400" />
                          <span>Pending</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => setActiveSmartlinkForRequest(sl)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold inline-flex items-center space-x-1 shadow-xs transition-all"
                          title="Request access to this Smartlink"
                        >
                          <Send className="w-3 h-3" />
                          <span>Request Access</span>
                        </button>
                      )}

                      <button
                        onClick={() => setSelectedForDetails(sl)}
                        className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-medium transition-colors border border-slate-700/60"
                        title="Full Details"
                      >
                        Details
                      </button>

                      {isAdmin && (
                        <div className="flex items-center space-x-1 pl-1 border-l border-slate-800">
                          <button
                            onClick={() => handleOpenEdit(sl)}
                            className="p-1 rounded bg-slate-900 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700/60"
                            title="Edit Smartlink"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setDeletingId(sl.id)}
                            className="p-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 transition-colors border border-rose-500/30"
                            title="Delete Smartlink Permanently"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ================= GRID CARDS VIEW (OPTIONAL TOGGLE) ================= */
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredSmartlinks.map((sl) => {
              const isApproved =
                isAdmin ||
                sl.approvalMode === 'instant' ||
                sl.requiresApplication === false ||
                (liveUser.approvedSmartlinks || []).includes(sl.id);
              const isPending = (liveUser.pendingSmartlinks || []).some((r) => r.smartlinkId === sl.id);
              const st = getAccountSmartlinkStats(sl);
              return (
              <div
                key={sl.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-indigo-500/50 rounded-2xl overflow-hidden transition-all duration-200 shadow-lg flex flex-col group"
              >
                <div className="relative h-36 bg-slate-950 overflow-hidden">
                  <img
                    src={
                      sl.image ||
                      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80'
                    }
                    alt={sl.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 opacity-80"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-slate-950/85 text-indigo-300 border border-indigo-500/30 backdrop-blur-md">
                      {sl.smartlinkCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md ${
                        sl.status === 'active'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {sl.status}
                    </span>
                    {!isAdmin && (
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold backdrop-blur-md ${
                          isApproved
                            ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                            : isPending
                            ? 'bg-amber-950/90 text-amber-300 border border-amber-500/40'
                            : 'bg-rose-950/90 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {isApproved ? '✓ Approved' : isPending ? '⏳ Pending' : '🔒 Request'}
                      </span>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg backdrop-blur-md border border-slate-700/60">
                      <button
                        onClick={() => handleOpenEdit(sl)}
                        title="Edit Smartlink"
                        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingId(sl.id)}
                        title="Delete Smartlink"
                        className="p-1.5 text-rose-400 hover:text-rose-200 hover:bg-rose-950/50 rounded transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-bold text-white text-sm leading-snug">{sl.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">{sl.description}</p>
                    <div className="mt-2.5 flex items-center justify-between bg-indigo-950/50 border border-indigo-500/30 rounded-lg px-2.5 py-1.5 text-[10px]">
                      <span className="text-slate-400 uppercase font-bold tracking-wider">PAYOUT</span>
                      <span className="font-black text-amber-300">{getSmartlinkPayoutLabel(sl)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] font-mono">
                      <span className="text-indigo-300">{st.clicks} Clicks • {st.conversions} Conv</span>
                      <span className="font-bold text-emerald-400">${st.revenue.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
                    {isApproved ? (
                      <button
                        onClick={() => openSmartlinkLinkModal(sl)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl"
                      >
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        <span>Get Tracking Link</span>
                      </button>
                    ) : isPending ? (
                      <span className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-950/70 text-amber-300 border border-amber-500/30 font-semibold text-xs rounded-xl">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Pending Approval</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => setActiveSmartlinkForRequest(sl)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Request Access</span>
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedForDetails(sl)}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl border border-slate-700"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL 1: GET TRACKING LINK MODAL */}
      {selectedForLink && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-indigo-900/60 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedForLink(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Zap className="w-5 h-5 fill-indigo-400" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Smartlink Tracking Link</h3>
                <p className="text-xs text-slate-400">{selectedForLink.name}</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {/* Sub-ID tracking parameters */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Sub ID 1 (Campaign / Source)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. fb_adset_1"
                    value={sub1}
                    onChange={(e) => setSub1(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Sub ID 2 (Creative / Placement)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. video_ad_2"
                    value={sub2}
                    onChange={(e) => setSub2(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Generated URL Box */}
              <div>
                <label className="block text-slate-400 font-semibold mb-1 flex items-center justify-between">
                  <span>Your Dedicated Smartlink URL</span>
                  <span className="text-emerald-400 text-[11px]">Ready for direct traffic</span>
                </label>
                <div className="flex items-center gap-2 bg-slate-950 border border-indigo-900/50 rounded-xl p-3">
                  <input
                    type="text"
                    readOnly
                    value={getGeneratedUrl(selectedForLink)}
                    className="flex-1 bg-transparent text-indigo-300 font-mono text-xs select-all focus:outline-none"
                  />
                  <button
                    onClick={() => handleCopyLink(selectedForLink)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition shrink-0"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Smartlink Info Pill */}
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Vertical &amp; Payout:</span>
                  <span className="text-white font-medium">
                    {selectedForLink.vertical} • {getSmartlinkPayoutLabel(selectedForLink)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Allowed Platforms:</span>
                  <span className="text-white font-medium">
                    {selectedForLink.allowedDevices.join(', ')}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 text-slate-400">
                  <span className="shrink-0">Destination URL:</span>
                  {selectedForLink.externalBaseUrl ? (
                    <span className="text-emerald-300 font-mono text-[11px] truncate max-w-[340px]" title={selectedForLink.externalBaseUrl}>
                      {selectedForLink.externalBaseUrl}
                    </span>
                  ) : (
                    <span className="text-amber-400 font-medium">
                      Not configured (set External Offer URL in Edit)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
              <button
                onClick={() => setSelectedForLink(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW DETAILS & TERMS MODAL */}
      {selectedForDetails && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setSelectedForDetails(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-3">
              {selectedForDetails.image ? (
                <img
                  src={selectedForDetails.image}
                  alt={selectedForDetails.name}
                  className="w-12 h-12 rounded-xl object-cover border border-indigo-500/30 shrink-0"
                />
              ) : (
                <span className="p-3 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shrink-0">
                  <Zap className="w-6 h-6 fill-indigo-400" />
                </span>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-slate-800 text-indigo-300">
                    {selectedForDetails.smartlinkCode}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded font-semibold bg-emerald-500/20 text-emerald-300">
                    {selectedForDetails.status.toUpperCase()}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1">
                  {selectedForDetails.name}
                </h3>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <h4 className="font-semibold text-slate-300 mb-1">Description & AI Routing Logic</h4>
                <p className="text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                  {selectedForDetails.description}
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Vertical</span>
                  <p className="text-white font-medium mt-0.5">{selectedForDetails.vertical}</p>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">PAYOUT</span>
                  <p className="text-amber-300 font-bold mt-0.5 text-[11px]">
                    {getSmartlinkPayoutLabel(selectedForDetails)}
                  </p>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Est. EPC</span>
                  <p className="text-emerald-400 font-bold mt-0.5">${selectedForDetails.epc.toFixed(2)}</p>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Offer Pool</span>
                  <p className="text-cyan-400 font-bold mt-0.5">{selectedForDetails.activeOfferCount} Offers</p>
                </div>
              </div>

              {/* Allowed Devices */}
              <div>
                <h4 className="font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-indigo-400" /> Allowed Devices & Platforms
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedForDetails.allowedDevices.map((dev) => (
                    <span
                      key={dev}
                      className="px-2.5 py-1 rounded-lg bg-indigo-950/60 text-indigo-300 border border-indigo-800/50 font-medium"
                    >
                      ✓ {dev}
                    </span>
                  ))}
                </div>
              </div>

              {/* Traffic Sources */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
                  <h5 className="font-semibold text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4" /> Allowed Traffic Sources
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedForDetails.allowedTraffic.map((tr) => (
                      <span key={tr} className="px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-300 border border-emerald-900/50 text-[11px]">
                        {tr}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
                  <h5 className="font-semibold text-rose-400 flex items-center gap-1">
                    <ShieldAlert className="w-4 h-4" /> Restricted Traffic Types
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedForDetails.restrictedTraffic.map((tr) => (
                      <span key={tr} className="px-2 py-0.5 rounded bg-rose-950/40 text-rose-300 border border-rose-900/50 text-[11px]">
                        ✕ {tr}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Target GEOs */}
              <div>
                <h4 className="font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-cyan-400" /> Target GEOs
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedForDetails.targetGeos.map((geo) => (
                    <span
                      key={geo}
                      className="px-2 py-1 rounded bg-slate-800 text-slate-200 font-mono font-bold border border-slate-700"
                    >
                      {geo}
                    </span>
                  ))}
                </div>
              </div>

              {/* Fallback URL */}
              {selectedForDetails.fallbackUrl && (
                <div>
                  <h4 className="font-semibold text-slate-300 mb-1">Fallback Destination URL</h4>
                  <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 font-mono text-slate-400 truncate">
                    {selectedForDetails.fallbackUrl}
                  </div>
                </div>
              )}

              {/* Terms and Conditions */}
              {selectedForDetails.termsAndConditions && (
                <div>
                  <h4 className="font-semibold text-slate-300 mb-1">Terms & Compliance Conditions</h4>
                  <p className="text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                    {selectedForDetails.termsAndConditions}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              {(() => {
                const isApproved =
                  isAdmin ||
                  selectedForDetails.approvalMode === 'instant' ||
                  selectedForDetails.requiresApplication === false ||
                  (liveUser.approvedSmartlinks || []).includes(selectedForDetails.id);
                const isPending = (liveUser.pendingSmartlinks || []).some(
                  (r) => r.smartlinkId === selectedForDetails.id
                );

                if (isApproved) {
                  return (
                    <button
                      onClick={() => {
                        const targetSl = selectedForDetails;
                        setSelectedForDetails(null);
                        openSmartlinkLinkModal(targetSl);
                      }}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>Get Tracking Link</span>
                    </button>
                  );
                }

                if (isPending) {
                  return (
                    <span className="px-3.5 py-2 rounded-xl bg-amber-950/70 text-amber-300 border border-amber-500/30 text-xs font-semibold inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Application Pending (অপেক্ষমান)</span>
                    </span>
                  );
                }

                return (
                  <button
                    onClick={() => {
                      const targetSl = selectedForDetails;
                      setSelectedForDetails(null);
                      setActiveSmartlinkForRequest(targetSl);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Request Access (আবেদন করুন)</span>
                  </button>
                );
              })()}
              <button
                onClick={() => setSelectedForDetails(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ADMIN CREATE / EDIT SMARTLINK MODAL */}
      {isAdmin && isEditorOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-indigo-900/60 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setIsEditorOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                {editingSmartlink ? <Edit2 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingSmartlink ? 'Edit Smartlink' : 'Create New Smartlink'}
                </h3>
                <p className="text-xs text-slate-400">
                  {editingSmartlink
                    ? `Update configuration for ${editingSmartlink.smartlinkCode}`
                    : 'Set up an AI dynamic routing smartlink with multi-offer rotation'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveEditor} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Smartlink Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tier-1 Global Dating Smartlink"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Smartlink Unique Code (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SL-DATING-PRO"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Vertical</label>
                  <select
                    value={formVertical}
                    onChange={(e) => setFormVertical(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    {verticalCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    {formVertical &&
                      !verticalCategories.some((cat) => cat.toLowerCase() === formVertical.toLowerCase()) && (
                        <option value={formVertical}>{formVertical}</option>
                      )}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payout Option (PAYOUT)</label>
                  <select
                    value={formPayoutModel}
                    onChange={(e) => setFormPayoutModel(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    {Array.from(
                      new Set([
                        'PREMIUM SMARTLINK Free SignUp',
                        'Free SignUp',
                        'CPA / CPL',
                        'CPI / CPA',
                        'CPL / CC Submit',
                        'CPA / FTD',
                        'COD / CPS',
                        ...conversionTypes,
                        ...(formPayoutModel ? [formPayoutModel] : []),
                      ])
                    ).map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as 'active' | 'paused')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="active">Active (Serving Traffic)</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Approval Mode</label>
                  <select
                    value={formApprovalMode}
                    onChange={(e) => setFormApprovalMode(e.target.value as 'instant' | 'manual')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="manual">Manual Review (Req Access)</option>
                    <option value="instant">Instant Auto (All Open)</option>
                  </select>
                </div>
              </div>

              {/* Allowed Devices */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Allowed Devices & Operating Systems
                </label>
                <div className="flex flex-wrap gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  {['Windows', 'Android', 'iPhone', 'iPad', 'MacOS'].map((device) => {
                    const isChecked = formAllowedDevices.includes(device);
                    return (
                      <button
                        type="button"
                        key={device}
                        onClick={() => toggleArrayItem(formAllowedDevices, device, setFormAllowedDevices)}
                        className={`px-3 py-1 rounded text-xs font-medium transition ${
                          isChecked
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-800/80 text-slate-400 hover:text-white'
                        }`}
                      >
                        {isChecked ? '✓ ' : '+ '}
                        {device}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target GEOs */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Target Countries / GEOs (Comma-separated ISO codes or ALL)
                </label>
                <input
                  type="text"
                  placeholder="US, CA, UK, AU, DE, FR, IT, ES (or ALL)"
                  value={formGeos}
                  onChange={(e) => setFormGeos(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              {/* Performance Estimates */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Est. EPC ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formEpc}
                    onChange={(e) => setFormEpc(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Est. CR (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formCr}
                    onChange={(e) => setFormCr(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Offer Pool Count</label>
                  <input
                    type="number"
                    value={formOfferCount}
                    onChange={(e) => setFormOfferCount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* External Offer URL (Full Width) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-slate-300 font-semibold">
                    External Offer / Smartlink URL (FlexMediaX / CPAJunkie)
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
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
                          const base = sanitizeExternalUrl(formExternalUrl.trim());
                          if (!base) return;
                          const sep = base.includes('?') ? '&' : '?';
                          setFormExternalUrl(`${base}${sep}${m.tag}`);
                        }}
                        className="px-2 py-0.5 rounded bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-700/40 font-mono text-[10px] transition"
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="https://flexmediax-link.com/smartlink?id=789&sub1={click_id}"
                  value={formExternalUrl}
                  onChange={(e) => setFormExternalUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                />
                {formExternalUrl.trim() &&
                  sanitizeExternalUrl(formExternalUrl.trim()) !== formExternalUrl.trim() && (
                    <div className="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/40 text-amber-200 flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="truncate">
                          Missing <code>&amp;</code> detected — auto-fixed to:{' '}
                          <code className="text-emerald-300 font-mono">
                            {sanitizeExternalUrl(formExternalUrl.trim())}
                          </code>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormExternalUrl(sanitizeExternalUrl(formExternalUrl.trim()))}
                        className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-semibold shrink-0"
                      >
                        Fix Now
                      </button>
                    </div>
                  )}
                <p className="text-[11px] text-slate-400">
                  প্রতিটি ক্লিকে আমাদের সার্ভার অটোমেটিক ইউনিক <code className="text-indigo-300">click_id</code> তৈরি করে{' '}
                  <code className="text-indigo-300">{'{sid}'}</code> বা <code className="text-indigo-300">{'{click_id}'}</code>{' '}
                  ট্যাগে বসিয়ে ভিজিটরকে এই লিংকে পাঠিয়ে দেবে।
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Fallback URL (When offer cap or geo mismatch occurs)
                  </label>
                  <input
                    type="text"
                    placeholder="https://example.com/fallback (optional)"
                    value={formFallbackUrl}
                    onChange={(e) => setFormFallbackUrl(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                {/* Smartlink Image Upload + URL + Preview */}
                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-300 font-semibold flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-indigo-400" />
                      <span>Smartlink Image (ফোন/পিসি থেকে আপলোড অথবা URL দিন)</span>
                    </label>
                    {formImage && (
                      <button
                        type="button"
                        onClick={() => setFormImage('')}
                        className="text-[11px] text-rose-400 hover:text-rose-300 font-medium"
                      >
                        Remove Image
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    {formImage ? (
                      <img
                        src={formImage}
                        alt="Smartlink Preview"
                        className="w-16 h-16 rounded-xl object-cover border border-indigo-500/40 shrink-0 bg-slate-900"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=200&auto=format&fit=crop&q=80';
                        }}
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-dashed border-slate-700 bg-slate-900 flex items-center justify-center text-slate-500 shrink-0">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={smartlinkImageInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleSmartlinkImageUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => smartlinkImageInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Image (Phone/PC)</span>
                        </button>
                        <span className="text-[10px] text-slate-400">JPG, PNG, WebP (Max 2MB)</span>
                      </div>

                      <input
                        type="text"
                        placeholder="অথবা ছবির সরাসরি লিংক পেস্ট করুন (https://...)"
                        value={formImage}
                        onChange={(e) => setFormImage(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-1.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Routing Description & Strategy
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Describe how traffic is split, tested, and routed to top landers..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Terms */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Terms & Conditions
                </label>
                <textarea
                  rows={2}
                  value={formTerms}
                  onChange={(e) => setFormTerms(e.target.value)}
                  placeholder="Compliance requirements, prohibited traffic, fraud threshold..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/30 transition"
                >
                  {editingSmartlink ? 'Save Changes' : 'Publish Smartlink'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: DELETE CONFIRMATION MODAL */}
      {isAdmin && deletingId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-900/60 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 mx-auto flex items-center justify-center border border-rose-500/30">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Delete Smartlink?</h3>
            <p className="text-xs text-slate-400">
              Are you sure you want to delete this smartlink? Active traffic routing will be stopped immediately.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeletingId(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deletingId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-rose-600/30"
              >
                Yes, Delete Smartlink
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL 5: REQUEST SMARTLINK ACCESS & NOTICE BOARD MODAL */}
      {activeSmartlinkForRequest && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center space-x-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Smartlink Access Request • রিকোয়েস্ট অ্যাক্সেস</span>
                </span>
                <h3 className="text-sm font-bold text-white mt-1">
                  {activeSmartlinkForRequest.name}
                </h3>
              </div>
              <button
                onClick={() => {
                  setActiveSmartlinkForRequest(null);
                  setRequestMessage('');
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Applicant Identity Card */}
              <div className="p-3.5 bg-slate-950/90 rounded-xl border border-indigo-500/25 space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase font-bold text-indigo-400 tracking-wider">
                  <span>Applicant Information (আবেদনকারীর পরিচয়)</span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-mono">
                    ID: #{liveUser.accountNumber || (liveUser.role === 'super_admin' ? 100 : 570)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-400 block text-[10px]">User / Manager Name:</span>
                    <span className="font-bold text-white text-xs">{liveUser.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Account ID (ইউজার আইডি):</span>
                    <span className="font-mono font-bold text-emerald-400">
                      #{liveUser.accountNumber || (liveUser.role === 'super_admin' ? 100 : 570)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Role (অ্যাকাউন্ট টাইপ):</span>
                    <span className="font-semibold text-slate-300 capitalize">{liveUser.role.replace('_', ' ')}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Email Address:</span>
                    <span className="font-mono text-slate-300 text-[10px] truncate block">{liveUser.email}</span>
                  </div>
                </div>
              </div>

              {/* Smartlink Summary */}
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Smartlink Code:</span>
                  <span className="font-mono font-bold text-indigo-300">{activeSmartlinkForRequest.smartlinkCode}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Vertical &amp; Model:</span>
                  <span className="font-semibold text-emerald-300">
                    {activeSmartlinkForRequest.vertical} • {getSmartlinkPayoutLabel(activeSmartlinkForRequest)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Allowed Traffic:</span>
                  <span className="text-slate-200 truncate max-w-[240px]">
                    {activeSmartlinkForRequest.allowedTraffic.join(', ')}
                  </span>
                </div>
              </div>

              {activeSmartlinkForRequest.termsAndConditions && (
                <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl space-y-1">
                  <div className="flex items-center space-x-1.5 text-amber-400 font-bold text-[11px]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Smartlink Rules &amp; Terms (শর্তাবলী)</span>
                  </div>
                  <p className="text-[11px] text-amber-200/90 whitespace-pre-line leading-relaxed">
                    {activeSmartlinkForRequest.termsAndConditions}
                  </p>
                </div>
              )}

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Traffic Source &amp; Promotion Details (আপনার ট্রাফিক সোর্স লিখুন)
                </label>
                <textarea
                  rows={3}
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  placeholder={
                    hasAssignedManager
                      ? 'আপনার ম্যানেজারের জন্য লিখুন (যেমন: আমি Facebook Ads / TikTok / Push ট্রাফিক দিয়ে এই Smartlink প্রমোট করবো)...'
                      : 'যেমন: আমি Facebook Ads / TikTok / Push ট্রাফিক দিয়ে এই Smartlink প্রমোট করবো...'
                  }
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSmartlinkForRequest(null);
                    setRequestMessage('');
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRequestSmartlinkAccess}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/30 flex items-center space-x-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Request</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
