import React, { useState } from 'react';
import {
  ShieldCheck,
  Globe2,
  HardDrive,
  Sparkles,
  Layers,
  FileText,
  Settings,
  Crown,
  Lock,
  ChevronDown,
  Wrench,
  Server,
  GraduationCap,
  Home,
  CheckCircle2,
} from 'lucide-react';
import { OperationalField, UserSettings, ViewScreen } from '../../types';
import { getTranslation, Locale } from '../../lib/i18n';

interface HeaderProps {
  currentView: ViewScreen;
  onNavigate: (view: ViewScreen) => void;
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  onOpenUpgradeModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  settings,
  onUpdateSettings,
  onOpenUpgradeModal,
}) => {
  const [fieldDropdownOpen, setFieldDropdownOpen] = useState(false);
  const locale = settings.locale || 'en';

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const fieldIcons: Record<OperationalField, React.ReactNode> = {
    industrial: <Wrench className="w-4 h-4 text-emerald-400" />,
    'managed-it': <Server className="w-4 h-4 text-sky-400" />,
    academic: <GraduationCap className="w-4 h-4 text-purple-400" />,
    'real-estate': <Home className="w-4 h-4 text-amber-400" />,
  };

  const fieldLabels: Record<OperationalField, string> = {
    industrial: t('field_industrial'),
    'managed-it': t('field_it'),
    academic: t('field_academic'),
    'real-estate': t('field_realestate'),
  };

  const handleToggleLocale = () => {
    const nextLocale: Locale = locale === 'en' ? 'sw' : 'en';
    onUpdateSettings({ locale: nextLocale });
  };

  const handleRequestStoragePersistence = async () => {
    if ('storage' in navigator && 'persist' in navigator.storage) {
      const isPersisted = await navigator.storage.persist();
      onUpdateSettings({ storagePersisted: isPersisted });
      if (isPersisted) {
        alert(
          locale === 'sw'
            ? 'Hifadhi ya data imelindwa kwenye kivinjari chako! Data haitafutwa.'
            : 'Persistent storage granted! Your audit vault is locked against browser cache eviction.'
        );
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-950/40 bg-[#0c140d]/95 backdrop-blur-md">
      {/* Top Banner / System Bar */}
      <div className="border-b border-slate-800/40 bg-black/40 px-3 py-1 text-[11px] text-slate-400 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-emerald-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {t('offlineStatus')}
          </span>
          <span className="hidden sm:inline-block text-slate-600">•</span>
          <span className="hidden sm:flex items-center gap-1 text-slate-400">
            <HardDrive className="w-3 h-3 text-slate-400" />
            IndexedDB Dexie Engine
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Storage Persist Trigger */}
          <button
            type="button"
            onClick={handleRequestStoragePersistence}
            className={`flex items-center gap-1 px-2 py-0.5 rounded transition-all ${
              settings.storagePersisted
                ? 'text-emerald-400 bg-emerald-950/60 border border-emerald-800/50'
                : 'text-amber-400 bg-amber-950/40 hover:bg-amber-900/50'
            }`}
            title="Click to request persistent storage"
          >
            <Lock className="w-2.5 h-2.5" />
            <span>{settings.storagePersisted ? t('storagePersisted') : t('persistAction')}</span>
          </button>

          {/* Bilingual Switcher */}
          <button
            type="button"
            onClick={handleToggleLocale}
            className="flex items-center gap-1 text-slate-300 hover:text-white px-2 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 transition-colors font-semibold"
          >
            <Globe2 className="w-3 h-3 text-emerald-400" />
            <span>{locale.toUpperCase()}</span>
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
        {/* Brand & Field Preset */}
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2 text-left group"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-black font-display shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              C
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight font-display text-white flex items-center gap-1.5">
                COMPYL
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  v1.0
                </span>
              </div>
              <div className="text-[10px] text-slate-400 hidden sm:block">
                {t('appTagline')}
              </div>
            </div>
          </button>

          {/* Field Preset Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setFieldDropdownOpen(!fieldDropdownOpen)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 hover:border-emerald-500/50 text-xs font-medium text-slate-200 transition-colors"
            >
              {fieldIcons[settings.selectedField]}
              <span className="max-w-[110px] sm:max-w-none truncate">
                {fieldLabels[settings.selectedField]}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {fieldDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-64 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-1.5 z-50">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {t('field')} Preset
                </div>
                {(['industrial', 'managed-it', 'academic', 'real-estate'] as OperationalField[]).map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        onUpdateSettings({ selectedField: f });
                        setFieldDropdownOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-left transition-colors ${
                        settings.selectedField === f
                          ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {fieldIcons[f]}
                      <div className="flex-1 truncate">{fieldLabels[f]}</div>
                      {settings.selectedField === f && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* View Screen Navigation Tabs */}
        <nav className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'dashboard'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('navDashboard')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('templates')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'templates' || currentView === 'template-builder'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('navTemplates')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'settings'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('navSettings')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('admin-vault')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'admin-vault'
                ? 'bg-purple-600 text-white'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
            title="Super-Admin Compliance Vault"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden lg:inline">{t('navAdmin')}</span>
          </button>

          {/* Pro Upgrade / Badge Button */}
          {settings.isPro ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold font-mono">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{t('proBadge')}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenUpgradeModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-bold text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('navPro')}</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
