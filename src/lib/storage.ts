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
  UserRole,
  UserStatus,
  PaymentMethod,
  BankAccountDetails,
  SavedPaymentMethod,
  SavedMethodStatus,
  Invoice,
  Smartlink,
  ManagerPermissions,
  DEFAULT_MANAGER_PERMISSIONS,
  TrackedDevice,
} from '../types';
import { getOrCreateClientDeviceInfo } from './device';
import {
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_USERS,
  INITIAL_MANAGERS,
  INITIAL_CLICKS,
  INITIAL_CONVERSIONS,
  INITIAL_PAYMENT_REQUESTS,
  INITIAL_LEDGER,
  INITIAL_CONVERSATIONS,
  INITIAL_MESSAGES,
  INITIAL_AUDIT_LOGS,
  INITIAL_SAVED_PAYMENT_METHODS,
  INITIAL_INVOICES,
  DEFAULT_VERTICAL_CATEGORIES,
  DEFAULT_CONVERSION_TYPES,
} from './mockData';

export const STORAGE_KEYS = {
  USERS: 'cd_users_v2',
  CURRENT_USER_ID: 'cd_curr_user_id_v2',
  MANAGERS: 'cd_managers_v2',
  OFFERS: 'cd_offers_v2',
  CLICKS: 'cd_clicks_v3',
  CONVERSIONS: 'cd_conversions_v3',
  PAYMENTS: 'cd_payments_v2',
  SAVED_PAYMENT_METHODS: 'cd_saved_payment_methods_v2',
  LEDGER: 'cd_ledger_v2',
  CONVERSATIONS: 'cd_conversations_v2',
  MESSAGES: 'cd_messages_v2',
  AUDIT_LOGS: 'cd_audit_logs_v2',
  SETTINGS: 'cd_settings_v2',
  INVOICES: 'cd_invoices_v1',
  SMARTLINKS: 'cd_smartlinks_v1',
  DELETED_SMARTLINKS: 'cd_deleted_smartlinks_v1',
  DELETED_OFFERS: 'cd_deleted_offers_v3',
  DELETED_USERS: 'cd_deleted_users_v2',
  DELETED_MANAGERS: 'cd_deleted_managers_v2',
  DELETED_CONVERSATIONS: 'cd_deleted_conversations_v1',
  DELETED_SAVED_METHODS: 'cd_deleted_saved_methods_v1',
  DEVICES: 'cd_devices_v1',
};

const FRESH_RESET_FLAG_KEY = 'cd_fresh_reset_2026_v1';
const PURGE_DEMO_CATALOG_FLAG_KEY = 'cd_purge_demo_catalog_2026_v2';

// One-time clean platform reset: removes all demo managers/users/clicks/conversions/balances
// while preserving Super Admin account credentials and any custom offers/smartlinks (with zeroed stats).
export function ensureFreshPlatformReset(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    // 0. Remove demo offers and demo smartlinks cleanly so admin can start fresh
    if (localStorage.getItem(PURGE_DEMO_CATALOG_FLAG_KEY) !== 'done') {
      localStorage.setItem(STORAGE_KEYS.OFFERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.SMARTLINKS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.DELETED_OFFERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.DELETED_SMARTLINKS, JSON.stringify([]));

      const rawU = localStorage.getItem(STORAGE_KEYS.USERS);
      if (rawU) {
        try {
          const parsedU = JSON.parse(rawU);
          if (Array.isArray(parsedU)) {
            parsedU.forEach((u: any) => {
              if (u) {
                u.approvedOffers = [];
                u.pendingOffers = [];
                u.approvedSmartlinks = [];
                u.pendingSmartlinks = [];
              }
            });
            localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(parsedU));
          }
        } catch {}
      }
      localStorage.setItem(PURGE_DEMO_CATALOG_FLAG_KEY, 'done');
    }

    if (localStorage.getItem(FRESH_RESET_FLAG_KEY) === 'done') return;

    // 1. Keep only Super Admin account with $0 balance
    let cleanAdmin = { ...INITIAL_USERS[0], balance: { total: 0, paid: 0, available: 0, pending: 0 } };
    const rawUsers = localStorage.getItem(STORAGE_KEYS.USERS);
    if (rawUsers) {
      const parsedUsers = JSON.parse(rawUsers);
      if (Array.isArray(parsedUsers)) {
        const existingAdmin = parsedUsers.find(
          (u: any) => u && (u.id === 'user_admin' || u.role === 'super_admin')
        );
        if (existingAdmin) {
          cleanAdmin = {
            ...existingAdmin,
            id: 'user_admin',
            role: 'super_admin',
            status: 'active',
            referralCode: existingAdmin.referralCode || 'ADMIN100',
            balance: { total: 0, paid: 0, available: 0, pending: 0 },
          };
        }
      }
    }
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([cleanAdmin]));

    // Always clear active session by default on fresh domain visit so root URL shows signup page
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);

    // 2. Clear all demo managers, clicks, conversions, payouts, ledgers, chats, logs, invoices
    const emptyKeys = [
      STORAGE_KEYS.MANAGERS,
      STORAGE_KEYS.CLICKS,
      STORAGE_KEYS.CONVERSIONS,
      STORAGE_KEYS.PAYMENTS,
      STORAGE_KEYS.SAVED_PAYMENT_METHODS,
      STORAGE_KEYS.LEDGER,
      STORAGE_KEYS.CONVERSATIONS,
      STORAGE_KEYS.MESSAGES,
      STORAGE_KEYS.AUDIT_LOGS,
      STORAGE_KEYS.INVOICES,
      STORAGE_KEYS.DELETED_USERS,
      STORAGE_KEYS.DELETED_MANAGERS,
    ];
    emptyKeys.forEach((k) => localStorage.setItem(k, JSON.stringify([])));

    // 3. Zero out stat counters on existing offers (preserving custom Admin offers)
    const rawOffers = localStorage.getItem(STORAGE_KEYS.OFFERS);
    if (rawOffers) {
      const parsedOffers = JSON.parse(rawOffers);
      if (Array.isArray(parsedOffers)) {
        const zeroedOffers = parsedOffers.map((o: any) => ({
          ...o,
          hits: 0,
          clicks: 0,
          uniqueClicks: 0,
          conversions: 0,
          revenue: 0,
          epc: 0,
          cr: 0,
        }));
        localStorage.setItem(STORAGE_KEYS.OFFERS, JSON.stringify(zeroedOffers));
      }
    }

    // 4. Zero out stat counters on existing smartlinks (preserving custom Admin smartlinks)
    const rawSmartlinks = localStorage.getItem(STORAGE_KEYS.SMARTLINKS);
    if (rawSmartlinks) {
      const parsedSmartlinks = JSON.parse(rawSmartlinks);
      if (Array.isArray(parsedSmartlinks)) {
        const zeroedSmartlinks = parsedSmartlinks.map((s: any) => ({
          ...s,
          totalClicks: 0,
          totalConversions: 0,
          totalRevenue: 0,
          epc: 0,
          cr: 0,
        }));
        localStorage.setItem(STORAGE_KEYS.SMARTLINKS, JSON.stringify(zeroedSmartlinks));
      }
    }

    localStorage.setItem(FRESH_RESET_FLAG_KEY, 'done');
  } catch (e) {
    console.error('Fresh platform reset migration failed:', e);
  }
}

ensureFreshPlatformReset();

// Clear any stale auto-logged-in session from earlier builds once so root URL shows LandingPageView
if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
  try {
    const CLEAN_SESSION_KEY = 'cd_auth_session_v2_clean';
    if (localStorage.getItem(CLEAN_SESSION_KEY) !== 'done') {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
      localStorage.setItem(CLEAN_SESSION_KEY, 'done');
    }
  } catch {
    // ignore
  }
}

// Event listener hub for real-time reactivity in React components
type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeToStore(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyListeners() {
  setTimeout(() => {
    listeners.forEach((fn) => {
      try {
        fn();
      } catch (e) {
        console.error('Store listener error', e);
      }
    });
  }, 0);
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      // If no data exists, save the fallback (default) data to localStorage first
      saveToStorage(key, fallback);
      return fallback;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Failed to load ${key} from storage`, e);
    return fallback;
  }
}

export function saveToStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Failed to save ${key} to storage`, e);
  }
}


// Current Asia/Dhaka Date String Helper (YYYY-MM-DD)
export function getAsiaDhakaCurrentDateString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// Current Asia/Dhaka Time String Helper (hh:mm:ss A)
export function getAsiaDhakaTimeString(): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(new Date());
}


// Perform complete zero reset of all clicks, conversions, offer/smartlink stats, and account balances
export function performDailyZeroReset(
  dhakaDate: string = getAsiaDhakaCurrentDateString(),
  adminUser?: User
): void {
  // 1. Clear all clicks & conversions to 0
  saveToStorage(STORAGE_KEYS.CLICKS, []);
  saveToStorage(STORAGE_KEYS.CONVERSIONS, []);

  // 2. Reset all user account balances to 0
  const users = getAllUsers().map((u) => ({
    ...u,
    balance: {
      total: 0,
      paid: 0,
      available: 0,
      pending: 0,
    },
  }));
  saveToStorage(STORAGE_KEYS.USERS, users);

  // 3. Reset offer performance counters to 0 (keep offers intact)
  const offers = getAllOffers().map((o) => ({
    ...o,
    hits: 0,
    clicks: 0,
    uniqueClicks: 0,
    conversions: 0,
    revenue: 0,
    epc: 0,
    cr: 0,
  }));
  saveToStorage(STORAGE_KEYS.OFFERS, offers);

  // 4. Reset smartlink performance counters to 0 (keep smartlinks intact)
  const smartlinks = getAllSmartlinks().map((s) => ({
    ...s,
    totalClicks: 0,
    totalConversions: 0,
    totalRevenue: 0,
  }));
  saveToStorage(STORAGE_KEYS.SMARTLINKS, smartlinks);

  // 5. Log midnight reset in audit log
  addAuditLog({
    adminId: adminUser?.id || 'system_cron',
    adminName: adminUser?.name || 'Midnight Auto-Reset (12:00 AM BD)',
    adminEmail: adminUser?.email || 'system@clickdealer.cpa',
    action: 'DAILY_MIDNIGHT_RESET_ZERO',
    targetType: 'system',
    targetId: dhakaDate,
    details: adminUser
      ? `Admin manually triggered daily zero reset for ${dhakaDate}. All clicks, conversions, and account balances set to 0.`
      : `Automatic 12:00 AM Asia/Dhaka daily reset executed for ${dhakaDate}. All clicks, conversions, and account balances set to 0.`,
  });

  // 6. Persist updated reset date directly
  const currentSettings = getPlatformSettings();
  saveToStorage(STORAGE_KEYS.SETTINGS, {
    ...currentSettings,
    lastDailyResetAsiaDhaka: dhakaDate,
  });

  notifyListeners();

  // 7. Clear server-side clicks/conversions cache so pullServerEvents won't re-import yesterday's events
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    void fetch('/api/sync/daily-reset', { method: 'POST' }).catch(() => {});
  }
}

// Check and perform automatic daily reset at 12:00 AM Asia/Dhaka
export function checkDailyResetAsiaDhaka(): boolean {
  const dhakaDate = getAsiaDhakaCurrentDateString();
  const settings = getPlatformSettings();
  if (settings.autoDailyMidnightReset === false) return false;

  if (settings.lastDailyResetAsiaDhaka !== dhakaDate) {
    performDailyZeroReset(dhakaDate);
    console.log(`[CLICKDEALER] Automatic 12:00 AM Asia/Dhaka zero reset completed for ${dhakaDate}`);
    return true;
  }
  return false;
}

export function getPlatformSettings(): PlatformSettings {
  const loaded = loadFromStorage(STORAGE_KEYS.SETTINGS, INITIAL_PLATFORM_SETTINGS);
  let changed = false;
  if (typeof loaded.adminCommissionRatePercent !== 'number') {
    loaded.adminCommissionRatePercent = 5.0;
    changed = true;
  }
  if (
    loaded.adminProfile?.email &&
    ['admin@clickdealer.cpa', 'clickdealerofficial24@gmail.com'].includes(
      loaded.adminProfile.email.toLowerCase()
    )
  ) {
    loaded.adminProfile = {
      ...loaded.adminProfile,
      email: 'clickdealeradmin@gmail.com',
    };
    changed = true;
  }
  if (!Array.isArray(loaded.verticalCategories)) {
    loaded.verticalCategories = [...DEFAULT_VERTICAL_CATEGORIES];
    changed = true;
  }
  if (!Array.isArray(loaded.conversionTypes)) {
    loaded.conversionTypes = [...DEFAULT_CONVERSION_TYPES];
    changed = true;
  }
  if (typeof loaded.autoDailyMidnightReset !== 'boolean') {
    loaded.autoDailyMidnightReset = true;
    changed = true;
  }
  if (!loaded.adminProfile) {
    loaded.adminProfile = { ...INITIAL_PLATFORM_SETTINGS.adminProfile };
    changed = true;
  } else {
    if (!loaded.adminProfile.fullName) {
      loaded.adminProfile.fullName = 'MD Azizul Pramanik';
      changed = true;
    }
    if (!loaded.adminProfile.email) {
      loaded.adminProfile.email = 'clickdealeradmin@gmail.com';
      changed = true;
    }
    if (!loaded.adminProfile.photo) {
      loaded.adminProfile.photo = INITIAL_PLATFORM_SETTINGS.adminProfile.photo;
      changed = true;
    }
  }
  if (changed) {
    saveToStorage(STORAGE_KEYS.SETTINGS, loaded);
  }
  return loaded;
}

export function getVerticalCategories(): string[] {
  const settings = getPlatformSettings();
  return Array.isArray(settings.verticalCategories)
    ? settings.verticalCategories
    : [...DEFAULT_VERTICAL_CATEGORIES];
}

export function addVerticalCategory(
  name: string,
  adminUser?: User
): { success: boolean; categories: string[]; message: string } {
  const cleaned = name.trim();
  const current = getVerticalCategories();
  if (!cleaned) {
    return { success: false, categories: current, message: 'অনুগ্রহ করে Vertical / Category-এর নাম লিখুন।' };
  }
  if (current.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
    return {
      success: false,
      categories: current,
      message: `"${cleaned}" ইতিমধ্যেই তালিকাতে যুক্ত আছে।`,
    };
  }
  const updated = [...current, cleaned];
  updatePlatformSettings({ verticalCategories: updated });
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'VERTICAL_CATEGORY_ADDED',
      targetType: 'system',
      targetId: cleaned,
      targetName: cleaned,
      details: `Admin added new Vertical / Category: ${cleaned}`,
    });
  }
  return {
    success: true,
    categories: updated,
    message: `নতুন Vertical / Category "${cleaned}" যুক্ত হয়েছে।`,
  };
}

export function deleteVerticalCategory(
  name: string,
  adminUser?: User
): { success: boolean; categories: string[]; message: string } {
  const current = getVerticalCategories();
  const updated = current.filter((c) => c.toLowerCase() !== name.trim().toLowerCase());
  if (updated.length === current.length) {
    return { success: false, categories: current, message: 'Vertical / Category পাওয়া যায়নি।' };
  }
  updatePlatformSettings({ verticalCategories: updated });
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'VERTICAL_CATEGORY_DELETED',
      targetType: 'system',
      targetId: name,
      targetName: name,
      details: `Admin deleted Vertical / Category: ${name}`,
    });
  }
  return {
    success: true,
    categories: updated,
    message: `"${name}" ডিলিট করা হয়েছে।`,
  };
}

export function resetVerticalCategories(adminUser?: User): string[] {
  const defaults = [...DEFAULT_VERTICAL_CATEGORIES];
  updatePlatformSettings({ verticalCategories: defaults });
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'VERTICAL_CATEGORIES_RESET',
      targetType: 'system',
      targetId: 'vertical_categories',
      details: 'Admin restored default Verticals & Categories.',
    });
  }
  return defaults;
}

export function getConversionTypes(): string[] {
  const settings = getPlatformSettings();
  return Array.isArray(settings.conversionTypes)
    ? settings.conversionTypes
    : [...DEFAULT_CONVERSION_TYPES];
}

export function addConversionType(
  name: string,
  adminUser?: User
): { success: boolean; types: string[]; message: string } {
  const cleaned = name.trim();
  const current = getConversionTypes();
  if (!cleaned) {
    return { success: false, types: current, message: 'অনুগ্রহ করে Conversion Type-এর নাম লিখুন।' };
  }
  if (current.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
    return {
      success: false,
      types: current,
      message: `"${cleaned}" ইতিমধ্যেই তালিকাতে যুক্ত আছে।`,
    };
  }
  const updated = [...current, cleaned];
  updatePlatformSettings({ conversionTypes: updated });
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'CONVERSION_TYPE_ADDED',
      targetType: 'system',
      targetId: cleaned,
      targetName: cleaned,
      details: `Admin added new Conversion Type: ${cleaned}`,
    });
  }
  return {
    success: true,
    types: updated,
    message: `নতুন Conversion Type "${cleaned}" যুক্ত হয়েছে।`,
  };
}

export function deleteConversionType(
  name: string,
  adminUser?: User
): { success: boolean; types: string[]; message: string } {
  const current = getConversionTypes();
  const updated = current.filter((t) => t.toLowerCase() !== name.trim().toLowerCase());
  if (updated.length === current.length) {
    return { success: false, types: current, message: 'Conversion Type পাওয়া যায়নি।' };
  }
  updatePlatformSettings({ conversionTypes: updated });
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'CONVERSION_TYPE_DELETED',
      targetType: 'system',
      targetId: name,
      targetName: name,
      details: `Admin deleted Conversion Type: ${name}`,
    });
  }
  return {
    success: true,
    types: updated,
    message: `"${name}" ডিলিট করা হয়েছে।`,
  };
}

export function resetConversionTypes(adminUser?: User): string[] {
  const defaults = [...DEFAULT_CONVERSION_TYPES];
  updatePlatformSettings({ conversionTypes: defaults });
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'CONVERSION_TYPES_RESET',
      targetType: 'system',
      targetId: 'conversion_types',
      details: 'Admin restored default Conversion Types.',
    });
  }
  return defaults;
}

export function getAdminCommissionRate(): number {
  const settings = getPlatformSettings();
  return typeof settings.adminCommissionRatePercent === 'number'
    ? settings.adminCommissionRatePercent
    : 5.0;
}

export function updateAdminCommissionRate(rate: number, adminUser?: User): number {
  const clamped = Math.max(0, Math.min(100, Number(Number(rate).toFixed(2))));
  const updated = updatePlatformSettings({ adminCommissionRatePercent: clamped }, adminUser);
  return updated.adminCommissionRatePercent;
}

export function updatePlatformSettings(
  updated: Partial<PlatformSettings>,
  adminUser?: User
): PlatformSettings {
  const now = new Date().toISOString();
  const current = getPlatformSettings();
  const merged: PlatformSettings = {
    ...current,
    ...updated,
    adminProfile: updated.adminProfile
      ? { ...current.adminProfile, ...updated.adminProfile }
      : current.adminProfile,
    updatedAt: now,
  };
  saveToStorage(STORAGE_KEYS.SETTINGS, merged);

  const authUser = getAuthenticatedUser();
  const isAdminActor = adminUser?.role === 'super_admin' || authUser?.role === 'super_admin';

  // Keep user_admin record in sync when adminProfile is updated from AdminContactCard or settings
  if (updated.adminProfile && isAdminActor) {
    const users = getAllUsers();
    const adminIdx = users.findIndex((u) => u.id === 'user_admin' || u.role === 'super_admin');
    if (adminIdx !== -1) {
      const updatedAdmin: User = {
        ...users[adminIdx],
        name: merged.adminProfile.fullName || users[adminIdx].name,
        avatar: merged.adminProfile.photo || users[adminIdx].avatar,
        phone: merged.adminProfile.phone ?? users[adminIdx].phone,
        address: merged.adminProfile.address ?? users[adminIdx].address,
        city: merged.adminProfile.city ?? users[adminIdx].city,
        state: merged.adminProfile.state ?? users[adminIdx].state,
        country: merged.adminProfile.country ?? users[adminIdx].country,
        zipCode: merged.adminProfile.zipCode ?? users[adminIdx].zipCode,
        telegram: merged.adminProfile.telegram || users[adminIdx].telegram,
        whatsapp: merged.adminProfile.whatsapp || users[adminIdx].whatsapp,
        bio: merged.adminProfile.bio ?? users[adminIdx].bio,
        updatedAt: now,
      };
      users[adminIdx] = updatedAdmin;
      saveToStorage(STORAGE_KEYS.USERS, users);
      void upsertUserOnServer(updatedAdmin);
    }
  }

  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'PLATFORM_SETTINGS_UPDATED',
      targetType: 'system',
      targetId: 'platform_settings',
      details: 'Super Admin updated general platform settings / branding / admin profile.',
    });
  }

  notifyListeners();
  if (isAdminActor) {
    void syncConfigToServer();
  }
  return merged;
}

// Calculate the next sequential numeric ID starting from 100 (#100)
export function getNextUserAccountNumber(): number {
  const users = getAllUsers();
  // Filter out outlier reference numbers like 570 so regular auto-increments start at #100
  const normalIds = users
    .map((u) => u.accountNumber)
    .filter((num): num is number => typeof num === 'number' && num >= 100 && num !== 570);
  const maxNormalId = normalIds.length > 0 ? Math.max(...normalIds) : 99;
  return Math.max(100, maxNormalId + 1);
}

// Display helper for account ID (#100, #101, etc.)
export function formatUserAccountId(user?: { role?: string; accountNumber?: number } | null): string {
  if (!user || typeof user.accountNumber !== 'number') return '#100';
  return `#${user.accountNumber}`;
}

// Display helper for role + account ID (e.g. Publisher ID: #100, Manager ID: #101)
export function getUserRoleDisplayId(user?: { role?: string; accountNumber?: number } | null): string {
  if (!user) return 'ID: #100';
  const num = typeof user.accountNumber === 'number' ? user.accountNumber : 100;
  if (user.role === 'publisher') return `Publisher ID: #${num}`;
  if (user.role === 'manager') return `Manager ID: #${num}`;
  if (user.role === 'super_admin') return `Admin ID: #${num}`;
  return `Account ID: #${num}`;
}

export function getAllUsers(): User[] {
  const deletedUserIds = new Set(
    loadFromStorage<string[]>(STORAGE_KEYS.DELETED_USERS, []).map((d) => String(d).toLowerCase())
  );
  let users = loadFromStorage(STORAGE_KEYS.USERS, INITIAL_USERS);
  let hasChange = false;

  // Actively purge removed account 109 / user_admin_2 / clickdealerofficial24@gmail.com / old admin@clickdealer.cpa, deleted users, and duplicate emails
  const seenEmails = new Set<string>();
  const seenIds = new Set<string>();
  const filteredUsers = users.filter((u) => {
    if (!u || !u.id || !u.email) return false;
    const idLower = String(u.id).toLowerCase();
    const emailLower = String(u.email).trim().toLowerCase();
    const isAdmin = u.id === 'user_admin' || u.role === 'super_admin';
    const isRemovedAdmin =
      u.accountNumber === 109 ||
      u.id === 'user_admin_2' ||
      emailLower === 'clickdealerofficial24@gmail.com' ||
      emailLower === 'admin@clickdealer.cpa';
    if (isRemovedAdmin) return false;
    if (!isAdmin && (deletedUserIds.has(idLower) || deletedUserIds.has(emailLower))) {
      return false;
    }
    if (seenIds.has(idLower) || seenEmails.has(emailLower)) {
      return false;
    }
    seenIds.add(idLower);
    seenEmails.add(emailLower);
    return true;
  });

  if (filteredUsers.length !== users.length) {
    users = filteredUsers;
    hasChange = true;
  }

  // Ensure initial users are present in storage ONLY IF not deleted
  const existingIds = new Set(users.map((u) => String(u.id).toLowerCase()));
  const existingEmails = new Set(users.map((u) => u.email.trim().toLowerCase()));
  INITIAL_USERS.forEach((initUser) => {
    const isAdmin = initUser.id === 'user_admin' || initUser.role === 'super_admin';
    const isDeleted =
      !isAdmin &&
      (deletedUserIds.has(initUser.id.toLowerCase()) ||
        deletedUserIds.has(initUser.email.toLowerCase()));
    if (
      !isDeleted &&
      !existingIds.has(initUser.id.toLowerCase()) &&
      !existingEmails.has(initUser.email.toLowerCase())
    ) {
      users.push(initUser);
      hasChange = true;
    }
  });

  // Ensure Super Admin has required identity fields while preserving Admin's custom avatar & name
  users.forEach((u) => {
    if (u.id === 'user_admin' || u.role === 'super_admin') {
      if (!u.name) {
        u.name = 'MD Azizul Pramanik';
        hasChange = true;
      }
      if (!u.avatar) {
        u.avatar = INITIAL_PLATFORM_SETTINGS.adminProfile.photo;
        hasChange = true;
      }
      if (u.email !== 'clickdealeradmin@gmail.com' || u.password !== 'Clickdealeradmin@#7080') {
        u.email = 'clickdealeradmin@gmail.com';
        u.password = 'Clickdealeradmin@#7080';
        hasChange = true;
      }
    }
  });

  // Keep Super Admin balance natural (no fake $2450 override)

  // Ensure every user has a sequential accountNumber starting from 100
  let seedCounter = 100;
  users.forEach((u) => {
    if (!u.approvedOffers) u.approvedOffers = [];
    if (!u.pendingOffers) u.pendingOffers = [];
    if (!u.approvedSmartlinks) u.approvedSmartlinks = [];
    if (!u.pendingSmartlinks) u.pendingSmartlinks = [];
    // Migration: Convert string[] pendingOffers to PendingOfferRequest[]
    if (u.pendingOffers.length > 0 && typeof u.pendingOffers[0] === 'string') {
        u.pendingOffers = (u.pendingOffers as unknown as string[]).map(id => ({
            offerId: id,
            message: 'No message provided.',
            timestamp: new Date().toISOString()
        }));
    }
    if (u.id === 'user_admin' && !u.accountNumber) {
      u.accountNumber = 100;
      hasChange = true;
    } else if ((u.id === 'user_pub_pending' || u.email === 'onlineinkam048@gmail.com') && !u.accountNumber) {
      u.accountNumber = 570; // Matches uploaded screenshot
      hasChange = true;
    } else if (typeof u.accountNumber !== 'number' || u.accountNumber < 100) {
      // Find unused number starting from seedCounter
      while (users.some((other) => other !== u && other.accountNumber === seedCounter)) {
        seedCounter++;
      }
      u.accountNumber = seedCounter;
      seedCounter++;
      hasChange = true;
    }
  });

  if (hasChange) {
    saveToStorage(STORAGE_KEYS.USERS, users);
  }

  return users;
}

