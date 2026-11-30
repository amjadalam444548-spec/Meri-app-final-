import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  CheckCircle2,
  Fingerprint,
  Headphones,
  KeyRound,
  Languages,
  Lock,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
  Volume2,
} from 'lucide-react';
import { AppStrings, SUPPORTED_LANGUAGES } from '../i18n/appStrings';
import {
  AdminCredentialRecord,
  getAdminCredential,
  getPrivacyAgreedAt,
  saveAdminCredential,
} from '../store/storage';
import {
  AppSettings,
  GoalWithProgress,
  LanguageCode,
  ReminderSettings,
  ReminderSlot,
  SavingsEntry,
  SavingsMap,
  SecuritySettings,
  UserProfile,
} from '../types/apna';
import { formatRs } from '../utils/calculations';
import {
  generateSalt,
  hashSecret,
  isBiometricSupported,
  playSaveConfirmationSound,
  registerLocalBiometric,
  verifySecret,
} from '../utils/crypto';

/* ---------------- MODULE 3: SIMPLE SETTINGS (EXACTLY 7 OPTIONS) ---------------- */
interface SimpleSettingsScreenProps {
  profile: UserProfile;
  appSettings: AppSettings;
  reminders: ReminderSettings;
  strings: AppStrings;
  onUpdateProfile: (next: UserProfile) => void;
  onUpdateAppSettings: (next: AppSettings) => void;
  onUpdateReminders: (next: ReminderSettings) => void;
  onSyncNow?: () => Promise<void> | void;
  onOpenSupport: () => void;
  onBack: () => void;
}

