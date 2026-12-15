export interface ClientDeviceInfo {
  deviceId: string;
  hardwareHash: string;
  deviceLabel: string;
}

const DEVICE_STORAGE_KEY = 'cd_device_id_v1';

function fnv1aHex(input: string, seed = 0x811c9dc5): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function getCanvasSignature(): string {
  if (typeof document === 'undefined') return 'no_canvas';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 40;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'no_2d';
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial, sans-serif';
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(10, 4, 80, 18);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('cd-device-fp-v1', 4, 8);
    return canvas.toDataURL().slice(-80);
  } catch {
    return 'canvas_err';
  }
}

export function detectClientDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = (navigator.userAgent || '').toLowerCase();

  let browser = 'Browser';
  if (ua.includes('edg/')) browser = 'Edge';
  else if (ua.includes('opr/') || ua.includes('opera')) browser = 'Opera';
  else if (ua.includes('chrome') && !ua.includes('edg')) browser = 'Chrome';
  else if (ua.includes('firefox')) browser = 'Firefox';
  else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari';

  let os = 'Web Device';
  if (ua.includes('iphone')) os = 'iPhone';
  else if (ua.includes('ipad')) os = 'iPad';
  else if (ua.includes('android')) os = 'Android';
  else if (ua.includes('windows')) os = 'Windows';
  else if (ua.includes('mac os') || ua.includes('macintosh')) os = 'MacOS';
  else if (ua.includes('linux')) os = 'Linux';

  return `${browser} • ${os}`;
}

export function computeHardwareHash(): string {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'hw_server_env';
  }
  const tz = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  })();

  const navAny = navigator as Navigator & { deviceMemory?: number };
  const signals = [
    navigator.userAgent || '',
    navigator.platform || '',
    navigator.language || '',
    String(navigator.hardwareConcurrency || 0),
    String(navAny.deviceMemory || 0),
    `${window.screen?.width || 0}x${window.screen?.height || 0}x${window.screen?.colorDepth || 0}`,
    String(window.devicePixelRatio || 1),
    tz,
    getCanvasSignature(),
  ].join('|');

  const h1 = fnv1aHex(signals, 0x811c9dc5);
  const h2 = fnv1aHex(signals.split('').reverse().join(''), 0x01000193);
  return `hw_${h1}${h2}`;
}

export function getOrCreateClientDeviceInfo(): ClientDeviceInfo {
  const hardwareHash = computeHardwareHash();
  const deviceLabel = detectClientDeviceLabel();

  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return {
      deviceId: `dev_${hardwareHash.replace(/^hw_/, '')}`,
      hardwareHash,
      deviceLabel,
    };
  }

  try {
    const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_\-]{6,120}$/.test(existing)) {
      return { deviceId: existing, hardwareHash, deviceLabel };
    }
    const generated = `dev_${hardwareHash.replace(/^hw_/, '')}`;
    localStorage.setItem(DEVICE_STORAGE_KEY, generated);
    return { deviceId: generated, hardwareHash, deviceLabel };
  } catch {
    return {
      deviceId: `dev_${hardwareHash.replace(/^hw_/, '')}`,
      hardwareHash,
      deviceLabel,
    };
  }
}
