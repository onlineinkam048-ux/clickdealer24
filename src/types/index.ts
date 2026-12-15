export type UserRole = 'super_admin' | 'manager' | 'publisher' | 'support';

export type UserStatus = 'active' | 'pending' | 'suspended' | 'rejected';

export type InvoiceStatus = 'pending' | 'approved' | 'paid';

export interface Invoice {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  currency: string;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;   // YYYY-MM-DD
  status: InvoiceStatus;
  createdAt: string;
  approvedAt?: string;
}

export interface UserBalance {
  total: number;       // All-time approved earnings
  paid: number;        // Total paid out
  available: number;   // total - paid - reserved
  pending: number;     // Pending conversion earnings
}

export interface PendingOfferRequest {
  offerId: string;
  message: string;
  timestamp: string;
}

export interface PendingSmartlinkRequest {
  smartlinkId: string;
  message: string;
  timestamp: string;
}

export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  password?: string;
  role: UserRole;
  status: UserStatus;
  avatar: string;
  accountType?: 'Individual / Affiliate Team Representative' | 'Company Representative';
  country: string;
  city?: string;
  state?: string;
  address?: string;
  zipCode?: string;
  phone?: string;
  website?: string;
  trafficSource?: string;
  verticals?: string[];
  telegram?: string;
  whatsapp?: string;
  bio?: string;
  referralCode?: string;
  referredByManagerId?: string;
  assignedManagerId?: string;
  balance: UserBalance;
  isOnline?: boolean;
  createdAt: string;
  updatedAt?: string;
  statusReason?: string;
  isSoftDeleted?: boolean;
  accountNumber?: number;
  approvedOffers?: string[];
  pendingOffers?: PendingOfferRequest[];
  approvedSmartlinks?: string[];
  pendingSmartlinks?: PendingSmartlinkRequest[];
  permissions?: ManagerPermissions;
  deviceId?: string;
  hardwareHash?: string;
  deviceLabel?: string;
  registrationIp?: string;
}

export interface TrackedDevice {
  id: string;
  hardwareHash: string;
  deviceLabel: string;
  lastIp?: string;
  userIds: string[];
  userEmails: string[];
  accountCount: number;
  locked: boolean;
  lockedAt?: string;
  lockedBy?: string;
  lockReason?: string;
  blockedAttempts?: number;
  lastSeenAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ManagerPermissions {
  canApproveOffers: boolean;
  canApproveSmartlinks: boolean;
  canManagePublishers: boolean;
  canCreatePublishers: boolean;
  canDeletePublishers: boolean;
  canViewConversions: boolean;
  canViewClicks: boolean;
  canViewReports: boolean;
  canViewPayments: boolean;
  canAccessLiveChat: boolean;
  canViewInvoices: boolean;
  canManageCatalog: boolean;
}

export const DEFAULT_MANAGER_PERMISSIONS: ManagerPermissions = {
  canApproveOffers: true,
  canApproveSmartlinks: true,
  canManagePublishers: true,
  canCreatePublishers: true,
  canDeletePublishers: true,
  canViewConversions: true,
  canViewClicks: true,
  canViewReports: true,
  canViewPayments: true,
  canAccessLiveChat: true,
  canViewInvoices: true,
  canManageCatalog: true,
};

export interface ManagerProfile {
  id: string;
  userId: string;
  accountNumber?: number;
  name: string;
  email: string;
  password?: string;
  photo: string;
  telegram: string;
  whatsapp: string;
  phone?: string;
  country?: string;
  city?: string;
  state?: string;
  address?: string;
  zipCode?: string;
  bio?: string;
  referralCode: string;
  referralUrl: string;
  assignedPublisherCount: number;
  status: UserStatus;
  totalTeamRevenue: number;
  permissions?: ManagerPermissions;
  updatedAt?: string;
}

export type OfferStatus = 'active' | 'paused' | 'archived';
export type OfferApprovalMode = 'instant' | 'manual' | 'auto_period';

export interface Offer {
  id: string;
  offerCode: string;
  name: string;
  advertiser?: string;
  category: string;
  description: string;
  countries: string[];
  allowedDevices: string[];
  allowedTraffic: string[];
  restrictedTraffic?: string[];
  payout: number;
  currency: string;
  conversionType?: string; // CPA, CPL, CPS, CPI etc.
  conversionEvent?: string;
  offerUrl?: string; // Tracking / Affiliate link
  trafficSource?: string;
  termsAndConditions?: string; // Terms & Conditions
  trackingUrlTemplate: string;
  previewUrl?: string;
  status: OfferStatus;
  approvalMode: OfferApprovalMode;
  autoPeriodDays?: number;
  requiresApplication?: boolean;
  hits: number;
  clicks: number;
  uniqueClicks: number;
  conversions: number;
  revenue: number;
  epc: number;
  cr: number;
  image?: string;
  createdAt: string;
  updatedAt?: string;
  isPromoted?: boolean;
}

export interface Smartlink {
  id: string;
  smartlinkCode: string;
  name: string;
  vertical: string;
  payoutModel: string;
  targetGeos: string[];
  allowedDevices: string[];
  allowedTraffic: string[];
  restrictedTraffic: string[];
  fallbackUrl?: string;
  epc: number;
  cr: number;
  activeOfferCount: number;
  status: 'active' | 'paused' | 'archived';
  description: string;
  termsAndConditions?: string;
  trackingUrlTemplate: string;
  image?: string;
  createdAt: string;
  updatedAt?: string;
  totalClicks?: number;
  totalConversions?: number;
  totalRevenue?: number;
  externalBaseUrl?: string;
  approvalMode?: OfferApprovalMode;
  requiresApplication?: boolean;
}

export interface TrackingClick {
  id: string;
  clickId: string;
  offerId: string;
  offerName: string;
  publisherId: string;
  publisherName: string;
  managerId?: string;
  ip: string;
  country: string;
  device: string;
  trafficSource: string;
  sub1?: string;
  sub2?: string;
  timestamp: string;
  isUnique: boolean;
  converted: boolean;
}

export type ConversionStatus = 'pending' | 'approved' | 'rejected' | 'reversed';

export interface Conversion {
  id: string;
  clickId: string;
  offerId: string;
  offerName: string;
  publisherId: string;
  publisherName: string;
  managerId?: string;
  payout: number;
  currency: string;
  status: ConversionStatus;
  txid: string;
  country: string;
  ip: string;
  device?: string;
  trafficSource?: string;
  sub1?: string;
  timestamp: string;
  approvedAt?: string;
  reviewReason?: string;
  isAutoApproved?: boolean;
}

export type PaymentMethod =
  | 'bKash'
  | 'Nagad'
  | 'Rocket'
  | 'Bangladeshi Bank'
  | 'DBBL'
  | 'Bank Wire'
  | 'Crypto USDT';

export type PaymentStatus = 'pending' | 'approved' | 'paid' | 'rejected';

export interface BankAccountDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branchName: string;
  district?: string;
  routingNumber?: string;
}

