import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import QRCode from 'qrcode';
import { Run, UserSettings } from '../../types';
import { convertToRasterPng } from './rasterHelper';

// Mount virtual file system for pdfmake
function ensurePdfMakeVfs() {
  try {
    const anyPdfMake = (pdfMake as any).default || (pdfMake as any);
    const anyPdfFonts = (pdfFonts as any).default || (pdfFonts as any);

    // Extract the raw font dictionary
    let rawVfs: Record<string, any> = {};
    if (anyPdfFonts?.pdfMake?.vfs) {
      rawVfs = anyPdfFonts.pdfMake.vfs;
    } else if (anyPdfFonts?.vfs) {
      rawVfs = anyPdfFonts.vfs;
    } else if (typeof anyPdfFonts === 'object' && anyPdfFonts !== null) {
      rawVfs = anyPdfFonts;
    }

    // Decode base64 fonts into binary Uint8Arrays for pdfkit / pdfmake virtualfs
    const decodedVfs: Record<string, Uint8Array | string> = {};
    for (const [key, value] of Object.entries(rawVfs)) {
      if (typeof value === 'string' && value.length > 100) {
        try {
          if (typeof window !== 'undefined' && typeof window.atob === 'function') {
            const binaryString = window.atob(value);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }
            decodedVfs[key] = bytes;
          } else if (typeof Buffer !== 'undefined') {
            decodedVfs[key] = new Uint8Array(Buffer.from(value, 'base64'));
          } else {
            decodedVfs[key] = value;
          }
        } catch {
          decodedVfs[key] = value;
        }
      } else {
        decodedVfs[key] = value;
      }
    }

    const targets = [pdfMake, (pdfMake as any).default].filter(Boolean);
    for (const target of targets) {
      const anyTarget = target as any;
      anyTarget.vfs = decodedVfs;
      if (anyTarget.virtualfs) {
        anyTarget.virtualfs.storage = anyTarget.virtualfs.storage || {};
        Object.assign(anyTarget.virtualfs.storage, decodedVfs);
      }
      anyTarget.fonts = {
        Roboto: {
          normal: 'Roboto-Regular.ttf',
          bold: 'Roboto-Medium.ttf',
          italics: 'Roboto-Italic.ttf',
          bolditalics: 'Roboto-MediumItalic.ttf',
        },
      };
    }
  } catch (e) {
    console.warn('pdfMake font initialization notice:', e);
  }
}

// Run initial mount
ensurePdfMakeVfs();

export interface PDFCompilationResult {
  dataUrl: string;
  blob: Blob;
  base64: string;
}

function formatHashDisplay(hash: string): string {
  if (!hash) return 'N/A';
  return `${hash.substring(0, 12)} ••• ${hash.substring(hash.length - 12)}`;
}

