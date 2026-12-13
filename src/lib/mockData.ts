import {
  User,
  ManagerProfile,
  Offer,
  TrackingClick,
  Conversion,
  PaymentRequest,
  FinancialLedgerEntry,
  Conversation,
  LiveChatMessage,
  AuditLog,
  PlatformSettings,
  SavedPaymentMethod,
  Invoice,
  Smartlink,
} from '../types';

export const DEFAULT_VERTICAL_CATEGORIES: string[] = [
  'SOI',
  'DOI',
  'Dating',
  'Sweepstakes',
  'E-commerce',
  'Email / ZIP Submit',
  'Crypto & Finance',
  'Nutra & Health',
  'Gaming & CPI',
  'Software & Utilities',
];

export const DEFAULT_CONVERSION_TYPES: string[] = [
  'CPA',
  'CPL',
  'SOI',
  'DOI',
  'CPS',
  'CPI',
  'Revenue Share',
  'Hybrid',
];

export const INITIAL_PLATFORM_SETTINGS: PlatformSettings = {
  adminProfile: {
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    fullName: 'MD Azizul Pramanik',
    email: 'clickdealeradmin@gmail.com',
    phone: '+880 1711-987654',
    address: 'Gulshan 2, Road 45, Tower 9',
    city: 'Dhaka',
    state: 'Dhaka Division',
    country: 'Bangladesh',
    zipCode: '1212',
    bio: 'Chief Executive & Official CPA Network Administrator at ClickDealer.',
    telegram: '@clickdealer_chief',
    telegramUrl: 'https://t.me/clickdealer_chief',
    whatsapp: '+880 1711-987654',
    whatsappUrl: 'https://wa.me/8801711987654',
    isOnline: true,
    supportHours: '24/7 Priority Support (Asia/Dhaka)',
  },
  registrationMode: 'manual_approval',
  adminCommissionRatePercent: 5.0,
  minWithdrawalUSD: 50,
  defaultCurrency: 'USD',
  bdtExchangeRate: 122.5,
  allowedPaymentMethods: ['bKash', 'Nagad', 'Rocket', 'DBBL', 'Bank Wire', 'Crypto USDT'],
  systemNotice: 'NOTICE: Daily statistics reset takes place automatically at 12:00 AM Asia/Dhaka time. All daily clicks, conversions, and account stats reset to 0 after midnight.',
  lastDailyResetAsiaDhaka: new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date()),
  brandLogo: '',
  brandName: 'CLICK☄DEALER',
  brandTagline: 'PERFORMANCE AFFILIATE NETWORK',
  verticalCategories: DEFAULT_VERTICAL_CATEGORIES,
  conversionTypes: DEFAULT_CONVERSION_TYPES,
  autoDailyMidnightReset: true,
  maintenanceMode: false,
};

export const INITIAL_USERS: User[] = [
  {
    id: 'user_admin',
    accountNumber: 100,
    name: 'MD Azizul Pramanik',
    email: 'clickdealeradmin@gmail.com',
    password: 'Clickdealeradmin@#7080',
    role: 'super_admin',
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    phone: '+880 1711-987654',
    address: 'Gulshan 2, Road 45, Tower 9',
    city: 'Dhaka',
    state: 'Dhaka Division',
    country: 'Bangladesh',
    zipCode: '1212',
    bio: 'Chief Executive & Official Network Administrator',
    telegram: '@clickdealer_chief',
    whatsapp: '+880 1711-987654',
    referralCode: 'ADMIN100',
    balance: { total: 0, paid: 0, available: 0, pending: 0 },
    isOnline: true,
    createdAt: '2025-01-01T00:00:00Z',
  },
];

export const INITIAL_MANAGERS: ManagerProfile[] = [];

export const INITIAL_OFFERS: Offer[] = [];

export const INITIAL_CLICKS: TrackingClick[] = [];

export const INITIAL_CONVERSIONS: Conversion[] = [];

export const INITIAL_PAYMENT_REQUESTS: PaymentRequest[] = [];

export const INITIAL_LEDGER: FinancialLedgerEntry[] = [];

export const INITIAL_CONVERSATIONS: Conversation[] = [];

export const INITIAL_MESSAGES: LiveChatMessage[] = [];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [];

export const INITIAL_SAVED_PAYMENT_METHODS: SavedPaymentMethod[] = [];

export const INITIAL_INVOICES: Invoice[] = [];

export const INITIAL_SMARTLINKS: Smartlink[] = [];
