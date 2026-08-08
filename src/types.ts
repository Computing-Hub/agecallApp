export interface Contact {
  id: string;
  name: string;
  relation: string;
  phone: string; // E.164 formatted without + or formatted e.g. "14155550123"
  photoUrl?: string;
  color: string; // Accent color hex code
  isEmergency?: boolean;
  quickMessage?: string;
  callType?: 'whatsapp' | 'phone' | 'both';
  order?: number;
  lastCalledAt?: number; // Timestamp of most recent call
}

export interface AppSettings {
  ownerName: string;
  /** Dialling code digits, no '+' (e.g. '44' for UK/Jersey, '1' for US/Canada). */
  defaultCountryCode: string;
  confirmBeforeCalling: boolean;
  speechFeedback: boolean;
  soundEffects: boolean;
  vibrationFeedback: boolean;
  fontSize: 'normal' | 'large' | 'extra-large';
  colorTheme: 'standard' | 'high-contrast-light' | 'high-contrast-dark';
  pinCode?: string;
}

export interface PwaInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}