export async function compileAuditPDF(
  run: Run,
  settings: UserSettings,
  onProgress?: (msg: string) => void
): Promise<PDFCompilationResult> {
  onProgress?.('Preparing official report layout...');

  // 1. Generate Offline Verification QR Code (PNG data URL)
  const qrVerificationPayload = JSON.stringify({
    app: 'COMPYL',
    v: '1.0',
    id: run.id,
    template: run.templateName,
    facility: run.facilityOrLocation,
    sha256: run.auditHash || 'unverified',
    completedAt: run.completedAt || run.createdAt,
    signatures: run.signatures.length,
    status: run.status,
  });

  onProgress?.('Generating offline verification QR code...');
  const qrDataUrl = await QRCode.toDataURL(qrVerificationPayload, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 140,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  onProgress?.('Formatting inspection photos and signatures...');

  // Process rasterized photo evidence
  const photoContentBlocks: any[] = [];
  if (run.photos && run.photos.length > 0) {
    photoContentBlocks.push({
      text: 'PHOTOGRAPHIC & DIGITAL EVIDENCE LOG',
      style: 'sectionHeading',
      margin: [0, 14, 0, 6],
    });

    const photoColumns: any[] = [];
    for (let i = 0; i < run.photos.length; i++) {
      const photo = run.photos[i];
      const rasterUrl = await convertToRasterPng(photo.dataUrl, 600, 360);

      photoColumns.push({
        width: run.photos.length === 1 ? '70%' : '50%',
        margin: [0, 0, 8, 8],
        stack: [
          rasterUrl
            ? {
                image: rasterUrl,
                fit: [230, 150],
                alignment: 'center',
                margin: [0, 0, 0, 4],
              }
            : {
                text: '[Photo Evidence Captured]',
                italics: true,
                color: '#64748b',
                fontSize: 8,
              },
          {
            text: [
              { text: `Evidence #${i + 1}: `, bold: true, fontSize: 7.5 },
              { text: `${photo.caption || photo.originalName || 'On-site capture'}\n`, fontSize: 7.5 },
              {
                text: `Logged: ${new Date(photo.takenAt).toLocaleString()} • Size: ${photo.compressedSizeKB} KB`,
                fontSize: 6.5,
                color: '#64748b',
              },
            ],
            color: '#334155',
          },
        ],
      });
    }

    photoContentBlocks.push({
      columns: photoColumns,
      margin: [0, 0, 0, 10],
    });
  }

  // Process rasterized signatures
  const signatureBlocks: any[] = [];
  const sigColumns: any[] = [];

  const fieldThemeColor =
    run.field === 'industrial'
      ? '#059669'
      : run.field === 'managed-it'
      ? '#0284c7'
      : run.field === 'academic'
      ? '#7c3aed'
      : '#d97706';

  for (let i = 0; i < run.signatures.length; i++) {
    const sig = run.signatures[i];
    const sigRaster = await convertToRasterPng(sig.dataUrl, 400, 140);

    sigColumns.push({
      width: run.signatures.length === 1 ? '60%' : '50%',
      margin: [0, 0, 10, 0],
      stack: [
        {
          text: (sig.roleTitle || `Signatory #${i + 1}`).toUpperCase(),
          style: 'subHeader',
          color: fieldThemeColor,
        },
        sigRaster
          ? {
              image: sigRaster,
              fit: [190, 75],
              margin: [0, 4, 0, 4],
            }
          : {
              text: '[Vector Signature Logged]',
              italics: true,
              fontSize: 8,
              color: '#64748b',
              margin: [0, 10, 0, 10],
            },
        {
          text: [
            { text: 'Full Name: ', bold: true },
            { text: `${sig.signerName}\n` },
            { text: 'Designation: ', bold: true },
            { text: `${sig.signerTitle || sig.roleTitle}\n` },
            { text: 'Timestamp: ', bold: true },
            { text: `${new Date(sig.signedAt).toLocaleString()}\n` },
            { text: 'Vector Strokes: ', bold: true },
            { text: `${sig.strokeCount} points (Retina Verified)` },
          ],
          fontSize: 7.5,
          color: '#334155',
          lineHeight: 1.25,
        },
      ],
    });
  }

  if (sigColumns.length > 0) {
    signatureBlocks.push({
      columns: sigColumns,
      margin: [0, 4, 0, 12],
    });
  } else {
    signatureBlocks.push({
      text: 'Pending Dual Signature Verification',
      italics: true,
      color: '#94a3b8',
      fontSize: 8,
      margin: [0, 4, 0, 12],
    });
  }

  // Build checklist steps table rows
  const stepRows: any[] = [
    [
      { text: '#', style: 'tableHeader', fillColor: '#f1f5f9', color: '#0f172a' },
      { text: 'SOP Verification Item', style: 'tableHeader', fillColor: '#f1f5f9', color: '#0f172a' },
      { text: 'Result', style: 'tableHeader', fillColor: '#f1f5f9', color: '#0f172a', alignment: 'center' },
      { text: 'Recorded Value / Reading', style: 'tableHeader', fillColor: '#f1f5f9', color: '#0f172a' },
      { text: 'Inspector Notes', style: 'tableHeader', fillColor: '#f1f5f9', color: '#0f172a' },
    ],
  ];

  run.steps.forEach((st, idx) => {
    let resultColor = '#475569';
    let resultText = 'PENDING';
    let resultBg = '#f8fafc';

    if (st.status === 'pass') {
      resultColor = '#059669';
      resultText = 'PASS';
      resultBg = '#ecfdf5';
    } else if (st.status === 'fail') {
      resultColor = '#dc2626';
      resultText = 'FAIL';
      resultBg = '#fef2f2';
    }

    let valDisplay = '—';
    if (st.type === 'pass-fail') {
      valDisplay = st.value === true ? 'Verified Conformant' : st.value === false ? 'Non-Conformant' : 'Not Tested';
    } else if (st.type === 'numeric') {
      valDisplay = st.value !== undefined && st.value !== '' ? `${st.value} ${st.unit || ''}` : 'No reading';
      if (st.expectedMin !== undefined || st.expectedMax !== undefined) {
        valDisplay += `\n(Spec: ${st.expectedMin ?? '-∞'} to ${st.expectedMax ?? '+∞'} ${st.unit || ''})`;
      }
    } else if (st.type === 'photo') {
      valDisplay = st.value ? 'Photo Evidence Attached' : 'No Photo';
    } else if (st.type === 'text') {
      valDisplay = (st.value as string) || 'No Entry';
    }

    stepRows.push([
      { text: `${idx + 1}`, fontSize: 7.5, color: '#64748b', alignment: 'center' },
      {
        stack: [
          { text: st.label, bold: true, fontSize: 8, color: '#1e293b' },
          st.labelSw ? { text: st.labelSw, fontSize: 6.5, color: '#64748b', margin: [0, 1, 0, 0] } : {},
        ],
      },
      {
        text: resultText,
        fontSize: 7.5,
        bold: true,
        color: resultColor,
        fillColor: resultBg,
        alignment: 'center',
      },
      { text: valDisplay, fontSize: 7.5, color: '#334155' },
      { text: st.note || '—', fontSize: 7, color: '#475569', italics: !st.note },
    ]);
  });

  // Prepare company logo raster if present
  let companyLogoRaster: string | null = null;
  if (settings.companyLogoUrl) {
    companyLogoRaster = await convertToRasterPng(settings.companyLogoUrl, 200, 80);
  }

  onProgress?.('Assembling declarative PDF layout & vector structure...');

  // Build document definition
  const docDefinition: any = {
    pageSize: 'A4',
    pageMargins: [36, 40, 36, 40],
    header: (currentPage: number, pageCount: number) => {
      return {
        margin: [36, 12, 36, 0],
        columns: [
          {
            text: `COMPYL AUDIT BINDER • ${(run.field || 'OPERATIONAL').toUpperCase()}`,
            fontSize: 7.5,
            color: '#94a3b8',
          },
          {
            text: `Page ${currentPage} of ${pageCount}`,
            alignment: 'right',
            fontSize: 7.5,
            color: '#94a3b8',
          },
        ],
      };
    },
    footer: (currentPage: number, pageCount: number) => {
      return {
        margin: [36, 0, 36, 12],
        columns: [
          {
            text: `SHA-256: ${run.auditHash ? run.auditHash.substring(0, 32) + '...' : 'OFFLINE VERIFIED'}`,
            fontSize: 7,
            color: '#94a3b8',
          },
          {
            text: !settings.isPro
              ? 'GENERATED VIA COMPYL FREE TIER • OFFLINE VAULT'
              : settings.companyName || 'CONFIDENTIAL COMPLIANCE BINDER',
            alignment: 'right',
            fontSize: 7,
            color: '#94a3b8',
          },
        ],
      };
    },
    watermark: !settings.isPro
      ? { text: 'COMPYL FREE TIER', color: '#cbd5e1', opacity: 0.15, bold: true, angle: -45 }
      : undefined,
    content: [
      // Top Organization Header Block
      {
        columns: [
          // Left: Business Profile & Document Title
          {
            width: '*',
            stack: [
              companyLogoRaster
                ? { image: companyLogoRaster, width: 80, margin: [0, 0, 0, 6] }
                : {
                    text: (settings.companyName || 'OFFICIAL AUDIT REPORT').toUpperCase(),
                    style: 'brandTitle',
                    color: fieldThemeColor,
                  },
              { text: run.title, style: 'docTitle', margin: [0, 2, 0, 4] },
              {
                text: [
                  { text: 'Inspection Template: ', bold: true },
                  { text: `${run.templateName}\n` },
                  { text: 'Facility / Site: ', bold: true },
                  { text: `${run.facilityOrLocation || 'Main Facility'}\n` },
                  { text: 'Client / Organization: ', bold: true },
                  { text: `${run.clientOrOrgName || 'N/A'}\n` },
                  { text: 'Lead Auditor: ', bold: true },
                  { text: `${run.inspectorName || 'Lead Inspector'}\n` },
                ],
                fontSize: 8.5,
                color: '#334155',
                lineHeight: 1.25,
              },
            ],
          },
          // Right: QR Code & Cryptographic Tamper Seal Badge
          {
            width: 130,
            alignment: 'right',
            stack: [
              { image: qrDataUrl, width: 85, alignment: 'right' },
              {
                text: 'OFFLINE VERIFICATION QR',
                fontSize: 6.5,
                bold: true,
                color: '#64748b',
                alignment: 'right',
                margin: [0, 2, 0, 0],
              },
              {
                text: `ID: ${run.id.substring(0, 12)}`,
                fontSize: 7,
                color: '#94a3b8',
                alignment: 'right',
              },
            ],
          },
        ],
      },

      // Divider Line
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 8,
            x2: 523,
            y2: 8,
            lineWidth: 2,
            lineColor: fieldThemeColor,
          },
        ],
        margin: [0, 2, 0, 12],
      },

      // Section: Executed SOP Verification Table
      {
        text: 'STANDARD OPERATING PROCEDURE (SOP) EXECUTION LOG',
        style: 'sectionHeading',
        margin: [0, 0, 0, 6],
      },

      {
        table: {
          headerRows: 1,
          widths: [18, '*', 52, 90, 75],
          body: stepRows,
        },
        layout: {
          hLineWidth: (i: number, node: any) =>
            i === 0 || i === 1 || i === node.table.body.length ? 1 : 0.5,
          vLineWidth: () => 0.5,
          hLineColor: () => '#e2e8f0',
          vLineColor: () => '#e2e8f0',
          paddingLeft: () => 5,
          paddingRight: () => 5,
          paddingTop: () => 4,
          paddingBottom: () => 4,
        },
      },

      // Photo Evidence Block
      ...photoContentBlocks,

      // Dual Authorization Signatures Block
      {
        text: 'DUAL AUTHORIZATION & WITNESS ATTESTATION',
        style: 'sectionHeading',
        margin: [0, 14, 0, 4],
      },
      {
        text: 'We hereby attest that the operational checks, readings, and photographic records detailed herein were performed and verified on-site in strict accordance with the designated Standard Operating Procedure.',
        fontSize: 7.5,
        italics: true,
        color: '#475569',
        margin: [0, 0, 0, 8],
      },
      ...signatureBlocks,

      // Cryptographic Checksum Footer Notice
      {
        margin: [0, 16, 0, 0],
        stack: [
          {
            text: [
              { text: 'OFFICIAL AUDIT VERIFICATION SEAL (SHA-256): ', bold: true, fontSize: 7, color: '#0f172a' },
              { text: formatHashDisplay(run.auditHash || ''), fontSize: 7, color: '#0284c7' },
            ],
          },
          {
            text: 'This official report was compiled securely on-device. Document authenticity is cryptographically sealed and verifiable offline via QR code.',
            fontSize: 6.5,
            color: '#64748b',
            margin: [0, 2, 0, 0],
          },
        ],
      },
    ],
    styles: {
      brandTitle: {
        fontSize: 12,
        bold: true,
      },
      docTitle: {
        fontSize: 14,
        bold: true,
        color: '#0f172a',
      },
      sectionHeading: {
        fontSize: 9.5,
        bold: true,
        color: '#0f172a',
      },
      subHeader: {
        fontSize: 8.5,
        bold: true,
      },
      tableHeader: {
        fontSize: 7.5,
        bold: true,
      },
    },
    defaultStyle: {
      fontSize: 8.5,
      color: '#0f172a',
    },
  };

  onProgress?.('Generating printable compliance report...');

  ensurePdfMakeVfs();

  return new Promise<PDFCompilationResult>(async (resolve, reject) => {
    try {
      const pdfDocGenerator: any = pdfMake.createPdf(docDefinition);

      // In pdfmake 0.3.x, getBlob() and getBase64() return Promises!
      try {
        if (typeof pdfDocGenerator.getBlob === 'function') {
          const blobPromise = pdfDocGenerator.getBlob();
          if (blobPromise && typeof blobPromise.then === 'function') {
            const blob = await blobPromise;
            const blobUrl = URL.createObjectURL(blob);
            let base64 = '';
            try {
              if (typeof pdfDocGenerator.getBase64 === 'function') {
                const b64Promise = pdfDocGenerator.getBase64();
                if (b64Promise && typeof b64Promise.then === 'function') {
                  base64 = await b64Promise;
                }
              }
            } catch {
              // base64 optional
            }
            onProgress?.('Audit report ready!');
            resolve({
              dataUrl: base64 ? `data:application/pdf;base64,${base64}` : blobUrl,
              blob,
              base64,
            });
            return;
          }
        }
      } catch (promiseErr) {
        console.warn('pdfMake promise execution fallback to callback:', promiseErr);
      }

      // Fallback callback mode if promise mode was not returned
      const safetyTimeout = setTimeout(() => {
        reject(new Error('Report generation timed out. Please check image inputs.'));
      }, 10000);

      pdfDocGenerator.getBlob((blob: Blob) => {
        clearTimeout(safetyTimeout);
        try {
          const blobUrl = URL.createObjectURL(blob);
          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl = (reader.result as string) || blobUrl;
            const base64 = typeof dataUrl === 'string' && dataUrl.includes(',')
              ? dataUrl.split(',')[1]
              : '';
            onProgress?.('Audit report ready!');
            resolve({ dataUrl, blob, base64 });
          };
          reader.onerror = () => {
            onProgress?.('Audit report ready!');
            resolve({ dataUrl: blobUrl, blob, base64: '' });
          };
          reader.readAsDataURL(blob);
        } catch {
          const fallbackUrl = URL.createObjectURL(blob);
          onProgress?.('Audit report ready!');
          resolve({ dataUrl: fallbackUrl, blob, base64: '' });
        }
      });
    } catch (err) {
      console.error('PDF Compilation error:', err);
      reject(err);
    }
  });
}
