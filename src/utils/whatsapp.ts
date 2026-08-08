import { Contact } from '../types';

/**
 * Clean phone string into WhatsApp compatible digits only format (country code + digits, no + or spaces)
 */
export function sanitizePhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  return digits;
}

/** Emergency / service numbers are never country-prefixed and never routed via WhatsApp. */
const SHORT_NUMBER_MAX_DIGITS = 5;

/**
 * Known emergency short codes. 999 matters for the UK/Jersey, 112 across the EU and as the
 * GSM standard, 911 for North America.
 */
const EMERGENCY_NUMBERS = ['999', '112', '911'];

/**
 * Single source of truth for "treat this contact as an emergency dial".
 * Emergency contacts always use tel:, never WhatsApp, and get the red styling.
 */
export function isEmergencyContact(contact: Pick<Contact, 'isEmergency' | 'phone'>): boolean {
  if (contact.isEmergency) return true;
  return EMERGENCY_NUMBERS.includes(sanitizePhoneNumber(contact.phone));
}

/**
 * Convert whatever the caregiver typed into the digits-only international form wa.me needs.
 *
 * wa.me rejects nationally-formatted numbers, so a UK/Jersey number entered the natural way
 * ("07797 123456") produces a dead link unless the trunk "0" is swapped for the country
 * code. Anything already written internationally ("+44…", "00 44…") is taken as complete.
 */
export function normalizePhoneNumber(phone: string, countryCode: string): string {
  const raw = (phone || '').trim();
  const cc = sanitizePhoneNumber(countryCode || '');
  let digits = sanitizePhoneNumber(raw);
  if (!digits) return '';

  // Short service numbers (911, 112, 999, 101…) must be dialled verbatim.
  if (digits.length <= SHORT_NUMBER_MAX_DIGITS) return digits;

  // Explicit international notation is already complete.
  if (raw.startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2);

  if (!cc) return digits;

  // National notation: drop the trunk prefix and substitute the country code.
  if (digits.startsWith('0')) return cc + digits.replace(/^0+/, '');

  // Already carries the country code.
  if (digits.startsWith(cc)) return digits;

  // Bare subscriber number with no trunk prefix (common for US 10-digit entry).
  return cc + digits;
}

/**
 * Format phone number for human display (e.g., +1 (415) 555-0123, +44 7797 123456).
 * Pass the configured country code so non-US numbers split at the right boundary.
 */
export function formatPhoneForDisplay(phone: string, countryCode?: string): string {
  const digits = sanitizePhoneNumber(phone);
  if (!digits) return '';
  if (digits.length <= SHORT_NUMBER_MAX_DIGITS) {
    return digits; // Short number like 911, 112 or 999
  }
  if (digits.length === 10 && !digits.startsWith('0')) {
    // Legacy US-style entry without a country code
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    // US with country code
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }

  const cc = sanitizePhoneNumber(countryCode || '');
  if (cc && digits.startsWith(cc) && digits.length > cc.length) {
    const rest = digits.slice(cc.length);
    const grouped = rest.length > 4 ? `${rest.slice(0, 4)} ${rest.slice(4)}` : rest;
    return `+${cc} ${grouped}`;
  }
  return `+${digits}`;
}

/**
 * Generate WhatsApp launch URL. Normalizes defensively so contacts saved before country-code
 * handling existed still dial correctly.
 */
export function getWhatsAppUrl(contact: Contact, countryCode: string = ''): string {
  const digits = normalizePhoneNumber(contact.phone, countryCode);
  let url = `https://wa.me/${digits}`;
  if (contact.quickMessage && contact.quickMessage.trim().length > 0) {
    url += `?text=${encodeURIComponent(contact.quickMessage.trim())}`;
  }
  return url;
}

/**
 * Generate regular Phone Dial link (tel:1234567890)
 */
export function getDirectDialUrl(contact: Contact, countryCode: string = ''): string {
  const digits = normalizePhoneNumber(contact.phone, countryCode);
  // tel: works with national notation, so keep a leading 0 the caregiver typed on purpose.
  const typed = sanitizePhoneNumber(contact.phone);
  return `tel:${typed.startsWith('0') ? typed : digits}`;
}

/**
 * Launch WhatsApp or Phone Call
 */
export function triggerCall(contact: Contact, countryCode: string = '') {
  if (contact.callType === 'phone' || isEmergencyContact(contact)) {
    window.location.href = getDirectDialUrl(contact, countryCode);
  } else {
    // Default to WhatsApp launcher link
    const waUrl = getWhatsAppUrl(contact, countryCode);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }
}

/**
 * Browser Speech Synthesis voice feedback
 */
export function speakText(text: string) {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel(); // Stop prior speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9; // Slightly slower for elderly comprehension
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('Speech synthesis error:', err);
  }
}

/**
 * Browsers cap how many AudioContexts a page may hold, so one is created lazily and reused
 * for the lifetime of the app rather than per tap.
 */
let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (sharedAudioContext) return sharedAudioContext;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof window.AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  sharedAudioContext = new Ctor();
  return sharedAudioContext;
}

/**
 * Soft pleasant tone feedback via Web Audio API
 */
export function playTapSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    // iOS suspends the context until a user gesture; a tap is one, so resume opportunistically.
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
    
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch (e) {
    // Audio Context might be restricted until user gesture
  }
}

/**
 * Trigger vibration if supported
 */
export function vibrateDevice() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([100, 50, 100]);
    } catch (e) {
      // Ignore vibration errors
    }
  }
}
