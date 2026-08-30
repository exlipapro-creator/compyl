import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertTriangle,
  Camera,
  ShieldCheck,
  FileCheck,
  ChevronRight,
  Info,
  Calendar,
  Building,
  MapPin,
  User,
  Plus,
  Sparkles,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Run, Step, PhotoEvidence, UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';
import { PassFailToggle } from '../ui/Toggle';
import { PhotoCapture } from '../ui/PhotoCapture';

interface RunWorkspaceViewProps {
  runId: string;
  settings: UserSettings;
  onBack: () => void;
  onProceedToSignoff: (runId: string) => void;
  onPreviewPDF: (runId: string) => void;
}

export const RunWorkspaceView: React.FC<RunWorkspaceViewProps> = ({
  runId,
  settings,
  onBack,
  onProceedToSignoff,
  onPreviewPDF,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [run, setRun] = useState<Run | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);

  // Load run from Dexie
  useEffect(() => {
    async function load() {
      const data = await db.runs.get(runId);
      if (data) {
        setRun(data);
      }
      setLoading(false);
    }
    load();
  }, [runId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-slate-400 font-mono">Loading audit workspace...</div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-200">Audit run record not found</h2>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const handleUpdateRunMetadata = async (updates: Partial<Run>) => {
    const updatedRun = { ...run, ...updates };
    setRun(updatedRun);
    await db.runs.update(run.id, updates);
  };

  const handleUpdateStep = async (stepIndex: number, updates: Partial<Step>) => {
    const nextSteps = [...run.steps];
    const currentStep = nextSteps[stepIndex];
    nextSteps[stepIndex] = { ...currentStep, ...updates };

    // Auto compute status
    if (updates.value !== undefined) {
      if (currentStep.type === 'pass-fail') {
        nextSteps[stepIndex].status = updates.value === true ? 'pass' : 'fail';
      } else if (currentStep.type === 'numeric') {
        const numVal = Number(updates.value);
        const inRange =
          !isNaN(numVal) &&
          (currentStep.expectedMin === undefined || numVal >= currentStep.expectedMin) &&
          (currentStep.expectedMax === undefined || numVal <= currentStep.expectedMax);
        nextSteps[stepIndex].status = inRange ? 'pass' : 'fail';
      } else if (updates.value) {
        nextSteps[stepIndex].status = 'pass';
      }
    }

    const updatedRun = { ...run, steps: nextSteps };
    setRun(updatedRun);
    await db.runs.update(run.id, { steps: nextSteps });
  };

  const handleAddPhoto = async (
    stepIndex: number,
    photoData: {
      dataUrl: string;
      sizeKB: number;
      width: number;
      height: number;
      originalName: string;
    }
  ) => {
    const newPhoto: PhotoEvidence = {
      id: `photo-${Date.now()}`,
      runId: run.id,
      stepId: run.steps[stepIndex]?.id,
      dataUrl: photoData.dataUrl,
      originalName: photoData.originalName,
      compressedSizeKB: photoData.sizeKB,
      width: photoData.width,
      height: photoData.height,
      takenAt: Date.now(),
      caption: run.steps[stepIndex]?.label,
    };

    const nextPhotos = [...run.photos, newPhoto];
    const nextSteps = [...run.steps];
    nextSteps[stepIndex] = {
      ...nextSteps[stepIndex],
      photoId: newPhoto.id,
      photoDataUrl: newPhoto.dataUrl,
      value: 'photo-attached',
      status: 'pass',
    };

    const updatedRun = { ...run, photos: nextPhotos, steps: nextSteps };
    setRun(updatedRun);
    await db.photos.add(newPhoto);
    await db.runs.update(run.id, { photos: nextPhotos, steps: nextSteps });
  };

  const handleRemovePhoto = async (stepIndex: number) => {
    const step = run.steps[stepIndex];
    if (!step?.photoId) return;

    const photoIdToRemove = step.photoId;
    const nextPhotos = run.photos.filter((p) => p.id !== photoIdToRemove);
    const nextSteps = [...run.steps];
    nextSteps[stepIndex] = {
      ...nextSteps[stepIndex],
      photoId: undefined,
      photoDataUrl: undefined,
      value: undefined,
      status: 'pending',
    };

    const updatedRun = { ...run, photos: nextPhotos, steps: nextSteps };
    setRun(updatedRun);
    await db.photos.delete(photoIdToRemove);
    await db.runs.update(run.id, { photos: nextPhotos, steps: nextSteps });
  };

  const completedSteps = run.steps.filter(
    (s) => s.value !== undefined && s.value !== null && s.value !== ''
  ).length;
  const progressPercent = Math.round((completedSteps / (run.steps.length || 1)) * 100);
  const allRequiredAnswered = run.steps.every(
    (s) => !s.required || (s.value !== undefined && s.value !== null && s.value !== '')
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6 pb-24 sm:pb-12">
      {/* Top Breadcrumb & Status */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{locale === 'sw' ? 'Rudi Kwenye Dashibodi' : 'Vault Dashboard'}</span>
        </button>

        <div className="flex items-center gap-2">
          {run.status === 'signed' || run.status === 'compiled' ? (
            <button
              type="button"
              onClick={() => onPreviewPDF(run.id)}
              className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5"
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>{t('compile')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onProceedToSignoff(run.id)}
              disabled={completedSteps === 0}
              className={`px-4 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all ${
                completedSteps > 0
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-md shadow-emerald-500/20 active:scale-95'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('signOff')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Audit Metadata Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-400">
              {run.templateName}
            </span>
            <input
              type="text"
              value={run.title}
              onChange={(e) => handleUpdateRunMetadata({ title: e.target.value })}
              className="text-base sm:text-lg font-bold font-display text-white bg-transparent border-b border-transparent hover:border-slate-700 focus:border-emerald-500 focus:outline-none w-full"
              placeholder="Audit Run Title"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono shrink-0">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>{new Date(run.createdAt).toLocaleString()}</span>
          </div>
        </div>

        {/* 3 Input Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 flex items-center gap-1">
              <Building className="w-3 h-3 text-slate-500" />
              {t('clientNameLabel')}
            </label>
            <input
              type="text"
              value={run.clientOrOrgName}
              onChange={(e) => handleUpdateRunMetadata({ clientOrOrgName: e.target.value })}
              placeholder="e.g. Acme Corp / Plot 14"
              className="w-full bg-slate-950/90 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-slate-500" />
              {t('locationLabel')}
            </label>
            <input
              type="text"
              value={run.facilityOrLocation}
              onChange={(e) => handleUpdateRunMetadata({ facilityOrLocation: e.target.value })}
              placeholder="e.g. Main Plant Bay 4, Dar es Salaam"
              className="w-full bg-slate-950/90 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 flex items-center gap-1">
              <User className="w-3 h-3 text-slate-500" />
              {t('inspectorLabel')}
            </label>
            <input
              type="text"
              value={run.inspectorName}
              onChange={(e) => handleUpdateRunMetadata({ inspectorName: e.target.value })}
              placeholder="e.g. Eng. Baraka M."
              className="w-full bg-slate-950/90 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Progress Bar Strip */}
        <div className="pt-2">
          <div className="flex justify-between text-xs text-slate-400 mb-1 font-mono">
            <span>
              {t('progress')}: {progressPercent}% ({completedSteps}/{run.steps.length} Steps)
            </span>
            <span className={allRequiredAnswered ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
              {allRequiredAnswered
                ? locale === 'sw'
                  ? 'Vigezo vyote vimekamilika'
                  : 'Ready for Dual Sign-Off'
                : locale === 'sw'
                ? 'Hatua zinasubiriwa'
                : 'Steps Pending'}
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
            <div
              className="bg-emerald-500 h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Split-View Layout (Steps List left + Active Step Card right on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Step Navigator (4 Cols) */}
        <div className="lg:col-span-4 space-y-2 order-2 lg:order-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono px-1">
            Checklist Execution Steps
          </h3>
          <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
            {run.steps.map((step, idx) => {
              const isAnswered = step.value !== undefined && step.value !== null && step.value !== '';
              const isActive = activeStepIndex === idx;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveStepIndex(idx)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
                    isActive
                      ? 'border-emerald-500 bg-emerald-950/30 text-white'
                      : 'border-slate-800/80 bg-slate-900/60 hover:bg-slate-800/80 text-slate-300'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                      isAnswered
                        ? step.status === 'pass'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isAnswered ? '✓' : idx + 1}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium line-clamp-2">
                      {locale === 'sw' && step.labelSw ? step.labelSw : step.label}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                      <span className="uppercase">{step.type}</span>
                      {step.unit && <span>• {step.unit}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Step Interactive Evaluation Card (8 Cols) */}
        <div className="lg:col-span-8 order-1 lg:order-2">
          {run.steps[activeStepIndex] && (
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6 space-y-6 shadow-xl">
              {/* Step Header */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono uppercase tracking-wider text-emerald-400">
                    Step {activeStepIndex + 1} of {run.steps.length} • {run.steps[activeStepIndex].type.toUpperCase()}
                  </span>
                  {run.steps[activeStepIndex].required && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-mono">
                      Mandatory
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-bold text-white font-display">
                  {locale === 'sw' && run.steps[activeStepIndex].labelSw
                    ? run.steps[activeStepIndex].labelSw
                    : run.steps[activeStepIndex].label}
                </h2>
              </div>

              {/* Evaluation Controls based on Step Type */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-4">
                {run.steps[activeStepIndex].type === 'pass-fail' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-300">
                      Standard Evaluation Check
                    </label>
                    <PassFailToggle
                      value={run.steps[activeStepIndex].value as boolean}
                      onChange={(val) => handleUpdateStep(activeStepIndex, { value: val })}
                      locale={locale}
                    />
                  </div>
                )}

                {run.steps[activeStepIndex].type === 'numeric' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-300">
                        {t('enterReading')} ({run.steps[activeStepIndex].unit || 'Value'})
                      </label>
                      {(run.steps[activeStepIndex].expectedMin !== undefined ||
                        run.steps[activeStepIndex].expectedMax !== undefined) && (
                        <span className="text-[11px] font-mono text-slate-400">
                          Target Range: {run.steps[activeStepIndex].expectedMin ?? 0} –{' '}
                          {run.steps[activeStepIndex].expectedMax ?? '∞'} {run.steps[activeStepIndex].unit}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        step="any"
                        value={run.steps[activeStepIndex].value ?? ''}
                        onChange={(e) =>
                          handleUpdateStep(activeStepIndex, {
                            value: e.target.value !== '' ? Number(e.target.value) : undefined,
                          })
                        }
                        placeholder={`e.g. 120`}
                        className="w-full max-w-xs min-h-[48px] bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-base font-mono text-white focus:border-emerald-500 focus:outline-none"
                      />
                      <span className="text-sm font-bold text-slate-400 font-mono">
                        {run.steps[activeStepIndex].unit}
                      </span>
                    </div>

                    {run.steps[activeStepIndex].value !== undefined && (
                      <div
                        className={`text-xs font-semibold flex items-center gap-1.5 ${
                          run.steps[activeStepIndex].status === 'pass'
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {run.steps[activeStepIndex].status === 'pass' ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Reading verified within nominal operating bounds.</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-4 h-4" />
                            <span>Reading falls outside target operating envelope.</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {run.steps[activeStepIndex].type === 'photo' && (
                  <div className="space-y-3">
                    <PhotoCapture
                      currentPhotoUrl={run.steps[activeStepIndex].photoDataUrl}
                      onPhotoCaptured={(photo) => handleAddPhoto(activeStepIndex, photo)}
                      onRemovePhoto={() => handleRemovePhoto(activeStepIndex)}
                      label={t('capturePhoto')}
                      locale={locale}
                    />
                  </div>
                )}

                {run.steps[activeStepIndex].type === 'text' && (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-300">
                      Technical Observation / Handover Notes
                    </label>
                    <textarea
                      rows={3}
                      value={String(run.steps[activeStepIndex].value || '')}
                      onChange={(e) => handleUpdateStep(activeStepIndex, { value: e.target.value })}
                      placeholder={t('notesPlaceholder')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                )}

                {/* Additional Note Input on any step */}
                {run.steps[activeStepIndex].type !== 'text' && (
                  <div className="pt-2 border-t border-slate-900">
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Additional Inspector Observation / Condition Note
                    </label>
                    <input
                      type="text"
                      value={run.steps[activeStepIndex].note || ''}
                      onChange={(e) => handleUpdateStep(activeStepIndex, { note: e.target.value })}
                      placeholder={t('notesPlaceholder')}
                      className="w-full bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Step Navigation Bar */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveStepIndex(Math.max(0, activeStepIndex - 1))}
                  disabled={activeStepIndex === 0}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-300 transition-colors"
                >
                  Previous Step
                </button>

                {activeStepIndex < run.steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveStepIndex(activeStepIndex + 1)}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <span>Next Step</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onProceedToSignoff(run.id)}
                    className="min-h-[44px] px-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all font-display"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Proceed to Dual Sign-Off</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Fixed Sticky Bottom Action Bar (52px WCAG standard) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 p-3 bg-slate-950/95 border-t border-slate-800 backdrop-blur-md flex items-center gap-2 z-30">
        <button
          type="button"
          onClick={() => setActiveStepIndex(Math.max(0, activeStepIndex - 1))}
          disabled={activeStepIndex === 0}
          className="min-h-[48px] px-4 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold disabled:opacity-40"
        >
          Prev
        </button>

        {activeStepIndex < run.steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setActiveStepIndex(activeStepIndex + 1)}
            className="flex-1 min-h-[48px] rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <span>Next ({activeStepIndex + 1}/{run.steps.length})</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onProceedToSignoff(run.id)}
            className="flex-1 min-h-[48px] rounded-xl bg-emerald-500 text-black text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Dual Sign-Off Flow</span>
          </button>
        )}
      </div>
    </div>
  );
};
