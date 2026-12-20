import React from 'react';
import { X } from 'lucide-react';
import { AnimatedSuccessTickIcon } from './BroPayStatusIcons';

export interface SaveConfirmationPayload {
  id: number;
  title: string;
  subtitle?: string;
}

interface SaveConfirmationToastProps {
  confirmation: SaveConfirmationPayload | null;
  onDismiss: () => void;
}

export const SaveConfirmationToast: React.FC<SaveConfirmationToastProps> = ({
  confirmation,
  onDismiss,
}) => {
  if (!confirmation) return null;

  return (
    <div
      key={confirmation.id}
      role="status"
      aria-live="polite"
      data-testid="save-confirmation-toast"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-sm pointer-events-auto"
    >
      <div className="p-3 rounded-2xl bg-white border border-emerald-300 shadow-xl ring-4 ring-emerald-500/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <AnimatedSuccessTickIcon className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-neutral-950 truncate">
              {confirmation.title}
            </p>
            {confirmation.subtitle && (
              <p className="text-[11px] font-medium text-emerald-700 truncate mt-0.5">
                {confirmation.subtitle}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss confirmation"
          className="min-h-[32px] min-w-[32px] rounded-lg text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
