import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
  Lock,
  ArrowRight,
  FileCheck,
  AlertCircle,
  Smartphone,
  Check,
  ChevronRight,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Run, Signature, UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';
import { SignaturePad } from '../ui/SignaturePad';
import { computeAuditHash } from '../../lib/crypto/checksum';

interface DualSignoffViewProps {
  runId: string;
  settings: UserSettings;
  onBack: () => void;
  onSignoffComplete: (runId: string) => void;
}

export const DualSignoffView: React.FC<DualSignoffViewProps> = ({
  runId,
  settings,
  onBack,
  onSignoffComplete,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [run, setRun] = useState<Run | null>(null);
  const [currentStep, setCurrentStep] = useState<'primary' | 'handover' | 'secondary' | 'complete'>(
    'primary'
  );

  // Primary Signer Form State
  const [primaryName, setPrimaryName] = useState('');
  const [primaryTitle, setPrimaryTitle] = useState('');
  const [primarySigUrl, setPrimarySigUrl] = useState('');
  const [primaryStrokeCount, setPrimaryStrokeCount] = useState(0);

  // Secondary Signer Form State
  const [secondaryName, setSecondaryName] = useState('');
  const [secondaryTitle, setSecondaryTitle] = useState('');
  const [secondarySigUrl, setSecondarySigUrl] = useState('');
  const [secondaryStrokeCount, setSecondaryStrokeCount] = useState(0);

  const [isFinalizing, setIsFinalizing] = useState(false);

  useEffect(() => {
    async function load() {
      const data = await db.runs.get(runId);
      if (data) {
        setRun(data);
        setPrimaryName(data.inspectorName || '');
        // Check if existing signatures exist
        const existingPrimary = data.signatures.find((s) => s.signerRole === 'primary');
        if (existingPrimary) {
          setPrimaryName(existingPrimary.signerName);
          setPrimaryTitle(existingPrimary.signerTitle || '');
          setPrimarySigUrl(existingPrimary.dataUrl);
          setPrimaryStrokeCount(existingPrimary.strokeCount);
        }

        const existingSecondary = data.signatures.find((s) => s.signerRole === 'secondary');
        if (existingSecondary) {
          setSecondaryName(existingSecondary.signerName);
          setSecondaryTitle(existingSecondary.signerTitle || '');
          setSecondarySigUrl(existingSecondary.dataUrl);
          setSecondaryStrokeCount(existingSecondary.strokeCount);
          setCurrentStep('complete');
        }
      }
    }
    load();
  }, [runId]);

  if (!run) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-xs text-slate-400 font-mono">Loading sign-off protocol...</div>
      </div>
    );
  }

  // Determine role titles based on template / field
  const primaryRoleLabel =
    run.field === 'industrial'
      ? 'Workshop Supervisor'
      : run.field === 'managed-it'
      ? 'Lead Technical Engineer'
      : run.field === 'academic'
      ? 'Student / Lead Investigator'
      : 'Tenant / Primary Occupant';

  const secondaryRoleLabel =
    run.field === 'industrial'
      ? 'HSE Safety Inspector'
      : run.field === 'managed-it'
      ? 'Client Representative / IT Director'
      : run.field === 'academic'
      ? 'Faculty Supervisor / Lab Tech'
      : 'Landlord / Property Manager';

  const handleConfirmPrimary = () => {
    if (!primaryName.trim()) {
      alert(locale === 'sw' ? 'Tafadhali weka jina kamili la mkaguzi' : 'Please enter lead inspector full legal name');
      return;
    }
    if (primaryStrokeCount < 15 || !primarySigUrl) {
      alert(
        locale === 'sw'
          ? 'Tafadhali chora saini kamili ili kuthibitisha'
          : 'Please draw a complete signature before proceeding'
      );
      return;
    }
    setCurrentStep('handover');
  };

  const handleStartSecondary = () => {
    setCurrentStep('secondary');
  };

  const handleFinalizeSignatures = async () => {
    if (!secondaryName.trim()) {
      alert(locale === 'sw' ? 'Tafadhali weka jina kamili la shahidi au mteja' : 'Please enter witness or client full legal name');
      return;
    }
    if (secondaryStrokeCount < 15 || !secondarySigUrl) {
      alert(
        locale === 'sw'
          ? 'Tafadhali chora saini kamili ili kuthibitisha'
          : 'Please draw a complete signature before confirming'
      );
      return;
    }

    try {
      setIsFinalizing(true);

      const primarySig: Signature = {
        id: `sig-p-${Date.now()}`,
        runId: run.id,
        signerRole: 'primary',
        roleTitle: primaryRoleLabel,
        roleTitleSw: primaryRoleLabel,
        signerName: primaryName.trim(),
        signerTitle: primaryTitle.trim() || primaryRoleLabel,
        dataUrl: primarySigUrl,
        strokeCount: primaryStrokeCount,
        signedAt: Date.now() - 30000,
        locationNote: run.facilityOrLocation,
      };

      const secondarySig: Signature = {
        id: `sig-s-${Date.now()}`,
        runId: run.id,
        signerRole: 'secondary',
        roleTitle: secondaryRoleLabel,
        roleTitleSw: secondaryRoleLabel,
        signerName: secondaryName.trim(),
        signerTitle: secondaryTitle.trim() || secondaryRoleLabel,
        dataUrl: secondarySigUrl,
        strokeCount: secondaryStrokeCount,
        signedAt: Date.now(),
        locationNote: run.facilityOrLocation,
      };

      const signatures = [primarySig, secondarySig];

      // Build updated run payload
      const completedRun: Run = {
        ...run,
        signatures,
        status: 'signed',
        completedAt: Date.now(),
      };

      // Compute SHA-256 cryptographic tamper hash over whole run payload
      const auditHash = await computeAuditHash(completedRun);
      completedRun.auditHash = auditHash;

      // Update Dexie database
      await db.signatures.bulkPut(signatures);
      await db.runs.put(completedRun);

      setCurrentStep('complete');
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (err) {
      console.error('Finalization error:', err);
      alert('Failed to lock signatures');
    } finally {
      setIsFinalizing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      {/* Back Button */}
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{locale === 'sw' ? 'Rudi Kwenye Eneo la Kazi' : 'Back to Workspace'}</span>
      </button>

      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-semibold">
          <ShieldCheck className="w-4 h-4" />
          <span>{locale === 'sw' ? 'Uidhinishaji Rasmi wa Pande Zote Mbili' : 'Official Dual-Party Verification Protocol'}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold font-display text-white">
          {t('signoffTitle')}
        </h1>
        <p className="text-xs text-slate-400 max-w-lg mx-auto">
          {t('signoffSubtitle')}
        </p>
      </div>

      {/* Step Indicator Wizard */}
      <div className="flex items-center justify-center gap-2 sm:gap-4 text-xs font-mono">
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
            currentStep === 'primary'
              ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 font-bold'
              : 'border-slate-800 bg-slate-900/60 text-slate-400'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-slate-800 text-center leading-5 text-[11px]">
            1
          </span>
          <span>{primaryRoleLabel}</span>
        </div>

        <ChevronRight className="w-4 h-4 text-slate-600" />

        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
            currentStep === 'handover' || currentStep === 'secondary'
              ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 font-bold'
              : 'border-slate-800 bg-slate-900/60 text-slate-400'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-slate-800 text-center leading-5 text-[11px]">
            2
          </span>
          <span>{secondaryRoleLabel}</span>
        </div>

        <ChevronRight className="w-4 h-4 text-slate-600" />

        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
            currentStep === 'complete'
              ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 font-bold'
              : 'border-slate-800 bg-slate-900/60 text-slate-400'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>{locale === 'sw' ? 'Muhuri wa Ulinzi' : 'Official Seal'}</span>
        </div>
      </div>

      {/* STEP 1: PRIMARY SIGNER */}
      {currentStep === 'primary' && (
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
                Party 1 of 2
              </span>
              <h2 className="text-base font-bold text-white font-display">
                {t('step1Title')} ({primaryRoleLabel})
              </h2>
            </div>
            <UserCheck className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Full Legal Name *
              </label>
              <input
                type="text"
                required
                value={primaryName}
                onChange={(e) => setPrimaryName(e.target.value)}
                placeholder={t('fullNamePlaceholder')}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Professional Title / ID *
              </label>
              <input
                type="text"
                value={primaryTitle}
                onChange={(e) => setPrimaryTitle(e.target.value)}
                placeholder="e.g. Lead Technician / Supervisor #TZ-88"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Signature Canvas */}
          <SignaturePad
            signerTitle={primaryRoleLabel}
            onSignatureComplete={(url, strokes) => {
              setPrimarySigUrl(url);
              setPrimaryStrokeCount(strokes);
            }}
            onClear={() => {
              setPrimarySigUrl('');
              setPrimaryStrokeCount(0);
            }}
            locale={locale}
          />

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleConfirmPrimary}
              disabled={!primaryName.trim() || primaryStrokeCount < 15}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all font-display"
            >
              <span>{locale === 'sw' ? 'Thibitisha Hatua ya 1' : 'Authorize & Pass to Witness'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP INTERMEDIARY: HANDOVER SCREEN */}
      {currentStep === 'handover' && (
        <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-slate-900 to-emerald-950/40 p-6 sm:p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400 animate-bounce">
            <Smartphone className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-white font-display">
              {locale === 'sw' ? 'Kabidhi Kifaa kwa Shahidi' : 'Handover Device to Secondary Signatory'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {t('handoverPrompt')}
            </p>
            <div className="p-3 rounded-xl bg-black/40 border border-slate-800 text-xs text-slate-300 font-mono">
              Secondary Role: <strong className="text-emerald-400">{secondaryRoleLabel}</strong>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartSecondary}
            className="min-h-[52px] px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm flex items-center justify-center gap-2 mx-auto shadow-xl shadow-emerald-500/30 active:scale-95 transition-all font-display"
          >
            <span>{locale === 'sw' ? 'Shahidi Yuko Tayari Kusaini' : 'I am the Signatory — Proceed'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 2: SECONDARY SIGNER */}
      {currentStep === 'secondary' && (
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-mono text-sky-400 font-bold uppercase tracking-wider">
                Party 2 of 2
              </span>
              <h2 className="text-base font-bold text-white font-display">
                {t('step2Title')} ({secondaryRoleLabel})
              </h2>
            </div>
            <UserCheck className="w-5 h-5 text-sky-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Full Legal Name *
              </label>
              <input
                type="text"
                required
                value={secondaryName}
                onChange={(e) => setSecondaryName(e.target.value)}
                placeholder={t('fullNamePlaceholder')}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Professional Title / Role *
              </label>
              <input
                type="text"
                value={secondaryTitle}
                onChange={(e) => setSecondaryTitle(e.target.value)}
                placeholder="e.g. Safety Officer / Client Representative"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Signature Canvas */}
          <SignaturePad
            signerTitle={secondaryRoleLabel}
            onSignatureComplete={(url, strokes) => {
              setSecondarySigUrl(url);
              setSecondaryStrokeCount(strokes);
            }}
            onClear={() => {
              setSecondarySigUrl('');
              setSecondaryStrokeCount(0);
            }}
            locale={locale}
          />

          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep('primary')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Back to Primary
            </button>

            <button
              type="button"
              onClick={handleFinalizeSignatures}
              disabled={isFinalizing || !secondaryName.trim() || secondaryStrokeCount < 15}
              className="min-h-[48px] px-7 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all font-display"
            >
              <Lock className="w-4 h-4" />
              <span>{isFinalizing ? (locale === 'sw' ? 'Inalinda Saini na Kufunga Ripoti...' : 'Signing & Sealing Audit Report...') : t('signConfirmBtn')}</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: DUAL AUTHORIZATION COMPLETE */}
      {currentStep === 'complete' && (
        <div className="rounded-2xl border border-emerald-500/50 bg-slate-900 p-6 sm:p-8 text-center space-y-6 shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white font-display">
              {locale === 'sw' ? 'Saini Zote Mbili Zimeidhinishwa!' : 'Dual Sign-Off Successfully Completed!'}
            </h2>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              {t('bothSignedSuccess')}
            </p>
          </div>

          {/* Checksum Badge */}
          {run.auditHash && (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 max-w-lg mx-auto space-y-1 text-left">
              <div className="text-[10px] text-slate-400 uppercase font-mono font-bold">
                {locale === 'sw' ? 'Muhuri Rasmi wa Ulinzi (SHA-256)' : 'Official Tamper-Proof Seal (SHA-256)'}
              </div>
              <div className="text-[11px] font-mono text-emerald-400 break-all select-all">
                {run.auditHash}
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onSignoffComplete(run.id)}
              className="min-h-[52px] px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm flex items-center justify-center gap-2 mx-auto shadow-xl shadow-emerald-500/20 active:scale-95 transition-all font-display"
            >
              <FileCheck className="w-4 h-4" />
              <span>{locale === 'sw' ? 'Fungua Ripoti Rasmi ya PDF' : 'View Official PDF Report'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
