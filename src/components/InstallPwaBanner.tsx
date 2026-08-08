import React from 'react';
import { Download, X, Smartphone, Sparkles } from 'lucide-react';
import { PwaInstallPromptEvent } from '../types';

interface InstallPwaBannerProps {
  deferredPrompt: PwaInstallPromptEvent | null;
  onInstall: () => void;
  onDismiss: () => void;
  isDismissed: boolean;
  isPwaInstalled: boolean;
}

export const InstallPwaBanner: React.FC<InstallPwaBannerProps> = ({
  deferredPrompt,
  onInstall,
  onDismiss,
  isDismissed,
  isPwaInstalled
}) => {
  if (isPwaInstalled || isDismissed || !deferredPrompt) {
    return null;
  }

  return (
    <div className="w-full bg-emerald-600 text-white p-3.5 sm:p-4 shadow-md border-b border-emerald-700 animate-in slide-in-from-top duration-300">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-700 rounded-xl shrink-0">
            <Smartphone className="w-6 h-6 text-emerald-200" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base leading-tight">
              Add AgeCall to Home Screen
            </h3>
            <p className="text-xs text-emerald-100 font-medium">
              Install for instant one-tap WhatsApp calling without browser tabs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onInstall}
            className="px-4 py-2 bg-white text-emerald-800 hover:bg-emerald-50 font-black text-xs sm:text-sm rounded-xl shadow-sm active:scale-95 transition-transform flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 stroke-[3]" />
            <span>Install Now</span>
          </button>

          <button
            onClick={onDismiss}
            className="p-2 text-emerald-200 hover:text-white hover:bg-emerald-700 rounded-xl"
            title="Dismiss"
            aria-label="Dismiss install banner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      </div>
    </div>
  );
};
