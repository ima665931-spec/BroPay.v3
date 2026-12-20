import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Landmark,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { WELCOME_SCRATCH_MAX_INR, WELCOME_SCRATCH_MIN_INR } from '../utils/deviceSecurity';

interface WelcomeScratchCardModalProps {
  amountInr: number;
  alreadyClaimed: boolean;
  claiming: boolean;
  claimError?: string;
  onClaim: () => Promise<boolean>;
  onWithdrawNow: () => Promise<void> | void;
  onClose: () => void;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0ms', color: '#F59E0B', rotate: '18deg', height: 14 },
  { left: '16%', delay: '120ms', color: '#10B981', rotate: '-25deg', height: 12 },
  { left: '25%', delay: '60ms', color: '#FCD34D', rotate: '35deg', height: 16 },
  { left: '34%', delay: '220ms', color: '#FB923C', rotate: '-12deg', height: 13 },
  { left: '44%', delay: '40ms', color: '#34D399', rotate: '28deg', height: 15 },
  { left: '54%', delay: '160ms', color: '#FBBF24', rotate: '-32deg', height: 12 },
  { left: '64%', delay: '90ms', color: '#F97316', rotate: '22deg', height: 16 },
  { left: '74%', delay: '200ms', color: '#10B981', rotate: '-18deg', height: 14 },
  { left: '83%', delay: '70ms', color: '#FDE68A', rotate: '40deg', height: 13 },
  { left: '92%', delay: '140ms', color: '#F59E0B', rotate: '-28deg', height: 15 },
];

const LOGICAL_WIDTH = 360;
const LOGICAL_HEIGHT = 180;

