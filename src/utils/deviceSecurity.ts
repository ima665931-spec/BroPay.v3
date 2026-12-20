export const WELCOME_SCRATCH_MIN_INR = 16;
export const WELCOME_SCRATCH_MAX_INR = 21;
export const DEVICE_ID_STORAGE_KEY = 'bropay_device_id_v1';

export interface NetworkAccessCheckPayload {
  ip: string;
  countryCode: string;
  countryName: string;
  city?: string;
  region?: string;
  location?: string;
  isIndia: boolean;
  isVpnOrProxy: boolean;
  isDatacenter: boolean;
  allowed: boolean;
  reason?: string;
  isp?: string;
  checkedAt: string;
  isLocalDev?: boolean;
}

export interface NetworkAccessDecision {
  allowed: boolean;
  blockKind: 'none' | 'non_india' | 'vpn_proxy' | 'check_failed';
  title: string;
  message: string;
  countryCode: string;
  countryName: string;
  city?: string;
  region?: string;
  location?: string;
  ip: string;
  isIndia: boolean;
  isVpnOrProxy: boolean;
  isDatacenter: boolean;
  isLocalDev: boolean;
  isp?: string;
}

/**
 * Generates a random integer reward strictly between ₹16 and ₹21 inclusive.
 */
export function generateWelcomeScratchReward(
  rng: () => number = () => Math.random()
): number {
  const sample = rng();
  const clamped = Number.isFinite(sample)
    ? Math.max(0, Math.min(0.9999999, sample))
    : 0.5;
  const span = WELCOME_SCRATCH_MAX_INR - WELCOME_SCRATCH_MIN_INR + 1;
  return WELCOME_SCRATCH_MIN_INR + Math.floor(clamped * span);
}

export function isValidWelcomeScratchReward(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= WELCOME_SCRATCH_MIN_INR &&
    value <= WELCOME_SCRATCH_MAX_INR
  );
}

/**
 * Builds a deterministic Firestore-safe doc ID from a client IP address.
 */
export function toIpLockKey(ip: string): string {
  const cleaned = (ip || 'unknown')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  const base = cleaned || 'unknown';
  return `ip_${base}`.slice(0, 64);
}

/**
 * Checks whether an IPv4 or IPv6 address is loopback / RFC1918 private.
 */
export function isPrivateOrLoopbackIp(rawIp: string): boolean {
  const ip = (rawIp || '').trim().replace(/^::ffff:/i, '');
  if (!ip || ip === 'unknown') return true;
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (/^(fc|fd)[0-9a-f]{2}:/i.test(ip) || /^fe80:/i.test(ip)) return true;
  return false;
}

export function formatGeoLocation(
  city?: string,
  region?: string,
  country?: string
): string {
  const parts = [city, region, country]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter((p) => p.length > 0 && p.toLowerCase() !== 'unknown');
  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.some((u) => u.toLowerCase() === part.toLowerCase())) {
      unique.push(part);
    }
  }
  return unique.join(', ') || 'Unknown';
}

export function isValidPublicIp(rawIp: string): boolean {
  const ip = (rawIp || '').trim().replace(/^::ffff:/i, '');
  if (!ip || isPrivateOrLoopbackIp(ip)) return false;
  const ipv4 =
    /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  const ipv6 = /^[0-9a-f:]{3,45}$/i;
  return ipv4.test(ip) || (ip.includes(':') && ipv6.test(ip));
}

/**
 * Checks whether an ISP / organization string explicitly matches a consumer VPN / Tor provider.
 * Safe to apply even on mobile carrier IPs because legitimate Indian telcos do not contain these.
 */
export function looksLikeExplicitVpnBrand(orgOrIsp: string): boolean {
  const value = (orgOrIsp || '').toLowerCase();
  if (!value) return false;
  const regexes = [
    /\bnordvpn\b/,
    /\bexpressvpn\b/,
    /\bsurfshark\b/,
    /\bprotonvpn\b/,
    /\bproton\s*ag\b/,
    /\bmullvad\b/,
    /\bcyberghost\b/,
    /\bprivate internet access\b/,
    /\bwindscribe\b/,
    /\bipvanish\b/,
    /\btunnelbear\b/,
    /\bhotspot shield\b/,
    /\bcloudflare\s*warp\b/,
    /\btor\s*exit\b/,
    /\bprivoxy\b/,
    /\bhide\.me\b/,
    /\bpurevpn\b/,
    /\bzenmate\b/,
    /\bastrill\b/,
    /\bvyprvpn\b/,
  ];
  return regexes.some((re) => re.test(value));
}

