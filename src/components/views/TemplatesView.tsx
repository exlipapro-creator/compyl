import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  FileCode,
  Download,
  Upload,
  Copy,
  Trash2,
  Edit,
  ArrowRight,
  Shield,
  Layers,
  Wrench,
  Server,
  GraduationCap,
  Home,
  CheckCircle2,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Template, UserSettings, OperationalField } from '../../types';
import { getTranslation } from '../../lib/i18n';

interface TemplatesViewProps {
  settings: UserSettings;
  onStartRunFromTemplate: (template: Template) => void;
  onCreateNewTemplate: () => void;
  onEditTemplate: (template: Template) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  settings,
  onStartRunFromTemplate,
  onCreateNewTemplate,
  onEditTemplate,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [selectedFieldFilter, setSelectedFieldFilter] = useState<string>('all');

  const templates = useLiveQuery(() => db.templates.toArray(), []) || [];

  const filteredTemplates = templates.filter((tpl) => {
    return selectedFieldFilter === 'all' || tpl.field === selectedFieldFilter;
  });

  const handleExportTemplate = (tpl: Template, e: React.MouseEvent) => {
    e.stopPropagation();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(tpl, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `compyl-template-${tpl.id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportTemplateJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const imported = JSON.parse(text) as Template;
      if (!imported.name || !Array.isArray(imported.steps)) {
        throw new Error('Invalid template schema');
      }
      imported.id = `tpl-custom-${Date.now()}`;
      imported.isDefault = false;
      imported.createdAt = Date.now();
      await db.templates.add(imported);
      alert(locale === 'sw' ? 'Kiolezo kimeingizwa kikamilifu!' : 'Template JSON imported successfully!');
    } catch (err) {
      console.error('Failed to import template JSON:', err);
      alert(locale === 'sw' ? 'Hitilafu ya kiolezo cha JSON' : 'Failed to parse valid template JSON schema');
    }
  };

  const handleDeleteTemplate = async (templateId: string, isDefault: boolean | undefined, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDefault) {
      alert(locale === 'sw' ? 'Huwezi kufuta kiolezo cha msingi cha mfumo' : 'Cannot delete system default template');
      return;
    }
    if (confirm(locale === 'sw' ? 'Futa kiolezo hiki?' : 'Delete this custom template?')) {
      await db.templates.delete(templateId);
    }
  };

  const getFieldIcon = (field: OperationalField) => {
    switch (field) {
      case 'industrial':
        return <Wrench className="w-4 h-4 text-emerald-400" />;
      case 'managed-it':
        return <Server className="w-4 h-4 text-sky-400" />;
      case 'academic':
        return <GraduationCap className="w-4 h-4 text-purple-400" />;
      case 'real-estate':
        return <Home className="w-4 h-4 text-amber-400" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold font-display text-white">
            {locale === 'sw' ? 'Maktaba ya Violezo vya SOP' : 'SOP Template Library & Builder'}
          </h1>
          <p className="text-xs text-slate-400">
            {locale === 'sw'
              ? 'Violezo vya viwango vya serikali (OSHA, TMDA) na orodha zilizobinafsishwa'
              : 'Deterministic regulatory inspection checklists and custom SOP builders'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Import JSON */}
          <label className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>{locale === 'sw' ? 'Ingiza .json' : 'Import JSON'}</span>
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportTemplateJSON}
            />
          </label>

          {/* Create Custom */}
          <button
            type="button"
            onClick={onCreateNewTemplate}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all font-display"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{locale === 'sw' ? '+ Unda Kiolezo Kipya' : '+ New Template'}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'all', label: locale === 'sw' ? 'Sekta Zote' : 'All Fields' },
          { id: 'industrial', label: locale === 'sw' ? 'Viwanda & Karakana' : 'Industrial & Workshop' },
          { id: 'managed-it', label: locale === 'sw' ? 'Teknolojia (IT)' : 'Managed IT & MSP' },
          { id: 'academic', label: locale === 'sw' ? 'Taaluma & Utafiti' : 'Academic & Labs' },
          { id: 'real-estate', label: locale === 'sw' ? 'Majengo & Binafsi' : 'Real Estate & Fleet' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSelectedFieldFilter(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedFieldFilter === tab.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-900/80 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTemplates.map((tpl) => (
          <div
            key={tpl.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all shadow-sm"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                  {getFieldIcon(tpl.field)}
                  <span className="uppercase">{tpl.category || tpl.field}</span>
                  <span>•</span>
                  <span>v{tpl.version}</span>
                </div>

                {tpl.isDefault ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    OFFICIAL SOP
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30">
                    CUSTOM
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base font-bold text-white font-display">
                  {locale === 'sw' ? tpl.nameSw || tpl.name : tpl.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {locale === 'sw' ? tpl.descriptionSw || tpl.description : tpl.description}
                </p>
              </div>

              {/* Steps List Preview */}
              <div className="bg-slate-950/70 rounded-xl p-3 border border-slate-800/80 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>{tpl.steps.length} SOP Verification Steps</span>
                  <span className="font-mono text-emerald-400">Deterministic</span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {tpl.steps.map((step, idx) => (
                    <div
                      key={step.id || idx}
                      className="text-xs text-slate-300 flex items-start gap-2"
                    >
                      <span className="text-slate-400 font-mono text-[11px]">{idx + 1}.</span>
                      <span className="flex-1 truncate">{step.label}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 uppercase font-mono">
                        {step.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Signatories Info */}
              <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-1">
                <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  Dual Signatories: <strong className="text-slate-300">{tpl.primaryRoleTitle}</strong> & <strong className="text-slate-300">{tpl.secondaryRoleTitle}</strong>
                </span>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => handleExportTemplate(tpl, e)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                  title="Export template JSON"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>

                {!tpl.isDefault && (
                  <button
                    type="button"
                    onClick={() => onEditTemplate(tpl)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                    title="Edit custom template"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                )}

                {!tpl.isDefault && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteTemplate(tpl.id, tpl.isDefault, e)}
                    className="p-2 rounded-lg bg-rose-950/30 hover:bg-rose-950/60 text-rose-400 transition-colors"
                    title="Delete template"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onStartRunFromTemplate(tpl)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <span>{locale === 'sw' ? 'Anzisha Ukaguzi' : 'Start Audit Run'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
