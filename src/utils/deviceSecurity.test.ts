import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  WELCOME_SCRATCH_MAX_INR,
  WELCOME_SCRATCH_MIN_INR,
  buildDeviceConflictMessage,
  evaluateNetworkAccess,
  formatGeoLocation,
  generateWelcomeScratchReward,
  isPrivateOrLoopbackIp,
  isSameAccountForDeviceLock,
  isValidPublicIp,
  isValidWelcomeScratchReward,
  looksLikeExplicitVpnBrand,
  looksLikeVpnOrProxyOrg,
  toIpLockKey,
} from './deviceSecurity';

describe('Welcome Scratch Card reward bounds', () => {
  it('always generates an integer between ₹16 and ₹21 inclusive', () => {
    assert.equal(generateWelcomeScratchReward(() => 0), WELCOME_SCRATCH_MIN_INR);
    assert.equal(generateWelcomeScratchReward(() => 0.999999), WELCOME_SCRATCH_MAX_INR);
    assert.equal(generateWelcomeScratchReward(() => 0.5), 19);
    for (let i = 0; i < 200; i += 1) {
      const value = generateWelcomeScratchReward();
      assert.ok(isValidWelcomeScratchReward(value), `Out of bounds: ${value}`);
    }
  });

  it('rejects out-of-range or non-integer scratch values', () => {
    assert.equal(isValidWelcomeScratchReward(15), false);
    assert.equal(isValidWelcomeScratchReward(22), false);
    assert.equal(isValidWelcomeScratchReward(18.5), false);
    assert.equal(isValidWelcomeScratchReward(16), true);
    assert.equal(isValidWelcomeScratchReward(21), true);
  });
});

describe('Device lock helpers', () => {
  it('builds a clear conflict message prompting the bound email', () => {
    const msg = buildDeviceConflictMessage('kash@gmail.com');
    assert.ok(msg.includes('kash@gmail.com'));
    assert.ok(msg.toLowerCase().includes('try login with'));
  });

  it('allows the same UID or same email (case-insensitive) and rejects different accounts', () => {
    assert.equal(
      isSameAccountForDeviceLock({
        boundUid: 'u1',
        boundEmail: 'kash@gmail.com',
        candidateUid: 'u1',
        candidateEmail: 'kash@gmail.com',
      }),
      true
    );
    assert.equal(
      isSameAccountForDeviceLock({
        boundUid: 'u1',
        boundEmail: 'Kash@Gmail.com',
        candidateUid: 'u2',
        candidateEmail: 'kash@gmail.com',
      }),
      true
    );
    assert.equal(
      isSameAccountForDeviceLock({
        boundUid: 'u1',
        boundEmail: 'kash@gmail.com',
        candidateUid: 'u2',
        candidateEmail: 'farhan@gmail.com',
      }),
      false
    );
  });
});

describe('IP lock key and India/VPN network checks', () => {
  it('normalizes IPv4 and IPv6 addresses into safe Firestore keys', () => {
    assert.equal(toIpLockKey('103.21.244.0'), 'ip_103_21_244_0');
    assert.equal(toIpLockKey('2401:4900:1c2a::1'), 'ip_2401_4900_1c2a_1');
  });

  it('detects private and loopback IPs accurately', () => {
    assert.equal(isPrivateOrLoopbackIp('127.0.0.1'), true);
    assert.equal(isPrivateOrLoopbackIp('::1'), true);
    assert.equal(isPrivateOrLoopbackIp('192.168.1.10'), true);
    assert.equal(isPrivateOrLoopbackIp('10.0.0.5'), true);
    assert.equal(isPrivateOrLoopbackIp('172.16.0.1'), true);
    assert.equal(isPrivateOrLoopbackIp('49.36.120.11'), false);
  });

  it('flags known VPN, proxy, and cloud hosting orgs without false-blocking Indian ISPs', () => {
    assert.equal(looksLikeVpnOrProxyOrg('NordVPN S.A.'), true);
    assert.equal(looksLikeVpnOrProxyOrg('DigitalOcean, LLC'), true);
    assert.equal(looksLikeVpnOrProxyOrg('AS15169 Google LLC Google Cloud'), true);
    assert.equal(looksLikeVpnOrProxyOrg('Cloudflare WARP'), true);
    assert.equal(looksLikeExplicitVpnBrand('ProtonVPN AG'), true);
    assert.equal(looksLikeExplicitVpnBrand('Reliance Jio Infocomm Limited'), false);
    assert.equal(looksLikeVpnOrProxyOrg('Reliance Jio Infocomm Limited'), false);
    assert.equal(looksLikeVpnOrProxyOrg('Bharti Airtel Ltd.'), false);
    assert.equal(looksLikeVpnOrProxyOrg('Vodafone Idea Ltd'), false);
    assert.equal(looksLikeVpnOrProxyOrg('Bharat Sanchar Nigam Limited'), false);
    assert.equal(looksLikeVpnOrProxyOrg('Warpnet Broadband India Pvt Ltd'), false);
  });

  it('formats real geo locations cleanly and validates public IPs', () => {
    assert.equal(formatGeoLocation('Lucknow', 'Uttar Pradesh', 'India'), 'Lucknow, Uttar Pradesh, India');
    assert.equal(formatGeoLocation('Delhi', 'Delhi', 'India'), 'Delhi, India');
    assert.equal(isValidPublicIp('49.36.212.14'), true);
    assert.equal(isValidPublicIp('2401:4900:1c2a::1'), true);
    assert.equal(isValidPublicIp('127.0.0.1'), false);
    assert.equal(isValidPublicIp('10.20.30.40'), false);
    assert.equal(isValidPublicIp('192.168.1.1'), false);
  });

  it('allows direct Indian networks and blocks non-India or VPN/proxy networks', () => {
    const allowed = evaluateNetworkAccess({
      ip: '49.36.120.11',
      countryCode: 'IN',
      countryName: 'India',
      isIndia: true,
      isVpnOrProxy: false,
      isDatacenter: false,
      allowed: true,
    });
    assert.equal(allowed.allowed, true);
    assert.equal(allowed.blockKind, 'none');

    const nonIndia = evaluateNetworkAccess({
      ip: '8.8.8.8',
      countryCode: 'US',
      countryName: 'United States',
      isIndia: false,
      isVpnOrProxy: false,
      isDatacenter: false,
      allowed: false,
    });
    assert.equal(nonIndia.allowed, false);
    assert.equal(nonIndia.blockKind, 'non_india');

    const vpn = evaluateNetworkAccess({
      ip: '103.21.244.1',
      countryCode: 'IN',
      countryName: 'India',
      isIndia: true,
      isVpnOrProxy: true,
      isDatacenter: false,
      allowed: false,
    });
    assert.equal(vpn.allowed, false);
    assert.equal(vpn.blockKind, 'vpn_proxy');
  });
});