export function requestOfferAccess(userId: string, offerId: string, message: string): void {
  lastLocalUserMutationAt = Date.now();
  const users = getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (user) {
    if (!user.pendingOffers) user.pendingOffers = [];
    if (!user.pendingOffers.find(r => r.offerId === offerId)) {
      user.pendingOffers.push({
        offerId,
        message,
        timestamp: new Date().toISOString()
      });
      user.updatedAt = new Date().toISOString();
      saveToStorage(STORAGE_KEYS.USERS, users);
      notifyListeners();
      void upsertUserOnServer(user);
    }
  }
}

export function approveOfferAccess(userId: string, offerId: string, adminUser?: User): void {
  const users = getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  const ownerMgrId =
    user.role === 'publisher' ? (user.assignedManagerId || user.referredByManagerId) : undefined;
  if (adminUser?.role === 'manager') {
    if (adminUser.permissions?.canApproveOffers === false) return;
    if (user.role !== 'publisher' || ownerMgrId !== adminUser.id) return;
  } else if (adminUser?.role === 'super_admin') {
    if (ownerMgrId) return;
  } else if (adminUser) {
    return;
  }

  lastLocalUserMutationAt = Date.now();
  if (!user.approvedOffers) user.approvedOffers = [];
  if (!user.approvedOffers.includes(offerId)) {
    user.approvedOffers.push(offerId);
  }
  user.pendingOffers = user.pendingOffers?.filter((r) => r.offerId !== offerId) || [];
  user.updatedAt = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.USERS, users);
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'OFFER_ACCESS_APPROVED',
      targetType: 'offer',
      targetId: offerId,
      targetName: `${user.name} (${user.email})`,
      details: `Approved offer access (${offerId}) for ${user.name} (#${user.accountNumber || user.id})`,
    });
  }
  notifyListeners();
  void upsertUserOnServer(user);
}

export function rejectOfferAccess(userId: string, offerId: string, adminUser?: User): void {
  const users = getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  const ownerMgrId =
    user.role === 'publisher' ? (user.assignedManagerId || user.referredByManagerId) : undefined;
  if (adminUser?.role === 'manager') {
    if (adminUser.permissions?.canApproveOffers === false) return;
    if (user.role !== 'publisher' || ownerMgrId !== adminUser.id) return;
  } else if (adminUser?.role === 'super_admin') {
    if (ownerMgrId) return;
  } else if (adminUser) {
    return;
  }

  lastLocalUserMutationAt = Date.now();
  user.pendingOffers = user.pendingOffers?.filter((r) => r.offerId !== offerId) || [];
  user.updatedAt = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.USERS, users);
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'OFFER_ACCESS_REJECTED',
      targetType: 'offer',
      targetId: offerId,
      targetName: `${user.name} (${user.email})`,
      details: `Rejected offer access request (${offerId}) for ${user.name} (#${user.accountNumber || user.id})`,
    });
  }
  notifyListeners();
  void upsertUserOnServer(user);
}

export function requestSmartlinkAccess(userId: string, smartlinkId: string, message: string): void {
  lastLocalUserMutationAt = Date.now();
  const users = getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (user) {
    if (!user.pendingSmartlinks) user.pendingSmartlinks = [];
    if (!user.pendingSmartlinks.find((r) => r.smartlinkId === smartlinkId)) {
      user.pendingSmartlinks.push({
        smartlinkId,
        message,
        timestamp: new Date().toISOString(),
      });
      user.updatedAt = new Date().toISOString();
      saveToStorage(STORAGE_KEYS.USERS, users);
      notifyListeners();
      void upsertUserOnServer(user);
    }
  }
}

export function approveSmartlinkAccess(userId: string, smartlinkId: string, adminUser?: User): void {
  const users = getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  const ownerMgrId =
    user.role === 'publisher' ? (user.assignedManagerId || user.referredByManagerId) : undefined;
  if (adminUser?.role === 'manager') {
    if (adminUser.permissions?.canApproveSmartlinks === false) return;
    if (user.role !== 'publisher' || ownerMgrId !== adminUser.id) return;
  } else if (adminUser?.role === 'super_admin') {
    if (ownerMgrId) return;
  } else if (adminUser) {
    return;
  }

  lastLocalUserMutationAt = Date.now();
  if (!user.approvedSmartlinks) user.approvedSmartlinks = [];
  if (!user.approvedSmartlinks.includes(smartlinkId)) {
    user.approvedSmartlinks.push(smartlinkId);
  }
  user.pendingSmartlinks = user.pendingSmartlinks?.filter((r) => r.smartlinkId !== smartlinkId) || [];
  user.updatedAt = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.USERS, users);
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'SMARTLINK_ACCESS_APPROVED',
      targetType: 'offer',
      targetId: smartlinkId,
      targetName: `${user.name} (${user.email})`,
      details: `Approved Smartlink access (${smartlinkId}) for ${user.name} (#${user.accountNumber || user.id})`,
    });
  }
  notifyListeners();
  void upsertUserOnServer(user);
}

export function rejectSmartlinkAccess(userId: string, smartlinkId: string, adminUser?: User): void {
  const users = getAllUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  const ownerMgrId =
    user.role === 'publisher' ? (user.assignedManagerId || user.referredByManagerId) : undefined;
  if (adminUser?.role === 'manager') {
    if (adminUser.permissions?.canApproveSmartlinks === false) return;
    if (user.role !== 'publisher' || ownerMgrId !== adminUser.id) return;
  } else if (adminUser?.role === 'super_admin') {
    if (ownerMgrId) return;
  } else if (adminUser) {
    return;
  }

  lastLocalUserMutationAt = Date.now();
  user.pendingSmartlinks = user.pendingSmartlinks?.filter((r) => r.smartlinkId !== smartlinkId) || [];
  user.updatedAt = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.USERS, users);
  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'SMARTLINK_ACCESS_REJECTED',
      targetType: 'offer',
      targetId: smartlinkId,
      targetName: `${user.name} (${user.email})`,
      details: `Rejected Smartlink access request (${smartlinkId}) for ${user.name} (#${user.accountNumber || user.id})`,
    });
  }
  notifyListeners();
  void upsertUserOnServer(user);
}

export function getAuthenticatedUser(): User | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
  const currentId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
  if (!currentId) return null;
  const users = getAllUsers();
  return users.find((u) => u.id === currentId) || null;
}

export function getCurrentUser(): User {
  const authUser = getAuthenticatedUser();
  if (authUser) return authUser;
  const users = getAllUsers();
  return users.find((u) => u.role === 'super_admin') || users[0];
}

export function setCurrentUserId(userId: string): void {
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, userId);
  notifyListeners();
}

export function updateUser(updatedUser: User, adminUser?: User, auditReason?: string): void {
  const users = getAllUsers();
  const index = users.findIndex((u) => u.id === updatedUser.id);
  if (index !== -1) {
    const stampedUser: User = { ...updatedUser, updatedAt: new Date().toISOString() };
    users[index] = stampedUser;
    saveToStorage(STORAGE_KEYS.USERS, users);

    if (adminUser) {
      addAuditLog({
        adminId: adminUser.id,
        adminName: adminUser.name,
        adminEmail: adminUser.email,
        action: 'USER_UPDATED',
        targetType: 'user',
        targetId: stampedUser.id,
        targetName: stampedUser.name,
        reason: auditReason,
        details: `User profile / role / status updated to: ${stampedUser.status} (${stampedUser.role})`,
      });
    }

    notifyListeners();
    void upsertUserOnServer(stampedUser);
  }
}

export function updateUserAccountProfile(
  userId: string,
  profileData: Partial<User>
): User {
  const users = getAllUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) return getCurrentUser();

  const now = new Date().toISOString();
  const updatedUser: User = { ...users[index], ...profileData, updatedAt: now };
  users[index] = updatedUser;
  saveToStorage(STORAGE_KEYS.USERS, users);

  let syncedManagerProfile: ManagerProfile | undefined;

  // If this user is a manager, also sync their ManagerProfile
  if (updatedUser.role === 'manager') {
    const managers = getAllManagers();
    const mIdx = managers.findIndex((m) => m.userId === userId || m.email === updatedUser.email);
    if (mIdx !== -1) {
      managers[mIdx] = {
        ...managers[mIdx],
        name: updatedUser.name,
        email: updatedUser.email,
        photo: updatedUser.avatar,
        telegram: updatedUser.telegram || managers[mIdx].telegram,
        whatsapp: updatedUser.whatsapp || managers[mIdx].whatsapp,
        phone: updatedUser.phone,
        country: updatedUser.country,
        city: updatedUser.city,
        state: updatedUser.state,
        address: updatedUser.address,
        zipCode: updatedUser.zipCode,
        bio: updatedUser.bio,
        updatedAt: now,
      };
      syncedManagerProfile = managers[mIdx];
      saveToStorage(STORAGE_KEYS.MANAGERS, managers);
    }
  }

  // If this user is a super admin, also sync PlatformSettings.adminProfile
  if (updatedUser.role === 'super_admin') {
    const settings = getPlatformSettings();
    settings.adminProfile = {
      ...settings.adminProfile,
      fullName: updatedUser.name,
      email: updatedUser.email,
      photo: updatedUser.avatar,
      telegram: updatedUser.telegram || settings.adminProfile.telegram,
      telegramUrl: updatedUser.telegram
        ? `https://t.me/${updatedUser.telegram.replace('@', '')}`
        : settings.adminProfile.telegramUrl,
      whatsapp: updatedUser.whatsapp || settings.adminProfile.whatsapp,
      whatsappUrl: updatedUser.whatsapp
        ? `https://wa.me/${updatedUser.whatsapp.replace(/[^0-9]/g, '')}`
        : settings.adminProfile.whatsappUrl,
      phone: updatedUser.phone,
      address: updatedUser.address,
      city: updatedUser.city,
      state: updatedUser.state,
      country: updatedUser.country,
      zipCode: updatedUser.zipCode,
      bio: updatedUser.bio,
    };
    settings.updatedAt = now;
    saveToStorage(STORAGE_KEYS.SETTINGS, settings);
  }

  notifyListeners();
  void upsertUserOnServer(updatedUser, syncedManagerProfile);
  if (updatedUser.role === 'super_admin') {
    void syncConfigToServer();
  }
  return updatedUser;
}

export function updateUserStatus(
  userId: string,
  newStatus: UserStatus,
  reason: string,
  adminUser: User
): { success: boolean; error?: string } {
  lastLocalUserMutationAt = Date.now();
  const users = getAllUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) return { success: false, error: 'User account not found.' };

  // If calling user is a manager, enforce ownership:
  if (adminUser.role === 'manager') {
    if (target.role !== 'publisher') {
      return { success: false, error: 'Managers can only control publisher accounts.' };
    }
    const isOwner = target.assignedManagerId === adminUser.id || target.referredByManagerId === adminUser.id;
    if (!isOwner) {
      return { success: false, error: 'You can only update status for publishers registered under your own account.' };
    }
  }

  target.status = newStatus;
  target.statusReason = reason;
  target.updatedAt = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.USERS, users);

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: adminUser.role === 'manager' ? `USER_STATUS_${newStatus.toUpperCase()}_BY_MANAGER` : `USER_STATUS_${newStatus.toUpperCase()}`,
    targetType: 'user',
    targetId: target.id,
    targetName: target.name,
    reason: reason,
    details: `${adminUser.role === 'manager' ? 'Manager ' + adminUser.name : 'Admin ' + adminUser.name} updated account status of ${target.name} to ${newStatus}. Reason: ${reason}`,
  });

  notifyListeners();
  void upsertUserOnServer(target);
  return { success: true };
}

export function assignPublisherManager(
  publisherId: string,
  managerId: string,
  adminUser: User
): void {
  const users = getAllUsers();
  const publisher = users.find((u) => u.id === publisherId);
  const manager = users.find((u) => u.id === managerId);
  if (!publisher || !manager) return;

  const now = new Date().toISOString();
  publisher.assignedManagerId = managerId;
  publisher.updatedAt = now;
  saveToStorage(STORAGE_KEYS.USERS, users);

  // Update manager's assigned count
  const managers = getAllManagers();
  const mProf = managers.find((m) => m.userId === managerId);
  if (mProf) {
    mProf.assignedPublisherCount = users.filter(
      (u) => u.assignedManagerId === managerId && u.role === 'publisher'
    ).length;
    mProf.updatedAt = now;
    saveToStorage(STORAGE_KEYS.MANAGERS, managers);
  }

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'MANAGER_ASSIGNED',
    targetType: 'user',
    targetId: publisher.id,
    targetName: publisher.name,
    details: `Assigned manager: ${manager.name} (${manager.email})`,
  });

  notifyListeners();
  void upsertUserOnServer(publisher, mProf);
}

export function adjustPublisherBalance(
  publisherId: string,
  deltaAmount: number,
  reason: string,
  adminUser: User
): void {
  const users = getAllUsers();
  const target = users.find((u) => u.id === publisherId);
  if (!target) return;

  target.balance.total += deltaAmount;
  target.balance.available += deltaAmount;
  target.updatedAt = new Date().toISOString();

  saveToStorage(STORAGE_KEYS.USERS, users);

  const ledger = getFinancialLedger();
  ledger.unshift({
    id: `led_adj_${Date.now()}`,
    publisherId: target.id,
    publisherName: target.name,
    type: 'balance_adjustment',
    amount: deltaAmount,
    balanceAfter: target.balance.available,
    referenceId: `adj_${Date.now()}`,
    description: `Admin balance adjustment: ${deltaAmount >= 0 ? '+' : ''}$${deltaAmount.toFixed(2)} USD`,
    timestamp: new Date().toISOString(),
    adminReason: reason,
    performedBy: `${adminUser.name} (${adminUser.email})`,
  });
  saveToStorage(STORAGE_KEYS.LEDGER, ledger);

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'BALANCE_ADJUSTMENT',
    targetType: 'user',
    targetId: target.id,
    targetName: target.name,
    reason: reason,
    details: `Adjusted balance by $${deltaAmount.toFixed(2)} USD. New available balance: $${target.balance.available.toFixed(2)} USD`,
  });

  notifyListeners();
  void upsertUserOnServer(target);
}

export function getAllManagers(): ManagerProfile[] {
  const deletedMgrIds = new Set(
    loadFromStorage<string[]>(STORAGE_KEYS.DELETED_MANAGERS, []).map((d) => String(d).toLowerCase())
  );
  let managers = loadFromStorage(STORAGE_KEYS.MANAGERS, INITIAL_MANAGERS);
  let changed = false;

  // Filter out deleted managers and deduplicate by userId/email
  const seenMgrKeys = new Set<string>();
  const seenMgrEmails = new Set<string>();
  const filtered = managers.filter((m) => {
    if (!m || !m.id) return false;
    const idLower = String(m.id).toLowerCase();
    const userIdLower = String(m.userId || '').toLowerCase();
    const emailLower = String(m.email || '').trim().toLowerCase();
    if (
      deletedMgrIds.has(idLower) ||
      (userIdLower && deletedMgrIds.has(userIdLower)) ||
      (emailLower && deletedMgrIds.has(emailLower))
    ) {
      return false;
    }
    const key = userIdLower || idLower;
    if (seenMgrKeys.has(key) || (emailLower && seenMgrEmails.has(emailLower))) {
      return false;
    }
    seenMgrKeys.add(key);
    if (emailLower) seenMgrEmails.add(emailLower);
    return true;
  });

  if (filtered.length !== managers.length) {
    managers = filtered;
    changed = true;
  }

  const existingMgrUserIds = new Set(managers.map((m) => m.userId));
  const existingEmails = new Set(managers.map((m) => (m.email || '').toLowerCase()));
  INITIAL_MANAGERS.forEach((initMgr) => {
    const isDeleted =
      deletedMgrIds.has(initMgr.id.toLowerCase()) ||
      deletedMgrIds.has(initMgr.userId.toLowerCase()) ||
      (initMgr.email && deletedMgrIds.has(initMgr.email.toLowerCase()));
    if (!isDeleted && !existingMgrUserIds.has(initMgr.userId) && !existingEmails.has(initMgr.email.toLowerCase())) {
      managers.push(initMgr);
      changed = true;
    }
  });

  const users = getAllUsers();
  const origin = getAppOrigin();
  managers.forEach((m) => {
    const matchedUser = users.find((u) => u.id === m.userId || u.email === m.email);
    if (matchedUser && matchedUser.accountNumber && m.accountNumber !== matchedUser.accountNumber) {
      m.accountNumber = matchedUser.accountNumber;
      changed = true;
    }
    if (matchedUser?.password && !m.password) {
      m.password = matchedUser.password;
      changed = true;
    }
    if (m.referralCode) {
      const expectedUrl = `${origin}/?ref=${m.referralCode}`;
      if (!m.referralUrl || m.referralUrl.includes('cpa.clickdealer.network') || !m.referralUrl.startsWith(origin)) {
        m.referralUrl = expectedUrl;
        changed = true;
      }
    }
  });
  if (changed) {
    saveToStorage(STORAGE_KEYS.MANAGERS, managers);
  }
  return managers;
}

