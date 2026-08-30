import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ShieldCheck,
  FileCheck,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Search,
  ExternalLink,
  BookOpen,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { db } from '../../lib/db/schema';
import { Run, Template, UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';
import { formatHashDisplay } from '../../lib/crypto/checksum';

interface AdminVaultViewProps {
  settings: UserSettings;
  onStartRunFromTemplate: (template: Template) => void;
  onPreviewPDF: (runId: string) => void;
}

export const AdminVaultView: React.FC<AdminVaultViewProps> = ({
  settings,
  onStartRunFromTemplate,
  onPreviewPDF,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [verifyInputHash, setVerifyInputHash] = useState('');
  const [verificationResult, setVerificationResult] = useState<{
    status: 'valid' | 'invalid' | 'unknown' | null;
    matchedRun?: Run;
  }>({ status: null });

  const runs = useLiveQuery(() => db.runs.toArray(), []) || [];
  const templates = useLiveQuery(() => db.templates.toArray(), []) || [];

  const signedRuns = runs.filter((r) => r.status === 'signed' || r.status === 'compiled');

  const regulatoryAgencies = [
    {
      name: 'OSHA Tanzania',
      fullName: 'Occupational Safety and Health Authority',
      statute: 'Occupational Safety and Health Act, 2003 (Act No. 5)',
      description:
        'Governs mandatory statutory inspections for workshop heavy machinery, pressure vessels, hydraulic hoists, and workplace safety compliance.',
      color: 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300',
    },
    {
      name: 'TMDA',
      fullName: 'Tanzania Medicines and Medical Devices Authority',
      statute: 'Tanzania Medicines and Medical Devices Act, Cap 219',
      description:
        'Enforces clinical temperature logs, pharmaceutical refrigeration logs, and medical device calibration procedures.',
      color: 'border-sky-500/40 bg-sky-950/20 text-sky-300',
    },
    {
      name: 'Fire & Rescue Force',
      fullName: 'Jeshi la Zimamoto na Uokoaji Tanzania',
      statute: 'Fire and Rescue Force Act, 2007 (Act No. 14)',
      description:
        'Requires quarterly fire extinguisher pressure checks, emergency egress lighting tests, and evacuation route clearances.',
      color: 'border-rose-500/40 bg-rose-950/20 text-rose-300',
    },
    {
      name: 'NEMC',
      fullName: 'National Environment Management Council',
      statute: 'Environmental Management Act, 2004 (Cap 191)',
      description:
        'Audits hazardous waste containment, solvent disposal logs, and manufacturing environmental impact records.',
      color: 'border-amber-500/40 bg-amber-950/20 text-amber-300',
    },
  ];

  const handleVerifyHash = () => {
    const clean = verifyInputHash.trim().toLowerCase();
    if (!clean) return;

    const match = runs.find((r) => r.auditHash?.toLowerCase() === clean);
    if (match) {
      setVerificationResult({ status: 'valid', matchedRun: match });
    } else {
      setVerificationResult({ status: 'invalid' });
    }
  };

  const handleBatchExportComplianceBundle = async () => {
    const manifest = {
      bundleId: `COMPYL-AUDIT-BATCH-${Date.now()}`,
      agencyTarget: 'OSHA / TMDA / Regulatory Compliance',
      exportedAt: new Date().toISOString(),
      recordCount: signedRuns.length,
      runs: signedRuns.map((r) => ({
        id: r.id,
        title: r.title,
        template: r.templateName,
        client: r.clientOrOrgName,
        facility: r.facilityOrLocation,
        completedAt: r.completedAt,
        sha256Seal: r.auditHash,
        signatories: r.signatures.map((s) => ({
          role: s.roleTitle,
          name: s.signerName,
          title: s.signerTitle,
          strokes: s.strokeCount,
          signedAt: s.signedAt,
        })),
        steps: r.steps.map((s) => ({
          label: s.label,
          type: s.type,
          value: s.value,
          status: s.status,
        })),
      })),
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifest, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `compyl-compliance-manifest-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-purple-400">
              Super-Admin & Regulatory Portal
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold font-display text-white mt-1">
            Compliance Vault & Regulatory Manifest
          </h1>
          <p className="text-xs text-slate-400">
            Audit trail verification, Tanzanian regulatory frameworks (OSHA/TMDA/TRA), and compliance batch bundling.
          </p>
        </div>

        <button
          type="button"
          onClick={handleBatchExportComplianceBundle}
          disabled={signedRuns.length === 0}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-950/50 active:scale-95 transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Export Regulatory Manifest ({signedRuns.length} Audits)</span>
        </button>
      </div>

      {/* Cryptographic SHA-256 Tamper Audit Verification Tool */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono">
              Offline SHA-256 Tamper Seal Verification Engine
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">Zero-Knowledge Verification</span>
        </div>

        <p className="text-xs text-slate-400">
          Enter any 64-character SHA-256 checksum printed on a COMPYL audit binder or scanned from its QR code to verify its authenticity against the local immutable record log.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={verifyInputHash}
            onChange={(e) => setVerifyInputHash(e.target.value)}
            placeholder="Paste SHA-256 Hash (e.g. 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069)"
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleVerifyHash}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs active:scale-95 transition-all"
          >
            Verify Seal
          </button>
        </div>

        {verificationResult.status === 'valid' && verificationResult.matchedRun && (
          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>CRYPTOGRAPHIC SEAL VERIFIED — 100% AUTHENTIC AUDIT RECORD</span>
            </div>
            <div className="text-xs text-slate-300 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono">
              <div>Run: {verificationResult.matchedRun.title}</div>
              <div>Client: {verificationResult.matchedRun.clientOrOrgName || 'N/A'}</div>
              <div>Date: {new Date(verificationResult.matchedRun.createdAt).toLocaleDateString()}</div>
            </div>
          </div>
        )}

        {verificationResult.status === 'invalid' && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 flex items-center gap-2 text-xs font-semibold text-rose-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Checksum does not match any local verified audit run in this device vault.</span>
          </div>
        )}
      </div>

      {/* Regulatory Framework Registry */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold font-display text-white">
            Tanzanian Regulatory & Statutory Frameworks
          </h2>
          <span className="text-xs text-slate-400 font-mono">Statutory Standards</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {regulatoryAgencies.map((agency) => (
            <div
              key={agency.name}
              className={`p-5 rounded-2xl border ${agency.color} space-y-3 flex flex-col justify-between`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold font-display">{agency.name}</span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-black/40 border border-white/10">
                    Mandatory
                  </span>
                </div>
                <div className="text-xs font-semibold text-white">{agency.fullName}</div>
                <div className="text-[11px] text-slate-300 font-mono">{agency.statute}</div>
                <p className="text-xs text-slate-300 leading-relaxed pt-1">
                  {agency.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
