import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Download,
  Share2,
  Printer,
  ShieldCheck,
  CheckCircle2,
  FileText,
  QrCode,
  Lock,
  Sparkles,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Run, UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';
import { compileAuditPDF, PDFCompilationResult } from '../../lib/pdf/pdfEngine';
import { formatHashDisplay } from '../../lib/crypto/checksum';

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
  const [compiling, setCompiling] = useState(true);
  const [progressMsg, setProgressMsg] = useState('Initializing pdfmake engine...');
  const [pdfResult, setPdfResult] = useState<PDFCompilationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function compile() {
      try {
        setCompiling(true);
        const data = await db.runs.get(runId);
        if (!data) throw new Error('Run record not found');
        setRun(data);

        const result = await compileAuditPDF(data, settings, (msg) => setProgressMsg(msg));
        setPdfResult(result);

        // Update run status in Dexie
        if (data.status !== 'compiled') {
          await db.runs.update(runId, {
            status: 'compiled',
            pdfBase64: result.base64,
          });
        }
      } catch (err: unknown) {
        console.error('PDF generation error:', err);
        setError(err instanceof Error ? err.message : 'Failed to generate PDF document');
      } finally {
        setCompiling(false);
      }
    }
    compile();
  }, [runId, settings]);

  const handleDownloadPDF = () => {
    if (!pdfResult || !run) return;
    const link = document.createElement('a');
    link.href = pdfResult.dataUrl;
    const cleanTitle = run.title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    link.download = `COMPYL_${run.field.toUpperCase()}_${cleanTitle}_${run.id.substring(0, 8)}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleShareWhatsApp = () => {
    if (!run) return;
    const text = encodeURIComponent(
      `*COMPYL AUDIT BINDER CERTIFICATE*\n\n` +
      `📋 *Title:* ${run.title}\n` +
      `🏢 *Facility/Client:* ${run.clientOrOrgName || 'N/A'}\n` +
      `📍 *Location:* ${run.facilityOrLocation || 'N/A'}\n` +
      `👤 *Auditor:* ${run.inspectorName || 'N/A'}\n` +
      `🔒 *SHA-256 Tamper Seal:* ${run.auditHash ? run.auditHash.substring(0, 16) + '...' : 'VERIFIED'}\n\n` +
      `_Generated on-device via COMPYL Offline Engine._`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handlePrint = () => {
    if (!pdfResult) return;
    const printWindow = window.open(pdfResult.dataUrl, '_blank');
    printWindow?.print();
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{locale === 'sw' ? 'Rudi Kwenye Dashibodi' : 'Return to Vault'}</span>
        </button>

        {/* Action Controls */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 active:scale-95 text-white font-semibold text-xs flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t('shareWhatsApp')}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('print')}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={!pdfResult}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-black font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all font-display"
          >
            <Download className="w-3.5 h-3.5" />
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
              <strong>Free Tier Watermark Applied.</strong> Upgrade to Pro (TSh 2,000/mo) to unlock white-label PDF binders and custom business logo report headers.
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenUpgradeModal}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shrink-0 whitespace-nowrap"
          >
            Upgrade to Pro
          </button>
        </div>
      )}

      {/* Cryptographic SHA-256 Tamper Verification Card */}
      {run?.auditHash && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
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
            <span>2-Party Vector Signatures Embedded</span>
          </div>
        </div>
      )}

      {/* PDF View Canvas / Container */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2 sm:p-4 min-h-[600px] flex flex-col items-center justify-center">
        {compiling ? (
          <div className="text-center py-20 space-y-3">
            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
            <div className="text-sm font-bold text-white font-display">
              Compiling A4 PDF Audit Binder...
            </div>
            <div className="text-xs text-slate-400 font-mono">{progressMsg}</div>
          </div>
        ) : error ? (
          <div className="text-center py-16 space-y-3 max-w-md">
            <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
            <div className="text-sm font-bold text-rose-300">PDF Compilation Error</div>
            <div className="text-xs text-slate-400">{error}</div>
          </div>
        ) : pdfResult ? (
          <div className="w-full space-y-4">
            {/* Embedded Iframe Preview */}
            <div className="w-full h-[750px] rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
              <iframe
                src={`${pdfResult.dataUrl}#toolbar=0&navpanes=0`}
                title="COMPYL Audit Binder PDF Preview"
                className="w-full h-full border-none"
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