export function adminUpdateUser(
  userId: string,
  updates: Partial<User>,
  adminUser: User,
  reason?: string
): { success: boolean; user?: User; error?: string } {
  lastLocalUserMutationAt = Date.now();
  const users = getAllUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) {
    return { success: false, error: 'User not found' };
  }

  const existing = users[index];
  const oldRole = existing.role;
  const newRole = updates.role ?? oldRole;
  const isTargetSuperAdmin = existing.id === 'user_admin' || existing.role === 'super_admin';

  // If calling user is a manager, restrict editing to their own publishers
  if (adminUser.role === 'manager') {
    if (existing.role !== 'publisher') {
      return { success: false, error: 'Managers can only edit publisher accounts.' };
    }
    const isOwner = existing.assignedManagerId === adminUser.id || existing.referredByManagerId === adminUser.id;
    if (!isOwner) {
      return { success: false, error: 'You can only edit publishers registered under your own account.' };
    }
    // Prevent managers from changing role, password, or transferring publisher to another manager
    updates.role = 'publisher';
    updates.assignedManagerId = existing.assignedManagerId;
    delete updates.password;
  }

  // Prevent self-demoting the active super admin from super_admin to another role if it's the current user
  if (userId === adminUser.id && updates.role && updates.role !== 'super_admin') {
    return { success: false, error: 'Cannot revoke Super Admin role from your own active account.' };
  }

  // Prevent self-suspending
  if (userId === adminUser.id && updates.status && updates.status !== 'active') {
    return { success: false, error: 'Cannot suspend or deactivate your own active Super Admin account.' };
  }

  const nextEmail = isTargetSuperAdmin
    ? existing.email
    : updates.email !== undefined
    ? updates.email.trim()
    : existing.email;

  if (!isTargetSuperAdmin) {
    if (!nextEmail || !nextEmail.includes('@')) {
      return { success: false, error: 'অনুগ্রহ করে একটি সঠিক জিমেইল ঠিকানা দিন।' };
    }
    const emailConflict = users.find(
      (u) => u.id !== userId && u.email.trim().toLowerCase() === nextEmail.toLowerCase()
    );
    if (emailConflict) {
      return { success: false, error: 'এই জিমেইলটি ইতিমধ্যেই অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।' };
    }
  }

  const nextPassword = isTargetSuperAdmin
    ? existing.password
    : adminUser.role === 'super_admin' && typeof updates.password === 'string' && updates.password.trim()
    ? updates.password.trim()
    : existing.password;

  const now = new Date().toISOString();
  const updatedUser: User = {
    ...existing,
    ...updates,
    email: nextEmail,
    password: nextPassword,
    updatedAt: now,
    balance: updates.balance
      ? { ...existing.balance, ...updates.balance }
      : existing.balance,
  };

  users[index] = updatedUser;
  saveToStorage(STORAGE_KEYS.USERS, users);

  // Sync with ManagerProfiles
  const managers = getAllManagers();
  const mIndex = managers.findIndex(
    (m) => m.userId === userId || m.email.trim().toLowerCase() === existing.email.trim().toLowerCase()
  );
  let syncedMgrProfile: ManagerProfile | undefined;

  if (newRole === 'manager') {
    const existingCodes = new Set(managers.map((m) => m.referralCode.toUpperCase()));
    const cleanPrefix = (updatedUser.name || 'MGR').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'MGR';
    let defaultRefCode = `REF-${cleanPrefix}${Math.floor(100 + Math.random() * 900)}`;
    while (existingCodes.has(defaultRefCode.toUpperCase())) {
      defaultRefCode = `REF-${cleanPrefix}${Math.floor(1000 + Math.random() * 9000)}`;
    }
    if (mIndex !== -1) {
      managers[mIndex] = {
        ...managers[mIndex],
        name: updatedUser.name,
        email: updatedUser.email,
        password: updatedUser.password ?? managers[mIndex].password,
        photo: updatedUser.avatar,
        telegram: updatedUser.telegram || managers[mIndex].telegram,
        whatsapp: updatedUser.whatsapp || managers[mIndex].whatsapp,
        phone: updatedUser.phone,
        country: updatedUser.country,
        city: updatedUser.city,
        state: updatedUser.state,
        address: updatedUser.address,
        zipCode: updatedUser.zipCode,
        bio: updatedUser.bio,
        referralCode: updatedUser.referralCode || managers[mIndex].referralCode,
        status: updatedUser.status,
        permissions: updatedUser.permissions ?? managers[mIndex].permissions ?? { ...DEFAULT_MANAGER_PERMISSIONS },
        updatedAt: now,
      };
      syncedMgrProfile = managers[mIndex];
    } else {
      // Create manager profile
      const newMgr: ManagerProfile = {
        id: `mgr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        userId: updatedUser.id,
        accountNumber: updatedUser.accountNumber,
        name: updatedUser.name,
        email: updatedUser.email,
        password: updatedUser.password,
        photo: updatedUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        telegram: updatedUser.telegram || '@manager',
        whatsapp: updatedUser.whatsapp || '+12025550199',
        phone: updatedUser.phone,
        country: updatedUser.country || 'United States',
        city: updatedUser.city,
        state: updatedUser.state,
        address: updatedUser.address,
        zipCode: updatedUser.zipCode,
        bio: updatedUser.bio || 'Affiliate Account Manager',
        referralCode: defaultRefCode,
        referralUrl: `${getAppOrigin()}/?ref=${defaultRefCode}`,
        assignedPublisherCount: 0,
        status: updatedUser.status,
        totalTeamRevenue: 0,
        permissions: updatedUser.permissions || { ...DEFAULT_MANAGER_PERMISSIONS },
        updatedAt: now,
      };
      updatedUser.referralCode = defaultRefCode;
      users[index] = updatedUser;
      saveToStorage(STORAGE_KEYS.USERS, users);
      managers.push(newMgr);
      syncedMgrProfile = newMgr;
    }
    saveToStorage(STORAGE_KEYS.MANAGERS, managers);
  } else if (oldRole === 'manager') {
    // Demoted from manager: remove from managers list and unassign publishers
    if (mIndex !== -1) {
      managers.splice(mIndex, 1);
      saveToStorage(STORAGE_KEYS.MANAGERS, managers);
      // Unassign publishers
      users.forEach((u) => {
        if (u.assignedManagerId === userId) {
          u.assignedManagerId = undefined;
          u.updatedAt = now;
        }
      });
      saveToStorage(STORAGE_KEYS.USERS, users);
    }
  }

  // Audit log
  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'USER_EDITED_BY_ADMIN',
    targetType: 'user',
    targetId: updatedUser.id,
    targetName: updatedUser.name,
    reason: reason || 'Super Admin edited user account profile & credentials.',
    details: `Updated details for ${updatedUser.name} (${updatedUser.role}, ${updatedUser.status})`,
  });

  notifyListeners();
  void upsertUserOnServer(updatedUser, syncedMgrProfile);
  if (adminUser.role === 'super_admin' && oldRole === 'manager' && newRole !== 'manager') {
    void syncConfigToServer();
  }
  return { success: true, user: updatedUser };
}

export function deleteUser(
  userId: string,
  adminUser: User,
  reason?: string
): { success: boolean; error?: string } {
  lastLocalUserMutationAt = Date.now();
  const users = getAllUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return { success: false, error: 'User account not found.' };
  }

  // Guard: Cannot delete self
  if (userId === adminUser.id) {
    return { success: false, error: 'Cannot delete your own active account!' };
  }

  // If calling user is a manager:
  if (adminUser.role === 'manager') {
    if (target.role !== 'publisher') {
      return { success: false, error: 'Managers can only delete publisher accounts.' };
    }
    const isOwner = target.assignedManagerId === adminUser.id || target.referredByManagerId === adminUser.id;
    if (!isOwner) {
      return { success: false, error: 'You can only delete publishers under your own manager account.' };
    }
  }

  // Guard: Cannot delete the only remaining super admin
  const admins = users.filter((u) => u.role === 'super_admin');
  if (target.role === 'super_admin' && admins.length <= 1) {
    return { success: false, error: 'Cannot delete the only Super Admin account on this platform.' };
  }

  // Remove from users list
  const filteredUsers = users.filter((u) => u.id !== userId);

  // If this was a manager, also remove from managers list and unassign publishers
  if (target.role === 'manager') {
    const managers = getAllManagers().filter((m) => m.userId !== userId && m.email !== target.email);
    saveToStorage(STORAGE_KEYS.MANAGERS, managers);

    // Unassign publishers
    filteredUsers.forEach((u) => {
      if (u.assignedManagerId === userId) {
        u.assignedManagerId = undefined;
      }
    });
  }

  // Update manager's assigned publisher count if this publisher had an assigned manager
  const targetMgrId = target.assignedManagerId || target.referredByManagerId;
  if (targetMgrId) {
    const managers = getAllManagers();
    const mgrProf = managers.find((m) => m.userId === targetMgrId);
    if (mgrProf) {
      mgrProf.assignedPublisherCount = filteredUsers.filter(
        (u) => (u.assignedManagerId === targetMgrId || u.referredByManagerId === targetMgrId) && u.role === 'publisher'
      ).length;
      saveToStorage(STORAGE_KEYS.MANAGERS, managers);
    }
  }

  // Permanently record in deleted users and managers so they never resurrect
  const deletedUsers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_USERS, []);
  if (!deletedUsers.includes(target.id)) deletedUsers.push(target.id);
  if (target.email && !deletedUsers.includes(target.email.toLowerCase())) {
    deletedUsers.push(target.email.toLowerCase());
  }
  saveToStorage(STORAGE_KEYS.DELETED_USERS, deletedUsers);

  if (target.role === 'manager') {
    const deletedMgrs = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_MANAGERS, []);
    if (!deletedMgrs.includes(target.id)) deletedMgrs.push(target.id);
    if (target.email && !deletedMgrs.includes(target.email.toLowerCase())) {
      deletedMgrs.push(target.email.toLowerCase());
    }
    saveToStorage(STORAGE_KEYS.DELETED_MANAGERS, deletedMgrs);
  }

  saveToStorage(STORAGE_KEYS.USERS, filteredUsers);

  // Audit log
  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: adminUser.role === 'manager' ? 'USER_DELETED_BY_MANAGER' : 'USER_DELETED_BY_ADMIN',
    targetType: 'user',
    targetId: target.id,
    targetName: target.name,
    reason: reason || 'Permanently removed.',
    details: `Deleted ${target.role} account: ${target.name} (${target.email}) by ${adminUser.name} (${adminUser.role})`,
  });

  notifyListeners();
  void deleteUserOnServer({
    userId: target.id,
    email: target.email,
    isManager: target.role === 'manager',
  });
  return { success: true };
}

// Add new publisher with server persistence for cross-browser Chrome sync
export async function registerPublisherWithServer(
  newUser: User,
  referralCode?: string
): Promise<{ success: boolean; user?: User; error?: string; code?: string }> {
  if (getPlatformSettings().maintenanceMode) {
    return {
      success: false,
      code: 'MAINTENANCE_MODE',
      error:
        'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন কেউ নতুন Register করতে পারবেন না। আমাদের সাথে থাকার জন্য ধন্যবাদ।',
    };
  }

  const deviceInfo = getOrCreateClientDeviceInfo();
  const localLock = isClientDeviceLocked(deviceInfo.deviceId, deviceInfo.hardwareHash);
  if (localLock) {
    return {
      success: false,
      code: 'DEVICE_LOCKED',
      error:
        'এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে। অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে নতুন অ্যাকাউন্ট তৈরি করা যাবে না।',
    };
  }

  const cleanEmail = newUser.email.trim().toLowerCase();
  const localExisting = getAllUsers().find((u) => u.email.toLowerCase() === cleanEmail);
  if (localExisting) {
    return {
      success: false,
      error: 'এই ইমেইল দিয়ে ইতিমধ্যেই একটি অ্যাকাউন্ট তৈরি করা আছে। অনুগ্রহ করে Member Login থেকে লগইন করুন।',
    };
  }

  let finalUser: User = {
    ...newUser,
    deviceId: newUser.deviceId || deviceInfo.deviceId,
    hardwareHash: newUser.hardwareHash || deviceInfo.hardwareHash,
    deviceLabel: newUser.deviceLabel || deviceInfo.deviceLabel,
    updatedAt: newUser.updatedAt || new Date().toISOString(),
  };

  lastLocalUserMutationAt = Date.now();
  inFlightUserUpserts.add(finalUser.id);
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: finalUser, referralCode, deviceInfo }),
      });
      const payload = await res.json().catch(() => null);
      if (res.status === 403 || res.status === 409) {
        return {
          success: false,
          code: payload?.code,
          error:
            payload?.error ||
            (res.status === 403
              ? 'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন রেজিস্ট্রেশন বন্ধ রয়েছে।'
              : 'এই ইমেইল দিয়ে ইতিমধ্যেই একটি অ্যাকাউন্ট তৈরি করা আছে। অনুগ্রহ করে Member Login থেকে লগইন করুন।'),
        };
      }
      if (res.ok && payload?.success && payload?.user) {
        finalUser = payload.user as User;
      }
      if (res.ok && payload?.device && payload.device.id) {
        upsertLocalDeviceRecord(payload.device as TrackedDevice);
      }
    } catch {
      // Fallback to local persistence if offline
    } finally {
      inFlightUserUpserts.delete(finalUser.id);
      inFlightUserUpserts.delete(newUser.id);
    }
  } else {
    inFlightUserUpserts.delete(finalUser.id);
  }

  const users = getAllUsers().filter(
    (u) => u.id !== finalUser.id && u.email.toLowerCase() !== cleanEmail
  );
  users.unshift(finalUser);
  saveToStorage(STORAGE_KEYS.USERS, users);

  upsertLocalDeviceRecord({
    id: finalUser.deviceId || deviceInfo.deviceId,
    hardwareHash: finalUser.hardwareHash || deviceInfo.hardwareHash,
    deviceLabel: finalUser.deviceLabel || deviceInfo.deviceLabel,
    lastIp: finalUser.registrationIp,
    userIds: [finalUser.id],
    userEmails: [cleanEmail],
    accountCount: 1,
    locked: false,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const mgrId = finalUser.assignedManagerId || finalUser.referredByManagerId;
  if (mgrId) {
    const managers = getAllManagers();
    const managerIndex = managers.findIndex((m) => m.userId === mgrId);
    if (managerIndex !== -1) {
      managers[managerIndex].assignedPublisherCount = users.filter(
        (u) =>
          u.role === 'publisher' &&
          (u.assignedManagerId === mgrId || u.referredByManagerId === mgrId)
      ).length;
      managers[managerIndex].updatedAt = new Date().toISOString();
      saveToStorage(STORAGE_KEYS.MANAGERS, managers);
    }
  }

  notifyListeners();
  return { success: true, user: finalUser };
}

// Add new publisher and update manager's publisher count
export function registerPublisher(newUser: User): void {
  const stampedUser: User = {
    ...newUser,
    updatedAt: newUser.updatedAt || new Date().toISOString(),
  };
  const users = getAllUsers().filter(
    (u) => u.id !== stampedUser.id && u.email.toLowerCase() !== stampedUser.email.toLowerCase()
  );
  users.unshift(stampedUser);
  saveToStorage(STORAGE_KEYS.USERS, users);

  if (stampedUser.assignedManagerId) {
    const managers = getAllManagers();
    const managerIndex = managers.findIndex((m) => m.userId === stampedUser.assignedManagerId);
    if (managerIndex !== -1) {
      managers[managerIndex].assignedPublisherCount = users.filter(
        (u) =>
          u.role === 'publisher' &&
          (u.assignedManagerId === stampedUser.assignedManagerId ||
            u.referredByManagerId === stampedUser.assignedManagerId)
      ).length;
      managers[managerIndex].updatedAt = new Date().toISOString();
      saveToStorage(STORAGE_KEYS.MANAGERS, managers);
    }
  }

  addAuditLog({
    adminId: 'system_auth',
    adminName: 'Registration Gateway',
    adminEmail: 'auth@clickdealer.cpa',
    action: 'PUBLISHER_REGISTERED',
    targetType: 'user',
    targetId: stampedUser.id,
    targetName: stampedUser.name,
    details: `New publisher application submitted. Status: ${stampedUser.status}. Assigned manager: ${stampedUser.assignedManagerId ? stampedUser.assignedManagerId : 'None (Admin Controlled)'}`,
  });

  notifyListeners();
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    void fetch('/api/users/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: stampedUser }),
    }).catch(() => {});
  }
}

export function adminCreateUser(
  userData: {
    name: string;
    email: string;
    password?: string;
    role: UserRole;
    status: UserStatus;
    country: string;
    phone?: string;
    telegram?: string;
    whatsapp?: string;
    website?: string;
    trafficSource?: string;
    verticals?: string[];
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    bio?: string;
    avatar?: string;
    initialBalance?: number;
    assignedManagerId?: string;
    referredByManagerId?: string;
    permissions?: ManagerPermissions;
  },
  adminUser: User
): { success: boolean; user?: User; error?: string } {
  lastLocalUserMutationAt = Date.now();
  const users = getAllUsers();
  const existing = users.find((u) => u.email.toLowerCase() === userData.email.toLowerCase());
  if (existing) {
    return { success: false, error: 'A user with this email address already exists.' };
  }

  const isCreatedByManager = adminUser.role === 'manager';
  const effectiveRole: UserRole = isCreatedByManager ? 'publisher' : userData.role;
  const effectiveAssignedManagerId = isCreatedByManager
    ? adminUser.id
    : effectiveRole === 'publisher'
      ? userData.assignedManagerId || undefined
      : undefined;
  const effectiveReferredManagerId = isCreatedByManager
    ? adminUser.id
    : effectiveRole === 'publisher'
      ? userData.referredByManagerId || userData.assignedManagerId || undefined
      : undefined;

  const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const initBal = Math.max(0, Number(userData.initialBalance || 0));
  const newAccountNumber = getNextUserAccountNumber();
  const now = new Date().toISOString();

  const newUser: User = {
    id: userId,
    accountNumber: newAccountNumber,
    name: userData.name,
    email: userData.email,
    password: userData.password,
    role: effectiveRole,
    status: userData.status,
    avatar:
      userData.avatar ||
      `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150`,
    country: userData.country || 'Bangladesh',
    city: userData.city,
    state: userData.state,
    address: userData.address,
    zipCode: userData.zipCode,
    phone: userData.phone,
    website: userData.website,
    trafficSource: userData.trafficSource || 'Facebook Ads / Native',
    verticals: userData.verticals,
    telegram: userData.telegram,
    whatsapp: userData.whatsapp,
    bio: userData.bio,
    assignedManagerId: effectiveAssignedManagerId,
    referredByManagerId: effectiveReferredManagerId,
    permissions: effectiveRole === 'manager' ? (userData.permissions || { ...DEFAULT_MANAGER_PERMISSIONS }) : undefined,
    balance: {
      total: initBal,
      paid: 0,
      available: initBal,
      pending: 0,
    },
    createdAt: now,
    updatedAt: now,
  };

  users.unshift(newUser);
  saveToStorage(STORAGE_KEYS.USERS, users);

  let createdMgr: ManagerProfile | undefined;

  if (newUser.role === 'manager') {
    const managers = getAllManagers();
    const existingCodes = new Set(managers.map((m) => m.referralCode.toUpperCase()));
    const cleanPrefix = (newUser.name || 'MGR').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'MGR';
    let defaultRefCode = `REF-${cleanPrefix}${Math.floor(100 + Math.random() * 900)}`;
    while (existingCodes.has(defaultRefCode.toUpperCase())) {
      defaultRefCode = `REF-${cleanPrefix}${Math.floor(1000 + Math.random() * 9000)}`;
    }
    newUser.referralCode = defaultRefCode;
    users[0] = newUser;
    saveToStorage(STORAGE_KEYS.USERS, users);

    const newMgr: ManagerProfile = {
      id: `mgr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: newUser.id,
      accountNumber: newAccountNumber,
      name: newUser.name,
      email: newUser.email,
      password: newUser.password,
      photo: newUser.avatar,
      telegram: newUser.telegram || '@manager',
      whatsapp: newUser.whatsapp || '+12025550199',
      phone: newUser.phone,
      country: newUser.country,
      city: newUser.city,
      state: newUser.state,
      address: newUser.address,
      zipCode: newUser.zipCode,
      bio: newUser.bio || 'Affiliate Account Manager',
      referralCode: defaultRefCode,
      referralUrl: `${getAppOrigin()}/?ref=${defaultRefCode}`,
      assignedPublisherCount: 0,
      status: newUser.status,
      totalTeamRevenue: 0,
      permissions: userData.permissions || { ...DEFAULT_MANAGER_PERMISSIONS },
      updatedAt: now,
    };
    managers.unshift(newMgr);
    saveToStorage(STORAGE_KEYS.MANAGERS, managers);
    createdMgr = newMgr;
  } else if (newUser.role === 'publisher' && effectiveAssignedManagerId) {
    const managers = getAllManagers();
    const mIdx = managers.findIndex(
      (m) => m.userId === effectiveAssignedManagerId || m.id === effectiveAssignedManagerId
    );
    if (mIdx !== -1) {
      managers[mIdx] = {
        ...managers[mIdx],
        assignedPublisherCount: users.filter(
          (u) =>
            u.role === 'publisher' &&
            (u.assignedManagerId === managers[mIdx].userId ||
              u.referredByManagerId === managers[mIdx].userId)
        ).length,
        updatedAt: now,
      };
      saveToStorage(STORAGE_KEYS.MANAGERS, managers);
      createdMgr = managers[mIdx];
    }
  }

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: isCreatedByManager ? 'USER_CREATED_BY_MANAGER' : 'USER_CREATED_BY_ADMIN',
    targetType: 'user',
    targetId: newUser.id,
    targetName: newUser.name,
    details: `${isCreatedByManager ? 'Manager' : 'Super Admin'} provisioned new account: ${newUser.name} (${newUser.role}, ${newUser.status})`,
  });

  notifyListeners();
  void upsertUserOnServer(newUser, createdMgr);
  return { success: true, user: newUser };
}

export function adminUpdateManager(
  managerId: string,
  updates: Partial<ManagerProfile>,
  adminUser: User,
  reason?: string
): { success: boolean; manager?: ManagerProfile; error?: string } {
  lastLocalUserMutationAt = Date.now();
  const managers = getAllManagers();
  const mIndex = managers.findIndex((m) => m.id === managerId || m.userId === managerId);
  if (mIndex === -1) {
    return { success: false, error: 'Manager profile not found.' };
  }

  const now = new Date().toISOString();
  const existing = managers[mIndex];
  const users = getAllUsers();
  const uIndex = users.findIndex(
    (u) => u.id === existing.userId || u.email.trim().toLowerCase() === existing.email.trim().toLowerCase()
  );

  const nextEmail = updates.email !== undefined ? updates.email.trim() : existing.email;
  if (!nextEmail || !nextEmail.includes('@')) {
    return { success: false, error: 'অনুগ্রহ করে একটি সঠিক জিমেইল ঠিকানা দিন।' };
  }
  const emailLower = nextEmail.toLowerCase();
  const mgrConflict = managers.find(
    (m) => m.id !== existing.id && m.userId !== existing.userId && (m.email || '').trim().toLowerCase() === emailLower
  );
  const userConflict = users.find(
    (u) => u.id !== existing.userId && u.email.trim().toLowerCase() === emailLower
  );
  if (mgrConflict || userConflict) {
    return { success: false, error: 'এই জিমেইলটি ইতিমধ্যেই অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।' };
  }

  const nextPassword =
    adminUser.role === 'super_admin' && typeof updates.password === 'string' && updates.password.trim()
      ? updates.password.trim()
      : existing.password || (uIndex !== -1 ? users[uIndex].password : undefined);

  const updatedManager: ManagerProfile = {
    ...existing,
    ...updates,
    email: nextEmail,
    password: nextPassword,
    permissions: updates.permissions ?? existing.permissions ?? { ...DEFAULT_MANAGER_PERMISSIONS },
    updatedAt: now,
  };

  managers[mIndex] = updatedManager;
  saveToStorage(STORAGE_KEYS.MANAGERS, managers);

  // Sync corresponding user in users list
  let syncedUser: User | undefined;
  if (uIndex !== -1) {
    users[uIndex] = {
      ...users[uIndex],
      name: updatedManager.name,
      email: updatedManager.email,
      password: nextPassword ?? users[uIndex].password,
      referralCode: updatedManager.referralCode || users[uIndex].referralCode,
      avatar: updatedManager.photo || users[uIndex].avatar,
      phone: updatedManager.phone ?? users[uIndex].phone,
      telegram: updatedManager.telegram ?? users[uIndex].telegram,
      whatsapp: updatedManager.whatsapp ?? users[uIndex].whatsapp,
      country: updatedManager.country ?? users[uIndex].country,
      city: updatedManager.city ?? users[uIndex].city,
      state: updatedManager.state ?? users[uIndex].state,
      address: updatedManager.address ?? users[uIndex].address,
      zipCode: updatedManager.zipCode ?? users[uIndex].zipCode,
      bio: updatedManager.bio ?? users[uIndex].bio,
      status: updatedManager.status ?? users[uIndex].status,
      permissions: updatedManager.permissions,
      updatedAt: now,
    };
    syncedUser = users[uIndex];
    saveToStorage(STORAGE_KEYS.USERS, users);
  }

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'MANAGER_EDITED_BY_ADMIN',
    targetType: 'user',
    targetId: updatedManager.id,
    targetName: updatedManager.name,
    reason: reason || 'Super Admin updated affiliate manager credentials & details.',
    details: `Updated manager profile: ${updatedManager.name} (${updatedManager.email})`,
  });

  notifyListeners();
  void upsertUserOnServer(syncedUser, updatedManager);
  return { success: true, manager: updatedManager };
}

export function deleteManagerProfile(
  managerId: string,
  adminUser: User,
  reason?: string
): { success: boolean; error?: string } {
  lastLocalUserMutationAt = Date.now();
  const managers = getAllManagers();
  const target = managers.find((m) => m.id === managerId || m.userId === managerId);
  if (!target) {
    return { success: false, error: 'Manager not found.' };
  }

  // Guard: Cannot delete if linked user is the active admin
  if (target.userId === adminUser.id) {
    return { success: false, error: 'Cannot delete active Super Admin account!' };
  }

  // Record permanently in deleted managers and users so they never resurrect
  const deletedMgrs = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_MANAGERS, []);
  if (!deletedMgrs.includes(target.id)) deletedMgrs.push(target.id);
  if (!deletedMgrs.includes(target.userId)) deletedMgrs.push(target.userId);
  if (target.email && !deletedMgrs.includes(target.email.toLowerCase())) {
    deletedMgrs.push(target.email.toLowerCase());
  }
  saveToStorage(STORAGE_KEYS.DELETED_MANAGERS, deletedMgrs);

  const deletedUsers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_USERS, []);
  if (!deletedUsers.includes(target.userId)) deletedUsers.push(target.userId);
  if (target.email && !deletedUsers.includes(target.email.toLowerCase())) {
    deletedUsers.push(target.email.toLowerCase());
  }
  saveToStorage(STORAGE_KEYS.DELETED_USERS, deletedUsers);

  // Remove from managers list
  const filteredManagers = managers.filter((m) => m.id !== target.id && m.userId !== target.userId);
  saveToStorage(STORAGE_KEYS.MANAGERS, filteredManagers);

  // Remove corresponding user from users list
  const users = getAllUsers();
  const filteredUsers = users.filter((u) => u.id !== target.userId && u.email !== target.email);

  // Unassign publishers
  filteredUsers.forEach((u) => {
    if (u.assignedManagerId === target.userId) {
      u.assignedManagerId = undefined;
    }
  });

  saveToStorage(STORAGE_KEYS.USERS, filteredUsers);

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'MANAGER_DELETED_BY_ADMIN',
    targetType: 'user',
    targetId: target.id,
    targetName: target.name,
    reason: reason || 'Permanently deleted by Super Admin.',
    details: `Deleted manager profile & account for: ${target.name} (${target.email}). Publishers unassigned.`,
  });

  notifyListeners();
  void deleteUserOnServer({
    userId: target.userId,
    email: target.email,
    isManager: true,
    managerId: target.id,
  });
  return { success: true };
}

export function getAllOffers(): Offer[] {
  const deletedIds = new Set(loadFromStorage<string[]>(STORAGE_KEYS.DELETED_OFFERS, []));
  let loaded = loadFromStorage<Offer[]>(STORAGE_KEYS.OFFERS, []);
  
  // Filter out any offers that were explicitly deleted
  let hasDeletedInLoaded = false;
  loaded = loaded.filter((o) => {
    if (deletedIds.has(o.id)) {
      hasDeletedInLoaded = true;
      return false;
    }
    return true;
  });

  // Ensure new fields (requiresApplication, conversionType, allowedDevices, restrictedTraffic, termsAndConditions) are set
  let hasRequiresAppChange = false;
  loaded.forEach((o) => {
    if (o.approvalMode === 'instant' && o.requiresApplication !== false) {
      o.requiresApplication = false;
      hasRequiresAppChange = true;
    } else if (typeof o.requiresApplication !== 'boolean') {
      o.requiresApplication = o.approvalMode !== 'instant';
      hasRequiresAppChange = true;
    }
    if (!o.conversionType) {
      if (o.conversionEvent?.includes('FTD') || o.conversionEvent?.includes('Deposit')) o.conversionType = 'CPA';
      else if (o.conversionEvent?.includes('Lead') || o.conversionEvent?.includes('Opt-In') || o.conversionEvent?.includes('KYC')) o.conversionType = 'CPL';
      else if (o.conversionEvent?.includes('Sale') || o.conversionEvent?.includes('Subscription') || o.conversionEvent?.includes('CPS')) o.conversionType = 'CPS';
      else if (o.conversionEvent?.includes('Install') || o.conversionEvent?.includes('CPI')) o.conversionType = 'CPI';
      else o.conversionType = 'CPA';
    }
    if (!o.allowedDevices || o.allowedDevices.length === 0) {
      o.allowedDevices = ['Windows', 'Android', 'iPhone', 'iPad', 'MacOS'];
    }
    if (!o.allowedTraffic || o.allowedTraffic.length === 0) {
      o.allowedTraffic = ['Facebook', 'Google', 'TikTok', 'Website'];
    }
    if (!o.restrictedTraffic) {
      o.restrictedTraffic = ['Adult Traffic', 'Bot / Proxy', 'Incent / Motivated', 'Fraud / Spam'];
    }
    if (!o.termsAndConditions) {
      o.termsAndConditions = '১. কোনো প্রকার বট, প্রক্সি বা ভিপিএন ট্রাফিক গ্রহণযোগ্য নয়।\n২. ফেক বা ফ্রড লিড পাওয়া গেলে পেমেন্ট বাতিল ও অ্যাকাউন্ট ব্যান হতে পারে।\n৩. শুধুমাত্র অনুমোদিত ট্রাফিক সোর্স থেকেই ট্রাফিক পাঠাতে হবে।';
    }
  });

  if (hasDeletedInLoaded || hasRequiresAppChange) {
    saveToStorage(STORAGE_KEYS.OFFERS, loaded);
  }
  return loaded;
}

let inFlightConfigSyncs = 0;
let lastLocalCatalogMutationAt = 0;

export function saveOffer(offer: Offer, adminUser: User): void {
  lastLocalCatalogMutationAt = Date.now();
  const sanitizedOffer: Offer = {
    ...offer,
    requiresApplication:
      offer.approvalMode === 'instant'
        ? false
        : typeof offer.requiresApplication === 'boolean'
          ? offer.requiresApplication
          : true,
    offerUrl: offer.offerUrl ? sanitizeExternalUrl(offer.offerUrl) : offer.offerUrl,
    updatedAt: new Date().toISOString(),
  };
  const deletedIds = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_OFFERS, []);
  if (deletedIds.includes(sanitizedOffer.id)) {
    saveToStorage(
      STORAGE_KEYS.DELETED_OFFERS,
      deletedIds.filter((id) => id !== sanitizedOffer.id)
    );
  }
  const offers = getAllOffers();
  const idx = offers.findIndex((o) => o.id === sanitizedOffer.id);
  if (idx !== -1) {
    offers[idx] = sanitizedOffer;
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'OFFER_UPDATED',
      targetType: 'offer',
      targetId: sanitizedOffer.id,
      targetName: sanitizedOffer.name,
      details: `Updated offer ${sanitizedOffer.offerCode} (${sanitizedOffer.name}) - Payout: $${sanitizedOffer.payout}`,
    });
  } else {
    offers.unshift(sanitizedOffer);
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'OFFER_CREATED',
      targetType: 'offer',
      targetId: sanitizedOffer.id,
      targetName: sanitizedOffer.name,
      details: `Created new offer ${sanitizedOffer.offerCode} (${sanitizedOffer.name}) - Payout: $${sanitizedOffer.payout}`,
    });
  }
  saveToStorage(STORAGE_KEYS.OFFERS, offers);
  notifyListeners();
  void syncConfigToServer();
}

