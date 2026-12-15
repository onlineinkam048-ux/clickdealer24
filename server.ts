import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ServerSmartlink {
  id: string;
  smartlinkCode: string;
  name: string;
  externalBaseUrl?: string;
  fallbackUrl?: string;
  status?: string;
  epc?: number;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

interface ServerOffer {
  id: string;
  offerCode: string;
  name: string;
  offerUrl?: string;
  trackingUrlTemplate?: string;
  payout?: number;
  currency?: string;
  approvalMode?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

interface ServerUser {
  id: string;
  accountNumber?: number;
  name: string;
  email?: string;
  password?: string;
  role: string;
  status?: string;
  avatar?: string;
  accountType?: string;
  country?: string;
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
  balance?: { total: number; paid: number; available: number; pending: number };
  isOnline?: boolean;
  createdAt?: string;
  updatedAt?: string;
  statusReason?: string;
  approvedOffers?: string[];
  pendingOffers?: any[];
  approvedSmartlinks?: string[];
  pendingSmartlinks?: any[];
  deviceId?: string;
  hardwareHash?: string;
  deviceLabel?: string;
  registrationIp?: string;
  [key: string]: any;
}

interface ServerTrackedDevice {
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

interface ServerManagerProfile {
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
  status: string;
  totalTeamRevenue: number;
  updatedAt?: string;
  [key: string]: any;
}

interface ServerClick {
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
  destinationUrl?: string;
}

interface ServerConversion {
  id: string;
  clickId: string;
  offerId: string;
  offerName: string;
  publisherId: string;
  publisherName: string;
  managerId?: string;
  payout: number;
  currency: string;
  status: 'approved' | 'pending' | 'rejected';
  txid: string;
  country: string;
  ip: string;
  device?: string;
  trafficSource?: string;
  sub1?: string;
  timestamp: string;
  approvedAt?: string;
  isAutoApproved?: boolean;
  source?: string;
}

interface TrackingDB {
  smartlinks: ServerSmartlink[];
  offers: ServerOffer[];
  users: ServerUser[];
  managers: ServerManagerProfile[];
  deletedUsers: string[];
  deletedManagers: string[];
  deletedOffers?: string[];
  deletedSmartlinks?: string[];
  deletedConversations?: string[];
  hasAdminSyncedCatalog?: boolean;
  registrationMode?: 'manual_approval' | 'auto_approval';
  platformSettings?: Record<string, any>;
  conversations?: Record<string, any>[];
  messages?: Record<string, any>[];
  savedPaymentMethods?: Record<string, any>[];
  deletedSavedMethodIds?: string[];
  payments?: Record<string, any>[];
  ledger?: Record<string, any>[];
  invoices?: Record<string, any>[];
  devices?: ServerTrackedDevice[];
  clicks: ServerClick[];
  conversions: ServerConversion[];
  lastDailyResetAsiaDhaka?: string;
  autoDailyMidnightReset?: boolean;
  hasBootstrappedData?: boolean;
}

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : fs.existsSync('/var/data')
  ? '/var/data'
  : path.join(__dirname, '.data');
const DB_FILE = path.join(DATA_DIR, 'tracking-db.json');

function getAsiaDhakaDateString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

let memoryDb: TrackingDB = {
  smartlinks: [],
  offers: [],
  users: [],
  managers: [],
  deletedUsers: [],
  deletedManagers: [],
  deletedOffers: [],
  deletedSmartlinks: [],
  deletedConversations: [],
  hasAdminSyncedCatalog: false,
  registrationMode: 'manual_approval',
  platformSettings: undefined,
  conversations: [],
  messages: [],
  savedPaymentMethods: [],
  deletedSavedMethodIds: [],
  payments: [],
  ledger: [],
  invoices: [],
  devices: [],
  clicks: [],
  conversions: [],
  lastDailyResetAsiaDhaka: getAsiaDhakaDateString(),
  autoDailyMidnightReset: true,
  hasBootstrappedData: false,
};

function checkServerDailyReset(db: TrackingDB): boolean {
  const dhakaDate = getAsiaDhakaDateString();
  if (!db.lastDailyResetAsiaDhaka) {
    db.lastDailyResetAsiaDhaka = dhakaDate;
    return true;
  }
  if (db.autoDailyMidnightReset !== false && db.lastDailyResetAsiaDhaka !== dhakaDate) {
    db.clicks = [];
    db.conversions = [];
    db.lastDailyResetAsiaDhaka = dhakaDate;
    console.log(`[SERVER] Automatic 12:00 AM Asia/Dhaka zero reset executed for ${dhakaDate}`);
    return true;
  }
  return false;
}

let dbLoadedFromFile = false;

const DEFAULT_SUPER_ADMIN: ServerUser = {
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
};

function dedupeServerUsers(list: ServerUser[], deletedSetLower: Set<string>): ServerUser[] {
  const byEmail = new Map<string, ServerUser>();
  const byId = new Map<string, ServerUser>();

  list.forEach((raw) => {
    if (!raw?.id) return;
    const isAdmin = raw.id === 'user_admin' || raw.role === 'super_admin';
    const idLower = String(raw.id).toLowerCase();
    const emailKey = String(raw.email || '').trim().toLowerCase();

    if (!isAdmin && (deletedSetLower.has(idLower) || (emailKey && deletedSetLower.has(emailKey)))) {
      return;
    }

    const normalized: ServerUser = isAdmin
      ? {
          ...DEFAULT_SUPER_ADMIN,
          ...raw,
          id: 'user_admin',
          role: 'super_admin',
          email: 'clickdealeradmin@gmail.com',
          password: raw.password || DEFAULT_SUPER_ADMIN.password,
        }
      : raw;

    const existing = byId.get(normalized.id) || (emailKey && byEmail.get(emailKey));
    if (!existing) {
      byId.set(normalized.id, normalized);
      if (emailKey) byEmail.set(emailKey, normalized);
    } else {
      const existingTs = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
      const incomingTs = normalized.updatedAt ? Date.parse(normalized.updatedAt) : 0;
      if (incomingTs >= existingTs) {
        const prevEmailKey = String(existing.email || '').trim().toLowerCase();
        if (prevEmailKey && prevEmailKey !== emailKey) {
          byEmail.delete(prevEmailKey);
        }
        const merged = { ...existing, ...normalized, id: existing.id };
        byId.set(merged.id, merged);
        if (emailKey) byEmail.set(emailKey, merged);
      }
    }
  });

  if (!byId.has('user_admin')) {
    byId.set('user_admin', { ...DEFAULT_SUPER_ADMIN });
  }

  return Array.from(byId.values());
}

function dedupeServerManagers(
  list: ServerManagerProfile[],
  deletedMgrSetLower: Set<string>
): ServerManagerProfile[] {
  const byKey = new Map<string, ServerManagerProfile>();
  const byEmail = new Map<string, ServerManagerProfile>();

  list.forEach((m) => {
    if (!m?.id) return;
    const idLower = String(m.id).toLowerCase();
    const userIdLower = String(m.userId || '').toLowerCase();
    const emailKey = String(m.email || '').trim().toLowerCase();
    if (
      deletedMgrSetLower.has(idLower) ||
      (userIdLower && deletedMgrSetLower.has(userIdLower)) ||
      (emailKey && deletedMgrSetLower.has(emailKey))
    ) {
      return;
    }
    const key = m.userId || m.id;
    const existing = byKey.get(key) || (emailKey && byEmail.get(emailKey));
    if (!existing) {
      byKey.set(key, m);
      if (emailKey) byEmail.set(emailKey, m);
    } else {
      const existingTs = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
      const incomingTs = m.updatedAt ? Date.parse(m.updatedAt) : 0;
      if (incomingTs >= existingTs) {
        const prevEmailKey = String(existing.email || '').trim().toLowerCase();
        if (prevEmailKey && prevEmailKey !== emailKey) {
          byEmail.delete(prevEmailKey);
        }
        const merged = { ...existing, ...m };
        byKey.set(merged.userId || merged.id, merged);
        if (emailKey) byEmail.set(emailKey, merged);
      }
    }
  });

  return Array.from(byKey.values());
}

function loadDb(): TrackingDB {
  if (!dbLoadedFromFile) {
    dbLoadedFromFile = true;
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<TrackingDB>;
        const loadedSmartlinks =
          Array.isArray(parsed.smartlinks)
            ? parsed.smartlinks
            : [];
        const loadedOffers =
          Array.isArray(parsed.offers)
            ? parsed.offers
            : [];
        const loadedDeletedOffers = Array.isArray(parsed.deletedOffers) ? parsed.deletedOffers : [];
        const loadedDeletedSmartlinks = Array.isArray(parsed.deletedSmartlinks) ? parsed.deletedSmartlinks : [];
        const loadedDeletedUsers = Array.isArray(parsed.deletedUsers)
          ? Array.from(new Set(parsed.deletedUsers.map((x) => String(x).toLowerCase())))
          : [];
        const loadedDeletedManagers = Array.isArray(parsed.deletedManagers)
          ? Array.from(new Set(parsed.deletedManagers.map((x) => String(x).toLowerCase())))
          : [];
        const hasCatalogEntries =
          loadedSmartlinks.length > 0 ||
          loadedOffers.length > 0 ||
          loadedDeletedOffers.length > 0 ||
          loadedDeletedSmartlinks.length > 0;
        const loadedUsers = dedupeServerUsers(
          Array.isArray(parsed.users) ? parsed.users : [],
          new Set(loadedDeletedUsers)
        );
        const loadedManagers = dedupeServerManagers(
          Array.isArray(parsed.managers) ? parsed.managers : [],
          new Set(loadedDeletedManagers)
        );
        const loadedSavedMethods = Array.isArray(parsed.savedPaymentMethods) ? parsed.savedPaymentMethods : [];
        const loadedPayments = Array.isArray(parsed.payments) ? parsed.payments : [];
        const loadedInvoices = Array.isArray(parsed.invoices) ? parsed.invoices : [];
        const loadedDevices = Array.isArray(parsed.devices) ? parsed.devices : [];
        const loadedConvos = Array.isArray(parsed.conversations) ? parsed.conversations : [];
        const hasRealStoredData =
          Boolean(parsed.hasBootstrappedData) ||
          loadedUsers.length > 1 ||
          loadedManagers.length > 0 ||
          loadedSmartlinks.length > 0 ||
          loadedOffers.length > 0 ||
          loadedSavedMethods.length > 0 ||
          loadedPayments.length > 0 ||
          loadedInvoices.length > 0 ||
          loadedDevices.length > 0 ||
          loadedConvos.length > 0 ||
          Boolean(parsed.platformSettings);
        memoryDb = {
          smartlinks: loadedSmartlinks,
          offers: loadedOffers,
          users: loadedUsers,
          managers: loadedManagers,
          deletedUsers: loadedDeletedUsers,
          deletedManagers: loadedDeletedManagers,
          deletedOffers: loadedDeletedOffers,
          deletedSmartlinks: loadedDeletedSmartlinks,
          deletedConversations: Array.isArray(parsed.deletedConversations) ? parsed.deletedConversations : [],
          hasAdminSyncedCatalog: Boolean(parsed.hasAdminSyncedCatalog) && hasCatalogEntries,
          registrationMode: parsed.registrationMode === 'auto_approval' ? 'auto_approval' : 'manual_approval',
          platformSettings:
            parsed.platformSettings && typeof parsed.platformSettings === 'object'
              ? parsed.platformSettings
              : undefined,
          conversations: loadedConvos,
          messages: Array.isArray(parsed.messages) ? parsed.messages : [],
          savedPaymentMethods: loadedSavedMethods,
          deletedSavedMethodIds: Array.isArray(parsed.deletedSavedMethodIds) ? parsed.deletedSavedMethodIds : [],
          payments: loadedPayments,
          ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
          invoices: loadedInvoices,
          devices: loadedDevices,
          clicks: Array.isArray(parsed.clicks) ? parsed.clicks : [],
          conversions: Array.isArray(parsed.conversions) ? parsed.conversions : [],
          lastDailyResetAsiaDhaka: parsed.lastDailyResetAsiaDhaka || getAsiaDhakaDateString(),
          autoDailyMidnightReset: parsed.autoDailyMidnightReset !== false,
          hasBootstrappedData: hasRealStoredData,
        };
      }
    } catch (err) {
      console.warn('Could not read tracking DB file, using memory state:', err);
    }
  }
  if (!Array.isArray(memoryDb.users) || memoryDb.users.length === 0) {
    memoryDb.users = [{ ...DEFAULT_SUPER_ADMIN }];
  }
  if (checkServerDailyReset(memoryDb)) {
    saveDb(memoryDb);
  }
  return memoryDb;
}

function saveDb(db: TrackingDB): void {
  memoryDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist tracking DB file:', err);
  }
}