/**
 * Checks whether an ISP / organization string strongly indicates a VPN, proxy, Tor exit, or datacenter.
 * Uses word boundaries for short tokens so legitimate Indian ISP names are never falsely flagged.
 */
export function looksLikeVpnOrProxyOrg(orgOrIsp: string): boolean {
  const value = (orgOrIsp || '').toLowerCase();
  if (!value) return false;
  if (looksLikeExplicitVpnBrand(value)) return true;
  const regexes = [
    /\bvpn\b/,
    /\bproxy\b/,
    /\bdigitalocean\b/,
    /\blinode\b/,
    /\bvultr\b/,
    /\bhetzner\b/,
    /\bovh(?:cloud|\s+sas)?\b/,
    /\bcontabo\b/,
    /\bchoopa\b/,
    /\bm247\b/,
    /\bdatacamp\b/,
    /\bleaseweb\b/,
    /\bscaleway\b/,
    /\bamazon\s+aws\b/,
    /\bamazon\s+technologies\b/,
    /\baws\b/,
    /\bgoogle\s+cloud\b/,
    /\bmicrosoft\s+azure\b/,
    /\boracle\s+cloud\b/,
    /\bkamatera\b/,
    /\bhostinger\b/,
    /\bcloudflare\b/,
  ];
  return regexes.some((re) => re.test(value));
}

export function evaluateNetworkAccess(
  payload: Partial<NetworkAccessCheckPayload> | null | undefined
): NetworkAccessDecision {
  if (!payload) {
    return {
      allowed: false,
      blockKind: 'check_failed',
      title: 'Network Verification Required',
      message:
        'Unable to verify your Indian IP connection right now. Disable any VPN or proxy and try again.',
      countryCode: 'XX',
      countryName: 'Unknown',
      ip: 'unknown',
      isIndia: false,
      isVpnOrProxy: false,
      isDatacenter: false,
      isLocalDev: false,
    };
  }

  const ip = typeof payload.ip === 'string' && payload.ip.trim() ? payload.ip.trim() : 'unknown';
  const countryCode = (payload.countryCode || '').trim().toUpperCase() || 'XX';
  const countryName = (payload.countryName || '').trim() || (countryCode === 'IN' ? 'India' : 'Unknown');
  const city = typeof payload.city === 'string' && payload.city.trim() ? payload.city.trim() : undefined;
  const region = typeof payload.region === 'string' && payload.region.trim() ? payload.region.trim() : undefined;
  const location =
    (typeof payload.location === 'string' && payload.location.trim()) ||
    formatGeoLocation(city, region, countryName);
  const isLocalDev = Boolean(payload.isLocalDev);
  const isp = typeof payload.isp === 'string' ? payload.isp.trim() : undefined;
  const isVpnOrProxy = Boolean(payload.isVpnOrProxy);
  const isDatacenter = Boolean(payload.isDatacenter);
  const isIndia = payload.isIndia !== undefined ? Boolean(payload.isIndia) : countryCode === 'IN';

  if (isVpnOrProxy || isDatacenter) {
    return {
      allowed: false,
      blockKind: 'vpn_proxy',
      title: 'VPN or Proxy Detected',
      message:
        payload.reason ||
        'VPN, proxy, Tor, and datacenter connections are blocked on BroPay. Please switch to a direct Indian mobile data or home broadband network.',
      countryCode,
      countryName,
      city,
      region,
      location,
      ip,
      isIndia,
      isVpnOrProxy: true,
      isDatacenter,
      isLocalDev,
      isp,
    };
  }

  if (!isIndia) {
    return {
      allowed: false,
      blockKind: 'non_india',
      title: 'Access Restricted to India',
      message:
        payload.reason ||
        `BroPay is strictly available for Indian IP addresses only. Your current location (${location}) is not permitted.`,
      countryCode,
      countryName,
      city,
      region,
      location,
      ip,
      isIndia: false,
      isVpnOrProxy: false,
      isDatacenter: false,
      isLocalDev,
      isp,
    };
  }

  return {
    allowed: payload.allowed !== false,
    blockKind: payload.allowed === false ? 'check_failed' : 'none',
    title: 'Verified Indian Network',
    message: 'Direct Indian network verified.',
    countryCode,
    countryName,
    city,
    region,
    location,
    ip,
    isIndia: true,
    isVpnOrProxy: false,
    isDatacenter: false,
    isLocalDev,
    isp,
  };
}

