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
  /** Shows the Sudoku teaching game on the home screen. Absent counts as on. */
  brainGamesEnabled?: boolean;
}

export interface SudokuLevelRecord {
  solved: number;
  bestSeconds?: number;
  bestHints?: number;
}

export interface SudokuProgress {
  /** Level numbers up to and including this one can be played. */
  unlockedLevel: number;
  records: Record<string, SudokuLevelRecord>;
  /**
   * An unfinished puzzle, so closing the app mid-game loses nothing. The board is stored
   * rather than the seed it was grown from: the harder levels dig and discard puzzles
   * against a time budget until they find one that needs the technique being taught, so
   * the same seed will not reliably rebuild the same puzzle. Three digit-strings of at
   * most 81 characters each cost nothing next to the contact photos sharing this storage.
   */
  inProgress?: {
    levelId: string;
    /** Row-major cell values, one character each, '0' for an empty square. */
    givens: string;
    solution: string;
    entries: string;
    seconds: number;
    hints: number;
    mistakes: number;
  };
}

export interface PwaInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}
