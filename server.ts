import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INVESTMENT_PLANS } from './src/data/catalog.ts';
import {
  evaluateNetworkAccess,
  formatGeoLocation,
  isPrivateOrLoopbackIp,
  isValidPublicIp,
  looksLikeExplicitVpnBrand,
  looksLikeVpnOrProxyOrg,
  type NetworkAccessCheckPayload,
} from './src/utils/deviceSecurity.ts';
import {
  DEFAULT_ORDER_FEED_CONFIG,
  ORDER_WINDOW_SIZE,
  calculateOrderFeeBreakdown,
  createInitialLiveOrders,
  filterLiveOrders,
  sanitizeOrderFeedConfig,
  tickLiveOrderFeed,
  type LiveOrder,
  type LiveOrderFilter,
  type LiveOrderSide,
  type OrderFeedConfig,
} from './src/utils/orders.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT =
  process.env.NODE_ENV !== 'production'
    ? 3000
    : Number(process.env.PORT) || 3000;

interface RealIpGeo {
  ip: string;
  countryCode: string;
  countryName: string;
  city: string;
  region: string;
  location: string;
  isp: string;
  org: string;
  asText: string;
  mobile: boolean;
  proxy: boolean;
  hosting: boolean;
  source: 'ip-api' | 'ipwho' | 'geojs';
}

interface CachedGeoEntry {
  expiresAt: number;
  geo: RealIpGeo;
}

const ipGeoCache = new Map<string, CachedGeoEntry>();
const NETWORK_CACHE_TTL_MS = 5 * 60 * 1000;

function normalizeIpToken(raw: string): string {
  return (raw || '').trim().replace(/^::ffff:/i, '').replace(/^\[|\]$/g, '');
}

function extractClientIp(req: express.Request): string {
  const candidates: string[] = [];
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) {
    candidates.push(normalizeIpToken(cfIp));
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    candidates.push(normalizeIpToken(realIp));
  }
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedList = Array.isArray(forwarded)
    ? forwarded.flatMap((v) => String(v).split(','))
    : typeof forwarded === 'string'
    ? forwarded.split(',')
    : [];
  for (const hop of forwardedList) {
    const clean = normalizeIpToken(hop);
    if (clean) candidates.push(clean);
  }
  if (req.socket.remoteAddress) {
    candidates.push(normalizeIpToken(req.socket.remoteAddress));
  }

  // Prefer the first real public IP hop (skips internal proxy/load-balancer RFC1918 hops)
  const firstPublic = candidates.find((ip) => isValidPublicIp(ip));
  if (firstPublic) return firstPublic;
  return candidates[0] || '127.0.0.1';
}

function hasSuspiciousProxyHeaders(req: express.Request): boolean {
  const via = typeof req.headers['via'] === 'string' ? req.headers['via'].trim() : '';
  const proxyId =
    typeof req.headers['x-proxy-id'] === 'string' ? req.headers['x-proxy-id'].trim() : '';
  const proxyConnection =
    typeof req.headers['proxy-connection'] === 'string'
      ? req.headers['proxy-connection'].trim()
      : '';
  // Ignore Google Cloud Run's standard "1.1 google" Via header
  return Boolean(proxyId || proxyConnection || /\b(tor|privoxy|squid|vpn)\b/i.test(via));
}

