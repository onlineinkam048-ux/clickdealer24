import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  getAllAuditLogs,
  getAllClicks,
  getAllConversions,
  getAllDevices,
  getAllInvoices,
  getAllManagers,
  getAllOffers,
  getAllSmartlinks,
  getAllUsers,
  getAuthenticatedUser,
  getConversations,
  getFinancialLedger,
  getMessages,
  getPaymentRequests,
  getPlatformSettings,
  getSavedPaymentMethods,
  loadFromStorage,
  notifyListeners,
  saveToStorage,
  STORAGE_KEYS,
  syncConfigToServer,
} from './storage';
import type {
  AuditLog,
  Conversation,
  Conversion,
  FinancialLedgerEntry,
  Invoice,
  LiveChatMessage,
  ManagerProfile,
  Offer,
  PaymentRequest,
  PlatformSettings,
  SavedPaymentMethod,
  Smartlink,
  TrackedDevice,
  TrackingClick,
  User,
} from '../types';

export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'onlineinkam048@gmail.com',
  'clickdealeradmin@gmail.com',
] as const;

export interface FirestoreSyncSummary {
  pushedDocs: number;
  deletedDocs: number;
  pulledDocs: number;
  collections: {
    users: number;
    managers: number;
    offers: number;
    smartlinks: number;
    payments: number;
    savedMethods: number;
    invoices: number;
    clicks: number;
    conversions: number;
    ledger: number;
    auditLogs: number;
    conversations: number;
    devices?: number;
  };
  timestamp: string;
}

const VALID_ROLES = new Set(['super_admin', 'manager', 'publisher', 'support']);
const VALID_USER_STATUSES = new Set(['active', 'pending', 'suspended', 'rejected']);
const VALID_OFFER_STATUSES = new Set(['active', 'paused', 'archived']);
const VALID_APPROVAL_MODES = new Set(['instant', 'manual', 'auto_period']);
const VALID_CONV_STATUSES = new Set(['pending', 'approved', 'rejected', 'reversed']);
const VALID_PAY_STATUSES = new Set(['pending', 'approved', 'paid', 'rejected']);
const VALID_METHOD_STATUSES = new Set(['pending', 'approved', 'rejected']);
const VALID_LEDGER_TYPES = new Set([
  'credit_conversion',
  'reserve_withdrawal',
  'debit_withdrawal',
  'refund_rejected_withdrawal',
  'balance_adjustment',
]);
const VALID_INVOICE_STATUSES = new Set(['pending', 'approved', 'paid']);
const VALID_AUDIT_TARGETS = new Set(['user', 'offer', 'conversion', 'payment', 'system']);

const knownRemoteIds = new Map<string, Set<string>>();
const pushedHashCache = new Map<string, string>();
let adminBootstrappedUid: string | null = null;

export function resetSyncMemoryCache(): void {
  knownRemoteIds.clear();
  pushedHashCache.clear();
  adminBootstrappedUid = null;
}

export function isBootstrappedAdminFirebaseUser(user: FirebaseUser | null): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return (BOOTSTRAPPED_ADMIN_EMAILS as readonly string[]).includes(user.email.toLowerCase());
}

function getKnownSet(colKey: string): Set<string> {
  let set = knownRemoteIds.get(colKey);
  if (!set) {
    set = new Set<string>();
    knownRemoteIds.set(colKey, set);
  }
  return set;
}

function toSafeDocId(raw: unknown, fallback = 'doc_item'): string {
  const str = String(raw || '').trim();
  const cleaned = str.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampStr(val: unknown, maxLen: number): string | undefined {
  if (val === undefined || val === null) return undefined;
  const s = String(val);
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampReqStr(val: unknown, maxLen: number, fallback: string): string {
  const s = clampStr(val, maxLen);
  return s && s.length > 0 ? s : fallback;
}

function clampNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function clampImage(val: unknown): string | undefined {
  if (typeof val !== 'string' || !val) return undefined;
  // Keep well within 250000 rule max and avoid hitting Firestore 1MB doc limit
  if (val.length > 200000) return undefined;
  return val;
}

function clampStrArray(val: unknown, maxItems: number, maxItemLen = 120): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .slice(0, maxItems)
    .map((item) => String(item ?? '').slice(0, maxItemLen))
    .filter((item) => item.length > 0);
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function pickKeys(
  source: Record<string, unknown>,
  allowedKeys: string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of allowedKeys) {
    if (k in source && source[k] !== undefined) {
      out[k] = source[k];
    }
  }
  return out;
}

function timestampToIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  if (typeof val === 'string') return val;
  return undefined;
}

function stableHash(obj: Record<string, unknown>): string {
  try {
    const keys = Object.keys(obj).sort();
    const ordered: Record<string, unknown> = {};
    for (const k of keys) ordered[k] = obj[k];
    return JSON.stringify(ordered);
  } catch {
    return String(Date.now());
  }
}

export async function ensureAdminRoleDocument(firebaseUser: FirebaseUser): Promise<void> {
  if (!isBootstrappedAdminFirebaseUser(firebaseUser)) return;
  if (adminBootstrappedUid === firebaseUser.uid) return;

  const path = `admins/${firebaseUser.uid}`;
  const ref = doc(db, 'admins', firebaseUser.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: firebaseUser.uid,
        email: clampReqStr(firebaseUser.email, 160, 'onlineinkam048@gmail.com'),
        role: 'super_admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    adminBootstrappedUid = firebaseUser.uid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== PAYLOAD BUILDERS (Validation Synchronicity) ====================

function buildPlatformSettingsPayload(
  settings: PlatformSettings,
  ownerUid: string
): Record<string, unknown> {
  const deletedUsers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_USERS, []);
  const deletedManagers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_MANAGERS, []);
  const deletedOffers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_OFFERS, []);
  const deletedSmartlinks = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SMARTLINKS, []);

  const safeAdminProfile = settings.adminProfile
    ? stripUndefined({
        ...settings.adminProfile,
        photo: clampImage(settings.adminProfile.photo) || '',
        fullName: clampStr(settings.adminProfile.fullName, 160) || 'MD Azizul Pramanik',
        email: clampStr(settings.adminProfile.email, 160) || 'clickdealeradmin@gmail.com',
        bio: clampStr(settings.adminProfile.bio, 1000),
      })
    : undefined;

  return stripUndefined({
    id: 'main',
    ownerUid: toSafeDocId(ownerUid, 'admin_owner'),
    brandName: clampStr(settings.brandName, 120),
    brandTagline: clampStr(settings.brandTagline, 200),
    brandLogo: clampImage(settings.brandLogo),
    registrationMode:
      settings.registrationMode === 'auto_approval' ? 'auto_approval' : 'manual_approval',
    adminCommissionRatePercent: clampNum(settings.adminCommissionRatePercent, 5),
    minWithdrawalUSD: clampNum(settings.minWithdrawalUSD, 5),
    defaultCurrency: clampStr(settings.defaultCurrency, 12) || 'USD',
    bdtExchangeRate: clampNum(settings.bdtExchangeRate, 120),
    systemNotice: clampStr(settings.systemNotice, 1000) || '',
    lastDailyResetAsiaDhaka: clampStr(settings.lastDailyResetAsiaDhaka, 32),
    autoDailyMidnightReset: Boolean(settings.autoDailyMidnightReset ?? true),
    maintenanceMode: Boolean(settings.maintenanceMode),
    adminProfile: safeAdminProfile,
    allowedPaymentMethods: clampStrArray(settings.allowedPaymentMethods, 20, 64),
    verticalCategories: clampStrArray(settings.verticalCategories, 60, 100),
    conversionTypes: clampStrArray(settings.conversionTypes, 40, 64),
    deletedUsers: clampStrArray(deletedUsers, 500, 160),
    deletedManagers: clampStrArray(deletedManagers, 500, 160),
    deletedOffers: clampStrArray(deletedOffers, 500, 160),
    deletedSmartlinks: clampStrArray(deletedSmartlinks, 500, 160),
  });
}

