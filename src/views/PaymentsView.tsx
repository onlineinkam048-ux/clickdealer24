import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  ArrowUpRight,
  Send,
  Plus,
  Check,
  X,
  FileText,
  ShieldCheck,
  Building,
  Coins,
  Percent,
  TrendingUp,
  Smartphone,
  Search,
  Filter,
  Eye,
  Copy,
  Sparkles,
  RefreshCw,
  Landmark,
  User as UserIcon,
  Wallet,
  Bookmark,
  Star,
  Trash2,
  Shield,
  CheckCheck,
  LayoutGrid,
  List,
} from 'lucide-react';
import {
  User,
  PaymentRequest,
  FinancialLedgerEntry,
  PaymentMethod,
  BankAccountDetails,
  SavedPaymentMethod,
  SavedMethodStatus,
} from '../types';
import {
  getPaymentRequests,
  getFinancialLedger,
  getPlatformSettings,
  createPaymentRequest,
  markPaymentPaid,
  rejectPaymentRequest,
  getAllUsers,
  getCurrentUser,
  getAdminCommissionStats,
  subscribeToStore,
  getSavedPaymentMethods,
  getSavedPaymentMethodsByUser,
  addSavedPaymentMethod,
  updateSavedPaymentMethod,
  deleteSavedPaymentMethod,
  setDefaultSavedPaymentMethod,
  approveSavedPaymentMethod,
  rejectSavedPaymentMethod,
  getAllInvoices,
} from '../lib/storage';

export const BANGLADESHI_BANKS = [
  'Islami Bank Bangladesh PLC (IBBL)',
  'Dutch-Bangla Bank PLC (DBBL)',
  'BRAC Bank PLC',
  'The City Bank PLC',
  'Eastern Bank PLC (EBL)',
  'Sonali Bank PLC',
  'Pubali Bank PLC',
  'Mutual Trust Bank PLC (MTB)',
  'Prime Bank PLC',
  'Southeast Bank PLC',
  'Dhaka Bank PLC',
  'Bank Asia PLC',
  'United Commercial Bank (UCB)',
  'Trust Bank PLC',
  'Janata Bank PLC',
  'Agrani Bank PLC',
  'Rupali Bank PLC',
  'National Bank Limited (NBL)',
  'Al-Arafah Islami Bank PLC',
  'Social Islami Bank PLC (SIBL)',
  'Standard Chartered Bangladesh',
  'Other Bangladeshi Bank (অন্যান্য ব্যাংক)',
];