loadDb();

function detectDevice(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes('iphone')) return 'iPhone / iOS';
  if (ua.includes('ipad')) return 'iPad / iOS';
  if (ua.includes('android')) return 'Android Mobile';
  if (ua.includes('mac os') || ua.includes('macintosh')) return 'MacOS Desktop';
  if (ua.includes('windows')) return 'Windows Desktop';
  return 'Desktop / Web';
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '0.0.0.0';
}

function sanitizeSafeDeviceId(raw: unknown): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 120);
  return cleaned;
}

function findLockedDevice(
  db: TrackingDB,
  deviceId?: string,
  hardwareHash?: string
): ServerTrackedDevice | undefined {
  const cleanId = sanitizeSafeDeviceId(deviceId);
  const cleanHash = sanitizeSafeDeviceId(hardwareHash);
  if (!cleanId && !cleanHash) return undefined;
  return (db.devices || []).find(
    (d) =>
      Boolean(d.locked) &&
      ((cleanId && d.id === cleanId) || (cleanHash && d.hardwareHash === cleanHash))
  );
}

function upsertTrackedDevice(
  db: TrackingDB,
  opts: {
    deviceId?: string;
    hardwareHash?: string;
    deviceLabel?: string;
    ip?: string;
    userId?: string;
    email?: string;
  }
): ServerTrackedDevice | undefined {
  const cleanId = sanitizeSafeDeviceId(opts.deviceId);
  const cleanHash = sanitizeSafeDeviceId(opts.hardwareHash);
  const resolvedId = cleanId || (cleanHash ? `dev_${cleanHash.replace(/^hw_/, '')}` : '');
  if (!resolvedId) return undefined;

  if (!Array.isArray(db.devices)) db.devices = [];
  const now = new Date().toISOString();
  const idx = db.devices.findIndex(
    (d) => d.id === resolvedId || (cleanHash && d.hardwareHash === cleanHash)
  );

  const cleanEmail = opts.email ? String(opts.email).trim().toLowerCase() : '';
  const cleanUserId = opts.userId ? String(opts.userId).trim() : '';

  if (idx !== -1) {
    const prev = db.devices[idx];
    const userIds = Array.from(
      new Set([...(prev.userIds || []), ...(cleanUserId ? [cleanUserId] : [])])
    );
    const userEmails = Array.from(
      new Set([...(prev.userEmails || []), ...(cleanEmail ? [cleanEmail] : [])])
    );
    const updated: ServerTrackedDevice = {
      ...prev,
      hardwareHash: prev.hardwareHash || cleanHash || resolvedId,
      deviceLabel: opts.deviceLabel || prev.deviceLabel || 'Web Device',
      lastIp: opts.ip || prev.lastIp,
      userIds,
      userEmails,
      accountCount: Math.max(userIds.length, userEmails.length, prev.accountCount || 0),
      lastSeenAt: now,
      updatedAt: now,
    };
    db.devices[idx] = updated;
    return updated;
  }

  const userIds = cleanUserId ? [cleanUserId] : [];
  const userEmails = cleanEmail ? [cleanEmail] : [];
  const created: ServerTrackedDevice = {
    id: resolvedId,
    hardwareHash: cleanHash || resolvedId,
    deviceLabel: opts.deviceLabel || 'Web Device',
    lastIp: opts.ip,
    userIds,
    userEmails,
    accountCount: Math.max(userIds.length, userEmails.length),
    locked: false,
    blockedAttempts: 0,
    lastSeenAt: now,
    createdAt: now,
    updatedAt: now,
  };
  db.devices.unshift(created);
  return created;
}

function getClientCountry(req: express.Request): string {
  const country =
    req.headers['cf-ipcountry'] ||
    req.headers['x-appengine-country'] ||
    req.headers['x-country-code'];
  if (typeof country === 'string' && country.trim().length === 2) {
    return country.trim().toUpperCase();
  }
  return 'US';
}

/**
 * Fixes common missing '&' mistakes (e.g. pubid=9375sub1={sid} -> pubid=9375&sub1={sid})
 * and substitutes tracking macros ({click_id}, {sid}, {sub1}, {sub2}, {pub_id}, {offer_id}).
 */
function buildDestinationUrl(
  rawUrl: string,
  clickId: string,
  pubId: string,
  sub1: string,
  sub2: string,
  campaignCode: string
): string {
  let clean = rawUrl.trim();
  // Auto-fix missing ampersand before common affiliate parameters
  clean = clean.replace(
    /([0-9A-Za-z_])((?:sub1|sub2|sub3|sid|sid2|s1|s2|click_id|clickid|aff_sub|aff_sub2)=)/gi,
    '$1&$2'
  );

  const hasClickMacro = /\{(sid|click_id|clickid|sub_id|subid|s1|aff_sub|cid|tid)\}/i.test(clean);

  clean = clean
    .replace(/\{click_id\}/gi, encodeURIComponent(clickId))
    .replace(/\{clickid\}/gi, encodeURIComponent(clickId))
    .replace(/\{sid\}/gi, encodeURIComponent(clickId))
    .replace(/\{sub_id\}/gi, encodeURIComponent(clickId))
    .replace(/\{subid\}/gi, encodeURIComponent(clickId))
    .replace(/\{s1\}/gi, encodeURIComponent(clickId))
    .replace(/\{aff_sub\}/gi, encodeURIComponent(clickId))
    .replace(/\{cid\}/gi, encodeURIComponent(clickId))
    .replace(/\{tid\}/gi, encodeURIComponent(clickId))
    .replace(/\{sub1\}/gi, encodeURIComponent(sub1 || clickId))
    .replace(/\{sub2\}/gi, encodeURIComponent(sub2 || ''))
    .replace(/\{pub_id\}/gi, encodeURIComponent(pubId))
    .replace(/\{aff\}/gi, encodeURIComponent(pubId))
    .replace(/\{offer_id\}/gi, encodeURIComponent(campaignCode));

  // Ensure clickId is always passed via sid/sub1 if no macro was present
  if (!hasClickMacro) {
    const hasSidParam = /[?&](sid|click_id|clickid|s1|aff_sub|subid|sub_id|cid)=/i.test(clean);
    const hasSub1Param = /[?&](sub1|s1)=/i.test(clean);
    const joiner = clean.includes('?') ? '&' : '?';
    if (!hasSidParam && !hasSub1Param) {
      clean += `${joiner}sub1=${encodeURIComponent(clickId)}&sid=${encodeURIComponent(clickId)}`;
    } else if (!hasSidParam) {
      clean += `${joiner}sid=${encodeURIComponent(clickId)}`;
    }
  } else if (!/[?&](sid|sub1|s1|aff_sub|click_id)=/i.test(clean)) {
    const joiner = clean.includes('?') ? '&' : '?';
    clean += `${joiner}sid=${encodeURIComponent(clickId)}`;
  }

  return clean;
}

function isRealExternalUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  return true;
}