function buildUserPayload(u: User): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(u.id, 'user_item');
  const pendingOffers = Array.isArray(u.pendingOffers)
    ? u.pendingOffers.slice(0, 200).map((r) => ({
        offerId: clampReqStr(r.offerId, 128, 'offer'),
        message: clampStr(r.message, 500) || '',
        timestamp: clampStr(r.timestamp, 64) || '',
      }))
    : undefined;
  const pendingSmartlinks = Array.isArray(u.pendingSmartlinks)
    ? u.pendingSmartlinks.slice(0, 200).map((r) => ({
        smartlinkId: clampReqStr(r.smartlinkId, 128, 'smartlink'),
        message: clampStr(r.message, 500) || '',
        timestamp: clampStr(r.timestamp, 64) || '',
      }))
    : undefined;

  const data = stripUndefined({
    id: docId,
    accountNumber: typeof u.accountNumber === 'number' ? u.accountNumber : undefined,
    name: clampReqStr(u.name, 160, 'Affiliate Member'),
    username: clampStr(u.username, 120),
    email: clampReqStr(u.email, 160, `${docId}@example.com`),
    password: clampStr(u.password, 160),
    role: VALID_ROLES.has(u.role) ? u.role : 'publisher',
    status: VALID_USER_STATUSES.has(u.status) ? u.status : 'active',
    avatar: clampImage(u.avatar),
    accountType: clampStr(u.accountType, 120),
    country: clampStr(u.country, 100),
    city: clampStr(u.city, 100),
    state: clampStr(u.state, 100),
    address: clampStr(u.address, 300),
    zipCode: clampStr(u.zipCode, 32),
    phone: clampStr(u.phone, 64),
    website: clampStr(u.website, 500),
    trafficSource: clampStr(u.trafficSource, 300),
    verticals: clampStrArray(u.verticals, 40, 100),
    telegram: clampStr(u.telegram, 100),
    whatsapp: clampStr(u.whatsapp, 64),
    bio: clampStr(u.bio, 1000),
    referralCode: clampStr(u.referralCode, 64),
    referredByManagerId: clampStr(u.referredByManagerId, 128),
    assignedManagerId: clampStr(u.assignedManagerId, 128),
    deviceId: clampStr(u.deviceId, 128),
    hardwareHash: clampStr(u.hardwareHash, 128),
    deviceLabel: clampStr(u.deviceLabel, 160),
    registrationIp: clampStr(u.registrationIp, 64),
    balance: {
      total: clampNum(u.balance?.total, 0),
      paid: clampNum(u.balance?.paid, 0),
      available: clampNum(u.balance?.available, 0),
      pending: clampNum(u.balance?.pending, 0),
    },
    isOnline: typeof u.isOnline === 'boolean' ? u.isOnline : undefined,
    statusReason: clampStr(u.statusReason, 500),
    isSoftDeleted: typeof u.isSoftDeleted === 'boolean' ? u.isSoftDeleted : undefined,
    approvedOffers: clampStrArray(u.approvedOffers, 500, 128),
    pendingOffers,
    approvedSmartlinks: clampStrArray(u.approvedSmartlinks, 500, 128),
    pendingSmartlinks,
    permissions: u.permissions ? { ...u.permissions } : undefined,
    joinedAt: clampStr(u.createdAt, 64),
  });

  return { docId, data };
}

function buildManagerPayload(m: ManagerProfile): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(m.id, 'mgr_item');
  const userId = toSafeDocId(m.userId || m.id, docId);
  const data = stripUndefined({
    id: docId,
    userId,
    accountNumber: typeof m.accountNumber === 'number' ? m.accountNumber : undefined,
    name: clampReqStr(m.name, 160, 'Manager'),
    email: clampReqStr(m.email, 160, `${docId}@example.com`),
    password: clampStr(m.password, 160),
    photo: clampImage(m.photo),
    telegram: clampStr(m.telegram, 100),
    whatsapp: clampStr(m.whatsapp, 64),
    phone: clampStr(m.phone, 64),
    country: clampStr(m.country, 100),
    city: clampStr(m.city, 100),
    state: clampStr(m.state, 100),
    address: clampStr(m.address, 300),
    zipCode: clampStr(m.zipCode, 32),
    bio: clampStr(m.bio, 1000),
    referralCode: clampReqStr(m.referralCode, 64, `MGR_${docId.slice(0, 8)}`),
    referralUrl: clampStr(m.referralUrl, 500),
    assignedPublisherCount: clampNum(m.assignedPublisherCount, 0),
    status: VALID_USER_STATUSES.has(m.status) ? m.status : 'active',
    totalTeamRevenue: clampNum(m.totalTeamRevenue, 0),
    permissions: m.permissions ? { ...m.permissions } : undefined,
  });
  return { docId, data };
}

function buildOfferPayload(o: Offer): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(o.id, 'offer_item');
  const data = stripUndefined({
    id: docId,
    offerCode: clampReqStr(o.offerCode, 64, docId.slice(0, 16)),
    name: clampReqStr(o.name, 200, 'CPA Offer'),
    advertiser: clampStr(o.advertiser, 160),
    category: clampStr(o.category, 100),
    description: clampStr(o.description, 2000),
    countries: clampStrArray(o.countries, 100, 64),
    allowedDevices: clampStrArray(o.allowedDevices, 20, 64),
    allowedTraffic: clampStrArray(o.allowedTraffic, 50, 80),
    restrictedTraffic: clampStrArray(o.restrictedTraffic, 50, 80),
    payout: clampNum(o.payout, 0),
    currency: clampStr(o.currency, 12) || 'USD',
    conversionType: clampStr(o.conversionType, 64),
    conversionEvent: clampStr(o.conversionEvent, 120),
    offerUrl: clampStr(o.offerUrl, 1500),
    trafficSource: clampStr(o.trafficSource, 300),
    termsAndConditions: clampStr(o.termsAndConditions, 2000),
    trackingUrlTemplate: clampStr(o.trackingUrlTemplate, 1500),
    previewUrl: clampStr(o.previewUrl, 1500),
    status: VALID_OFFER_STATUSES.has(o.status) ? o.status : 'active',
    approvalMode: VALID_APPROVAL_MODES.has(o.approvalMode) ? o.approvalMode : 'instant',
    autoPeriodDays: typeof o.autoPeriodDays === 'number' ? o.autoPeriodDays : undefined,
    requiresApplication: typeof o.requiresApplication === 'boolean' ? o.requiresApplication : undefined,
    hits: clampNum(o.hits, 0),
    clicks: clampNum(o.clicks, 0),
    uniqueClicks: clampNum(o.uniqueClicks, 0),
    conversions: clampNum(o.conversions, 0),
    revenue: clampNum(o.revenue, 0),
    epc: clampNum(o.epc, 0),
    cr: clampNum(o.cr, 0),
    image: clampImage(o.image),
    isPromoted: typeof o.isPromoted === 'boolean' ? o.isPromoted : undefined,
    recordedAt: clampStr(o.createdAt, 64),
  });
  return { docId, data };
}

function buildSmartlinkPayload(s: Smartlink): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(s.id, 'sl_item');
  const data = stripUndefined({
    id: docId,
    smartlinkCode: clampReqStr(s.smartlinkCode, 64, docId.slice(0, 16)),
    name: clampReqStr(s.name, 200, 'Smartlink'),
    vertical: clampStr(s.vertical, 100),
    payoutModel: clampStr(s.payoutModel, 64),
    targetGeos: clampStrArray(s.targetGeos, 100, 64),
    allowedDevices: clampStrArray(s.allowedDevices, 20, 64),
    allowedTraffic: clampStrArray(s.allowedTraffic, 50, 80),
    restrictedTraffic: clampStrArray(s.restrictedTraffic, 50, 80),
    fallbackUrl: clampStr(s.fallbackUrl, 1500),
    epc: clampNum(s.epc, 0),
    cr: clampNum(s.cr, 0),
    activeOfferCount: clampNum(s.activeOfferCount, 0),
    status: VALID_OFFER_STATUSES.has(s.status) ? s.status : 'active',
    description: clampStr(s.description, 2000),
    termsAndConditions: clampStr(s.termsAndConditions, 2000),
    trackingUrlTemplate: clampStr(s.trackingUrlTemplate, 1500),
    image: clampImage(s.image),
    totalClicks: clampNum(s.totalClicks, 0),
    totalConversions: clampNum(s.totalConversions, 0),
    totalRevenue: clampNum(s.totalRevenue, 0),
    externalBaseUrl: clampStr(s.externalBaseUrl, 1500),
    approvalMode: s.approvalMode && VALID_APPROVAL_MODES.has(s.approvalMode) ? s.approvalMode : undefined,
    requiresApplication: typeof s.requiresApplication === 'boolean' ? s.requiresApplication : undefined,
    recordedAt: clampStr(s.createdAt, 64),
  });
  return { docId, data };
}

function buildClickPayload(c: TrackingClick): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(c.id || c.clickId, 'clk_item');
  const data = stripUndefined({
    id: docId,
    clickId: clampReqStr(c.clickId, 128, docId),
    offerId: clampReqStr(c.offerId, 128, 'offer'),
    offerName: clampStr(c.offerName, 200),
    publisherId: clampReqStr(c.publisherId, 128, 'pub'),
    publisherName: clampStr(c.publisherName, 160),
    managerId: clampStr(c.managerId, 128),
    ip: clampStr(c.ip, 64),
    country: clampStr(c.country, 64),
    device: clampStr(c.device, 64),
    trafficSource: clampStr(c.trafficSource, 200),
    sub1: clampStr(c.sub1, 200),
    sub2: clampStr(c.sub2, 200),
    isUnique: Boolean(c.isUnique),
    converted: Boolean(c.converted),
    recordedAt: clampStr(c.timestamp, 64),
  });
  return { docId, data };
}

