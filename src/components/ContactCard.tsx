import React from 'react';
import { Phone, MessageCircle, AlertTriangle, ChevronRight, Clock, CheckCircle2 } from 'lucide-react';
import { Contact, AppSettings } from '../types';
import { formatPhoneForDisplay, isEmergencyContact } from '../utils/whatsapp';

interface ContactCardProps {
  contact: Contact;
  settings: AppSettings;
  onSelect: (contact: Contact) => void;
}

function formatLastCalled(timestamp?: number): string | null {
  if (!timestamp) return null;
  const now = Date.now();
  const diffSec = Math.floor((now - timestamp) / 1000);
  
  if (diffSec < 60) return 'Called just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Called ${diffMin}m ago`;
  
  const callDate = new Date(timestamp);
  const today = new Date();
  const isToday = callDate.toDateString() === today.toDateString();
  
  const timeString = callDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  
  if (isToday) {
    return `Called Today at ${timeString}`;
  }
  
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (callDate.toDateString() === yesterday.toDateString()) {
    return `Called Yesterday at ${timeString}`;
  }

  return `Called ${callDate.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeString}`;
}

export const ContactCard: React.FC<ContactCardProps> = ({
  contact,
  settings,
  onSelect
}) => {
  const isDark = settings.colorTheme === 'high-contrast-dark';
  const isEmergency = isEmergencyContact(contact);
  const lastCalledText = formatLastCalled(contact.lastCalledAt);

  // Dynamic font sizing multiplier
  const nameSizeClass = 
    settings.fontSize === 'extra-large' 
      ? 'text-4xl sm:text-5xl font-black' 
      : settings.fontSize === 'large' 
      ? 'text-3xl sm:text-4xl font-black' 
      : 'text-2xl sm:text-3xl font-extrabold';

  const badgeSizeClass = 
    settings.fontSize === 'extra-large'
      ? 'text-base sm:text-lg px-4 py-1.5'
      : settings.fontSize === 'large'
      ? 'text-sm sm:text-base px-3.5 py-1'
      : 'text-xs sm:text-sm px-3 py-1';

  const buttonTextSize = 
    settings.fontSize === 'extra-large'
      ? 'text-xl sm:text-2xl py-4'
      : settings.fontSize === 'large'
      ? 'text-lg sm:text-xl py-3.5'
      : 'text-base sm:text-lg py-3';

  // The whole card is one <button>: a huge single tap target, native keyboard and screen
  // reader behaviour, and no nested interactive elements. The "CALL X" bar below is
  // presentational — it used to be a second <button> inside this one, which is invalid.
  const accessibleLabel = isEmergency
    ? `Call emergency services on ${formatPhoneForDisplay(contact.phone, settings.defaultCountryCode)}`
    : `Call ${contact.relation ? `${contact.relation.toLowerCase()} ` : ''}${contact.name} on WhatsApp`;

  return (
    <button
      type="button"
      onClick={() => onSelect(contact)}
      aria-label={accessibleLabel}
      className={`relative w-full text-left rounded-[40px] border-[5px] sm:border-[6px] overflow-hidden transition-all duration-300 cursor-pointer select-none active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500 shadow-2xl backdrop-blur-xl flex flex-col justify-between ${
        isEmergency
          ? 'border-red-400 bg-red-50/80 dark:bg-red-950/60 dark:border-red-500'
          : isDark
          ? 'border-slate-800 bg-slate-900/65 text-white hover:bg-slate-900/85 hover:border-emerald-500/80'
          : 'border-white bg-white/65 text-slate-900 hover:bg-white/85 hover:border-emerald-300'
      }`}
      style={{
        minHeight: settings.fontSize === 'extra-large' ? '310px' : '270px'
      }}
    >
      {/* Top Accent Color Strip */}
      <span
        className="h-3 w-full block"
        style={{ backgroundColor: contact.color || '#059669' }}
      />

      {/* Main Body — spans, since a <button> may only contain phrasing content */}
      <span className="p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
        
        {/* Large Rounded Photo Avatar */}
        <span className="relative shrink-0 block">
          {contact.photoUrl ? (
            <span
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border-4 shadow-xl bg-slate-100/80 block"
              style={{ borderColor: contact.color || '#059669' }}
            >
              <img
                src={contact.photoUrl}
                alt={contact.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </span>
          ) : (
            <span
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-full flex items-center justify-center font-black text-white text-4xl sm:text-5xl border-4 shadow-xl"
              style={{ backgroundColor: contact.color || '#059669', borderColor: contact.color || '#059669' }}
            >
              {contact.name.substring(0, 2).toUpperCase()}
            </span>
          )}

          {/* WhatsApp Call Badge Overlay */}
          <span className="absolute -bottom-1 -right-1 bg-[#25D366] text-white rounded-full p-2 border-2 border-white shadow-lg flex">
            <MessageCircle className="w-6 h-6 fill-white stroke-[#25D366]" />
          </span>
        </span>

        {/* Text Info */}
        <span className="flex-1 text-center sm:text-left flex flex-col justify-center gap-2 w-full">
          
          {/* Relationship Badge */}
          <span className="flex items-center justify-center sm:justify-start">
            <span
              className={`font-black tracking-wider uppercase rounded-full border shadow-sm ${badgeSizeClass} ${
                isEmergency
                  ? 'bg-red-600 text-white border-red-700'
                  : 'text-white border-transparent'
              }`}
              style={{
                backgroundColor: isEmergency ? '#DC2626' : contact.color || '#059669'
              }}
            >
              {contact.relation || 'FAMILY'}
            </span>
          </span>

          {/* Name */}
          <span className={`${nameSizeClass} tracking-tight leading-none text-slate-900 dark:text-slate-100 block`}>
            {contact.name}
          </span>

          {/* Phone Display */}
          <span className={`text-base sm:text-lg font-bold font-mono tracking-wide block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {formatPhoneForDisplay(contact.phone, settings.defaultCountryCode)}
          </span>

          {/* Recent Call Activity Indicator */}
          {lastCalledText && (
            <span className="flex items-center justify-center sm:justify-start mt-0.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-emerald-100/90 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 shadow-sm">
                <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
                <span>{lastCalledText}</span>
              </span>
            </span>
          )}
        </span>

      </span>

      {/* Call Action Bar — presentational; the whole card is the button */}
      <span className="p-3 sm:p-4 pt-0 block">
        <span
          aria-hidden="true"
          className={`w-full rounded-full font-black uppercase tracking-tight text-white flex items-center justify-center gap-3 shadow-xl transition-all ${buttonTextSize} ${
            isEmergency
              ? 'bg-red-600 hover:bg-red-700 active:bg-red-800 ring-4 ring-red-200'
              : 'bg-[#25D366] hover:bg-[#20bd5a] active:bg-[#1da850] ring-4 ring-emerald-200/60 dark:ring-emerald-950/80'
          }`}
        >
          {isEmergency ? (
            <>
              <AlertTriangle className="w-8 h-8 fill-yellow-300 stroke-red-600 animate-bounce" />
              <span>CALL EMERGENCY NOW</span>
            </>
          ) : (
            <>
              <MessageCircle className="w-7 h-7 fill-white stroke-[#25D366]" />
              <span>CALL {contact.name.toUpperCase()}</span>
              <ChevronRight className="w-7 h-7 stroke-[3]" />
            </>
          )}
        </span>
      </span>

    </button>
  );
};
