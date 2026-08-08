import React from 'react';
import { AlertTriangle, PhoneCall } from 'lucide-react';
import { Contact, AppSettings } from '../types';

interface EmergencyQuickBarProps {
  emergencyContact: Contact | undefined;
  settings: AppSettings;
  onSelectEmergency: (contact: Contact) => void;
}

export const EmergencyQuickBar: React.FC<EmergencyQuickBarProps> = ({
  emergencyContact,
  settings,
  onSelectEmergency
}) => {
  if (!emergencyContact) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 p-3 sm:p-4 bg-red-600/90 backdrop-blur-xl text-white border-t-2 border-white/30 shadow-2xl">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
        
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-yellow-400 text-red-950 rounded-2xl animate-pulse shadow-md">
            <AlertTriangle className="w-7 h-7 stroke-[3]" />
          </div>
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-yellow-300 block">
              Urgent Assistance
            </span>
            <h3 className="text-lg sm:text-2xl font-black tracking-tight leading-tight">
              Need Immediate Help?
            </h3>
          </div>
        </div>

        <button
          onClick={() => onSelectEmergency(emergencyContact)}
          className="px-5 py-3 sm:py-3.5 bg-yellow-400 hover:bg-yellow-300 text-red-950 font-black text-base sm:text-xl uppercase tracking-wider rounded-full shadow-xl active:scale-95 transition-transform flex items-center gap-2 border-2 border-white/80 shrink-0"
        >
          <PhoneCall className="w-6 h-6 stroke-[3]" />
          <span>CALL {emergencyContact.name.toUpperCase()}</span>
        </button>

      </div>
    </div>
  );
};