function buildConversionPayload(c: Conversion): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(c.id, 'conv_item');
  const data = stripUndefined({
    id: docId,
    clickId: clampStr(c.clickId, 128),
    offerId: clampReqStr(c.offerId, 128, 'offer'),
    offerName: clampStr(c.offerName, 200),
    publisherId: clampReqStr(c.publisherId, 128, 'pub'),
    publisherName: clampStr(c.publisherName, 160),
    managerId: clampStr(c.managerId, 128),
    payout: clampNum(c.payout, 0),
    currency: clampStr(c.currency, 12) || 'USD',
    status: VALID_CONV_STATUSES.has(c.status) ? c.status : 'pending',
    txid: clampStr(c.txid, 128),
    country: clampStr(c.country, 64),
    ip: clampStr(c.ip, 64),
    device: clampStr(c.device, 64),
    trafficSource: clampStr(c.trafficSource, 200),
    sub1: clampStr(c.sub1, 200),
    approvedAt: clampStr(c.approvedAt, 64),
    reviewReason: clampStr(c.reviewReason, 500),
    isAutoApproved: typeof c.isAutoApproved === 'boolean' ? c.isAutoApproved : undefined,
    recordedAt: clampStr(c.timestamp, 64),
  });
  return { docId, data };
}

function buildPaymentPayload(p: PaymentRequest): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(p.id, 'pay_item');
  const data = stripUndefined({
    id: docId,
    publisherId: clampReqStr(p.publisherId, 128, 'pub'),
    publisherName: clampStr(p.publisherName, 160),
    userRole: clampStr(p.userRole, 32),
    amount: clampNum(p.amount, 0),
    currency: clampStr(p.currency, 12) || 'USD',
    paymentMethod: clampReqStr(p.paymentMethod, 64, 'bKash'),
    accountDetails: clampStr(p.accountDetails, 500),
    bankDetails: p.bankDetails ? stripUndefined({ ...p.bankDetails }) : undefined,
    bdtAmount: typeof p.bdtAmount === 'number' ? p.bdtAmount : undefined,
    bdtExchangeRate: typeof p.bdtExchangeRate === 'number' ? p.bdtExchangeRate : undefined,
    status: VALID_PAY_STATUSES.has(p.status) ? p.status : 'pending',
    requestedAt: clampStr(p.requestedAt, 64),
    processedAt: clampStr(p.processedAt, 64),
    trxId: clampStr(p.trxId, 128),
    rejectionReason: clampStr(p.rejectionReason, 500),
    fee: typeof p.fee === 'number' ? p.fee : undefined,
    adminCommissionRate: typeof p.adminCommissionRate === 'number' ? p.adminCommissionRate : undefined,
    netAmount: typeof p.netAmount === 'number' ? p.netAmount : undefined,
    adminNote: clampStr(p.adminNote, 500),
    disbursedBy: clampStr(p.disbursedBy, 160),
  });
  return { docId, data };
}

function buildSavedMethodPayload(
  m: SavedPaymentMethod
): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(m.id, 'sm_item');
  const data = stripUndefined({
    id: docId,
    userId: clampReqStr(m.userId, 128, 'user'),
    userName: clampStr(m.userName, 160),
    userRole: clampStr(m.userRole, 32),
    method: clampReqStr(m.method, 64, 'bKash'),
    accountTitle: clampReqStr(m.accountTitle, 160, 'Account'),
    accountDetails: clampStr(m.accountDetails, 500),
    mobileAccountType: clampStr(m.mobileAccountType, 32),
    mobileNumber: clampStr(m.mobileNumber, 64),
    bankDetails: m.bankDetails ? stripUndefined({ ...m.bankDetails }) : undefined,
    cryptoAddress: clampStr(m.cryptoAddress, 200),
    wireDetails: clampStr(m.wireDetails, 500),
    isDefault: Boolean(m.isDefault),
    status: VALID_METHOD_STATUSES.has(m.status) ? m.status : 'pending',
    managerId: clampStr(m.managerId, 128),
    adminNote: clampStr(m.adminNote, 500),
    rejectionReason: clampStr(m.rejectionReason, 500),
    recordedAt: clampStr(m.createdAt, 64),
    reviewedAt: clampStr(m.reviewedAt, 64),
    reviewedBy: clampStr(m.reviewedBy, 160),
  });
  return { docId, data };
}

function buildLedgerPayload(
  l: FinancialLedgerEntry
): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(l.id, 'led_item');
  const data = stripUndefined({
    id: docId,
    publisherId: clampReqStr(l.publisherId, 128, 'pub'),
    publisherName: clampStr(l.publisherName, 160),
    type: VALID_LEDGER_TYPES.has(l.type) ? l.type : 'balance_adjustment',
    amount: clampNum(l.amount, 0),
    balanceAfter: clampNum(l.balanceAfter, 0),
    referenceId: clampStr(l.referenceId, 128),
    description: clampStr(l.description, 500),
    adminReason: clampStr(l.adminReason, 500),
    performedBy: clampStr(l.performedBy, 160),
    recordedAt: clampStr(l.timestamp, 64),
  });
  return { docId, data };
}

function buildInvoicePayload(inv: Invoice): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(inv.id, 'inv_item');
  const data = stripUndefined({
    id: docId,
    userId: clampReqStr(inv.userId, 128, 'user'),
    userName: clampStr(inv.userName, 160),
    amount: clampNum(inv.amount, 0),
    currency: clampReqStr(inv.currency, 12, 'USD'),
    periodStart: clampStr(inv.periodStart, 32),
    periodEnd: clampStr(inv.periodEnd, 32),
    status: VALID_INVOICE_STATUSES.has(inv.status) ? inv.status : 'pending',
    recordedAt: clampStr(inv.createdAt, 64),
    approvedAt: clampStr(inv.approvedAt, 64),
  });
  return { docId, data };
}

function buildAuditLogPayload(a: AuditLog): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(a.id, 'aud_item');
  const data = stripUndefined({
    id: docId,
    adminId: clampReqStr(a.adminId, 128, 'user_admin'),
    adminName: clampStr(a.adminName, 160),
    adminEmail: clampStr(a.adminEmail, 160),
    action: clampReqStr(a.action, 120, 'SYSTEM_EVENT'),
    targetType: VALID_AUDIT_TARGETS.has(a.targetType) ? a.targetType : 'system',
    targetId: clampReqStr(a.targetId, 128, 'system'),
    targetName: clampStr(a.targetName, 160),
    reason: clampStr(a.reason, 500),
    details: clampStr(a.details, 1000),
    recordedAt: clampStr(a.timestamp, 64),
  });
  return { docId, data };
}

function buildConversationPayload(
  c: Conversation
): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(c.id, 'conv_item');
  const participants = clampStrArray(c.participants, 5, 128);
  const data = stripUndefined({
    id: docId,
    participants: participants.length > 0 ? participants : ['user_admin'],
    participantMeta: c.participantMeta ? { ...c.participantMeta } : undefined,
    lastMessage: clampStr(c.lastMessage, 1000),
    lastMessageTimestamp: clampStr(c.lastMessageTimestamp, 64),
    unreadCount: c.unreadCount ? { ...c.unreadCount } : undefined,
  });
  return { docId, data };
}

function buildMessagePayload(
  m: LiveChatMessage,
  safeConvId: string
): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(m.id, 'msg_item');
  const data = stripUndefined({
    id: docId,
    conversationId: safeConvId,
    senderId: clampReqStr(m.senderId, 128, 'user'),
    senderName: clampStr(m.senderName, 160),
    senderRole: clampStr(m.senderRole, 32),
    recipientId: clampStr(m.recipientId, 128),
    text: clampStr(m.text, 2000),
    attachmentUrl: typeof m.attachmentUrl === 'string' && m.attachmentUrl.length <= 50000 ? m.attachmentUrl : undefined,
    attachmentName: clampStr(m.attachmentName, 200),
    recordedAt: clampStr(m.timestamp, 64),
    isRead: Boolean(m.isRead),
  });
  return { docId, data };
}