export function deleteOffer(offerId: string, adminUser: User): void {
  lastLocalCatalogMutationAt = Date.now();
  // Record permanently in deleted offer IDs so it is never re-seeded
  const deletedIds = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_OFFERS, []);
  if (!deletedIds.includes(offerId)) {
    deletedIds.push(offerId);
    saveToStorage(STORAGE_KEYS.DELETED_OFFERS, deletedIds);
  }

  let offers = loadFromStorage<Offer[]>(STORAGE_KEYS.OFFERS, []);
  const target = offers.find((o) => o.id === offerId);
  offers = offers.filter((o) => o.id !== offerId);
  saveToStorage(STORAGE_KEYS.OFFERS, offers);

  // Also remove this offer from all users' approved/pending lists
  const users = getAllUsers();
  users.forEach((u) => {
    if (u.approvedOffers?.includes(offerId)) {
      u.approvedOffers = u.approvedOffers.filter((id) => id !== offerId);
    }
    if (u.pendingOffers?.find((r) => r.offerId === offerId)) {
      u.pendingOffers = u.pendingOffers.filter((r) => r.offerId !== offerId);
    }
  });
  saveToStorage(STORAGE_KEYS.USERS, users);

  if (target) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'OFFER_DELETED',
      targetType: 'offer',
      targetId: offerId,
      targetName: target.name,
      details: `Deleted offer ${target.offerCode} (${target.name})`,
    });
  }
  notifyListeners();
  void syncConfigToServer();
}

export function getAllClicks(): TrackingClick[] {
  return loadFromStorage(STORAGE_KEYS.CLICKS, INITIAL_CLICKS);
}

export function getAllConversions(): Conversion[] {
  return loadFromStorage(STORAGE_KEYS.CONVERSIONS, INITIAL_CONVERSIONS);
}

export function getPaymentRequests(): PaymentRequest[] {
  const loaded = loadFromStorage(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENT_REQUESTS);
  const defaultRate = getAdminCommissionRate();
  return loaded.map((req) => {
    if (typeof req.fee !== 'number' || (req.fee === 0 && req.amount > 0)) {
      const rate = req.adminCommissionRate ?? defaultRate;
      const fee = Number(((req.amount * rate) / 100).toFixed(2));
      const netAmount = Number((req.amount - fee).toFixed(2));
      return {
        ...req,
        fee,
        adminCommissionRate: rate,
        netAmount: req.netAmount ?? netAmount,
      };
    }
    return req;
  });
}

// ==================== SAVED PAYMENT METHODS & ADMIN/MANAGER APPROVAL ====================

let lastLocalSavedMethodMutationAt = 0;
let lastLocalPaymentMutationAt = 0;

async function syncSavedMethodToServer(method: SavedPaymentMethod): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    await fetch('/api/saved-methods/upsert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method }),
    });
  } catch {
    // Ignore transient network failures
  }
}

async function deleteSavedMethodOnServer(id: string): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    await fetch('/api/saved-methods/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  } catch {
    // Ignore transient network failures
  }
}

async function syncPaymentToServer(
  endpoint: '/api/payments/submit' | '/api/payments/update',
  body: Record<string, unknown>
): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    // Ignore transient network failures
  }
}

export function getSavedPaymentMethods(): SavedPaymentMethod[] {
  const deletedSet = new Set(loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SAVED_METHODS, []));
  const methods = loadFromStorage<SavedPaymentMethod[]>(
    STORAGE_KEYS.SAVED_PAYMENT_METHODS,
    INITIAL_SAVED_PAYMENT_METHODS
  );
  return methods.filter((m) => m && !deletedSet.has(m.id));
}

export function getSavedPaymentMethodsByUser(userId: string): SavedPaymentMethod[] {
  const methods = getSavedPaymentMethods();
  return methods.filter((m) => m.userId === userId);
}

export function addSavedPaymentMethod(params: {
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
}): { success: boolean; message: string; method?: SavedPaymentMethod } {
  lastLocalSavedMethodMutationAt = Date.now();
  const now = new Date().toISOString();
  const methods = getSavedPaymentMethods();
  const isSuperAdmin = params.userRole === 'super_admin';
  const owner = getAllUsers().find((u) => u.id === params.userId);
  const resolvedRole: UserRole = owner?.role || params.userRole;
  const ownerManagerId =
    resolvedRole === 'publisher'
      ? owner?.assignedManagerId || owner?.referredByManagerId || undefined
      : undefined;

  // If set as default, clear default from user's other methods
  if (params.isDefault) {
    methods.forEach((m) => {
      if (m.userId === params.userId) {
        m.isDefault = false;
        m.updatedAt = now;
      }
    });
  }

  // Super admin methods are auto-approved; manager-referred publishers require their Manager's approval;
  // Managers & Admin-referred/Direct publishers require Admin Approval.
  const initialStatus: SavedMethodStatus = isSuperAdmin ? 'approved' : 'pending';

  const newMethod: SavedPaymentMethod = {
    id: `spm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId: params.userId,
    userName: params.userName,
    userRole: resolvedRole,
    managerId: ownerManagerId,
    method: params.method,
    accountTitle: params.accountTitle || `${params.method} Account`,
    accountDetails: params.accountDetails,
    mobileAccountType: params.mobileAccountType,
    mobileNumber: params.mobileNumber,
    bankDetails: params.bankDetails,
    cryptoAddress: params.cryptoAddress,
    wireDetails: params.wireDetails,
    isDefault: params.isDefault || methods.filter((m) => m.userId === params.userId).length === 0,
    status: initialStatus,
    createdAt: now,
    updatedAt: now,
    reviewedAt: isSuperAdmin ? now : undefined,
    reviewedBy: isSuperAdmin ? 'System (Admin Self)' : undefined,
  };

  methods.unshift(newMethod);
  saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, methods);

  addAuditLog({
    adminId: params.userId,
    adminName: params.userName,
    adminEmail: owner?.email || '',
    action: isSuperAdmin ? 'PAYMENT_METHOD_ADDED' : 'PAYMENT_METHOD_SUBMITTED_FOR_APPROVAL',
    targetType: 'system',
    targetId: newMethod.id,
    targetName: `${params.userName} - ${params.method}`,
    details: `${params.userName} (${resolvedRole}) added ${params.method} payment method: ${newMethod.accountTitle} (${initialStatus})${ownerManagerId ? ` [Manager: ${ownerManagerId}]` : ''}.`,
  });

  notifyListeners();
  void syncSavedMethodToServer(newMethod);

  return {
    success: true,
    message: isSuperAdmin
      ? 'পেমেন্ট মেথডটি সফলভাবে সেভ করা হয়েছে!'
      : ownerManagerId
        ? 'পেমেন্ট মেথডটি সফলভাবে সেভ হয়েছে এবং আপনার ম্যানেজারের অনুমোদনের (Pending Manager Approval) জন্য জমা হয়েছে। আপনার ম্যানেজার চেক করে অনুমোদন দিলে আপনি এটি দিয়ে উইথড্র করতে পারবেন।'
        : 'পেমেন্ট মেথডটি সফলভাবে সেভ হয়েছে এবং অ্যাডমিনের অনুমোদনের (Pending Admin Approval) জন্য জমা হয়েছে। অ্যাডমিন চেক করে অনুমোদন দিলে আপনি এটি দিয়ে উইথড্র করতে পারবেন।',
    method: newMethod,
  };
}

export function updateSavedPaymentMethod(
  id: string,
  updates: Partial<SavedPaymentMethod>,
  currentUser: User
): { success: boolean; message: string } {
  const methods = getSavedPaymentMethods();
  const idx = methods.findIndex((m) => m.id === id);
  if (idx === -1) {
    return { success: false, message: 'পেমেন্ট মেথডটি খুঁজে পাওয়া যায়নি।' };
  }

  const existing = methods[idx];
  const owner = getAllUsers().find((u) => u.id === existing.userId);
  const methodManagerId =
    existing.managerId ||
    (owner?.role === 'publisher' ? owner.assignedManagerId || owner.referredByManagerId : undefined);
  const isSuperAdmin = currentUser.role === 'super_admin' && !methodManagerId;
  const isReferringManager =
    currentUser.role === 'manager' &&
    existing.userId !== currentUser.id &&
    methodManagerId === currentUser.id;
  const isAuthorizedReviewer = isSuperAdmin || isReferringManager;

  if (!isAuthorizedReviewer && existing.userId !== currentUser.id) {
    return { success: false, message: 'অননুমোদিত অ্যাক্সেস।' };
  }

  lastLocalSavedMethodMutationAt = Date.now();
  const now = new Date().toISOString();

  const isDetailsChanged =
    updates.accountDetails !== undefined ||
    updates.mobileNumber !== undefined ||
    updates.bankDetails !== undefined ||
    updates.cryptoAddress !== undefined;

  const nextStatus: SavedMethodStatus = isAuthorizedReviewer
    ? (updates.status || existing.status)
    : isDetailsChanged
    ? 'pending'
    : existing.status;

  if (updates.isDefault) {
    methods.forEach((m) => {
      if (m.userId === existing.userId) {
        m.isDefault = false;
        m.updatedAt = now;
      }
    });
  }

  methods[idx] = {
    ...existing,
    ...updates,
    managerId: methodManagerId,
    status: nextStatus,
    updatedAt: now,
  };

  saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, methods);
  notifyListeners();
  void syncSavedMethodToServer(methods[idx]);

  return {
    success: true,
    message:
      isDetailsChanged && !isAuthorizedReviewer
        ? methodManagerId
          ? 'পেমেন্ট মেথড আপডেট হয়েছে এবং পুনরায় আপনার ম্যানেজারের অনুমোদনের জন্য জমা হয়েছে।'
          : 'পেমেন্ট মেথড আপডেট হয়েছে এবং পুনরায় অ্যাডমিন অনুমোদনের জন্য জমা হয়েছে।'
        : 'পেমেন্ট মেথড সফলভাবে আপডেট হয়েছে।',
  };
}

export function deleteSavedPaymentMethod(
  id: string,
  userId: string,
  isSuperAdmin: boolean
): { success: boolean; message: string } {
  let methods = getSavedPaymentMethods();
  const target = methods.find((m) => m.id === id);
  if (!target) {
    return { success: false, message: 'পেমেন্ট মেথড পাওয়া যায়নি।' };
  }

  const owner = getAllUsers().find((u) => u.id === target.userId);
  const methodManagerId =
    target.managerId ||
    (owner?.role === 'publisher' ? owner.assignedManagerId || owner.referredByManagerId : undefined);
  const isReferringManager = target.userId !== userId && methodManagerId === userId;
  const isAuthorizedAdmin = isSuperAdmin && !methodManagerId;

  if (!isAuthorizedAdmin && !isReferringManager && target.userId !== userId) {
    return { success: false, message: 'অননুমোদিত অ্যাক্সেস।' };
  }

  lastLocalSavedMethodMutationAt = Date.now();
  const deleted = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SAVED_METHODS, []);
  if (!deleted.includes(id)) {
    deleted.push(id);
    saveToStorage(STORAGE_KEYS.DELETED_SAVED_METHODS, deleted);
  }

  methods = methods.filter((m) => m.id !== id);
  saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, methods);
  notifyListeners();
  void deleteSavedMethodOnServer(id);

  return { success: true, message: 'পেমেন্ট মেথডটি সফলভাবে মুছে ফেলা হয়েছে।' };
}

export function setDefaultSavedPaymentMethod(
  id: string,
  userId: string
): { success: boolean; message: string } {
  const methods = getSavedPaymentMethods();
  const target = methods.find((m) => m.id === id);
  if (!target || target.userId !== userId) {
    return { success: false, message: 'পেমেন্ট মেথড পাওয়া যায়নি।' };
  }

  lastLocalSavedMethodMutationAt = Date.now();
  const now = new Date().toISOString();
  methods.forEach((m) => {
    if (m.userId === userId) {
      m.isDefault = m.id === id;
      m.updatedAt = now;
    }
  });

  saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, methods);
  notifyListeners();
  void syncSavedMethodToServer(target);
  return { success: true, message: 'ডিফল্ট পেমেন্ট মেথড হিসেবে সেট করা হয়েছে।' };
}

export function approveSavedPaymentMethod(
  id: string,
  adminUser: User,
  note?: string
): { success: boolean; message: string } {
  const methods = getSavedPaymentMethods();
  const method = methods.find((m) => m.id === id);
  if (!method) {
    return { success: false, message: 'পেমেন্ট মেথড পাওয়া যায়নি।' };
  }

  const owner = getAllUsers().find((u) => u.id === method.userId);
  const methodManagerId =
    method.managerId ||
    (owner?.role === 'publisher' ? owner.assignedManagerId || owner.referredByManagerId : undefined);

  if (adminUser.role === 'manager') {
    if (method.userId === adminUser.id || methodManagerId !== adminUser.id) {
      return {
        success: false,
        message: 'আপনি শুধুমাত্র আপনার রেফার করা ইউজারদের পেমেন্ট মেথড অনুমোদন করতে পারবেন।',
      };
    }
  } else if (adminUser.role === 'super_admin') {
    if (methodManagerId) {
      return {
        success: false,
        message: 'ম্যানেজার রেফারকৃত ইউজারদের পেমেন্ট মেথড শুধুমাত্র সংশ্লিষ্ট ম্যানেজার অনুমোদন করবেন।',
      };
    }
  } else {
    return { success: false, message: 'অননুমোদিত অ্যাক্সেস।' };
  }

  lastLocalSavedMethodMutationAt = Date.now();
  const now = new Date().toISOString();
  method.managerId = methodManagerId;
  method.status = 'approved';
  method.reviewedAt = now;
  method.reviewedBy = adminUser.name;
  method.adminNote =
    note ||
    (adminUser.role === 'manager'
      ? 'Manager verified account details and approved.'
      : 'Admin verified account details and approved.');
  method.rejectionReason = undefined;
  method.updatedAt = now;

  saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, methods);

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'PAYMENT_METHOD_APPROVED',
    targetType: 'system',
    targetId: method.id,
    targetName: `${method.userName} - ${method.method}`,
    details: `${adminUser.role === 'manager' ? 'Manager' : 'Admin'} ${adminUser.name} approved ${method.method} payment method for ${method.userName} (${method.userRole}).`,
  });

  notifyListeners();
  void syncSavedMethodToServer(method);
  return {
    success: true,
    message: `${method.userName}-এর ${method.method} পেমেন্ট মেথডটি সফলভাবে অনুমোদন (Approved) করা হয়েছে!`,
  };
}

export function rejectSavedPaymentMethod(
  id: string,
  adminUser: User,
  reason: string
): { success: boolean; message: string } {
  const methods = getSavedPaymentMethods();
  const method = methods.find((m) => m.id === id);
  if (!method) {
    return { success: false, message: 'পেমেন্ট মেথড পাওয়া যায়নি।' };
  }

  const owner = getAllUsers().find((u) => u.id === method.userId);
  const methodManagerId =
    method.managerId ||
    (owner?.role === 'publisher' ? owner.assignedManagerId || owner.referredByManagerId : undefined);

  if (adminUser.role === 'manager') {
    if (method.userId === adminUser.id || methodManagerId !== adminUser.id) {
      return {
        success: false,
        message: 'আপনি শুধুমাত্র আপনার রেফার করা ইউজারদের পেমেন্ট মেথড বাতিল করতে পারবেন।',
      };
    }
  } else if (adminUser.role === 'super_admin') {
    if (methodManagerId) {
      return {
        success: false,
        message: 'ম্যানেজার রেফারকৃত ইউজারদের পেমেন্ট মেথড শুধুমাত্র সংশ্লিষ্ট ম্যানেজার অনুমোদন/বাতিল করবেন।',
      };
    }
  } else {
    return { success: false, message: 'অননুমোদিত অ্যাক্সেস।' };
  }

  lastLocalSavedMethodMutationAt = Date.now();
  const now = new Date().toISOString();
  method.managerId = methodManagerId;
  method.status = 'rejected';
  method.reviewedAt = now;
  method.reviewedBy = adminUser.name;
  method.rejectionReason = reason;
  method.updatedAt = now;

  saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, methods);

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'PAYMENT_METHOD_REJECTED',
    targetType: 'system',
    targetId: method.id,
    targetName: `${method.userName} - ${method.method}`,
    reason: reason,
    details: `${adminUser.role === 'manager' ? 'Manager' : 'Admin'} ${adminUser.name} rejected ${method.method} payment method for ${method.userName}. Reason: ${reason}`,
  });

  notifyListeners();
  void syncSavedMethodToServer(method);
  return {
    success: true,
    message: `${method.userName}-এর ${method.method} পেমেন্ট মেথডটি বাতিল (Rejected) করা হয়েছে।`,
  };
}

export function getFinancialLedger(): FinancialLedgerEntry[] {
  return loadFromStorage(STORAGE_KEYS.LEDGER, INITIAL_LEDGER);
}

export function getConversations(): Conversation[] {
  return loadFromStorage(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
}

export function getMessages(conversationId?: string): LiveChatMessage[] {
  const msgs = loadFromStorage<LiveChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
  if (!conversationId) return msgs;
  return msgs.filter((m) => m.conversationId === conversationId);
}

export function getAllAuditLogs(): AuditLog[] {
  return loadFromStorage(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
}

export function addAuditLog(entry: Omit<AuditLog, 'id' | 'timestamp'>): void {
  const logs = getAllAuditLogs();
  const newLog: AuditLog = {
    ...entry,
    id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  logs.unshift(newLog);
  saveToStorage(STORAGE_KEYS.AUDIT_LOGS, logs.slice(0, 500)); // retain last 500
}

// Click generation & tracking
export function getAppOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
    const origin = window.location.origin;
    if (/^https?:\/\//i.test(origin)) {
      return origin;
    }
  }
  return 'https://ais-pre-4ud4o7hqpyznsyncvaifpj-890834148732.asia-east1.run.app';
}

export function sanitizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  let normalized = trimmed;
  if (normalized.startsWith('//')) {
    normalized = `https:${normalized}`;
  } else if (!/^(https?:\/\/|data:|mailto:|tel:|\/)/i.test(normalized)) {
    normalized = `https://${normalized}`;
  }
  return normalized.replace(
    /([0-9A-Za-z_])((?:sub1|sub2|sub3|sid|sid2|s1|s2|click_id|clickid|aff_sub|aff_sub2)=)/gi,
    '$1&$2'
  );
}

export function recordClick(params: {
  offerId: string;
  publisherId: string;
  sub1?: string;
  sub2?: string;
  ip?: string;
  country?: string;
  device?: string;
  trafficSource?: string;
}): { clickId: string; trackingUrl: string } {
  const offers = getAllOffers();
  const smartlinks = getAllSmartlinks();
  const users = getAllUsers();
  const offer = offers.find((o) => o.id === params.offerId || o.offerCode === params.offerId);
  const smartlink = smartlinks.find((s) => s.id === params.offerId || s.smartlinkCode === params.offerId);
  const publisher = users.find((u) => u.id === params.publisherId);

  const clickId = `clk_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
  const now = new Date().toISOString();

  const resolvedName = offer?.name || (smartlink ? `${smartlink.name} (${smartlink.smartlinkCode})` : 'Offer');

  const newClick: TrackingClick = {
    id: `clk_item_${Date.now()}`,
    clickId,
    offerId: params.offerId,
    offerName: resolvedName,
    publisherId: params.publisherId,
    publisherName: publisher?.name || 'Publisher',
    managerId: publisher?.assignedManagerId || publisher?.referredByManagerId,
    ip: params.ip || '103.205.132.89',
    country: params.country || 'US',
    device: params.device || 'Mobile / Android',
    trafficSource: params.trafficSource || (smartlink ? 'Smartlink Dynamic Router' : 'Direct Link'),
    sub1: params.sub1,
    sub2: params.sub2,
    timestamp: now,
    isUnique: true,
    converted: false,
  };

  const clicks = getAllClicks();
  clicks.unshift(newClick);
  saveToStorage(STORAGE_KEYS.CLICKS, clicks);

  // Update offer counters
  if (offer) {
    offer.hits += 1;
    offer.clicks += 1;
    offer.uniqueClicks += 1;
    offer.epc = offer.clicks > 0 ? Number((offer.revenue / offer.clicks).toFixed(2)) : 0;
    saveToStorage(STORAGE_KEYS.OFFERS, offers);
  }

  // Update smartlink counters
  if (smartlink) {
    smartlink.totalClicks = (smartlink.totalClicks || 0) + 1;
    saveToStorage(STORAGE_KEYS.SMARTLINKS, smartlinks);
  }

  notifyListeners();

  const origin = getAppOrigin();
  const trackingUrl = smartlink
    ? `${origin}/go/${smartlink.smartlinkCode}?aff=${params.publisherId}&click_id=${clickId}`
    : `${origin}/click?offer_id=${params.offerId}&pub_id=${params.publisherId}&click_id=${clickId}`;

  return {
    clickId,
    trackingUrl,
  };
}

// Postback processing with duplicate prevention (idempotency) and per-offer approval mode
export function processPostback(params: {
  clickId: string;
  payout?: number;
  txid?: string;
  note?: string;
}): { success: boolean; message: string; conversion?: Conversion } {
  const clicks = getAllClicks();
  const conversions = getAllConversions();
  const offers = getAllOffers();
  const users = getAllUsers();

  const click = clicks.find((c) => c.clickId === params.clickId);
  if (!click) {
    return { success: false, message: `Error: Click ID '${params.clickId}' not found in tracking records.` };
  }

  // Idempotency check: prevent duplicate conversion on same click
  const existing = conversions.find((cnv) => cnv.clickId === params.clickId);
  if (existing) {
    return {
      success: false,
      message: `Duplicate postback detected! Click ID '${params.clickId}' already converted with Status: ${existing.status.toUpperCase()} (TXID: ${existing.txid}).`,
      conversion: existing,
    };
  }

  const offer = offers.find((o) => o.id === click.offerId);
  const publisher = users.find((u) => u.id === click.publisherId);
  const finalPayout = params.payout ?? offer?.payout ?? 10.0;
  const txid = params.txid || `TXN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  // Determine initial status based on offer approval mode
  const approvalMode = offer?.approvalMode || 'instant';
  let initialStatus: Conversion['status'] = 'approved';
  let isAutoApproved = false;

  if (approvalMode === 'instant') {
    initialStatus = 'approved';
    isAutoApproved = true;
  } else if (approvalMode === 'manual') {
    initialStatus = 'pending';
  } else if (approvalMode === 'auto_period') {
    initialStatus = 'pending';
  }

  const newConversion: Conversion = {
    id: `cnv_${Date.now()}`,
    clickId: click.clickId,
    offerId: click.offerId,
    offerName: click.offerName,
    publisherId: click.publisherId,
    publisherName: click.publisherName,
    managerId: click.managerId,
    payout: finalPayout,
    currency: offer?.currency || 'USD',
    status: initialStatus,
    txid,
    country: click.country,
    ip: click.ip,
    device: click.device,
    trafficSource: click.trafficSource,
    sub1: click.sub1,
    timestamp: new Date().toISOString(),
    approvedAt: initialStatus === 'approved' ? new Date().toISOString() : undefined,
    isAutoApproved,
    reviewReason: initialStatus === 'pending' ? (params.note || `Awaiting review per offer mode (${approvalMode})`) : undefined,
  };

  conversions.unshift(newConversion);
  saveToStorage(STORAGE_KEYS.CONVERSIONS, conversions);

  // Mark click as converted
  click.converted = true;
  saveToStorage(STORAGE_KEYS.CLICKS, clicks);

  // Update offer stats
  if (offer) {
    offer.conversions += 1;
    if (initialStatus === 'approved') {
      offer.revenue += finalPayout;
    }
    offer.cr = Number(((offer.conversions / Math.max(offer.clicks, 1)) * 100).toFixed(2));
    offer.epc = Number((offer.revenue / Math.max(offer.clicks, 1)).toFixed(2));
    saveToStorage(STORAGE_KEYS.OFFERS, offers);
  }

  // Update publisher balance
  if (publisher) {
    if (initialStatus === 'approved') {
      publisher.balance.total += finalPayout;
      publisher.balance.available += finalPayout;

      // Add to financial ledger
      const ledger = getFinancialLedger();
      ledger.unshift({
        id: `led_cnv_${Date.now()}`,
        publisherId: publisher.id,
        publisherName: publisher.name,
        type: 'credit_conversion',
        amount: finalPayout,
        balanceAfter: publisher.balance.available,
        referenceId: newConversion.id,
        description: `Approved conversion on ${offer?.name || 'Offer'} (TXID: ${txid})`,
        timestamp: new Date().toISOString(),
        performedBy: 'Postback Gateway (Auto)',
      });
      saveToStorage(STORAGE_KEYS.LEDGER, ledger);
    } else {
      publisher.balance.pending += finalPayout;
    }
    saveToStorage(STORAGE_KEYS.USERS, users);
  }

  notifyListeners();

  return {
    success: true,
    message: `Conversion successfully registered! Status: ${initialStatus.toUpperCase()} (Payout: $${finalPayout.toFixed(2)} USD).`,
    conversion: newConversion,
  };
}