function isGoogleCloudProxyGeo(geo: RealIpGeo | null): boolean {
  if (!geo) return false;
  const combined = `${geo.isp} ${geo.org} ${geo.asText}`.toLowerCase();
  return (
    (combined.includes('as15169') ||
      combined.includes('as396982') ||
      combined.includes('google cloud') ||
      combined.includes('google llc')) &&
    (geo.hosting || combined.includes('google'))
  );
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 3500): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function lookupIpGeo(ip: string): Promise<RealIpGeo | null> {
  const cleanIp = normalizeIpToken(ip);
  if (!isValidPublicIp(cleanIp)) return null;

  const cached = ipGeoCache.get(cleanIp);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.geo;
  }

  // 1. Primary: ip-api.com (accurate city, state, country, ISP + real proxy/hosting/mobile flags)
  const ipApi = await fetchJsonWithTimeout<{
    status?: string;
    query?: string;
    country?: string;
    countryCode?: string;
    regionName?: string;
    city?: string;
    isp?: string;
    org?: string;
    as?: string;
    mobile?: boolean;
    proxy?: boolean;
    hosting?: boolean;
  }>(
    `http://ip-api.com/json/${encodeURIComponent(cleanIp)}?fields=status,country,countryCode,regionName,city,isp,org,as,proxy,hosting,mobile,query`,
    3500
  );
  if (ipApi && ipApi.status === 'success' && ipApi.countryCode) {
    const countryCode = ipApi.countryCode.trim().toUpperCase();
    const countryName = (ipApi.country || (countryCode === 'IN' ? 'India' : countryCode)).trim();
    const city = (ipApi.city || '').trim();
    const region = (ipApi.regionName || '').trim();
    const isp = (ipApi.isp || ipApi.org || '').trim();
    const geo: RealIpGeo = {
      ip: (ipApi.query || cleanIp).trim(),
      countryCode,
      countryName,
      city,
      region,
      location: formatGeoLocation(city, region, countryName),
      isp: isp || 'Broadband ISP',
      org: (ipApi.org || '').trim(),
      asText: (ipApi.as || '').trim(),
      mobile: Boolean(ipApi.mobile),
      proxy: Boolean(ipApi.proxy),
      hosting: Boolean(ipApi.hosting),
      source: 'ip-api',
    };
    ipGeoCache.set(cleanIp, { expiresAt: Date.now() + NETWORK_CACHE_TTL_MS, geo });
    return geo;
  }

  // 2. Fallback: ipwho.is
  const ipWho = await fetchJsonWithTimeout<{
    success?: boolean;
    ip?: string;
    country?: string;
    country_code?: string;
    region?: string;
    city?: string;
    connection?: { isp?: string; org?: string; asn?: number };
    security?: { vpn?: boolean; proxy?: boolean; tor?: boolean; hosting?: boolean; anonymous?: boolean };
  }>(`https://ipwho.is/${encodeURIComponent(cleanIp)}`, 3500);
  if (ipWho && ipWho.success !== false && ipWho.country_code) {
    const countryCode = ipWho.country_code.trim().toUpperCase();
    const countryName = (ipWho.country || (countryCode === 'IN' ? 'India' : countryCode)).trim();
    const city = (ipWho.city || '').trim();
    const region = (ipWho.region || '').trim();
    const isp = (ipWho.connection?.isp || ipWho.connection?.org || '').trim();
    const org = (ipWho.connection?.org || '').trim();
    const asnText = ipWho.connection?.asn ? `AS${ipWho.connection.asn} ${org}` : org;
    const sec = ipWho.security ?? {};
    const geo: RealIpGeo = {
      ip: (ipWho.ip || cleanIp).trim(),
      countryCode,
      countryName,
      city,
      region,
      location: formatGeoLocation(city, region, countryName),
      isp: isp || 'Broadband ISP',
      org,
      asText: asnText,
      mobile: false,
      proxy: Boolean(sec.vpn || sec.proxy || sec.tor || sec.anonymous),
      hosting: Boolean(sec.hosting),
      source: 'ipwho',
    };
    ipGeoCache.set(cleanIp, { expiresAt: Date.now() + NETWORK_CACHE_TTL_MS, geo });
    return geo;
  }

  // 3. Fallback: get.geojs.io
  const geoJs = await fetchJsonWithTimeout<{
    ip?: string;
    country?: string;
    country_code?: string;
    region?: string;
    city?: string;
    organization_name?: string;
    organization?: string;
  }>(`https://get.geojs.io/v1/ip/geo/${encodeURIComponent(cleanIp)}.json`, 3500);
  if (geoJs && geoJs.country_code) {
    const countryCode = geoJs.country_code.trim().toUpperCase();
    const countryName = (geoJs.country || (countryCode === 'IN' ? 'India' : countryCode)).trim();
    const city = (geoJs.city || '').trim();
    const region = (geoJs.region || '').trim();
    const isp = (geoJs.organization_name || geoJs.organization || '').trim();
    const geo: RealIpGeo = {
      ip: (geoJs.ip || cleanIp).trim(),
      countryCode,
      countryName,
      city,
      region,
      location: formatGeoLocation(city, region, countryName),
      isp: isp || 'Broadband ISP',
      org: isp,
      asText: (geoJs.organization || '').trim(),
      mobile: false,
      proxy: false,
      hosting: false,
      source: 'geojs',
    };
    ipGeoCache.set(cleanIp, { expiresAt: Date.now() + NETWORK_CACHE_TTL_MS, geo });
    return geo;
  }

  return null;
}