export type SavedMethodStatus = 'pending' | 'approved' | 'rejected';

export interface SavedPaymentMethod {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  method: PaymentMethod;
  accountTitle: string;
  accountDetails: string;
  mobileAccountType?: 'Personal' | 'Merchant' | 'Agent';
  mobileNumber?: string;
  bankDetails?: BankAccountDetails;
  cryptoAddress?: string;
  wireDetails?: string;
  isDefault?: boolean;
  status: SavedMethodStatus;
  adminNote?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  managerId?: string;
}

export interface PaymentRequest {
  id: string;
  publisherId: string;
  publisherName: string;
  userRole?: 'publisher' | 'manager' | 'super_admin';
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  accountDetails: string;
  bankDetails?: BankAccountDetails;
  bdtAmount?: number;
  bdtExchangeRate?: number;
  status: PaymentStatus;
  requestedAt: string;
  processedAt?: string;
  trxId?: string;
  rejectionReason?: string;
  fee?: number;
  adminCommissionRate?: number;
  netAmount?: number;
  adminNote?: string;
  disbursedBy?: string;
  updatedAt?: string;
}

export interface FinancialLedgerEntry {
  id: string;
  publisherId: string;
  publisherName: string;
  type: 'credit_conversion' | 'reserve_withdrawal' | 'debit_withdrawal' | 'refund_rejected_withdrawal' | 'balance_adjustment';
  amount: number;
  balanceAfter: number;
  referenceId: string;
  description: string;
  timestamp: string;
  adminReason?: string;
  performedBy: string;
}

export interface LiveChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  timestamp: string;
  isRead: boolean;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantMeta: Record<string, { name: string; role: UserRole; avatar: string; email: string }>;
  lastMessage: string;
  lastMessageTimestamp: string;
  unreadCount: Record<string, number>;
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  action: string;
  targetType: 'user' | 'offer' | 'conversion' | 'payment' | 'system';
  targetId: string;
  targetName?: string;
  reason?: string;
  details: string;
  timestamp: string;
}

export interface PlatformSettings {
  adminProfile: {
    photo: string;
    fullName: string;
    email: string;
    telegram: string;
    telegramUrl: string;
    whatsapp: string;
    whatsappUrl: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
    bio?: string;
    isOnline: boolean;
    supportHours: string;
  };
  registrationMode: 'manual_approval' | 'auto_approval';
  adminCommissionRatePercent: number;
  minWithdrawalUSD: number;
  defaultCurrency: string;
  bdtExchangeRate: number;
  allowedPaymentMethods: PaymentMethod[];
  systemNotice: string;
  lastDailyResetAsiaDhaka: string;
  brandLogo?: string;
  brandName?: string;
  brandTagline?: string;
  verticalCategories?: string[];
  conversionTypes?: string[];
  autoDailyMidnightReset?: boolean;
  maintenanceMode?: boolean;
  updatedAt?: string;
}