// Conversion review approval / rejection / pending review
export function updateConversionStatus(
  conversionId: string,
  newStatus: 'approved' | 'rejected' | 'reversed' | 'pending',
  adminUser: User,
  reason: string
): void {
  const conversions = getAllConversions();
  const conversion = conversions.find((c) => c.id === conversionId);
  if (!conversion) return;

  const users = getAllUsers();
  const publisher = users.find((u) => u.id === conversion.publisherId);

  // Enforce strict role & referral-ownership access control:
  // - Super Admin controls all conversions (including Admin-referred / unassigned users)
  // - Manager can ONLY approve/reject/pending conversions of publishers referred by / assigned to THAT manager
  // - Publishers cannot review conversions
  if (adminUser.role === 'publisher') {
    return;
  }
  if (adminUser.role === 'manager') {
    const isManagerTeamPublisher = Boolean(
      publisher &&
        publisher.role === 'publisher' &&
        publisher.id !== adminUser.id &&
        (publisher.assignedManagerId === adminUser.id ||
          publisher.referredByManagerId === adminUser.id)
    );
    if (!isManagerTeamPublisher) {
      return;
    }
  }

  const previousStatus = conversion.status;
  if (previousStatus === newStatus) return;

  conversion.status = newStatus;
  conversion.reviewReason = reason;
  if (newStatus === 'approved') {
    conversion.approvedAt = new Date().toISOString();
  } else if (newStatus === 'pending') {
    conversion.approvedAt = undefined;
  }
  saveToStorage(STORAGE_KEYS.CONVERSIONS, conversions);

  // Update balances & ledger
  const offers = getAllOffers();
  const offer = offers.find((o) => o.id === conversion.offerId);
  const reviewerLabel =
    adminUser.role === 'manager' ? `Manager (${adminUser.name})` : 'Admin';

  if (publisher) {
    // 1. Transitioning to APPROVED
    if (newStatus === 'approved') {
      if (previousStatus === 'pending') {
        publisher.balance.pending = Math.max(0, publisher.balance.pending - conversion.payout);
      }
      publisher.balance.total += conversion.payout;
      publisher.balance.available += conversion.payout;
      if (offer) offer.revenue += conversion.payout;

      const ledger = getFinancialLedger();
      ledger.unshift({
        id: `led_appr_${Date.now()}`,
        publisherId: publisher.id,
        publisherName: publisher.name,
        type: 'credit_conversion',
        amount: conversion.payout,
        balanceAfter: publisher.balance.available,
        referenceId: conversion.id,
        description: `Manual approval by ${reviewerLabel}: ${conversion.offerName}`,
        timestamp: new Date().toISOString(),
        adminReason: reason,
        performedBy: adminUser.name,
      });
      saveToStorage(STORAGE_KEYS.LEDGER, ledger);
    }
    // 2. Transitioning to PENDING (Pending Review)
    else if (newStatus === 'pending') {
      if (previousStatus === 'approved') {
        publisher.balance.total = Math.max(0, publisher.balance.total - conversion.payout);
        publisher.balance.available = Math.max(0, publisher.balance.available - conversion.payout);
        if (offer) offer.revenue = Math.max(0, offer.revenue - conversion.payout);

        const ledger = getFinancialLedger();
        ledger.unshift({
          id: `led_pen_${Date.now()}`,
          publisherId: publisher.id,
          publisherName: publisher.name,
          type: 'balance_adjustment',
          amount: -conversion.payout,
          balanceAfter: publisher.balance.available,
          referenceId: conversion.id,
          description: `Conversion moved from Approved to Pending Review: ${reason}`,
          timestamp: new Date().toISOString(),
          adminReason: reason,
          performedBy: adminUser.name,
        });
        saveToStorage(STORAGE_KEYS.LEDGER, ledger);
      }
      publisher.balance.pending += conversion.payout;
    }
    // 3. Transitioning to REJECTED
    else if (newStatus === 'rejected') {
      if (previousStatus === 'pending') {
        publisher.balance.pending = Math.max(0, publisher.balance.pending - conversion.payout);
      } else if (previousStatus === 'approved') {
        publisher.balance.total = Math.max(0, publisher.balance.total - conversion.payout);
        publisher.balance.available = Math.max(0, publisher.balance.available - conversion.payout);
        if (offer) offer.revenue = Math.max(0, offer.revenue - conversion.payout);

        const ledger = getFinancialLedger();
        ledger.unshift({
          id: `led_rej_${Date.now()}`,
          publisherId: publisher.id,
          publisherName: publisher.name,
          type: 'balance_adjustment',
          amount: -conversion.payout,
          balanceAfter: publisher.balance.available,
          referenceId: conversion.id,
          description: `Conversion rejected by Admin: ${reason}`,
          timestamp: new Date().toISOString(),
          adminReason: reason,
          performedBy: adminUser.name,
        });
        saveToStorage(STORAGE_KEYS.LEDGER, ledger);
      }
    }
    // 4. Transitioning to REVERSED (Chargeback)
    else if (newStatus === 'reversed') {
      if (previousStatus === 'approved') {
        publisher.balance.total = Math.max(0, publisher.balance.total - conversion.payout);
        publisher.balance.available = Math.max(0, publisher.balance.available - conversion.payout);
        if (offer) offer.revenue = Math.max(0, offer.revenue - conversion.payout);

        const ledger = getFinancialLedger();
        ledger.unshift({
          id: `led_rev_${Date.now()}`,
          publisherId: publisher.id,
          publisherName: publisher.name,
          type: 'balance_adjustment',
          amount: -conversion.payout,
          balanceAfter: publisher.balance.available,
          referenceId: conversion.id,
          description: `Reversal of conversion ${conversion.id}: ${reason}`,
          timestamp: new Date().toISOString(),
          adminReason: reason,
          performedBy: adminUser.name,
        });
        saveToStorage(STORAGE_KEYS.LEDGER, ledger);
      }
    }

    publisher.updatedAt = new Date().toISOString();
    saveToStorage(STORAGE_KEYS.USERS, users);
    if (offer) saveToStorage(STORAGE_KEYS.OFFERS, offers);
    void upsertUserOnServer(publisher);
  }

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: `CONVERSION_${newStatus.toUpperCase()}`,
    targetType: 'conversion',
    targetId: conversion.id,
    targetName: conversion.offerName,
    reason: reason,
    details: `Status changed from ${previousStatus} to ${newStatus}. Payout: $${conversion.payout}`,
  });

  notifyListeners();
}

// Payment request workflow with strict available balance reservation & admin commission deduction
export function createPaymentRequest(params: {
  publisherId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  accountDetails: string;
  bankDetails?: BankAccountDetails;
  saveMethodForFuture?: boolean;
  savedAccountTitle?: string;
  mobileAccountType?: 'Personal' | 'Merchant' | 'Agent';
  mobileNumber?: string;
  cryptoAddress?: string;
  wireDetails?: string;
}): { success: boolean; message: string; request?: PaymentRequest } {
  const users = getAllUsers();
  const settings = getPlatformSettings();
  const user = users.find((u) => u.id === params.publisherId);

  if (!user) {
    return { success: false, message: 'User account not found.' };
  }

  if (params.amount < settings.minWithdrawalUSD) {
    return {
      success: false,
      message: `Minimum withdrawal amount is $${settings.minWithdrawalUSD.toFixed(2)} USD.`,
    };
  }

  if (user.balance.available < params.amount) {
    return {
      success: false,
      message: `পর্যাপ্ত ব্যালেন্স নেই! আপনার অ্যাকাউন্টে আছে $${user.balance.available.toFixed(2)} USD, কিন্তু রিকোয়েস্ট করেছেন $${params.amount.toFixed(2)} USD। (Insufficient available balance!)`,
    };
  }

  // Calculate Admin Commission (0% for admin self-withdrawal, default 5% for publishers/managers)
  const isAdmin = user.role === 'super_admin';
  const commissionRate = isAdmin ? 0 : getAdminCommissionRate();
  const fee = isAdmin ? 0 : Number(((params.amount * commissionRate) / 100).toFixed(2));
  const netAmount = Number((params.amount - fee).toFixed(2));
  const bdtExchangeRate = settings.bdtExchangeRate || 122.5;
  const bdtAmount = Number((netAmount * bdtExchangeRate).toFixed(2));

  lastLocalPaymentMutationAt = Date.now();
  lastLocalUserMutationAt = Date.now();
  const now = new Date().toISOString();

  // Reserve the balance immediately from user's OWN account
  user.balance.available = Number((user.balance.available - params.amount).toFixed(2));
  user.updatedAt = now;
  saveToStorage(STORAGE_KEYS.USERS, users);
  void upsertUserOnServer(user);

  const payments = getPaymentRequests();
  const newReq: PaymentRequest = {
    id: `pay_req_${Date.now()}`,
    publisherId: user.id,
    publisherName: user.name,
    userRole: user.role === 'super_admin' ? 'super_admin' : user.role === 'manager' ? 'manager' : 'publisher',
    amount: params.amount,
    currency: 'USD',
    paymentMethod: params.paymentMethod,
    accountDetails: params.accountDetails,
    bankDetails: params.bankDetails,
    bdtAmount,
    bdtExchangeRate,
    status: 'pending',
    requestedAt: now,
    updatedAt: now,
    fee,
    adminCommissionRate: commissionRate,
    netAmount,
  };
  payments.unshift(newReq);
  saveToStorage(STORAGE_KEYS.PAYMENTS, payments);

  // Financial ledger entry for reserved balance
  const ledger = getFinancialLedger();
  const ledgerEntry: FinancialLedgerEntry = {
    id: `led_req_${Date.now()}`,
    publisherId: user.id,
    publisherName: user.name,
    type: 'reserve_withdrawal',
    amount: -params.amount,
    balanceAfter: user.balance.available,
    referenceId: newReq.id,
    description: `Reserved for ${params.paymentMethod} withdrawal (${params.accountDetails}) • Net: $${netAmount.toFixed(2)} USD (≈ ৳${bdtAmount.toLocaleString()} BDT)`,
    timestamp: now,
    performedBy: user.name,
  };
  ledger.unshift(ledgerEntry);
  saveToStorage(STORAGE_KEYS.LEDGER, ledger);

  // Optional: Auto-save payment method for future withdrawals
  if (params.saveMethodForFuture) {
    const userSaved = getSavedPaymentMethodsByUser(user.id);
    const alreadySaved = userSaved.some(
      (m) => m.method === params.paymentMethod && m.accountDetails === params.accountDetails
    );
    if (!alreadySaved) {
      addSavedPaymentMethod({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        method: params.paymentMethod,
        accountTitle: params.savedAccountTitle || `${params.paymentMethod} Account`,
        accountDetails: params.accountDetails,
        mobileAccountType: params.mobileAccountType,
        mobileNumber: params.mobileNumber,
        bankDetails: params.bankDetails,
        cryptoAddress: params.cryptoAddress,
        wireDetails: params.wireDetails,
        isDefault: userSaved.length === 0,
      });
    }
  }

  notifyListeners();
  void syncPaymentToServer('/api/payments/submit', {
    payment: newReq,
    ledgerEntry,
    updatedUser: user,
  });

  return {
    success: true,
    message: `Withdrawal request for $${params.amount.toFixed(2)} USD (≈ ৳${bdtAmount.toLocaleString()} BDT) submitted! Admin commission (${commissionRate}%: $${fee.toFixed(2)}) reserved.`,
    request: newReq,
  };
}

export interface AdminCommissionStats {
  commissionRate: number;
  totalEarnedCommission: number;
  pendingCommission: number;
  totalGrossWithdrawals: number;
  totalNetPaidOut: number;
  paidWithdrawalsCount: number;
  pendingWithdrawalsCount: number;
}

export function getAdminCommissionStats(): AdminCommissionStats {
  const rate = getAdminCommissionRate();
  const payments = getPaymentRequests();

  const paidPayments = payments.filter((p) => p.status === 'paid');
  const pendingPayments = payments.filter((p) => p.status === 'pending' || p.status === 'approved');

  const totalEarnedCommission = paidPayments.reduce((sum, p) => sum + (p.fee || 0), 0);
  const pendingCommission = pendingPayments.reduce((sum, p) => sum + (p.fee || 0), 0);
  const totalGrossWithdrawals = paidPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalNetPaidOut = paidPayments.reduce(
    (sum, p) => sum + (p.netAmount ?? (p.amount - (p.fee || 0))),
    0
  );

  return {
    commissionRate: rate,
    totalEarnedCommission: Number(totalEarnedCommission.toFixed(2)),
    pendingCommission: Number(pendingCommission.toFixed(2)),
    totalGrossWithdrawals: Number(totalGrossWithdrawals.toFixed(2)),
    totalNetPaidOut: Number(totalNetPaidOut.toFixed(2)),
    paidWithdrawalsCount: paidPayments.length,
    pendingWithdrawalsCount: pendingPayments.length,
  };
}

export function markPaymentPaid(
  paymentId: string,
  trxId: string,
  adminUser: User,
  note?: string,
  channel?: string,
  exchangeRate?: number
): void {
  lastLocalPaymentMutationAt = Date.now();
  lastLocalUserMutationAt = Date.now();
  const payments = getPaymentRequests();
  const req = payments.find((p) => p.id === paymentId);
  if (!req) return;

  const settings = getPlatformSettings();
  const bdtRate = exchangeRate || req.bdtExchangeRate || settings.bdtExchangeRate || 122.5;
  const netUSD = req.netAmount ?? (req.amount - (req.fee || 0));
  const bdtAmount = Number((netUSD * bdtRate).toFixed(2));
  const finalGateway = (channel as PaymentMethod) || req.paymentMethod;
  const now = new Date().toISOString();

  req.status = 'paid';
  req.trxId = trxId;
  req.processedAt = now;
  req.updatedAt = now;
  req.adminNote = note;
  req.disbursedBy = adminUser.name;
  req.bdtExchangeRate = bdtRate;
  req.bdtAmount = bdtAmount;
  req.paymentMethod = finalGateway;
  saveToStorage(STORAGE_KEYS.PAYMENTS, payments);

  const users = getAllUsers();
  const publisher = users.find((u) => u.id === req.publisherId);
  let adminUserObj: User | undefined;
  let paidLedgerEntry: FinancialLedgerEntry | undefined;
  if (publisher) {
    publisher.balance.paid = Number((publisher.balance.paid + req.amount).toFixed(2));
    publisher.updatedAt = now;

    // Credit admin commission profit to Admin's own account when affiliate payout is marked paid
    if (req.fee && req.fee > 0 && req.userRole !== 'super_admin') {
      adminUserObj = users.find((u) => u.id === adminUser.id || u.role === 'super_admin');
      if (adminUserObj) {
        adminUserObj.balance.available = Number((adminUserObj.balance.available + req.fee).toFixed(2));
        adminUserObj.balance.total = Number((adminUserObj.balance.total + req.fee).toFixed(2));
        adminUserObj.updatedAt = now;
      }
    }

    saveToStorage(STORAGE_KEYS.USERS, users);
    void upsertUserOnServer(publisher);
    if (adminUserObj && adminUserObj.id !== publisher.id) {
      void upsertUserOnServer(adminUserObj);
    }

    const ledger = getFinancialLedger();
    paidLedgerEntry = {
      id: `led_paid_${Date.now()}`,
      publisherId: publisher.id,
      publisherName: publisher.name,
      type: 'debit_withdrawal',
      amount: -req.amount,
      balanceAfter: publisher.balance.available,
      referenceId: req.id,
      description: `Completed ${finalGateway} payout: $${netUSD.toFixed(2)} USD (≈ ৳${bdtAmount.toLocaleString()} BDT) • TrxID: ${trxId}`,
      timestamp: now,
      performedBy: adminUser.name,
      adminReason: note,
    };
    ledger.unshift(paidLedgerEntry);
    saveToStorage(STORAGE_KEYS.LEDGER, ledger);
  }

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'PAYMENT_MARKED_PAID',
    targetType: 'payment',
    targetId: req.id,
    targetName: `${req.publisherName} ($${req.amount.toFixed(2)})`,
    reason: note || 'Disbursed through official channel.',
    details: `Payment method: ${finalGateway}, TrxID: ${trxId}, Net: $${netUSD.toFixed(2)} USD (৳${bdtAmount.toLocaleString()} BDT)`,
  });

  notifyListeners();
  void syncPaymentToServer('/api/payments/update', {
    payment: req,
    ledgerEntry: paidLedgerEntry,
    recipientUser: publisher,
    adminUserObj,
  });
}

// Admin Direct Disbursal to any User or Manager - Guarded against unauthorized deduction
export function adminDirectDisbursePayment(params: {
  recipientId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  accountDetails: string;
  bankDetails?: BankAccountDetails;
  trxId: string;
  adminNote?: string;
  customBdtRate?: number;
  adminUser: User;
}): { success: boolean; message: string; request?: PaymentRequest } {
  return {
    success: false,
    message: 'অ্যাডমিন ম্যানেজার বা ইউজারের অ্যাকাউন্ট থেকে টাকা তুলতে পারবেন না। যার যার অ্যাকাউন্ট থেকে সে নিজে উইথড্রয়াল সাবমিট করবে এবং অ্যাডমিন তা অনুমোদন করবেন।',
  };
}

export function rejectPaymentRequest(
  paymentId: string,
  reason: string,
  adminUser: User
): void {
  lastLocalPaymentMutationAt = Date.now();
  lastLocalUserMutationAt = Date.now();
  const payments = getPaymentRequests();
  const req = payments.find((p) => p.id === paymentId);
  if (!req) return;

  const now = new Date().toISOString();
  req.status = 'rejected';
  req.rejectionReason = reason;
  req.processedAt = now;
  req.updatedAt = now;
  saveToStorage(STORAGE_KEYS.PAYMENTS, payments);

  // Restore the reserved balance back to Available Balance
  const users = getAllUsers();
  const publisher = users.find((u) => u.id === req.publisherId);
  let refundLedgerEntry: FinancialLedgerEntry | undefined;
  if (publisher) {
    publisher.balance.available = Number((publisher.balance.available + req.amount).toFixed(2));
    publisher.updatedAt = now;
    saveToStorage(STORAGE_KEYS.USERS, users);
    void upsertUserOnServer(publisher);

    const ledger = getFinancialLedger();
    refundLedgerEntry = {
      id: `led_ref_${Date.now()}`,
      publisherId: publisher.id,
      publisherName: publisher.name,
      type: 'refund_rejected_withdrawal',
      amount: req.amount,
      balanceAfter: publisher.balance.available,
      referenceId: req.id,
      description: `Refunded reserved balance for rejected payment (${reason})`,
      timestamp: now,
      performedBy: adminUser.name,
    };
    ledger.unshift(refundLedgerEntry);
    saveToStorage(STORAGE_KEYS.LEDGER, ledger);
  }

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'PAYMENT_REJECTED',
    targetType: 'payment',
    targetId: req.id,
    targetName: `${req.publisherName} ($${req.amount.toFixed(2)})`,
    reason: reason,
    details: `Withdrawal request rejected and reserved balance refunded.`,
  });

  notifyListeners();
  void syncPaymentToServer('/api/payments/update', {
    payment: req,
    ledgerEntry: refundLedgerEntry,
    recipientUser: publisher,
  });
}

async function syncChatToServer(payload: {
  conversation?: Conversation;
  message?: LiveChatMessage;
}): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    await fetch('/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Ignore transient offline / network failures
  }
}

// Live Chat messaging
export function sendChatMessage(params: {
  conversationId: string;
  senderId: string;
  recipientId: string;
  text: string;
  attachmentName?: string;
  attachmentUrl?: string;
}): LiveChatMessage {
  const users = getAllUsers();
  const sender = users.find((u) => u.id === params.senderId);
  const recipient = users.find((u) => u.id === params.recipientId);
  const now = new Date().toISOString();

  const isSenderAdmin = sender?.role === 'super_admin' || params.senderId === 'user_admin';
  const resolvedName = isSenderAdmin ? (sender?.name || 'MD Azizul Pramanik') : (sender?.name || 'User');
  const resolvedRole = isSenderAdmin ? 'super_admin' : (sender?.role || 'publisher');

  const newMsg: LiveChatMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    conversationId: params.conversationId,
    senderId: params.senderId,
    senderName: resolvedName,
    senderRole: resolvedRole,
    recipientId: params.recipientId,
    text: params.text,
    attachmentName: params.attachmentName,
    attachmentUrl: params.attachmentUrl,
    timestamp: now,
    isRead: false,
  };

  const messages = getMessages();
  messages.push(newMsg);
  saveToStorage(STORAGE_KEYS.MESSAGES, messages);

  // Update or reconstruct conversation
  const convos = getConversations();
  let conv = convos.find(
    (c) =>
      c.id === params.conversationId ||
      (c.participants.includes(params.senderId) && c.participants.includes(params.recipientId))
  );
  if (conv) {
    conv.lastMessage = params.text;
    conv.lastMessageTimestamp = now;
    conv.unreadCount = {
      ...(conv.unreadCount || {}),
      [params.recipientId]: ((conv.unreadCount || {})[params.recipientId] || 0) + 1,
    };
  } else {
    conv = {
      id: params.conversationId,
      participants: [params.senderId, params.recipientId],
      participantMeta: {
        [params.senderId]: {
          name: resolvedName,
          role: resolvedRole,
          avatar: sender?.avatar || '',
          email: sender?.email || '',
        },
        [params.recipientId]: {
          name: recipient?.name || 'User',
          role: recipient?.role || 'publisher',
          avatar: recipient?.avatar || '',
          email: recipient?.email || '',
        },
      },
      lastMessage: params.text,
      lastMessageTimestamp: now,
      unreadCount: { [params.senderId]: 0, [params.recipientId]: 1 },
    };
    convos.unshift(conv);
  }
  saveToStorage(STORAGE_KEYS.CONVERSATIONS, convos);

  notifyListeners();
  void syncChatToServer({ conversation: conv, message: newMsg });
  return newMsg;
}

export function getOrCreateConversation(user1Id: string, user2Id: string): Conversation {
  const convos = getConversations();
  let conv = convos.find(
    (c) => c.participants.includes(user1Id) && c.participants.includes(user2Id)
  );

  if (!conv) {
    const users = getAllUsers();
    const u1 = users.find((u) => u.id === user1Id);
    const u2 = users.find((u) => u.id === user2Id);
    const canonicalId = `conv_${[user1Id, user2Id].sort().join('__')}`;

    conv = {
      id: canonicalId,
      participants: [user1Id, user2Id],
      participantMeta: {
        [user1Id]: {
          name: u1?.name || 'User',
          role: u1?.role || 'publisher',
          avatar: u1?.avatar || '',
          email: u1?.email || '',
        },
        [user2Id]: {
          name: u2?.name || 'User',
          role: u2?.role || 'publisher',
          avatar: u2?.avatar || '',
          email: u2?.email || '',
        },
      },
      lastMessage: 'Conversation started',
      lastMessageTimestamp: new Date().toISOString(),
      unreadCount: { [user1Id]: 0, [user2Id]: 0 },
    };
    convos.unshift(conv);
    saveToStorage(STORAGE_KEYS.CONVERSATIONS, convos);
    notifyListeners();
    void syncChatToServer({ conversation: conv });
  }

  return conv;
}

export function deleteConversation(
  conversationId: string,
  adminUser?: User
): { success: boolean; message: string } {
  const convos = getConversations();
  const updatedConvos = convos.filter((c) => c.id !== conversationId);
  saveToStorage(STORAGE_KEYS.CONVERSATIONS, updatedConvos);

  const msgs = getMessages();
  const updatedMsgs = msgs.filter((m) => m.conversationId !== conversationId);
  saveToStorage(STORAGE_KEYS.MESSAGES, updatedMsgs);

  const deletedConvs = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_CONVERSATIONS, []);
  if (!deletedConvs.includes(conversationId)) {
    deletedConvs.push(conversationId);
    saveToStorage(STORAGE_KEYS.DELETED_CONVERSATIONS, deletedConvs);
  }

  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'CHAT_CONVERSATION_DELETED',
      targetType: 'system',
      targetId: conversationId,
      details: `Admin ${adminUser.name} deleted live chat conversation ${conversationId}.`,
    });
  }

  notifyListeners();
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    void fetch('/api/chat/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId }),
    }).catch(() => {});
  }

  return { success: true, message: 'চ্যাট সফলভাবে মুছে ফেলা হয়েছে।' };
}

export function deleteChatMessage(
  messageId: string,
  adminUser?: User
): { success: boolean } {
  const msgs = getMessages();
  const targetMsg = msgs.find((m) => m.id === messageId);
  if (!targetMsg) return { success: false };

  const updatedMsgs = msgs.filter((m) => m.id !== messageId);
  saveToStorage(STORAGE_KEYS.MESSAGES, updatedMsgs);

  const convos = getConversations();
  const conv = convos.find((c) => c.id === targetMsg.conversationId);
  if (conv) {
    const remaining = updatedMsgs.filter((m) => m.conversationId === targetMsg.conversationId);
    if (remaining.length > 0) {
      const last = remaining[remaining.length - 1];
      conv.lastMessage = last.text;
      conv.lastMessageTimestamp = last.timestamp;
    } else {
      conv.lastMessage = 'Chat history cleared';
    }
    saveToStorage(STORAGE_KEYS.CONVERSATIONS, convos);
  }

  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'CHAT_MESSAGE_DELETED',
      targetType: 'system',
      targetId: messageId,
      details: `Admin ${adminUser.name} deleted chat message ${messageId}.`,
    });
  }

  notifyListeners();
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    void fetch('/api/chat/delete-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageId }),
    }).catch(() => {});
  }

  return { success: true };
}

