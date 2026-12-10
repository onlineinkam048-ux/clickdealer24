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
}

interface ServerUser {
  id: string;
  name: string;
  role: string;
  assignedManagerId?: string;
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
  clicks: ServerClick[];
  conversions: ServerConversion[];
  lastDailyResetAsiaDhaka?: string;
  autoDailyMidnightReset?: boolean;
}

const DATA_DIR = path.join(__dirname, '.data');
const DB_FILE = path.join(DATA_DIR, 'tracking-db.json');

function getAsiaDhakaDateString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

const DEFAULT_SERVER_SMARTLINKS: ServerSmartlink[] = [
  {
    id: 'sl_dating_global',
    smartlinkCode: 'SL-DATING-PRO',
    name: 'Global Dating & Casual Encounters Smartlink',
    externalBaseUrl: 'https://offers.clickdealer.cpa/dating',
    fallbackUrl: 'https://offers.clickdealer.cpa/dating',
    status: 'active',
    epc: 0.45,
  },
  {
    id: 'sl_dating_684',
    smartlinkCode: 'SL-DAT-684',
    name: 'Dating & Casual Encounters Smartlink #684',
    externalBaseUrl: 'https://offers.clickdealer.cpa/dating',
    fallbackUrl: 'https://offers.clickdealer.cpa/dating',
    status: 'active',
    epc: 0.42,
  },
  {
    id: 'sl_sweeps_tier1',
    smartlinkCode: 'SL-SWEEPS-MAX',
    name: 'Mega Sweepstakes & Vouchers Smartlink',
    externalBaseUrl: 'https://offers.clickdealer.cpa/sweeps',
    fallbackUrl: 'https://offers.clickdealer.cpa/sweeps',
    status: 'active',
    epc: 0.38,
  },
  {
    id: 'sl_crypto_forex',
    smartlinkCode: 'SL-CRYPTO-FIN',
    name: 'Crypto & Regulated Trading Smartlink',
    externalBaseUrl: 'https://offers.clickdealer.cpa/crypto',
    fallbackUrl: 'https://offers.clickdealer.cpa/crypto',
    status: 'active',
    epc: 1.25,
  },
];

const DEFAULT_SERVER_OFFERS: ServerOffer[] = [
  {
    id: 'off_dating_soi_01',
    offerCode: 'OFF-101',
    name: 'FlirtLocal - SOI Mobile Dating (US/UK/CA/AU)',
    offerUrl: 'https://offers.clickdealer.cpa/dating/flirtlocal',
    trackingUrlTemplate: 'https://offers.clickdealer.cpa/dating/flirtlocal',
    payout: 2.8,
    currency: 'USD',
    status: 'active',
  },
  {
    id: 'off_sweeps_walmart',
    offerCode: 'OFF-102',
    name: '$1,000 Walmart Gift Card Sweepstakes',
    offerUrl: 'https://offers.clickdealer.cpa/sweeps/walmart',
    trackingUrlTemplate: 'https://offers.clickdealer.cpa/sweeps/walmart',
    payout: 3.2,
    currency: 'USD',
    status: 'active',
  },
];

let memoryDb: TrackingDB = {
  smartlinks: [...DEFAULT_SERVER_SMARTLINKS],
  offers: [...DEFAULT_SERVER_OFFERS],
  users: [],
  clicks: [],
  conversions: [],
  lastDailyResetAsiaDhaka: getAsiaDhakaDateString(),
  autoDailyMidnightReset: true,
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

function loadDb(): TrackingDB {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<TrackingDB>;
      const loadedSmartlinks = Array.isArray(parsed.smartlinks) && parsed.smartlinks.length > 0
        ? parsed.smartlinks
        : [...DEFAULT_SERVER_SMARTLINKS];
      const loadedOffers = Array.isArray(parsed.offers) && parsed.offers.length > 0
        ? parsed.offers
        : [...DEFAULT_SERVER_OFFERS];
      memoryDb = {
        smartlinks: loadedSmartlinks,
        offers: loadedOffers,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        clicks: Array.isArray(parsed.clicks) ? parsed.clicks : [],
        conversions: Array.isArray(parsed.conversions) ? parsed.conversions : [],
        lastDailyResetAsiaDhaka: parsed.lastDailyResetAsiaDhaka || getAsiaDhakaDateString(),
        autoDailyMidnightReset: parsed.autoDailyMidnightReset !== false,
      };
    } else {
      memoryDb = {
        smartlinks: [...DEFAULT_SERVER_SMARTLINKS],
        offers: [...DEFAULT_SERVER_OFFERS],
        users: [],
        clicks: [],
        conversions: [],
        lastDailyResetAsiaDhaka: getAsiaDhakaDateString(),
        autoDailyMidnightReset: true,
      };
    }
  } catch (err) {
    console.warn('Could not read tracking DB file, using memory state:', err);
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
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // 1. Sync Smartlinks, Offers, and Users from Browser Store to Server
  app.post('/api/sync/config', (req, res) => {
    const db = loadDb();
    const { smartlinks, offers, users } = req.body || {};

    if (Array.isArray(smartlinks)) {
      db.smartlinks = smartlinks;
    }
    if (Array.isArray(offers)) {
      db.offers = offers;
    }
    if (Array.isArray(users)) {
      db.users = users;
    }

    if (typeof req.body?.autoDailyMidnightReset === 'boolean') {
      db.autoDailyMidnightReset = req.body.autoDailyMidnightReset;
    }

    saveDb(db);
    return res.json({
      success: true,
      counts: {
        smartlinks: db.smartlinks.length,
        offers: db.offers.length,
        users: db.users.length,
      },
    });
  });

  // 1b. Clear server clicks & conversions on daily midnight reset
  app.post('/api/sync/daily-reset', (_req, res) => {
    const db = loadDb();
    db.clicks = [];
    db.conversions = [];
    db.lastDailyResetAsiaDhaka = getAsiaDhakaDateString();
    saveDb(db);
    return res.json({ success: true, resetDate: db.lastDailyResetAsiaDhaka });
  });

  // 2. Pull Server-Recorded Clicks & External Postback Conversions back into Browser Store
  app.get('/api/sync/events', (_req, res) => {
    const db = loadDb();
    return res.json({
      success: true,
      clicks: db.clicks.slice(0, 300),
      conversions: db.conversions.slice(0, 300),
      lastDailyResetAsiaDhaka: db.lastDailyResetAsiaDhaka,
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
      managerId: publisher?.assignedManagerId,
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
      managerId: publisher?.assignedManagerId,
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
      managerId: matchedClick?.managerId || matchedPublisher?.assignedManagerId,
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
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClickDealer full-stack server running on http://0.0.0.0:${PORT}`);
    setInterval(() => {
      loadDb();
    }, 30000);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
