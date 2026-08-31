import React, { useState } from 'react';
import {
  Save,
  Download,
  Upload,
  HardDrive,
  ShieldCheck,
  Building,
  User,
  Image as ImageIcon,
  Crown,
  Trash2,
  Lock,
  Globe2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { db, seedDefaultTemplates } from '../../lib/db/schema';
import { UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';
import { verifyOfflineLicenseKey } from '../../lib/crypto/license';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  onOpenUpgradeModal: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onOpenUpgradeModal,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [companyName, setCompanyName] = useState(settings.companyName || '');
  const [companyTin, setCompanyTin] = useState(settings.companyTin || '');
  const [companyLogoUrl, setCompanyLogoUrl] = useState(settings.companyLogoUrl || '');
  const [defaultInspectorName, setDefaultInspectorName] = useState(
    settings.defaultInspectorName || ''
  );
  const [licenseKeyInput, setLicenseKeyInput] = useState(settings.licenseKey || '');
  const [licenseFeedback, setLicenseFeedback] = useState<string | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      companyName: companyName.trim(),
      companyTin: companyTin.trim(),
      companyLogoUrl,
      defaultInspectorName: defaultInspectorName.trim(),
    });
    alert(locale === 'sw' ? 'Wasifu umehifadhiwa kikamilifu!' : 'Business profile saved successfully!');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setCompanyLogoUrl(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyLicenseKey = () => {
    const trimmed = licenseKeyInput.trim();
    if (!trimmed) return;

    const validation = verifyOfflineLicenseKey(trimmed);
    if (validation.valid) {
      onUpdateSettings({
        isPro: true,
        licenseKey: trimmed,
        licenseExpiresAt: validation.expiresAt,
      });
      setLicenseFeedback(
        `License Activated! Valid for ${validation.type?.toUpperCase()} until ${
          validation.expiresAt ? new Date(validation.expiresAt).toLocaleDateString() : 'Lifetime'
        }`
      );
    } else {
      setLicenseFeedback(`Invalid Key: ${validation.error}`);
    }
  };

  const handleExportFullVault = async () => {
    const runs = await db.runs.toArray();
    const photos = await db.photos.toArray();
    const signatures = await db.signatures.toArray();
    const templates = await db.templates.toArray();

    const vaultBundle = {
      exportVersion: '1.0.0',
      exportedAt: Date.now(),
      settings,
      templates,
      runs,
      photos,
      signatures,
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(vaultBundle));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `compyl-vault-backup-${Date.now()}.compyl`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportFullVault = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const bundle = JSON.parse(text);

      if (!bundle.runs || !bundle.templates) {
        throw new Error('Invalid COMPYL backup schema');
      }

      if (confirm('Importing this backup will merge records into your local IndexedDB vault. Proceed?')) {
        if (bundle.templates?.length) await db.templates.bulkPut(bundle.templates);
        if (bundle.runs?.length) await db.runs.bulkPut(bundle.runs);
        if (bundle.photos?.length) await db.photos.bulkPut(bundle.photos);
        if (bundle.signatures?.length) await db.signatures.bulkPut(bundle.signatures);
        if (bundle.settings) onUpdateSettings(bundle.settings);

        alert('Vault imported successfully!');
      }
    } catch (err) {
      console.error('Import error:', err);
      alert('Failed to import backup file.');
    }
  };

  const handleResetFactoryDefaults = async () => {
    if (
      confirm(
        locale === 'sw'
          ? 'Je, una uhakika unataka kufuta data yote ya ndani na kurejesha mfumo mwanzo?'
          : 'Are you sure you want to wipe local storage and reset to factory defaults?'
      )
    ) {
      await db.runs.clear();
      await db.photos.clear();
      await db.signatures.clear();
      await db.templates.clear();
      await seedDefaultTemplates();
      onUpdateSettings({
        isPro: false,
        licenseKey: undefined,
        companyName: '',
        companyLogoUrl: undefined,
      });
      alert('Local database reset to defaults.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold font-display text-white">
          {t('settingsTitle')}
        </h1>
        <p className="text-xs text-slate-400">
          {locale === 'sw'
            ? 'Dhibiti wasifu wa biashara, data ya IndexedDB, na leseni ya Pro'
            : 'Configure business branding, manage offline IndexedDB storage, and activate Pro license'}
        </p>
      </div>

      {/* Business Branding Profile */}
      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 font-mono">
            1. {t('companyProfileTitle')}
          </h2>
          <Building className="w-4 h-4 text-emerald-400" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {t('companyNameLabel')}
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Serengeti Engineering Ltd"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {t('companyTinLabel')}
            </label>
            <input
              type="text"
              value={companyTin}
              onChange={(e) => setCompanyTin(e.target.value)}
              placeholder="e.g. TIN: 104-982-331 / BRELA: 489201"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Default Lead Inspector / Auditor Name
            </label>
            <input
              type="text"
              value={defaultInspectorName}
              onChange={(e) => setDefaultInspectorName(e.target.value)}
              placeholder="e.g. Eng. Joseph Mshana"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Business Logo Upload for PDF header */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {t('logoUploadLabel')} (Embeds in PDF Header)
            </label>
            <div className="flex items-center gap-3">
              {companyLogoUrl ? (
                <img
                  src={companyLogoUrl}
                  alt="Company Logo"
                  className="w-10 h-10 object-contain rounded bg-white p-1"
                />
              ) : (
                <div className="w-10 h-10 rounded bg-slate-800 flex items-center justify-center text-slate-500">
                  <ImageIcon className="w-5 h-5" />
                </div>
              )}

              <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer transition-colors">
                <span>Upload PNG/JPG</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </label>

              {companyLogoUrl && (
                <button
                  type="button"
                  onClick={() => setCompanyLogoUrl('')}
                  className="text-xs text-rose-400 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 active:scale-95 transition-all shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{locale === 'sw' ? 'Hifadhi Wasifu' : 'Save Business Profile'}</span>
          </button>
        </div>
      </form>

      {/* Pro License & Offline Key Activation */}
      <div className="rounded-2xl border border-amber-500/30 bg-slate-900/90 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400 font-mono">
              {locale === 'sw' ? '2. Leseni ya Pro na Namba ya Leseni' : '2. Pro License & Offline Code Activation'}
            </h2>
          </div>
          <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
            {settings.isPro ? 'PRO ACTIVE' : 'FREE TIER'}
          </span>
        </div>

        <p className="text-xs text-slate-400">
          {locale === 'sw'
            ? 'Toleo la Pro linaondoa alama za COMPYL, linaruhusu ripoti zisizo na kikomo, na kuweka nembo na taarifa rasmi za biashara yako.'
            : 'Pro removes all watermarks, unlocks unlimited compliance audits, and embeds your company letterhead & logo.'}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={licenseKeyInput}
            onChange={(e) => setLicenseKeyInput(e.target.value)}
            placeholder={locale === 'sw' ? 'Weka namba ya leseni (mf. COMPYL-PRO-174882-XXXX)' : 'Enter License Code (e.g. COMPYL-PRO-174882-XXXX)'}
            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:border-amber-500 focus:outline-none"
          />

          <button
            type="button"
            onClick={handleApplyLicenseKey}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs active:scale-95 transition-all font-display"
          >
            {locale === 'sw' ? 'Washa Leseni' : 'Activate Code'}
          </button>

          {!settings.isPro && (
            <button
              type="button"
              onClick={onOpenUpgradeModal}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 text-black font-extrabold text-xs active:scale-95 transition-all font-display"
            >
              {locale === 'sw' ? 'Pata Pro (TSh 2,000)' : 'Get Pro (TSh 2,000)'}
            </button>
          )}
        </div>

        {licenseFeedback && (
          <div className="text-xs font-mono text-emerald-400 p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-800">
            {licenseFeedback}
          </div>
        )}
      </div>

      {/* Local Storage Vault & Backup */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400 font-mono">
              {locale === 'sw' ? '3. Hifadhi ya Kifaa na Nakala za Ziada' : '3. Device Storage & Vault Backup'}
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">100% Private & On-Device</span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {locale === 'sw'
            ? 'COMPYL inahifadhi ukaguzi wote, picha za ushahidi, na saini ndani ya kifaa chako kwa usalama kamili bila kutumia seva za nje. Unaweza kupakua nakala kamili (.compyl) wakati wowote.'
            : 'COMPYL securely stores all inspection records, photos, and digital signatures directly on your device. You can download and restore complete master backups (.compyl) anytime.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Export Full Vault */}
          <button
            type="button"
            onClick={handleExportFullVault}
            className="p-4 rounded-xl border border-slate-800 bg-slate-950/80 hover:bg-slate-800 hover:border-slate-700 transition-all text-left flex items-start gap-3"
          >
            <Download className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-white">{t('exportBackup')}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {locale === 'sw' ? 'Pakua orodha zote za ukaguzi, picha na saini kama faili moja' : 'Download all inspection records, photos, and signatures as a safe bundle'}
              </div>
            </div>
          </button>

          {/* Import Full Vault */}
          <label className="p-4 rounded-xl border border-slate-800 bg-slate-950/80 hover:bg-slate-800 hover:border-slate-700 transition-all text-left flex items-start gap-3 cursor-pointer">
            <Upload className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-white">{t('importBackup')}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {locale === 'sw' ? 'Rejesha data kutoka faili ya nakala (.compyl)' : 'Restore and recover inspection records from a .compyl file'}
              </div>
            </div>
            <input
              type="file"
              accept=".compyl,.json,application/json"
              className="hidden"
              onChange={handleImportFullVault}
            />
          </label>
        </div>

        {/* Factory Reset */}
        <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
          <div className="text-xs text-rose-400">
            <strong>Danger Zone:</strong> Clear all local runs and reset schema.
          </div>
          <button
            type="button"
            onClick={handleResetFactoryDefaults}
            className="px-3 py-1.5 rounded-lg bg-rose-950/40 border border-rose-800 hover:bg-rose-900/60 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Vault</span>
          </button>
        </div>
      </div>
    </div>
  );
};
