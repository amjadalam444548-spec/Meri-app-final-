import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronRight,
  Mail,
  Pencil,
  Settings,
} from 'lucide-react';
import { ApnaLogo } from '../components/ApnaLogo';
import { AppStrings } from '../i18n/appStrings';
import { ReminderFrequency, ReminderSettings, UserProfile } from '../types/apna';
import { getInitials } from '../utils/crypto';

/* ---------------- PROFILE SCREEN (Name, Email, and Settings ONLY) ---------------- */
interface ProfileScreenProps {
  profile: UserProfile;
  isDemoMode?: boolean;
  strings: AppStrings;
  onUpdateProfile: (next: UserProfile) => void;
  onOpenSimpleSettings: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  isDemoMode = false,
  strings,
  onUpdateProfile,
  onOpenSimpleSettings,
}) => {
  const displayName = isDemoMode
    ? 'Demo User'
    : !profile.name.trim() || profile.name.trim() === 'Muhammad'
      ? 'AMJAD ALAM'
      : profile.name.trim();

  const displayEmail = isDemoMode
    ? 'demo@apna.local'
    : profile.email?.trim() || 'amjad@apna.local';

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(displayName);
  const [email, setEmail] = useState(displayEmail);
  const [feedback, setFeedback] = useState<string | null>(null);

  const initials = getInitials(displayName);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onUpdateProfile({
      ...profile,
      name: name.trim(),
      email: email.trim(),
    });
    setEditing(false);
    setFeedback('Profile updated!');
    window.setTimeout(() => setFeedback(null), 2500);
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
      {/* Top Studio Card: Avatar + Name + Email */}
      <section className="w-full rounded-[22px] border border-emerald-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-col items-center text-center">
          <div className="flex w-full items-center justify-between">
            <ApnaLogo variant="inline" tone="dark" iconSizeClass="h-8 w-8" />
            <button
              type="button"
              onClick={() => {
                setName(displayName);
                setEmail(displayEmail);
                setEditing(!editing);
              }}
              aria-label={strings.editLabel}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 text-xs font-bold text-[#0B7A43] hover:bg-emerald-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{strings.editLabel}</span>
            </button>
          </div>

          <div className="mt-4 flex h-18 w-18 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#0B7A43] to-[#0E8F4E] text-2xl font-extrabold text-white shadow-sm ring-4 ring-emerald-50">
            {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>

          <h2 className="mt-3 text-lg font-extrabold tracking-wide text-zinc-950">
            {displayName}
          </h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600">
            <Mail className="h-3.5 w-3.5 text-[#0B7A43]" />
            <span dir="ltr">{displayEmail}</span>
          </p>
        </div>

        {editing && (
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-3 border-t border-emerald-100 pt-4 text-start">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">{strings.settingMyName}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-emerald-200 px-3.5 text-sm font-semibold focus:border-[#0B7A43] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-emerald-200 px-3.5 text-sm focus:border-[#0B7A43] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[42px] rounded-xl border border-zinc-200 px-4 text-xs font-semibold text-zinc-700"
              >
                {strings.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#0B7A43] px-5 text-xs font-bold text-white"
              >
                {strings.save}
              </button>
            </div>
          </form>
        )}
      </section>

      {feedback && (
        <div className="flex w-full items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Settings Row ONLY */}
      <button
        type="button"
        onClick={onOpenSimpleSettings}
        className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3 text-start shadow-2xs transition-all hover:border-emerald-300 hover:bg-emerald-50/40 active:scale-[0.99]"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B7A43]">
            <Settings className="h-5 w-5" />
          </span>
          <span className="truncate text-sm font-bold text-zinc-950">
            {strings.profileSettingsRow}
          </span>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-emerald-600 rtl:rotate-180" />
      </button>
    </div>
  );
};

/* ---------------- REMINDERS SCREEN ---------------- */
interface RemindersScreenProps {
  settings: ReminderSettings;
  onUpdate: (next: ReminderSettings) => void;
  onBack: () => void;
}

const FREQS: Array<{ key: ReminderFrequency; label: string }> = [
  { key: 'DAILY', label: 'Daily' },
  { key: 'WEEKLY', label: 'Weekly' },
  { key: 'MONTHLY', label: 'Monthly' },
];

export const RemindersScreen: React.FC<RemindersScreenProps> = ({
  settings,
  onUpdate,
  onBack,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const [permState, setPermState] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const handleEnablePermission = async () => {
    const { requestNotificationPermission } = await import('../utils/reminderScheduler');
    const perm = await requestNotificationPermission();
    setPermState(perm);
    if (perm === 'granted') {
      setNotice('Notifications enabled! Reminder alerts will ring at your selected time.');
    } else if (perm === 'denied') {
      setNotice('Browser notifications are blocked in site settings. In-app reminders will still appear when you open Apna Hisab.');
    }
  };

  const handleToggleEnabled = async () => {
    const next = { ...settings, enabled: !settings.enabled };
    onUpdate(next);
    if (next.enabled) {
      const { requestNotificationPermission, REMINDER_NOTIFICATION_BODY, REMINDER_NOTIFICATION_TITLE, syncReminderWithServiceWorker } =
        await import('../utils/reminderScheduler');
      const perm = await requestNotificationPermission();
      setPermState(perm);
      await syncReminderWithServiceWorker(next, REMINDER_NOTIFICATION_TITLE, REMINDER_NOTIFICATION_BODY);
      setNotice(`Reminder set: ${next.frequency} at ${next.time}`);
    } else {
      const { REMINDER_NOTIFICATION_BODY, REMINDER_NOTIFICATION_TITLE, syncReminderWithServiceWorker } =
        await import('../utils/reminderScheduler');
      await syncReminderWithServiceWorker(next, REMINDER_NOTIFICATION_TITLE, REMINDER_NOTIFICATION_BODY);
      setNotice('Reminders turned off.');
    }
  };

  const handleTest = async () => {
    const {
      REMINDER_NOTIFICATION_BODY,
      REMINDER_NOTIFICATION_TITLE,
      requestNotificationPermission,
      showLocalNotification,
    } = await import('../utils/reminderScheduler');
    const perm = await requestNotificationPermission();
    setPermState(perm);
    const sent = await showLocalNotification(
      REMINDER_NOTIFICATION_TITLE,
      REMINDER_NOTIFICATION_BODY,
      { ringAlarm: true, soundEnabled: true, tag: `apna-hisab-test-${Date.now()}` }
    );
    if (sent) {
      setNotice('Test reminder notification sent with sound & vibration!');
    } else {
      setNotice('Alarm sound & vibration played! Enable notifications in browser settings for outside-app alerts.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-zinc-800 shadow-xs hover:bg-orange-50"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-lg font-extrabold text-zinc-950">Bachat Reminders</h2>
          <p className="text-xs text-zinc-500">Apni bachat ki yaad-dehani set karein</p>
        </div>
      </div>

      <div className="space-y-5 rounded-[20px] bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF3E0] text-[#F97316]">
              <Bell className="h-5 w-5" />
            </span>
            <span className="text-sm font-bold text-zinc-950">Enable Local Reminders</span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            onClick={() => void handleToggleEnabled()}
            className={`relative h-8 w-14 rounded-full transition-colors ${
              settings.enabled ? 'bg-[#F97316]' : 'bg-zinc-200'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                settings.enabled ? 'translate-x-6' : ''
              }`}
            />
          </button>
        </div>

        {permState === 'default' && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
            <p className="text-xs font-semibold text-amber-900">
              Allow notifications so reminders ring outside the app too.
            </p>
            <button
              type="button"
              onClick={() => void handleEnablePermission()}
              className="shrink-0 rounded-lg bg-[#0B7A43] px-3 py-1.5 text-xs font-bold text-white hover:brightness-105"
            >
              Allow
            </button>
          </div>
        )}

        {permState === 'denied' && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            Notifications are blocked in your browser/device settings. In-app reminders will still appear when you open the app.
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-bold text-zinc-700">Frequency</p>
          <div className="grid grid-cols-3 gap-2.5">
            {FREQS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  const next = { ...settings, frequency: f.key };
                  onUpdate(next);
                  setNotice(`Reminder frequency updated: ${f.label} at ${next.time}`);
                }}
                className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
                  settings.frequency === f.key
                    ? 'border-[#F97316] bg-[#FFF3E0] text-[#F97316]'
                    : 'border-zinc-200 bg-white text-zinc-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-zinc-700">Preferred Time</label>
          <input
            type="time"
            value={settings.time}
            onChange={(e) => {
              const next = { ...settings, time: e.target.value };
              onUpdate(next);
              setNotice(`Reminder time set to ${next.time}`);
            }}
            className="tabular-nums min-h-[44px] rounded-xl border border-zinc-200 px-3.5 text-sm font-semibold"
          />
        </div>

        {notice && (
          <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            {notice}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleTest()}
          className="min-h-[46px] w-full rounded-xl bg-gradient-to-r from-[#FF8C42] to-[#F97316] text-sm font-bold text-white shadow-sm hover:brightness-105"
        >
          Send Test Reminder
        </button>
      </div>
    </div>
  );
};