export function clearConversationMessages(
  conversationId: string,
  adminUser?: User
): { success: boolean } {
  const msgs = getMessages();
  const updatedMsgs = msgs.filter((m) => m.conversationId !== conversationId);
  saveToStorage(STORAGE_KEYS.MESSAGES, updatedMsgs);

  const convos = getConversations();
  const conv = convos.find((c) => c.id === conversationId);
  if (conv) {
    conv.lastMessage = 'Chat history cleared';
    conv.lastMessageTimestamp = new Date().toISOString();
    saveToStorage(STORAGE_KEYS.CONVERSATIONS, convos);
  }

  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'CHAT_HISTORY_CLEARED',
      targetType: 'system',
      targetId: conversationId,
      details: `Admin ${adminUser.name} cleared messages for conversation ${conversationId}.`,
    });
  }

  notifyListeners();
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    void fetch('/api/chat/clear-messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId }),
    }).catch(() => {});
  }

  return { success: true };
}

export function toggleUserOnlineStatus(
  userId: string,
  targetOnlineState?: boolean,
  adminUser?: User
): boolean {
  const users = getAllUsers();
  const uIdx = users.findIndex((u) => u.id === userId);
  if (uIdx === -1) return false;

  const currentStatus = Boolean(users[uIdx].isOnline ?? true);
  const newStatus = targetOnlineState !== undefined ? targetOnlineState : !currentStatus;

  users[uIdx] = {
    ...users[uIdx],
    isOnline: newStatus,
    updatedAt: new Date().toISOString(),
  };
  saveToStorage(STORAGE_KEYS.USERS, users);
  void upsertUserOnServer(users[uIdx]);

  if (users[uIdx].role === 'manager') {
    const managers = getAllManagers();
    const mIdx = managers.findIndex((m) => m.userId === userId || m.id === userId);
    if (mIdx !== -1) {
      managers[mIdx] = { ...managers[mIdx], updatedAt: new Date().toISOString() };
      saveToStorage(STORAGE_KEYS.MANAGERS, managers);
    }
  }

  if (users[uIdx].role === 'super_admin' || users[uIdx].id === 'user_admin') {
    const settings = getPlatformSettings();
    if (settings.adminProfile && settings.adminProfile.isOnline !== newStatus) {
      const updatedSettings = {
        ...settings,
        adminProfile: {
          ...settings.adminProfile,
          isOnline: newStatus,
        },
        updatedAt: new Date().toISOString(),
      };
      saveToStorage(STORAGE_KEYS.SETTINGS, updatedSettings);
      void syncConfigToServer();
    }
  }

  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: newStatus ? 'USER_ONLINE_SET' : 'USER_OFFLINE_SET',
      targetType: 'user',
      targetId: userId,
      targetName: users[uIdx].name,
      details: `Admin changed status of ${users[uIdx].name} (${users[uIdx].role}) to ${newStatus ? 'Online' : 'Offline'}.`,
    });
  }

  notifyListeners();
  return newStatus;
}

export function toggleAdminOnlineStatus(
  targetOnlineState?: boolean,
  adminUser?: User
): boolean {
  const settings = getPlatformSettings();
  const currentStatus = Boolean(settings.adminProfile?.isOnline ?? true);
  const newStatus = targetOnlineState !== undefined ? targetOnlineState : !currentStatus;

  const updatedSettings = {
    ...settings,
    adminProfile: {
      ...settings.adminProfile,
      isOnline: newStatus,
    },
    updatedAt: new Date().toISOString(),
  };
  saveToStorage(STORAGE_KEYS.SETTINGS, updatedSettings);

  const users = getAllUsers();
  const adminIdx = users.findIndex((u) => u.id === 'user_admin' || u.role === 'super_admin');
  if (adminIdx !== -1) {
    users[adminIdx] = {
      ...users[adminIdx],
      isOnline: newStatus,
      updatedAt: new Date().toISOString(),
    };
    saveToStorage(STORAGE_KEYS.USERS, users);
    void upsertUserOnServer(users[adminIdx]);
  }

  void syncConfigToServer();

  if (adminUser) {
    addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: newStatus ? 'ADMIN_ONLINE_SET' : 'ADMIN_OFFLINE_SET',
      targetType: 'system',
      targetId: 'admin_profile',
      details: `Admin toggled network chief status to ${newStatus ? 'Online' : 'Offline'}.`,
    });
  }

  notifyListeners();
  return newStatus;
}

// Reset all store data back to demo defaults
export function resetStoreToDefaults(): void {
  localStorage.removeItem(STORAGE_KEYS.USERS);
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
  localStorage.removeItem(STORAGE_KEYS.MANAGERS);
  localStorage.removeItem(STORAGE_KEYS.OFFERS);
  localStorage.removeItem(STORAGE_KEYS.CLICKS);
  localStorage.removeItem(STORAGE_KEYS.CONVERSIONS);
  localStorage.removeItem(STORAGE_KEYS.PAYMENTS);
  localStorage.removeItem(STORAGE_KEYS.SAVED_PAYMENT_METHODS);
  localStorage.removeItem(STORAGE_KEYS.LEDGER);
  localStorage.removeItem(STORAGE_KEYS.CONVERSATIONS);
  localStorage.removeItem(STORAGE_KEYS.MESSAGES);
  localStorage.removeItem(STORAGE_KEYS.AUDIT_LOGS);
  localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  localStorage.removeItem(STORAGE_KEYS.INVOICES);
  localStorage.removeItem(STORAGE_KEYS.SMARTLINKS);
  localStorage.removeItem(STORAGE_KEYS.DELETED_SMARTLINKS);
  localStorage.removeItem(STORAGE_KEYS.DELETED_OFFERS);
  localStorage.removeItem(STORAGE_KEYS.DELETED_USERS);
  localStorage.removeItem(STORAGE_KEYS.DELETED_MANAGERS);
  notifyListeners();
}

