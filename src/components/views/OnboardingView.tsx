import React from 'react';
import {
  Wrench,
  Server,
  GraduationCap,
  Home,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Zap,
  Globe2,
  Layers,
} from 'lucide-react';
import { OperationalField, UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';

interface OnboardingViewProps {
  settings: UserSettings;
  onSelectField: (field: OperationalField) => void;
  onCompleteOnboarding: () => void;
  onToggleLocale: () => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  settings,
  onSelectField,
  onCompleteOnboarding,
  onToggleLocale,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const fields: {
    id: OperationalField;
    title: string;
    description: string;
    outputBadge: string;
    icon: React.ReactNode;
    color: string;
    accentBg: string;
    borderActive: string;
  }[] = [
    {
      id: 'industrial',
      title: t('field_industrial'),
      description: t('field_industrial_desc'),
      outputBadge: t('field_industrial_output'),
      icon: <Wrench className="w-6 h-6 text-emerald-400" />,
      color: 'text-emerald-400',
      accentBg: 'bg-emerald-950/40',
      borderActive: 'border-emerald-500 ring-2 ring-emerald-500/30',
    },
    {
      id: 'managed-it',
      title: t('field_it'),
      description: t('field_it_desc'),
      outputBadge: t('field_it_output'),
      icon: <Server className="w-6 h-6 text-sky-400" />,
      color: 'text-sky-400',
      accentBg: 'bg-sky-950/40',
      borderActive: 'border-sky-500 ring-2 ring-sky-500/30',
    },
    {
      id: 'academic',
      title: t('field_academic'),
      description: t('field_academic_desc'),
      outputBadge: t('field_academic_output'),
      icon: <GraduationCap className="w-6 h-6 text-purple-400" />,
      color: 'text-purple-400',
      accentBg: 'bg-purple-950/40',
      borderActive: 'border-purple-500 ring-2 ring-purple-500/30',
    },
    {
      id: 'real-estate',
      title: t('field_realestate'),
      description: t('field_realestate_desc'),
      outputBadge: t('field_realestate_output'),
      icon: <Home className="w-6 h-6 text-amber-400" />,
      color: 'text-amber-400',
      accentBg: 'bg-amber-950/40',
      borderActive: 'border-amber-500 ring-2 ring-amber-500/30',
    },
  ];

  return (
    <div className="min-h-screen bg-[#090f0a] text-slate-100 flex flex-col justify-between p-4 sm:p-8">
      {/* Top Bar */}
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center font-bold text-black font-display text-lg">
            C
          </div>
          <span className="font-display font-extrabold text-xl tracking-tight text-white">
            COMPYL
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleLocale}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>{locale === 'en' ? 'SWAHILI (SW)' : 'ENGLISH (EN)'}</span>
        </button>
      </div>

      {/* Main Selection Area */}
      <div className="max-w-4xl mx-auto w-full my-auto py-8 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold font-mono">
            <Zap className="w-3.5 h-3.5" />
            {t('appTagline')}
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-white">
            {t('onboardingTitle')}
          </h1>
          <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
            {t('onboardingSubtitle')}
          </p>
        </div>

        {/* 2x2 Field Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.map((f) => {
            const isSelected = settings.selectedField === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectField(f.id)}
                className={`group relative text-left p-5 rounded-2xl border bg-slate-900/80 hover:bg-slate-800/90 transition-all cursor-pointer flex flex-col justify-between min-h-[160px] ${
                  isSelected
                    ? f.borderActive
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl ${f.accentBg}`}>{f.icon}</div>
                    {isSelected ? (
                      <div className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selected
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-slate-700 group-hover:border-slate-500" />
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-white font-display flex items-center gap-2">
                      {f.title}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1">
                      {f.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Target Output:</span>
                  <span className={`font-semibold font-mono ${f.color}`}>
                    {f.outputBadge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Action Button */}
        <div className="flex flex-col items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onCompleteOnboarding}
            className="w-full sm:w-auto min-w-[260px] min-h-[52px] px-8 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-xl shadow-emerald-500/20 active:scale-98 transition-all cursor-pointer font-display"
          >
            <span>{t('continueToDashboard')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              100% Offline (IndexedDB)
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              Pre-Loaded Regulatory SOPs
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-400 py-2 font-mono">
        COMPYL v1.0.0 • Client-Side PDF Compilation Engine
      </div>
    </div>
  );
};