interface PaymentsViewProps {
  currentUser: User;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({ currentUser: initialUser }) => {
  const [currentUser, setCurrentUser] = useState<User>(() => getCurrentUser() || initialUser);
  const [allUsers, setAllUsers] = useState<User[]>(() => getAllUsers());
  const [payments, setPayments] = useState<PaymentRequest[]>(getPaymentRequests());
  const [ledger, setLedger] = useState<FinancialLedgerEntry[]>(getFinancialLedger());
  const [activeTab, setActiveTab] = useState<'requests' | 'saved_methods' | 'ledger'>('requests');
  const [savedMethods, setSavedMethods] = useState<SavedPaymentMethod[]>(getSavedPaymentMethods());
  const [requestViewLayout, setRequestViewLayout] = useState<'stacked' | 'table'>('stacked');
  
  // Real-time store synchronization
  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setCurrentUser(getCurrentUser() || initialUser);
      setAllUsers(getAllUsers());
      setPayments(getPaymentRequests());
      setLedger(getFinancialLedger());
      setSavedMethods(getSavedPaymentMethods());
    });
    return () => unsub();
  }, [initialUser]);

  // Modals
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [inspectTarget, setInspectTarget] = useState<PaymentRequest | null>(null);
  const [isAddMethodModalOpen, setIsAddMethodModalOpen] = useState(false);
  const [rejectMethodTarget, setRejectMethodTarget] = useState<SavedPaymentMethod | null>(null);
  const [rejectMethodReason, setRejectMethodReason] = useState('');

  // Search & Filter state for Payments
  const [searchQuery, setSearchQuery] = useState('');
  const [gatewayFilter, setGatewayFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Search & Filter state for Saved Methods
  const [methodGatewayFilter, setMethodGatewayFilter] = useState<string>('all');
  const [methodStatusFilter, setMethodStatusFilter] = useState<string>('all');
  const [methodRoleFilter, setMethodRoleFilter] = useState<string>('all');
  const [methodSearchQuery, setMethodSearchQuery] = useState('');

  // Add Saved Method Form State
  const [newMethodTitle, setNewMethodTitle] = useState('');
  const [newMethodGateway, setNewMethodGateway] = useState<PaymentMethod>('bKash');
  const [newMethodMobileType, setNewMethodMobileType] = useState<'Personal' | 'Merchant' | 'Agent'>('Personal');
  const [newMethodMobileNumber, setNewMethodMobileNumber] = useState(currentUser.phone || '');
  const [newMethodBankName, setNewMethodBankName] = useState(BANGLADESHI_BANKS[0]);
  const [newMethodCustomBank, setNewMethodCustomBank] = useState('');
  const [newMethodAccountName, setNewMethodAccountName] = useState(currentUser.name);
  const [newMethodAccountNumber, setNewMethodAccountNumber] = useState('');
  const [newMethodBranchName, setNewMethodBranchName] = useState('');
  const [newMethodDistrict, setNewMethodDistrict] = useState(currentUser.city || 'Dhaka');
  const [newMethodRouting, setNewMethodRouting] = useState('');
  const [newMethodCryptoAddress, setNewMethodCryptoAddress] = useState('');
  const [newMethodWireDetails, setNewMethodWireDetails] = useState('');
  const [newMethodIsDefault, setNewMethodIsDefault] = useState(false);

  // Withdrawal form state (For Users, Managers & Admin)
  const [withdrawAmount, setWithdrawAmount] = useState<number>(100);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('bKash');
  const [selectedSavedMethodId, setSelectedSavedMethodId] = useState<string>('custom');
  const [saveWithdrawalMethodForFuture, setSaveWithdrawalMethodForFuture] = useState(false);
  const [saveWithdrawalMethodTitle, setSaveWithdrawalMethodTitle] = useState('');
  const [bkashNumber, setBkashNumber] = useState(currentUser.phone || '+880 1712-345678');
  const [mobileAccountType, setMobileAccountType] = useState<'Personal' | 'Merchant' | 'Agent'>('Personal');
  
  // Bangladeshi Bank details form
  const [bankName, setBankName] = useState(BANGLADESHI_BANKS[0]);
  const [customBankName, setCustomBankName] = useState('');
  const [bankAccountName, setBankAccountName] = useState(currentUser.name);
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankBranchName, setBankBranchName] = useState('');
  const [bankDistrict, setBankDistrict] = useState(currentUser.city || 'Dhaka');
  const [bankRoutingNumber, setBankRoutingNumber] = useState('');
  const [generalAccountDetails, setGeneralAccountDetails] = useState('');

  // Action Notice Toast
  const [actionNotice, setActionNotice] = useState<{ success: boolean; message: string } | null>(null);

  // Admin Mark Paid modal state
  const [markPaidTarget, setMarkPaidTarget] = useState<PaymentRequest | null>(null);
  const [disburseTrxId, setDisburseTrxId] = useState('');
  const [disburseChannel, setDisburseChannel] = useState<PaymentMethod>('bKash');
  const [disburseExchangeRate, setDisburseExchangeRate] = useState<number>(122.5);
  const [disburseAdminNote, setDisburseAdminNote] = useState('');

  // Admin Reject modal state
  const [rejectTarget, setRejectTarget] = useState<PaymentRequest | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const settings = getPlatformSettings();
  const isSuperAdmin = currentUser.role === 'super_admin';
  const isManager = currentUser.role === 'manager';
  const hasAssignedManager =
    currentUser.role === 'publisher' &&
    Boolean(currentUser.assignedManagerId || currentUser.referredByManagerId);

  const getMethodManagerId = (m: SavedPaymentMethod): string | undefined => {
    if (m.managerId) return m.managerId;
    const owner = allUsers.find((u) => u.id === m.userId);
    return owner?.role === 'publisher'
      ? owner.assignedManagerId || owner.referredByManagerId
      : undefined;
  };

  const canReviewMethod = (m: SavedPaymentMethod): boolean => {
    const mgrId = getMethodManagerId(m);
    if (isSuperAdmin) return !mgrId;
    if (isManager) return m.userId !== currentUser.id && mgrId === currentUser.id;
    return false;
  };

  const canViewMethodInRegistry = (m: SavedPaymentMethod): boolean => {
    if (isSuperAdmin) return !getMethodManagerId(m);
    if (isManager) return m.userId === currentUser.id || getMethodManagerId(m) === currentUser.id;
    return m.userId === currentUser.id;
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generateTrxId = (method: PaymentMethod): string => {
    const timestamp = Date.now().toString().slice(-6);
    const rand = Math.floor(1000 + Math.random() * 9000);
    switch (method) {
      case 'bKash':
        return `BKS${timestamp}${rand}`;
      case 'Nagad':
        return `NGD${timestamp}${rand}`;
      case 'Rocket':
        return `RKT${timestamp}${rand}`;
      case 'Bangladeshi Bank':
      case 'DBBL':
        return `BEFTN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${rand}`;
      case 'Crypto USDT':
        return `0x${Math.random().toString(16).substring(2, 10)}${Math.random().toString(16).substring(2, 10)}`;
      case 'Bank Wire':
        return `WIRE-${timestamp}-${rand}`;
      default:
        return `TRX-${timestamp}-${rand}`;
    }
  };

  // Visible requests with search and filters
  const visibleRequests = useMemo(() => {
    return payments.filter((p) => {
      // Role scope: Super Admin sees all; Manager & Publisher only see their own requests
      if (!isSuperAdmin && p.publisherId !== currentUser.id) {
        return false;
      }

      // Gateway filter
      if (gatewayFilter !== 'all' && p.paymentMethod !== gatewayFilter) {
        return false;
      }

      // Status filter
      if (statusFilter !== 'all' && p.status !== statusFilter) {
        return false;
      }

      // User role filter
      if (roleFilter !== 'all') {
        const reqUser = allUsers.find((u) => u.id === p.publisherId);
        const resolvedRole = p.userRole || reqUser?.role;
        const isAdminReq = resolvedRole === 'super_admin' || p.publisherId === 'user_admin';
        const isMgrReq =
          !isAdminReq &&
          (resolvedRole === 'manager' ||
            p.publisherName.toLowerCase().includes('manager') ||
            p.publisherId.includes('mgr'));
        if (roleFilter === 'super_admin' && !isAdminReq) return false;
        if (roleFilter === 'manager' && !isMgrReq) return false;
        if (roleFilter === 'publisher' && (isAdminReq || isMgrReq)) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = p.publisherName.toLowerCase().includes(q);
        const matchId = p.id.toLowerCase().includes(q);
        const matchTrx = p.trxId ? p.trxId.toLowerCase().includes(q) : false;
        const matchDetails = p.accountDetails.toLowerCase().includes(q);
        const matchBank = p.bankDetails?.bankName.toLowerCase().includes(q) || false;
        if (!matchName && !matchId && !matchTrx && !matchDetails && !matchBank) return false;
      }

      return true;
    });
  }, [payments, currentUser, gatewayFilter, statusFilter, roleFilter, searchQuery]);

  const visibleLedger = useMemo(() => {
    return ledger.filter((l) => {
      if (!isSuperAdmin) return l.publisherId === currentUser.id;
      return true;
    });
  }, [ledger, isSuperAdmin, currentUser.id]);

  // Saved Payment Methods selectors & filters
  const userSavedApprovedMethods = useMemo(() => {
    return savedMethods.filter((m) => m.userId === currentUser.id && m.status === 'approved');
  }, [savedMethods, currentUser.id]);

  const userSavedPendingMethods = useMemo(() => {
    return savedMethods.filter((m) => m.userId === currentUser.id && m.status === 'pending');
  }, [savedMethods, currentUser.id]);

  const registrySavedMethods = useMemo(() => {
    return savedMethods.filter(canViewMethodInRegistry);
  }, [savedMethods, allUsers, isSuperAdmin, isManager, currentUser.id]);

  const pendingSavedMethodsCount = useMemo(() => {
    if (isSuperAdmin) {
      return registrySavedMethods.filter((m) => m.status === 'pending').length;
    }
    if (isManager) {
      return savedMethods.filter((m) => canReviewMethod(m) && m.status === 'pending').length;
    }
    return userSavedPendingMethods.length;
  }, [savedMethods, registrySavedMethods, allUsers, isSuperAdmin, isManager, currentUser.id, userSavedPendingMethods.length]);

  const visibleSavedMethods = useMemo(() => {
    return registrySavedMethods.filter((m) => {
      // Gateway filter
      if (methodGatewayFilter !== 'all' && m.method !== methodGatewayFilter) {
        return false;
      }

      // Status filter
      if (methodStatusFilter !== 'all' && m.status !== methodStatusFilter) {
        return false;
      }

      // Role filter (Super Admin & Manager)
      if ((isSuperAdmin || isManager) && methodRoleFilter !== 'all' && m.userRole !== methodRoleFilter) {
        return false;
      }

      // Search query
      if (methodSearchQuery.trim()) {
        const q = methodSearchQuery.toLowerCase();
        const matchTitle = m.accountTitle.toLowerCase().includes(q);
        const matchName = m.userName.toLowerCase().includes(q);
        const matchDetails = m.accountDetails.toLowerCase().includes(q);
        const matchMethod = m.method.toLowerCase().includes(q);
        const matchBank = m.bankDetails?.bankName.toLowerCase().includes(q) || false;
        if (!matchTitle && !matchName && !matchDetails && !matchMethod && !matchBank) {
          return false;
        }
      }

      return true;
    });
  }, [registrySavedMethods, isSuperAdmin, isManager, methodGatewayFilter, methodStatusFilter, methodRoleFilter, methodSearchQuery]);

  // Handle Selecting a Saved Method in the Withdrawal Modal
  const handleSelectSavedMethodInWithdrawal = (methodId: string) => {
    setSelectedSavedMethodId(methodId);
    if (methodId === 'custom') {
      return;
    }

    const saved = userSavedApprovedMethods.find((m) => m.id === methodId);
    if (!saved) return;

    setSelectedMethod(saved.method);
    if (saved.mobileNumber) {
      setBkashNumber(saved.mobileNumber);
    }
    if (saved.mobileAccountType) {
      setMobileAccountType(saved.mobileAccountType);
    }
    if (saved.bankDetails) {
      setBankName(saved.bankDetails.bankName);
      setBankAccountName(saved.bankDetails.accountName);
      setBankAccountNumber(saved.bankDetails.accountNumber);
      setBankBranchName(saved.bankDetails.branchName);
      if (saved.bankDetails.district) setBankDistrict(saved.bankDetails.district);
      if (saved.bankDetails.routingNumber) setBankRoutingNumber(saved.bankDetails.routingNumber || '');
    }
    if (saved.cryptoAddress) {
      setGeneralAccountDetails(saved.cryptoAddress);
    } else if (saved.wireDetails) {
      setGeneralAccountDetails(saved.wireDetails);
    }
  };

  // Handle Submit New Saved Method
  const handleSavePaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    let computedDetails = '';
    let bankPayload: BankAccountDetails | undefined = undefined;

    if (newMethodGateway === 'bKash') {
      computedDetails = `bKash (${newMethodMobileType}): ${newMethodMobileNumber}`;
    } else if (newMethodGateway === 'Nagad') {
      computedDetails = `Nagad (${newMethodMobileType}): ${newMethodMobileNumber}`;
    } else if (newMethodGateway === 'Rocket') {
      computedDetails = `Rocket DBBL (${newMethodMobileType}): ${newMethodMobileNumber}`;
    } else if (newMethodGateway === 'Bangladeshi Bank') {
      const bName = newMethodBankName.includes('Other') ? newMethodCustomBank || 'Bangladeshi Bank' : newMethodBankName;
      bankPayload = {
        bankName: bName,
        accountName: newMethodAccountName || currentUser.name,
        accountNumber: newMethodAccountNumber,
        branchName: newMethodBranchName,
        district: newMethodDistrict,
        routingNumber: newMethodRouting,
      };
      computedDetails = `${bName} | Acc: ${newMethodAccountNumber} (${newMethodAccountName || currentUser.name}) | Branch: ${newMethodBranchName}${newMethodRouting ? ` | Routing: ${newMethodRouting}` : ''}`;
    } else if (newMethodGateway === 'Crypto USDT') {
      computedDetails = `USDT TRC20: ${newMethodCryptoAddress}`;
    } else {
      computedDetails = newMethodWireDetails;
    }

    const res = addSavedPaymentMethod({
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      method: newMethodGateway,
      accountTitle: newMethodTitle.trim() || `${newMethodGateway} Account`,
      accountDetails: computedDetails,
      mobileAccountType: newMethodMobileType,
      mobileNumber: newMethodMobileNumber,
      bankDetails: bankPayload,
      cryptoAddress: newMethodCryptoAddress,
      wireDetails: newMethodWireDetails,
      isDefault: newMethodIsDefault,
    });

    setActionNotice(res);
    setSavedMethods(getSavedPaymentMethods());
    if (res.success) {
      setIsAddMethodModalOpen(false);
      setNewMethodTitle('');
      setNewMethodAccountNumber('');
      setNewMethodBranchName('');
      setNewMethodRouting('');
      setNewMethodCryptoAddress('');
      setNewMethodWireDetails('');
      setNewMethodIsDefault(false);
    }
    setTimeout(() => setActionNotice(null), 6000);
  };

  // Handle Approve Method (Admin)
  const handleApproveMethod = (methodId: string) => {
    const res = approveSavedPaymentMethod(methodId, currentUser);
    setActionNotice(res);
    setSavedMethods(getSavedPaymentMethods());
    setTimeout(() => setActionNotice(null), 6000);
  };

  // Handle Confirm Reject Method (Admin)
  const handleConfirmRejectMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectMethodTarget) return;

    const res = rejectSavedPaymentMethod(
      rejectMethodTarget.id,
      currentUser,
      rejectMethodReason.trim() || 'Account verification check failed'
    );
    setActionNotice(res);
    setSavedMethods(getSavedPaymentMethods());
    setRejectMethodTarget(null);
    setRejectMethodReason('');
    setTimeout(() => setActionNotice(null), 6000);
  };

  // Handle Set Default Method
  const handleSetDefaultMethod = (methodId: string) => {
    const res = setDefaultSavedPaymentMethod(methodId, currentUser.id);
    setActionNotice(res);
    setSavedMethods(getSavedPaymentMethods());
    setTimeout(() => setActionNotice(null), 5000);
  };

  // Handle Delete Method
  const handleDeleteMethod = (methodId: string) => {
    const res = deleteSavedPaymentMethod(methodId, currentUser.id, isSuperAdmin);
    setActionNotice(res);
    setSavedMethods(getSavedPaymentMethods());
    setTimeout(() => setActionNotice(null), 5000);
  };

  // Handle Withdrawal Request Submission
  const handleRequestWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check for approved invoice for current month
    const invoices = getAllInvoices();
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${(currentDate.getMonth() + 1).toString().padStart(2, '0')}`;
    
    const hasApprovedInvoice = invoices.some(inv => 
        inv.userId === currentUser.id && 
        inv.status === 'approved' &&
        inv.periodStart.startsWith(currentMonth)
    );

    if (!hasApprovedInvoice && currentUser.role !== 'super_admin') {
        setActionNotice({ success: false, message: 'Withdrawal failed: No approved invoice found for this billing cycle.' });
        return;
    }

    let computedAccountDetails = '';
    let bankDetailsPayload: BankAccountDetails | undefined = undefined;

    if (selectedMethod === 'bKash') {
      computedAccountDetails = `bKash (${mobileAccountType}): ${bkashNumber}`;
    } else if (selectedMethod === 'Nagad') {
      computedAccountDetails = `Nagad (${mobileAccountType}): ${bkashNumber}`;
    } else if (selectedMethod === 'Rocket') {
      computedAccountDetails = `Rocket DBBL (${mobileAccountType}): ${bkashNumber}`;
    } else if (selectedMethod === 'Bangladeshi Bank') {
      const finalBank = bankName.includes('Other') ? customBankName || 'Other Bank' : bankName;
      bankDetailsPayload = {
        bankName: finalBank,
        accountName: bankAccountName,
        accountNumber: bankAccountNumber,
        branchName: bankBranchName,
        district: bankDistrict,
        routingNumber: bankRoutingNumber,
      };
      computedAccountDetails = `${finalBank} | Acc: ${bankAccountNumber} (${bankAccountName}) | Branch: ${bankBranchName}${bankRoutingNumber ? ` | Routing: ${bankRoutingNumber}` : ''}`;
    } else {
      computedAccountDetails = generalAccountDetails;
    }

    const res = createPaymentRequest({
      publisherId: currentUser.id,
      amount: withdrawAmount,
      paymentMethod: selectedMethod,
      accountDetails: computedAccountDetails,
      bankDetails: bankDetailsPayload,
      saveMethodForFuture: saveWithdrawalMethodForFuture,
      savedAccountTitle: saveWithdrawalMethodTitle.trim() || undefined,
      mobileAccountType,
      mobileNumber: bkashNumber,
      cryptoAddress: selectedMethod === 'Crypto USDT' ? generalAccountDetails : undefined,
      wireDetails: selectedMethod === 'Bank Wire' ? generalAccountDetails : undefined,
    });

    setActionNotice(res);
    setPayments(getPaymentRequests());
    setLedger(getFinancialLedger());
    setSavedMethods(getSavedPaymentMethods());
    if (res.success) {
      setIsWithdrawModalOpen(false);
      setSaveWithdrawalMethodForFuture(false);
      setSaveWithdrawalMethodTitle('');
    }
    setTimeout(() => setActionNotice(null), 6000);
  };

  // Open Admin Mark Paid modal
  const handleOpenMarkPaid = (req: PaymentRequest) => {
    setMarkPaidTarget(req);
    setDisburseChannel(req.paymentMethod);
    setDisburseTrxId(generateTrxId(req.paymentMethod));
    setDisburseExchangeRate(req.bdtExchangeRate || settings.bdtExchangeRate || 122.5);
    setDisburseAdminNote(
      req.paymentMethod === 'Bangladeshi Bank'
        ? `Disbursed via Bangladesh Bank BEFTN/NPSB to ${req.bankDetails?.bankName || 'Bank Account'}`
        : `Disbursed via ${req.paymentMethod} Merchant/Personal wallet`
    );
  };

  // Confirm Mark Paid
  const handleConfirmMarkPaid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!markPaidTarget || !disburseTrxId.trim()) return;

    markPaymentPaid(
      markPaidTarget.id,
      disburseTrxId.trim(),
      currentUser,
      disburseAdminNote,
      disburseChannel,
      disburseExchangeRate
    );

    setPayments(getPaymentRequests());
    setLedger(getFinancialLedger());
    setActionNotice({
      success: true,
      message: `Payment of $${markPaidTarget.amount.toFixed(2)} USD successfully marked as PAID to ${markPaidTarget.publisherName} via ${disburseChannel}! (TrxID: ${disburseTrxId})`,
    });
    setMarkPaidTarget(null);
    setDisburseTrxId('');
    setTimeout(() => setActionNotice(null), 6000);
  };

  // Confirm Reject
  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReasonInput.trim()) return;

    rejectPaymentRequest(rejectTarget.id, rejectReasonInput.trim(), currentUser);
    setPayments(getPaymentRequests());
    setLedger(getFinancialLedger());
    setActionNotice({
      success: false,
      message: `Payment request #${rejectTarget.id} rejected and reserved balance refunded.`,
    });
    setRejectTarget(null);
    setRejectReasonInput('');
    setTimeout(() => setActionNotice(null), 6000);
  };



  const adminStats = getAdminCommissionStats();
  const liveExchangeRate = settings.bdtExchangeRate || 122.5;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <CreditCard className="w-6 h-6 text-indigo-400" />
            <h2 className="text-xl font-black text-white tracking-wide">
              Balance & Payment Settlement System
            </h2>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              LIVE GATEWAY
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {/* Universal Self-Withdrawal Button for all roles: Super Admin, Manager & Publisher */}
          <button
            onClick={() => setIsWithdrawModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center space-x-2 transition-all shadow-lg shadow-emerald-600/30 hover:scale-102"
          >
            <Plus className="w-4 h-4" />
            <span>
              {isSuperAdmin
                ? 'Request Admin Withdrawal (অ্যাডমিন নিজস্ব টাকা তুলুন)'
                : 'Request Withdrawal (টাকা তুলুন)'}
            </span>
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {actionNotice && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between shadow-xl transition-all ${
            actionNotice.success
              ? 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-200'
              : 'bg-rose-950/80 border border-rose-500/50 text-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            {actionNotice.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <span className="font-medium text-xs leading-relaxed">{actionNotice.message}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="opacity-70 hover:opacity-100 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Financial KPI Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {isSuperAdmin ? (
          <>
            <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-4 shadow-md bg-indigo-950/20 hover:border-indigo-500/50 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-indigo-300">Admin Available Balance</span>
                <Wallet className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-2xl font-black text-white font-mono mt-1">
                ${(currentUser.balance?.available ?? 0).toFixed(2)}
              </p>
              <button
                onClick={() => {
                  setWithdrawAmount(currentUser.balance?.available ?? 0);
                  setIsWithdrawModalOpen(true);
                }}
                className="mt-2 w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold shadow-md transition-all cursor-pointer"
              >
                Withdraw Available
              </button>
              <span className="text-[10px] text-indigo-300/80 mt-2 block">
                ≈ ৳{(((currentUser.balance?.available ?? 0) * liveExchangeRate)).toLocaleString()} BDT (উইথড্রয়ালযোগ্য নিজস্ব ফান্ড)
              </span>
            </div>

            <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 shadow-md bg-emerald-950/20 hover:border-emerald-500/50 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-300">Admin Commission Retained</span>
                <Coins className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-black text-emerald-400 font-mono mt-1">
                ${adminStats.totalEarnedCommission.toFixed(2)}
              </p>
              <span className="text-[10px] text-emerald-300/80 mt-1 block flex items-center">
                {settings.adminCommissionRatePercent ?? 5}% cut on all affiliate payouts
              </span>
            </div>

            <div className="bg-slate-900/90 border border-purple-500/30 rounded-2xl p-4 shadow-md bg-purple-950/20 hover:border-purple-500/50 transition-all">
              <span className="text-[11px] font-bold text-purple-300">Net Disbursed to Affiliates</span>
              <p className="text-2xl font-black text-purple-300 font-mono mt-1">
                ${adminStats.totalNetPaidOut.toFixed(2)}
              </p>
              <span className="text-[10px] text-purple-400/80 mt-1 block">
                ≈ ৳{(adminStats.totalNetPaidOut * liveExchangeRate).toLocaleString()} BDT ({adminStats.paidWithdrawalsCount} paid)
              </span>
            </div>

            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 shadow-md bg-amber-950/20 hover:border-amber-500/50 transition-all">
              <span className="text-[11px] font-bold text-amber-300">Pending Review Queue</span>
              <p className="text-2xl font-black text-amber-300 font-mono mt-1">
                ${adminStats.pendingCommission.toFixed(2)}
              </p>
              <span className="text-[10px] text-amber-300/80 mt-1 block">
                {adminStats.pendingWithdrawalsCount} requests awaiting admin approval
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[11px] font-semibold text-slate-400">Total Approved Balance</span>
              <p className="text-2xl font-black text-white font-mono mt-1">
                ${(currentUser.balance?.total ?? 0).toFixed(2)}
              </p>
              <span className="text-[10px] text-slate-500 mt-1 block">
                All-time verified earnings
              </span>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[11px] font-semibold text-emerald-400">Total Paid Out</span>
              <p className="text-2xl font-black text-emerald-300 font-mono mt-1">
                ${(currentUser.balance?.paid ?? 0).toFixed(2)}
              </p>
              <span className="text-[10px] text-emerald-400/80 mt-1 block">
                ≈ ৳{((currentUser.balance?.paid ?? 0) * liveExchangeRate).toLocaleString()} BDT
              </span>
            </div>

            <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-4 shadow-md bg-indigo-950/20">
              <span className="text-[11px] font-bold text-indigo-300">Available to Withdraw</span>
              <p className="text-2xl font-black text-white font-mono mt-1">
                ${(currentUser.balance?.available ?? 0).toFixed(2)}
              </p>
              <span className="text-[10px] text-indigo-300 mt-1 block">
                ≈ ৳{((currentUser.balance?.available ?? 0) * liveExchangeRate).toLocaleString()} BDT
              </span>
            </div>

            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 shadow-md bg-amber-950/20">
              <span className="text-[11px] font-bold text-amber-300">Pending Conversion Hold</span>
              <p className="text-2xl font-black text-amber-300 font-mono mt-1">
                ${(currentUser.balance?.pending ?? 0).toFixed(2)}
              </p>
              <span className="text-[10px] text-amber-300/80 mt-1 block">Under compliance review</span>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
            activeTab === 'requests'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Payment Requests Queue ({visibleRequests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('saved_methods')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
            activeTab === 'saved_methods'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5 text-amber-400" />
          <span>
            {isSuperAdmin
              ? 'Saved Methods & Admin Approval (পেমেন্ট মেথড অনুমোদন ও তালিকা)'
              : isManager
              ? 'Saved Methods & Team Approval (পেমেন্ট মেথড ও টিম অনুমোদন)'
              : 'Saved Payment Methods (সেভ করা পেমেন্ট মেথড)'}
          </span>
          {(isSuperAdmin || isManager) && pendingSavedMethodsCount > 0 ? (
            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-extrabold text-[10px] animate-pulse">
              {pendingSavedMethodsCount} Pending
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px]">
              {isSuperAdmin || isManager ? registrySavedMethods.length : userSavedApprovedMethods.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('ledger')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
            activeTab === 'ledger'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Immutable Financial Ledger ({visibleLedger.length})</span>
        </button>
      </div>

      {/* TAB 1: Payment Requests Table */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          {/* Filters & Search Toolbar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Box */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by User, TrxID, Bank, bKash..."
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Gateway Filter */}
              <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-xl">
                <span className="text-slate-400 text-[11px]">Gateway:</span>
                <select
                  value={gatewayFilter}
                  onChange={(e) => setGatewayFilter(e.target.value)}
                  className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="all">All Gateways</option>
                  <option value="bKash">bKash (বিকাশ)</option>
                  <option value="Nagad">Nagad (নগদ)</option>
                  <option value="Rocket">Rocket (রকেট)</option>
                  <option value="Bangladeshi Bank">Bangladeshi Bank (ব্যাংক)</option>
                  <option value="DBBL">DBBL</option>
                  <option value="Crypto USDT">Crypto USDT</option>
                  <option value="Bank Wire">Bank Wire</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-xl">
                <span className="text-slate-400 text-[11px]">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {/* Account Role Filter */}
              {isSuperAdmin && (
                <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-xl">
                  <span className="text-slate-400 text-[11px]">Account:</span>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Roles</option>
                    <option value="super_admin">Super Admin (অ্যাডমিন নিজস্ব)</option>
                    <option value="manager">Affiliate Managers (ম্যানেজার)</option>
                    <option value="publisher">Users / Publishers (ইউজার)</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Requests Container - Zero Horizontal Scroll Stacked View by Default */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            {/* Header with View Mode Switcher */}
            <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between flex-wrap gap-3 text-xs">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
                  <CreditCard className="w-4 h-4 text-indigo-400" />
                  <span>Payment Requests Queue (পেমেন্ট রিকোয়েস্ট তালিকা)</span>
                </span>
                <span className="text-[10px] text-indigo-300 bg-indigo-950/80 border border-indigo-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                  {visibleRequests.length} requests
                </span>
              </div>

              <div className="flex items-center space-x-2 flex-wrap">
                <span className="text-[11px] text-slate-400 hidden sm:inline">ভিউ মোড:</span>
                <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 space-x-1">
                  <button
                    type="button"
                    onClick={() => setRequestViewLayout('stacked')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                      requestViewLayout === 'stacked'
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
                    onClick={() => setRequestViewLayout('table')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                      requestViewLayout === 'table'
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

            {/* ================= COMPACT STACKED CARDS VIEW (DEFAULT - ZERO HORIZONTAL SCROLL) ================= */}
            {requestViewLayout === 'stacked' ? (
              <div className="p-2 sm:p-2.5 space-y-2">
                {visibleRequests.length === 0 ? (
                  <div className="py-8 text-center text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800">
                    কোনো পেমেন্ট রিকোয়েস্ট পাওয়া যায়নি (No payment requests match this criteria).
                  </div>
                ) : (
                  visibleRequests.map((req) => {
                    const commRate = req.adminCommissionRate ?? settings.adminCommissionRatePercent ?? 5.0;
                    const fee = req.fee ?? Number(((req.amount * commRate) / 100).toFixed(2));
                    const net = req.netAmount ?? Number((req.amount - fee).toFixed(2));
                    const rate = req.bdtExchangeRate || liveExchangeRate;
                    const bdt = req.bdtAmount ?? Number((net * rate).toFixed(2));
                    const reqUser = allUsers.find((u) => u.id === req.publisherId);
                    const resolvedRole = req.userRole || reqUser?.role;
                    const isAdmin = resolvedRole === 'super_admin' || req.publisherId === 'user_admin';
                    const isManagerReq = !isAdmin && (
                      resolvedRole === 'manager' ||
                      req.publisherName.toLowerCase().includes('manager') ||
                      req.publisherId.includes('mgr')
                    );

                    const isBank = req.paymentMethod === 'Bangladeshi Bank' || req.paymentMethod === 'DBBL';
                    const isMFS = req.paymentMethod === 'bKash' || req.paymentMethod === 'Nagad' || req.paymentMethod === 'Rocket';

                    return (
                      <div
                        key={req.id}
                        className="bg-slate-950/80 border border-slate-800/90 hover:border-slate-700/80 hover:bg-slate-950/95 rounded-xl p-2.5 sm:p-3 transition-all space-y-2 shadow-xs"
                      >
                        {/* ROW 1: Request ID, User Role, Name, Gateway, Status & Net Payout */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center space-x-2 flex-wrap gap-y-1 min-w-0 flex-1">
                            {/* Request ID */}
                            <span className="font-mono font-bold text-indigo-300 text-[10px] bg-indigo-950/90 border border-indigo-500/30 px-1.5 py-0.5 rounded shrink-0">
                              {req.id}
                            </span>

                            {/* User Role */}
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase border shrink-0 ${
                                isAdmin
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                  : isManagerReq
                                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                  : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                              }`}
                            >
                              {isAdmin ? 'Admin' : isManagerReq ? 'Manager' : 'User'}
                            </span>

                            {/* Publisher Name */}
                            <span className="font-bold text-white text-xs sm:text-sm truncate">
                              {req.publisherName}
                            </span>

                            {/* Payment Gateway badge */}
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded border flex items-center space-x-1 shrink-0 ${
                                req.paymentMethod === 'bKash'
                                  ? 'bg-pink-950/60 text-pink-300 border-pink-500/40'
                                  : req.paymentMethod === 'Nagad'
                                  ? 'bg-orange-950/60 text-orange-300 border-orange-500/40'
                                  : req.paymentMethod === 'Rocket'
                                  ? 'bg-purple-950/60 text-purple-300 border-purple-500/40'
                                  : isBank
                                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                                  : 'bg-slate-800 text-slate-300 border-slate-700'
                              }`}
                            >
                              {isBank && <Landmark className="w-2.5 h-2.5 mr-0.5" />}
                              {isMFS && <Smartphone className="w-2.5 h-2.5 mr-0.5" />}
                              <span>{req.paymentMethod}</span>
                            </span>

                            {/* Status badge */}
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border uppercase shrink-0 ${
                                req.status === 'paid'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : req.status === 'approved'
                                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                  : req.status === 'pending'
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>

                          {/* Right: Net Payout & Commission */}
                          <div className="flex items-center space-x-3 self-end sm:self-center shrink-0 bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                            <div className="text-right">
                              <span className="text-[9px] text-slate-400 uppercase font-semibold block leading-none">Net Payout</span>
                              <div className="font-mono font-black text-white text-sm sm:text-base tabular-nums leading-tight">
                                ${net.toFixed(2)}{' '}
                                <span className="text-[9px] text-slate-400 font-sans font-medium">USD</span>
                              </div>
                            </div>

                            <div className="h-6 w-px bg-slate-800" />

                            <div className="text-right leading-none space-y-0.5">
                              <div className="font-mono font-bold text-emerald-400 text-xs tabular-nums">
                                ≈ ৳{bdt.toLocaleString()} BDT
                              </div>
                              <div className="text-[9px] text-slate-400">
                                {isAdmin ? '0% self' : `Gross: $${req.amount.toFixed(2)} (-$${fee.toFixed(2)})`}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* ROW 2: Compact Inline Bank / Account Details, TrxID & Date */}
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-1.5 border-t border-slate-850 text-[10px]">
                          <div className="flex items-center space-x-1.5 flex-wrap gap-y-1 text-slate-300 min-w-0">
                            {/* Bank / Account Info */}
                            <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                              {isBank ? (
                                <>
                                  <Landmark className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                                  <span className="font-semibold text-slate-200">{req.bankDetails?.bankName || 'Bank'}</span>
                                  <span>• A/C: {req.bankDetails?.accountNumber} ({req.bankDetails?.accountName})</span>
                                  {req.bankDetails?.branchName && <span className="text-slate-400">({req.bankDetails.branchName})</span>}
                                </>
                              ) : (
                                <>
                                  <Smartphone className="w-2.5 h-2.5 text-pink-400 shrink-0" />
                                  <span className="font-mono font-semibold text-slate-200">{req.accountDetails}</span>
                                </>
                              )}
                            </div>

                            {/* TrxID / Reference */}
                            <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800">
                              <span className="text-slate-400 font-medium">TrxID:</span>
                              {req.trxId ? (
                                <div className="inline-flex items-center space-x-1 font-mono font-bold text-emerald-400">
                                  <span>{req.trxId}</span>
                                  <button
                                    onClick={() => handleCopy(req.trxId!, req.id)}
                                    title="Copy TrxID"
                                    className="text-slate-500 hover:text-slate-300 p-0.5"
                                  >
                                    {copiedId === req.id ? (
                                      <Check className="w-2.5 h-2.5 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-2.5 h-2.5" />
                                    )}
                                  </button>
                                </div>
                              ) : (
                                <span className="text-slate-500 italic">Pending Transfer</span>
                              )}
                            </div>

                            {/* Date */}
                            <div className="inline-flex items-center space-x-1 bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-800 text-slate-400 font-mono">
                              <Clock className="w-2.5 h-2.5 text-slate-400" />
                              <span>{new Date(req.requestedAt).toLocaleDateString()}</span>
                            </div>

                            {/* Rejection Note */}
                            {req.rejectionReason && (
                              <span className="text-rose-400 font-medium bg-rose-950/60 border border-rose-500/30 px-1.5 py-0.5 rounded">
                                {req.rejectionReason}
                              </span>
                            )}
                          </div>

                          {/* ROW 3 / Right: Actions */}
                          <div className="flex items-center space-x-1.5 shrink-0 self-end lg:self-center">
                            {/* Inspect Details Button */}
                            <button
                              onClick={() => setInspectTarget(req)}
                              title="View Full Payment Details"
                              className="px-2 py-1 rounded-lg bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white text-[10px] inline-flex items-center space-x-1 transition-colors border border-slate-700/60"
                            >
                              <Eye className="w-3 h-3 text-indigo-400" />
                              <span>Details</span>
                            </button>

                            {/* Admin Mark Paid & Reject Buttons */}
                            {isSuperAdmin && req.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleOpenMarkPaid(req)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold shadow-xs transition-all flex items-center space-x-1"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Pay / Mark Paid</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setRejectTarget(req);
                                    setRejectReasonInput('Account information verification failed');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-[10px] font-medium transition-colors border border-rose-500/30"
                                >
                                  Reject
                                </button>
                              </>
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
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 uppercase text-[10px] tracking-wider">
                      <th className="py-3.5 px-4">Request ID</th>
                      <th className="py-3.5 px-4">Account / Holder</th>
                      <th className="py-3.5 px-4">Gross &amp; Gateway</th>
                      <th className="py-3.5 px-4 text-emerald-400">
                        Admin Cut ({settings.adminCommissionRatePercent ?? 5}%)
                      </th>
                      <th className="py-3.5 px-4">Net Payout (USD / BDT)</th>
                      <th className="py-3.5 px-4">Account / Bank Details</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">TrxID / Reference</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {visibleRequests.map((req) => {
                      const commRate = req.adminCommissionRate ?? settings.adminCommissionRatePercent ?? 5.0;
                      const fee = req.fee ?? Number(((req.amount * commRate) / 100).toFixed(2));
                      const net = req.netAmount ?? Number((req.amount - fee).toFixed(2));
                      const rate = req.bdtExchangeRate || liveExchangeRate;
                      const bdt = req.bdtAmount ?? Number((net * rate).toFixed(2));
                      const reqUser = allUsers.find((u) => u.id === req.publisherId);
                      const resolvedRole = req.userRole || reqUser?.role;
                      const isAdmin = resolvedRole === 'super_admin' || req.publisherId === 'user_admin';
                      const isManagerReq = !isAdmin && (
                        resolvedRole === 'manager' ||
                        req.publisherName.toLowerCase().includes('manager') ||
                        req.publisherId.includes('mgr')
                      );

                      const isBank = req.paymentMethod === 'Bangladeshi Bank' || req.paymentMethod === 'DBBL';
                      const isMFS = req.paymentMethod === 'bKash' || req.paymentMethod === 'Nagad' || req.paymentMethod === 'Rocket';

                      return (
                        <tr key={req.id} className="hover:bg-slate-850/50 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-indigo-300">
                            {req.id}
                            <span className="text-[10px] font-normal text-slate-500 block">
                              {new Date(req.requestedAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center space-x-2">
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase border ${
                                  isAdmin
                                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                    : isManagerReq
                                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                    : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                                }`}
                              >
                                {isAdmin ? 'Admin' : isManagerReq ? 'Manager' : 'User'}
                              </span>
                              <span className="font-semibold text-slate-200 truncate">{req.publisherName}</span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-500 block mt-0.5">{req.publisherId}</span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center space-x-2">
                              <span className="font-extrabold text-white font-mono text-sm">
                                ${req.amount.toFixed(2)}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border flex items-center space-x-1 ${
                                  req.paymentMethod === 'bKash'
                                    ? 'bg-pink-950/60 text-pink-300 border-pink-500/40'
                                    : req.paymentMethod === 'Nagad'
                                    ? 'bg-orange-950/60 text-orange-300 border-orange-500/40'
                                    : req.paymentMethod === 'Rocket'
                                    ? 'bg-purple-950/60 text-purple-300 border-purple-500/40'
                                    : isBank
                                    ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                                    : 'bg-slate-800 text-slate-300 border-slate-700'
                                }`}
                              >
                                {isBank && <Landmark className="w-3 h-3 mr-0.5" />}
                                {isMFS && <Smartphone className="w-3 h-3 mr-0.5" />}
                                <span>{req.paymentMethod}</span>
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono font-extrabold text-emerald-400">
                            {isAdmin ? (
                              <>
                                <span className="text-slate-400">$0.00 USD</span>
                                <span className="text-[10px] font-normal text-slate-500 block">
                                  (0% self-withdrawal)
                                </span>
                              </>
                            ) : (
                              <>
                                -${fee.toFixed(2)} USD
                                <span className="text-[10px] font-normal text-emerald-500 block">
                                  ({commRate}% admin cut)
                                </span>
                              </>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-white">
                            <div>${net.toFixed(2)} USD</div>
                            <div className="text-[11px] text-emerald-400 font-bold mt-0.5">
                              ≈ ৳{bdt.toLocaleString()} BDT
                            </div>
                          </td>
                          <td className="py-3 px-4 max-w-[220px]">
                            {req.bankDetails ? (
                              <div className="space-y-0.5">
                                <span className="font-bold text-slate-200 text-xs block truncate" title={req.bankDetails.bankName}>
                                  {req.bankDetails.bankName}
                                </span>
                                <span className="text-[11px] font-mono text-slate-300 block truncate">
                                  A/C: {req.bankDetails.accountNumber} ({req.bankDetails.accountName})
                                </span>
                                <span className="text-[10px] text-slate-500 block truncate">
                                  Branch: {req.bankDetails.branchName}
                                </span>
                              </div>
                            ) : (
                              <div className="font-mono text-slate-300 text-xs truncate" title={req.accountDetails}>
                                {req.accountDetails}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                                req.status === 'paid'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : req.status === 'approved'
                                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                  : req.status === 'pending'
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {req.status}
                            </span>
                            {req.rejectionReason && (
                              <p className="text-[10px] text-rose-400 mt-0.5">{req.rejectionReason}</p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                            {req.trxId ? (
                              <div className="flex items-center space-x-1">
                                <span className="text-emerald-400 font-bold">{req.trxId}</span>
                                <button
                                  onClick={() => handleCopy(req.trxId!, req.id)}
                                  title="Copy TrxID"
                                  className="text-slate-500 hover:text-slate-300 p-0.5"
                                >
                                  {copiedId === req.id ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-500 italic">Pending Transfer</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              {/* Inspect Details Button */}
                              <button
                                onClick={() => setInspectTarget(req)}
                                title="View Full Payment Details"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Admin Mark Paid & Reject Buttons */}
                              {isSuperAdmin && req.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => handleOpenMarkPaid(req)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all flex items-center space-x-1"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Pay / Mark Paid</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setRejectTarget(req);
                                      setRejectReasonInput('Account information verification failed');
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-xs font-medium transition-colors"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {visibleRequests.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500 text-xs">
                          কোনো পেমেন্ট রিকোয়েস্ট পাওয়া যায়নি (No payment requests match this criteria).
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Saved Payment Methods Registry & Admin Approval Hub */}
      {activeTab === 'saved_methods' && (
        <div className="space-y-4">
          {/* Top Banner */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <Bookmark className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-extrabold text-white">
                  {isSuperAdmin
                    ? 'Payment Methods Approval & Registry (পেমেন্ট মেথড রেজিস্ট্রি ও অ্যাডমিন অনুমোদন)'
                    : isManager
                    ? 'Saved Payment Methods & Team Approval (নিজস্ব ও রেফার্ড ইউজার মেথড অনুমোদন)'
                    : 'My Saved Payment Methods (আমার সেভ করা পেমেন্ট মেথড)'}
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 max-w-3xl leading-relaxed">
                {isSuperAdmin
                  ? 'ম্যানেজার ও সরাসরি/অ্যাডমিন-রেফার্ড পাবলিশারদের সেভ করা পেমেন্ট মেথড এখানে জমা হয়। অ্যাডমিন ব্যাংক ও ওয়ালেট তথ্য যাচাই করে অনুমোদন (Approve) বা বাতিল (Reject) করবেন।'
                  : isManager
                  ? 'এখানে আপনার নিজস্ব সেভ করা পেমেন্ট মেথড (অ্যাডমিন অনুমোদনের জন্য) এবং আপনার রেফার থেকে অ্যাকাউন্ট করা ইউজারদের পেমেন্ট মেথড দেখতে ও অনুমোদন/বাতিল করতে পারবেন।'
                  : hasAssignedManager
                  ? 'আপনার বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্ট একবার সেভ করে রাখুন। আপনার ম্যানেজার তথ্য যাচাই করে অনুমোদন (Approve) দিলে উইথড্রয়ালের সময় ১-ক্লিকে সিলেক্ট করতে পারবেন।'
                  : 'আপনার বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্ট একবার সেভ করে রাখুন। অ্যাডমিন অ্যাকাউন্ট তথ্য যাচাই করে অনুমোদন (Approve) দিলে উইথড্রয়ালের সময় বারবার নম্বর ও ব্যাংক তথ্য টাইপ করতে হবে না।'}
              </p>
            </div>

            <button
              onClick={() => {
                setNewMethodTitle('');
                setNewMethodAccountNumber('');
                setNewMethodBranchName('');
                setNewMethodRouting('');
                setNewMethodCryptoAddress('');
                setNewMethodWireDetails('');
                setIsAddMethodModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold flex items-center space-x-2 shadow-lg shadow-indigo-600/30 transition-all shrink-0 self-start md:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Payment Method (মেথড সেভ করুন)</span>
            </button>
          </div>

          {/* Quick Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[11px] text-slate-400 font-medium">Total Saved Methods</span>
              <p className="text-xl font-bold font-mono text-white mt-0.5">
                {isSuperAdmin || isManager
                  ? registrySavedMethods.length
                  : savedMethods.filter((m) => m.userId === currentUser.id).length}
              </p>
            </div>

            <div className="bg-slate-900/80 border border-emerald-500/30 rounded-xl p-3.5 bg-emerald-950/15">
              <span className="text-[11px] text-emerald-300 font-bold">Approved &amp; Active</span>
              <p className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
                {isSuperAdmin || isManager
                  ? registrySavedMethods.filter((m) => m.status === 'approved').length
                  : userSavedApprovedMethods.length}
              </p>
            </div>

            <div className="bg-slate-900/80 border border-amber-500/30 rounded-xl p-3.5 bg-amber-950/15">
              <span className="text-[11px] text-amber-300 font-bold">
                {isManager ? 'Pending Team Approval' : hasAssignedManager ? 'Pending Manager Review' : 'Pending Admin Review'}
              </span>
              <p className="text-xl font-bold font-mono text-amber-400 mt-0.5">
                {pendingSavedMethodsCount}
              </p>
            </div>

            <div className="bg-slate-900/80 border border-indigo-500/30 rounded-xl p-3.5 bg-indigo-950/15">
              <span className="text-[11px] text-indigo-300 font-bold">Default Method</span>
              <p className="text-xs font-semibold text-white truncate mt-1">
                {userSavedApprovedMethods.find((m) => m.isDefault)?.accountTitle || 'Not selected'}
              </p>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={methodSearchQuery}
                onChange={(e) => setMethodSearchQuery(e.target.value)}
                placeholder="Search methods by title, holder name, number, bank..."
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Gateway Filter */}
              <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-xl">
                <span className="text-slate-400 text-[11px]">Gateway:</span>
                <select
                  value={methodGatewayFilter}
                  onChange={(e) => setMethodGatewayFilter(e.target.value)}
                  className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="all">All Gateways</option>
                  <option value="bKash">bKash (বিকাশ)</option>
                  <option value="Nagad">Nagad (নগদ)</option>
                  <option value="Rocket">Rocket (রকেট)</option>
                  <option value="Bangladeshi Bank">Bangladeshi Bank</option>
                  <option value="Crypto USDT">Crypto USDT</option>
                  <option value="Bank Wire">Bank Wire</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-xl">
                <span className="text-slate-400 text-[11px]">Status:</span>
                <select
                  value={methodStatusFilter}
                  onChange={(e) => setMethodStatusFilter(e.target.value)}
                  className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="all">All Status</option>
                  <option value="approved">Approved (অনুমোদিত)</option>
                  <option value="pending">Pending Admin Approval (অপেক্ষমান)</option>
                  <option value="rejected">Rejected (বাতিল)</option>
                </select>
              </div>

              {/* Role Filter (Super Admin & Manager) */}
              {(isSuperAdmin || isManager) && (
                <div className="flex items-center space-x-1 bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-xl">
                  <span className="text-slate-400 text-[11px]">Account:</span>
                  <select
                    value={methodRoleFilter}
                    onChange={(e) => setMethodRoleFilter(e.target.value)}
                    className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Roles</option>
                    {isSuperAdmin && <option value="super_admin">Super Admin (অ্যাডমিন নিজস্ব)</option>}
                    <option value="manager">{isManager ? 'My Own Methods (ম্যানেজার)' : 'Affiliate Managers'}</option>
                    <option value="publisher">{isManager ? 'Referred Users (টিম ইউজার)' : 'Direct / Admin Publishers'}</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Cards Grid of Saved Methods */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleSavedMethods.map((m) => {
              const isBank = m.method === 'Bangladeshi Bank' || m.method === 'DBBL';
              const isMFS = m.method === 'bKash' || m.method === 'Nagad' || m.method === 'Rocket';
              const isOwner = m.userId === currentUser.id;

              return (
                <div
                  key={m.id}
                  className={`bg-slate-900/90 border rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all hover:border-slate-700 ${
                    m.isDefault ? 'border-indigo-500/50 bg-indigo-950/10' : 'border-slate-800'
                  }`}
                >
                  <div>
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
                      <div className="flex items-center space-x-2.5">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-xl border flex items-center space-x-1 ${
                            m.method === 'bKash'
                              ? 'bg-pink-950/70 text-pink-300 border-pink-500/40'
                              : m.method === 'Nagad'
                              ? 'bg-orange-950/70 text-orange-300 border-orange-500/40'
                              : m.method === 'Rocket'
                              ? 'bg-purple-950/70 text-purple-300 border-purple-500/40'
                              : isBank
                              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                              : 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40'
                          }`}
                        >
                          {isBank && <Landmark className="w-3.5 h-3.5 mr-0.5" />}
                          {isMFS && <Smartphone className="w-3.5 h-3.5 mr-0.5" />}
                          <span>{m.method}</span>
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-white flex items-center space-x-1.5">
                            <span>{m.accountTitle}</span>
                            {m.isDefault && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center">
                                <Star className="w-2.5 h-2.5 mr-0.5 fill-amber-300" />
                                DEFAULT
                              </span>
                            )}
                          </h4>
                          <span className="text-[10px] text-slate-500 font-mono">ID: {m.id}</span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div>
                        {m.status === 'approved' && (
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center">
                            <CheckCheck className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                            Approved (অনুমোদিত)
                          </span>
                        )}
                        {m.status === 'pending' && (
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center">
                            <Clock className="w-3.5 h-3.5 mr-1 text-amber-400" />
                            {getMethodManagerId(m) ? 'Pending Manager Approval' : 'Pending Admin Approval'}
                          </span>
                        )}
                        {m.status === 'rejected' && (
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 flex items-center">
                            <XCircle className="w-3.5 h-3.5 mr-1 text-rose-400" />
                            Rejected (বাতিল)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Owner Information (for Admin & Manager team review) */}
                    {(isSuperAdmin || (isManager && m.userId !== currentUser.id)) && (
                      <div className="py-2.5 flex items-center justify-between text-xs border-b border-slate-800/60">
                        <span className="text-slate-400 text-[11px]">Account Owner:</span>
                        <div className="flex items-center space-x-1.5">
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase border ${
                              m.userRole === 'super_admin'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                : m.userRole === 'manager'
                                ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                            }`}
                          >
                            {m.userRole === 'super_admin' ? 'Admin' : m.userRole === 'manager' ? 'Manager' : 'User'}
                          </span>
                          <span className="font-semibold text-slate-200">{m.userName}</span>
                        </div>
                      </div>
                    )}

                    {/* Account Details Box */}
                    <div className="mt-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1.5 font-mono">
                      {m.bankDetails ? (
                        <>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Bank Name:</span>
                            <span className="font-bold text-white text-right">{m.bankDetails.bankName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Account Holder:</span>
                            <span className="text-slate-200">{m.bankDetails.accountName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Account Number:</span>
                            <span className="font-bold text-emerald-400">{m.bankDetails.accountNumber}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Branch &amp; District:</span>
                            <span className="text-slate-300">{m.bankDetails.branchName} ({m.bankDetails.district || 'Dhaka'})</span>
                          </div>
                          {m.bankDetails.routingNumber && (
                            <div className="flex justify-between">
                              <span className="text-slate-400 font-sans">Routing Number:</span>
                              <span className="text-slate-300">{m.bankDetails.routingNumber}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          {m.mobileNumber && (
                            <div className="flex justify-between">
                              <span className="text-slate-400 font-sans">Mobile Wallet ({m.mobileAccountType || 'Personal'}):</span>
                              <span className="font-bold text-emerald-400">{m.mobileNumber}</span>
                            </div>
                          )}
                          <div className="text-slate-300 break-all">{m.accountDetails}</div>
                        </>
                      )}
                    </div>

                    {/* Review Notes or Rejection Reason */}
                    {m.adminNote && (
                      <p className="text-[11px] text-indigo-300 mt-2 bg-indigo-950/30 border border-indigo-500/20 px-2.5 py-1.5 rounded-lg">
                        ℹ️ <strong>Admin Note:</strong> {m.adminNote}
                      </p>
                    )}
                    {m.rejectionReason && (
                      <p className="text-[11px] text-rose-300 mt-2 bg-rose-950/30 border border-rose-500/20 px-2.5 py-1.5 rounded-lg">
                        ⚠️ <strong>Rejection Reason:</strong> {m.rejectionReason}
                      </p>
                    )}
                    {m.status === 'pending' && (
                      <p className="text-[10px] text-amber-300/90 mt-2 flex items-center">
                        <Clock className="w-3 h-3 mr-1 text-amber-400 shrink-0" />
                        {getMethodManagerId(m)
                          ? 'ম্যানেজার পুঙ্খানুপুঙ্খ তথ্য চেক করার পর অনুমোদন (Approve) দিলে এটি দিয়ে সরাসরি টাকা তোলা যাবে।'
                          : 'অ্যাডমিন পুঙ্খানুপুঙ্খ তথ্য চেক করার পর অনুমোদন (Approve) দিলে এটি দিয়ে সরাসরি টাকা তোলা যাবে।'}
                      </p>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500">
                      Created: {new Date(m.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center space-x-2">
                      {/* Admin or Referring Manager Approval & Rejection buttons */}
                      {canReviewMethod(m) && m.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApproveMethod(m.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition-all flex items-center space-x-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve (অনুমোদন)</span>
                          </button>
                          <button
                            onClick={() => {
                              setRejectMethodTarget(m);
                              setRejectMethodReason('Account information verification failed');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-xs font-semibold border border-rose-500/30 transition-colors"
                          >
                            Reject (বাতিল)
                          </button>
                        </>
                      )}

                      {/* Admin or Referring Manager Re-Approve if rejected */}
                      {canReviewMethod(m) && m.status === 'rejected' && (
                        <button
                          onClick={() => handleApproveMethod(m.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/40 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition-all"
                        >
                          Re-Approve (পুনরায় অনুমোদন)
                        </button>
                      )}

                      {/* Owner Set Default */}
                      {isOwner && m.status === 'approved' && !m.isDefault && (
                        <button
                          onClick={() => handleSetDefaultMethod(m.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors flex items-center space-x-1"
                        >
                          <Star className="w-3 h-3 text-amber-400" />
                          <span>Set Default</span>
                        </button>
                      )}

                      {/* Owner / Reviewer Delete */}
                      {(isOwner || canReviewMethod(m)) && (
                        <button
                          onClick={() => handleDeleteMethod(m.id)}
                          title="Delete Payment Method"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {visibleSavedMethods.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-500 text-xs bg-slate-900/50 border border-slate-800 rounded-2xl">
                কোনো সেভ করা পেমেন্ট মেথড পাওয়া যায়নি (No saved payment methods match this criteria).
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Immutable Financial Ledger */}
      {activeTab === 'ledger' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Audited Double-Entry Financial Ledger (অডিট লেজার)
              </h3>
              <p className="text-[11px] text-slate-400">
                Every credit conversion, withdrawal reservation, bKash/Nagad/Rocket/Bank payout, and admin adjustment.
              </p>
            </div>
            <span className="text-[10px] text-emerald-400 font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 self-start sm:self-auto">
              IMMUTABLE AUDIT LOG
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Ledger ID</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Amount ($)</th>
                  <th className="py-3 px-4">Balance After</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Performed By</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {visibleLedger.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-850/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-400">{item.id}</td>
                    <td className="py-3 px-4 font-sans text-slate-200 font-semibold truncate max-w-[150px]">
                      {item.publisherName}
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          item.amount > 0
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {item.type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold">
                      <span className={item.amount > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {item.amount > 0 ? '+' : ''}${Math.abs(item.amount).toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-white font-bold">${item.balanceAfter.toFixed(2)}</td>
                    <td className="py-3 px-4 font-sans text-slate-300 max-w-sm truncate" title={item.description}>
                      {item.description}
                    </td>
                    <td className="py-3 px-4 font-sans text-slate-400 text-[11px]">{item.performedBy}</td>
                    <td className="py-3 px-4 text-right text-slate-500 text-[10px]">
                      {new Date(item.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODAL 1: Request Withdrawal (User / Manager) ================= */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-hidden">
          <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-lg w-full shadow-2xl animate-in zoom-in-95 flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                  <CreditCard className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Submit Withdrawal Request
                    <span className="text-xs font-normal text-slate-400">(টাকা তোলার আবেদন)</span>
                  </h3>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                    <span>Available:</span>
                    <span className="text-emerald-400 font-mono font-bold">${(currentUser.balance?.available ?? 0).toFixed(2)} USD</span>
                    <span>(≈ ৳{(((currentUser.balance?.available ?? 0) * liveExchangeRate)).toLocaleString()} BDT)</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRequestWithdrawal} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs overscroll-contain">
                {/* Requester Identity & Available Balance Header */}
                <div className="p-3.5 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-indigo-500/20">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${
                          isSuperAdmin
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            : currentUser.role === 'manager'
                            ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                            : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                        }`}
                      >
                        {isSuperAdmin ? 'Super Admin' : currentUser.role === 'manager' ? 'Manager' : 'User'}
                      </span>
                      <span className="text-white font-bold">{currentUser.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{currentUser.email}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Your Available Balance:</span>
                      <span className="font-mono text-xl font-black text-white">
                        ${(currentUser.balance?.available ?? 0).toFixed(2)} USD
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[11px]">Equivalent BDT:</span>
                      <span className="font-mono text-base font-bold text-emerald-400">
                        ≈ ৳{(((currentUser.balance?.available ?? 0) * liveExchangeRate)).toLocaleString()} BDT
                      </span>
                    </div>
                  </div>
                </div>

                {/* Saved & Approved Payment Method 1-Click Selector */}
                {userSavedApprovedMethods.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-indigo-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-indigo-300 flex items-center">
                        <Bookmark className="w-3.5 h-3.5 mr-1 text-amber-400" />
                        Choose Saved &amp; Approved Method (সেভ করা মেথড থেকে বেছে নিন):
                      </span>
                      <span className="text-[10px] text-emerald-400 font-semibold">
                        {userSavedApprovedMethods.length} Approved
                      </span>
                    </div>

                    <select
                      value={selectedSavedMethodId}
                      onChange={(e) => handleSelectSavedMethodInWithdrawal(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-semibold text-xs cursor-pointer focus:border-indigo-500"
                    >
                      <option value="custom">+ Enter New / Custom Payment Details (নতুন তথ্য দিয়ে তুলুন)</option>
                      {userSavedApprovedMethods.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.isDefault ? '★ [Default] ' : ''}[{m.method}] {m.accountTitle} ({m.mobileNumber || m.bankDetails?.accountNumber || m.cryptoAddress?.slice(0, 10)})
                        </option>
                      ))}
                    </select>

                    {selectedSavedMethodId !== 'custom' && (
                      <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center justify-between">
                        <span className="flex items-center">
                          <CheckCheck className="w-3.5 h-3.5 mr-1 text-emerald-400 shrink-0" />
                          অ্যাডমিন কর্তৃক অনুমোদিত মেথডের তথ্য স্বয়ংক্রিয়ভাবে পূরণ হয়েছে।
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectSavedMethodInWithdrawal('custom')}
                          className="text-[10px] text-slate-400 underline hover:text-white ml-2"
                        >
                          Custom Entry
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Notice for pending methods */}
                {userSavedPendingMethods.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-500/30 text-[11px] text-amber-300 flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1.5 text-amber-400 shrink-0" />
                    <span>
                      আপনার <strong>{userSavedPendingMethods.length}টি মেথড</strong>{' '}
                      {hasAssignedManager
                        ? 'ম্যানেজার অনুমোদনের অপেক্ষায় আছে (Pending Manager Approval)। আপনার ম্যানেজার চেক করে অনুমোদন দিলে আপনি সেটি দিয়ে উইথড্র করতে পারবেন।'
                        : 'অ্যাডমিন অনুমোদনের অপেক্ষায় আছে (Pending Admin Approval)। অ্যাডমিন চেক করে অনুমোদন দিলে আপনি সেটি দিয়ে উইথড্র করতে পারবেন।'}
                    </span>
                  </div>
                )}

                {/* Amount Input */}
                <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-300">
                      Withdrawal Amount ($ USD) *
                    </label>
                    <span className="text-[10px] text-slate-400">Min: ${settings.minWithdrawalUSD} USD</span>
                  </div>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="number"
                      step="1"
                      min={settings.minWithdrawalUSD}
                      max={currentUser.balance?.available ?? 0}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(parseFloat(e.target.value) || 0)}
                      required
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-lg font-bold focus:border-indigo-500"
                    />
                  </div>

                  {/* Quick Fill Percentage Buttons */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500">Quick:</span>
                      {[0.25, 0.5, 0.75, 1.0].map((pct) => {
                        const avail = currentUser.balance?.available ?? 0;
                        const calcAmt = Math.max(0, Math.floor(avail * pct));
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setWithdrawAmount(calcAmt)}
                            className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 font-mono transition-colors"
                          >
                            {pct === 1.0 ? 'Max (100%)' : `${pct * 100}%`}
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Rate: $1 = ৳{liveExchangeRate}</span>
                  </div>
                </div>

                {/* Gateway Selection Tabs / Chips */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-2">
                    Select Payout Method (পেমেন্ট মাধ্যম বেছে নিন) *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMethod('bKash')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        selectedMethod === 'bKash'
                          ? 'bg-pink-950/70 border-pink-500 text-pink-200 shadow-md shadow-pink-950/40 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 mx-auto mb-1 text-pink-400" />
                      <span>bKash (বিকাশ)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod('Nagad')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        selectedMethod === 'Nagad'
                          ? 'bg-orange-950/70 border-orange-500 text-orange-200 shadow-md shadow-orange-950/40 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 mx-auto mb-1 text-orange-400" />
                      <span>Nagad (নগদ)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod('Rocket')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        selectedMethod === 'Rocket'
                          ? 'bg-purple-950/70 border-purple-500 text-purple-200 shadow-md shadow-purple-950/40 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 mx-auto mb-1 text-purple-400" />
                      <span>Rocket (রকেট)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod('Bangladeshi Bank')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        selectedMethod === 'Bangladeshi Bank'
                          ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200 shadow-md shadow-emerald-950/40 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Landmark className="w-4 h-4 mx-auto mb-1 text-emerald-400" />
                      <span>Bank (যেকোনো ব্যাংক)</span>
                    </button>
                  </div>

                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMethod('Crypto USDT')}
                      className={`flex-1 py-1.5 px-3 rounded-xl border text-center text-[11px] transition-all ${
                        selectedMethod === 'Crypto USDT'
                          ? 'bg-indigo-950/70 border-indigo-500 text-indigo-200 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Crypto USDT (TRC20)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedMethod('Bank Wire')}
                      className={`flex-1 py-1.5 px-3 rounded-xl border text-center text-[11px] transition-all ${
                        selectedMethod === 'Bank Wire'
                          ? 'bg-indigo-950/70 border-indigo-500 text-indigo-200 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      International Wire
                    </button>
                  </div>
                </div>

                {/* Conditional Inputs: Mobile Banking (bKash/Nagad/Rocket) */}
                {(selectedMethod === 'bKash' || selectedMethod === 'Nagad' || selectedMethod === 'Rocket') && (
                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs flex items-center">
                        <Smartphone className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
                        {selectedMethod} Wallet Details
                      </span>
                      <div className="flex items-center space-x-1">
                        {(['Personal', 'Merchant', 'Agent'] as const).map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setMobileAccountType(type)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
                              mobileAccountType === type
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">
                        {selectedMethod} Mobile Number (মোবাইল নম্বর) *
                      </label>
                      <input
                        type="text"
                        required
                        value={bkashNumber}
                        onChange={(e) => setBkashNumber(e.target.value)}
                        placeholder="e.g. 01712-345678 or +880 1712345678"
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* Conditional Inputs: Bangladeshi Bank */}
                {selectedMethod === 'Bangladeshi Bank' && (
                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="flex items-center space-x-1.5 pb-2 border-b border-slate-800">
                      <Landmark className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-white text-xs">
                        Bangladeshi Bank Account Details (ব্যাংক একাউন্ট বিবরণী)
                      </span>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">Select Bank Name (ব্যাংক বেছে নিন) *</label>
                      <select
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-medium cursor-pointer"
                      >
                        {BANGLADESHI_BANKS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>

                    {bankName.includes('Other') && (
                      <div>
                        <label className="text-[10px] font-semibold text-slate-400">Specify Bank Name *</label>
                        <input
                          type="text"
                          required
                          value={customBankName}
                          onChange={(e) => setCustomBankName(e.target.value)}
                          placeholder="Enter your Bangladeshi Bank Name"
                          className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-400">Account Holder Name (অ্যাকাউন্টধারীর নাম) *</label>
                        <input
                          type="text"
                          required
                          value={bankAccountName}
                          onChange={(e) => setBankAccountName(e.target.value)}
                          placeholder="Full Name on Bank Account"
                          className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-slate-400">Account Number (একাউন্ট নম্বর) *</label>
                        <input
                          type="text"
                          required
                          value={bankAccountNumber}
                          onChange={(e) => setBankAccountNumber(e.target.value)}
                          placeholder="e.g. 20501234567890"
                          className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-400">Branch Name (শাখা) *</label>
                        <input
                          type="text"
                          required
                          value={bankBranchName}
                          onChange={(e) => setBankBranchName(e.target.value)}
                          placeholder="e.g. Agrabad / Gulshan"
                          className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-slate-400">District (জেলা) *</label>
                        <input
                          type="text"
                          required
                          value={bankDistrict}
                          onChange={(e) => setBankDistrict(e.target.value)}
                          placeholder="e.g. Dhaka"
                          className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-slate-400">Routing Number (রাউটিং - 9 digit)</label>
                        <input
                          type="text"
                          value={bankRoutingNumber}
                          onChange={(e) => setBankRoutingNumber(e.target.value)}
                          placeholder="e.g. 125271890"
                          className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Conditional Inputs: Crypto / Wire */}
                {(selectedMethod === 'Crypto USDT' || selectedMethod === 'Bank Wire') && (
                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">
                      {selectedMethod === 'Crypto USDT' ? 'USDT TRC20 Wallet Address *' : 'International Wire Details (IBAN/SWIFT) *'}
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={generalAccountDetails}
                      onChange={(e) => setGeneralAccountDetails(e.target.value)}
                      placeholder={selectedMethod === 'Crypto USDT' ? 'e.g. TWEg289sAkf892kLs91278smAdf90231' : 'Bank Name, SWIFT Code, IBAN, Beneficiary Name'}
                      className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-xs"
                    />
                  </div>
                )}

                {/* Option to Save Method for Future Withdrawals */}
                {selectedSavedMethodId === 'custom' && (
                  <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                    <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveWithdrawalMethodForFuture}
                        onChange={(e) => setSaveWithdrawalMethodForFuture(e.target.checked)}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-xs font-semibold text-white">
                        Save this payment method for future withdrawals (ভবিষ্যতের জন্য সেভ করুন)
                      </span>
                    </label>
                    {saveWithdrawalMethodForFuture && (
                      <div className="pt-1 space-y-1">
                        <input
                          type="text"
                          value={saveWithdrawalMethodTitle}
                          onChange={(e) => setSaveWithdrawalMethodTitle(e.target.value)}
                          placeholder="Method Title (e.g. My Personal bKash or IBBL Salary A/C)"
                          className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs"
                        />
                        <span className="text-[10px] text-amber-300 block">
                          ℹ️{' '}
                          {hasAssignedManager
                            ? 'এই মেথডটি আপনার প্রোফাইলে সেভ হবে এবং আপনার ম্যানেজারের অনুমোদনের (Manager Approval) জন্য পেন্ডিং থাকবে।'
                            : 'এই মেথডটি আপনার প্রোফাইলে সেভ হবে এবং অ্যাডমিন অনুমোদনের (Admin Approval) জন্য পেন্ডিং থাকবে।'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Live Calculation Card */}
                {(() => {
                  const commRate = isSuperAdmin ? 0 : (settings.adminCommissionRatePercent ?? 5.0);
                  const fee = Number(((withdrawAmount * commRate) / 100).toFixed(2));
                  const net = Number((withdrawAmount - fee).toFixed(2));
                  const bdtTotal = Number((net * liveExchangeRate).toFixed(2));

                  return (
                    <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Gross Requested Amount:</span>
                        <span className="font-mono font-bold text-white">${withdrawAmount.toFixed(2)} USD</span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span className="flex items-center">
                          <Coins className="w-3.5 h-3.5 mr-1" />
                          Admin Commission ({commRate}%):
                        </span>
                        <span className="font-mono font-bold">
                          {isSuperAdmin ? '$0.00 USD (0% Admin Self-Rate)' : `-${fee.toFixed(2)} USD`}
                        </span>
                      </div>
                      <div className="flex justify-between text-white font-bold border-t border-slate-800 pt-2">
                        <span>Net Payout You Receive:</span>
                        <div className="text-right">
                          <span className="font-mono text-emerald-400 text-sm block">
                            ${net.toFixed(2)} USD
                          </span>
                          <span className="text-[11px] font-mono text-emerald-300 font-bold block">
                            ≈ ৳{bdtTotal.toLocaleString()} BDT
                          </span>
                        </div>
                      </div>
                      {isSuperAdmin && (
                        <p className="text-[10px] text-indigo-300 bg-indigo-950/40 p-2 rounded-lg border border-indigo-500/20 mt-1">
                          ℹ️ অ্যাডমিন সেলফ-উইথড্রয়াল: এই টাকা অ্যাডমিনের নিজস্ব ওয়ালেট থেকে পেন্ডিং কিউতে জমা হবে এবং অ্যাডমিন যেকোনো গেটওয়ে (বিকাশ, নগদ, রকেট, ব্যাংক) সিলেক্ট করে অনুমোদন (Approve &amp; Pay) করতে পারবেন।
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Pinned Sticky Footer */}
              {(() => {
                const commRate = isSuperAdmin ? 0 : (settings.adminCommissionRatePercent ?? 5.0);
                const fee = Number(((withdrawAmount * commRate) / 100).toFixed(2));
                const net = Number((withdrawAmount - fee).toFixed(2));
                const bdtTotal = Number((net * liveExchangeRate).toFixed(2));

                return (
                  <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/95 flex items-center justify-between shrink-0">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Net Payout:</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm">
                        ${net.toFixed(2)} USD <span className="text-slate-400 text-xs font-normal">(≈ ৳{bdtTotal.toLocaleString()} BDT)</span>
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setIsWithdrawModalOpen(false)}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors font-medium text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={
                          (currentUser.balance?.available ?? 0) < withdrawAmount ||
                          withdrawAmount < settings.minWithdrawalUSD
                        }
                        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/30 transition-all text-xs"
                      >
                        Confirm &amp; Submit Request
                      </button>
                    </div>
                  </div>
                );
              })()}
            </form>
          </div>
        </div>
      )}



      {/* ================= MODAL 3: Admin Mark Paid / Disburse Selected Request ================= */}
      {markPaidTarget && isSuperAdmin && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-hidden">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl max-w-lg w-full shadow-2xl animate-in zoom-in-95 flex flex-col max-h-[92vh] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Disburse &amp; Mark Paid: {markPaidTarget.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMarkPaidTarget(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmMarkPaid} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 text-xs overscroll-contain">
                {/* Recipient Snapshot */}
                <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-xs">Recipient:</span>
                    <span className="font-bold text-white text-xs">{markPaidTarget.publisherName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-xs">Net Payout (USD):</span>
                    <span className="font-mono font-black text-emerald-400 text-sm">
                      ${(markPaidTarget.netAmount ?? markPaidTarget.amount).toFixed(2)} USD
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-850 pt-1.5">
                    <span className="text-slate-400 text-xs">Equivalent in BDT:</span>
                    <span className="font-mono font-black text-emerald-300 text-sm">
                      ≈ ৳{(((markPaidTarget.netAmount ?? markPaidTarget.amount) * disburseExchangeRate)).toLocaleString()} BDT
                    </span>
                  </div>
                </div>

                {/* Recipient Account Details Summary */}
                <div className="p-3.5 rounded-2xl bg-indigo-950/30 border border-indigo-500/30 space-y-1.5">
                  <span className="text-[11px] font-bold text-indigo-300 block">
                    Beneficiary Payout Destination:
                  </span>
                  {markPaidTarget.bankDetails ? (
                    <div className="text-slate-300 space-y-1 font-mono text-[11px]">
                      <p><strong className="text-white">Bank:</strong> {markPaidTarget.bankDetails.bankName}</p>
                      <p><strong className="text-white">A/C Name:</strong> {markPaidTarget.bankDetails.accountName}</p>
                      <p><strong className="text-white">A/C Number:</strong> {markPaidTarget.bankDetails.accountNumber}</p>
                      <p><strong className="text-white">Branch:</strong> {markPaidTarget.bankDetails.branchName} ({markPaidTarget.bankDetails.district})</p>
                      {markPaidTarget.bankDetails.routingNumber && (
                        <p><strong className="text-white">Routing:</strong> {markPaidTarget.bankDetails.routingNumber}</p>
                      )}
                    </div>
                  ) : (
                    <p className="font-mono text-slate-200 text-xs">{markPaidTarget.accountDetails}</p>
                  )}
                </div>

                {/* Disbursal Gateway selection */}
                <div>
                  <label className="text-[10px] font-semibold text-slate-300 block mb-1">
                    Payment Gateway Used for Disbursal *
                  </label>
                  <select
                    value={disburseChannel}
                    onChange={(e) => {
                      const m = e.target.value as PaymentMethod;
                      setDisburseChannel(m);
                      setDisburseTrxId(generateTrxId(m));
                    }}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs"
                  >
                    <option value="bKash">bKash (বিকাশ মার্চেন্ট / পার্সোনাল)</option>
                    <option value="Nagad">Nagad (নগদ ডিসবার্সমেন্ট)</option>
                    <option value="Rocket">Rocket (রকেট ডিবিবিএল)</option>
                    <option value="Bangladeshi Bank">Bangladeshi Bank Transfer (BEFTN / NPSB / RTGS)</option>
                    <option value="DBBL">Dutch-Bangla Bank (DBBL)</option>
                    <option value="Crypto USDT">Crypto USDT (TRC20)</option>
                    <option value="Bank Wire">International Bank Wire</option>
                  </select>
                </div>

                {/* TrxID Reference */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-semibold text-slate-300">
                      Transaction Reference (TrxID / BEFTN Voucher) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setDisburseTrxId(generateTrxId(disburseChannel))}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold flex items-center"
                    >
                      <RefreshCw className="w-3 h-3 mr-0.5" />
                      <span>Auto TrxID</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={disburseTrxId}
                    onChange={(e) => setDisburseTrxId(e.target.value)}
                    placeholder="e.g. BKS882194012"
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-emerald-500/50 rounded-xl text-emerald-400 font-mono text-sm font-bold"
                  />
                </div>

                {/* Exchange Rate */}
                <div>
                  <label className="text-[10px] font-semibold text-slate-300">
                    Exchange Rate ($1 USD = X BDT)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={disburseExchangeRate}
                    onChange={(e) => setDisburseExchangeRate(parseFloat(e.target.value) || 122.5)}
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-xs"
                  />
                </div>

                {/* Admin Note */}
                <div>
                  <label className="text-[10px] font-semibold text-slate-400">Admin Disbursal Note</label>
                  <input
                    type="text"
                    value={disburseAdminNote}
                    onChange={(e) => setDisburseAdminNote(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/90 flex justify-end space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMarkPaidTarget(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/30 text-xs"
                >
                  Confirm &amp; Disburse Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: Admin Reject Withdrawal ================= */}
      {rejectTarget && isSuperAdmin && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-sm font-bold text-white mb-2">
              Reject Withdrawal Request: {rejectTarget.id}
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              Rejecting this request will immediately refund the reserved balance (${rejectTarget.amount.toFixed(2)} USD) back to <strong className="text-white">{rejectTarget.publisherName}</strong>.
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-semibold text-slate-400">Rejection Reason *</label>
                <textarea
                  value={rejectReasonInput}
                  onChange={(e) => setRejectReasonInput(e.target.value)}
                  required
                  rows={2}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-3.5 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold"
                >
                  Confirm Rejection &amp; Refund
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 5: Inspect Details Modal ================= */}
      {inspectTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">
                  Payment Voucher Details
                </h3>
              </div>
              <button onClick={() => setInspectTarget(null)} className="text-slate-400 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs font-mono">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Request ID:</span>
                  <span className="font-bold text-white">{inspectTarget.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Account:</span>
                  <span className="text-indigo-300 font-sans font-bold">{inspectTarget.publisherName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Gateway:</span>
                  <span className="text-purple-300 font-bold">{inspectTarget.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status:</span>
                  <span className="uppercase font-bold text-emerald-400">{inspectTarget.status}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Gross Amount:</span>
                  <span className="font-bold text-white">${inspectTarget.amount.toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>Admin Cut:</span>
                  <span>-${(inspectTarget.fee ?? 0).toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between border-t border-slate-850 pt-1 text-white font-bold">
                  <span>Net Disbursed:</span>
                  <span>${(inspectTarget.netAmount ?? inspectTarget.amount).toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-bold">
                  <span>Equivalent BDT:</span>
                  <span>
                    ≈ ৳{(inspectTarget.bdtAmount ?? ((inspectTarget.netAmount ?? inspectTarget.amount) * liveExchangeRate)).toLocaleString()} BDT
                  </span>
                </div>
              </div>

              {inspectTarget.bankDetails ? (
                <div className="p-3 bg-slate-950 rounded-xl border border-emerald-500/30 space-y-1">
                  <span className="text-[10px] text-emerald-400 uppercase font-bold block font-sans">
                    Bangladeshi Bank Account
                  </span>
                  <p><strong className="text-white">Bank:</strong> {inspectTarget.bankDetails.bankName}</p>
                  <p><strong className="text-white">Holder:</strong> {inspectTarget.bankDetails.accountName}</p>
                  <p><strong className="text-white">A/C No:</strong> {inspectTarget.bankDetails.accountNumber}</p>
                  <p><strong className="text-white">Branch:</strong> {inspectTarget.bankDetails.branchName} ({inspectTarget.bankDetails.district})</p>
                  {inspectTarget.bankDetails.routingNumber && (
                    <p><strong className="text-white">Routing:</strong> {inspectTarget.bankDetails.routingNumber}</p>
                  )}
                </div>
              ) : (
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block font-sans mb-1">
                    Wallet / Destination Details
                  </span>
                  <p className="text-slate-200">{inspectTarget.accountDetails}</p>
                </div>
              )}

              {inspectTarget.trxId && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">Transaction TrxID:</span>
                    <span className="font-bold text-emerald-300 text-sm">{inspectTarget.trxId}</span>
                  </div>
                  <button
                    onClick={() => handleCopy(inspectTarget.trxId!, 'inspect')}
                    className="p-1.5 bg-slate-800 rounded-lg text-slate-300 hover:text-white"
                  >
                    {copiedId === 'inspect' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setInspectTarget(null)}
                className="px-4 py-2 bg-slate-800 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: Add New Saved Payment Method ================= */}
      {isAddMethodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-hidden">
          <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-lg w-full shadow-2xl animate-in zoom-in-95 flex flex-col max-h-[92vh] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900">
              <div className="flex items-center space-x-2">
                <Bookmark className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  Add New Payment Method (পেমেন্ট মেথড সেভ করুন)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddMethodModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentMethod} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs overscroll-contain">
                {/* Method Title / Nickname */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-300">
                  Method Nickname / Title (যেমন: পার্সোনাল বিকাশ বা মেইন ব্যাংক একাউন্ট) *
                </label>
                <input
                  type="text"
                  required
                  value={newMethodTitle}
                  onChange={(e) => setNewMethodTitle(e.target.value)}
                  placeholder="e.g. My Personal bKash or IBBL Salary A/C"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs"
                />
              </div>

              {/* Gateway Selection Tabs / Chips */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-2">
                  Select Gateway (পেমেন্ট মাধ্যম বেছে নিন) *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewMethodGateway('bKash')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      newMethodGateway === 'bKash'
                        ? 'bg-pink-950/70 border-pink-500 text-pink-200 shadow-md font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 mx-auto mb-1 text-pink-400" />
                    <span>bKash (বিকাশ)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewMethodGateway('Nagad')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      newMethodGateway === 'Nagad'
                        ? 'bg-orange-950/70 border-orange-500 text-orange-200 shadow-md font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 mx-auto mb-1 text-orange-400" />
                    <span>Nagad (নগদ)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewMethodGateway('Rocket')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      newMethodGateway === 'Rocket'
                        ? 'bg-purple-950/70 border-purple-500 text-purple-200 shadow-md font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 mx-auto mb-1 text-purple-400" />
                    <span>Rocket (রকেট)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewMethodGateway('Bangladeshi Bank')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      newMethodGateway === 'Bangladeshi Bank'
                        ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200 shadow-md font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Landmark className="w-4 h-4 mx-auto mb-1 text-emerald-400" />
                    <span>Bank (ব্যাংক)</span>
                  </button>
                </div>

                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setNewMethodGateway('Crypto USDT')}
                    className={`flex-1 py-1.5 px-3 rounded-xl border text-center text-[11px] transition-all ${
                      newMethodGateway === 'Crypto USDT'
                        ? 'bg-indigo-950/70 border-indigo-500 text-indigo-200 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Crypto USDT (TRC20)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMethodGateway('Bank Wire')}
                    className={`flex-1 py-1.5 px-3 rounded-xl border text-center text-[11px] transition-all ${
                      newMethodGateway === 'Bank Wire'
                        ? 'bg-indigo-950/70 border-indigo-500 text-indigo-200 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    International Wire
                  </button>
                </div>
              </div>

              {/* Conditional: MFS (bKash/Nagad/Rocket) */}
              {(newMethodGateway === 'bKash' || newMethodGateway === 'Nagad' || newMethodGateway === 'Rocket') && (
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs flex items-center">
                      <Smartphone className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
                      {newMethodGateway} Wallet Details
                    </span>
                    <div className="flex items-center space-x-1">
                      {(['Personal', 'Merchant', 'Agent'] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setNewMethodMobileType(type)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
                            newMethodMobileType === type
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">
                      {newMethodGateway} Mobile Number (মোবাইল নম্বর) *
                    </label>
                    <input
                      type="text"
                      required
                      value={newMethodMobileNumber}
                      onChange={(e) => setNewMethodMobileNumber(e.target.value)}
                      placeholder="e.g. 01712-345678 or +880 1712345678"
                      className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Conditional: Bangladeshi Bank */}
              {newMethodGateway === 'Bangladeshi Bank' && (
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center space-x-1.5 pb-2 border-b border-slate-800">
                    <Landmark className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold text-white text-xs">
                      Bangladeshi Bank Account Details (ব্যাংক একাউন্ট বিবরণী)
                    </span>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-400">Select Bank Name (ব্যাংক বেছে নিন) *</label>
                    <select
                      value={newMethodBankName}
                      onChange={(e) => setNewMethodBankName(e.target.value)}
                      className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs cursor-pointer"
                    >
                      {BANGLADESHI_BANKS.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  {newMethodBankName.includes('Other') && (
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">Custom Bank Name *</label>
                      <input
                        type="text"
                        required
                        value={newMethodCustomBank}
                        onChange={(e) => setNewMethodCustomBank(e.target.value)}
                        placeholder="e.g. Modhumoti Bank Limited"
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">Account Holder Name *</label>
                      <input
                        type="text"
                        required
                        value={newMethodAccountName}
                        onChange={(e) => setNewMethodAccountName(e.target.value)}
                        placeholder="Full name as in bank"
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">Account Number (একাউন্ট নম্বর) *</label>
                      <input
                        type="text"
                        required
                        value={newMethodAccountNumber}
                        onChange={(e) => setNewMethodAccountNumber(e.target.value)}
                        placeholder="e.g. 20501234567890"
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">Branch Name (শাখা) *</label>
                      <input
                        type="text"
                        required
                        value={newMethodBranchName}
                        onChange={(e) => setNewMethodBranchName(e.target.value)}
                        placeholder="e.g. Agrabad / Gulshan"
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">District (জেলা) *</label>
                      <input
                        type="text"
                        required
                        value={newMethodDistrict}
                        onChange={(e) => setNewMethodDistrict(e.target.value)}
                        placeholder="e.g. Dhaka"
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-400">Routing Number (রাউটিং - 9 digit)</label>
                      <input
                        type="text"
                        value={newMethodRouting}
                        onChange={(e) => setNewMethodRouting(e.target.value)}
                        placeholder="e.g. 125271890"
                        className="w-full mt-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Conditional: Crypto / Wire */}
              {(newMethodGateway === 'Crypto USDT' || newMethodGateway === 'Bank Wire') && (
                <div>
                  <label className="text-[10px] font-semibold text-slate-400">
                    {newMethodGateway === 'Crypto USDT' ? 'USDT TRC20 Wallet Address *' : 'International Wire Details (IBAN/SWIFT) *'}
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={newMethodGateway === 'Crypto USDT' ? newMethodCryptoAddress : newMethodWireDetails}
                    onChange={(e) =>
                      newMethodGateway === 'Crypto USDT'
                        ? setNewMethodCryptoAddress(e.target.value)
                        : setNewMethodWireDetails(e.target.value)
                    }
                    placeholder={newMethodGateway === 'Crypto USDT' ? 'e.g. TWEg289sAkf892kLs91278smAdf90231' : 'Bank Name, SWIFT Code, IBAN, Beneficiary Name'}
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-xs"
                  />
                </div>
              )}

              {/* Default Method Checkbox */}
              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newMethodIsDefault}
                  onChange={(e) => setNewMethodIsDefault(e.target.checked)}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-xs">Set as default payout method (প্রাথমিক মেথড হিসেবে সেট করুন)</span>
              </label>

              {/* Policy & Approval Notice */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] space-y-1">
                <span className="font-bold text-amber-400 flex items-center">
                  <Shield className="w-3.5 h-3.5 mr-1" />
                  {hasAssignedManager
                    ? 'Manager Approval Required (ম্যানেজার অনুমোদন বাধ্যতামূলক):'
                    : 'Admin Approval Required (অ্যাডমিন অনুমোদন বাধ্যতামূলক):'}
                </span>
                <p className="text-slate-400 leading-relaxed">
                  {isSuperAdmin
                    ? 'অ্যাডমিন অ্যাকাউন্ট দ্বারা সংরক্ষিত পেমেন্ট মেথড সরাসরি অনুমোদিত ও সক্রিয় হিসেবে যুক্ত হবে।'
                    : hasAssignedManager
                    ? 'আপনার সেভ করা পেমেন্ট মেথড আপনার ম্যানেজারের কাছে অনুমোদনের (Pending Manager Approval) জন্য জমা হবে। ম্যানেজার তথ্য যাচাই করে অনুমোদন দিলে আপনি উইথড্রয়াল করার সময় এটি ১-ক্লিকে সিলেক্ট করতে পারবেন।'
                    : 'আপনার সেভ করা পেমেন্ট মেথড অ্যাডমিন প্যানেলে অনুমোদনের (Pending Admin Approval) জন্য জমা হবে। অ্যাডমিন সবকিছু চেক করে অনুমোদন দিলে আপনি উইথড্রয়াল করার সময় এটি ১-ক্লিকে সিলেক্ট করতে পারবেন।'}
                </p>
              </div>

              </div>

              <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/90 flex justify-end space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddMethodModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl font-bold shadow-lg shadow-indigo-600/30 transition-all text-xs"
                >
                  Save &amp; Submit for Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 5: Admin / Referring Manager Reject Saved Payment Method ================= */}
      {rejectMethodTarget && canReviewMethod(rejectMethodTarget) && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
              <div className="flex items-center space-x-2 text-rose-400">
                <XCircle className="w-5 h-5" />
                <h3 className="text-sm font-bold text-white">
                  Reject Payment Method (মেথড বাতিল করুন)
                </h3>
              </div>
              <button
                onClick={() => setRejectMethodTarget(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRejectMethod} className="mt-4 space-y-3.5 text-xs">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Account Owner:</span>
                  <span className="font-bold text-white">{rejectMethodTarget.userName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Gateway &amp; Title:</span>
                  <span className="font-semibold text-slate-200">
                    [{rejectMethodTarget.method}] {rejectMethodTarget.accountTitle}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Reason for Rejection (বাতিলের কারণ লিখুন) *
                </label>
                <textarea
                  required
                  rows={3}
                  value={rejectMethodReason}
                  onChange={(e) => setRejectMethodReason(e.target.value)}
                  placeholder="e.g. Bank account holder name does not match NID, or invalid routing number."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-rose-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectMethodTarget(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold shadow-lg shadow-rose-600/30 transition-all"
                >
                  Confirm Rejection (বাতিল নিশ্চিত করুন)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