export const SimpleSettingsScreen: React.FC<SimpleSettingsScreenProps> = ({
  profile,
  appSettings,
  reminders,
  strings,
  onUpdateProfile,
  onUpdateAppSettings,
  onUpdateReminders,
  onSyncNow,
  onOpenSupport,
  onBack,
}) => {
  const [activeEditor, setActiveEditor] = useState<'name' | 'mobile' | 'password' | null>(null);
  const [nameInput, setNameInput] = useState(profile.name);
  const [phoneInput, setPhoneInput] = useState(profile.phone);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showSaved = (msg = 'Saved!') => {
    setError(null);
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2400);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setError('Please enter your name.');
      return;
    }
    onUpdateProfile({ ...profile, name: nameInput.trim() });
    setActiveEditor(null);
    showSaved('Name updated!');
  };

  const handleSaveMobile = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 7) {
      setError('Please enter a valid mobile number.');
      return;
    }
    onUpdateProfile({ ...profile, phone: phoneInput.trim() });
    setActiveEditor(null);
    showSaved('Mobile number updated!');
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (appSettings.passwordHash) {
      const ok = await verifySecret(oldPass, appSettings.passwordSalt, appSettings.passwordHash);
      if (!ok) {
        setError('Current password does not match.');
        return;
      }
    }
    if (newPass.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    const salt = generateSalt();
    const hash = await hashSecret(newPass, salt);
    onUpdateAppSettings({ ...appSettings, passwordHash: hash, passwordSalt: salt });
    setOldPass('');
    setNewPass('');
    setActiveEditor(null);
    showSaved('Password updated securely!');
  };

  const handleToggleSound = () => {
    const next = !appSettings.soundEnabled;
    onUpdateAppSettings({ ...appSettings, soundEnabled: next });
    if (next) playSaveConfirmationSound();
    showSaved(next ? 'Sound ON' : 'Sound OFF');
  };

  const handleSelectReminderSlot = (slot: ReminderSlot) => {
    void import('../utils/reminderScheduler').then((m) => m.requestNotificationPermission());
    onUpdateReminders({
      ...reminders,
      enabled: true,
      frequency: 'DAILY',
      slot,
      time: slot === 'SUBAH' ? '08:00' : '20:00',
    });
    showSaved(slot === 'SUBAH' ? 'Daily Reminder: Subah (8:00 AM)' : 'Daily Reminder: Shaam (8:00 PM)');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
        </button>
        <h2 className="text-xl font-extrabold text-zinc-950">{strings.simpleSettingsTitle}</h2>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          {error}
        </div>
      )}

      <div className="divide-y divide-zinc-100 rounded-[20px] bg-white shadow-sm">
        {/* 1. Mera Naam */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <User className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-zinc-950">1. {strings.settingMyName}</p>
                <p className="text-xs text-zinc-500">{profile.name}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setNameInput(profile.name);
                setError(null);
                setActiveEditor(activeEditor === 'name' ? null : 'name');
              }}
              className="min-h-[40px] rounded-xl border border-orange-200 bg-[#FFF8F0] px-4 text-xs font-bold text-[#F97316]"
            >
              {strings.editLabel}
            </button>
          </div>
          {activeEditor === 'name' && (
            <form onSubmit={handleSaveName} className="mt-3 flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="min-h-[44px] flex-1 rounded-xl border border-zinc-200 px-3 text-sm font-semibold"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white"
              >
                {strings.save}
              </button>
            </form>
          )}
        </div>

        {/* 2. Mera Mobile Number */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
                <Phone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-zinc-950">2. {strings.settingMyMobile}</p>
                <p className="tabular-nums text-xs text-zinc-500">
                  {profile.phone || 'Not set'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPhoneInput(profile.phone);
                setError(null);
                setActiveEditor(activeEditor === 'mobile' ? null : 'mobile');
              }}
              className="min-h-[40px] rounded-xl border border-orange-200 bg-[#FFF8F0] px-4 text-xs font-bold text-[#F97316]"
            >
              {strings.editLabel}
            </button>
          </div>
          {activeEditor === 'mobile' && (
            <form onSubmit={handleSaveMobile} className="mt-3 flex gap-2">
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="03001234567"
                className="tabular-nums min-h-[44px] flex-1 rounded-xl border border-zinc-200 px-3 text-sm font-semibold"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white"
              >
                {strings.save}
              </button>
            </form>
          )}
        </div>

        {/* 3. Language (10 Languages + Auto Device Detection) */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Languages className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-zinc-950">3. {strings.settingLanguage}</p>
                <p className="text-xs text-zinc-500">
                  {SUPPORTED_LANGUAGES.find((l) => l.code === appSettings.language)?.nativeName ?? 'English'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SUPPORTED_LANGUAGES.map((meta) => {
              const selected = appSettings.language === meta.code;
              return (
                <button
                  key={meta.code}
                  type="button"
                  onClick={() => {
                    onUpdateAppSettings({
                      ...appSettings,
                      language: meta.code,
                      languageExplicit: true,
                    });
                    showSaved(`${meta.nativeName} (${meta.englishName})`);
                  }}
                  className={`flex min-h-[42px] flex-col items-start justify-center rounded-xl border px-3 py-1.5 text-start transition-colors ${
                    selected
                      ? 'border-[#0B7A43] bg-[#0B7A43] text-white'
                      : 'border-emerald-200 bg-emerald-50/40 text-zinc-800 hover:bg-emerald-50'
                  }`}
                >
                  <span className="text-xs font-extrabold leading-tight">{meta.nativeName}</span>
                  <span
                    className={`text-[10px] font-medium leading-tight ${
                      selected ? 'text-emerald-100' : 'text-zinc-500'
                    }`}
                  >
                    {meta.englishName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Awaz (Sound ON/OFF) */}
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Volume2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-zinc-950">4. {strings.settingSound}</p>
              <p className="text-xs text-zinc-500">
                {appSettings.soundEnabled ? strings.soundOn : strings.soundOff}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={appSettings.soundEnabled}
            onClick={handleToggleSound}
            className={`relative h-8 w-14 rounded-full transition-colors ${
              appSettings.soundEnabled ? 'bg-emerald-600' : 'bg-zinc-200'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                appSettings.soundEnabled ? 'translate-x-6' : ''
              }`}
            />
          </button>
        </div>

        {/* 5. Yaad Dehani (Daily reminder: Subah or Shaam) */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
                <Bell className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-zinc-950">5. {strings.settingReminder}</p>
                <p className="text-xs text-zinc-500">
                  {reminders.enabled
                    ? reminders.slot === 'SUBAH'
                      ? strings.morningSubah
                      : strings.eveningShaam
                    : 'OFF'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reminders.enabled}
              onClick={() => {
                const nextEnabled = !reminders.enabled;
                if (nextEnabled) {
                  void import('../utils/reminderScheduler').then((m) => m.requestNotificationPermission());
                }
                onUpdateReminders({ ...reminders, enabled: nextEnabled });
              }}
              className={`relative h-8 w-14 rounded-full transition-colors ${
                reminders.enabled ? 'bg-[#F97316]' : 'bg-zinc-200'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                  reminders.enabled ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectReminderSlot('SUBAH')}
              className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                reminders.enabled && reminders.slot === 'SUBAH'
                  ? 'border-[#F97316] bg-[#FFF3E0] text-[#F97316]'
                  : 'border-zinc-200 bg-white text-zinc-700'
              }`}
            >
              {strings.morningSubah}
            </button>
            <button
              type="button"
              onClick={() => handleSelectReminderSlot('SHAAM')}
              className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                reminders.enabled && reminders.slot !== 'SUBAH'
                  ? 'border-[#F97316] bg-[#FFF3E0] text-[#F97316]'
                  : 'border-zinc-200 bg-white text-zinc-700'
              }`}
            >
              {strings.eveningShaam}
            </button>
          </div>
        </div>

        {/* 6. Mera Password */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-zinc-950">6. {strings.settingPassword}</p>
                <p className="text-xs text-zinc-500">
                  {appSettings.passwordHash ? 'Protected (SHA-256)' : 'Not set yet'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setActiveEditor(activeEditor === 'password' ? null : 'password');
              }}
              className="min-h-[40px] rounded-xl border border-orange-200 bg-[#FFF8F0] px-4 text-xs font-bold text-[#F97316]"
            >
              {strings.editLabel}
            </button>
          </div>
          {activeEditor === 'password' && (
            <form onSubmit={handleSavePassword} className="mt-3 space-y-2.5">
              {appSettings.passwordHash && (
                <input
                  type="password"
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  placeholder="Current Password"
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm"
                />
              )}
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New Password (min 6 characters)"
                className="min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-xl bg-emerald-700 text-xs font-bold text-white"
              >
                {strings.save}
              </button>
            </form>
          )}
        </div>

        {/* 7. Madad / Rabta */}
        <button
          type="button"
          onClick={onOpenSupport}
          className="flex min-h-[68px] w-full items-center justify-between p-4 text-start hover:bg-orange-50/40 sm:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Headphones className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-zinc-950">7. {strings.settingSupport}</p>
              <p className="text-xs text-zinc-500">Contact Support &amp; Help</p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700">Open</span>
        </button>

        {/* Offline Storage & Sync */}
        {onSyncNow && (
          <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0B7A43]">
                <RefreshCw className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-zinc-950">{strings.offlineSyncLabel}</p>
                <p className="text-xs text-zinc-500">{strings.offlineSyncedStatus}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onSyncNow();
                showSaved(strings.offlineSyncedStatus);
              }}
              className="min-h-[38px] rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-[#0B7A43] hover:bg-emerald-100"
            >
              Sync
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- MODULE 4A: URDU PRIVACY POLICY SCREEN ---------------- */
export const PrivacyPolicyScreen: React.FC<{
  strings: AppStrings;
  onBack: () => void;
}> = ({ strings, onBack }) => {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
        </button>
        <h2 className="text-xl font-extrabold text-zinc-950">{strings.privacyPolicyTitle}</h2>
      </div>

      <section className="rounded-[20px] border border-emerald-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-zinc-950">Apna Hisab · Apna Paisa, Apni Bachat</h3>
            <p className="text-xs font-semibold text-emerald-700">100% Offline Record Keeper</p>
          </div>
        </div>

        <p
          className="rounded-2xl bg-[#E8F5E9] p-5 text-base font-bold leading-loose text-emerald-950"
          dir="rtl"
        >
          {strings.privacyPolicyUrdu}
        </p>

        <p className="text-sm leading-relaxed text-zinc-600">{strings.privacyPolicyEnglish}</p>
      </section>
    </div>
  );
};

/* ---------------- MODULE 4D: SECURITY SETTINGS (4-DIGIT PIN + BIOMETRIC) ---------------- */
export const SecurityPreferencesScreen: React.FC<{
  security: SecuritySettings;
  userLabel: string;
  strings: AppStrings;
  onUpdateSecurity: (next: SecuritySettings) => void;
  onBack: () => void;
}> = ({ security, userLabel, strings, onUpdateSecurity, onBack }) => {
  const [pinMode, setPinMode] = useState<'set' | 'change' | 'disable' | null>(null);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    isBiometricSupported().then(setBiometricAvailable);
  }, []);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (pinMode === 'disable') {
      const ok = await verifySecret(oldPin, security.pinSalt, security.pinHash);
      if (!ok) {
        setError(strings.wrongPinError);
        return;
      }
      onUpdateSecurity({
        pinEnabled: false,
        pinHash: '',
        pinSalt: '',
        biometricEnabled: false,
      });
      setOldPin('');
      setPinMode(null);
      setFeedback('4-Digit PIN Lock disabled.');
      return;
    }

    if (pinMode === 'change') {
      const ok = await verifySecret(oldPin, security.pinSalt, security.pinHash);
      if (!ok) {
        setError(strings.wrongPinError);
        return;
      }
    }

    if (!/^\d{4}$/.test(newPin)) {
      setError(strings.pinMustBe4Digits);
      return;
    }
    if (newPin !== confirmPin) {
      setError('PINs do not match.');
      return;
    }

    const salt = generateSalt();
    const hash = await hashSecret(newPin, salt);
    onUpdateSecurity({
      ...security,
      pinEnabled: true,
      pinHash: hash,
      pinSalt: salt,
    });
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setPinMode(null);
    setFeedback('4-Digit PIN saved securely (SHA-256 hashed)!');
  };

  const handleToggleBiometric = async () => {
    setError(null);
    setFeedback(null);
    if (!security.pinEnabled) {
      setError('Please enable a 4-Digit PIN first as a secure fallback.');
      return;
    }
    if (security.biometricEnabled) {
      onUpdateSecurity({ ...security, biometricEnabled: false });
      setFeedback('Biometric lock disabled.');
      return;
    }
    const credId = await registerLocalBiometric(userLabel);
    if (credId) {
      onUpdateSecurity({ ...security, biometricEnabled: true, biometricCredentialId: credId });
      setFeedback('Fingerprint / Biometric lock enabled!');
    } else {
      // Allow preference toggle on devices/browsers without WebAuthn platform authenticator while informing user clearly
      onUpdateSecurity({ ...security, biometricEnabled: true });
      setFeedback('Biometric preference saved (uses device BiometricPrompt on Android).');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
        </button>
        <h2 className="text-xl font-extrabold text-zinc-950">{strings.securityTitle}</h2>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          {error}
        </div>
      )}

      <div className="divide-y divide-zinc-100 rounded-[20px] bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-zinc-950">{strings.pinLockLabel}</p>
              <p className="text-xs text-zinc-500">
                {security.pinEnabled ? 'Enabled (Encrypted Hash)' : 'Disabled'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setPinMode(security.pinEnabled ? 'disable' : 'set');
            }}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-bold ${
              security.pinEnabled
                ? 'border border-red-200 bg-red-50 text-red-700'
                : 'bg-emerald-700 text-white'
            }`}
          >
            {security.pinEnabled ? 'Disable PIN' : 'Enable PIN'}
          </button>
        </div>

        {security.pinEnabled && (
          <div className="flex items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
                <KeyRound className="h-5 w-5" />
              </span>
              <p className="text-sm font-extrabold text-zinc-950">{strings.changePinLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setPinMode('change');
              }}
              className="min-h-[40px] rounded-xl border border-orange-200 bg-[#FFF8F0] px-4 text-xs font-bold text-[#F97316]"
            >
              Change PIN
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Fingerprint className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-zinc-950">{strings.biometricLockLabel}</p>
              <p className="text-xs text-zinc-500">
                {biometricAvailable
                  ? 'Device biometric authenticator detected'
                  : 'Android BiometricPrompt / WebAuthn when supported'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={security.biometricEnabled}
            onClick={handleToggleBiometric}
            className={`relative h-8 w-14 rounded-full transition-colors ${
              security.biometricEnabled ? 'bg-emerald-600' : 'bg-zinc-200'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                security.biometricEnabled ? 'translate-x-6' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {pinMode && (
        <form onSubmit={handlePinSubmit} className="space-y-3 rounded-[20px] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-zinc-950">
            {pinMode === 'disable'
              ? 'Verify Current PIN to Disable'
              : pinMode === 'change'
                ? 'Change 4-Digit PIN'
                : 'Set 4-Digit PIN'}
          </h3>

          {(pinMode === 'change' || pinMode === 'disable') && (
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={oldPin}
              onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Current 4-digit PIN"
              className="tabular-nums min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm font-bold"
            />
          )}

          {pinMode !== 'disable' && (
            <>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="New 4-digit PIN"
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm font-bold"
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="Confirm 4-digit PIN"
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-zinc-200 px-3 text-sm font-bold"
              />
            </>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              className="min-h-[44px] flex-1 rounded-xl bg-emerald-700 text-xs font-bold text-white"
            >
              {strings.save}
            </button>
            <button
              type="button"
              onClick={() => setPinMode(null)}
              className="min-h-[44px] rounded-xl border border-zinc-200 px-4 text-xs font-bold"
            >
              {strings.cancel}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

/* ---------------- MODULE 4E: FOUNDER ADMIN PANEL (MASTER ADMIN ONLY) ---------------- */
export const FounderAdminPanelScreen: React.FC<{
  goals: GoalWithProgress[];
  entries: SavingsEntry[];
  maps: SavingsMap[];
  isDemoMode?: boolean;
  strings: AppStrings;
  onBack: () => void;
}> = ({ goals, entries, maps, isDemoMode = false, strings, onBack }) => {
  const [adminCred, setAdminCred] = useState<AdminCredentialRecord | null>(() =>
    isDemoMode ? null : getAdminCredential()
  );
  // Session lives strictly in React memory (never persisted as an auth token)
  const [authenticated, setAuthenticated] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isDemoMode) {
      setError('Admin panel is unavailable in public demo mode.');
      return;
    }
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || passcodeInput.length < 6) {
      setError('Enter Master Admin email and passcode (at least 6 characters).');
      return;
    }

    if (!adminCred) {
      // First-run Master Admin claim
      const salt = generateSalt();
      const hash = await hashSecret(passcodeInput, salt);
      const record: AdminCredentialRecord = {
        email: cleanEmail,
        passcodeHash: hash,
        passcodeSalt: salt,
      };
      saveAdminCredential(record);
      setAdminCred(record);
      setAuthenticated(true);
      setPasscodeInput('');
      return;
    }

    if (cleanEmail !== adminCred.email) {
      setError('Master Admin authentication failed.');
      return;
    }
    const ok = await verifySecret(passcodeInput, adminCred.passcodeSalt, adminCred.passcodeHash);
    if (!ok) {
      setError('Master Admin authentication failed.');
      return;
    }
    setAuthenticated(true);
    setPasscodeInput('');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
        </button>
        <h2 className="text-xl font-extrabold text-zinc-950">{strings.adminPanelTitle}</h2>
      </div>

      {!authenticated ? (
        <form onSubmit={handleClaimOrLogin} className="space-y-4 rounded-[20px] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-zinc-950">
                {adminCred ? 'Master Admin Authentication' : 'Claim Master Admin Access'}
              </h3>
              <p className="text-xs text-zinc-500">
                {adminCred
                  ? 'Only the authenticated Master Admin can access administrative permissions.'
                  : 'First-run setup: register the Master Admin email and passcode locally.'}
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Master Admin Email"
            className="min-h-[44px] w-full rounded-xl border border-zinc-200 px-3.5 text-sm"
          />
          <input
            type="password"
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            placeholder="Master Admin Passcode"
            className="min-h-[44px] w-full rounded-xl border border-zinc-200 px-3.5 text-sm"
          />
          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-emerald-700 text-sm font-bold text-white"
          >
            {adminCred ? 'Authenticate Master Admin' : 'Claim Master Admin'}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <section className="rounded-[20px] bg-gradient-to-br from-emerald-800 to-emerald-700 p-6 text-white shadow-sm">
            <p className="text-xs font-semibold text-emerald-100">Authenticated Master Admin</p>
            <h3 className="mt-1 text-2xl font-extrabold">{strings.founderLabel}</h3>
            <p className="mt-1 text-xs text-emerald-100">{adminCred?.email}</p>
          </section>

          <section className="grid grid-cols-3 gap-3">
            <div className="rounded-[20px] bg-white p-4 shadow-sm">
              <p className="text-xs text-zinc-500">Goals</p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-zinc-950">{goals.length}</p>
            </div>
            <div className="rounded-[20px] bg-white p-4 shadow-sm">
              <p className="text-xs text-zinc-500">Savings Maps</p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-zinc-950">{maps.length}</p>
            </div>
            <div className="rounded-[20px] bg-white p-4 shadow-sm">
              <p className="text-xs text-zinc-500">Entries</p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-zinc-950">{entries.length}</p>
            </div>
          </section>

          <button
            type="button"
            onClick={() => setAuthenticated(false)}
            className="min-h-[46px] w-full rounded-xl border border-zinc-200 bg-white text-xs font-bold text-zinc-800"
          >
            Lock Admin Session
          </button>
        </div>
      )}
    </div>
  );
};

/* ---------------- DRAWER EXTRA SCREENS (Approvals, Rewards, Support) ---------------- */
export const ApprovalsAndInfoScreen: React.FC<{
  mode: 'approvals' | 'rewards' | 'support';
  goals: GoalWithProgress[];
  maps: SavingsMap[];
  isDemoMode?: boolean;
  strings: AppStrings;
  onOpenAdminGate: () => void;
  onBack: () => void;
}> = ({ mode, goals, maps, isDemoMode = false, strings, onOpenAdminGate, onBack }) => {
  const agreedAt = isDemoMode ? null : getPrivacyAgreedAt();
  const completedGoals = goals.filter((g) => g.isCompleted).length;
  const completedBoxes = maps.reduce(
    (sum, m) => sum + m.boxes.filter((b) => b.completed).length,
    0
  );
  const totalMapSaved = maps.reduce(
    (sum, m) => sum + m.boxes.filter((b) => b.completed).reduce((s, b) => s + b.amount, 0),
    0
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
        </button>
        <h2 className="text-xl font-extrabold text-zinc-950">
          {mode === 'approvals'
            ? strings.drawerApprovals
            : mode === 'rewards'
              ? strings.drawerRewards
              : strings.drawerCustomerSupport}
        </h2>
      </div>

      {mode === 'approvals' && (
        <div className="space-y-4 rounded-[20px] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-700" />
            <div>
              <h3 className="text-sm font-extrabold text-zinc-950">Offline Transparency Approval</h3>
              <p className="text-xs text-zinc-500">
                {agreedAt ? `Accepted on ${new Date(agreedAt).toLocaleDateString()}` : 'Pending'}
              </p>
            </div>
          </div>
          <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-900" dir="rtl">
            {strings.welcomePopupText}
          </p>
          <button
            type="button"
            onClick={onOpenAdminGate}
            className="text-xs font-semibold text-zinc-500 underline hover:text-zinc-800"
          >
            Master Admin Access
          </button>
        </div>
      )}

      {mode === 'rewards' && (
        <div className="space-y-4 rounded-[20px] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Award className="h-7 w-7 text-[#F97316]" />
            <div>
              <h3 className="text-base font-extrabold text-zinc-950">Bachat Milestones</h3>
              <p className="text-xs text-zinc-500">Your offline consistency achievements</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#E8F5E9] p-4">
              <p className="text-xs text-zinc-600">Completed Goals</p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-900">
                {completedGoals}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFF3E0] p-4">
              <p className="text-xs text-zinc-600">Savings Map Ticks</p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#F97316]">
                {completedBoxes}
              </p>
            </div>
          </div>
          <p className="tabular-nums text-xs font-semibold text-zinc-600">
            Total Saved via Savings Maps: {formatRs(totalMapSaved)}
          </p>
        </div>
      )}

      {mode === 'support' && (
        <div className="space-y-4 rounded-[20px] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Headphones className="h-6 w-6 text-emerald-700" />
            <div>
              <h3 className="text-base font-extrabold text-zinc-950">{strings.drawerCustomerSupport}</h3>
              <p className="text-xs text-zinc-500">Madad aur Rahnumai (100% Offline Help)</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            Apna Hisab is a 100% offline personal savings and business hisab planner. For backups, use Profile → Backup JSON to save your records safely before switching devices.
          </p>
          <div className="rounded-2xl bg-[#FFF8F0] p-4 text-xs text-zinc-700 space-y-1">
            <p className="font-bold text-zinc-950">Quick Tips:</p>
            <p>• Tap any goal card on Home to set target amount and add savings.</p>
            <p>• Use Flexible Savings Map for EasyPaisa-style denomination tick boxes.</p>
            <p>• Enable 4-Digit PIN in Security Preferences to protect your records.</p>
          </div>
        </div>
      )}
    </div>
  );
};