function buildDevicePayload(d: TrackedDevice): { docId: string; data: Record<string, unknown> } {
  const docId = toSafeDocId(d.id, 'dev_item');
  const data = stripUndefined({
    id: docId,
    hardwareHash: clampReqStr(d.hardwareHash, 128, docId),
    deviceLabel: clampStr(d.deviceLabel, 160) || 'Web Device',
    lastIp: clampStr(d.lastIp, 64) || '',
    userIds: clampStrArray(d.userIds, 200, 128),
    userEmails: clampStrArray(d.userEmails, 200, 160),
    accountCount: clampNum(d.accountCount, 0),
    locked: Boolean(d.locked),
    lockedAt: d.locked ? clampStr(d.lockedAt, 64) || '' : '',
    lockedBy: d.locked ? clampStr(d.lockedBy, 160) || '' : '',
    lockReason: d.locked ? clampStr(d.lockReason, 500) || '' : '',
    blockedAttempts: clampNum(d.blockedAttempts, 0),
    lastSeenAt: clampStr(d.lastSeenAt, 64) || '',
    recordedAt: clampStr(d.createdAt, 64) || '',
  });
  return { docId, data };
}

// ==================== MUTABLE FIELD WHITELISTS (Matches firestore.rules affectedKeys) ====================

const UPDATE_ALLOWED_KEYS = {
  platformSettings: [
    'brandName', 'brandTagline', 'brandLogo', 'registrationMode',
    'adminCommissionRatePercent', 'minWithdrawalUSD', 'defaultCurrency',
    'bdtExchangeRate', 'systemNotice', 'lastDailyResetAsiaDhaka',
    'autoDailyMidnightReset', 'maintenanceMode', 'adminProfile',
    'allowedPaymentMethods', 'verticalCategories', 'conversionTypes',
    'deletedUsers', 'deletedManagers', 'deletedOffers', 'deletedSmartlinks',
  ],
  users: [
    'firebaseUid', 'accountNumber', 'name', 'username', 'email',
    'password', 'role', 'status', 'avatar', 'accountType', 'country',
    'city', 'state', 'address', 'zipCode', 'phone', 'website',
    'trafficSource', 'verticals', 'telegram', 'whatsapp', 'bio',
    'referralCode', 'referredByManagerId', 'assignedManagerId', 'deviceId',
    'hardwareHash', 'deviceLabel', 'registrationIp', 'balance',
    'isOnline', 'statusReason', 'isSoftDeleted', 'approvedOffers',
    'pendingOffers', 'approvedSmartlinks', 'pendingSmartlinks', 'permissions', 'joinedAt',
  ],
  managers: [
    'firebaseUid', 'accountNumber', 'name', 'email', 'password',
    'photo', 'telegram', 'whatsapp', 'phone', 'country', 'city',
    'state', 'address', 'zipCode', 'bio', 'referralCode', 'referralUrl',
    'assignedPublisherCount', 'status', 'totalTeamRevenue', 'permissions',
  ],
  offers: [
    'offerCode', 'name', 'advertiser', 'category', 'description',
    'countries', 'allowedDevices', 'allowedTraffic', 'restrictedTraffic',
    'payout', 'currency', 'conversionType', 'conversionEvent', 'offerUrl',
    'trafficSource', 'termsAndConditions', 'trackingUrlTemplate', 'previewUrl',
    'status', 'approvalMode', 'autoPeriodDays', 'requiresApplication',
    'hits', 'clicks', 'uniqueClicks', 'conversions', 'revenue', 'epc', 'cr',
    'image', 'isPromoted', 'recordedAt',
  ],
  smartlinks: [
    'smartlinkCode', 'name', 'vertical', 'payoutModel',
    'targetGeos', 'allowedDevices', 'allowedTraffic', 'restrictedTraffic',
    'fallbackUrl', 'epc', 'cr', 'activeOfferCount', 'status',
    'description', 'termsAndConditions', 'trackingUrlTemplate', 'image',
    'totalClicks', 'totalConversions', 'totalRevenue', 'externalBaseUrl',
    'approvalMode', 'requiresApplication', 'recordedAt',
  ],
  clicks: ['offerName', 'publisherName', 'managerId', 'converted'],
  conversions: [
    'clickId', 'offerName', 'publisherName', 'managerId', 'status',
    'approvedAt', 'reviewReason', 'payout', 'txid', 'isAutoApproved',
  ],
  payments: [
    'publisherName', 'userRole', 'accountDetails', 'bankDetails',
    'bdtAmount', 'bdtExchangeRate', 'status', 'processedAt', 'trxId',
    'rejectionReason', 'fee', 'adminCommissionRate', 'netAmount',
    'adminNote', 'disbursedBy',
  ],
  savedMethods: [
    'userName', 'userRole', 'managerId', 'method', 'accountTitle', 'accountDetails',
    'mobileAccountType', 'mobileNumber', 'bankDetails', 'cryptoAddress',
    'wireDetails', 'status', 'isDefault', 'adminNote', 'rejectionReason',
    'reviewedAt', 'reviewedBy',
  ],
  ledger: ['description', 'adminReason'],
  invoices: ['status', 'approvedAt'],
  auditLogs: ['reason', 'details'],
  conversations: [
    'participants', 'participantMeta', 'lastMessage', 'lastMessageTimestamp', 'unreadCount',
  ],
  messages: ['isRead'],
  devices: [
    'hardwareHash', 'deviceLabel', 'lastIp', 'userIds', 'userEmails',
    'accountCount', 'locked', 'lockedAt', 'lockedBy', 'lockReason',
    'blockedAttempts', 'lastSeenAt', 'recordedAt',
  ],
};

