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
  Menu,
  X,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const locale = settings.locale || 'en';

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const fieldIcons: Record<OperationalField, React.ReactNode> = {
    industrial: <Wrench className="w-3.5 h-3.5 text-emerald-400" />,
    'managed-it': <Server className="w-3.5 h-3.5 text-sky-400" />,
    academic: <GraduationCap className="w-3.5 h-3.5 text-purple-400" />,
    'real-estate': <Home className="w-3.5 h-3.5 text-amber-400" />,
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
      try {
        const isPersisted = await navigator.storage.persist();
        onUpdateSettings({ storagePersisted: isPersisted });
        if (isPersisted) {
          alert(
            locale === 'sw'
              ? 'Hifadhi ya data imelindwa kwenye kivinjari chako! Data haitafutwa.'
              : 'Persistent storage locked! Your audit vault is protected against browser cache eviction.'
          );
        }
      } catch (err) {
        console.error('Storage persist request notice:', err);
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#0b130e]/95 backdrop-blur-md">
      {/* Top Banner / System Bar */}
      <div className="border-b border-slate-800/60 bg-black/40 px-3 sm:px-6 py-1 text-[11px] text-slate-400 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3 truncate">
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-mono text-[10px] sm:text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="truncate">{t('offlineStatus')}</span>
          </span>
          <span className="hidden md:inline-block text-slate-700">•</span>
          <span className="hidden md:flex items-center gap-1 text-slate-400 font-mono text-[10px]">
            <HardDrive className="w-3 h-3 text-slate-500" />
            {locale === 'sw' ? 'Imehifadhiwa kwenye kifaa hiki' : 'Saved on this device'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Subtle Ghost Persistence Button */}
          <button
            type="button"
            onClick={handleRequestStoragePersistence}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border transition-colors ${
              settings.storagePersisted
                ? 'text-emerald-300 bg-emerald-950/40 border-emerald-800/50'
                : 'text-slate-400 hover:text-slate-200 bg-slate-900/60 hover:bg-slate-800 border-slate-800'
            }`}
            title="Request persistent browser storage"
          >
            <Lock className="w-2.5 h-2.5 text-emerald-400" />
            <span className="hidden xs:inline">
              {settings.storagePersisted ? t('storagePersisted') : t('persistAction')}
            </span>
          </button>

          {/* Bilingual Switcher */}
          <button
            type="button"
            onClick={handleToggleLocale}
            className="flex items-center gap-1 text-slate-300 hover:text-white px-2 py-0.5 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors font-mono text-[10px] font-bold"
            title="Toggle English / Kiswahili"
          >
            <Globe2 className="w-2.5 h-2.5 text-emerald-400" />
            <span>{locale.toUpperCase()}</span>
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
        {/* Brand & Field Preset */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2 text-left group"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-black font-display shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              C
            </div>
            <div>
              <div className="text-sm sm:text-base font-extrabold tracking-tight font-display text-white flex items-center gap-1.5">
                COMPYL
                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  v1.0
                </span>
              </div>
            </div>
          </button>

          {/* Field Preset Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setFieldDropdownOpen(!fieldDropdownOpen)}
              className="flex items-center gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/70 hover:border-emerald-500/50 text-[11px] sm:text-xs font-medium text-slate-200 transition-colors"
            >
              {fieldIcons[settings.selectedField]}
              <span className="max-w-[80px] sm:max-w-[120px] md:max-w-none truncate">
                {fieldLabels[settings.selectedField]}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {fieldDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-56 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-1.5 z-50">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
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
                      className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-left transition-colors ${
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

        {/* Desktop Navigation Tabs */}
        <nav className="hidden sm:flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'dashboard'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t('navDashboard')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('templates')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'templates' || currentView === 'template-builder'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{t('navTemplates')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'settings'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{t('navSettings')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('admin-vault')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              currentView === 'admin-vault'
                ? 'bg-purple-600 text-white'
                : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
            }`}
            title="Super-Admin Compliance Vault"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden md:inline">{t('navAdmin')}</span>
          </button>

          {/* Pro Upgrade / Badge Button */}
          {settings.isPro ? (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-bold font-mono">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('proBadge')}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenUpgradeModal}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-extrabold text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('navPro')}</span>
            </button>
          )}
        </nav>

        {/* Mobile Navigation Trigger */}
        <div className="flex sm:hidden items-center gap-1.5">
          {!settings.isPro && (
            <button
              type="button"
              onClick={onOpenUpgradeModal}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 text-black font-extrabold text-[11px]"
            >
              <Sparkles className="w-3 h-3" />
              <span>PRO</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-800 bg-[#0c140e] px-4 py-3 space-y-1.5 shadow-2xl">
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
              currentView === 'dashboard'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800/80'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{t('navDashboard')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('templates');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
              currentView === 'templates' || currentView === 'template-builder'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800/80'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>{t('navTemplates')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
              currentView === 'settings'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800/80'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>{t('navSettings')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('admin-vault');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
              currentView === 'admin-vault'
                ? 'bg-purple-600 text-white'
                : 'text-purple-300 hover:bg-slate-800/80'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <span>{t('navAdmin')}</span>
          </button>

          {settings.isPro && (
            <div className="pt-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>COMPYL PRO LICENSED</span>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