export const WelcomeScratchCardModal: React.FC<WelcomeScratchCardModalProps> = ({
  amountInr,
  alreadyClaimed,
  claiming,
  claimError,
  onClaim,
  onWithdrawNow,
  onClose,
}) => {
  const safeAmount = Math.max(
    WELCOME_SCRATCH_MIN_INR,
    Math.min(WELCOME_SCRATCH_MAX_INR, Math.round(amountInr || WELCOME_SCRATCH_MIN_INR))
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const revealedRef = useRef(alreadyClaimed);
  const [revealed, setRevealed] = useState(alreadyClaimed);
  const [scratchPct, setScratchPct] = useState(alreadyClaimed ? 100 : 0);
  const [claimSuccess, setClaimSuccess] = useState(alreadyClaimed);

  useEffect(() => {
    if (alreadyClaimed) {
      revealedRef.current = true;
      setRevealed(true);
      setClaimSuccess(true);
      setScratchPct(100);
    }
  }, [alreadyClaimed]);

  const drawFoil = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = LOGICAL_WIDTH;
    const h = LOGICAL_HEIGHT;
    ctx.globalCompositeOperation = 'source-over';

    // Metallic gold gradient foil
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#D97706');
    grad.addColorStop(0.28, '#F59E0B');
    grad.addColorStop(0.5, '#FDE68A');
    grad.addColorStop(0.75, '#F59E0B');
    grad.addColorStop(1, '#B45309');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal shimmer bands
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 10;
    for (let x = -h; x < w + h; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }

    // Fine inner foil border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Subtle sparkle stars
    const drawSparkle = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + r * 0.22, cy - r * 0.22, cx + r, cy);
      ctx.quadraticCurveTo(cx + r * 0.22, cy + r * 0.22, cx, cy + r);
      ctx.quadraticCurveTo(cx - r * 0.22, cy + r * 0.22, cx - r, cy);
      ctx.quadraticCurveTo(cx - r * 0.22, cy - r * 0.22, cx, cy - r);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawSparkle(44, 42, 8);
    drawSparkle(316, 46, 9);
    drawSparkle(58, 138, 6);
    drawSparkle(302, 136, 7);

    // Crisp dark pill plate so foil text is always clean and never collides with underlying text
    const plateW = 248;
    const plateH = 68;
    const plateX = (w - plateW) / 2;
    const plateY = (h - plateH) / 2;
    const radius = 16;

    ctx.fillStyle = 'rgba(17, 24, 39, 0.84)';
    ctx.beginPath();
    ctx.moveTo(plateX + radius, plateY);
    ctx.lineTo(plateX + plateW - radius, plateY);
    ctx.quadraticCurveTo(plateX + plateW, plateY, plateX + plateW, plateY + radius);
    ctx.lineTo(plateX + plateW, plateY + plateH - radius);
    ctx.quadraticCurveTo(plateX + plateW, plateY + plateH, plateX + plateW - radius, plateY + plateH);
    ctx.lineTo(plateX + radius, plateY + plateH);
    ctx.quadraticCurveTo(plateX, plateY + plateH, plateX, plateY + plateH - radius);
    ctx.lineTo(plateX, plateY + radius);
    ctx.quadraticCurveTo(plateX, plateY, plateX + radius, plateY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Pure surprise copy — ZERO amount spoilers
    ctx.fillStyle = '#FDE68A';
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH TO REVEAL', w / 2, h / 2 - 11);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Your Surprise Welcome Gift', w / 2, h / 2 + 13);
  }, []);

  useEffect(() => {
    if (!revealed) {
      drawFoil();
    }
  }, [revealed, drawFoil]);

  const finishReveal = useCallback(async () => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    setScratchPct(100);
    if (!alreadyClaimed) {
      const ok = await onClaim();
      if (ok) {
        setClaimSuccess(true);
      } else {
        revealedRef.current = false;
        setRevealed(false);
        setScratchPct(0);
        window.setTimeout(() => drawFoil(), 30);
      }
    }
  }, [alreadyClaimed, onClaim, drawFoil]);

  const calculateScratchedPct = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const step = 20;
    let sampled = 0;
    for (let i = 3; i < data.length; i += 4 * step) {
      sampled += 1;
      if (data[i] < 128) transparent += 1;
    }
    if (sampled === 0) return 0;
    return Math.round((transparent / sampled) * 100);
  }, []);

  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      if (revealedRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
      const y = ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();

      const pct = calculateScratchedPct();
      setScratchPct(pct);
      if (pct >= 40) {
        void finishReveal();
      }
    },
    [calculateScratchedPct, finishReveal]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (revealedRef.current) return;
    isDrawingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || revealedRef.current) return;
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-scratch-title"
      data-testid="welcome-scratch-modal"
    >
      <style>{`
        @keyframes bp-confetti-fall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(340px) rotate(260deg); opacity: 0; }
        }
        @keyframes bp-reward-pop {
          0% { transform: scale(0.75); opacity: 0; }
          65% { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .bp-confetti {
          animation: bp-confetti-fall 1.8s ease-out infinite;
        }
        .bp-reward-pop {
          animation: bp-reward-pop 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      <div className="relative w-full max-w-sm rounded-3xl bg-[#11151E] border border-amber-400/35 shadow-2xl overflow-hidden text-white">
        {revealed && claimSuccess && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                className="bp-confetti absolute top-0 w-2 rounded-full"
                style={{
                  left: piece.left,
                  height: `${piece.height}px`,
                  backgroundColor: piece.color,
                  animationDelay: piece.delay,
                  transform: `rotate(${piece.rotate})`,
                }}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome scratch card"
          className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10 px-6 pt-7 pb-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            {revealed ? 'Welcome Reward Unlocked' : 'Mystery Welcome Gift'}
          </div>

          <h2 id="welcome-scratch-title" className="text-2xl font-extrabold tracking-tight mb-1">
            {revealed ? 'Congratulations!' : 'You Got a Scratch Card!'}
          </h2>
          <p className="text-xs text-neutral-300 mb-5">
            {revealed
              ? claimSuccess
                ? 'Credited directly to your BroPay Wallet with zero withdrawal limit.'
                : 'Crediting your surprise reward to your BroPay Wallet...'
              : 'Welcome to BroPay! Scratch the golden card below to uncover your surprise gift.'}
          </p>

          {/* Scratch Card Area */}
          <div className="relative mx-auto w-full h-44 rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-[0_12px_40px_rgba(245,158,11,0.22)] bg-gradient-to-br from-emerald-950 via-[#0F1F1A] to-amber-950 flex flex-col items-center justify-center select-none">
            <div
              className={`text-center px-4 transition-all duration-300 ${
                revealed ? 'bp-reward-pop opacity-100 blur-0' : 'opacity-0 blur-md pointer-events-none'
              }`}
              aria-hidden={!revealed}
            >
              <div className="mx-auto w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mb-2">
                <Gift className="w-5 h-5 text-amber-300" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                Surprise Cash Reward
              </p>
              <p
                className="text-5xl font-black tracking-tight tabular-nums text-amber-300 mt-0.5"
                data-testid="welcome-scratch-amount"
              >
                ₹{safeAmount}
              </p>
              <p className="text-[11px] font-semibold text-emerald-200/90 mt-1 flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                {claimSuccess ? 'Added to Wallet · Withdraw Anytime' : '100% Withdrawable Cash'}
              </p>
            </div>

            {!revealed && (
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
                data-testid="welcome-scratch-canvas"
              />
            )}
          </div>

          {!revealed && (
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold text-neutral-400 tabular-nums">
                Scratched: {scratchPct}%
              </span>
              <button
                type="button"
                onClick={() => void finishReveal()}
                disabled={claiming}
                data-testid="welcome-scratch-reveal-btn"
                className="text-xs font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
              >
                {claiming ? 'Claiming...' : 'Tap to Reveal Instantly'}
              </button>
            </div>
          )}

          {claimError ? (
            <p className="mt-3 rounded-xl bg-red-500/15 border border-red-400/30 px-3 py-2 text-xs text-red-200">
              {claimError}
            </p>
          ) : null}

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={claiming}
              onClick={async () => {
                if (!revealedRef.current || !claimSuccess) {
                  await finishReveal();
                  return;
                }
                await onWithdrawNow();
              }}
              data-testid="welcome-scratch-withdraw-btn"
              className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:brightness-105 disabled:opacity-60 text-neutral-950 font-extrabold text-sm px-4 flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Landmark className="w-4 h-4 shrink-0" />
              <span className="leading-tight">
                {revealed && claimSuccess
                  ? 'Withdraw Your Reward Instantly in Bank or UPI'
                  : revealed
                  ? claiming
                    ? 'Crediting Reward...'
                    : 'Claim Reward'
                  : 'Reveal Your Surprise Gift'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <p className="text-[11px] text-neutral-400 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              No minimum limit · Withdraw full balance to Bank or UPI
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