function isPreviewHost(req: express.Request): boolean {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  return (
    host.includes('localhost') ||
    host.includes('127.0.0.1') ||
    host.includes('.run.app') ||
    host.includes('aistudio')
  );
}

async function resolveEffectiveIpAndGeo(req: express.Request): Promise<{
  ip: string;
  geo: RealIpGeo | null;
  isLocalDev: boolean;
}> {
  const serverExtractedIp = extractClientIp(req);
  const queryClientIp = normalizeIpToken(String(req.query.clientIp ?? ''));
  const serverIsPrivate = isPrivateOrLoopbackIp(serverExtractedIp);

  // If request arrived directly from a real public non-proxy IP, ALWAYS trust the server socket/header IP
  if (!serverIsPrivate) {
    const serverGeo = await lookupIpGeo(serverExtractedIp);
    const behindGoogleProxy = isPreviewHost(req) && isGoogleCloudProxyGeo(serverGeo);
    if (!behindGoogleProxy) {
      return { ip: serverGeo?.ip || serverExtractedIp, geo: serverGeo, isLocalDev: false };
    }
    // Behind AI Studio / Cloud Run preview proxy: server saw Google's proxy IP, not the user's real IP
    if (isValidPublicIp(queryClientIp)) {
      const realUserGeo = await lookupIpGeo(queryClientIp);
      return { ip: realUserGeo?.ip || queryClientIp, geo: realUserGeo, isLocalDev: false };
    }
    return { ip: serverGeo?.ip || serverExtractedIp, geo: serverGeo, isLocalDev: true };
  }

  // Local dev / private network: if browser supplied its real public IP, look it up for real geo!
  if (isValidPublicIp(queryClientIp)) {
    const realUserGeo = await lookupIpGeo(queryClientIp);
    return { ip: realUserGeo?.ip || queryClientIp, geo: realUserGeo, isLocalDev: false };
  }

  return { ip: serverExtractedIp, geo: null, isLocalDev: true };
}

