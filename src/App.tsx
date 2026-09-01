import React, { useState, useEffect } from 'react';
import { AlertTriangle, Brain } from 'lucide-react';
import { Contact, AppSettings, PwaInstallPromptEvent, SudokuProgress } from './types';
import { INITIAL_CONTACTS, DEFAULT_SETTINGS, DEFAULT_SUDOKU_PROGRESS } from './data/defaultContacts';
import { Header } from './components/Header';
import { ContactCard } from './components/ContactCard';
import { CallConfirmationModal } from './components/CallConfirmationModal';
import { CaregiverSettingsModal } from './components/CaregiverSettingsModal';
import { InstallPwaBanner } from './components/InstallPwaBanner';
import { EmergencyQuickBar } from './components/EmergencyQuickBar';
import { SudokuGame } from './components/SudokuGame';
import { triggerCall, speakText, playTapSound, vibrateDevice, isEmergencyContact } from './utils/whatsapp';
import { writeJson, readJsonMerged } from './utils/storage';

export default function App() {
  // Contacts State with LocalStorage Persistence
  const [contacts, setContacts] = useState<Contact[]>(() => {
    try {
      const saved = localStorage.getItem('agecall_contacts');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : INITIAL_CONTACTS;
    } catch {
      return INITIAL_CONTACTS;
    }
  });

  // Settings State with LocalStorage Persistence.
  // Merged over DEFAULT_SETTINGS so config saved by an older build gains newer fields.
  const [settings, setSettings] = useState<AppSettings>(() =>
    readJsonMerged('agecall_settings', DEFAULT_SETTINGS)
  );

  // Sudoku teaching-game progress: unlocked levels, best times, and any unfinished puzzle.
  // Only the persistent part lives here — the game's in-play state stays inside SudokuGame.
  const [sudokuProgress, setSudokuProgress] = useState<SudokuProgress>(() =>
    readJsonMerged('agecall_sudoku', DEFAULT_SUDOKU_PROGRESS)
  );

  // Surfaced when persistence fails — losing a caregiver's setup silently is worse than a warning.
  const [saveError, setSaveError] = useState<string | null>(null);

  // Bumped on a timer purely to re-render relative "Called X ago" labels.
  const [, setClockTick] = useState<number>(0);

  // Selected Contact for Confirmation Modal
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  // Caregiver Settings Modal Open State
  const [isCaregiverOpen, setIsCaregiverOpen] = useState<boolean>(false);

  // Sudoku Game Open State
  const [isGameOpen, setIsGameOpen] = useState<boolean>(false);

  // PWA Install Event State
  const [deferredPrompt, setDeferredPrompt] = useState<PwaInstallPromptEvent | null>(null);
  const [isPwaInstalled, setIsPwaInstalled] = useState<boolean>(false);
  const [isPwaBannerDismissed, setIsPwaBannerDismissed] = useState<boolean>(false);

  // Save Contacts to LocalStorage
  useEffect(() => {
    const result = writeJson('agecall_contacts', contacts);
    if (result.ok) {
      setSaveError(null);
    } else {
      setSaveError(result.message);
    }
  }, [contacts]);

  // Save Settings to LocalStorage
  useEffect(() => {
    const result = writeJson('agecall_settings', settings);
    if (!result.ok) {
      setSaveError(result.message);
    }
  }, [settings]);

  // Save Sudoku Progress to LocalStorage
  useEffect(() => {
    const result = writeJson('agecall_sudoku', sudokuProgress);
    if (!result.ok) {
      setSaveError(result.message);
    }
  }, [sudokuProgress]);

  // Keep "Called 10m ago" honest. Nothing else re-renders the card grid on a timer, so the
  // relative timestamps would otherwise sit frozen at whatever they said when last painted.
  useEffect(() => {
    const interval = setInterval(() => setClockTick(t => t + 1), 30_000);
    return () => clearInterval(interval);
  }, []);

  // Listen for PWA Install Prompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as PwaInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsPwaInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Check if running as standalone PWA
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone) {
      setIsPwaInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Update Settings Helper
  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  // Sudoku Progress Helper — same patch-merge contract as handleUpdateSettings
  const handleUpdateSudokuProgress = (patch: Partial<SudokuProgress>) => {
    setSudokuProgress(prev => ({ ...prev, ...patch }));
  };

  // PWA Install Action
  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsPwaInstalled(true);
    }
    setDeferredPrompt(null);
  };

  // Mark contact as recently called
  const markContactCalled = (contactId: string) => {
    setContacts(prev => prev.map(c => c.id === contactId ? { ...c, lastCalledAt: Date.now() } : c));
  };

  // Card Selection Handler (Tapped by elderly user)
  const handleSelectContact = (contact: Contact) => {
    // Sound Feedback
    if (settings.soundEffects) {
      playTapSound();
    }

    // Vibration Feedback
    if (settings.vibrationFeedback) {
      vibrateDevice();
    }

    // Spoken Speech Feedback
    if (settings.speechFeedback) {
      speakText(`Calling ${contact.relation ? contact.relation : ''} ${contact.name}`);
    }

    // Check if confirmation modal is required
    if (settings.confirmBeforeCalling) {
      setSelectedContact(contact);
    } else {
      // Immediate direct call trigger
      markContactCalled(contact.id);
      triggerCall(contact, settings.defaultCountryCode);
    }
  };

  // Confirm Call Action
  const handleConfirmCall = (contact: Contact) => {
    markContactCalled(contact.id);
    setSelectedContact(null);
    triggerCall(contact, settings.defaultCountryCode);
  };

  const isDark = settings.colorTheme === 'high-contrast-dark';
  const emergencyContact = contacts.find(isEmergencyContact);
  // Absent counts as on, so installs that predate the setting still get the game.
  const brainGamesEnabled = settings.brainGamesEnabled !== false;

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      isDark 
        ? 'dark bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-slate-100' 
        : 'bg-gradient-to-br from-[#e0f2f1] via-[#ffffff] to-[#c8e6c9] text-slate-900'
    }`}>
      
      {/* Persistence Failure Warning — deliberately loud, since the alternative is silent data loss */}
      {saveError && (
        <div
          role="alert"
          className="w-full bg-red-600 text-white px-4 py-4 flex items-start justify-between gap-4 shadow-lg"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-7 h-7 shrink-0 fill-yellow-300 stroke-red-700" />
            <p className="font-black text-sm sm:text-base leading-snug">{saveError}</p>
          </div>
          <button
            onClick={() => setSaveError(null)}
            aria-label="Dismiss save warning"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 font-extrabold text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* PWA Install Banner */}
      <InstallPwaBanner
        deferredPrompt={deferredPrompt}
        onInstall={handleInstallPwa}
        onDismiss={() => setIsPwaBannerDismissed(true)}
        isDismissed={isPwaBannerDismissed}
        isPwaInstalled={isPwaInstalled}
      />

      {/* Header */}
      <Header
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenCaregiverModal={() => setIsCaregiverOpen(true)}
        deferredPrompt={deferredPrompt}
        onInstallPwa={handleInstallPwa}
        isPwaInstalled={isPwaInstalled}
      />

      {/* Main Content Area: Large Card Grid */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 pb-28 space-y-6">
        
        {/* Helper Banner for Elderly user with Frosted Glass styling */}
        <div className={`p-4 rounded-2xl border text-center font-black text-base sm:text-xl shadow-md backdrop-blur-md ${
          isDark 
            ? 'bg-slate-900/60 border-slate-700/60 text-emerald-300' 
            : 'bg-white/60 border-white/80 text-slate-800'
        }`}>
          <span>👉 Tap a photo to call family on WhatsApp</span>
        </div>

        {/* Contacts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {contacts.map((contact) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              settings={settings}
              onSelect={handleSelectContact}
            />
          ))}
        </div>

        {/* Empty State fallback */}
        {contacts.length === 0 && (
          <div className="text-center py-16 space-y-4">
            <h3 className="text-2xl font-black">No family contacts added yet.</h3>
            <p className="text-sm font-semibold text-slate-500">
              Tap "Family Setup" in the top right to add your relatives.
            </p>
            <button
              onClick={() => setIsCaregiverOpen(true)}
              className="px-6 py-3 bg-emerald-600 text-white font-extrabold rounded-xl shadow-md"
            >
              Open Family Setup
            </button>
          </div>
        )}

        {/* Sudoku teaching game. Coloured indigo rather than green so it never reads as a
            call button. */}
        {brainGamesEnabled && (
          <button
            onClick={() => setIsGameOpen(true)}
            className={`w-full flex items-center gap-4 p-5 rounded-3xl border-4 shadow-lg text-left active:scale-[0.98] transition-transform ${
              isDark
                ? 'bg-indigo-950/70 border-indigo-700 text-indigo-100 hover:bg-indigo-900/70'
                : 'bg-indigo-50 border-indigo-300 text-indigo-950 hover:bg-indigo-100'
            }`}
          >
            <span className="w-16 h-16 shrink-0 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
              <Brain className="w-9 h-9" />
            </span>
            <span className="flex-1">
              <span className="block font-black text-xl sm:text-2xl leading-tight">
                Learn Sudoku
              </span>
              <span className="block font-bold text-sm sm:text-base opacity-80">
                A puzzle that teaches you as you play, one step at a time.
              </span>
            </span>
          </button>
        )}

      </main>

      {/* Emergency Quick Bar at Bottom */}
      {emergencyContact && (
        <EmergencyQuickBar
          emergencyContact={emergencyContact}
          settings={settings}
          onSelectEmergency={handleSelectContact}
        />
      )}

      {/* Call Confirmation Modal */}
      <CallConfirmationModal
        contact={selectedContact}
        settings={settings}
        onClose={() => setSelectedContact(null)}
        onConfirm={handleConfirmCall}
      />

      {/* Sudoku Teaching Game (full screen) */}
      {isGameOpen && brainGamesEnabled && (
        <SudokuGame
          settings={settings}
          progress={sudokuProgress}
          onUpdateProgress={handleUpdateSudokuProgress}
          onClose={() => setIsGameOpen(false)}
        />
      )}

      {/* Family / Caregiver Settings Modal */}
      <CaregiverSettingsModal
        isOpen={isCaregiverOpen}
        onClose={() => setIsCaregiverOpen(false)}
        contacts={contacts}
        onUpdateContacts={setContacts}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
      />

    </div>
  );
}
