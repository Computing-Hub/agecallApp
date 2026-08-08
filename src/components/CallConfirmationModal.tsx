import React from 'react';
import { MessageCircle, X, Check, Phone, ShieldAlert } from 'lucide-react';
import { Contact, AppSettings } from '../types';
import { formatPhoneForDisplay, isEmergencyContact } from '../utils/whatsapp';

interface CallConfirmationModalProps {
  contact: Contact | null;
  settings: AppSettings;
  onClose: () => void;
  onConfirm: (contact: Contact) => void;
}

export const CallConfirmationModal: React.FC<CallConfirmationModalProps> = ({
  contact,
  settings,
  onClose,
  onConfirm
}) => {
  // Escape cancels. Registered before the early return so the hook order never varies.
  React.useEffect(() => {
    if (!contact) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contact, onClose]);

  if (!contact) return null;

  const isDark = settings.colorTheme === 'high-contrast-dark';
  const isEmergency = isEmergencyContact(contact);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="call-confirm-heading"
        className={`w-full max-w-xl rounded-[40px] border-[6px] p-6 sm:p-8 shadow-2xl backdrop-blur-2xl flex flex-col items-center text-center gap-6 animate-in zoom-in-95 duration-200 ${
          isEmergency
            ? 'border-red-400 bg-red-50/90 dark:bg-slate-900/90'
            : isDark
            ? 'border-slate-800 bg-slate-900/85 text-white'
            : 'border-white bg-white/85 text-slate-900'
        }`}
      >
        
        {/* Top Header Label */}
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-widest bg-emerald-100/90 text-emerald-900 dark:bg-emerald-950/90 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
          <MessageCircle className="w-5 h-5 fill-[#25D366] stroke-white" />
          <span>WhatsApp Outgoing Call</span>
        </div>

        {/* Large Contact Photo or Initial Circle */}
        <div className="relative my-2">
          {contact.photoUrl ? (
            <img
              src={contact.photoUrl}
              alt={contact.name}
              referrerPolicy="no-referrer"
              className="w-40 h-40 sm:w-48 sm:h-48 rounded-full object-cover border-8 shadow-2xl"
              style={{ borderColor: contact.color || '#059669' }}
            />
          ) : (
            <div
              className="w-40 h-40 sm:w-48 sm:h-48 rounded-full flex items-center justify-center font-black text-white text-6xl border-8 shadow-2xl"
              style={{ backgroundColor: contact.color || '#059669', borderColor: contact.color || '#059669' }}
            >
              {contact.name.substring(0, 2).toUpperCase()}
            </div>
          )}

          {/* Relation Tag */}
          <div 
            className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-full font-black text-white text-base sm:text-lg tracking-wider uppercase shadow-xl border-2 border-white whitespace-nowrap"
            style={{ backgroundColor: contact.color || '#059669' }}
          >
            {contact.relation}
          </div>
        </div>

        {/* Big Question Prompt */}
        <div className="space-y-1 mt-2">
          <h2 id="call-confirm-heading" className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Call {contact.name}?
          </h2>
          <p className="text-lg sm:text-xl font-bold font-mono text-slate-600 dark:text-slate-400">
            {formatPhoneForDisplay(contact.phone, settings.defaultCountryCode)}
          </p>
        </div>

        {/* Quick Message preview if exists */}
        {contact.quickMessage && (
          <div className="p-3 bg-white/60 dark:bg-slate-800/60 backdrop-blur-sm rounded-xl text-sm font-semibold italic text-slate-700 dark:text-slate-300 border border-white/80 dark:border-slate-700 max-w-md">
            "{contact.quickMessage}"
          </div>
        )}

        {/* Action Buttons: Giant Touch Targets */}
        <div className="w-full space-y-4 pt-2">
          
          {/* YES, CALL NOW BUTTON */}
          <button
            onClick={() => onConfirm(contact)}
            className={`w-full py-5 px-6 rounded-full font-black text-xl sm:text-2xl uppercase tracking-tight text-white shadow-2xl transition-transform active:scale-95 flex items-center justify-center gap-4 ${
              isEmergency
                ? 'bg-red-600 hover:bg-red-700 ring-8 ring-red-200'
                : 'bg-[#25D366] hover:bg-[#20bd5a] ring-8 ring-emerald-200/60 dark:ring-emerald-950/80'
            }`}
          >
            <Check className="w-9 h-9 stroke-[4]" />
            <span>YES, CALL {contact.name.toUpperCase()} NOW</span>
          </button>

          {/* NO, GO BACK BUTTON */}
          <button
            onClick={onClose}
            className={`w-full py-4 px-6 rounded-full font-black text-lg sm:text-xl uppercase tracking-wider border-4 shadow-md transition-transform active:scale-95 flex items-center justify-center gap-3 ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                : 'bg-white/80 border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <X className="w-7 h-7 stroke-[3]" />
            <span>NO, CANCEL</span>
          </button>

        </div>

      </div>
    </div>
  );
};
