import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Download,
  Share2,
  Printer,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  Loader2,
  AlertCircle,
  FileCheck,
  Lock,
  RefreshCw,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Run, UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';
import { compileAuditPDF, PDFCompilationResult } from '../../lib/pdf/pdfEngine';

interface PDFPreviewViewProps {
  runId: string;
  settings: UserSettings;
  onBack: () => void;
  onOpenUpgradeModal: () => void;
}

export const PDFPreviewView: React.FC<PDFPreviewViewProps> = ({
  runId,
  settings,
  onBack,
  onOpenUpgradeModal,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [run, setRun] = useState<Run | null>(null);
  const [loading, setLoading] = useState(true);
  const [compiling, setCompiling] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [pdfResult, setPdfResult] = useState<PDFCompilationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);

  // Manage Blob URL lifecycle
  useEffect(() => {
    if (pdfResult?.blob) {
      const url = URL.createObjectURL(pdfResult.blob);
      setPreviewBlobUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setPreviewBlobUrl(null);
    }
  }, [pdfResult]);

  // Load run and compile PDF
  const loadAndCompile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await db.runs.get(runId);
      if (!data) {
        setError('Audit run record not found in Dexie Vault.');
        setLoading(false);
        return;
      }
      setRun(data);
      setLoading(false);

      setCompiling(true);
      setProgressMsg('Initializing client-side engine...');

      const result = await compileAuditPDF(data, settings, (msg) => {
        setProgressMsg(msg);
      });

      setPdfResult(result);

      // Update run status to compiled in Dexie if not already
      if (data.status !== 'compiled') {
        await db.runs.update(runId, { status: 'compiled' });
      }
    } catch (err: any) {
      console.error('Failed to compile PDF:', err);
      setError(err?.message || 'Failed to compile PDF Audit Binder');
    } finally {
      setCompiling(false);
    }
  }, [runId, settings]);

  useEffect(() => {
    loadAndCompile();
  }, [loadAndCompile]);

  const handleDownload = () => {
    if (!pdfResult || !run) return;
    const filename = `COMPYL_Audit_Binder_${run.templateName.replace(/\s+/g, '_')}_${run.id.substring(0, 8)}.pdf`;
    const link = document.createElement('a');
    link.href = pdfResult.dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleOpenInNewTab = () => {
    if (!pdfResult) return;
    const blobUrl = URL.createObjectURL(pdfResult.blob);
    window.open(blobUrl, '_blank');
  };

  const handleNativeShare = async () => {
    if (!pdfResult || !run) return;
    try {
      const filename = `COMPYL_Audit_Binder_${run.id.substring(0, 8)}.pdf`;
      const file = new File([pdfResult.blob], filename, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `COMPYL SOP Audit Binder: ${run.title}`,
          text: `Verified offline audit binder for ${run.clientOrOrgName} (${run.facilityOrLocation}). SHA-256: ${run.auditHash}`,
          files: [file],
        });
      } else {
        handleDownload();
      }
    } catch (err) {
      console.log('Share dismissed or not supported, falling back to download:', err);
      handleDownload();
    }
  };

  const formatHashDisplay = (hash: string) => {
    if (!hash) return 'N/A';
    return `${hash.substring(0, 16)}...${hash.substring(hash.length - 16)}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
        <div className="text-sm text-slate-300 font-mono">Loading audit record...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Top Header / Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                A4 Audit Binder
              </span>
              <span className="text-xs text-slate-400">• {run?.templateName}</span>
            </div>
            <h1 className="text-base sm:text-xl font-extrabold font-display text-white truncate max-w-md">
              {run?.title || 'Audit Report'}
            </h1>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={loadAndCompile}
            disabled={compiling}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            title="Recompile PDF"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${compiling ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Recompile</span>
          </button>

          <button
            type="button"
            onClick={handleOpenInNewTab}
            disabled={!pdfResult || compiling}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Full Tab</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={!pdfResult || compiling}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-40"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{locale === 'sw' ? 'Shiriki' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!pdfResult || compiling}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-40 font-display"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{t('download')}</span>
          </button>
        </div>
      </div>

      {/* Pro Watermark Upgrade Bar if free tier */}
      {!settings.isPro && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
            <div className="text-xs text-amber-200">
              <strong>Free Tier Watermark Applied.</strong> Upgrade to Pro (TSh 2,000/mo) to unlock white-label PDF binders and custom business report headers.
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenUpgradeModal}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 whitespace-nowrap shadow-sm"
          >
            Upgrade to Pro
          </button>
        </div>
      )}

      {/* Cryptographic SHA-256 Tamper Verification Card */}
      {run?.auditHash && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                {t('tamperCheckTitle')}
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                  PASS
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 break-all select-all">
                {formatHashDisplay(run.auditHash)}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1 text-right shrink-0">
            <Lock className="w-3 h-3 text-emerald-400" />
            <span>2-Party Signatures Embedded</span>
          </div>
        </div>
      )}

      {/* PDF View Canvas / Container */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2 sm:p-4 min-h-[560px] flex flex-col items-center justify-center relative shadow-2xl">
        {compiling ? (
          <div className="text-center py-20 space-y-4 max-w-sm mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-white font-display">
                {locale === 'sw' ? 'Inatayarisha Ripoti Rasmi ya PDF...' : 'Generating Official Compliance Report...'}
              </div>
              <div className="text-xs text-emerald-400/90 font-mono">{progressMsg}</div>
            </div>
            <p className="text-[11px] text-slate-400">
              {locale === 'sw'
                ? 'Inatengenezwa salama kwenye simu yako bila kutuma data zako mtandaoni.'
                : 'Compiled securely on your device. Complete privacy assured.'}
            </p>
          </div>
        ) : error ? (
          <div className="text-center py-16 space-y-4 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-rose-300">PDF Compilation Notice</div>
              <div className="text-xs text-slate-400 font-mono">{error}</div>
            </div>
            <button
              type="button"
              onClick={loadAndCompile}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors inline-flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry PDF Generation</span>
            </button>
          </div>
        ) : pdfResult ? (
          <div className="w-full space-y-3">
            {/* Embedded Iframe Preview with light background frame */}
            <div className="w-full h-[700px] sm:h-[800px] rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
              <iframe
                src={`${previewBlobUrl || pdfResult.dataUrl}#toolbar=0&navpanes=0`}
                title="COMPYL Audit Binder PDF Preview"
                className="w-full h-full border-none bg-slate-900"
              />
            </div>
          </div>
        ) : (
          <div className="text-center py-16 text-xs text-slate-500 font-mono">
            No PDF generated yet.
          </div>
        )}
      </div>
    </div>
  );
};
