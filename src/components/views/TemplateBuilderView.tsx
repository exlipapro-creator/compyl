import React, { useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  HelpCircle,
  Wrench,
  Server,
  GraduationCap,
  Home,
  Layers,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Template, OperationalField, StepType, UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';

interface TemplateBuilderViewProps {
  settings: UserSettings;
  editingTemplate?: Template | null;
  onBack: () => void;
  onSaved: (template: Template) => void;
}

export const TemplateBuilderView: React.FC<TemplateBuilderViewProps> = ({
  settings,
  editingTemplate,
  onBack,
  onSaved,
}) => {
  const locale = settings.locale || 'en';

  const [field, setField] = useState<OperationalField>(
    editingTemplate?.field || settings.selectedField || 'industrial'
  );
  const [name, setName] = useState(editingTemplate?.name || '');
  const [nameSw, setNameSw] = useState(editingTemplate?.nameSw || '');
  const [description, setDescription] = useState(editingTemplate?.description || '');
  const [descriptionSw, setDescriptionSw] = useState(editingTemplate?.descriptionSw || '');
  const [category, setCategory] = useState(editingTemplate?.category || 'Standard Compliance');
  const [version, setVersion] = useState(editingTemplate?.version || '1.0.0');

  const [primaryRoleTitle, setPrimaryRoleTitle] = useState(
    editingTemplate?.primaryRoleTitle || 'Lead Auditor / Inspector'
  );
  const [primaryRoleTitleSw, setPrimaryRoleTitleSw] = useState(
    editingTemplate?.primaryRoleTitleSw || 'Mkaguzi Kiongozi'
  );
  const [secondaryRoleTitle, setSecondaryRoleTitle] = useState(
    editingTemplate?.secondaryRoleTitle || 'Client / Facility Witness'
  );
  const [secondaryRoleTitleSw, setSecondaryRoleTitleSw] = useState(
    editingTemplate?.secondaryRoleTitleSw || 'Shahidi / Mteja'
  );

  const [steps, setSteps] = useState<
    {
      id: string;
      label: string;
      labelSw?: string;
      type: StepType;
      required?: boolean;
      unit?: string;
      expectedMin?: number;
      expectedMax?: number;
    }[]
  >(
    editingTemplate?.steps || [
      { id: `step-${Date.now()}-1`, label: 'Primary Safety & Operating Condition Verification', type: 'pass-fail', required: true },
      { id: `step-${Date.now()}-2`, label: 'Operating Pressure / Metric Sensor Reading', type: 'numeric', unit: 'PSI', expectedMin: 50, expectedMax: 150, required: true },
      { id: `step-${Date.now()}-3`, label: 'Equipment Photographic Evidence Log', type: 'photo', required: true },
      { id: `step-${Date.now()}-4`, label: 'Inspector Maintenance Directives & Recommendations', type: 'text', required: false },
    ]
  );

  const handleAddStep = () => {
    const newStep = {
      id: `step-${Date.now()}-${steps.length + 1}`,
      label: `New Verification Step ${steps.length + 1}`,
      type: 'pass-fail' as StepType,
      required: true,
    };
    setSteps([...steps, newStep]);
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length <= 1) {
      alert(locale === 'sw' ? 'Kiolezo lazima kiwe na walau hatua 1' : 'Template must have at least 1 step');
      return;
    }
    setSteps(steps.filter((_, i) => i !== index));
  };

  const handleUpdateStep = (index: number, updates: Partial<(typeof steps)[0]>) => {
    const next = [...steps];
    next[index] = { ...next[index], ...updates };
    setSteps(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert(locale === 'sw' ? 'Tafadhali weka jina la kiolezo' : 'Please enter template name');
      return;
    }

    const templateData: Template = {
      id: editingTemplate?.id || `tpl-custom-${Date.now()}`,
      field,
      name: name.trim(),
      nameSw: nameSw.trim() || name.trim(),
      description: description.trim(),
      descriptionSw: descriptionSw.trim() || description.trim(),
      category: category.trim() || 'Custom SOP',
      version: version.trim() || '1.0.0',
      primaryRoleTitle: primaryRoleTitle.trim(),
      primaryRoleTitleSw: primaryRoleTitleSw.trim() || primaryRoleTitle.trim(),
      secondaryRoleTitle: secondaryRoleTitle.trim(),
      secondaryRoleTitleSw: secondaryRoleTitleSw.trim() || secondaryRoleTitle.trim(),
      steps: steps.map((s) => ({
        id: s.id,
        label: s.label.trim(),
        labelSw: s.labelSw?.trim(),
        type: s.type,
        required: s.required,
        unit: s.unit?.trim(),
        expectedMin: s.expectedMin,
        expectedMax: s.expectedMax,
      })),
      isDefault: false,
      createdAt: editingTemplate?.createdAt || Date.now(),
    };

    if (editingTemplate) {
      await db.templates.put(templateData);
    } else {
      await db.templates.add(templateData);
    }

    onSaved(templateData);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{locale === 'sw' ? 'Rudi kwenye Violezo' : 'Back to Templates'}</span>
        </button>

        <h1 className="text-lg font-bold font-display text-white">
          {editingTemplate
            ? locale === 'sw'
              ? 'Hariri Kiolezo cha SOP'
              : 'Edit Custom SOP Template'
            : locale === 'sw'
            ? 'Unda Kiolezo Kipya cha SOP'
            : 'Create Custom SOP Template'}
        </h1>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Template General Metadata */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 font-mono">
            1. Template Specifications & Field
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Operational Field Preset
              </label>
              <select
                value={field}
                onChange={(e) => setField(e.target.value as OperationalField)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="industrial">Industrial, Garages & Manufacturing</option>
                <option value="managed-it">Managed IT, Software & MSP</option>
                <option value="academic">Academic, Students & Research</option>
                <option value="real-estate">Personal, Real Estate & Fleet</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Category Label
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Safety Compliance, Equipment Maintenance"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                SOP Checklist Title (English) *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Weekly Workshop Lift Safety & Compressor Inspection"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                SOP Checklist Title (Swahili Optional)
              </label>
              <input
                type="text"
                value={nameSw}
                onChange={(e) => setNameSw(e.target.value)}
                placeholder="mf. Ukaguzi wa Kila Wiki wa Lifti na Mashine za Hewa"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Description & Regulatory Scope
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Details of the operational check..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Dual Signatory Roles Configuration */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 font-mono">
            2. Dual Signatory Authorization Roles
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Primary Signer Role Title (e.g. Workshop Supervisor, Tenant)
              </label>
              <input
                type="text"
                required
                value={primaryRoleTitle}
                onChange={(e) => setPrimaryRoleTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Secondary Signer Role Title (e.g. HSE Inspector, Landlord)
              </label>
              <input
                type="text"
                required
                value={secondaryRoleTitle}
                onChange={(e) => setSecondaryRoleTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Checklist Steps */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 font-mono">
              3. Verification Checklist Steps ({steps.length})
            </h2>

            <button
              type="button"
              onClick={handleAddStep}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Step
            </button>
          </div>

          <div className="space-y-3">
            {steps.map((step, idx) => (
              <div
                key={step.id}
                className="p-4 rounded-xl border border-slate-800 bg-slate-950/90 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 font-mono text-xs flex items-center justify-center font-bold">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-300">
                      Step #{idx + 1} Configuration
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveStep(idx)}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Checklist Item Label / Directive
                    </label>
                    <input
                      type="text"
                      required
                      value={step.label}
                      onChange={(e) => handleUpdateStep(idx, { label: e.target.value })}
                      placeholder="e.g. Hydraulic lift locks engaged"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Evaluation Type
                    </label>
                    <select
                      value={step.type}
                      onChange={(e) =>
                        handleUpdateStep(idx, { type: e.target.value as StepType })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="pass-fail">Pass / Fail Toggle</option>
                      <option value="numeric">Numeric Reading with Units</option>
                      <option value="photo">Photo Evidence</option>
                      <option value="text">Notes / Observation Text</option>
                    </select>
                  </div>

                  {step.type === 'numeric' && (
                    <>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Unit of Measure</label>
                        <input
                          type="text"
                          value={step.unit || ''}
                          onChange={(e) => handleUpdateStep(idx, { unit: e.target.value })}
                          placeholder="e.g. PSI, °C, VDC, %"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Min Threshold</label>
                        <input
                          type="number"
                          value={step.expectedMin ?? ''}
                          onChange={(e) =>
                            handleUpdateStep(idx, {
                              expectedMin: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                          placeholder="e.g. 90"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Max Threshold</label>
                        <input
                          type="number"
                          value={step.expectedMax ?? ''}
                          onChange={(e) =>
                            handleUpdateStep(idx, {
                              expectedMax: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                          placeholder="e.g. 145"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
          >
            {locale === 'sw' ? 'Ghairi' : 'Cancel'}
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all font-display"
          >
            <Save className="w-4 h-4" />
            <span>{locale === 'sw' ? 'Hifadhi Kiolezo' : 'Save SOP Template'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
