import { Contact, AppSettings, SudokuProgress } from '../types';

import daughterImg from '../assets/images/daughter_portrait_1786134445370.jpg';
import sonImg from '../assets/images/son_portrait_1786134457551.jpg';
import doctorImg from '../assets/images/doctor_portrait_1786134468643.jpg';

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: '1',
    name: 'Sarah',
    relation: 'DAUGHTER',
    phone: '14155550123',
    photoUrl: daughterImg,
    color: '#059669', // Emerald Green
    isEmergency: false,
    quickMessage: 'Hello Sarah! Calling from AgeCall.',
    callType: 'whatsapp',
    order: 1
  },
  {
    id: '2',
    name: 'Michael',
    relation: 'SON',
    phone: '14155550124',
    photoUrl: sonImg,
    color: '#2563EB', // Blue
    isEmergency: false,
    quickMessage: 'Hi Michael! Calling you now.',
    callType: 'whatsapp',
    order: 2
  },
  {
    id: '3',
    name: 'Dr. Smith',
    relation: 'DOCTOR',
    phone: '14155550125',
    photoUrl: doctorImg,
    color: '#7C3AED', // Purple
    isEmergency: false,
    quickMessage: 'Hello Doctor, calling regarding appointment.',
    callType: 'whatsapp',
    order: 3
  },
  {
    id: '4',
    name: 'Emergency 911',
    relation: 'URGENT HELP',
    phone: '911',
    photoUrl: '',
    color: '#DC2626', // Red
    isEmergency: true,
    quickMessage: '',
    callType: 'phone', // Direct phone dial for 911 emergency
    order: 4
  }
];

export const DEFAULT_SETTINGS: AppSettings = {
  ownerName: "Grandma's Phone",
  defaultCountryCode: '44', // UK / Jersey; change in Family Setup > App Preferences

  confirmBeforeCalling: true, // Default to clear confirmation modal so elderly users see huge "CALL SARAH?" confirmation before WhatsApp opens
  speechFeedback: true,
  soundEffects: true,
  vibrationFeedback: true,
  fontSize: 'large',
  colorTheme: 'standard',
  pinCode: '',
  brainGamesEnabled: true
};

export const DEFAULT_SUDOKU_PROGRESS: SudokuProgress = {
  unlockedLevel: 1,
  records: {}
};