function renderTrackingFallbackHtml(opts: {
  title: string;
  code: string;
  clickId: string;
  pubId: string;
  note: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Click Recorded — ${opts.title}</title>
  <style>
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#050608; color:#e2e8f0; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:20px; }
    .card { max-width:520px; width:100%; background:#0f172a; border:1px solid #334155; border-radius:16px; padding:28px; box-shadow:0 20px 50px rgba(0,0,0,0.5); }
    .badge { display:inline-block; background:#064e3b; color:#6ee7b7; border:1px solid #059669; font-size:12px; font-weight:700; padding:4px 10px; border-radius:9999px; margin-bottom:12px; }
    h1 { font-size:20px; margin:0 0 8px; color:#fff; }
    p { font-size:14px; color:#94a3b8; line-height:1.5; margin:0 0 16px; }
    .box { background:#020617; border:1px solid #1e293b; border-radius:10px; padding:12px; font-family:monospace; font-size:12px; color:#a5b4fc; word-break:break-all; margin-bottom:16px; }
    .btn { display:inline-block; background:#4f46e5; color:#fff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:600; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">✓ Click Tracked Successfully</div>
    <h1>${opts.title} (${opts.code})</h1>
    <p>${opts.note}</p>
    <div class="box">
      Click ID: ${opts.clickId}<br/>
      Publisher ID: ${opts.pubId}
    </div>
    <a class="btn" href="/">Back to Dashboard</a>
  </div>
</body>
</html>`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ ok: true, service: 'clickdealer-cpa-network' });
  });

  // Helper to safely merge user lists by id & email without duplicating or resurrecting deleted users
  const mergeServerUsers = (
    current: ServerUser[],
    incoming: ServerUser[],
    deletedSetLower: Set<string>
  ): ServerUser[] => {
    return dedupeServerUsers([...current, ...incoming], deletedSetLower);
  };

  const mergeServerManagers = (
    current: ServerManagerProfile[],
    incoming: ServerManagerProfile[],
    deletedMgrSetLower: Set<string>
  ): ServerManagerProfile[] => {
    return dedupeServerManagers([...current, ...incoming], deletedMgrSetLower);
  };

  const mergeServerCatalog = <T extends { id: string; updatedAt?: string; createdAt?: string }>(
    current: T[],
    incoming: T[],
    deletedSet: Set<string>
  ): T[] => {
    const map = new Map<string, T>();
    current.forEach((item) => {
      if (!item?.id || deletedSet.has(item.id)) return;
      map.set(item.id, item);
    });
    incoming.forEach((item) => {
      if (!item?.id || deletedSet.has(item.id)) return;
      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, item);
      } else {
        const existingTs = existing.updatedAt
          ? Date.parse(existing.updatedAt)
          : existing.createdAt
          ? Date.parse(existing.createdAt)
          : 0;
        const incomingTs = item.updatedAt
          ? Date.parse(item.updatedAt)
          : item.createdAt
          ? Date.parse(item.createdAt)
          : 0;
        if (incomingTs >= existingTs) {
          map.set(item.id, { ...existing, ...item });
        }
      }
    });
    return Array.from(map.values());
  };

  // 1. Sync Smartlinks, Offers, Managers, and Users from Admin Browser Store to Server
  app.post('/api/sync/config', (req, res) => {
    const db = loadDb();
    const {
      smartlinks,
      offers,
      users,
      managers,
      deletedUsers,
      deletedManagers,
      deletedOffers,
      deletedSmartlinks,
      deletedConversations,
      deletedSavedMethodIds,
      savedPaymentMethods,
      payments,
      ledger,
      invoices,
      devices,
      clicks,
      conversions,
      conversations,
      messages,
      registrationMode,
      platformSettings,
      isAdminSync,
    } = req.body || {};

    // Only allow full config push when triggered by an authenticated Admin session,
    // so new visitors opening the signup/landing page NEVER overwrite server state!
    if (isAdminSync === true) {
      db.hasBootstrappedData = true;
      if (Array.isArray(deletedUsers)) {
        const dSet = new Set([
          ...(db.deletedUsers || []).map((x) => String(x).toLowerCase()),
          ...deletedUsers.map((x: any) => String(x).toLowerCase()),
        ]);
        db.deletedUsers = Array.from(dSet);
      }
      if (Array.isArray(deletedManagers)) {
        const dmSet = new Set([
          ...(db.deletedManagers || []).map((x) => String(x).toLowerCase()),
          ...deletedManagers.map((x: any) => String(x).toLowerCase()),
        ]);
        db.deletedManagers = Array.from(dmSet);
      }
      if (Array.isArray(deletedOffers)) {
        const doSet = new Set([...(db.deletedOffers || []), ...deletedOffers]);
        db.deletedOffers = Array.from(doSet);
      }
      if (Array.isArray(deletedSmartlinks)) {
        const dsSet = new Set([...(db.deletedSmartlinks || []), ...deletedSmartlinks]);
        db.deletedSmartlinks = Array.from(dsSet);
      }
      if (Array.isArray(deletedConversations)) {
        const dcSet = new Set([...(db.deletedConversations || []), ...deletedConversations]);
        db.deletedConversations = Array.from(dcSet);
      }
      if (Array.isArray(deletedSavedMethodIds)) {
        const dsmSet = new Set([...(db.deletedSavedMethodIds || []), ...deletedSavedMethodIds]);
        db.deletedSavedMethodIds = Array.from(dsmSet);
      }

      const deletedUserSet = new Set((db.deletedUsers || []).map((x) => String(x).toLowerCase()));
      const deletedMgrSet = new Set((db.deletedManagers || []).map((x) => String(x).toLowerCase()));
      const deletedOfferSet = new Set(db.deletedOffers || []);
      const deletedSmartlinkSet = new Set(db.deletedSmartlinks || []);
      const deletedSavedSet = new Set(db.deletedSavedMethodIds || []);
      const deletedConvSet = new Set(db.deletedConversations || []);

      if (Array.isArray(smartlinks)) {
        db.smartlinks = mergeServerCatalog(db.smartlinks || [], smartlinks, deletedSmartlinkSet);
        db.hasAdminSyncedCatalog = true;
      }
      if (Array.isArray(offers)) {
        db.offers = mergeServerCatalog(db.offers || [], offers, deletedOfferSet);
        db.hasAdminSyncedCatalog = true;
      }
      if (Array.isArray(users)) {
        db.users = mergeServerUsers(db.users, users, deletedUserSet);
      }
      if (Array.isArray(managers)) {
        db.managers = mergeServerManagers(db.managers, managers, deletedMgrSet);
      }
      if (Array.isArray(savedPaymentMethods)) {
        const smMap = new Map<string, Record<string, any>>();
        (db.savedPaymentMethods || []).forEach((m) => {
          if (m?.id && !deletedSavedSet.has(m.id)) smMap.set(m.id, m);
        });
        savedPaymentMethods.forEach((m: any) => {
          if (!m?.id || deletedSavedSet.has(m.id)) return;
          const existing = smMap.get(m.id);
          if (!existing) {
            smMap.set(m.id, m);
          } else {
            const exTs = Date.parse(existing.updatedAt || existing.reviewedAt || existing.createdAt || '0') || 0;
            const inTs = Date.parse(m.updatedAt || m.reviewedAt || m.createdAt || '0') || 0;
            if (inTs >= exTs) smMap.set(m.id, { ...existing, ...m });
          }
        });
        db.savedPaymentMethods = Array.from(smMap.values());
      }
      if (Array.isArray(payments)) {
        const pMap = new Map<string, Record<string, any>>();
        (db.payments || []).forEach((p) => {
          if (p?.id) pMap.set(p.id, p);
        });
        payments.forEach((p: any) => {
          if (!p?.id) return;
          const existing = pMap.get(p.id);
          if (!existing) {
            pMap.set(p.id, p);
          } else {
            const exTs = Date.parse(existing.updatedAt || existing.processedAt || existing.requestedAt || '0') || 0;
            const inTs = Date.parse(p.updatedAt || p.processedAt || p.requestedAt || '0') || 0;
            if (inTs >= exTs) pMap.set(p.id, { ...existing, ...p });
          }
        });
        db.payments = Array.from(pMap.values());
      }
      if (Array.isArray(ledger)) {
        const lMap = new Map<string, Record<string, any>>();
        (db.ledger || []).forEach((l) => {
          if (l?.id) lMap.set(l.id, l);
        });
        ledger.forEach((l: any) => {
          if (l?.id && !lMap.has(l.id)) lMap.set(l.id, l);
        });
        db.ledger = Array.from(lMap.values())
          .sort((a, b) => Date.parse(b.timestamp || '0') - Date.parse(a.timestamp || '0'))
          .slice(0, 1000);
      }
      if (Array.isArray(invoices)) {
        const invMap = new Map<string, Record<string, any>>();
        (db.invoices || []).forEach((inv) => {
          if (inv?.id) invMap.set(inv.id, inv);
        });
        invoices.forEach((inv: any) => {
          if (!inv?.id) return;
          const existing = invMap.get(inv.id);
          if (!existing) {
            invMap.set(inv.id, inv);
          } else {
            const exTs = Date.parse(existing.approvedAt || existing.createdAt || '0') || 0;
            const inTs = Date.parse(inv.approvedAt || inv.createdAt || '0') || 0;
            if (inTs >= exTs) invMap.set(inv.id, { ...existing, ...inv });
          }
        });
        db.invoices = Array.from(invMap.values());
      }
      if (Array.isArray(devices)) {
        const devMap = new Map<string, ServerTrackedDevice>();
        (db.devices || []).forEach((d) => {
          if (d?.id) devMap.set(d.id, d);
        });
        devices.forEach((d: any) => {
          if (!d?.id) return;
          const existing = devMap.get(d.id);
          if (!existing) {
            devMap.set(d.id, d);
          } else {
            const exTs = Date.parse(existing.updatedAt || existing.lastSeenAt || existing.createdAt || '0') || 0;
            const inTs = Date.parse(d.updatedAt || d.lastSeenAt || d.createdAt || '0') || 0;
            const mergedUserIds = Array.from(new Set([...(existing.userIds || []), ...(d.userIds || [])]));
            const mergedUserEmails = Array.from(new Set([...(existing.userEmails || []), ...(d.userEmails || [])]));
            const winner = inTs >= exTs ? { ...existing, ...d } : { ...d, ...existing };
            devMap.set(d.id, {
              ...winner,
              userIds: mergedUserIds,
              userEmails: mergedUserEmails,
              accountCount: Math.max(mergedUserIds.length, mergedUserEmails.length, Number(winner.accountCount || 0)),
            });
          }
        });
        db.devices = Array.from(devMap.values());
      }
      if (Array.isArray(clicks)) {
        const cMap = new Map<string, ServerClick>();
        (db.clicks || []).forEach((c) => {
          if (c?.clickId) cMap.set(c.clickId, c);
        });
        clicks.forEach((c: any) => {
          if (c?.clickId && !cMap.has(c.clickId)) cMap.set(c.clickId, c);
        });
        db.clicks = Array.from(cMap.values())
          .sort((a, b) => Date.parse(b.timestamp || '0') - Date.parse(a.timestamp || '0'))
          .slice(0, 1000);
      }
      if (Array.isArray(conversions)) {
        const cvMap = new Map<string, ServerConversion>();
        (db.conversions || []).forEach((c) => {
          if (c?.id) cvMap.set(c.id, c);
        });
        conversions.forEach((c: any) => {
          if (!c?.id) return;
          const existing = cvMap.get(c.id);
          if (!existing) {
            cvMap.set(c.id, c);
          } else {
            const exTs = Date.parse(existing.approvedAt || existing.timestamp || '0') || 0;
            const inTs = Date.parse(c.approvedAt || c.timestamp || '0') || 0;
            if (inTs >= exTs) cvMap.set(c.id, { ...existing, ...c });
          }
        });
        db.conversions = Array.from(cvMap.values())
          .sort((a, b) => Date.parse(b.timestamp || '0') - Date.parse(a.timestamp || '0'))
          .slice(0, 1000);
      }
      if (Array.isArray(conversations)) {
        const convMap = new Map<string, Record<string, any>>();
        (db.conversations || []).forEach((c) => {
          if (c?.id && !deletedConvSet.has(c.id)) convMap.set(c.id, c);
        });
        conversations.forEach((c: any) => {
          if (!c?.id || deletedConvSet.has(c.id)) return;
          const existing = convMap.get(c.id);
          if (!existing) {
            convMap.set(c.id, c);
          } else {
            const exTs = Date.parse(existing.lastMessageTimestamp || '0') || 0;
            const inTs = Date.parse(c.lastMessageTimestamp || '0') || 0;
            if (inTs >= exTs) convMap.set(c.id, { ...existing, ...c });
          }
        });
        db.conversations = Array.from(convMap.values());
      }
      if (Array.isArray(messages)) {
        const msgMap = new Map<string, Record<string, any>>();
        (db.messages || []).forEach((m) => {
          if (m?.id && !deletedConvSet.has(m.conversationId)) msgMap.set(m.id, m);
        });
        messages.forEach((m: any) => {
          if (m?.id && !deletedConvSet.has(m.conversationId) && !msgMap.has(m.id)) {
            msgMap.set(m.id, m);
          }
        });
        db.messages = Array.from(msgMap.values())
          .sort((a, b) => Date.parse(a.timestamp || '0') - Date.parse(b.timestamp || '0'))
          .slice(-2000);
      }
      if (registrationMode === 'auto_approval' || registrationMode === 'manual_approval') {
        db.registrationMode = registrationMode;
      }
      if (typeof req.body?.autoDailyMidnightReset === 'boolean') {
        db.autoDailyMidnightReset = req.body.autoDailyMidnightReset;
      }
      if (platformSettings && typeof platformSettings === 'object') {
        const existingSettings = db.platformSettings;
        const existingTs = existingSettings?.updatedAt ? Date.parse(existingSettings.updatedAt) : 0;
        const incomingTs = platformSettings.updatedAt ? Date.parse(platformSettings.updatedAt) : 0;
        // Never allow an unedited/older fresh Admin browser to wipe out saved brandLogo or adminProfile
        if (!existingSettings || !existingTs || incomingTs >= existingTs) {
          db.platformSettings = {
            ...(existingSettings || {}),
            ...platformSettings,
            adminProfile: {
              ...(existingSettings?.adminProfile || {}),
              ...(platformSettings.adminProfile || {}),
            },
            updatedAt: platformSettings.updatedAt || existingSettings?.updatedAt || new Date().toISOString(),
          };
        }
      }
      saveDb(db);
    }

    return res.json({
      success: true,
      counts: {
        smartlinks: db.smartlinks.length,
        offers: db.offers.length,
        users: db.users.length,
        managers: db.managers.length,
      },
    });
  });

  // 1a. Register a new publisher/user from ANY Chrome browser and persist on server immediately
  app.post('/api/users/register', (req, res) => {
    const db = loadDb();
    if (db.platformSettings?.maintenanceMode) {
      return res.status(403).json({
        success: false,
        code: 'MAINTENANCE_MODE',
        error:
          'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন কেউ নতুন Register করতে পারবেন না। আমাদের সাথে থাকার জন্য ধন্যবাদ।',
      });
    }
    const { user, referralCode, deviceInfo } = req.body || {};
    if (!user || !user.email || !user.name) {
      return res.status(400).json({ success: false, error: 'Missing required user fields.' });
    }

    const reqDeviceId = sanitizeSafeDeviceId(deviceInfo?.deviceId || user.deviceId);
    const reqHardwareHash = sanitizeSafeDeviceId(deviceInfo?.hardwareHash || user.hardwareHash);
    const reqDeviceLabel = String(
      deviceInfo?.deviceLabel || user.deviceLabel || detectDevice(req.headers['user-agent'] || '')
    ).slice(0, 120);
    const clientIp = getClientIp(req);

    const lockedDev = findLockedDevice(db, reqDeviceId, reqHardwareHash);
    if (lockedDev) {
      lockedDev.blockedAttempts = (lockedDev.blockedAttempts || 0) + 1;
      lockedDev.lastIp = clientIp || lockedDev.lastIp;
      lockedDev.lastSeenAt = new Date().toISOString();
      lockedDev.updatedAt = new Date().toISOString();
      saveDb(db);
      return res.status(403).json({
        success: false,
        code: 'DEVICE_LOCKED',
        lockedDevice: {
          id: lockedDev.id,
          lockedAt: lockedDev.lockedAt,
          lockReason: lockedDev.lockReason,
        },
        error:
          'এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে। অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে নতুন অ্যাকাউন্ট তৈরি করা যাবে না।',
      });
    }

    const cleanEmail = String(user.email).trim().toLowerCase();
    const existing = db.users.find((u) => (u.email || '').toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'এই ইমেইল দিয়ে ইতিমধ্যেই একটি অ্যাকাউন্ট তৈরি করা আছে। অনুগ্রহ করে Member Login থেকে লগইন করুন।',
      });
    }

    // Re-ensure email/id are not blocked in deletedUsers if registering fresh
    db.deletedUsers = (db.deletedUsers || []).filter(
      (d) => d !== user.id && d !== cleanEmail
    );

    // Resolve referral code on server too (handles cases where visitor's browser didn't have manager list cached yet)
    const cleanRef = String(referralCode || '').trim().toUpperCase();
    const superAdminUser = db.users.find((u) => u.role === 'super_admin');
    const adminRefCode = (superAdminUser?.referralCode || 'ADMIN100').toUpperCase();
    const isAdminReferral = Boolean(
      cleanRef &&
        (cleanRef === adminRefCode || cleanRef === 'ADMIN100' || cleanRef === 'USER_ADMIN')
    );

    let assignedManagerId: string | undefined = undefined;
    let referredByManagerId: string | undefined = undefined;

    if (!isAdminReferral && cleanRef) {
      const matchedMgr = db.managers.find(
        (m) =>
          (m.referralCode || '').toUpperCase() === cleanRef ||
          (m.userId || '').toUpperCase() === cleanRef ||
          (m.id || '').toUpperCase() === cleanRef
      );
      const matchedMgrUser = !matchedMgr
        ? db.users.find(
            (u) =>
              u.role === 'manager' &&
              ((u.referralCode || '').toUpperCase() === cleanRef ||
                u.id.toUpperCase() === cleanRef)
          )
        : undefined;
      const targetMgrUserId = matchedMgr?.userId || matchedMgrUser?.id;
      if (targetMgrUserId) {
        assignedManagerId = targetMgrUserId;
        referredByManagerId = targetMgrUserId;
      }
    }

    if (!isAdminReferral && !assignedManagerId && (user.assignedManagerId || user.referredByManagerId)) {
      const fallbackMgrId = String(user.assignedManagerId || user.referredByManagerId).trim();
      const validMgr =
        db.managers.find((m) => m.userId === fallbackMgrId || m.id === fallbackMgrId) ||
        db.users.find((u) => u.role === 'manager' && u.id === fallbackMgrId);
      const resolvedFallbackId =
        (validMgr && 'userId' in validMgr ? validMgr.userId : validMgr?.id) || fallbackMgrId;
      assignedManagerId = resolvedFallbackId;
      referredByManagerId = resolvedFallbackId;
    }

    const maxAccNum = db.users.reduce(
      (max, u) => (typeof u.accountNumber === 'number' && u.accountNumber > max ? u.accountNumber : max),
      100
    );

    const newUser: ServerUser = {
      ...user,
      accountNumber: Math.max(Number(user.accountNumber || 0), maxAccNum + 1),
      referredByManagerId,
      assignedManagerId,
      deviceId: reqDeviceId || (reqHardwareHash ? `dev_${reqHardwareHash.replace(/^hw_/, '')}` : undefined),
      hardwareHash: reqHardwareHash || undefined,
      deviceLabel: reqDeviceLabel,
      registrationIp: clientIp,
      status:
        db.registrationMode === 'auto_approval'
          ? 'active'
          : user.status || 'pending',
      updatedAt: new Date().toISOString(),
    };

    db.users.unshift(newUser);

    const trackedDevice = upsertTrackedDevice(db, {
      deviceId: newUser.deviceId,
      hardwareHash: newUser.hardwareHash,
      deviceLabel: newUser.deviceLabel,
      ip: clientIp,
      userId: newUser.id,
      email: newUser.email,
    });

    if (newUser.assignedManagerId) {
      const mgr = db.managers.find((m) => m.userId === newUser.assignedManagerId);
      if (mgr) {
        mgr.assignedPublisherCount = db.users.filter(
          (u) =>
            u.role === 'publisher' &&
            (u.assignedManagerId === mgr.userId || u.referredByManagerId === mgr.userId)
        ).length;
        mgr.updatedAt = new Date().toISOString();
      }
    }

    db.hasBootstrappedData = true;
    saveDb(db);
    return res.json({ success: true, user: newUser, device: trackedDevice });
  });

  // 1a-otp. Send OTP verification code to publisher/manager email before registration
  app.post('/api/auth/send-otp', (req, res) => {
    const db = loadDb();
    if (db.platformSettings?.maintenanceMode) {
      return res.status(403).json({
        success: false,
        code: 'MAINTENANCE_MODE',
        error:
          'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন নতুন রেজিস্ট্রেশন বন্ধ রয়েছে।',
      });
    }
    const { email, deviceId, hardwareHash } = req.body || {};
    const lockedDev = findLockedDevice(db, deviceId, hardwareHash);
    if (lockedDev) {
      lockedDev.blockedAttempts = (lockedDev.blockedAttempts || 0) + 1;
      lockedDev.lastIp = getClientIp(req) || lockedDev.lastIp;
      lockedDev.lastSeenAt = new Date().toISOString();
      lockedDev.updatedAt = new Date().toISOString();
      saveDb(db);
      return res.status(403).json({
        success: false,
        code: 'DEVICE_LOCKED',
        error:
          'এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে। অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে নতুন অ্যাকাউন্ট তৈরি করা যাবে না।',
      });
    }

    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      return res.status(400).json({ success: false, error: 'অনুগ্রহ করে একটি সঠিক ও ভ্যালিড জিমেইল প্রদান করুন।' });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    if (!(db as any).otpCodes) (db as any).otpCodes = {};
    (db as any).otpCodes[cleanEmail] = {
      code: otpCode,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };
    saveDb(db);

    console.log(`[OTP VERIFICATION] Sent code ${otpCode} to ${cleanEmail}`);
    return res.json({
      success: true,
      message: `ভ্যালিড জিমেইলে (${cleanEmail}) ৬ ডিজিটের ভেরিফিকেশন কোড পাঠানো হয়েছে।`,
      devCode: otpCode,
    });
  });

  // 1a-verify. Verify OTP code
  app.post('/api/auth/verify-otp', (req, res) => {
    const { email, code, deviceId, hardwareHash } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(code || '').trim();

    const db = loadDb();
    if (db.platformSettings?.maintenanceMode) {
      return res.status(403).json({
        success: false,
        code: 'MAINTENANCE_MODE',
        error:
          'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট চলাকালীন নতুন রেজিস্ট্রেশন বন্ধ রয়েছে।',
      });
    }
    const lockedDev = findLockedDevice(db, deviceId, hardwareHash);
    if (lockedDev) {
      lockedDev.blockedAttempts = (lockedDev.blockedAttempts || 0) + 1;
      lockedDev.lastIp = getClientIp(req) || lockedDev.lastIp;
      lockedDev.lastSeenAt = new Date().toISOString();
      lockedDev.updatedAt = new Date().toISOString();
      saveDb(db);
      return res.status(403).json({
        success: false,
        code: 'DEVICE_LOCKED',
        error:
          'এই ডিভাইসটি অ্যাডমিন কর্তৃক লক করা হয়েছে। অ্যাডমিন আনলক না করা পর্যন্ত এই ডিভাইস দিয়ে নতুন অ্যাকাউন্ট তৈরি করা যাবে না।',
      });
    }
    const otpMap = (db as any).otpCodes || {};
    if (!otpMap[cleanEmail]) {
      return res.status(400).json({ success: false, error: 'এই জিমেইলের জন্য কোনো কোড পাঠানো হয়নি বা মেয়াদ শেষ হয়েছে।' });
    }

    const record = otpMap[cleanEmail];
    if (Date.now() > record.expiresAt) {
      delete otpMap[cleanEmail];
      saveDb(db);
      return res.status(400).json({ success: false, error: 'কোডের মেয়াদ শেষ হয়ে গেছে। আবার নতুন কোড পাঠান।' });
    }

    if (record.code !== cleanCode) {
      return res.status(400).json({ success: false, error: 'ভুল ভেরিফিকেশন কোড! সঠিক কোডটি দিন।' });
    }

    delete otpMap[cleanEmail];
    saveDb(db);
    return res.json({ success: true, message: 'ইমেইল সফলভাবে ভেরিফাই হয়েছে!' });
  });

  // 1b. Upsert a user (and optional manager profile) when Admin/Manager approves, edits, creates, or requests access
  app.post('/api/users/upsert', (req, res) => {
    const db = loadDb();
    const { user, managerProfile } = req.body || {};
    const serverNow = new Date().toISOString();
    let savedUser: ServerUser | undefined;
    let savedMgr: ServerManagerProfile | undefined;

    if (user && user.id) {
      const cleanEmail = String(user.email || '').trim().toLowerCase();
      if (
        cleanEmail &&
        db.users.some(
          (u) => u.id !== user.id && String(u.email || '').trim().toLowerCase() === cleanEmail
        )
      ) {
        return res.status(409).json({
          success: false,
          error: 'এই জিমেইলটি ইতিমধ্যেই অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।',
        });
      }
    }

    if (managerProfile && managerProfile.id) {
      const cleanMgrEmail = String(managerProfile.email || '').trim().toLowerCase();
      if (
        cleanMgrEmail &&
        db.managers.some(
          (m) =>
            m.id !== managerProfile.id &&
            m.userId !== managerProfile.userId &&
            String(m.email || '').trim().toLowerCase() === cleanMgrEmail
        )
      ) {
        return res.status(409).json({
          success: false,
          error: 'এই জিমেইলটি ইতিমধ্যেই অন্য একটি ম্যানেজার অ্যাকাউন্টে ব্যবহৃত হচ্ছে।',
        });
      }
    }

    if (user && user.id) {
      const cleanEmail = String(user.email || '').trim().toLowerCase();
      db.deletedUsers = (db.deletedUsers || []).filter(
        (d) => d.toLowerCase() !== String(user.id).toLowerCase() && (!cleanEmail || d.toLowerCase() !== cleanEmail)
      );
      const isSuperAdmin = user.id === 'user_admin' || user.role === 'super_admin';
      const idx = db.users.findIndex((u) => u.id === user.id);
      const existingUser = idx !== -1 ? db.users[idx] : undefined;
      const stampedUser: ServerUser = {
        ...user,
        email: isSuperAdmin ? 'clickdealeradmin@gmail.com' : String(user.email || '').trim(),
        password: isSuperAdmin
          ? existingUser?.password || DEFAULT_SUPER_ADMIN.password
          : user.password ?? existingUser?.password,
        updatedAt: serverNow,
      };
      if (idx !== -1) {
        db.users[idx] = { ...db.users[idx], ...stampedUser };
        savedUser = db.users[idx];
      } else {
        db.users.unshift(stampedUser);
        savedUser = stampedUser;
      }

      // If Super Admin updated their profile/avatar, immediately keep platformSettings.adminProfile in sync
      if (savedUser.role === 'super_admin' || savedUser.id === 'user_admin') {
        const prevSettings = db.platformSettings || {};
        const prevAdmin = prevSettings.adminProfile || {};
        db.platformSettings = {
          ...prevSettings,
          adminProfile: {
            ...prevAdmin,
            fullName: savedUser.name || prevAdmin.fullName || 'MD Azizul Pramanik',
            email: savedUser.email || prevAdmin.email || 'clickdealeradmin@gmail.com',
            photo: savedUser.avatar || prevAdmin.photo,
            phone: savedUser.phone ?? prevAdmin.phone,
            address: savedUser.address ?? prevAdmin.address,
            city: savedUser.city ?? prevAdmin.city,
            state: savedUser.state ?? prevAdmin.state,
            country: savedUser.country ?? prevAdmin.country,
            zipCode: savedUser.zipCode ?? prevAdmin.zipCode,
            telegram: savedUser.telegram || prevAdmin.telegram,
            telegramUrl: savedUser.telegram
              ? `https://t.me/${String(savedUser.telegram).replace('@', '')}`
              : prevAdmin.telegramUrl,
            whatsapp: savedUser.whatsapp || prevAdmin.whatsapp,
            whatsappUrl: savedUser.whatsapp
              ? `https://wa.me/${String(savedUser.whatsapp).replace(/[^0-9]/g, '')}`
              : prevAdmin.whatsappUrl,
            bio: savedUser.bio ?? prevAdmin.bio,
          },
          updatedAt: serverNow,
        };
      }
    }

    if (managerProfile && managerProfile.id) {
      const cleanMgrEmail = String(managerProfile.email || '').trim().toLowerCase();
      db.deletedManagers = (db.deletedManagers || []).filter(
        (d) =>
          d.toLowerCase() !== String(managerProfile.id).toLowerCase() &&
          d.toLowerCase() !== String(managerProfile.userId || '').toLowerCase() &&
          (!cleanMgrEmail || d.toLowerCase() !== cleanMgrEmail)
      );
      const mIdx = db.managers.findIndex(
        (m) => m.userId === managerProfile.userId || m.id === managerProfile.id
      );
      const stampedMgr: ServerManagerProfile = {
        ...managerProfile,
        email: String(managerProfile.email || '').trim(),
        password: managerProfile.password ?? (mIdx !== -1 ? db.managers[mIdx].password : undefined),
        updatedAt: serverNow,
      };
      if (mIdx !== -1) {
        db.managers[mIdx] = { ...db.managers[mIdx], ...stampedMgr };
        savedMgr = db.managers[mIdx];
      } else {
        db.managers.unshift(stampedMgr);
        savedMgr = stampedMgr;
      }
    }

    db.hasBootstrappedData = true;
    saveDb(db);
    return res.json({ success: true, user: savedUser, managerProfile: savedMgr });
  });

  // 1b-login. Authoritative server login endpoint so approved users immediately log into their active account from any Chrome browser
  app.post('/api/users/login', (req, res) => {
    const db = loadDb();
    const { email, password, deviceInfo } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return res.status(400).json({ success: false, error: 'Email is required.' });
    }

    const user = db.users.find(
      (u) =>
        (u.email || '').toLowerCase() === cleanEmail ||
        (u.name || '').toLowerCase() === cleanEmail ||
        ((u as any).username || '').toLowerCase() === cleanEmail
    );
    if (!user) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        error: 'Account not found with this email or username.',
      });
    }

    if (user.role === 'super_admin') {
      const correctPass = user.password || 'Clickdealeradmin@#7080';
      if (password !== correctPass) {
        return res.status(401).json({
          success: false,
          code: 'INVALID_PASSWORD',
          error: 'ভুল অ্যাডমিন পাসওয়ার্ড! সঠিক পাসওয়ার্ড প্রদান করুন।',
        });
      }
    } else {
      if (db.platformSettings?.maintenanceMode) {
        return res.status(403).json({
          success: false,
          code: 'MAINTENANCE_MODE',
          error:
            'এখন ওয়েবসাইট আপডেট চলছে, একটু অপেক্ষা করুন। আপডেট সম্পন্ন না হওয়া পর্যন্ত Login বন্ধ রয়েছে। আমাদের সাথে থাকার জন্য ধন্যবাদ।',
        });
      }
      if (!user.password || password !== user.password) {
        return res.status(401).json({
          success: false,
          code: 'INVALID_PASSWORD',
          error: 'ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক পাসওয়ার্ড প্রদান করুন।',
        });
      }

      const reqDeviceId = sanitizeSafeDeviceId(deviceInfo?.deviceId);
      const reqHardwareHash = sanitizeSafeDeviceId(deviceInfo?.hardwareHash);
      if (reqDeviceId || reqHardwareHash) {
        const reqDeviceLabel = String(
          deviceInfo?.deviceLabel || detectDevice(req.headers['user-agent'] || '')
        ).slice(0, 120);
        const clientIp = getClientIp(req);
        if (!user.deviceId) user.deviceId = reqDeviceId || `dev_${reqHardwareHash.replace(/^hw_/, '')}`;
        if (!user.hardwareHash && reqHardwareHash) user.hardwareHash = reqHardwareHash;
        if (!user.deviceLabel) user.deviceLabel = reqDeviceLabel;
        if (!user.registrationIp) user.registrationIp = clientIp;
        upsertTrackedDevice(db, {
          deviceId: reqDeviceId || user.deviceId,
          hardwareHash: reqHardwareHash || user.hardwareHash,
          deviceLabel: reqDeviceLabel,
          ip: clientIp,
          userId: user.id,
          email: user.email,
        });
        saveDb(db);
      }
    }

    return res.json({ success: true, user });
  });

  // 1b-devices. Device Lock Status, Admin Lock & Admin Unlock endpoints
  app.get('/api/devices/status', (req, res) => {
    const db = loadDb();
    const deviceId = sanitizeSafeDeviceId(req.query.deviceId);
    const hardwareHash = sanitizeSafeDeviceId(req.query.hardwareHash);
    const lockedDev = findLockedDevice(db, deviceId, hardwareHash);
    if (!lockedDev) {
      return res.json({ success: true, locked: false });
    }
    return res.json({
      success: true,
      locked: true,
      device: {
        id: lockedDev.id,
        deviceLabel: lockedDev.deviceLabel,
        locked: true,
        lockedAt: lockedDev.lockedAt,
        lockReason: lockedDev.lockReason,
      },
    });
  });

  app.post('/api/devices/lock', (req, res) => {
    const db = loadDb();
    const { deviceId, hardwareHash, deviceLabel, userId, email, lockReason, adminId } = req.body || {};
    const adminActor = db.users.find(
      (u) => u.role === 'super_admin' && (u.id === adminId || (!adminId && u.id === 'user_admin'))
    );
    if (!adminActor) {
      return res.status(403).json({
        success: false,
        error: 'শুধুমাত্র সুপার অ্যাডমিন ডিভাইস লক করতে পারবেন।',
      });
    }

    const targetId = sanitizeSafeDeviceId(deviceId);
    if (!targetId && !sanitizeSafeDeviceId(hardwareHash)) {
      return res.status(400).json({ success: false, error: 'Missing deviceId.' });
    }

    const tracked = upsertTrackedDevice(db, {
      deviceId: targetId,
      hardwareHash: sanitizeSafeDeviceId(hardwareHash),
      deviceLabel,
      userId,
      email,
    });
    if (!tracked) {
      return res.status(400).json({ success: false, error: 'Invalid device identifier.' });
    }

    const now = new Date().toISOString();
    tracked.locked = true;
    tracked.lockedAt = now;
    tracked.lockedBy = adminActor.name || adminActor.id;
    tracked.lockReason =
      String(lockReason || '').trim().slice(0, 300) ||
      'একই ডিভাইস থেকে একাধিক অ্যাকাউন্ট তৈরির কারণে অ্যাডমিন কর্তৃক লক করা হয়েছে।';
    tracked.updatedAt = now;
    db.hasBootstrappedData = true;
    saveDb(db);

    return res.json({ success: true, device: tracked });
  });

  app.post('/api/devices/unlock', (req, res) => {
    const db = loadDb();
    const { deviceId, adminId } = req.body || {};
    const adminActor = db.users.find(
      (u) => u.role === 'super_admin' && (u.id === adminId || (!adminId && u.id === 'user_admin'))
    );
    if (!adminActor) {
      return res.status(403).json({
        success: false,
        error: 'শুধুমাত্র সুপার অ্যাডমিন ডিভাইস আনলক করতে পারবেন।',
      });
    }

    const cleanId = sanitizeSafeDeviceId(deviceId);
    const dev = (db.devices || []).find((d) => d.id === cleanId);
    if (!dev) {
      return res.status(404).json({ success: false, error: 'ডিভাইস রেকর্ড পাওয়া যায়নি।' });
    }

    const now = new Date().toISOString();
    dev.locked = false;
    dev.lockReason = undefined;
    dev.lockedAt = undefined;
    dev.lockedBy = undefined;
    dev.updatedAt = now;
    db.hasBootstrappedData = true;
    saveDb(db);

    return res.json({ success: true, device: dev });
  });

  // 1c. Delete a user or manager globally so it never resurrects from other browsers
  app.post('/api/users/delete', (req, res) => {
    const db = loadDb();
    const { userId, email, isManager, managerId } = req.body || {};
    if (!userId && !managerId) {
      return res.status(400).json({ success: false, error: 'Missing userId' });
    }

    const userIdLower = userId ? String(userId).toLowerCase() : '';
    const managerIdLower = managerId ? String(managerId).toLowerCase() : '';
    const emailLower = email ? String(email).trim().toLowerCase() : '';

    const delUsers = new Set((db.deletedUsers || []).map((x) => String(x).toLowerCase()));
    if (userIdLower) delUsers.add(userIdLower);
    if (emailLower) delUsers.add(emailLower);
    db.deletedUsers = Array.from(delUsers);

    db.users = db.users.filter(
      (u) =>
        String(u.id).toLowerCase() !== userIdLower &&
        (!emailLower || String(u.email || '').trim().toLowerCase() !== emailLower)
    );

    if (isManager || managerId) {
      const delMgrs = new Set((db.deletedManagers || []).map((x) => String(x).toLowerCase()));
      if (managerIdLower) delMgrs.add(managerIdLower);
      if (userIdLower) delMgrs.add(userIdLower);
      if (emailLower) delMgrs.add(emailLower);
      db.deletedManagers = Array.from(delMgrs);

      db.managers = db.managers.filter(
        (m) =>
          String(m.id).toLowerCase() !== managerIdLower &&
          String(m.userId || '').toLowerCase() !== userIdLower &&
          (!emailLower || String(m.email || '').trim().toLowerCase() !== emailLower)
      );

      db.users.forEach((u) => {
        if (u.assignedManagerId && String(u.assignedManagerId).toLowerCase() === userIdLower) {
          u.assignedManagerId = undefined;
          u.updatedAt = new Date().toISOString();
        }
      });
    }

    db.hasBootstrappedData = true;
    saveDb(db);
    return res.json({ success: true });
  });

  // 1d. Clear server clicks & conversions on daily midnight reset
  app.post('/api/sync/daily-reset', (_req, res) => {
    const db = loadDb();
    db.clicks = [];
    db.conversions = [];
    db.lastDailyResetAsiaDhaka = getAsiaDhakaDateString();
    saveDb(db);
    return res.json({ success: true, resetDate: db.lastDailyResetAsiaDhaka });
  });

  // 1e. Persist Live Chat conversation & message across browsers
  app.post('/api/chat/send', (req, res) => {
    const db = loadDb();
    const { conversation, message } = req.body || {};

    if (!Array.isArray(db.conversations)) db.conversations = [];
    if (!Array.isArray(db.messages)) db.messages = [];

    if (conversation && Array.isArray(conversation.participants) && conversation.participants.length >= 2) {
      const pSet = new Set(conversation.participants.map(String));
      const existingIdx = db.conversations.findIndex(
        (c: any) =>
          c.id === conversation.id ||
          (Array.isArray(c.participants) &&
            c.participants.length === pSet.size &&
            c.participants.every((p: any) => pSet.has(String(p))))
      );
      if (existingIdx !== -1) {
        const existingConv = db.conversations[existingIdx];
        const existingTs = existingConv.lastMessageTimestamp ? Date.parse(existingConv.lastMessageTimestamp) : 0;
        const incomingTs = conversation.lastMessageTimestamp ? Date.parse(conversation.lastMessageTimestamp) : 0;
        db.conversations[existingIdx] = {
          ...existingConv,
          ...conversation,
          id: existingConv.id,
          participantMeta: {
            ...(existingConv.participantMeta || {}),
            ...(conversation.participantMeta || {}),
          },
          lastMessage: incomingTs >= existingTs ? conversation.lastMessage : existingConv.lastMessage,
          lastMessageTimestamp:
            incomingTs >= existingTs ? conversation.lastMessageTimestamp : existingConv.lastMessageTimestamp,
        };
      } else {
        db.conversations.unshift(conversation);
      }
    }

    if (message && message.id && (message.text || message.attachmentUrl)) {
      const exists = db.messages.some((m: any) => m.id === message.id);
      if (!exists) {
        db.messages.push(message);
        if (db.messages.length > 2000) {
          db.messages = db.messages.slice(-2000);
        }
      }
    }

    saveDb(db);
    return res.json({ success: true });
  });

  // 1f. Delete Live Chat conversation and associated messages
  app.post('/api/chat/delete', (req, res) => {
    const db = loadDb();
    const { conversationId } = req.body || {};
    if (conversationId) {
      if (!Array.isArray(db.deletedConversations)) db.deletedConversations = [];
      if (!db.deletedConversations.includes(conversationId)) {
        db.deletedConversations.push(conversationId);
      }
      if (Array.isArray(db.conversations)) {
        db.conversations = db.conversations.filter((c: any) => c.id !== conversationId);
      }
      if (Array.isArray(db.messages)) {
        db.messages = db.messages.filter((m: any) => m.conversationId !== conversationId);
      }
      saveDb(db);
    }
    return res.json({ success: true, deletedConversationId: conversationId });
  });

  // 1g. Delete a specific Live Chat message
  app.post('/api/chat/delete-message', (req, res) => {
    const db = loadDb();
    const { messageId } = req.body || {};
    if (messageId && Array.isArray(db.messages)) {
      db.messages = db.messages.filter((m: any) => m.id !== messageId);
      saveDb(db);
    }
    return res.json({ success: true, deletedMessageId: messageId });
  });

  // 1h. Clear all messages in a conversation
  app.post('/api/chat/clear-messages', (req, res) => {
    const db = loadDb();
    const { conversationId } = req.body || {};
    if (conversationId) {
      if (Array.isArray(db.messages)) {
        db.messages = db.messages.filter((m: any) => m.conversationId !== conversationId);
      }
      if (Array.isArray(db.conversations)) {
        const conv = db.conversations.find((c: any) => c.id === conversationId);
        if (conv) {
          conv.lastMessage = 'Chat history cleared';
          conv.lastMessageTimestamp = new Date().toISOString();
        }
      }
      saveDb(db);
    }
    return res.json({ success: true, conversationId });
  });

  // 1f. Saved Payment Methods & Payment Requests Cross-Browser Sync
  app.post('/api/saved-methods/upsert', (req, res) => {
    const db = loadDb();
    const { method } = req.body || {};
    if (!method || !method.id || !method.userId) {
      return res.status(400).json({ success: false, error: 'Invalid saved payment method payload.' });
    }
    const serverNow = new Date().toISOString();
    const list = db.savedPaymentMethods || [];
    db.deletedSavedMethodIds = (db.deletedSavedMethodIds || []).filter((id) => id !== method.id);

    if (method.isDefault) {
      list.forEach((m) => {
        if (m.userId === method.userId && m.id !== method.id) {
          m.isDefault = false;
          m.updatedAt = serverNow;
        }
      });
    }

    const stampedMethod = { ...method, updatedAt: serverNow };
    const idx = list.findIndex((m) => m.id === method.id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...stampedMethod };
    } else {
      list.unshift(stampedMethod);
    }
    db.savedPaymentMethods = list;
    db.hasBootstrappedData = true;
    saveDb(db);
    return res.json({ success: true, method: idx !== -1 ? list[idx] : stampedMethod });
  });

  app.post('/api/saved-methods/delete', (req, res) => {
    const db = loadDb();
    const { id } = req.body || {};
    if (!id) {
      return res.status(400).json({ success: false, error: 'Missing saved payment method id.' });
    }
    db.savedPaymentMethods = (db.savedPaymentMethods || []).filter((m) => m.id !== id);
    const deleted = new Set(db.deletedSavedMethodIds || []);
    deleted.add(String(id));
    db.deletedSavedMethodIds = Array.from(deleted);
    db.hasBootstrappedData = true;
    saveDb(db);
    return res.json({ success: true, id });
  });

  app.post('/api/payments/submit', (req, res) => {
    const db = loadDb();
    const { payment, ledgerEntry, updatedUser } = req.body || {};
    if (!payment || !payment.id) {
      return res.status(400).json({ success: false, error: 'Invalid payment payload.' });
    }
    const serverNow = new Date().toISOString();
    const payments = db.payments || [];
    const stampedPayment = { ...payment, updatedAt: serverNow };
    const pIdx = payments.findIndex((p) => p.id === payment.id);
    if (pIdx !== -1) {
      payments[pIdx] = { ...payments[pIdx], ...stampedPayment };
    } else {
      payments.unshift(stampedPayment);
    }
    db.payments = payments;

    if (ledgerEntry && ledgerEntry.id) {
      const ledger = db.ledger || [];
      if (!ledger.some((l) => l.id === ledgerEntry.id)) {
        ledger.unshift(ledgerEntry);
      }
      db.ledger = ledger.slice(0, 1000);
    }

    if (updatedUser && updatedUser.id) {
      const uIdx = db.users.findIndex((u) => u.id === updatedUser.id);
      if (uIdx !== -1) {
        db.users[uIdx] = {
          ...db.users[uIdx],
          ...updatedUser,
          updatedAt: serverNow,
        };
      }
    }

    db.hasBootstrappedData = true;
    saveDb(db);
    return res.json({ success: true, payment: pIdx !== -1 ? payments[pIdx] : stampedPayment });
  });

  app.post('/api/payments/update', (req, res) => {
    const db = loadDb();
    const { payment, ledgerEntry, recipientUser, adminUserObj } = req.body || {};
    if (!payment || !payment.id) {
      return res.status(400).json({ success: false, error: 'Invalid payment update payload.' });
    }
    const serverNow = new Date().toISOString();
    const payments = db.payments || [];
    const stampedPayment = { ...payment, updatedAt: serverNow };
    const pIdx = payments.findIndex((p) => p.id === payment.id);
    if (pIdx !== -1) {
      payments[pIdx] = { ...payments[pIdx], ...stampedPayment };
    } else {
      payments.unshift(stampedPayment);
    }
    db.payments = payments;

    if (ledgerEntry && ledgerEntry.id) {
      const ledger = db.ledger || [];
      if (!ledger.some((l) => l.id === ledgerEntry.id)) {
        ledger.unshift(ledgerEntry);
      }
      db.ledger = ledger.slice(0, 1000);
    }

    if (recipientUser && recipientUser.id) {
      const uIdx = db.users.findIndex((u) => u.id === recipientUser.id);
      if (uIdx !== -1) {
        db.users[uIdx] = {
          ...db.users[uIdx],
          ...recipientUser,
          updatedAt: serverNow,
        };
      }
    }

    if (adminUserObj && adminUserObj.id && adminUserObj.id !== recipientUser?.id) {
      const aIdx = db.users.findIndex((u) => u.id === adminUserObj.id);
      if (aIdx !== -1) {
        db.users[aIdx] = {
          ...db.users[aIdx],
          ...adminUserObj,
          updatedAt: serverNow,
        };
      }
    }

    db.hasBootstrappedData = true;
    saveDb(db);
    return res.json({ success: true, payment: pIdx !== -1 ? payments[pIdx] : stampedPayment });
  });

  // 2. Pull Server-Recorded Clicks, Conversions, Users, Managers, Chat & Catalog back into Browser Store
  app.get('/api/sync/events', (_req, res) => {
    const db = loadDb();
    const deletedUserSet = new Set((db.deletedUsers || []).map((x) => String(x).toLowerCase()));
    const deletedMgrSet = new Set((db.deletedManagers || []).map((x) => String(x).toLowerCase()));
    const deletedConvSet = new Set(db.deletedConversations || []);
    const deletedSavedSet = new Set(db.deletedSavedMethodIds || []);

    const activeUsers = dedupeServerUsers(db.users || [], deletedUserSet);
    const activeManagers = dedupeServerManagers(db.managers || [], deletedMgrSet);
    const publisherCount = activeUsers.filter((u) => u.role === 'publisher').length;
    const managerUserIds = new Set<string>([
      ...activeUsers.filter((u) => u.role === 'manager').map((u) => u.id),
      ...activeManagers.map((m) => m.userId || m.id),
    ]);
    const totalPaidUSD = Number(
      activeUsers
        .filter((u) => u.role !== 'super_admin')
        .reduce((sum, u) => sum + Number(u.balance?.paid || 0), 0)
        .toFixed(2)
    );

    const deletedOfferSet = new Set(db.deletedOffers || []);
    const deletedSmartlinkSet = new Set(db.deletedSmartlinks || []);
    const activeOffers = (db.offers || []).filter((o) => o?.id && !deletedOfferSet.has(o.id));
    const activeSmartlinks = (db.smartlinks || []).filter((s) => s?.id && !deletedSmartlinkSet.has(s.id));
    const activeConversations = (db.conversations || []).filter((c: any) => c?.id && !deletedConvSet.has(c.id));
    const activeMessages = (db.messages || []).filter((m: any) => m?.conversationId && !deletedConvSet.has(m.conversationId));
    const activeSavedMethods = (db.savedPaymentMethods || []).filter(
      (m: any) => m?.id && !deletedSavedSet.has(m.id)
    );

    return res.json({
      success: true,
      users: activeUsers,
      managers: activeManagers,
      deletedUsers: db.deletedUsers || [],
      deletedManagers: db.deletedManagers || [],
      deletedOffers: db.deletedOffers || [],
      deletedSmartlinks: db.deletedSmartlinks || [],
      deletedConversations: db.deletedConversations || [],
      deletedSavedMethodIds: db.deletedSavedMethodIds || [],
      savedPaymentMethods: activeSavedMethods,
      payments: db.payments || [],
      ledger: (db.ledger || []).slice(0, 500),
      invoices: db.invoices || [],
      devices: db.devices || [],
      offers: db.hasAdminSyncedCatalog ? activeOffers : undefined,
      smartlinks: db.hasAdminSyncedCatalog ? activeSmartlinks : undefined,
      hasAdminSyncedCatalog: Boolean(db.hasAdminSyncedCatalog),
      serverBootstrapped: Boolean(db.hasBootstrappedData),
      registrationMode: db.registrationMode || 'manual_approval',
      platformSettings: db.platformSettings,
      conversations: activeConversations,
      messages: activeMessages.slice(-1000),
      clicks: db.clicks.slice(0, 300),
      conversions: db.conversions.slice(0, 300),
      lastDailyResetAsiaDhaka: db.lastDailyResetAsiaDhaka,
      publicStats: {
        totalUsers: publisherCount,
        totalManagers: managerUserIds.size,
        totalPaidUSD,
      },
    });
  });

  // 3. Real Smartlink Redirect Route: /go/:code and /smartlink/:code
  app.get(['/go/:code', '/smartlink/:code'], (req, res) => {
    const db = loadDb();
    const codeParam = String(req.params.code || '').trim();
    const pubId =
      String(req.query.aff || req.query.pub_id || req.query.pub || '').trim() ||
      'unattributed';
    const sub1 = String(req.query.sub1 || '');
    const sub2 = String(req.query.sub2 || '');

    const sl =
      db.smartlinks.find(
        (s) =>
          s.smartlinkCode.toLowerCase() === codeParam.toLowerCase() ||
          s.id.toLowerCase() === codeParam.toLowerCase()
      ) ||
      (codeParam.toUpperCase().includes('DAT')
        ? db.smartlinks.find((s) => s.smartlinkCode.includes('DAT'))
        : undefined) ||
      db.smartlinks[0];

    const publisher = db.users.find((u) => u.id === pubId);
    const clickId = `clk_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;

    const rawDest =
      (sl && isRealExternalUrl(sl.externalBaseUrl) ? sl.externalBaseUrl : undefined) ||
      (sl && isRealExternalUrl(sl.fallbackUrl) ? sl.fallbackUrl : undefined) ||
      (typeof req.query.dest === 'string' && isRealExternalUrl(req.query.dest)
        ? req.query.dest
        : undefined);

    const finalDestination = rawDest
      ? buildDestinationUrl(
          rawDest,
          clickId,
          pubId,
          sub1,
          sub2,
          sl?.smartlinkCode || codeParam
        )
      : sl?.fallbackUrl || `https://example.com/redirect?code=${encodeURIComponent(codeParam)}`;

    const newClick: ServerClick = {
      id: `clk_srv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      clickId,
      offerId: sl?.id || codeParam,
      offerName: sl ? `${sl.name} (${sl.smartlinkCode})` : `Smartlink ${codeParam}`,
      publisherId: pubId,
      publisherName: publisher?.name || pubId,
      managerId: publisher?.assignedManagerId || publisher?.referredByManagerId,
      ip: getClientIp(req),
      country: getClientCountry(req),
      device: detectDevice(String(req.headers['user-agent'] || '')),
      trafficSource: 'Smartlink Redirect',
      sub1: sub1 || undefined,
      sub2: sub2 || undefined,
      timestamp: new Date().toISOString(),
      isUnique: true,
      converted: false,
      destinationUrl: finalDestination,
    };

    db.clicks.unshift(newClick);
    if (db.clicks.length > 1000) db.clicks = db.clicks.slice(0, 1000);
    saveDb(db);

    if (finalDestination) {
      return res.redirect(302, finalDestination);
    }

    return res.status(200).send(
      renderTrackingFallbackHtml({
        title: sl?.name || 'Smartlink',
        code: sl?.smartlinkCode || codeParam,
        clickId,
        pubId,
        note: 'This click was tracked in your network. Add an External Offer URL (like your CPAJunkie Smartlink URL) in the Smartlink editor to automatically redirect visitors to the advertiser.',
      })
    );
  });

  // 4. Real Offer Redirect Route: /click?offer_id=...&pub_id=...
  app.get('/click', (req, res) => {
    const db = loadDb();
    const offerIdParam = String(req.query.offer_id || req.query.id || '').trim();
    const pubId =
      String(req.query.pub_id || req.query.aff || req.query.pub || '').trim() ||
      'unattributed';
    const sub1 = String(req.query.sub1 || '');
    const sub2 = String(req.query.sub2 || '');

    const offer = db.offers.find(
      (o) =>
        o.id.toLowerCase() === offerIdParam.toLowerCase() ||
        o.offerCode.toLowerCase() === offerIdParam.toLowerCase()
    );

    const publisher = db.users.find((u) => u.id === pubId);
    const clickId = `clk_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;

    const rawDest =
      (offer && isRealExternalUrl(offer.offerUrl) ? offer.offerUrl : undefined) ||
      (offer && isRealExternalUrl(offer.trackingUrlTemplate)
        ? offer.trackingUrlTemplate
        : undefined);

    const finalDestination = rawDest
      ? buildDestinationUrl(
          rawDest,
          clickId,
          pubId,
          sub1,
          sub2,
          offer?.offerCode || offerIdParam
        )
      : undefined;

    const newClick: ServerClick = {
      id: `clk_srv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      clickId,
      offerId: offer?.id || offerIdParam || 'offer',
      offerName: offer?.name || `Offer ${offerIdParam}`,
      publisherId: pubId,
      publisherName: publisher?.name || pubId,
      managerId: publisher?.assignedManagerId || publisher?.referredByManagerId,
      ip: getClientIp(req),
      country: getClientCountry(req),
      device: detectDevice(String(req.headers['user-agent'] || '')),
      trafficSource: 'Offer Tracking Link',
      sub1: sub1 || undefined,
      sub2: sub2 || undefined,
      timestamp: new Date().toISOString(),
      isUnique: true,
      converted: false,
      destinationUrl: finalDestination,
    };

    db.clicks.unshift(newClick);
    if (db.clicks.length > 1000) db.clicks = db.clicks.slice(0, 1000);
    saveDb(db);

    if (finalDestination) {
      return res.redirect(302, finalDestination);
    }

    return res.status(200).send(
      renderTrackingFallbackHtml({
        title: offer?.name || 'CPA Offer',
        code: offer?.offerCode || offerIdParam,
        clickId,
        pubId,
        note: 'This click was tracked in your network. Add an external Offer URL in the Offer editor to automatically redirect visitors to the external advertiser.',
      })
    );
  });

  // 5. Real Incoming S2S Postback Receiver (CPAJunkie & External Networks)
  app.all('/api/postback', (req, res) => {
    const db = loadDb();
    const data: Record<string, unknown> = {
      ...(req.query || {}),
      ...(typeof req.body === 'object' && req.body !== null ? req.body : {}),
    };

    const rawClickId = String(
      data.click_id ||
        data.clickid ||
        data.sid ||
        data.sub1 ||
        data.s1 ||
        data.subid ||
        data.sub_id ||
        data.sub_id1 ||
        data.aff_sub ||
        data.aff_sub1 ||
        data.cid ||
        data.tid ||
        ''
    ).trim();
    const rawTxid = String(
      data.txid ||
        data.transaction_id ||
        data.lead_id ||
        data.conversion_id ||
        data.code ||
        data.hash ||
        ''
    ).trim();
    const rawOfferId = String(
      data.offer_id || data.offerid || data.camp || data.campaign_id || ''
    ).trim();
    const rawPayout = String(
      data.payout || data.amount || data.revenue || data.sum || data.commission || '0'
    ).trim();
    const rawStatus = String(data.status ?? '1').toLowerCase().trim();
    const rawPubId = String(data.pub_id || data.aff || data.sub2 || data.s2 || '').trim();

    if (!rawClickId && !rawTxid) {
      return res.status(400).json({
        success: false,
        error: 'Missing click_id (or sid / txid) parameter',
      });
    }

    // Idempotency check
    const existing = db.conversions.find(
      (c) =>
        (rawClickId && c.clickId === rawClickId) ||
        (rawTxid && c.txid === rawTxid)
    );
    if (existing) {
      return res.status(200).json({
        success: true,
        duplicate: true,
        message: 'Conversion already processed',
        conversionId: existing.id,
      });
    }

    // Match original click
    const matchedClick = rawClickId
      ? db.clicks.find((c) => c.clickId === rawClickId)
      : undefined;

    const matchedOffer = db.offers.find(
      (o) =>
        o.id === (matchedClick?.offerId || rawOfferId) ||
        o.offerCode === rawOfferId
    );
    const matchedSmartlink = db.smartlinks.find(
      (s) =>
        s.id === (matchedClick?.offerId || rawOfferId) ||
        s.smartlinkCode === rawOfferId
    );

    const publisherId =
      matchedClick?.publisherId || rawPubId || 'unattributed';
    const matchedPublisher = db.users.find((u) => u.id === publisherId);

    // Map external status values (CPAJunkie / FlexMediaX: 1/approved/confirmed = Approved, 2/rejected/declined/trash = Rejected, 0/pending/hold = Pending)
    let normalizedStatus: 'approved' | 'pending' | 'rejected' = 'approved';
    if (
      rawStatus === '2' ||
      rawStatus === 'rejected' ||
      rawStatus === 'reject' ||
      rawStatus === 'declined' ||
      rawStatus === 'cancelled' ||
      rawStatus === 'canceled' ||
      rawStatus === 'trash' ||
      rawStatus === 'reversed'
    ) {
      normalizedStatus = 'rejected';
    } else if (rawStatus === '0' || rawStatus === 'pending' || rawStatus === 'hold') {
      normalizedStatus = 'pending';
    } else {
      normalizedStatus = 'approved';
    }

    const parsedPayout = parseFloat(rawPayout);
    const finalPayout =
      !Number.isNaN(parsedPayout) && parsedPayout > 0
        ? parsedPayout
        : matchedOffer?.payout || matchedSmartlink?.epc || 1.0;

    const now = new Date().toISOString();
    const txid =
      rawTxid ||
      `TXN-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase()}`;

    const newConversion: ServerConversion = {
      id: `conv_srv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      clickId: rawClickId || txid,
      offerId: matchedClick?.offerId || matchedOffer?.id || matchedSmartlink?.id || rawOfferId || 'ext_offer',
      offerName:
        matchedClick?.offerName ||
        matchedOffer?.name ||
        matchedSmartlink?.name ||
        (rawOfferId ? `External Offer #${rawOfferId}` : 'External Network Offer'),
      publisherId,
      publisherName:
        matchedClick?.publisherName || matchedPublisher?.name || publisherId,
      managerId:
        matchedClick?.managerId ||
        matchedPublisher?.assignedManagerId ||
        matchedPublisher?.referredByManagerId,
      payout: Number(finalPayout.toFixed(2)),
      currency: 'USD',
      status: normalizedStatus,
      txid,
      country:
        String(data.country || matchedClick?.country || 'US').toUpperCase(),
      ip: String(data.ip || data.ip_address || matchedClick?.ip || getClientIp(req)),
      device: String(data.ua_target || data.device || matchedClick?.device || 'Web'),
      trafficSource: matchedClick?.trafficSource || 'External Postback',
      sub1: matchedClick?.sub1 || (data.sub1 ? String(data.sub1) : undefined),
      timestamp: now,
      approvedAt: normalizedStatus === 'approved' ? now : undefined,
      isAutoApproved: normalizedStatus === 'approved',
      source: 's2s_postback',
    };

    if (matchedClick) {
      matchedClick.converted = true;
    }

    db.conversions.unshift(newConversion);
    if (db.conversions.length > 1000) db.conversions = db.conversions.slice(0, 1000);
    saveDb(db);

    return res.status(200).json({
      success: true,
      message: 'Conversion processed successfully',
      conversionId: newConversion.id,
      clickId: newConversion.clickId,
      status: newConversion.status,
      payout: newConversion.payout,
    });
  });

  // 6. Vite Dev Middleware / Production Static Assets
  const distDir = path.join(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.RENDER === 'true' && fs.existsSync(distIndexPath));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (fs.existsSync(distIndexPath)) {
        res.sendFile(distIndexPath);
      } else {
        res.status(503).send('Application build not found. Please run npm run build.');
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClickDealer full-stack server running on http://0.0.0.0:${PORT} (DB: ${DB_FILE})`);
    setInterval(() => {
      loadDb();
    }, 30000);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