async function performNetworkCheck(req: express.Request): Promise<NetworkAccessCheckPayload> {
  const serverIp = extractClientIp(req);
  const nowIso = new Date().toISOString();
  const simCountry = String(req.query.simulateCountry ?? '').trim().toUpperCase();
  const simVpn = String(req.query.simulateVpn ?? '').trim() === '1';

  // Verification / QA overrides (only respected on local/dev/preview environments)
  if ((isPrivateOrLoopbackIp(serverIp) || isPreviewHost(req)) && (simCountry || simVpn)) {
    const code = simCountry || 'IN';
    const isIndia = code === 'IN';
    const isVpn = simVpn;
    const countryName = code === 'IN' ? 'India' : code === 'US' ? 'United States' : code;
    const base: NetworkAccessCheckPayload = {
      ip: serverIp,
      countryCode: code,
      countryName,
      city: isIndia ? 'Mumbai' : 'New York',
      region: isIndia ? 'Maharashtra' : 'New York',
      location: isIndia ? 'Mumbai, Maharashtra, India' : `${countryName}`,
      isIndia,
      isVpnOrProxy: isVpn,
      isDatacenter: isVpn,
      allowed: isIndia && !isVpn,
      isp: isVpn ? 'Simulated VPN Proxy' : 'Simulated ISP',
      checkedAt: nowIso,
      isLocalDev: true,
    };
    const decision = evaluateNetworkAccess(base);
    return {
      ...base,
      allowed: decision.allowed,
      reason: decision.allowed ? undefined : decision.message,
    };
  }

  const { ip: effectiveIp, geo, isLocalDev } = await resolveEffectiveIpAndGeo(req);

  // Allow pure local dev when no public IP is available
  if (isLocalDev && !geo) {
    return {
      ip: effectiveIp,
      countryCode: 'IN',
      countryName: 'India',
      city: '',
      region: '',
      location: 'Local Development',
      isIndia: true,
      isVpnOrProxy: false,
      isDatacenter: false,
      allowed: true,
      isp: 'Local Network',
      checkedAt: nowIso,
      isLocalDev: true,
    };
  }

  const headerCountry = String(
    req.headers['cf-ipcountry'] ?? req.headers['x-appengine-country'] ?? ''
  )
    .trim()
    .toUpperCase();
  const proxyHeaderFlag = hasSuspiciousProxyHeaders(req);

  const countryCode = (
    geo?.countryCode ||
    (headerCountry && headerCountry !== 'XX' ? headerCountry : '')
  ).toUpperCase();
  const countryName = geo?.countryName || (countryCode === 'IN' ? 'India' : countryCode || 'Unknown');
  const isp = geo?.isp || '';
  const combinedOrg = `${geo?.isp || ''} ${geo?.org || ''} ${geo?.asText || ''}`.trim();

  // Only flag VPN/proxy strictly — never false-block legitimate Indian mobile carriers (Jio/Airtel/Vi/BSNL)
  const explicitVpnBrand = looksLikeExplicitVpnBrand(combinedOrg);
  const datacenterFlag = geo?.mobile
    ? explicitVpnBrand
    : Boolean(geo?.hosting || looksLikeVpnOrProxyOrg(combinedOrg));
  const isVpnOrProxy = Boolean(proxyHeaderFlag || geo?.proxy || explicitVpnBrand || datacenterFlag);

  if (!countryCode) {
    return {
      ip: effectiveIp,
      countryCode: 'XX',
      countryName: 'Unknown',
      location: 'Unknown',
      isIndia: false,
      isVpnOrProxy,
      isDatacenter: datacenterFlag,
      allowed: false,
      reason:
        'Unable to verify that your connection originates from India. Please disable any VPN or proxy and retry.',
      isp: isp || undefined,
      checkedAt: nowIso,
      isLocalDev: false,
    };
  }

  const isIndia = countryCode === 'IN';
  const draft: NetworkAccessCheckPayload = {
    ip: effectiveIp,
    countryCode,
    countryName,
    city: geo?.city || undefined,
    region: geo?.region || undefined,
    location: geo?.location || formatGeoLocation(geo?.city, geo?.region, countryName),
    isIndia,
    isVpnOrProxy,
    isDatacenter: datacenterFlag,
    allowed: isIndia && !isVpnOrProxy && !datacenterFlag,
    isp: isp || undefined,
    checkedAt: nowIso,
    isLocalDev: false,
  };
  const decision = evaluateNetworkAccess(draft);
  return {
    ...draft,
    allowed: decision.allowed,
    reason: decision.allowed ? undefined : decision.message,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Backend-managed live 1-second INR order stream with admin-configurable bounds
  let orderFeedConfig: OrderFeedConfig = { ...DEFAULT_ORDER_FEED_CONFIG };
  let liveOrders: LiveOrder[] = createInitialLiveOrders(
    INVESTMENT_PLANS,
    orderFeedConfig.visibleOrderCount,
    orderFeedConfig,
    'INR'
  );
  let nextSeq = ORDER_WINDOW_SIZE + 21;
  const sseClients = new Set<express.Response>();

  const broadcastOrders = () => {
    if (sseClients.size === 0) return;
    const payload = `data: ${JSON.stringify({ orders: liveOrders })}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  setInterval(() => {
    const tick = tickLiveOrderFeed({
      currentOrders: liveOrders,
      plans: INVESTMENT_PLANS,
      nextSeq,
      config: orderFeedConfig,
      forceOrderType: 'INR',
    });
    liveOrders = tick.orders;
    nextSeq = tick.nextSeq;
    broadcastOrders();
  }, 1000);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/security/network-check', async (req, res) => {
    try {
      const result = await performNetworkCheck(req);
      res.setHeader('Cache-Control', 'no-store');
      res.json(result);
    } catch {
      res.status(503).json({
        ip: extractClientIp(req),
        countryCode: 'XX',
        countryName: 'Unknown',
        isIndia: false,
        isVpnOrProxy: false,
        isDatacenter: false,
        allowed: false,
        reason: 'Network security check failed. Please retry.',
        checkedAt: new Date().toISOString(),
      });
    }
  });

  app.get('/api/session/ip', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const { ip, geo } = await resolveEffectiveIpAndGeo(req);
    if (geo) {
      res.json({
        ip: geo.ip,
        city: geo.city,
        region: geo.region,
        country: geo.countryName,
        countryCode: geo.countryCode,
        location: geo.location,
        isp: geo.isp,
      });
      return;
    }
    res.json({
      ip,
      city: '',
      region: '',
      country: 'Unknown',
      countryCode: 'XX',
      location: isPrivateOrLoopbackIp(ip) ? 'Local Network' : 'Unknown',
      isp: 'Unknown ISP',
    });
  });

  app.get('/api/orders/live', (req, res) => {
    const rawSide = String(req.query.side ?? 'ALL').toUpperCase();
    const filter: LiveOrderFilter =
      rawSide === 'BUY' || rawSide === 'SELL' || rawSide === 'SIP'
        ? rawSide
        : 'ALL';
    res.json({ orders: filterLiveOrders(liveOrders, filter, 'INR') });
  });

  app.get('/api/orders/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`data: ${JSON.stringify({ orders: liveOrders })}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.get('/api/orders/config', (_req, res) => {
    res.json({ config: orderFeedConfig });
  });

  app.post('/api/orders/config', (req, res) => {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid order feed config payload.' });
      return;
    }
    orderFeedConfig = sanitizeOrderFeedConfig(req.body);
    liveOrders = createInitialLiveOrders(
      INVESTMENT_PLANS,
      orderFeedConfig.visibleOrderCount,
      orderFeedConfig,
      'INR'
    );
    nextSeq += orderFeedConfig.visibleOrderCount + 11;
    broadcastOrders();
    res.json({ config: orderFeedConfig, orders: liveOrders });
  });

  app.post('/api/orders', (req, res) => {
    const { planId, amount, side, traderHandle, utr } = req.body ?? {};
    const seq = nextSeq++;
    const codeNum = 1000 + ((seq * 137) % 9000);
    const resolvedHandle =
      typeof traderHandle === 'string' && traderHandle.trim()
        ? traderHandle.trim()
        : '@you.bropay';

    if (typeof utr === 'string' && utr.trim().length > 0 && !/^\d{12}$/.test(utr.trim())) {
      res.status(400).json({ error: 'UTR must be an exact 12-digit numeric string.' });
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      res.status(400).json({ error: 'Valid positive order amount is required.' });
      return;
    }

    const plan =
      INVESTMENT_PLANS.find((p) => p.id === planId) ??
      INVESTMENT_PLANS[0];
    const validSide: LiveOrderSide =
      side === 'SELL' || side === 'SIP' ? side : 'BUY';
    const orderCode = `ORD-${codeNum}`;
    const fee = calculateOrderFeeBreakdown(numericAmount, {
      pointDiscountEnabled: orderFeedConfig.pointDiscountEnabled,
      seedKey: orderCode,
    });

    const createdOrder: LiveOrder = {
      id: `ord-${seq}-${codeNum}`,
      orderCode,
      orderType: 'INR',
      planId: plan.id,
      planName: plan.name,
      shortName: plan.shortName,
      category: plan.category,
      side: validSide,
      amount: fee.baseAmountInr,
      platformFeeInr: 0,
      pointDiscountInr: fee.pointDiscountInr,
      commissionInr: fee.commissionInr,
      totalPayableInr: fee.totalPayableInr,
      roiPct: plan.roiPct,
      traderHandle: resolvedHandle,
      ageSeconds: 0,
    };

    const maxBound = Math.max(
      orderFeedConfig.visibleOrderCount,
      orderFeedConfig.maxVisibleOrderCount ?? 15
    );
    liveOrders = [createdOrder, ...liveOrders].slice(0, maxBound);
    broadcastOrders();
    res.status(201).json({ order: createdOrder });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BroPay server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BroPay server:', err);
  process.exit(1);
});
