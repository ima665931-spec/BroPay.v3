import React from 'react';
import { Globe2, RefreshCw, ShieldAlert, ShieldX, WifiOff } from 'lucide-react';
import type { NetworkAccessDecision } from '../utils/deviceSecurity';
import { BroPayLogo } from './BroPayLogo';

interface NetworkAccessGateProps {
  decision: NetworkAccessDecision;
  checking: boolean;
  onRetry: () => void;
}

export const NetworkAccessGate: React.FC<NetworkAccessGateProps> = ({
  decision,
  checking,
  onRetry,
}) => {
  const isVpn = decision.blockKind === 'vpn_proxy';
  const isNonIndia = decision.blockKind === 'non_india';

  return (
    <div
      className="fixed inset-0 z-[120] min-h-screen bg-[#0B0D12] text-white flex flex-col items-center justify-center px-5 py-10 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="network-gate-title"
      data-testid="network-access-gate"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#141821] border border-red-500/30 shadow-2xl p-6 sm:p-8 text-center">
        <div className="flex justify-center mb-5">
          <BroPayLogo size="md" showWordmark={false} />
        </div>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mb-5">
          {isVpn ? (
            <ShieldX className="w-8 h-8 text-red-400" />
          ) : isNonIndia ? (
            <Globe2 className="w-8 h-8 text-red-400" />
          ) : (
            <WifiOff className="w-8 h-8 text-amber-400" />
          )}
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-red-300 mb-2">
          <ShieldAlert className="w-3.5 h-3.5" />
          {isVpn
            ? 'India Only · VPN / Proxy Blocked'
            : isNonIndia
            ? 'Access Denied · India IPs Only'
            : 'Security Check Required'}
        </p>

        <h1
          id="network-gate-title"
          className="text-2xl font-extrabold tracking-tight text-white mb-2.5"
        >
          {decision.title}
        </h1>

        <p className="text-sm leading-relaxed text-neutral-300 mb-6">
          {decision.message}
        </p>

        <div className="rounded-2xl bg-[#0B0D12] border border-white/10 p-4 mb-6 text-left space-y-2 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-neutral-400">Detected IP</span>
            <span className="font-mono font-semibold text-white">{decision.ip}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-neutral-400">Location</span>
            <span className="font-semibold text-white text-right">
              {decision.location && decision.location !== 'Unknown'
                ? `${decision.location} (${decision.countryCode})`
                : `${decision.countryName} (${decision.countryCode})`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-neutral-400">VPN / Proxy Flag</span>
            <span
              className={`font-bold ${
                decision.isVpnOrProxy || decision.isDatacenter
                  ? 'text-red-400'
                  : 'text-emerald-400'
              }`}
            >
              {decision.isVpnOrProxy || decision.isDatacenter ? 'Blocked' : 'Not Detected'}
            </span>
          </div>
          {decision.isp ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-neutral-400">Network / ISP</span>
              <span className="font-medium text-neutral-200 truncate max-w-[190px]">
                {decision.isp}
              </span>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={checking}
          data-testid="network-gate-retry-btn"
          className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-neutral-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Checking Network...' : 'Check Network Again'}
        </button>

        <p className="mt-4 text-[11px] leading-relaxed text-neutral-500">
          Turn off any VPN, DNS proxy, Tor, or private relay app and connect via a standard Indian mobile or broadband network.
        </p>
      </div>
    </div>
  );
};