async function ensureKnownCollectionIds(colName: string, limitCount = 200): Promise<Set<string>> {
  if (knownRemoteIds.has(colName)) {
    return knownRemoteIds.get(colName)!;
  }
  const set = getKnownSet(colName);
  try {
    const q = query(collection(db, colName), limit(limitCount));
    const snap = await getDocs(q);
    snap.docs.forEach((d) => set.add(d.id));
    return set;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

interface PendingOp {
  type: 'create' | 'update' | 'delete';
  colPath: string;
  docId: string;
  data?: Record<string, unknown>;
  cacheKey: string;
  hash?: string;
}

async function commitOpsInBatches(ops: PendingOp[]): Promise<{ pushed: number; deleted: number }> {
  let pushed = 0;
  let deleted = 0;
  const CHUNK_SIZE = 350;

  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);

    for (const op of chunk) {
      const ref = doc(db, op.colPath, op.docId);
      if (op.type === 'create' && op.data) {
        batch.set(ref, {
          ...op.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushed += 1;
      } else if (op.type === 'update' && op.data) {
        batch.update(ref, {
          ...op.data,
          updatedAt: serverTimestamp(),
        });
        pushed += 1;
      } else if (op.type === 'delete') {
        batch.delete(ref);
        deleted += 1;
      }
    }

    const batchPath = chunk[0] ? `${chunk[0].colPath}/${chunk[0].docId}` : 'batch';
    try {
      await batch.commit();
      for (const op of chunk) {
        const set = getKnownSet(op.colPath);
        if (op.type === 'delete') {
          set.delete(op.docId);
          pushedHashCache.delete(op.cacheKey);
        } else {
          set.add(op.docId);
          if (op.hash) pushedHashCache.set(op.cacheKey, op.hash);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, batchPath);
    }
  }

  return { pushed, deleted };
}

function queueCollectionOps(
  colName: string,
  items: { docId: string; data: Record<string, unknown> }[],
  existingSet: Set<string>,
  allowedUpdateKeys: string[],
  deleteRemoved: boolean,
  ops: PendingOp[]
): void {
  const activeIds = new Set<string>();

  for (const item of items) {
    activeIds.add(item.docId);
    const cacheKey = `${colName}/${item.docId}`;
    const hash = stableHash(item.data);
    if (pushedHashCache.get(cacheKey) === hash && existingSet.has(item.docId)) {
      continue; // Skip no-op write for quota efficiency
    }

    if (existingSet.has(item.docId)) {
      const updateData = pickKeys(item.data, allowedUpdateKeys);
      ops.push({
        type: 'update',
        colPath: colName,
        docId: item.docId,
        data: updateData,
        cacheKey,
        hash,
      });
    } else {
      ops.push({
        type: 'create',
        colPath: colName,
        docId: item.docId,
        data: item.data,
        cacheKey,
        hash,
      });
    }
  }

  if (deleteRemoved) {
    existingSet.forEach((remoteId) => {
      if (!activeIds.has(remoteId)) {
        ops.push({
          type: 'delete',
          colPath: colName,
          docId: remoteId,
          cacheKey: `${colName}/${remoteId}`,
        });
      }
    });
  }
}

export async function pushAllStateToFirestore(
  firebaseUser: FirebaseUser,
  options: { forceFull?: boolean } = {}
): Promise<FirestoreSyncSummary> {
  if (!isBootstrappedAdminFirebaseUser(firebaseUser)) {
    throw new Error('অ্যাডমিন Google অ্যাকাউন্ট ভেরিফাই করা নেই।');
  }

  await ensureAdminRoleDocument(firebaseUser);

  if (options.forceFull) {
    pushedHashCache.clear();
  }

  // Ensure we know which docs exist on Firestore so we preserve immutable createdAt/ownerUid
  const settingsRef = doc(db, 'platformSettings', 'main');
  let settingsExists = getKnownSet('platformSettings').has('main');
  if (!settingsExists) {
    try {
      const snap = await getDoc(settingsRef);
      settingsExists = snap.exists();
      if (settingsExists) getKnownSet('platformSettings').add('main');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'platformSettings/main');
    }
  }

  const [
    remoteUsers,
    remoteManagers,
    remoteOffers,
    remoteSmartlinks,
    remotePayments,
    remoteSavedMethods,
    remoteInvoices,
    remoteClicks,
    remoteConversions,
    remoteLedger,
    remoteAuditLogs,
    remoteConvos,
    remoteDevices,
  ] = await Promise.all([
    ensureKnownCollectionIds('users', 200),
    ensureKnownCollectionIds('managers', 200),
    ensureKnownCollectionIds('offers', 200),
    ensureKnownCollectionIds('smartlinks', 200),
    ensureKnownCollectionIds('payments', 200),
    ensureKnownCollectionIds('savedMethods', 200),
    ensureKnownCollectionIds('invoices', 200),
    ensureKnownCollectionIds('clicks', 120),
    ensureKnownCollectionIds('conversions', 120),
    ensureKnownCollectionIds('ledger', 120),
    ensureKnownCollectionIds('auditLogs', 120),
    ensureKnownCollectionIds('conversations', 60),
    ensureKnownCollectionIds('devices', 200),
  ]);

  const settings = getPlatformSettings();
  const users = getAllUsers();
  const managers = getAllManagers();
  const offers = getAllOffers();
  const smartlinks = getAllSmartlinks();
  const payments = getPaymentRequests();
  const savedMethods = getSavedPaymentMethods();
  const invoices = getAllInvoices();
  const clicks = getAllClicks().slice(0, 100);
  const conversions = getAllConversions().slice(0, 100);
  const ledger = getFinancialLedger().slice(0, 100);
  const auditLogs = getAllAuditLogs().slice(0, 100);
  const conversations = getConversations().slice(0, 50);
  const devices = getAllDevices().slice(0, 200);

  const ops: PendingOp[] = [];

  // 1. Platform Settings
  const settingsPayload = buildPlatformSettingsPayload(settings, firebaseUser.uid);
  const settingsHash = stableHash(settingsPayload);
  const settingsCacheKey = 'platformSettings/main';
  if (pushedHashCache.get(settingsCacheKey) !== settingsHash || !settingsExists) {
    if (settingsExists) {
      ops.push({
        type: 'update',
        colPath: 'platformSettings',
        docId: 'main',
        data: pickKeys(settingsPayload, UPDATE_ALLOWED_KEYS.platformSettings),
        cacheKey: settingsCacheKey,
        hash: settingsHash,
      });
    } else {
      ops.push({
        type: 'create',
        colPath: 'platformSettings',
        docId: 'main',
        data: settingsPayload,
        cacheKey: settingsCacheKey,
        hash: settingsHash,
      });
    }
  }

  // 2. Core & Transactional Collections
  queueCollectionOps(
    'users',
    users.map(buildUserPayload),
    remoteUsers,
    UPDATE_ALLOWED_KEYS.users,
    true,
    ops
  );
  queueCollectionOps(
    'managers',
    managers.map(buildManagerPayload),
    remoteManagers,
    UPDATE_ALLOWED_KEYS.managers,
    true,
    ops
  );
  queueCollectionOps(
    'offers',
    offers.map(buildOfferPayload),
    remoteOffers,
    UPDATE_ALLOWED_KEYS.offers,
    true,
    ops
  );
  queueCollectionOps(
    'smartlinks',
    smartlinks.map(buildSmartlinkPayload),
    remoteSmartlinks,
    UPDATE_ALLOWED_KEYS.smartlinks,
    true,
    ops
  );
  queueCollectionOps(
    'payments',
    payments.map(buildPaymentPayload),
    remotePayments,
    UPDATE_ALLOWED_KEYS.payments,
    true,
    ops
  );
  queueCollectionOps(
    'savedMethods',
    savedMethods.map(buildSavedMethodPayload),
    remoteSavedMethods,
    UPDATE_ALLOWED_KEYS.savedMethods,
    true,
    ops
  );
  queueCollectionOps(
    'invoices',
    invoices.map(buildInvoicePayload),
    remoteInvoices,
    UPDATE_ALLOWED_KEYS.invoices,
    true,
    ops
  );
  queueCollectionOps(
    'clicks',
    clicks.map(buildClickPayload),
    remoteClicks,
    UPDATE_ALLOWED_KEYS.clicks,
    false,
    ops
  );
  queueCollectionOps(
    'conversions',
    conversions.map(buildConversionPayload),
    remoteConversions,
    UPDATE_ALLOWED_KEYS.conversions,
    false,
    ops
  );
  queueCollectionOps(
    'ledger',
    ledger.map(buildLedgerPayload),
    remoteLedger,
    UPDATE_ALLOWED_KEYS.ledger,
    false,
    ops
  );
  queueCollectionOps(
    'auditLogs',
    auditLogs.map(buildAuditLogPayload),
    remoteAuditLogs,
    UPDATE_ALLOWED_KEYS.auditLogs,
    false,
    ops
  );
  queueCollectionOps(
    'devices',
    devices.map(buildDevicePayload),
    remoteDevices,
    UPDATE_ALLOWED_KEYS.devices,
    true,
    ops
  );

  // Conversations must commit BEFORE their subcollection messages
  const convoPayloads = conversations.map(buildConversationPayload);
  queueCollectionOps(
    'conversations',
    convoPayloads,
    remoteConvos,
    UPDATE_ALLOWED_KEYS.conversations,
    false,
    ops
  );

  const mainResult = await commitOpsInBatches(ops);
  let totalPushed = mainResult.pushed;
  const totalDeleted = mainResult.deleted;

  // 3. Messages subcollections
  const messageOps: PendingOp[] = [];
  for (const c of conversations) {
    const safeCid = toSafeDocId(c.id, 'conv_item');
    const colPath = `conversations/${safeCid}/messages`;
    const remoteMsgSet = await ensureKnownCollectionIds(colPath, 60);
    const msgs = getMessages(c.id).slice(-50);
    const builtMsgs = msgs.map((m) => buildMessagePayload(m, safeCid));
    queueCollectionOps(
      colPath,
      builtMsgs,
      remoteMsgSet,
      UPDATE_ALLOWED_KEYS.messages,
      false,
      messageOps
    );
  }
  if (messageOps.length > 0) {
    const msgResult = await commitOpsInBatches(messageOps);
    totalPushed += msgResult.pushed;
  }

  return {
    pushedDocs: totalPushed,
    deletedDocs: totalDeleted,
    pulledDocs: 0,
    collections: {
      users: users.length,
      managers: managers.length,
      offers: offers.length,
      smartlinks: smartlinks.length,
      payments: payments.length,
      savedMethods: savedMethods.length,
      invoices: invoices.length,
      clicks: clicks.length,
      conversions: conversions.length,
      ledger: ledger.length,
      auditLogs: auditLogs.length,
      conversations: conversations.length,
      devices: devices.length,
    },
    timestamp: new Date().toISOString(),
  };
}

async function fetchBoundedCollection(
  colName: string,
  maxDocs: number
): Promise<DocumentData[]> {
  try {
    const q = query(collection(db, colName), limit(maxDocs));
    const snap = await getDocs(q);
    const set = getKnownSet(colName);
    set.clear();
    const rows: DocumentData[] = [];
    snap.docs.forEach((d) => {
      set.add(d.id);
      rows.push({ ...d.data(), id: d.data()?.id || d.id });
    });
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function pullAllStateFromFirestore(
  firebaseUser: FirebaseUser,
  options: { forceOverwrite?: boolean } = {}
): Promise<FirestoreSyncSummary> {
  if (!isBootstrappedAdminFirebaseUser(firebaseUser)) {
    throw new Error('অ্যাডমিন Google অ্যাকাউন্ট ভেরিফাই করা নেই।');
  }

  await ensureAdminRoleDocument(firebaseUser);

  let remoteSettingsDoc: DocumentData | null = null;
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'main'));
    if (snap.exists()) {
      getKnownSet('platformSettings').add('main');
      remoteSettingsDoc = snap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'platformSettings/main');
  }

  const [
    remoteUsersRaw,
    remoteManagersRaw,
    remoteOffersRaw,
    remoteSmartlinksRaw,
    remotePaymentsRaw,
    remoteSavedMethodsRaw,
    remoteInvoicesRaw,
    remoteClicksRaw,
    remoteConversionsRaw,
    remoteLedgerRaw,
    remoteAuditLogsRaw,
    remoteConvosRaw,
    remoteDevicesRaw,
  ] = await Promise.all([
    fetchBoundedCollection('users', 200),
    fetchBoundedCollection('managers', 200),
    fetchBoundedCollection('offers', 200),
    fetchBoundedCollection('smartlinks', 200),
    fetchBoundedCollection('payments', 200),
    fetchBoundedCollection('savedMethods', 200),
    fetchBoundedCollection('invoices', 200),
    fetchBoundedCollection('clicks', 120),
    fetchBoundedCollection('conversions', 120),
    fetchBoundedCollection('ledger', 120),
    fetchBoundedCollection('auditLogs', 120),
    fetchBoundedCollection('conversations', 60),
    fetchBoundedCollection('devices', 200),
  ]);

  let pulledDocs =
    (remoteSettingsDoc ? 1 : 0) +
    remoteUsersRaw.length +
    remoteManagersRaw.length +
    remoteOffersRaw.length +
    remoteSmartlinksRaw.length +
    remotePaymentsRaw.length +
    remoteSavedMethodsRaw.length +
    remoteInvoicesRaw.length +
    remoteClicksRaw.length +
    remoteConversionsRaw.length +
    remoteLedgerRaw.length +
    remoteAuditLogsRaw.length +
    remoteConvosRaw.length +
    remoteDevicesRaw.length;

  // If Firestore is completely empty, do not overwrite local storage
  if (pulledDocs === 0) {
    return {
      pushedDocs: 0,
      deletedDocs: 0,
      pulledDocs: 0,
      collections: {
        users: 0,
        managers: 0,
        offers: 0,
        smartlinks: 0,
        payments: 0,
        savedMethods: 0,
        invoices: 0,
        clicks: 0,
        conversions: 0,
        ledger: 0,
        auditLogs: 0,
        conversations: 0,
        devices: 0,
      },
      timestamp: new Date().toISOString(),
    };
  }

  let anyLocalChanged = false;
  const localSettings = getPlatformSettings();

  // Check freshness before overwriting localStorage unless forceOverwrite is true
  const remoteSettingsUpdatedAt = remoteSettingsDoc
    ? Date.parse(timestampToIso(remoteSettingsDoc.updatedAt) || '0')
    : 0;
  const localSettingsUpdatedAt = localSettings.updatedAt
    ? Date.parse(localSettings.updatedAt)
    : 0;
  const localUsersCount = getAllUsers().length;
  const localManagersCount = getAllManagers().length;
  const localOffersCount = getAllOffers().length;
  const localSmartlinksCount = getAllSmartlinks().length;
  const localPaymentsCount = getPaymentRequests().length;
  const localSavedMethodsCount = getSavedPaymentMethods().length;
  const localInvoicesCount = getAllInvoices().length;
  const localDevicesCount = getAllDevices().length;
  const localLooksFreshWiped =
    localUsersCount <= 1 &&
    localOffersCount === 0 &&
    localSmartlinksCount === 0 &&
    localManagersCount === 0;

  const shouldRestore =
    Boolean(options.forceOverwrite) ||
    localLooksFreshWiped ||
    remoteSettingsUpdatedAt > localSettingsUpdatedAt ||
    remoteUsersRaw.length > localUsersCount ||
    remoteManagersRaw.length > localManagersCount ||
    remoteOffersRaw.length > localOffersCount ||
    remoteSmartlinksRaw.length > localSmartlinksCount ||
    remotePaymentsRaw.length > localPaymentsCount ||
    remoteSavedMethodsRaw.length > localSavedMethodsCount ||
    remoteInvoicesRaw.length > localInvoicesCount ||
    remoteDevicesRaw.length > localDevicesCount;

  if (shouldRestore) {
    // 1. Platform Settings & Deletion registries
    if (remoteSettingsDoc) {
      const nextSettings: PlatformSettings = {
        ...localSettings,
        brandName: remoteSettingsDoc.brandName ?? localSettings.brandName,
        brandTagline: remoteSettingsDoc.brandTagline ?? localSettings.brandTagline,
        brandLogo: remoteSettingsDoc.brandLogo ?? localSettings.brandLogo,
        registrationMode:
          remoteSettingsDoc.registrationMode === 'auto_approval'
            ? 'auto_approval'
            : 'manual_approval',
        adminCommissionRatePercent: clampNum(
          remoteSettingsDoc.adminCommissionRatePercent,
          localSettings.adminCommissionRatePercent
        ),
        minWithdrawalUSD: clampNum(
          remoteSettingsDoc.minWithdrawalUSD,
          localSettings.minWithdrawalUSD
        ),
        defaultCurrency: remoteSettingsDoc.defaultCurrency || localSettings.defaultCurrency,
        bdtExchangeRate: clampNum(
          remoteSettingsDoc.bdtExchangeRate,
          localSettings.bdtExchangeRate
        ),
        systemNotice: remoteSettingsDoc.systemNotice ?? localSettings.systemNotice,
        lastDailyResetAsiaDhaka:
          remoteSettingsDoc.lastDailyResetAsiaDhaka || localSettings.lastDailyResetAsiaDhaka,
        autoDailyMidnightReset:
          typeof remoteSettingsDoc.autoDailyMidnightReset === 'boolean'
            ? remoteSettingsDoc.autoDailyMidnightReset
            : localSettings.autoDailyMidnightReset,
        maintenanceMode: Boolean(remoteSettingsDoc.maintenanceMode),
        allowedPaymentMethods: Array.isArray(remoteSettingsDoc.allowedPaymentMethods)
          ? remoteSettingsDoc.allowedPaymentMethods
          : localSettings.allowedPaymentMethods,
        verticalCategories: Array.isArray(remoteSettingsDoc.verticalCategories)
          ? remoteSettingsDoc.verticalCategories
          : localSettings.verticalCategories,
        conversionTypes: Array.isArray(remoteSettingsDoc.conversionTypes)
          ? remoteSettingsDoc.conversionTypes
          : localSettings.conversionTypes,
        adminProfile: remoteSettingsDoc.adminProfile
          ? { ...localSettings.adminProfile, ...remoteSettingsDoc.adminProfile }
          : localSettings.adminProfile,
        updatedAt: timestampToIso(remoteSettingsDoc.updatedAt) || new Date().toISOString(),
      };
      saveToStorage(STORAGE_KEYS.SETTINGS, nextSettings);

      if (Array.isArray(remoteSettingsDoc.deletedUsers)) {
        saveToStorage(STORAGE_KEYS.DELETED_USERS, remoteSettingsDoc.deletedUsers);
      }
      if (Array.isArray(remoteSettingsDoc.deletedManagers)) {
        saveToStorage(STORAGE_KEYS.DELETED_MANAGERS, remoteSettingsDoc.deletedManagers);
      }
      if (Array.isArray(remoteSettingsDoc.deletedOffers)) {
        saveToStorage(STORAGE_KEYS.DELETED_OFFERS, remoteSettingsDoc.deletedOffers);
      }
      if (Array.isArray(remoteSettingsDoc.deletedSmartlinks)) {
        saveToStorage(STORAGE_KEYS.DELETED_SMARTLINKS, remoteSettingsDoc.deletedSmartlinks);
      }
      anyLocalChanged = true;
    }

    // 2. Users
    if (remoteUsersRaw.length > 0) {
      const mappedUsers: User[] = remoteUsersRaw.map((r) => {
        const createdIso =
          (typeof r.joinedAt === 'string' && r.joinedAt) ||
          timestampToIso(r.createdAt) ||
          new Date().toISOString();
        const updatedIso = timestampToIso(r.updatedAt) || createdIso;
        return {
          id: String(r.id),
          accountNumber: typeof r.accountNumber === 'number' ? r.accountNumber : undefined,
          name: String(r.name || 'Affiliate Member'),
          username: r.username,
          email: String(r.email || ''),
          password: r.password,
          role: r.role || 'publisher',
          status: r.status || 'active',
          avatar: r.avatar || '',
          accountType: r.accountType,
          country: r.country || 'Bangladesh',
          city: r.city,
          state: r.state,
          address: r.address,
          zipCode: r.zipCode,
          phone: r.phone,
          website: r.website,
          trafficSource: r.trafficSource,
          verticals: Array.isArray(r.verticals) ? r.verticals : [],
          telegram: r.telegram,
          whatsapp: r.whatsapp,
          bio: r.bio,
          referralCode: r.referralCode,
          referredByManagerId: r.referredByManagerId,
          assignedManagerId: r.assignedManagerId,
          deviceId: r.deviceId,
          hardwareHash: r.hardwareHash,
          deviceLabel: r.deviceLabel,
          registrationIp: r.registrationIp,
          balance: {
            total: clampNum(r.balance?.total, 0),
            paid: clampNum(r.balance?.paid, 0),
            available: clampNum(r.balance?.available, 0),
            pending: clampNum(r.balance?.pending, 0),
          },
          isOnline: Boolean(r.isOnline),
          statusReason: r.statusReason,
          isSoftDeleted: Boolean(r.isSoftDeleted),
          approvedOffers: Array.isArray(r.approvedOffers) ? r.approvedOffers : [],
          pendingOffers: Array.isArray(r.pendingOffers) ? r.pendingOffers : [],
          approvedSmartlinks: Array.isArray(r.approvedSmartlinks) ? r.approvedSmartlinks : [],
          pendingSmartlinks: Array.isArray(r.pendingSmartlinks) ? r.pendingSmartlinks : [],
          permissions: r.permissions && typeof r.permissions === 'object' ? r.permissions : undefined,
          createdAt: createdIso,
          updatedAt: updatedIso,
        };
      });
      saveToStorage(STORAGE_KEYS.USERS, mappedUsers);
      anyLocalChanged = true;
    }

    // 3. Managers
    if (remoteManagersRaw.length > 0 || options.forceOverwrite) {
      const mappedMgrs: ManagerProfile[] = remoteManagersRaw.map((r) => ({
        id: String(r.id),
        userId: String(r.userId || r.id),
        accountNumber: typeof r.accountNumber === 'number' ? r.accountNumber : undefined,
        name: String(r.name || ''),
        email: String(r.email || ''),
        password: r.password,
        photo: r.photo || '',
        telegram: r.telegram || '',
        whatsapp: r.whatsapp || '',
        phone: r.phone,
        country: r.country,
        city: r.city,
        state: r.state,
        address: r.address,
        zipCode: r.zipCode,
        bio: r.bio,
        referralCode: String(r.referralCode || ''),
        referralUrl: String(r.referralUrl || ''),
        assignedPublisherCount: clampNum(r.assignedPublisherCount, 0),
        status: r.status || 'active',
        totalTeamRevenue: clampNum(r.totalTeamRevenue, 0),
        permissions: r.permissions && typeof r.permissions === 'object' ? r.permissions : undefined,
        updatedAt: timestampToIso(r.updatedAt),
      }));
      saveToStorage(STORAGE_KEYS.MANAGERS, mappedMgrs);
      anyLocalChanged = true;
    }

    // 4. Offers
    if (remoteOffersRaw.length > 0 || options.forceOverwrite) {
      const mappedOffers: Offer[] = remoteOffersRaw.map((r) => ({
        id: String(r.id),
        offerCode: String(r.offerCode || r.id),
        name: String(r.name || ''),
        advertiser: r.advertiser,
        category: r.category || 'Sweepstakes',
        description: r.description || '',
        countries: Array.isArray(r.countries) ? r.countries : [],
        allowedDevices: Array.isArray(r.allowedDevices) ? r.allowedDevices : [],
        allowedTraffic: Array.isArray(r.allowedTraffic) ? r.allowedTraffic : [],
        restrictedTraffic: Array.isArray(r.restrictedTraffic) ? r.restrictedTraffic : [],
        payout: clampNum(r.payout, 0),
        currency: r.currency || 'USD',
        conversionType: r.conversionType,
        conversionEvent: r.conversionEvent,
        offerUrl: r.offerUrl,
        trafficSource: r.trafficSource,
        termsAndConditions: r.termsAndConditions,
        trackingUrlTemplate: r.trackingUrlTemplate || '',
        previewUrl: r.previewUrl,
        status: r.status || 'active',
        approvalMode: r.approvalMode || 'instant',
        autoPeriodDays: typeof r.autoPeriodDays === 'number' ? r.autoPeriodDays : undefined,
        requiresApplication: Boolean(r.requiresApplication),
        hits: clampNum(r.hits, 0),
        clicks: clampNum(r.clicks, 0),
        uniqueClicks: clampNum(r.uniqueClicks, 0),
        conversions: clampNum(r.conversions, 0),
        revenue: clampNum(r.revenue, 0),
        epc: clampNum(r.epc, 0),
        cr: clampNum(r.cr, 0),
        image: r.image,
        isPromoted: Boolean(r.isPromoted),
        createdAt: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        updatedAt: timestampToIso(r.updatedAt),
      }));
      saveToStorage(STORAGE_KEYS.OFFERS, mappedOffers);
      anyLocalChanged = true;
    }

    // 5. Smartlinks
    if (remoteSmartlinksRaw.length > 0 || options.forceOverwrite) {
      const mappedSmartlinks: Smartlink[] = remoteSmartlinksRaw.map((r) => ({
        id: String(r.id),
        smartlinkCode: String(r.smartlinkCode || r.id),
        name: String(r.name || ''),
        vertical: r.vertical || 'Dating',
        payoutModel: r.payoutModel || 'CPA / Dynamic',
        targetGeos: Array.isArray(r.targetGeos) ? r.targetGeos : [],
        allowedDevices: Array.isArray(r.allowedDevices) ? r.allowedDevices : [],
        allowedTraffic: Array.isArray(r.allowedTraffic) ? r.allowedTraffic : [],
        restrictedTraffic: Array.isArray(r.restrictedTraffic) ? r.restrictedTraffic : [],
        fallbackUrl: r.fallbackUrl,
        epc: clampNum(r.epc, 0),
        cr: clampNum(r.cr, 0),
        activeOfferCount: clampNum(r.activeOfferCount, 0),
        status: r.status || 'active',
        description: r.description || '',
        termsAndConditions: r.termsAndConditions,
        trackingUrlTemplate: r.trackingUrlTemplate || '',
        image: r.image,
        totalClicks: clampNum(r.totalClicks, 0),
        totalConversions: clampNum(r.totalConversions, 0),
        totalRevenue: clampNum(r.totalRevenue, 0),
        externalBaseUrl: r.externalBaseUrl,
        approvalMode: r.approvalMode,
        requiresApplication:
          typeof r.requiresApplication === 'boolean'
            ? r.requiresApplication
            : r.approvalMode !== 'instant',
        createdAt: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        updatedAt: timestampToIso(r.updatedAt),
      }));
      saveToStorage(STORAGE_KEYS.SMARTLINKS, mappedSmartlinks);
      anyLocalChanged = true;
    }

    // 6. Payments & Saved Methods & Invoices
    if (remotePaymentsRaw.length > 0 || options.forceOverwrite) {
      const mappedPayments: PaymentRequest[] = remotePaymentsRaw.map((r) => ({
        id: String(r.id),
        publisherId: String(r.publisherId || ''),
        publisherName: String(r.publisherName || ''),
        userRole: r.userRole,
        amount: clampNum(r.amount, 0),
        currency: r.currency || 'USD',
        paymentMethod: r.paymentMethod || 'bKash',
        accountDetails: r.accountDetails || '',
        bankDetails: r.bankDetails,
        bdtAmount: typeof r.bdtAmount === 'number' ? r.bdtAmount : undefined,
        bdtExchangeRate: typeof r.bdtExchangeRate === 'number' ? r.bdtExchangeRate : undefined,
        status: r.status || 'pending',
        requestedAt: r.requestedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        processedAt: r.processedAt,
        trxId: r.trxId,
        rejectionReason: r.rejectionReason,
        fee: typeof r.fee === 'number' ? r.fee : undefined,
        adminCommissionRate: typeof r.adminCommissionRate === 'number' ? r.adminCommissionRate : undefined,
        netAmount: typeof r.netAmount === 'number' ? r.netAmount : undefined,
        adminNote: r.adminNote,
        disbursedBy: r.disbursedBy,
      }));
      saveToStorage(STORAGE_KEYS.PAYMENTS, mappedPayments);
      anyLocalChanged = true;
    }

    if (remoteSavedMethodsRaw.length > 0 || options.forceOverwrite) {
      const mappedMethods: SavedPaymentMethod[] = remoteSavedMethodsRaw.map((r) => ({
        id: String(r.id),
        userId: String(r.userId || ''),
        userName: String(r.userName || ''),
        userRole: r.userRole || 'publisher',
        method: r.method || 'bKash',
        accountTitle: String(r.accountTitle || ''),
        accountDetails: String(r.accountDetails || ''),
        mobileAccountType: r.mobileAccountType,
        mobileNumber: r.mobileNumber,
        bankDetails: r.bankDetails,
        cryptoAddress: r.cryptoAddress,
        wireDetails: r.wireDetails,
        isDefault: Boolean(r.isDefault),
        status: r.status || 'pending',
        managerId: r.managerId,
        adminNote: r.adminNote,
        rejectionReason: r.rejectionReason,
        createdAt: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        reviewedAt: r.reviewedAt,
        reviewedBy: r.reviewedBy,
      }));
      saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, mappedMethods);
      anyLocalChanged = true;
    }

    if (remoteInvoicesRaw.length > 0 || options.forceOverwrite) {
      const mappedInvoices: Invoice[] = remoteInvoicesRaw.map((r) => ({
        id: String(r.id),
        userId: String(r.userId || ''),
        userName: String(r.userName || ''),
        amount: clampNum(r.amount, 0),
        currency: r.currency || 'USD',
        periodStart: r.periodStart || '',
        periodEnd: r.periodEnd || '',
        status: r.status || 'pending',
        createdAt: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        approvedAt: r.approvedAt,
      }));
      saveToStorage(STORAGE_KEYS.INVOICES, mappedInvoices);
      anyLocalChanged = true;
    }

    // 7. Clicks, Conversions, Ledger, AuditLogs
    if (remoteClicksRaw.length > 0) {
      const mappedClicks: TrackingClick[] = remoteClicksRaw.map((r) => ({
        id: String(r.id),
        clickId: String(r.clickId || r.id),
        offerId: String(r.offerId || ''),
        offerName: String(r.offerName || ''),
        publisherId: String(r.publisherId || ''),
        publisherName: String(r.publisherName || ''),
        managerId: r.managerId,
        ip: String(r.ip || ''),
        country: String(r.country || ''),
        device: String(r.device || ''),
        trafficSource: String(r.trafficSource || ''),
        sub1: r.sub1,
        sub2: r.sub2,
        timestamp: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        isUnique: Boolean(r.isUnique),
        converted: Boolean(r.converted),
      }));
      saveToStorage(STORAGE_KEYS.CLICKS, mappedClicks);
      anyLocalChanged = true;
    }

    if (remoteConversionsRaw.length > 0) {
      const mappedConversions: Conversion[] = remoteConversionsRaw.map((r) => ({
        id: String(r.id),
        clickId: String(r.clickId || ''),
        offerId: String(r.offerId || ''),
        offerName: String(r.offerName || ''),
        publisherId: String(r.publisherId || ''),
        publisherName: String(r.publisherName || ''),
        managerId: r.managerId,
        payout: clampNum(r.payout, 0),
        currency: r.currency || 'USD',
        status: r.status || 'pending',
        txid: String(r.txid || ''),
        country: String(r.country || ''),
        ip: String(r.ip || ''),
        device: r.device,
        trafficSource: r.trafficSource,
        sub1: r.sub1,
        timestamp: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        approvedAt: r.approvedAt,
        reviewReason: r.reviewReason,
        isAutoApproved: Boolean(r.isAutoApproved),
      }));
      saveToStorage(STORAGE_KEYS.CONVERSIONS, mappedConversions);
      anyLocalChanged = true;
    }

    if (remoteLedgerRaw.length > 0) {
      const mappedLedger: FinancialLedgerEntry[] = remoteLedgerRaw.map((r) => ({
        id: String(r.id),
        publisherId: String(r.publisherId || ''),
        publisherName: String(r.publisherName || ''),
        type: r.type || 'balance_adjustment',
        amount: clampNum(r.amount, 0),
        balanceAfter: clampNum(r.balanceAfter, 0),
        referenceId: String(r.referenceId || ''),
        description: String(r.description || ''),
        timestamp: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
        adminReason: r.adminReason,
        performedBy: String(r.performedBy || ''),
      }));
      saveToStorage(STORAGE_KEYS.LEDGER, mappedLedger);
      anyLocalChanged = true;
    }

    if (remoteAuditLogsRaw.length > 0) {
      const mappedAudit: AuditLog[] = remoteAuditLogsRaw.map((r) => ({
        id: String(r.id),
        adminId: String(r.adminId || 'user_admin'),
        adminName: String(r.adminName || ''),
        adminEmail: String(r.adminEmail || ''),
        action: String(r.action || ''),
        targetType: r.targetType || 'system',
        targetId: String(r.targetId || ''),
        targetName: r.targetName,
        reason: r.reason,
        details: String(r.details || ''),
        timestamp: r.recordedAt || timestampToIso(r.createdAt) || new Date().toISOString(),
      }));
      saveToStorage(STORAGE_KEYS.AUDIT_LOGS, mappedAudit);
      anyLocalChanged = true;
    }

    if (remoteDevicesRaw.length > 0 || options.forceOverwrite) {
      const mappedDevices: TrackedDevice[] = remoteDevicesRaw.map((r) => {
        const isLocked = Boolean(r.locked);
        const createdIso =
          (typeof r.recordedAt === 'string' && r.recordedAt) ||
          timestampToIso(r.createdAt) ||
          new Date().toISOString();
        const updatedIso = timestampToIso(r.updatedAt) || createdIso;
        const userIds = Array.isArray(r.userIds) ? r.userIds : [];
        const userEmails = Array.isArray(r.userEmails) ? r.userEmails : [];
        return {
          id: String(r.id),
          hardwareHash: String(r.hardwareHash || r.id),
          deviceLabel: String(r.deviceLabel || 'Web Device'),
          lastIp: r.lastIp || undefined,
          userIds,
          userEmails,
          accountCount: Math.max(
            userIds.length,
            userEmails.length,
            clampNum(r.accountCount, 0)
          ),
          locked: isLocked,
          lockedAt: isLocked && r.lockedAt ? String(r.lockedAt) : undefined,
          lockedBy: isLocked && r.lockedBy ? String(r.lockedBy) : undefined,
          lockReason: isLocked && r.lockReason ? String(r.lockReason) : undefined,
          blockedAttempts: clampNum(r.blockedAttempts, 0),
          lastSeenAt: r.lastSeenAt || updatedIso,
          createdAt: createdIso,
          updatedAt: updatedIso,
        };
      });
      saveToStorage(STORAGE_KEYS.DEVICES, mappedDevices);
      anyLocalChanged = true;
    }

    // 8. Conversations & Messages
    if (remoteConvosRaw.length > 0) {
      const mappedConvos: Conversation[] = remoteConvosRaw.map((r) => ({
        id: String(r.id),
        participants: Array.isArray(r.participants) ? r.participants : [],
        participantMeta: r.participantMeta || {},
        lastMessage: String(r.lastMessage || ''),
        lastMessageTimestamp:
          r.lastMessageTimestamp || timestampToIso(r.updatedAt) || new Date().toISOString(),
        unreadCount: r.unreadCount || {},
      }));
      saveToStorage(STORAGE_KEYS.CONVERSATIONS, mappedConvos);

      const allPulledMessages: LiveChatMessage[] = [];
      for (const c of mappedConvos) {
        const safeCid = toSafeDocId(c.id, 'conv_item');
        const msgRows = await fetchBoundedCollection(`conversations/${safeCid}/messages`, 60);
        pulledDocs += msgRows.length;
        msgRows.forEach((m) => {
          allPulledMessages.push({
            id: String(m.id),
            conversationId: String(m.conversationId || c.id),
            senderId: String(m.senderId || ''),
            senderName: String(m.senderName || ''),
            senderRole: m.senderRole || 'publisher',
            recipientId: String(m.recipientId || ''),
            text: String(m.text || ''),
            attachmentUrl: m.attachmentUrl,
            attachmentName: m.attachmentName,
            timestamp: m.recordedAt || timestampToIso(m.createdAt) || new Date().toISOString(),
            isRead: Boolean(m.isRead),
          });
        });
      }
      if (allPulledMessages.length > 0) {
        allPulledMessages.sort(
          (a, b) => Date.parse(a.timestamp || '0') - Date.parse(b.timestamp || '0')
        );
        saveToStorage(STORAGE_KEYS.MESSAGES, allPulledMessages);
      }
      anyLocalChanged = true;
    }

    if (anyLocalChanged) {
      notifyListeners();
      // Hydrate Express backend immediately so Render server serves restored records
      if (getAuthenticatedUser()?.role === 'super_admin' || isBootstrappedAdminFirebaseUser(firebaseUser)) {
        await syncConfigToServer(true);
      }
    }
  }

  return {
    pushedDocs: 0,
    deletedDocs: 0,
    pulledDocs,
    collections: {
      users: remoteUsersRaw.length,
      managers: remoteManagersRaw.length,
      offers: remoteOffersRaw.length,
      smartlinks: remoteSmartlinksRaw.length,
      payments: remotePaymentsRaw.length,
      savedMethods: remoteSavedMethodsRaw.length,
      invoices: remoteInvoicesRaw.length,
      clicks: remoteClicksRaw.length,
      conversions: remoteConversionsRaw.length,
      ledger: remoteLedgerRaw.length,
      auditLogs: remoteAuditLogsRaw.length,
      conversations: remoteConvosRaw.length,
      devices: remoteDevicesRaw.length,
    },
    timestamp: new Date().toISOString(),
  };
}

// Re-export deleteDoc in case individual deletions are called later
export { deleteDoc };
