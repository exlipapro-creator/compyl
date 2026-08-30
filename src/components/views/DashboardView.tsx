import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  Search,
  CheckCircle2,
  FileText,
  Clock,
  Download,
  Share2,
  Trash2,
  ArrowRight,
  ShieldCheck,
  HardDrive,
  Crown,
  ChevronRight,
  Wrench,
  Server,
  GraduationCap,
  Home,
  AlertTriangle,
  Play,
  FileCheck,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Run, Template, UserSettings, OperationalField } from '../../types';
import { getTranslation } from '../../lib/i18n';

interface DashboardViewProps {
  settings: UserSettings;
  onStartNewRun: (template: Template) => void;
  onResumeRun: (runId: string) => void;
  onOpenSignoff: (runId: string) => void;
  onPreviewPDF: (runId: string) => void;
  onOpenTemplates: () => void;
  onOpenUpgradeModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  onStartNewRun,
  onResumeRun,
  onOpenSignoff,
  onPreviewPDF,
  onOpenTemplates,
  onOpenUpgradeModal,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterField, setFilterField] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [newRunModalOpen, setNewRunModalOpen] = useState(false);

  // Live query for all runs
  const runs = useLiveQuery(() => db.runs.orderBy('createdAt').reverse().toArray(), []) || [];
  // Live query for available templates
  const templates = useLiveQuery(() => db.templates.toArray(), []) || [];

  // Filtered runs
  const filteredRuns = runs.filter((run) => {
    const matchesSearch =
      run.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      run.clientOrOrgName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      run.templateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      run.inspectorName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesField = filterField === 'all' || run.field === filterField;
    const matchesStatus = filterStatus === 'all' || run.status === filterStatus;

    return matchesSearch && matchesField && matchesStatus;
  });

  // Calculate statistics
  const totalRuns = runs.length;
  const completedRuns = runs.filter((r) => r.status === 'signed' || r.status === 'compiled').length;
  const activeRuns = runs.filter((r) => r.status === 'active').length;

  const handleDeleteRun = async (runId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(locale === 'sw' ? 'Je, una uhakika unataka kufuta ukaguzi huu?' : 'Are you sure you want to delete this audit run from the local vault?')) {
      await db.runs.delete(runId);
      await db.photos.where('runId').equals(runId).delete();
      await db.signatures.where('runId').equals(runId).delete();
    }
  };

  const getFieldIcon = (field: OperationalField) => {
    switch (field) {
      case 'industrial':
        return <Wrench className="w-3.5 h-3.5 text-emerald-400" />;
      case 'managed-it':
        return <Server className="w-3.5 h-3.5 text-sky-400" />;
      case 'academic':
        return <GraduationCap className="w-3.5 h-3.5 text-purple-400" />;
      case 'real-estate':
        return <Home className="w-3.5 h-3.5 text-amber-400" />;
    }
  };

  const getStatusBadge = (status: Run['status']) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <Clock className="w-3 h-3" />
            {t('statusActive')}
          </span>
        );
      case 'signed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" />
            {t('statusSigned')}
          </span>
        );
      case 'compiled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">
            <FileCheck className="w-3 h-3" />
            {t('statusCompiled')}
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Banner / Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 font-medium flex items-center justify-between">
            <span>{t('statTotalRuns')}</span>
            <FileText className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-display text-white">{totalRuns}</div>
          <div className="text-[11px] text-slate-400 font-mono">
            {activeRuns} {t('statusActive').toLowerCase()}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 font-medium flex items-center justify-between">
            <span>{t('statCompleted')}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-display text-emerald-400">{completedRuns}</div>
          <div className="text-[11px] text-slate-400 font-mono">
            Dual Sign-Off Verified
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 font-medium flex items-center justify-between">
            <span>{t('statStorageUsed')}</span>
            <HardDrive className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold font-display text-slate-200">
            IndexedDB
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            100% Client-Side Safe
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 font-medium flex items-center justify-between">
            <span>{t('statProStatus')}</span>
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold font-display text-amber-400 flex items-center gap-1.5">
            {settings.isPro ? t('proBadge') : t('freeBadge')}
          </div>
          {!settings.isPro && (
            <button
              type="button"
              onClick={onOpenUpgradeModal}
              className="text-[11px] text-amber-300 hover:text-amber-200 font-semibold underline text-left block"
            >
              Upgrade for TSh 2,000 →
            </button>
          )}
        </div>
      </div>

      {/* Action & Filter Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold font-display text-white">
            {t('vaultTitle')}
          </h1>
          <p className="text-xs text-slate-400">{t('vaultSubtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNewRunModalOpen(true)}
            className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all font-display"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{t('newRunBtn')}</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row items-center gap-2.5 bg-slate-900/60 p-2 rounded-xl border border-slate-800">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full bg-slate-950/80 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={filterField}
            onChange={(e) => setFilterField(e.target.value)}
            className="bg-slate-950/80 border border-slate-700/80 rounded-lg px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">{t('allFields')}</option>
            <option value="industrial">{t('field_industrial')}</option>
            <option value="managed-it">{t('field_it')}</option>
            <option value="academic">{t('field_academic')}</option>
            <option value="real-estate">{t('field_realestate')}</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950/80 border border-slate-700/80 rounded-lg px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">{t('statusAll')}</option>
            <option value="active">{t('statusActive')}</option>
            <option value="signed">{t('statusSigned')}</option>
            <option value="compiled">{t('statusCompiled')}</option>
          </select>
        </div>
      </div>

      {/* Bento Grid / Runs List */}
      {filteredRuns.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl border-2 border-dashed border-slate-800 bg-slate-900/30 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <FileText className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-200">{t('emptyRunsTitle')}</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {t('emptyRunsSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewRunModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            {t('newRunBtn')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRuns.map((run) => {
            const completedStepCount = run.steps.filter((s) => s.value !== undefined && s.value !== null && s.value !== '').length;
            const progressPercent = Math.round((completedStepCount / (run.steps.length || 1)) * 100);

            return (
              <div
                key={run.id}
                onClick={() => onResumeRun(run.id)}
                className="group relative rounded-xl border border-slate-800 bg-slate-900/80 hover:bg-slate-800/90 hover:border-slate-700 transition-all p-4 flex flex-col justify-between space-y-4 cursor-pointer shadow-sm hover:shadow-md"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                      {getFieldIcon(run.field)}
                      <span className="capitalize">{run.field.replace('-', ' ')}</span>
                    </div>
                    {getStatusBadge(run.status)}
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors line-clamp-1 font-display">
                      {run.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                      {run.clientOrOrgName || run.facilityOrLocation || run.templateName}
                    </p>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>{progressPercent}% Complete ({completedStepCount}/{run.steps.length} steps)</span>
                      <span>{run.photos.length} photos</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Footer & Action Buttons */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="text-[10px] text-slate-400 font-mono">
                    {new Date(run.createdAt).toLocaleDateString()}
                  </div>

                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {run.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => onResumeRun(run.id)}
                        className="px-2.5 py-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 text-xs font-semibold flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-emerald-400" />
                        Execute
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPreviewPDF(run.id)}
                        className="px-2.5 py-1 rounded bg-sky-600/20 text-sky-400 hover:bg-sky-600/30 text-xs font-semibold flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" />
                        PDF Binder
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => handleDeleteRun(run.id, e)}
                      className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                      title="Delete run"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Run Modal Picker */}
      {newRunModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white font-display">
                  {locale === 'sw' ? 'Chagua Kiolezo cha Ukaguzi' : 'Select SOP Checklist Template'}
                </h3>
                <p className="text-xs text-slate-400">
                  {locale === 'sw'
                    ? 'Chagua kiolezo cha sekta yako ili kuanzisha ukaguzi mpya'
                    : 'Choose a pre-loaded regulatory template or custom SOP checklist'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewRunModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {templates.map((tpl) => {
                const isCurrentField = tpl.field === settings.selectedField;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => {
                      onStartNewRun(tpl);
                      setNewRunModalOpen(false);
                    }}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      isCurrentField
                        ? 'border-emerald-500/50 bg-emerald-950/20 hover:bg-emerald-950/40'
                        : 'border-slate-800 bg-slate-950/60 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        {getFieldIcon(tpl.field)}
                        <span className="text-[11px] uppercase font-mono tracking-wider text-slate-400">
                          {tpl.category || tpl.field}
                        </span>
                        {tpl.isDefault && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                            OFFICIAL
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-white">
                        {locale === 'sw' ? tpl.nameSw || tpl.name : tpl.name}
                      </h4>
                      <p className="text-xs text-slate-400 line-clamp-2">
                        {locale === 'sw' ? tpl.descriptionSw || tpl.description : tpl.description}
                      </p>
                      <div className="text-[11px] text-emerald-400/90 font-mono pt-1">
                        {tpl.steps.length} Steps • Signatories: {tpl.primaryRoleTitle} & {tpl.secondaryRoleTitle}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shrink-0"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