export function buildDeviceConflictMessage(boundEmail: string): string {
  const safeEmail = (boundEmail || 'your existing account').trim();
  return `This device is already registered with another BroPay account. Please try login with ${safeEmail}`;
}

function simpleHashHex(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (
    (h2 >>> 0).toString(16).padStart(8, '0') +
    (h1 >>> 0).toString(16).padStart(8, '0')
  );
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  }
  return (simpleHashHex(input) + simpleHashHex(`bp:${input}`)).slice(0, 32);
}

function getCanvasSignature(): string {
  if (typeof document === 'undefined') return 'no-dom';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'no-2d';
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(10, 8, 90, 20);
    ctx.fillStyle = '#111827';
    ctx.fillText('BroPayDeviceFP-v1', 14, 12);
    return canvas.toDataURL().slice(-120);
  } catch {
    return 'canvas-err';
  }
}

/**
 * Generates or retrieves the persistent hardware-bound Device ID for this browser/device.
 * Combines stable hardware/screen/timezone/canvas traits with localStorage so even if
 * localStorage is partially cleared, the fingerprint remains consistent on the same device.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  if (typeof window === 'undefined') return 'dev_server_fallback';

  try {
    const stored = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (stored && /^dev_[a-f0-9]{16,40}$/i.test(stored)) {
      return stored;
    }
  } catch {
    // ignore storage errors
  }

  // Optional native Android bridge hook if present
  const nativeBridge = window as unknown as {
    BroPayNative?: { getDeviceId?: () => string };
    Capacitor?: { Plugins?: { Device?: { getId?: () => Promise<{ identifier?: string }> } } };
  };
  let nativeId = '';
  try {
    if (typeof nativeBridge.BroPayNative?.getDeviceId === 'function') {
      nativeId = String(nativeBridge.BroPayNative.getDeviceId() || '');
    } else if (nativeBridge.Capacitor?.Plugins?.Device?.getId) {
      const info = await nativeBridge.Capacitor.Plugins.Device.getId();
      nativeId = String(info?.identifier || '');
    }
  } catch {
    nativeId = '';
  }

  const nav = window.navigator;
  const scr = window.screen;
  const tz = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      return '';
    }
  })();

  const components = [
    nativeId,
    nav.userAgent || '',
    nav.platform || '',
    nav.language || '',
    String(nav.hardwareConcurrency || ''),
    String((nav as unknown as { deviceMemory?: number }).deviceMemory || ''),
    String(nav.maxTouchPoints || ''),
    `${scr?.width || 0}x${scr?.height || 0}x${scr?.colorDepth || 0}`,
    String(window.devicePixelRatio || 1),
    tz,
    getCanvasSignature(),
  ].join('|');

  const hash = await sha256Hex(components);
  const deviceId = `dev_${hash}`;

  try {
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, deviceId);
  } catch {
    // ignore storage errors
  }

  return deviceId;
}

export function normalizeDeviceEmail(email: string): string {
  return (email || '').trim().toLowerCase();
}

export function isSameAccountForDeviceLock(params: {
  boundUid?: string;
  boundEmail?: string;
  candidateUid: string;
  candidateEmail: string;
}): boolean {
  const bUid = (params.boundUid || '').trim();
  const cUid = (params.candidateUid || '').trim();
  if (bUid && cUid && bUid === cUid) return true;
  const bEmail = normalizeDeviceEmail(params.boundEmail || '');
  const cEmail = normalizeDeviceEmail(params.candidateEmail || '');
  if (bEmail && cEmail && bEmail === cEmail) return true;
  return false;
}
