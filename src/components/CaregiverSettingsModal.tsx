import React, { useState, useRef } from 'react';
import { 
  X, Plus, Trash2, ArrowUp, ArrowDown, Edit3, Save, Smartphone, 
  Shield, Volume2, UserCheck, Download, Upload, Check, Camera, 
  Lock, KeyRound, Copy, Share2, PhoneCall
} from 'lucide-react';
import { Contact, AppSettings } from '../types';
import { normalizePhoneNumber, formatPhoneForDisplay } from '../utils/whatsapp';
import { compressImageFile } from '../utils/image';

const COUNTRY_CODES = [
  { label: 'United Kingdom / Jersey (+44)', value: '44' },
  { label: 'United States / Canada (+1)', value: '1' },
  { label: 'Ireland (+353)', value: '353' },
  { label: 'Spain (+34)', value: '34' },
  { label: 'France (+33)', value: '33' },
  { label: 'Germany (+49)', value: '49' },
  { label: 'Australia (+61)', value: '61' }
];

interface CaregiverSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: Contact[];
  onUpdateContacts: (contacts: Contact[]) => void;
  settings: AppSettings;
  /** Partial patch merged into existing settings — same contract as Header's. */
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const PRESET_COLORS = [
  { label: 'Green', value: '#059669' },
  { label: 'Blue', value: '#2563EB' },
  { label: 'Purple', value: '#7C3AED' },
  { label: 'Amber', value: '#D97706' },
  { label: 'Rose', value: '#E11D48' },
  { label: 'Teal', value: '#0D9488' },
  { label: 'Red (Emergency)', value: '#DC2626' }
];