export function getAllInvoices(): Invoice[] {
  return loadFromStorage(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
}

export function createInvoice(invoice: Omit<Invoice, 'id' | 'createdAt'>): { success: boolean; message: string } {
  const invoices = getAllInvoices();
  const newInvoice: Invoice = {
    ...invoice,
    id: `inv_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  invoices.unshift(newInvoice);
  saveToStorage(STORAGE_KEYS.INVOICES, invoices);
  notifyListeners();
  return { success: true, message: 'Invoice created successfully.' };
}

export function generateMonthlyInvoices(periodStart: string, periodEnd: string): { success: boolean; message: string } {
  const users = getAllUsers();
  const conversions = getAllConversions();
  const invoices = getAllInvoices();
  let generatedCount = 0;

  users.forEach((user) => {
    // Skip if invoice already exists for this user and period
    const exists = invoices.some(i => i.userId === user.id && i.periodStart === periodStart);
    if (exists) return;

    // Calculate total earnings for user in this period
    const earnings = conversions
      .filter(c => c.publisherId === user.id && c.status === 'approved' && c.timestamp >= periodStart && c.timestamp <= periodEnd)
      .reduce((sum, c) => sum + c.payout, 0);

    if (earnings > 0) {
      createInvoice({
        userId: user.id,
        userName: user.name,
        amount: Number(earnings.toFixed(2)),
        currency: 'USD',
        periodStart: periodStart,
        periodEnd: periodEnd,
        status: 'pending'
      });
      generatedCount++;
    }
  });

  return { success: true, message: `Successfully generated ${generatedCount} invoices.` };
}

export function approveInvoice(invoiceId: string, adminUser: User): { success: boolean; message: string } {
  const invoices = getAllInvoices();
  const index = invoices.findIndex((i) => i.id === invoiceId);
  if (index === -1) return { success: false, message: 'Invoice not found.' };
  
  invoices[index] = {
    ...invoices[index],
    status: 'approved',
    approvedAt: new Date().toISOString(),
  };
  saveToStorage(STORAGE_KEYS.INVOICES, invoices);
  
  addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'INVOICE_APPROVED',
      targetType: 'payment',
      targetId: invoiceId,
      details: `Invoice ${invoiceId} approved for user ${invoices[index].userId}`,
  });
  
  notifyListeners();
  return { success: true, message: 'Invoice approved successfully.' };
}

export function deleteInvoice(invoiceId: string, adminUser: User): { success: boolean; message: string } {
  // Use the key defined in STORAGE_KEYS
  const key = STORAGE_KEYS.INVOICES;
  let invoices = loadFromStorage<Invoice[]>(key, []);
  
  const newInvoices = invoices.filter((i) => i.id !== invoiceId);
  saveToStorage(key, newInvoices);
  
  addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'INVOICE_DELETED',
      targetType: 'payment',
      targetId: invoiceId,
      details: `Invoice ${invoiceId} deleted`,
  });
  
  notifyListeners();
  return { success: true, message: 'Invoice deleted successfully.' };
}

export function deleteAllInvoices(adminUser: User): { success: boolean; message: string } {
  localStorage.removeItem(STORAGE_KEYS.INVOICES);
  
  addAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminEmail: adminUser.email,
      action: 'ALL_INVOICES_DELETED',
      targetType: 'payment',
      targetId: 'all',
      details: `All invoices deleted`,
  });
  
  notifyListeners();
  return { success: true, message: 'All invoices deleted successfully.' };
}

export function getAllSmartlinks(): Smartlink[] {
  const deletedIds = new Set(loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SMARTLINKS, []));
  const stored = loadFromStorage<Smartlink[]>(STORAGE_KEYS.SMARTLINKS, []);
  let hasChanged = false;
  const filtered = stored.filter((sl) => !deletedIds.has(sl.id));
  if (filtered.length !== stored.length) hasChanged = true;

  filtered.forEach((sl) => {
    if (!sl.approvalMode) {
      sl.approvalMode = sl.requiresApplication === false ? 'instant' : 'manual';
      hasChanged = true;
    }
    const expectedRequiresApp = sl.approvalMode !== 'instant';
    if (sl.requiresApplication !== expectedRequiresApp) {
      sl.requiresApplication = expectedRequiresApp;
      hasChanged = true;
    }
  });

  if (hasChanged) {
    saveToStorage(STORAGE_KEYS.SMARTLINKS, filtered);
  }
  return filtered;
}

export function getSmartlinkById(id: string): Smartlink | undefined {
  return getAllSmartlinks().find((sl) => sl.id === id);
}

export function saveSmartlink(
  smartlinkData: Partial<Smartlink> & { name: string; vertical: string },
  adminUser: User
): { success: boolean; smartlink?: Smartlink; message: string } {
  lastLocalCatalogMutationAt = Date.now();
  const nowIso = new Date().toISOString();
  const list = getAllSmartlinks();
  const cleanedExternalUrl = smartlinkData.externalBaseUrl
    ? sanitizeExternalUrl(smartlinkData.externalBaseUrl)
    : undefined;
  let updated: Smartlink;

  if (smartlinkData.id) {
    const idx = list.findIndex((s) => s.id === smartlinkData.id);
    if (idx !== -1) {
      const nextApprovalMode =
        smartlinkData.approvalMode ??
        list[idx].approvalMode ??
        (smartlinkData.requiresApplication === false ? 'instant' : 'manual');
      const nextRequiresApplication = nextApprovalMode !== 'instant';
      updated = {
        ...list[idx],
        ...smartlinkData,
        approvalMode: nextApprovalMode,
        requiresApplication: nextRequiresApplication,
        externalBaseUrl: cleanedExternalUrl,
        createdAt: list[idx].createdAt,
        updatedAt: nowIso,
      };
      list[idx] = updated;
    } else {
      return { success: false, message: 'Smartlink not found.' };
    }
  } else {
    const code = smartlinkData.smartlinkCode && smartlinkData.smartlinkCode.trim().length > 0
      ? smartlinkData.smartlinkCode.trim().toUpperCase()
      : `SL-${smartlinkData.vertical.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const origin = getAppOrigin();
    const nextApprovalMode =
      smartlinkData.approvalMode ?? (smartlinkData.requiresApplication === false ? 'instant' : 'manual');
    const nextRequiresApplication = nextApprovalMode !== 'instant';

    updated = {
      id: `sl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      smartlinkCode: code,
      name: smartlinkData.name.trim(),
      vertical: smartlinkData.vertical,
      payoutModel: smartlinkData.payoutModel || 'PREMIUM SMARTLINK Free SignUp',
      targetGeos: smartlinkData.targetGeos && smartlinkData.targetGeos.length > 0 ? smartlinkData.targetGeos : ['ALL'],
      allowedDevices: smartlinkData.allowedDevices && smartlinkData.allowedDevices.length > 0 ? smartlinkData.allowedDevices : ['Windows', 'Android', 'iPhone', 'iPad', 'MacOS'],
      allowedTraffic: smartlinkData.allowedTraffic && smartlinkData.allowedTraffic.length > 0 ? smartlinkData.allowedTraffic : ['Social', 'Search', 'Native', 'Email'],
      restrictedTraffic: smartlinkData.restrictedTraffic && smartlinkData.restrictedTraffic.length > 0 ? smartlinkData.restrictedTraffic : ['Bot / Fraud', 'Incent'],
      fallbackUrl: smartlinkData.fallbackUrl || `${origin}/offers`,
      epc: smartlinkData.epc ?? 0.35,
      cr: smartlinkData.cr ?? 6.2,
      activeOfferCount: smartlinkData.activeOfferCount ?? 15,
      status: smartlinkData.status || 'active',
      approvalMode: nextApprovalMode,
      requiresApplication: nextRequiresApplication,
      description: smartlinkData.description || 'AI smartlink dynamic traffic router.',
      termsAndConditions: smartlinkData.termsAndConditions || 'Comply with platform advertising standards.',
      trackingUrlTemplate: smartlinkData.trackingUrlTemplate || `${origin}/go/${code}?aff={pub_id}&sub1={sub1}&sub2={sub2}`,
      image: smartlinkData.image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80',
      externalBaseUrl: cleanedExternalUrl,
      createdAt: nowIso,
      updatedAt: nowIso,
      totalClicks: smartlinkData.totalClicks ?? 0,
      totalConversions: smartlinkData.totalConversions ?? 0,
      totalRevenue: smartlinkData.totalRevenue ?? 0,
    };
    list.unshift(updated);
  }

  const deletedSlIds = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SMARTLINKS, []);
  if (deletedSlIds.includes(updated.id)) {
    saveToStorage(
      STORAGE_KEYS.DELETED_SMARTLINKS,
      deletedSlIds.filter((id) => id !== updated.id)
    );
  }

  saveToStorage(STORAGE_KEYS.SMARTLINKS, list);

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: smartlinkData.id ? 'SMARTLINK_UPDATED' : 'SMARTLINK_CREATED',
    targetType: 'offer',
    targetId: updated.id,
    targetName: updated.name,
    details: `${updated.name} (${updated.smartlinkCode}) ${smartlinkData.id ? 'updated' : 'created'} by ${adminUser.name}`,
  });

  notifyListeners();
  void syncConfigToServer();
  return {
    success: true,
    smartlink: updated,
    message: `Smartlink ${smartlinkData.id ? 'updated' : 'created'} successfully!`,
  };
}

export function deleteSmartlink(smartlinkId: string, adminUser: User): { success: boolean; message: string } {
  lastLocalCatalogMutationAt = Date.now();
  const list = getAllSmartlinks();
  const sl = list.find((s) => s.id === smartlinkId);
  if (!sl) return { success: false, message: 'Smartlink not found.' };

  const remaining = list.filter((s) => s.id !== smartlinkId);
  saveToStorage(STORAGE_KEYS.SMARTLINKS, remaining);

  const deletedIds = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SMARTLINKS, []);
  if (!deletedIds.includes(smartlinkId)) {
    deletedIds.push(smartlinkId);
    saveToStorage(STORAGE_KEYS.DELETED_SMARTLINKS, deletedIds);
  }

  const users = getAllUsers();
  let usersUpdated = false;
  users.forEach((u) => {
    if (u.approvedSmartlinks?.includes(smartlinkId)) {
      u.approvedSmartlinks = u.approvedSmartlinks.filter((id) => id !== smartlinkId);
      usersUpdated = true;
    }
    if (u.pendingSmartlinks?.some((r) => r.smartlinkId === smartlinkId)) {
      u.pendingSmartlinks = u.pendingSmartlinks.filter((r) => r.smartlinkId !== smartlinkId);
      usersUpdated = true;
    }
  });
  if (usersUpdated) {
    saveToStorage(STORAGE_KEYS.USERS, users);
  }

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'SMARTLINK_DELETED',
    targetType: 'offer',
    targetId: smartlinkId,
    targetName: sl.name,
    details: `Smartlink ${sl.name} (${sl.smartlinkCode}) deleted by ${adminUser.name}`,
  });

  notifyListeners();
  void syncConfigToServer();
  return { success: true, message: 'Smartlink deleted successfully.' };
}

const inFlightUserUpserts = new Set<string>();
const inFlightUserDeletes = new Set<string>();
let lastLocalUserMutationAt = 0;

export async function upsertUserOnServer(
  user?: User,
  managerProfile?: ManagerProfile
): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  lastLocalUserMutationAt = Date.now();
  if (user?.id) inFlightUserUpserts.add(user.id);
  try {
    const res = await fetch('/api/users/upsert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user, managerProfile }),
    });
    const payload = await res.json().catch(() => null);
    if (res.ok && payload?.success) {
      if (payload.user?.id && payload.user?.updatedAt) {
        const localUsers = getAllUsers();
        const uIdx = localUsers.findIndex((u) => u.id === payload.user.id);
        if (uIdx !== -1) {
          localUsers[uIdx] = { ...localUsers[uIdx], updatedAt: payload.user.updatedAt };
          saveToStorage(STORAGE_KEYS.USERS, localUsers);
        }
      }
      if (payload.managerProfile?.id && payload.managerProfile?.updatedAt) {
        const localMgrs = getAllManagers();
        const mIdx = localMgrs.findIndex(
          (m) => m.id === payload.managerProfile.id || m.userId === payload.managerProfile.userId
        );
        if (mIdx !== -1) {
          localMgrs[mIdx] = { ...localMgrs[mIdx], updatedAt: payload.managerProfile.updatedAt };
          saveToStorage(STORAGE_KEYS.MANAGERS, localMgrs);
        }
      }
    }
  } catch {
    // Ignore offline / transient network failures
  } finally {
    if (user?.id) inFlightUserUpserts.delete(user.id);
  }
}

let lastLocalDeviceMutationAt = 0;

function upsertLocalDeviceRecord(incoming: TrackedDevice): TrackedDevice {
  const list = loadFromStorage<TrackedDevice[]>(STORAGE_KEYS.DEVICES, []);
  const idx = list.findIndex(
    (d) =>
      d.id === incoming.id ||
      (incoming.hardwareHash && d.hardwareHash === incoming.hardwareHash)
  );
  if (idx !== -1) {
    const prev = list[idx];
    const userIds = Array.from(new Set([...(prev.userIds || []), ...(incoming.userIds || [])]));
    const userEmails = Array.from(new Set([...(prev.userEmails || []), ...(incoming.userEmails || [])]));
    const prevTs = Date.parse(prev.updatedAt || prev.lastSeenAt || prev.createdAt || '0') || 0;
    const inTs = Date.parse(incoming.updatedAt || incoming.lastSeenAt || incoming.createdAt || '0') || 0;
    const merged: TrackedDevice = {
      ...(inTs >= prevTs ? { ...prev, ...incoming } : { ...incoming, ...prev }),
      id: prev.id,
      userIds,
      userEmails,
      accountCount: Math.max(userIds.length, userEmails.length, Number(incoming.accountCount || 0), Number(prev.accountCount || 0)),
    };
    list[idx] = merged;
    saveToStorage(STORAGE_KEYS.DEVICES, list);
    return merged;
  }
  const next = [incoming, ...list];
  saveToStorage(STORAGE_KEYS.DEVICES, next);
  return incoming;
}

export function getAllDevices(): TrackedDevice[] {
  const stored = loadFromStorage<TrackedDevice[]>(STORAGE_KEYS.DEVICES, []);
  const users = getAllUsers();
  const map = new Map<string, TrackedDevice>();

  stored.forEach((d) => {
    if (!d?.id) return;
    map.set(d.id, {
      ...d,
      userIds: Array.isArray(d.userIds) ? d.userIds : [],
      userEmails: Array.isArray(d.userEmails) ? d.userEmails : [],
      accountCount: Math.max(
        Array.isArray(d.userIds) ? d.userIds.length : 0,
        Array.isArray(d.userEmails) ? d.userEmails.length : 0,
        Number(d.accountCount || 0)
      ),
      locked: Boolean(d.locked),
    });
  });

  // Backfill or link any users that already carry a deviceId
  users.forEach((u) => {
    if (!u.deviceId || u.role === 'super_admin') return;
    const existing = map.get(u.deviceId);
    const emailLower = (u.email || '').trim().toLowerCase();
    if (existing) {
      const userIds = Array.from(new Set([...existing.userIds, u.id]));
      const userEmails = Array.from(new Set([...existing.userEmails, ...(emailLower ? [emailLower] : [])]));
      existing.userIds = userIds;
      existing.userEmails = userEmails;
      existing.accountCount = Math.max(userIds.length, userEmails.length, existing.accountCount);
      if (!existing.lastIp && u.registrationIp) existing.lastIp = u.registrationIp;
      if (!existing.hardwareHash && u.hardwareHash) existing.hardwareHash = u.hardwareHash;
      if (!existing.deviceLabel && u.deviceLabel) existing.deviceLabel = u.deviceLabel;
    } else {
      map.set(u.deviceId, {
        id: u.deviceId,
        hardwareHash: u.hardwareHash || u.deviceId,
        deviceLabel: u.deviceLabel || 'Web Device',
        lastIp: u.registrationIp,
        userIds: [u.id],
        userEmails: emailLower ? [emailLower] : [],
        accountCount: 1,
        locked: false,
        lastSeenAt: u.updatedAt || u.createdAt,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt || u.createdAt,
      });
    }
  });

  return Array.from(map.values()).sort((a, b) => {
    if (a.locked !== b.locked) return a.locked ? -1 : 1;
    if (b.accountCount !== a.accountCount) return b.accountCount - a.accountCount;
    return Date.parse(b.lastSeenAt || b.updatedAt || '0') - Date.parse(a.lastSeenAt || a.updatedAt || '0');
  });
}

export function isClientDeviceLocked(
  deviceId?: string,
  hardwareHash?: string
): TrackedDevice | undefined {
  const info =
    deviceId || hardwareHash
      ? { deviceId: deviceId || '', hardwareHash: hardwareHash || '' }
      : getOrCreateClientDeviceInfo();
  const devices = getAllDevices();
  return devices.find(
    (d) =>
      d.locked &&
      ((info.deviceId && d.id === info.deviceId) ||
        (info.hardwareHash && d.hardwareHash === info.hardwareHash))
  );
}

export async function lockDeviceByAdmin(
  opts: {
    deviceId: string;
    hardwareHash?: string;
    deviceLabel?: string;
    userId?: string;
    email?: string;
    reason?: string;
  },
  adminUser: User
): Promise<{ success: boolean; device?: TrackedDevice; error?: string }> {
  if (adminUser.role !== 'super_admin') {
    return { success: false, error: 'শুধুমাত্র সুপার অ্যাডমিন ডিভাইস লক করতে পারবেন।' };
  }
  const cleanId = String(opts.deviceId || '').trim();
  if (!cleanId) {
    return { success: false, error: 'ডিভাইস আইডি পাওয়া যায়নি।' };
  }

  lastLocalDeviceMutationAt = Date.now();
  const now = new Date().toISOString();
  const lockReason =
    String(opts.reason || '').trim() ||
    'একই ডিভাইস থেকে একাধিক অ্যাকাউন্ট তৈরির কারণে অ্যাডমিন কর্তৃক লক করা হয়েছে।';

  const devices = getAllDevices();
  const existing = devices.find(
    (d) => d.id === cleanId || (opts.hardwareHash && d.hardwareHash === opts.hardwareHash)
  );
  const nextDevice: TrackedDevice = existing
    ? {
        ...existing,
        locked: true,
        lockedAt: now,
        lockedBy: adminUser.name,
        lockReason,
        userIds: Array.from(new Set([...existing.userIds, ...(opts.userId ? [opts.userId] : [])])),
        userEmails: Array.from(
          new Set([...existing.userEmails, ...(opts.email ? [opts.email.toLowerCase()] : [])])
        ),
        updatedAt: now,
      }
    : {
        id: cleanId,
        hardwareHash: opts.hardwareHash || cleanId,
        deviceLabel: opts.deviceLabel || 'Web Device',
        userIds: opts.userId ? [opts.userId] : [],
        userEmails: opts.email ? [opts.email.toLowerCase()] : [],
        accountCount: opts.userId || opts.email ? 1 : 0,
        locked: true,
        lockedAt: now,
        lockedBy: adminUser.name,
        lockReason,
        blockedAttempts: 0,
        lastSeenAt: now,
        createdAt: now,
        updatedAt: now,
      };
  nextDevice.accountCount = Math.max(
    nextDevice.userIds.length,
    nextDevice.userEmails.length,
    nextDevice.accountCount
  );

  const saved = upsertLocalDeviceRecord(nextDevice);
  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'DEVICE_LOCKED_BY_ADMIN',
    targetType: 'system',
    targetId: saved.id,
    targetName: saved.deviceLabel,
    reason: lockReason,
    details: `Admin locked device ${saved.id} (${saved.userEmails.join(', ') || 'No emails'}). New registrations blocked until unlocked.`,
  });
  notifyListeners();

  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/devices/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: saved.id,
          hardwareHash: saved.hardwareHash,
          deviceLabel: saved.deviceLabel,
          userId: opts.userId,
          email: opts.email,
          lockReason,
          adminId: adminUser.id,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.device) {
        const synced = upsertLocalDeviceRecord(payload.device as TrackedDevice);
        notifyListeners();
        return { success: true, device: synced };
      }
    } catch {
      // Keep local update & queue full sync
    }
  }
  void syncConfigToServer(true);
  return { success: true, device: saved };
}

export async function unlockDeviceByAdmin(
  deviceId: string,
  adminUser: User
): Promise<{ success: boolean; device?: TrackedDevice; error?: string }> {
  if (adminUser.role !== 'super_admin') {
    return { success: false, error: 'শুধুমাত্র সুপার অ্যাডমিন ডিভাইস আনলক করতে পারবেন।' };
  }
  const cleanId = String(deviceId || '').trim();
  if (!cleanId) {
    return { success: false, error: 'ডিভাইস আইডি পাওয়া যায়নি।' };
  }

  lastLocalDeviceMutationAt = Date.now();
  const now = new Date().toISOString();
  const devices = getAllDevices();
  const target = devices.find((d) => d.id === cleanId);
  if (!target) {
    return { success: false, error: 'ডিভাইস রেকর্ড পাওয়া যায়নি।' };
  }

  const unlocked: TrackedDevice = {
    ...target,
    locked: false,
    lockedAt: undefined,
    lockedBy: undefined,
    lockReason: undefined,
    updatedAt: now,
  };
  const nextList = devices.map((d) => (d.id === cleanId ? unlocked : d));
  saveToStorage(STORAGE_KEYS.DEVICES, nextList);

  addAuditLog({
    adminId: adminUser.id,
    adminName: adminUser.name,
    adminEmail: adminUser.email,
    action: 'DEVICE_UNLOCKED_BY_ADMIN',
    targetType: 'system',
    targetId: unlocked.id,
    targetName: unlocked.deviceLabel,
    details: `Admin unlocked device ${unlocked.id}. Registrations from this device are now allowed again.`,
  });
  notifyListeners();

  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/devices/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: cleanId, adminId: adminUser.id }),
      });
      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.device) {
        const serverDev = payload.device as TrackedDevice;
        const reconciled = getAllDevices().map((d) => (d.id === serverDev.id ? serverDev : d));
        saveToStorage(STORAGE_KEYS.DEVICES, reconciled);
        notifyListeners();
        return { success: true, device: serverDev };
      }
    } catch {
      // Keep local update & queue full sync
    }
  }
  void syncConfigToServer(true);
  return { success: true, device: unlocked };
}

export async function loginUserWithServer(
  email: string,
  password: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const deviceInfo = getOrCreateClientDeviceInfo();

  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password, deviceInfo }),
      });
      const payload = await res.json().catch(() => null);
      if (res.status === 401 || res.status === 403) {
        return {
          success: false,
          error:
            payload?.error ||
            (res.status === 403
              ? 'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট সম্পন্ন না হওয়া পর্যন্ত Login বন্ধ রয়েছে।'
              : 'ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক পাসওয়ার্ড প্রদান করুন।'),
        };
      }
      if (res.ok && payload?.success && payload?.user) {
        const serverUser = payload.user as User;
        const users = getAllUsers().filter(
          (u) => u.id !== serverUser.id && u.email.toLowerCase() !== cleanEmail
        );
        users.unshift(serverUser);
        saveToStorage(STORAGE_KEYS.USERS, users);
        setCurrentUserId(serverUser.id);
        void pullServerEvents();
        return { success: true, user: serverUser };
      }
    } catch {
      // Fall back to local + sync pull
    }
  }

  await pullServerEvents();
  const existing = getAllUsers().find((u) => u.email.toLowerCase() === cleanEmail);
  if (!existing) {
    return {
      success: false,
      error: 'Account not found with this email. Please check credentials or register.',
    };
  }

  if (existing.role === 'super_admin') {
    const correctPass = existing.password || 'Clickdealeradmin@#7080';
    if (password !== correctPass) {
      return { success: false, error: 'ভুল অ্যাডমিন পাসওয়ার্ড! সঠিক পাসওয়ার্ড প্রদান করুন।' };
    }
  } else {
    if (getPlatformSettings().maintenanceMode) {
      return {
        success: false,
        error:
          'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট সম্পন্ন না হওয়া পর্যন্ত Login বন্ধ রয়েছে। আমাদের সাথে থাকার জন্য ধন্যবাদ।',
      };
    }
    if (!existing.password || password !== existing.password) {
      return { success: false, error: 'ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক পাসওয়ার্ড প্রদান করুন।' };
    }
  }

  setCurrentUserId(existing.id);
  if (existing.role !== 'super_admin') {
    void upsertUserOnServer(existing);
  }
  return { success: true, user: existing };
}

export async function deleteUserOnServer(payload: {
  userId?: string;
  email?: string;
  isManager?: boolean;
  managerId?: string;
}): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  lastLocalUserMutationAt = Date.now();
  const deleteKey = payload.userId || payload.managerId || payload.email || 'pending';
  inFlightUserDeletes.add(deleteKey);
  try {
    await fetch('/api/users/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Ignore offline / transient network failures
  } finally {
    inFlightUserDeletes.delete(deleteKey);
  }
}

export async function syncConfigToServer(forceAdminPush = false): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  inFlightConfigSyncs += 1;
  try {
    const authUser = getAuthenticatedUser();
    const isAdminSync = forceAdminPush || authUser?.role === 'super_admin';
    if (!isAdminSync) return;

    const smartlinks = getAllSmartlinks();
    const offers = getAllOffers();
    const settings = getPlatformSettings();
    const users = getAllUsers();
    const managers = getAllManagers();
    const savedPaymentMethods = getSavedPaymentMethods();
    const deletedSavedMethodIds = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SAVED_METHODS, []);
    const payments = getPaymentRequests();
    const ledger = getFinancialLedger().slice(0, 1000);
    const invoices = getAllInvoices();
    const devices = getAllDevices();
    const clicks = getAllClicks().slice(0, 1000);
    const conversions = getAllConversions().slice(0, 1000);
    const conversations = getConversations();
    const messages = getMessages().slice(-2000);
    const deletedUsers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_USERS, []);
    const deletedManagers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_MANAGERS, []);
    const deletedOffers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_OFFERS, []);
    const deletedSmartlinks = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SMARTLINKS, []);
    const deletedConversations = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_CONVERSATIONS, []);

    await fetch('/api/sync/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isAdminSync: true,
        smartlinks,
        offers,
        users,
        managers,
        savedPaymentMethods,
        deletedSavedMethodIds,
        payments,
        ledger,
        invoices,
        devices,
        clicks,
        conversions,
        conversations,
        messages,
        deletedUsers,
        deletedManagers,
        deletedOffers,
        deletedSmartlinks,
        deletedConversations,
        registrationMode: settings.registrationMode,
        autoDailyMidnightReset: settings.autoDailyMidnightReset !== false,
        platformSettings: settings,
      }),
    });
  } catch {
    // Ignore offline / transient network failures
  } finally {
    inFlightConfigSyncs = Math.max(0, inFlightConfigSyncs - 1);
  }
}

export async function pullServerEvents(): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  try {
    checkDailyResetAsiaDhaka();
    const pullStartedAt = Date.now();
    const res = await fetch('/api/sync/events');
    if (!res.ok) return;
    const payload = await res.json();
    if (!payload?.success) return;

    const serverUsers: User[] = Array.isArray(payload.users) ? payload.users : [];
    const serverManagers: ManagerProfile[] = Array.isArray(payload.managers) ? payload.managers : [];
    const serverDeletedUsers: string[] = Array.isArray(payload.deletedUsers) ? payload.deletedUsers : [];
    const serverDeletedManagers: string[] = Array.isArray(payload.deletedManagers) ? payload.deletedManagers : [];
    const serverDeletedOffers: string[] = Array.isArray(payload.deletedOffers) ? payload.deletedOffers : [];
    const serverDeletedSmartlinks: string[] = Array.isArray(payload.deletedSmartlinks) ? payload.deletedSmartlinks : [];
    const serverDeletedConversations: string[] = Array.isArray(payload.deletedConversations) ? payload.deletedConversations : [];
    const serverOffers: Offer[] | undefined = Array.isArray(payload.offers) ? payload.offers : undefined;
    const serverSmartlinks: Smartlink[] | undefined = Array.isArray(payload.smartlinks) ? payload.smartlinks : undefined;
    const serverClicks: TrackingClick[] = Array.isArray(payload.clicks) ? payload.clicks : [];
    const serverConversions: Conversion[] = Array.isArray(payload.conversions) ? payload.conversions : [];
    const serverBootstrapped = payload.serverBootstrapped === true;
    const currentAuthUser = getAuthenticatedUser();
    const isAdminSession = currentAuthUser?.role === 'super_admin';

    // Fresh server after Render redeploy (ephemeral disk wiped): NEVER wipe local browser/Firestore data!
    if (!serverBootstrapped) {
      if (isAdminSession && inFlightConfigSyncs === 0) {
        void syncConfigToServer(true);
      } else if (currentAuthUser && currentAuthUser.role !== 'super_admin') {
        void upsertUserOnServer(currentAuthUser);
      }
      return;
    }

    let changed = false;
    let shouldPushLocalDiffToServer = false;

    // 0a. Sync deleted users & managers lists with server truth (case-insensitive)
    const serverDeletedUserSet = new Set(serverDeletedUsers.map((x) => String(x).toLowerCase()));
    const serverDeletedMgrSet = new Set(serverDeletedManagers.map((x) => String(x).toLowerCase()));

    let localDeletedUsers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_USERS, []).map((d) =>
      String(d).toLowerCase()
    );
    const activeServerUserKeys = new Set<string>();
    serverUsers.forEach((su) => {
      if (su.id && !serverDeletedUserSet.has(su.id.toLowerCase())) {
        activeServerUserKeys.add(su.id.toLowerCase());
      }
      const em = (su.email || '').trim().toLowerCase();
      if (em && !serverDeletedUserSet.has(em)) activeServerUserKeys.add(em);
    });
    const cleanedDeletedUsers = Array.from(
      new Set([
        ...localDeletedUsers.filter((d) => !activeServerUserKeys.has(d)),
        ...serverDeletedUsers.map((x) => String(x).toLowerCase()),
      ])
    );
    if (JSON.stringify(cleanedDeletedUsers) !== JSON.stringify(localDeletedUsers)) {
      localDeletedUsers = cleanedDeletedUsers;
      saveToStorage(STORAGE_KEYS.DELETED_USERS, localDeletedUsers);
      changed = true;
    }

    let localDeletedMgrs = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_MANAGERS, []).map((d) =>
      String(d).toLowerCase()
    );
    const activeServerMgrKeys = new Set<string>();
    serverManagers.forEach((sm) => {
      if (sm.id && !serverDeletedMgrSet.has(sm.id.toLowerCase())) {
        activeServerMgrKeys.add(sm.id.toLowerCase());
      }
      if (sm.userId && !serverDeletedMgrSet.has(sm.userId.toLowerCase())) {
        activeServerMgrKeys.add(sm.userId.toLowerCase());
      }
      const em = (sm.email || '').trim().toLowerCase();
      if (em && !serverDeletedMgrSet.has(em)) activeServerMgrKeys.add(em);
    });
    const cleanedDeletedMgrs = Array.from(
      new Set([
        ...localDeletedMgrs.filter((d) => !activeServerMgrKeys.has(d)),
        ...serverDeletedManagers.map((x) => String(x).toLowerCase()),
      ])
    );
    if (JSON.stringify(cleanedDeletedMgrs) !== JSON.stringify(localDeletedMgrs)) {
      localDeletedMgrs = cleanedDeletedMgrs;
      saveToStorage(STORAGE_KEYS.DELETED_MANAGERS, localDeletedMgrs);
      changed = true;
    }

    const deletedUserSet = new Set(localDeletedUsers);
    const deletedMgrSet = new Set(localDeletedMgrs);
    const canReconcileUsers =
      inFlightUserUpserts.size === 0 &&
      inFlightUserDeletes.size === 0 &&
      lastLocalUserMutationAt <= pullStartedAt;

    // 0b. Reconcile local users with authoritative server users so all Chrome browsers show exact same count
    let localUsers = getAllUsers();
    let usersModified = false;

    const nonDeletedUsers = localUsers.filter((u) => {
      const isAdmin = u.id === 'user_admin' || u.role === 'super_admin';
      if (isAdmin) return true;
      return (
        !deletedUserSet.has(String(u.id).toLowerCase()) &&
        !deletedUserSet.has((u.email || '').trim().toLowerCase())
      );
    });
    if (nonDeletedUsers.length !== localUsers.length) {
      localUsers = nonDeletedUsers;
      usersModified = true;
    }

    if (canReconcileUsers && serverUsers.length > 0) {
      const reconciledById = new Map<string, User>();
      const reconciledByEmail = new Map<string, User>();
      const serverIdSet = new Set(serverUsers.map((u) => u.id));
      const serverEmailSet = new Set(
        serverUsers.map((u) => (u.email || '').trim().toLowerCase()).filter(Boolean)
      );

      // Preserve non-deleted local users in Admin sessions so a fresh Render deploy + new registration never drops prior users
      if (isAdminSession) {
        localUsers.forEach((lu) => {
          if (!lu?.id || !lu?.email) return;
          const emailKey = lu.email.trim().toLowerCase();
          const isSuperAdmin = lu.id === 'user_admin' || lu.role === 'super_admin';
          if (!isSuperAdmin && (deletedUserSet.has(lu.id.toLowerCase()) || deletedUserSet.has(emailKey))) {
            return;
          }
          const canonicalKey = isSuperAdmin ? 'user_admin' : lu.id;
          reconciledById.set(canonicalKey, lu);
          reconciledByEmail.set(emailKey, lu);
          if (!serverIdSet.has(lu.id) && !serverEmailSet.has(emailKey)) {
            shouldPushLocalDiffToServer = true;
          }
        });
      }

      serverUsers.forEach((su) => {
        if (!su?.id || !su?.email) return;
        const emailKey = su.email.trim().toLowerCase();
        const isSuperAdmin = su.id === 'user_admin' || su.role === 'super_admin';
        if (!isSuperAdmin && (deletedUserSet.has(su.id.toLowerCase()) || deletedUserSet.has(emailKey))) {
          return;
        }
        const lu =
          reconciledById.get(isSuperAdmin ? 'user_admin' : su.id) ||
          reconciledByEmail.get(emailKey) ||
          localUsers.find((u) => u.id === su.id || u.email.trim().toLowerCase() === emailKey);
        const mergedUser: User = isSuperAdmin
          ? {
              ...(lu || INITIAL_USERS[0]),
              ...su,
              id: 'user_admin',
              role: 'super_admin',
              name: su.name || lu?.name || 'MD Azizul Pramanik',
              email: 'clickdealeradmin@gmail.com',
              avatar:
                su.avatar ||
                lu?.avatar ||
                INITIAL_PLATFORM_SETTINGS.adminProfile.photo,
              password: su.password || lu?.password || 'Clickdealeradmin@#7080',
            }
          : lu
          ? (() => {
              const serverTs = su.updatedAt ? Date.parse(su.updatedAt) : 0;
              const localTs = lu.updatedAt ? Date.parse(lu.updatedAt) : 0;
              return serverTs >= localTs ? { ...lu, ...su } : { ...su, ...lu };
            })()
          : su;

        const canonicalKey = isSuperAdmin ? 'user_admin' : mergedUser.id;
        reconciledById.set(canonicalKey, mergedUser);
        reconciledByEmail.set(emailKey, mergedUser);
      });

      const nextUsers = Array.from(reconciledById.values());
      if (JSON.stringify(nextUsers) !== JSON.stringify(localUsers)) {
        localUsers = nextUsers;
        usersModified = true;
      }
    } else {
      serverUsers.forEach((su) => {
        if (!su?.id || !su?.email) return;
        const emailKey = su.email.trim().toLowerCase();
        if (deletedUserSet.has(su.id.toLowerCase()) || deletedUserSet.has(emailKey)) return;

        const idx = localUsers.findIndex(
          (u) => u.id === su.id || u.email.trim().toLowerCase() === emailKey
        );
        if (idx === -1) {
          localUsers.push(su);
          usersModified = true;
        } else {
          const lu = localUsers[idx];
          if (inFlightUserUpserts.has(lu.id) || inFlightUserUpserts.has(su.id)) {
            return;
          }
          const serverTs = su.updatedAt ? Date.parse(su.updatedAt) : 0;
          const localTs = lu.updatedAt ? Date.parse(lu.updatedAt) : 0;
          const isSuperAdmin = lu.id === 'user_admin' || lu.role === 'super_admin';
          const statusDiffers = su.status !== lu.status || su.role !== lu.role;
          const credDiffers = su.email !== lu.email || su.password !== lu.password;
          const profileDiffers = (su.avatar || '') !== (lu.avatar || '') || (su.name || '') !== (lu.name || '');
          const accessOrTeamDiffers =
            JSON.stringify(su.approvedOffers || []) !== JSON.stringify(lu.approvedOffers || []) ||
            JSON.stringify(su.pendingOffers || []) !== JSON.stringify(lu.pendingOffers || []) ||
            JSON.stringify(su.approvedSmartlinks || []) !== JSON.stringify(lu.approvedSmartlinks || []) ||
            JSON.stringify(su.pendingSmartlinks || []) !== JSON.stringify(lu.pendingSmartlinks || []) ||
            JSON.stringify(su.permissions || null) !== JSON.stringify(lu.permissions || null) ||
            JSON.stringify(su.balance || {}) !== JSON.stringify(lu.balance || {});
          if (
            serverTs > localTs ||
            statusDiffers ||
            (credDiffers && serverTs >= localTs) ||
            (accessOrTeamDiffers && serverTs >= localTs) ||
            (isSuperAdmin && profileDiffers && serverTs >= localTs)
          ) {
            localUsers[idx] = isSuperAdmin
              ? {
                  ...lu,
                  ...su,
                  id: 'user_admin',
                  role: 'super_admin',
                  name: su.name || lu.name || 'MD Azizul Pramanik',
                  email: 'clickdealeradmin@gmail.com',
                  avatar:
                    su.avatar ||
                    lu.avatar ||
                    INITIAL_PLATFORM_SETTINGS.adminProfile.photo,
                  password: su.password || lu.password || 'Clickdealeradmin@#7080',
                }
              : { ...lu, ...su };
            usersModified = true;
          }
        }
      });
    }

    if (usersModified) {
      saveToStorage(STORAGE_KEYS.USERS, localUsers);
      changed = true;
    }

    // 0c. Reconcile server managers with local browser store
    let localManagers = getAllManagers();
    let managersModified = false;
    const origin = getAppOrigin();

    const nonDeletedMgrs = localManagers.filter(
      (m) =>
        !deletedMgrSet.has(String(m.id).toLowerCase()) &&
        !deletedMgrSet.has(String(m.userId || '').toLowerCase()) &&
        !(m.email && deletedMgrSet.has(m.email.trim().toLowerCase()))
    );
    if (nonDeletedMgrs.length !== localManagers.length) {
      localManagers = nonDeletedMgrs;
      managersModified = true;
    }

    if (canReconcileUsers && serverUsers.length > 0) {
      const reconciledMgrsByKey = new Map<string, ManagerProfile>();
      const serverMgrKeys = new Set(serverManagers.map((m) => m.userId || m.id));

      if (isAdminSession) {
        localManagers.forEach((lm) => {
          if (!lm?.id || !lm?.userId) return;
          const emailKey = (lm.email || '').trim().toLowerCase();
          if (
            deletedMgrSet.has(lm.id.toLowerCase()) ||
            deletedMgrSet.has(lm.userId.toLowerCase()) ||
            (emailKey && deletedMgrSet.has(emailKey))
          ) {
            return;
          }
          const key = lm.userId || lm.id;
          reconciledMgrsByKey.set(key, lm);
          if (!serverMgrKeys.has(key)) {
            shouldPushLocalDiffToServer = true;
          }
        });
      }

      serverManagers.forEach((sm) => {
        if (!sm?.id || !sm?.userId) return;
        const emailKey = (sm.email || '').trim().toLowerCase();
        if (
          deletedMgrSet.has(sm.id.toLowerCase()) ||
          deletedMgrSet.has(sm.userId.toLowerCase()) ||
          (emailKey && deletedMgrSet.has(emailKey))
        ) {
          return;
        }
        const normalizedReferralUrl = sm.referralCode ? `${origin}/?ref=${sm.referralCode}` : sm.referralUrl;
        const lm =
          reconciledMgrsByKey.get(sm.userId || sm.id) ||
          localManagers.find(
            (m) =>
              m.userId === sm.userId ||
              m.id === sm.id ||
              (emailKey && (m.email || '').trim().toLowerCase() === emailKey)
          );
        const serverTs = sm.updatedAt ? Date.parse(sm.updatedAt) : 0;
        const localTs = lm?.updatedAt ? Date.parse(lm.updatedAt) : 0;
        const mergedMgr: ManagerProfile =
          lm && localTs > serverTs
            ? { ...sm, ...lm, referralUrl: normalizedReferralUrl }
            : { ...(lm || {}), ...sm, referralUrl: normalizedReferralUrl };
        reconciledMgrsByKey.set(mergedMgr.userId || mergedMgr.id, mergedMgr);
      });
      const nextMgrs = Array.from(reconciledMgrsByKey.values());
      if (JSON.stringify(nextMgrs) !== JSON.stringify(localManagers)) {
        localManagers = nextMgrs;
        managersModified = true;
      }
    } else {
      serverManagers.forEach((sm) => {
        if (!sm?.id || !sm?.userId) return;
        const emailKey = (sm.email || '').trim().toLowerCase();
        if (
          deletedMgrSet.has(sm.id.toLowerCase()) ||
          deletedMgrSet.has(sm.userId.toLowerCase()) ||
          (emailKey && deletedMgrSet.has(emailKey))
        ) {
          return;
        }

        const normalizedReferralUrl = sm.referralCode ? `${origin}/?ref=${sm.referralCode}` : sm.referralUrl;
        const normalizedSm: ManagerProfile = { ...sm, referralUrl: normalizedReferralUrl };

        const idx = localManagers.findIndex(
          (m) => m.userId === sm.userId || m.id === sm.id || (emailKey && (m.email || '').toLowerCase() === emailKey)
        );
        if (idx === -1) {
          localManagers.push(normalizedSm);
          managersModified = true;
        } else {
          const lm = localManagers[idx];
          const serverTs = sm.updatedAt ? Date.parse(sm.updatedAt) : 0;
          const localTs = lm.updatedAt ? Date.parse(lm.updatedAt) : 0;
          if (serverTs > localTs) {
            localManagers[idx] = { ...lm, ...normalizedSm };
            managersModified = true;
          }
        }
      });
    }

    // Keep assignedPublisherCount accurate against merged users
    const refreshedUsers = usersModified ? localUsers : getAllUsers();
    localManagers.forEach((m) => {
      const accurateCount = refreshedUsers.filter(
        (u) =>
          u.role === 'publisher' &&
          (u.assignedManagerId === m.userId || u.referredByManagerId === m.userId)
      ).length;
      if (m.assignedPublisherCount !== accurateCount) {
        m.assignedPublisherCount = accurateCount;
        managersModified = true;
      }
    });

    if (managersModified) {
      saveToStorage(STORAGE_KEYS.MANAGERS, localManagers);
      changed = true;
    }

    // 0d. Sync platform settings (brandLogo, brandName, brandTagline, adminProfile photo, registrationMode, etc.)
    const authUser = getAuthenticatedUser();
    const localSettings = getPlatformSettings();
    const serverSettings =
      payload.platformSettings && typeof payload.platformSettings === 'object'
        ? (payload.platformSettings as Partial<PlatformSettings>)
        : undefined;

    if (serverSettings) {
      const serverSettingsTs = serverSettings.updatedAt ? Date.parse(serverSettings.updatedAt) : 0;
      const localSettingsTs = localSettings.updatedAt ? Date.parse(localSettings.updatedAt) : 0;
      const shouldAdoptServerSettings =
        authUser?.role !== 'super_admin' || !localSettingsTs || serverSettingsTs > localSettingsTs;

      if (shouldAdoptServerSettings) {
        const mergedSettings: PlatformSettings = {
          ...localSettings,
          ...serverSettings,
          adminProfile: {
            ...localSettings.adminProfile,
            ...(serverSettings.adminProfile || {}),
          },
          registrationMode:
            payload.registrationMode === 'auto_approval' || payload.registrationMode === 'manual_approval'
              ? payload.registrationMode
              : serverSettings.registrationMode || localSettings.registrationMode,
        };
        if (JSON.stringify(mergedSettings) !== JSON.stringify(localSettings)) {
          saveToStorage(STORAGE_KEYS.SETTINGS, mergedSettings);
          changed = true;
        }
      }
    } else if (payload.registrationMode === 'auto_approval' || payload.registrationMode === 'manual_approval') {
      if (localSettings.registrationMode !== payload.registrationMode) {
        saveToStorage(STORAGE_KEYS.SETTINGS, {
          ...localSettings,
          registrationMode: payload.registrationMode,
        });
        changed = true;
      }
    }

    // Also keep settings.adminProfile aligned with server Super Admin user avatar/name if newer
    const serverSuperAdmin = serverUsers.find((u) => u.id === 'user_admin' || u.role === 'super_admin');
    if (serverSuperAdmin) {
      const currentSettingsAfterMerge = getPlatformSettings();
      const adminTs = serverSuperAdmin.updatedAt ? Date.parse(serverSuperAdmin.updatedAt) : 0;
      const settingsTs = currentSettingsAfterMerge.updatedAt
        ? Date.parse(currentSettingsAfterMerge.updatedAt)
        : 0;
      if (
        (authUser?.role !== 'super_admin' || !settingsTs || adminTs > settingsTs) &&
        serverSuperAdmin.avatar &&
        currentSettingsAfterMerge.adminProfile?.photo !== serverSuperAdmin.avatar
      ) {
        saveToStorage(STORAGE_KEYS.SETTINGS, {
          ...currentSettingsAfterMerge,
          adminProfile: {
            ...currentSettingsAfterMerge.adminProfile,
            photo: serverSuperAdmin.avatar,
            fullName: serverSuperAdmin.name || currentSettingsAfterMerge.adminProfile.fullName,
          },
        });
        changed = true;
      }
    }

    const canSyncCatalog = inFlightConfigSyncs === 0 && lastLocalCatalogMutationAt <= pullStartedAt;
    if (canSyncCatalog) {
      const localDeletedOffers = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_OFFERS, []);
      const mergedDeletedOffers = Array.from(new Set([...localDeletedOffers, ...serverDeletedOffers]));
      if (JSON.stringify(mergedDeletedOffers) !== JSON.stringify(localDeletedOffers)) {
        saveToStorage(STORAGE_KEYS.DELETED_OFFERS, mergedDeletedOffers);
        changed = true;
      }
      const deletedOfferSet = new Set(mergedDeletedOffers);

      const localDeletedSmartlinks = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SMARTLINKS, []);
      const mergedDeletedSmartlinks = Array.from(new Set([...localDeletedSmartlinks, ...serverDeletedSmartlinks]));
      if (JSON.stringify(mergedDeletedSmartlinks) !== JSON.stringify(localDeletedSmartlinks)) {
        saveToStorage(STORAGE_KEYS.DELETED_SMARTLINKS, mergedDeletedSmartlinks);
        changed = true;
      }
      const deletedSmartlinkSet = new Set(mergedDeletedSmartlinks);

      const mergeCatalogItems = <T extends { id: string; updatedAt?: string; createdAt?: string }>(
        localList: T[],
        serverList: T[],
        deletedSet: Set<string>,
        preferServerDirectly: boolean
      ): T[] => {
        const cleanServer = serverList.filter((item) => item?.id && !deletedSet.has(item.id));
        if (preferServerDirectly) {
          return cleanServer;
        }
        const map = new Map<string, T>();
        localList.forEach((item) => {
          if (!item?.id || deletedSet.has(item.id)) return;
          map.set(item.id, item);
        });
        cleanServer.forEach((sItem) => {
          const existing = map.get(sItem.id);
          if (!existing) {
            map.set(sItem.id, sItem);
          } else {
            const existingTs = existing.updatedAt
              ? Date.parse(existing.updatedAt)
              : existing.createdAt
              ? Date.parse(existing.createdAt)
              : 0;
            const serverTs = sItem.updatedAt
              ? Date.parse(sItem.updatedAt)
              : sItem.createdAt
              ? Date.parse(sItem.createdAt)
              : 0;
            if (serverTs >= existingTs) {
              map.set(sItem.id, { ...existing, ...sItem });
            }
          }
        });
        return Array.from(map.values());
      };

      const isNonAdminUser = authUser?.role !== 'super_admin';

      if (payload.hasAdminSyncedCatalog && serverOffers) {
        const localOffers = getAllOffers();
        const nextOffers = mergeCatalogItems(localOffers, serverOffers, deletedOfferSet, isNonAdminUser);
        if (JSON.stringify(localOffers) !== JSON.stringify(nextOffers)) {
          saveToStorage(STORAGE_KEYS.OFFERS, nextOffers);
          changed = true;
        }
      } else if (deletedOfferSet.size > 0) {
        const localOffers = getAllOffers();
        const filteredOffers = localOffers.filter((o) => !deletedOfferSet.has(o.id));
        if (filteredOffers.length !== localOffers.length) {
          saveToStorage(STORAGE_KEYS.OFFERS, filteredOffers);
          changed = true;
        }
      }

      if (payload.hasAdminSyncedCatalog && serverSmartlinks) {
        const localSmartlinks = getAllSmartlinks();
        const nextSmartlinks = mergeCatalogItems(
          localSmartlinks,
          serverSmartlinks,
          deletedSmartlinkSet,
          isNonAdminUser
        );
        if (JSON.stringify(localSmartlinks) !== JSON.stringify(nextSmartlinks)) {
          saveToStorage(STORAGE_KEYS.SMARTLINKS, nextSmartlinks);
          changed = true;
        }
      } else if (deletedSmartlinkSet.size > 0) {
        const localSmartlinks = getAllSmartlinks();
        const filteredSmartlinks = localSmartlinks.filter((s) => !deletedSmartlinkSet.has(s.id));
        if (filteredSmartlinks.length !== localSmartlinks.length) {
          saveToStorage(STORAGE_KEYS.SMARTLINKS, filteredSmartlinks);
          changed = true;
        }
      }
    }

    // 1. Merge new server-recorded clicks
    const localClicks = getAllClicks();
    const existingClickIds = new Set(localClicks.map((c) => c.clickId));
    const newClicks = serverClicks.filter((c) => c.clickId && !existingClickIds.has(c.clickId));

    if (newClicks.length > 0) {
      const mergedClicks = [...newClicks, ...localClicks].slice(0, 1000);
      saveToStorage(STORAGE_KEYS.CLICKS, mergedClicks);

      // Increment counters on smartlinks & offers
      const smartlinks = getAllSmartlinks();
      const offers = getAllOffers();
      let slChanged = false;
      let offChanged = false;

      newClicks.forEach((clk) => {
        const sl = smartlinks.find((s) => s.id === clk.offerId || s.smartlinkCode === clk.offerId);
        if (sl) {
          sl.totalClicks = (sl.totalClicks || 0) + 1;
          slChanged = true;
        }
        const off = offers.find((o) => o.id === clk.offerId || o.offerCode === clk.offerId);
        if (off) {
          off.hits += 1;
          off.clicks += 1;
          off.uniqueClicks += 1;
          offChanged = true;
        }
      });

      if (slChanged) saveToStorage(STORAGE_KEYS.SMARTLINKS, smartlinks);
      if (offChanged) saveToStorage(STORAGE_KEYS.OFFERS, offers);
      changed = true;
    }

    // 2. Merge new server-recorded conversions & credit publisher balances
    const localConversions = getAllConversions();
    const existingConvKeys = new Set([
      ...localConversions.map((c) => c.id),
      ...localConversions.map((c) => c.clickId),
    ]);
    const newConversions = serverConversions.filter(
      (cnv) => !existingConvKeys.has(cnv.id) && !existingConvKeys.has(cnv.clickId)
    );

    if (newConversions.length > 0) {
      const mergedConversions = [...newConversions, ...localConversions].slice(0, 1000);
      saveToStorage(STORAGE_KEYS.CONVERSIONS, mergedConversions);

      // Mark clicks converted
      const updatedClicks = getAllClicks();
      let clicksMarked = false;
      newConversions.forEach((cnv) => {
        const clk = updatedClicks.find((c) => c.clickId === cnv.clickId);
        if (clk && !clk.converted) {
          clk.converted = true;
          clicksMarked = true;
        }
      });
      if (clicksMarked) saveToStorage(STORAGE_KEYS.CLICKS, updatedClicks);

      // Update balances, smartlinks, offers, ledger
      const users = getAllUsers();
      const ledger = getFinancialLedger();
      const smartlinks = getAllSmartlinks();
      const offers = getAllOffers();
      let usersChanged = false;
      let ledgerChanged = false;
      let slChanged = false;
      let offChanged = false;

      newConversions.forEach((cnv) => {
        const pub = users.find((u) => u.id === cnv.publisherId);
        if (pub) {
          if (cnv.status === 'approved') {
            pub.balance.total += cnv.payout;
            pub.balance.available += cnv.payout;
            ledger.unshift({
              id: `led_srv_${cnv.id}`,
              publisherId: pub.id,
              publisherName: pub.name,
              type: 'credit_conversion',
              amount: cnv.payout,
              balanceAfter: pub.balance.available,
              referenceId: cnv.id,
              description: `S2S Postback Conversion on ${cnv.offerName} (TXID: ${cnv.txid})`,
              timestamp: cnv.timestamp,
              performedBy: 'S2S Postback Receiver',
            });
            ledgerChanged = true;
          } else if (cnv.status === 'pending') {
            pub.balance.pending += cnv.payout;
          }
          pub.updatedAt = new Date().toISOString();
          usersChanged = true;
        }

        const sl = smartlinks.find((s) => s.id === cnv.offerId || s.smartlinkCode === cnv.offerId);
        if (sl) {
          sl.totalConversions = (sl.totalConversions || 0) + 1;
          if (cnv.status === 'approved') {
            sl.totalRevenue = Number(((sl.totalRevenue || 0) + cnv.payout).toFixed(2));
          }
          slChanged = true;
        }

        const off = offers.find((o) => o.id === cnv.offerId || o.offerCode === cnv.offerId);
        if (off) {
          off.conversions += 1;
          if (cnv.status === 'approved') {
            off.revenue = Number((off.revenue + cnv.payout).toFixed(2));
          }
          off.cr = Number(((off.conversions / Math.max(off.clicks, 1)) * 100).toFixed(2));
          off.epc = Number((off.revenue / Math.max(off.clicks, 1)).toFixed(2));
          offChanged = true;
        }
      });

      if (usersChanged) saveToStorage(STORAGE_KEYS.USERS, users);
      if (ledgerChanged) saveToStorage(STORAGE_KEYS.LEDGER, ledger);
      if (slChanged) saveToStorage(STORAGE_KEYS.SMARTLINKS, smartlinks);
      if (offChanged) saveToStorage(STORAGE_KEYS.OFFERS, offers);
      changed = true;
    }

    // 3. Merge server Live Chat conversations & messages
    const localDeletedConvos = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_CONVERSATIONS, []);
    const mergedDeletedConvos = Array.from(new Set([...localDeletedConvos, ...serverDeletedConversations]));
    if (JSON.stringify(mergedDeletedConvos) !== JSON.stringify(localDeletedConvos)) {
      saveToStorage(STORAGE_KEYS.DELETED_CONVERSATIONS, mergedDeletedConvos);
      changed = true;
    }
    const deletedConvSet = new Set(mergedDeletedConvos);

    const rawServerConvos: Conversation[] = Array.isArray(payload.conversations) ? payload.conversations : [];
    const serverConvos = rawServerConvos.filter((c) => c?.id && !deletedConvSet.has(c.id));
    const rawServerMessages: LiveChatMessage[] = Array.isArray(payload.messages) ? payload.messages : [];
    const serverMessages = rawServerMessages.filter((m) => m?.id && !deletedConvSet.has(m.conversationId));

    const localConvos = getConversations().filter((c) => !deletedConvSet.has(c.id));
    if (localConvos.length !== getConversations().length) {
      saveToStorage(STORAGE_KEYS.CONVERSATIONS, localConvos);
      changed = true;
    }

    if (serverConvos.length > 0) {
      let convModified = false;
      serverConvos.forEach((sc) => {
        if (!sc?.id || !Array.isArray(sc.participants) || deletedConvSet.has(sc.id)) return;
        const pSet = new Set(sc.participants);
        const idx = localConvos.findIndex(
          (lc) =>
            lc.id === sc.id ||
            (lc.participants.length === pSet.size && lc.participants.every((p) => pSet.has(p)))
        );
        if (idx === -1) {
          localConvos.push(sc);
          convModified = true;
        } else {
          const lc = localConvos[idx];
          const sTs = sc.lastMessageTimestamp ? Date.parse(sc.lastMessageTimestamp) : 0;
          const lTs = lc.lastMessageTimestamp ? Date.parse(lc.lastMessageTimestamp) : 0;
          if (sTs > lTs || lc.id !== sc.id) {
            localConvos[idx] = {
              ...lc,
              ...sc,
              participantMeta: { ...(lc.participantMeta || {}), ...(sc.participantMeta || {}) },
              lastMessage: sTs >= lTs ? sc.lastMessage : lc.lastMessage,
              lastMessageTimestamp: sTs >= lTs ? sc.lastMessageTimestamp : lc.lastMessageTimestamp,
            };
            convModified = true;
          }
        }
      });
      if (convModified) {
        localConvos.sort(
          (a, b) => Date.parse(b.lastMessageTimestamp || '0') - Date.parse(a.lastMessageTimestamp || '0')
        );
        saveToStorage(STORAGE_KEYS.CONVERSATIONS, localConvos);
        changed = true;
      }
    }

    if (serverMessages.length > 0) {
      const localMsgs = getMessages().filter((m) => !deletedConvSet.has(m.conversationId));
      const existingMsgIds = new Set(localMsgs.map((m) => m.id));
      const newMsgs = serverMessages.filter((m) => m?.id && !existingMsgIds.has(m.id) && !deletedConvSet.has(m.conversationId));
      if (newMsgs.length > 0) {
        const mergedMsgs = [...localMsgs, ...newMsgs].sort(
          (a, b) => Date.parse(a.timestamp || '0') - Date.parse(b.timestamp || '0')
        );
        saveToStorage(STORAGE_KEYS.MESSAGES, mergedMsgs.slice(-2000));
        changed = true;
      }
    }

    // 4. Reconcile Saved Payment Methods, Payment Requests & Ledger across browsers
    const serverDeletedSavedIds: string[] = Array.isArray(payload.deletedSavedMethodIds)
      ? payload.deletedSavedMethodIds
      : [];
    const localDeletedSavedIds = loadFromStorage<string[]>(STORAGE_KEYS.DELETED_SAVED_METHODS, []);
    const mergedDeletedSavedIds = Array.from(new Set([...localDeletedSavedIds, ...serverDeletedSavedIds]));
    if (JSON.stringify(mergedDeletedSavedIds) !== JSON.stringify(localDeletedSavedIds)) {
      saveToStorage(STORAGE_KEYS.DELETED_SAVED_METHODS, mergedDeletedSavedIds);
      changed = true;
    }
    const deletedSavedSet = new Set(mergedDeletedSavedIds);

    const serverSavedMethods: SavedPaymentMethod[] = Array.isArray(payload.savedPaymentMethods)
      ? payload.savedPaymentMethods
      : [];
    if (lastLocalSavedMethodMutationAt <= pullStartedAt) {
      const localSavedMethods = getSavedPaymentMethods();
      const mapSaved = new Map<string, SavedPaymentMethod>();
      localSavedMethods.forEach((m) => {
        if (m?.id && !deletedSavedSet.has(m.id)) {
          mapSaved.set(m.id, m);
        }
      });
      serverSavedMethods.forEach((sm) => {
        if (!sm?.id || deletedSavedSet.has(sm.id)) return;
        const existing = mapSaved.get(sm.id);
        if (!existing) {
          mapSaved.set(sm.id, sm);
        } else {
          const existingTs = Date.parse(existing.updatedAt || existing.reviewedAt || existing.createdAt || '0') || 0;
          const serverTs = Date.parse(sm.updatedAt || sm.reviewedAt || sm.createdAt || '0') || 0;
          if (serverTs >= existingTs) {
            mapSaved.set(sm.id, { ...existing, ...sm });
          }
        }
      });
      const nextSaved = Array.from(mapSaved.values()).sort(
        (a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0')
      );
      if (JSON.stringify(nextSaved) !== JSON.stringify(localSavedMethods)) {
        saveToStorage(STORAGE_KEYS.SAVED_PAYMENT_METHODS, nextSaved);
        changed = true;
      }
    }

    const serverPayments: PaymentRequest[] = Array.isArray(payload.payments) ? payload.payments : [];
    const serverLedger: FinancialLedgerEntry[] = Array.isArray(payload.ledger) ? payload.ledger : [];
    if (lastLocalPaymentMutationAt <= pullStartedAt) {
      if (serverPayments.length > 0) {
        const localPayments = getPaymentRequests();
        const payMap = new Map<string, PaymentRequest>();
        localPayments.forEach((p) => {
          if (p?.id) payMap.set(p.id, p);
        });
        serverPayments.forEach((sp) => {
          if (!sp?.id) return;
          const existing = payMap.get(sp.id);
          if (!existing) {
            payMap.set(sp.id, sp);
          } else {
            const existingTs = Date.parse(existing.updatedAt || existing.processedAt || existing.requestedAt || '0') || 0;
            const serverTs = Date.parse(sp.updatedAt || sp.processedAt || sp.requestedAt || '0') || 0;
            if (serverTs >= existingTs) {
              payMap.set(sp.id, { ...existing, ...sp });
            }
          }
        });
        const nextPayments = Array.from(payMap.values()).sort(
          (a, b) => Date.parse(b.requestedAt || '0') - Date.parse(a.requestedAt || '0')
        );
        if (JSON.stringify(nextPayments) !== JSON.stringify(localPayments)) {
          saveToStorage(STORAGE_KEYS.PAYMENTS, nextPayments);
          changed = true;
        }
      }

      if (serverLedger.length > 0) {
        const localLedger = getFinancialLedger();
        const ledMap = new Map<string, FinancialLedgerEntry>();
        localLedger.forEach((l) => {
          if (l?.id) ledMap.set(l.id, l);
        });
        serverLedger.forEach((sl) => {
          if (sl?.id && !ledMap.has(sl.id)) {
            ledMap.set(sl.id, sl);
          }
        });
        const nextLedger = Array.from(ledMap.values())
          .sort((a, b) => Date.parse(b.timestamp || '0') - Date.parse(a.timestamp || '0'))
          .slice(0, 1000);
        if (JSON.stringify(nextLedger) !== JSON.stringify(localLedger)) {
          saveToStorage(STORAGE_KEYS.LEDGER, nextLedger);
          changed = true;
        }
      }
      const serverInvoices: Invoice[] = Array.isArray(payload.invoices) ? payload.invoices : [];
      if (serverInvoices.length > 0) {
        const localInvoices = getAllInvoices();
        const invMap = new Map<string, Invoice>();
        localInvoices.forEach((inv) => {
          if (inv?.id) invMap.set(inv.id, inv);
        });
        serverInvoices.forEach((sinv) => {
          if (!sinv?.id) return;
          const existing = invMap.get(sinv.id);
          if (!existing) {
            invMap.set(sinv.id, sinv);
          } else {
            const exTs = Date.parse(existing.approvedAt || existing.createdAt || '0') || 0;
            const svTs = Date.parse(sinv.approvedAt || sinv.createdAt || '0') || 0;
            if (svTs >= exTs) {
              invMap.set(sinv.id, { ...existing, ...sinv });
            }
          }
        });
        const nextInvoices = Array.from(invMap.values()).sort(
          (a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0')
        );
        if (JSON.stringify(nextInvoices) !== JSON.stringify(localInvoices)) {
          saveToStorage(STORAGE_KEYS.INVOICES, nextInvoices);
          changed = true;
        }
      }
    }

    // 5. Reconcile tracked devices & lock status across browsers
    const serverDevices: TrackedDevice[] = Array.isArray(payload.devices) ? payload.devices : [];
    if (lastLocalDeviceMutationAt <= pullStartedAt && serverDevices.length > 0) {
      const localDevices = getAllDevices();
      const devMap = new Map<string, TrackedDevice>();
      localDevices.forEach((d) => {
        if (d?.id) devMap.set(d.id, d);
      });
      serverDevices.forEach((sd) => {
        if (!sd?.id) return;
        const existing = devMap.get(sd.id);
        if (!existing) {
          devMap.set(sd.id, sd);
        } else {
          const exTs = Date.parse(existing.updatedAt || existing.lastSeenAt || existing.createdAt || '0') || 0;
          const svTs = Date.parse(sd.updatedAt || sd.lastSeenAt || sd.createdAt || '0') || 0;
          const mergedUserIds = Array.from(new Set([...(existing.userIds || []), ...(sd.userIds || [])]));
          const mergedEmails = Array.from(new Set([...(existing.userEmails || []), ...(sd.userEmails || [])]));
          const winner = svTs >= exTs ? { ...existing, ...sd } : { ...sd, ...existing };
          devMap.set(sd.id, {
            ...winner,
            userIds: mergedUserIds,
            userEmails: mergedEmails,
            accountCount: Math.max(mergedUserIds.length, mergedEmails.length, Number(winner.accountCount || 0)),
          });
        }
      });
      const nextDevices = Array.from(devMap.values());
      if (JSON.stringify(nextDevices) !== JSON.stringify(localDevices)) {
        saveToStorage(STORAGE_KEYS.DEVICES, nextDevices);
        changed = true;
      }
    }

    if (changed) {
      notifyListeners();
    }
    if (shouldPushLocalDiffToServer && isAdminSession && inFlightConfigSyncs === 0) {
      void syncConfigToServer(true);
    }
  } catch {
    // Ignore transient network errors
  }
}

export function getPublicNetworkStats(): {
  totalUsers: number;
  totalManagers: number;
  totalPaidUSD: number;
  totalCountries: number;
} {
  const users = getAllUsers();
  const managers = getAllManagers();
  const payments = getPaymentRequests();
  const offers = getAllOffers();

  const totalUsers = users.filter((u) => u.role === 'publisher').length;
  const managerIdSet = new Set<string>([
    ...users.filter((u) => u.role === 'manager').map((u) => u.id),
    ...managers.map((m) => m.userId || m.id),
  ]);
  const totalManagers = managerIdSet.size;

  const userPaidSum = users
    .filter((u) => u.role !== 'super_admin')
    .reduce((sum, u) => sum + Number(u.balance?.paid || 0), 0);
  const paymentPaidSum = payments
    .filter((p) => p.status === 'paid' || p.status === 'approved')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const countrySet = new Set<string>();
  offers
    .filter((o) => o.status === 'active')
    .forEach((o) => {
      (o.countries || []).forEach((c) => {
        const clean = String(c || '').trim().toUpperCase();
        if (clean) countrySet.add(clean);
      });
    });

  return {
    totalUsers,
    totalManagers,
    totalPaidUSD: Number(Math.max(userPaidSum, paymentPaidSum).toFixed(2)),
    totalCountries: countrySet.size,
  };
}

export interface PlatformSnapshotPayload {
  version: number;
  exportedAt: string;
  data: Record<string, unknown>;
}

const SNAPSHOT_KEYS: string[] = [
  STORAGE_KEYS.USERS,
  STORAGE_KEYS.MANAGERS,
  STORAGE_KEYS.OFFERS,
  STORAGE_KEYS.SMARTLINKS,
  STORAGE_KEYS.CLICKS,
  STORAGE_KEYS.CONVERSIONS,
  STORAGE_KEYS.PAYMENTS,
  STORAGE_KEYS.SAVED_PAYMENT_METHODS,
  STORAGE_KEYS.LEDGER,
  STORAGE_KEYS.INVOICES,
  STORAGE_KEYS.CONVERSATIONS,
  STORAGE_KEYS.MESSAGES,
  STORAGE_KEYS.AUDIT_LOGS,
  STORAGE_KEYS.SETTINGS,
  STORAGE_KEYS.DEVICES,
  STORAGE_KEYS.DELETED_USERS,
  STORAGE_KEYS.DELETED_MANAGERS,
  STORAGE_KEYS.DELETED_OFFERS,
  STORAGE_KEYS.DELETED_SMARTLINKS,
  STORAGE_KEYS.DELETED_CONVERSATIONS,
  STORAGE_KEYS.DELETED_SAVED_METHODS,
];

export function exportPlatformSnapshot(): PlatformSnapshotPayload {
  const data: Record<string, unknown> = {};
  SNAPSHOT_KEYS.forEach((key) => {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      try {
        data[key] = JSON.parse(raw);
      } catch {
        data[key] = raw;
      }
    }
  });
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function importPlatformSnapshot(
  rawPayload: unknown
): Promise<{ success: boolean; restoredKeys: number; error?: string }> {
  if (!rawPayload || typeof rawPayload !== 'object') {
    return { success: false, restoredKeys: 0, error: 'অবৈধ ব্যাকআপ ফাইল ফরম্যাট।' };
  }
  const obj = rawPayload as Record<string, unknown>;
  const dataMap =
    obj.data && typeof obj.data === 'object'
      ? (obj.data as Record<string, unknown>)
      : obj;

  let restoredKeys = 0;
  SNAPSHOT_KEYS.forEach((key) => {
    if (key in dataMap && dataMap[key] !== undefined) {
      localStorage.setItem(key, JSON.stringify(dataMap[key]));
      restoredKeys += 1;
    }
  });

  if (restoredKeys === 0) {
    return {
      success: false,
      restoredKeys: 0,
      error: 'ব্যাকআপ ফাইলে কোনো সংরক্ষিত ডেটা পাওয়া যায়নি।',
    };
  }

  notifyListeners();
  await syncConfigToServer(true);
  return { success: true, restoredKeys };
}

export function resetDatabase() {
  console.log('DEBUG: Force resetting database...');
  localStorage.clear();
  window.location.href = window.location.origin;
}
