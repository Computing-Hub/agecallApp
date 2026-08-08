import React, { useState, useEffect } from 'react';
import { Settings, ShieldCheck, Sun, Moon, Volume2, VolumeX, Sparkles, Phone, Download } from 'lucide-react';
import { AppSettings, PwaInstallPromptEvent } from '../types';

interface HeaderProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onOpenCaregiverModal: () => void;
  deferredPrompt: PwaInstallPromptEvent | null;
  onInstallPwa: () => void;
  isPwaInstalled: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  onUpdateSettings,
  onOpenCaregiverModal,
  deferredPrompt,
  onInstallPwa,
  isPwaInstalled
}) => {
  const [timeStr, setTimeStr] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('');

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      // Large clear date format: e.g. "Friday, August 7"
      const formattedDate = now.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
      });
      // Clear time format: e.g. "1:26 PM"
      const formattedTime = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });

      setDateStr(formattedDate);
      setTimeStr(formattedTime);
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleFontSize = () => {
    const sizes: AppSettings['fontSize'][] = ['normal', 'large', 'extra-large'];
    const currentIndex = sizes.indexOf(settings.fontSize);
    const nextSize = sizes[(currentIndex + 1) % sizes.length];
    onUpdateSettings({ fontSize: nextSize });
  };

  const toggleTheme = () => {
    const nextTheme = settings.colorTheme === 'high-contrast-dark' ? 'standard' : 'high-contrast-dark';
    onUpdateSettings({ colorTheme: nextTheme });
  };

  const isDark = settings.colorTheme === 'high-contrast-dark';

  return (
    <header className={`w-full border-b backdrop-blur-xl transition-all duration-300 ${
      isDark 
        ? 'bg-slate-900/40 border-slate-800/80 text-white' 
        : 'bg-white/40 border-white/60 text-slate-900'
    } shadow-sm`}>
      <div className="max-w-5xl mx-auto px-4 py-4 sm:px-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Left: App Title & Owner Name Badge */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#25D366] flex items-center justify-center text-white shadow-lg shadow-[#25D366]/30">
                <Phone className="w-7 h-7 fill-white stroke-[#25D366]" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
                  AgeCall
                  <span className="text-xs font-bold uppercase tracking-wider bg-emerald-100/80 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
                    WhatsApp
                  </span>
                </h1>
                <p className={`text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {settings.ownerName || "Family Phone"}
                </p>
              </div>
            </div>

            {/* PWA Install Button Mobile */}
            {deferredPrompt && !isPwaInstalled && (
              <button
                onClick={onInstallPwa}
                className="sm:hidden flex items-center gap-1.5 px-3 py-2 bg-[#25D366] hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md active:scale-95 transition-transform"
              >
                <Download className="w-4 h-4" />
                Install
              </button>
            )}
          </div>

          {/* Center: Live Date & Big Time Display */}
          <div className={`text-center px-4 py-2 rounded-2xl border backdrop-blur-md shadow-sm flex flex-col items-center min-w-[220px] ${
            isDark 
              ? 'bg-slate-800/60 border-slate-700/80' 
              : 'bg-white/60 border-white/80'
          }`}>
            <div className="text-xs sm:text-sm font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              {dateStr || "Today"}
            </div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100 font-mono">
              {timeStr}
            </div>
          </div>

          {/* Right: Accessibility Toggles & Caregiver Setup Lock */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            
            {/* Font Size Toggle */}
            <button
              onClick={toggleFontSize}
              title="Change Text Size"
              aria-label={`Change text size (currently ${settings.fontSize.replace('-', ' ')})`}
              className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-black flex items-center gap-1 transition-all active:scale-95 ${
                isDark 
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' 
                  : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <span className="text-base font-extrabold">A</span>
              <span className="text-xs uppercase font-bold text-emerald-600 dark:text-emerald-400">
                {settings.fontSize === 'normal' ? 'Standard' : settings.fontSize === 'large' ? 'Large' : 'Gigantic'}
              </span>
            </button>

            {/* Dark/High Contrast Theme Toggle */}
            <button
              onClick={toggleTheme}
              title="Toggle Theme"
              aria-label={isDark ? 'Switch to light colours' : 'Switch to high contrast dark colours'}
              className={`p-2.5 rounded-xl border transition-all active:scale-95 ${
                isDark 
                  ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700' 
                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Speech Toggle */}
            <button
              onClick={() => onUpdateSettings({ speechFeedback: !settings.speechFeedback })}
              title="Voice Reader Feedback"
              aria-label={settings.speechFeedback ? 'Turn off spoken announcements' : 'Turn on spoken announcements'}
              aria-pressed={settings.speechFeedback}
              className={`p-2.5 rounded-xl border transition-all active:scale-95 ${
                settings.speechFeedback 
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-300' 
                  : isDark ? 'bg-slate-800 border-slate-700 text-slate-500' : 'bg-slate-100 border-slate-300 text-slate-400'
              }`}
            >
              {settings.speechFeedback ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>

            {/* Family Setup Button (Caregiver Lock) */}
            <button
              onClick={onOpenCaregiverModal}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-95 ${
                isDark
                  ? 'bg-emerald-900/60 border-emerald-700 text-emerald-200 hover:bg-emerald-900'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <Settings className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Family Setup</span>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