export const CaregiverSettingsModal: React.FC<CaregiverSettingsModalProps> = ({
  isOpen,
  onClose,
  contacts,
  onUpdateContacts,
  settings,
  onUpdateSettings
}) => {
  if (!isOpen) return null;

  // Tabs: 'contacts' | 'settings' | 'import-export' | 'pwa-guide'
  const [activeTab, setActiveTab] = useState<'contacts' | 'settings' | 'import-export' | 'pwa-guide'>('contacts');

  // Contact editing state
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Lock state if PIN is set
  const [pinEntered, setPinEntered] = useState<string>('');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(!settings.pinCode);
  const [pinError, setPinError] = useState<string>('');

  // File upload ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);

  // Copy status
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  // Photo processing state
  const [photoError, setPhotoError] = useState<string>('');
  const [isProcessingPhoto, setIsProcessingPhoto] = useState<boolean>(false);

  // Unlock check
  const handleUnlockPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinEntered === settings.pinCode || !settings.pinCode) {
      setIsUnlocked(true);
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Try again.');
    }
  };

  // Add / Edit contact form handlers
  const handleStartCreate = () => {
    const newContact: Contact = {
      id: Date.now().toString(),
      name: '',
      relation: 'FAMILY',
      phone: '',
      photoUrl: '',
      color: '#059669',
      isEmergency: false,
      quickMessage: '',
      callType: 'whatsapp',
      order: contacts.length + 1
    };
    setEditingContact(newContact);
    setIsCreating(true);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContact || !editingContact.name || !editingContact.phone) {
      alert('Please fill in both Name and Phone number.');
      return;
    }

    // Store the canonical international form so wa.me links work for non-US numbers.
    const cleanPhone = normalizePhoneNumber(editingContact.phone, settings.defaultCountryCode);
    if (!cleanPhone) {
      alert('That phone number does not contain any digits.');
      return;
    }
    const updatedContact = {
      ...editingContact,
      phone: cleanPhone
    };

    if (isCreating) {
      onUpdateContacts([...contacts, updatedContact]);
    } else {
      onUpdateContacts(
        contacts.map(c => (c.id === updatedContact.id ? updatedContact : c))
      );
    }

    setEditingContact(null);
    setIsCreating(false);
  };

  const handleDeleteContact = (id: string) => {
    if (confirm('Are you sure you want to remove this contact tile?')) {
      onUpdateContacts(contacts.filter(c => c.id !== id));
      if (editingContact?.id === id) {
        setEditingContact(null);
      }
    }
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const newContacts = [...contacts];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newContacts.length) return;

    const temp = newContacts[index];
    newContacts[index] = newContacts[targetIndex];
    newContacts[targetIndex] = temp;

    onUpdateContacts(newContacts);
  };

  // Image File Upload — downscaled before storage, see utils/image.ts for why
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Allow re-picking the same file after an error.
    e.target.value = '';
    if (!file || !editingContact) return;

    setPhotoError('');
    setIsProcessingPhoto(true);
    try {
      const dataUrl = await compressImageFile(file);
      setEditingContact(current =>
        current ? { ...current, photoUrl: dataUrl } : current
      );
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'That photo could not be processed.');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  // Export / Import JSON
  const handleExportJson = () => {
    // A Blob URL rather than a data: URI — inlined contact photos push the payload past the
    // length some browsers accept in an href.
    const blob = new Blob([JSON.stringify({ contacts, settings }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = `AgeCall_Config_${Date.now()}.json`;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          const importedContacts = Array.isArray(parsed?.contacts) ? parsed.contacts : null;
          const importedSettings =
            parsed?.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)
              ? parsed.settings
              : null;

          if (!importedContacts && !importedSettings) {
            alert('That file does not contain any AgeCall contacts or settings.');
            return;
          }

          if (importedContacts) {
            onUpdateContacts(importedContacts);
          }
          if (importedSettings) {
            onUpdateSettings(importedSettings);
          }

          // Report what actually landed, rather than claiming success unconditionally.
          const restored = [
            importedContacts ? `${importedContacts.length} contact(s)` : null,
            importedSettings ? 'app settings' : null
          ].filter(Boolean).join(' and ');
          alert(`Imported ${restored}.`);
        } catch (err) {
          alert('Invalid configuration file.');
        }
      };
      reader.readAsText(file);
    }
  };

  // Copy shareable setup link
  const handleCopyConfig = () => {
    const jsonStr = JSON.stringify({ contacts, settings });
    navigator.clipboard.writeText(jsonStr);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  // Render PIN lock if enabled and not unlocked
  if (settings.pinCode && !isUnlocked) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 rounded-3xl p-6 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100">Caregiver Lock</h2>
            <p className="text-sm font-semibold text-slate-500 mt-1">Enter PIN code to manage contacts & settings</p>
          </div>
          <form onSubmit={handleUnlockPin} className="space-y-4">
            <input
              type="password"
              maxLength={6}
              value={pinEntered}
              onChange={(e) => setPinEntered(e.target.value)}
              placeholder="Enter PIN"
              className="w-full text-center text-3xl font-mono tracking-widest p-3 rounded-xl border-2 border-slate-300 dark:border-slate-700 focus:border-emerald-500 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              autoFocus
            />
            {pinError && <p className="text-xs font-bold text-red-600">{pinError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="w-1/2 py-3 rounded-xl font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 py-3 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
              >
                Unlock
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/60 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-3xl bg-white/80 dark:bg-slate-900/85 backdrop-blur-2xl border-4 border-white dark:border-slate-800 rounded-[36px] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto">
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-white/60 dark:border-slate-800 flex items-center justify-between bg-white/40 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-xl">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                Family & Caregiver Setup
              </h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Configure contacts, phone numbers, and elderly accessibility
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 active:scale-95 transition-all"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 px-4 pt-2 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('contacts')}
            className={`px-4 py-2.5 font-extrabold text-xs sm:text-sm rounded-t-xl border-t-2 border-x-2 transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'contacts'
                ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Manage Contacts ({contacts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2.5 font-extrabold text-xs sm:text-sm rounded-t-xl border-t-2 border-x-2 transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'settings'
                ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>App Preferences</span>
          </button>

          <button
            onClick={() => setActiveTab('import-export')}
            className={`px-4 py-2.5 font-extrabold text-xs sm:text-sm rounded-t-xl border-t-2 border-x-2 transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'import-export'
                ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>Backup & Share</span>
          </button>

          <button
            onClick={() => setActiveTab('pwa-guide')}
            className={`px-4 py-2.5 font-extrabold text-xs sm:text-sm rounded-t-xl border-t-2 border-x-2 transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'pwa-guide'
                ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Home Screen Guide</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">

          {/* TAB 1: CONTACTS MANAGEMENT */}
          {activeTab === 'contacts' && (
            <div className="space-y-6">
              
              {/* Add New Contact Trigger */}
              {!editingContact && (
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                    Contacts appear as large photo tiles on the main screen.
                  </p>
                  <button
                    onClick={handleStartCreate}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-md active:scale-95 transition-transform shrink-0"
                  >
                    <Plus className="w-5 h-5 stroke-[3]" />
                    <span>Add New Contact</span>
                  </button>
                </div>
              )}

              {/* Contact Editor Form */}
              {editingContact ? (
                <form onSubmit={handleSaveContact} className="p-5 border-2 border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl space-y-4">
                  <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Edit3 className="w-5 h-5 text-emerald-600" />
                    <span>{isCreating ? 'Add New Family Member' : `Edit ${editingContact.name}`}</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Name */}
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 mb-1">
                        First Name / Label *
                      </label>
                      <input
                        type="text"
                        required
                        value={editingContact.name}
                        onChange={(e) => setEditingContact({ ...editingContact, name: e.target.value })}
                        placeholder="e.g., Sarah"
                        className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Relation */}
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 mb-1">
                        Relationship Badge *
                      </label>
                      <input
                        type="text"
                        required
                        value={editingContact.relation}
                        onChange={(e) => setEditingContact({ ...editingContact, relation: e.target.value.toUpperCase() })}
                        placeholder="e.g., DAUGHTER, SON, DOCTOR"
                        className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base uppercase focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Phone Number with country code guidance */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 mb-1">
                        WhatsApp Phone Number (With Country Code) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={editingContact.phone}
                        onChange={(e) => setEditingContact({ ...editingContact, phone: e.target.value })}
                        placeholder="e.g., 07797 123456 or +447797123456"
                        className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold text-base focus:ring-2 focus:ring-emerald-500"
                      />
                      {editingContact.phone ? (
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                          Will dial:{' '}
                          <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                            {formatPhoneForDisplay(
                              normalizePhoneNumber(editingContact.phone, settings.defaultCountryCode),
                              settings.defaultCountryCode
                            )}
                          </span>
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                          Local numbers are fine — the +{settings.defaultCountryCode} country code is added
                          automatically for WhatsApp.
                        </p>
                      )}
                    </div>

                    {/* Photo Upload or URL */}
                    <div className="sm:col-span-2 space-y-2">
                      <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300">
                        Contact Photo
                      </label>
                      <div className="flex items-center gap-4">
                        {editingContact.photoUrl ? (
                          <img
                            src={editingContact.photoUrl}
                            alt="Preview"
                            className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500 shrink-0"
                          />
                        ) : (
                          <div 
                            className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-white text-xl shrink-0"
                            style={{ backgroundColor: editingContact.color || '#059669' }}
                          >
                            {editingContact.name ? editingContact.name.substring(0, 2).toUpperCase() : 'FC'}
                          </div>
                        )}

                        <div className="space-y-2 flex-1">
                          <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*"
                            onChange={handlePhotoUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            disabled={isProcessingPhoto}
                            onClick={() => fileInputRef.current?.click()}
                            className="px-3 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-2 disabled:opacity-60"
                          >
                            <Camera className="w-4 h-4" />
                            <span>{isProcessingPhoto ? 'Processing photo…' : 'Upload Photo from Device'}</span>
                          </button>

                          {photoError && (
                            <p role="alert" className="text-xs font-bold text-red-600 dark:text-red-400">
                              {photoError}
                            </p>
                          )}

                          <input
                            type="url"
                            value={editingContact.photoUrl || ''}
                            onChange={(e) => setEditingContact({ ...editingContact, photoUrl: e.target.value })}
                            placeholder="Or paste photo image URL"
                            className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Color Accent */}
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 mb-1">
                        Card Color Accent
                      </label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {PRESET_COLORS.map(c => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => setEditingContact({ ...editingContact, color: c.value })}
                            className={`w-8 h-8 rounded-full border-2 transition-transform ${
                              editingContact.color === c.value ? 'scale-125 border-slate-900 dark:border-white shadow-md' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: c.value }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Call Type */}
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 mb-1">
                        Call Launcher Type
                      </label>
                      <select
                        value={editingContact.callType || 'whatsapp'}
                        onChange={(e) => setEditingContact({ ...editingContact, callType: e.target.value as Contact['callType'] })}
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm"
                      >
                        <option value="whatsapp">WhatsApp Call Link (wa.me)</option>
                        <option value="phone">Direct Phone Dial (tel:)</option>
                      </select>
                    </div>

                    {/* Quick Pre-filled message */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300 mb-1">
                        Optional Pre-filled WhatsApp Greeting Text
                      </label>
                      <input
                        type="text"
                        value={editingContact.quickMessage || ''}
                        onChange={(e) => setEditingContact({ ...editingContact, quickMessage: e.target.value })}
                        placeholder="e.g., Hi Sarah! Calling you from AgeCall."
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-sm"
                      />
                    </div>
                  </div>

                  {/* Submit / Cancel buttons */}
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingContact(null);
                        setIsCreating(false);
                      }}
                      className="px-4 py-2.5 font-bold text-slate-600 dark:text-slate-400 bg-slate-200 dark:bg-slate-800 rounded-xl text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl text-sm flex items-center gap-2 shadow-md"
                    >
                      <Save className="w-4 h-4" />
                      <span>Save Contact Tile</span>
                    </button>
                  </div>
                </form>
              ) : null}

              {/* Contacts List */}
              <div className="space-y-3">
                {contacts.map((c, index) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-4"
                  >
                    {/* Left Info */}
                    <div className="flex items-center gap-3">
                      {c.photoUrl ? (
                        <img
                          src={c.photoUrl}
                          alt={c.name}
                          className="w-12 h-12 rounded-xl object-cover border"
                          style={{ borderColor: c.color }}
                        />
                      ) : (
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-white text-base"
                          style={{ backgroundColor: c.color || '#059669' }}
                        >
                          {c.name.substring(0, 2).toUpperCase()}
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100">{c.name}</h4>
                          <span 
                            className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full text-white"
                            style={{ backgroundColor: c.color || '#059669' }}
                          >
                            {c.relation}
                          </span>
                        </div>
                        <p className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                          {formatPhoneForDisplay(c.phone, settings.defaultCountryCode)} ({c.callType === 'phone' ? 'Direct Phone' : 'WhatsApp'})
                        </p>
                      </div>
                    </div>

                    {/* Actions: Reorder, Edit, Delete */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleMove(index, 'up')}
                        disabled={index === 0}
                        title="Move Up"
                        className="p-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-30"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleMove(index, 'down')}
                        disabled={index === contacts.length - 1}
                        title="Move Down"
                        className="p-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-30"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingContact(c);
                          setIsCreating(false);
                        }}
                        title="Edit Contact"
                        className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteContact(c.id)}
                        title="Delete Contact"
                        className="p-2 rounded-lg bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 hover:bg-red-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* TAB 2: APP PREFERENCES */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              
              {/* Device Owner Name */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                <label className="block text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Device Owner Header Title
                </label>
                <input
                  type="text"
                  value={settings.ownerName}
                  onChange={(e) => onUpdateSettings({ ownerName: e.target.value })}
                  placeholder="e.g., Grandma Mary's Phone"
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                />
              </div>

              {/* Default Country Code */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                <label className="block text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Country for Phone Numbers
                </label>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  WhatsApp needs the full international number. Pick your country and you can enter
                  local numbers (like 07797 123456) normally.
                </p>
                <select
                  value={settings.defaultCountryCode}
                  onChange={(e) => onUpdateSettings({ defaultCountryCode: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                >
                  {COUNTRY_CODES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                  {!COUNTRY_CODES.some(c => c.value === settings.defaultCountryCode) && (
                    <option value={settings.defaultCountryCode}>
                      Other (+{settings.defaultCountryCode})
                    </option>
                  )}
                </select>
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Changing this does not rewrite contacts you have already saved — re-save them if
                  their numbers were entered locally.
                </p>
              </div>

              {/* Confirm before calling toggle */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                    Two-Tap Confirmation Screen
                  </h4>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Shows a giant "Call Sarah?" confirmation modal before launching WhatsApp to prevent accidental taps.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.confirmBeforeCalling}
                  onChange={(e) => onUpdateSettings({ confirmBeforeCalling: e.target.checked })}
                  className="w-6 h-6 rounded accent-emerald-600 cursor-pointer"
                />
              </div>

              {/* Spoken voice feedback */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                    Voice Announcements (Speech Feedback)
                  </h4>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Speaks "Calling Daughter Sarah on WhatsApp" aloud when a card is selected.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.speechFeedback}
                  onChange={(e) => onUpdateSettings({ speechFeedback: e.target.checked })}
                  className="w-6 h-6 rounded accent-emerald-600 cursor-pointer"
                />
              </div>

              {/* Sudoku teaching game */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-4">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                    Learn Sudoku Game
                  </h4>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Shows the Sudoku puzzle button on the home screen. Turn off to leave nothing but the calling cards.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.brainGamesEnabled !== false}
                  onChange={(e) => onUpdateSettings({ brainGamesEnabled: e.target.checked })}
                  className="w-6 h-6 rounded accent-emerald-600 cursor-pointer"
                />
              </div>

              {/* Caregiver PIN protection */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                    Caregiver Lock PIN Code
                  </h4>
                </div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Set a 4-digit PIN so your relative cannot accidentally open this setup menu. Leave blank to disable lock.
                </p>
                <input
                  type="text"
                  maxLength={6}
                  value={settings.pinCode || ''}
                  onChange={(e) => onUpdateSettings({ pinCode: e.target.value })}
                  placeholder="e.g., 1234 (Optional)"
                  className="w-full max-w-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold"
                />
              </div>

            </div>
          )}

          {/* TAB 3: BACKUP & SHARE */}
          {activeTab === 'import-export' && (
            <div className="space-y-6">
              
              <div className="p-5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-3">
                <h3 className="font-black text-lg text-emerald-900 dark:text-emerald-200">
                  Sync & Backup Configuration
                </h3>
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  Export your configured family contacts and settings so you can easily import them on your family member's phone or another tablet.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={handleExportJson}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm rounded-xl flex items-center gap-2 shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Backup File (.json)</span>
                  </button>

                  <input
                    type="file"
                    ref={importJsonRef}
                    accept=".json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                  <button
                    onClick={() => importJsonRef.current?.click()}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-extrabold text-xs sm:text-sm rounded-xl flex items-center gap-2 shadow-sm"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Import Backup File</span>
                  </button>
                </div>
              </div>

              {/* Copy Raw Code */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                    Configuration Code
                  </h4>
                  <button
                    onClick={handleCopyConfig}
                    className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-lg flex items-center gap-1.5"
                  >
                    {copySuccess ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copySuccess ? 'Copied!' : 'Copy Code'}</span>
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  You can copy this raw text data and store it safely.
                </p>
              </div>

            </div>
          )}

          {/* TAB 4: PWA HOME SCREEN GUIDE */}
          {activeTab === 'pwa-guide' && (
            <div className="space-y-6">
              <div className="p-5 border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl space-y-4">
                <h3 className="font-black text-xl text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
                  <Smartphone className="w-6 h-6 text-emerald-600" />
                  <span>How to Add AgeCall to Home Screen</span>
                </h3>
                <p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">
                  Making AgeCall an installed app on your relative's phone gives them a full-screen app icon that opens directly without browser tabs or address bars!
                </p>

                {/* iPhone / iPad */}
                <div className="p-4 bg-white dark:bg-slate-800 rounded-xl space-y-2 border border-slate-200 dark:border-slate-700">
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <span>📱 iPhone & iPad (Safari)</span>
                  </h4>
                  <ol className="list-decimal list-inside text-xs font-semibold text-slate-700 dark:text-slate-300 space-y-1">
                    <li>Open this website in <strong>Safari</strong> browser.</li>
                    <li>Tap the <strong>Share</strong> icon (rectangle with arrow pointing up at the bottom).</li>
                    <li>Scroll down and tap <strong>"Add to Home Screen"</strong>.</li>
                    <li>Tap <strong>Add</strong> in the top right. AgeCall will now appear as an app icon!</li>
                  </ol>
                </div>

                {/* Android */}
                <div className="p-4 bg-white dark:bg-slate-800 rounded-xl space-y-2 border border-slate-200 dark:border-slate-700">
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <span>🤖 Android (Chrome)</span>
                  </h4>
                  <ol className="list-decimal list-inside text-xs font-semibold text-slate-700 dark:text-slate-300 space-y-1">
                    <li>Open this website in <strong>Google Chrome</strong>.</li>
                    <li>Tap the <strong>3 Dots Menu</strong> in the top right corner.</li>
                    <li>Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.</li>
                    <li>Confirm installation. The AgeCall icon will appear on the home screen!</li>
                  </ol>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md"
          >
            Done & Return to Main Screen
          </button>
        </div>

      </div>
    </div>
  );
};
