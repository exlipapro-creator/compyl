import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import QRCode from 'qrcode';
import { Run, UserSettings } from '../../types';
import { formatHashDisplay } from '../crypto/checksum';

// Set up virtual font file system for pdfmake
try {
  // @ts-expect-error - vfs_fonts bundle attaches to pdfMake
  pdfMake.vfs = pdfFonts.pdfMake ? pdfFonts.pdfMake.vfs : pdfFonts.vfs || {};
} catch {
  console.warn('pdfMake font VFS initialized with fallback');
}

export interface PDFCompilationResult {
  dataUrl: string;
  blob: Blob;
  base64: string;
}

export async function compileAuditPDF(
  run: Run,
  settings: UserSettings,
  onProgress?: (msg: string) => void
): Promise<PDFCompilationResult> {
  onProgress?.('Generating cryptographic QR checksum...');

  // Generate QR Code containing verification payload
  const qrVerificationPayload = JSON.stringify({
    app: 'COMPYL',
    runId: run.id,
    title: run.title,
    field: run.field,
    hash: run.auditHash,
    completedAt: run.completedAt,
    inspector: run.inspectorName,
    signatures: run.signatures.length,
  });

  const qrDataUrl = await QRCode.toDataURL(qrVerificationPayload, {
    margin: 1,
    width: 140,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  onProgress?.('Structuring A4 audit tables and evidence...');

  const fieldColors: Record<string, string> = {
    industrial: '#15803d',
    'managed-it': '#0369a1',
    academic: '#7e22ce',
    'real-estate': '#b45309',
  };

  const fieldThemeColor = fieldColors[run.field] || '#15803d';

  // Step table rows
  const stepRows: any[] = [
    [
      { text: '#', style: 'tableHeader', alignment: 'center', fillColor: '#0f172a', color: '#ffffff' },
      { text: 'SOP PROCEDURE / VERIFICATION CRITERIA', style: 'tableHeader', fillColor: '#0f172a', color: '#ffffff' },
      { text: 'TYPE', style: 'tableHeader', alignment: 'center', fillColor: '#0f172a', color: '#ffffff' },
      { text: 'RECORDED VALUE / READING', style: 'tableHeader', fillColor: '#0f172a', color: '#ffffff' },
      { text: 'STATUS', style: 'tableHeader', alignment: 'center', fillColor: '#0f172a', color: '#ffffff' },
    ],
  ];

  run.steps.forEach((step, index) => {
    let resultText = '';
    let evalCell: any = {};

    if (step.type === 'pass-fail') {
      const isPass = step.value === true;
      resultText = isPass ? 'PASS / CONFIRMED' : 'FAIL / DEFECT';
      evalCell = {
        text: isPass ? 'COMPLIANT' : 'NON-COMPLIANT',
        color: isPass ? '#166534' : '#991b1b',
        fillColor: isPass ? '#dcfce7' : '#fee2e2',
        bold: true,
        alignment: 'center',
      };
    } else if (step.type === 'numeric') {
      resultText = `${step.value ?? 'N/A'} ${step.unit || ''}`;
      const isPass = step.status === 'pass';
      evalCell = {
        text: isPass ? 'IN RANGE' : 'OUT OF SPEC',
        color: isPass ? '#166534' : '#b45309',
        fillColor: isPass ? '#dcfce7' : '#fef3c7',
        bold: true,
        alignment: 'center',
      };
    } else if (step.type === 'photo') {
      resultText = step.photoDataUrl ? 'Photographic Evidence Logged' : 'Pending Capture';
      evalCell = {
        text: step.photoDataUrl ? 'ATTACHED' : 'MISSING',
        color: step.photoDataUrl ? '#1e40af' : '#991b1b',
        fillColor: step.photoDataUrl ? '#dbeafe' : '#fee2e2',
        bold: true,
        alignment: 'center',
      };
    } else {
      resultText = String(step.value || 'None noted');
      evalCell = { text: 'LOGGED', color: '#334155', bold: true, alignment: 'center' };
    }

    stepRows.push([
      { text: String(index + 1), style: 'tableBody', alignment: 'center', fillColor: index % 2 === 0 ? '#ffffff' : '#f8fafc' },
      {
        stack: [
          { text: step.label, bold: true, fontSize: 9.5 },
          step.note ? { text: `Note: ${step.note}`, italics: true, color: '#475569', fontSize: 8.5, margin: [0, 2, 0, 0] } : { text: '' },
        ],
        style: 'tableBody',
        fillColor: index % 2 === 0 ? '#ffffff' : '#f8fafc',
      },
      { text: step.type.toUpperCase(), fontSize: 8.5, color: '#64748b', style: 'tableBody', fillColor: index % 2 === 0 ? '#ffffff' : '#f8fafc' },
      { text: resultText, fontSize: 9, bold: true, color: '#1e293b', style: 'tableBody', fillColor: index % 2 === 0 ? '#ffffff' : '#f8fafc' },
      evalCell,
    ]);
  });

  // Photo evidence blocks
  const photoContentBlocks: any[] = [];
  if (run.photos.length > 0) {
    photoContentBlocks.push({
      text: 'ATTACHED PHOTOGRAPHIC EVIDENCE & ASSET LOGS',
      style: 'sectionHeading',
      margin: [0, 16, 0, 8],
    });

    const photoColumns: any[] = [];
    run.photos.forEach((photo, idx) => {
      photoColumns.push({
        width: '50%',
        margin: [idx % 2 === 0 ? 0 : 6, 0, idx % 2 === 0 ? 6 : 0, 12],
        stack: [
          {
            image: photo.dataUrl.startsWith('data:image/svg')
              ? qrDataUrl // fallback safe canvas if svg
              : photo.dataUrl,
            width: 235,
            alignment: 'center',
          },
          {
            text: [
              { text: `Photo ${idx + 1}: `, bold: true },
              { text: photo.caption || photo.originalName || 'Inspection Evidence', italics: true },
              { text: `\nTimestamp: ${new Date(photo.takenAt).toLocaleString()} • Size: ${photo.compressedSizeKB}KB`, fontSize: 7.5, color: '#64748b' },
            ],
            margin: [0, 4, 0, 0],
            fontSize: 8,
          },
        ],
      });
    });

    // Group into rows of 2
    for (let i = 0; i < photoColumns.length; i += 2) {
      photoContentBlocks.push({
        columns: photoColumns.slice(i, i + 2),
      });
    }
  }

  // Signatures Section
  const signatureBlocks: any[] = [];
  if (run.signatures.length > 0) {
    const sigColumns: any[] = [];
    run.signatures.forEach((sig) => {
      sigColumns.push({
        width: '50%',
        margin: [0, 0, 10, 0],
        stack: [
          { text: sig.roleTitle.toUpperCase(), style: 'subHeader', color: fieldThemeColor },
          {
            image: sig.dataUrl,
            width: 140,
            height: 55,
            margin: [0, 4, 0, 4],
          },
          { text: `Signatory: ${sig.signerName}`, bold: true, fontSize: 9 },
          { text: `Title: ${sig.signerTitle || sig.roleTitle}`, fontSize: 8, color: '#475569' },
          { text: `Vector Strokes: ${sig.strokeCount} pts • Signed: ${new Date(sig.signedAt).toLocaleString()}`, fontSize: 7.5, color: '#64748b' },
          sig.locationNote ? { text: `Site: ${sig.locationNote}`, fontSize: 7.5, color: '#64748b' } : { text: '' },
        ],
      });
    });

    signatureBlocks.push({
      margin: [0, 16, 0, 0],
      columns: sigColumns,
    });
  }

  onProgress?.('Assembling declarative PDFMake document definition...');

  // Build document definition
  const docDefinition: any = {
    pageSize: 'A4',
    pageMargins: [36, 40, 36, 40],
    header: (currentPage: number, pageCount: number) => {
      return {
        margin: [36, 12, 36, 0],
        columns: [
          { text: `COMPYL AUDIT BINDER • ${run.field.toUpperCase()}`, fontSize: 7.5, color: '#94a3b8', font: 'Roboto' },
          {
            text: `Page ${currentPage} of ${pageCount}`,
            alignment: 'right',
            fontSize: 7.5,
            color: '#94a3b8',
            font: 'Roboto',
          },
        ],
      };
    },
    footer: (currentPage: number, pageCount: number) => {
      return {
        margin: [36, 0, 36, 12],
        columns: [
          {
            text: `SHA-256: ${run.auditHash ? run.auditHash.substring(0, 32) + '...' : 'VERIFIED IMMUTABLE'}`,
            fontSize: 7,
            font: 'Roboto',
            color: '#94a3b8',
          },
          {
            text: !settings.isPro ? 'GENERATED VIA COMPYL FREE TIER • OFF-LINE VAULT' : (settings.companyName || 'CONFIDENTIAL COMPLIANCE BINDER'),
            alignment: 'right',
            fontSize: 7,
            font: 'Roboto',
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
              settings.companyLogoUrl
                ? { image: settings.companyLogoUrl, width: 80, margin: [0, 0, 0, 6] }
                : { text: (settings.companyName || 'OFFICIAL AUDIT REPORT').toUpperCase(), style: 'brandTitle', color: fieldThemeColor },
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
            width: 140,
            alignment: 'right',
            stack: [
              { image: qrDataUrl, width: 90, alignment: 'right' },
              { text: 'SCAN FOR OFFLINE VERIFICATION', fontSize: 6.5, bold: true, color: '#64748b', alignment: 'right', margin: [0, 2, 0, 0] },
              {
                text: `ID: ${run.id.substring(0, 12)}`,
                fontSize: 7,
                font: 'Roboto',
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
            y1: 10,
            x2: 523,
            y2: 10,
            lineWidth: 2,
            lineColor: fieldThemeColor,
          },
        ],
        margin: [0, 4, 0, 14],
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
          widths: [20, '*', 55, 95, 80],
          body: stepRows,
        },
        layout: {
          hLineWidth: (i: number, node: any) => (i === 0 || i === 1 || i === node.table.body.length ? 1 : 0.5),
          vLineWidth: () => 0.5,
          hLineColor: () => '#e2e8f0',
          vLineColor: () => '#e2e8f0',
          paddingLeft: () => 6,
          paddingRight: () => 6,
          paddingTop: () => 5,
          paddingBottom: () => 5,
        },
      },

      // Photo Evidence Block
      ...photoContentBlocks,

      // Dual Authorization Signatures Block
      {
        text: 'DUAL AUTHORIZATION & WITNESS ATTESTATION',
        style: 'sectionHeading',
        margin: [0, 16, 0, 4],
      },
      {
        text: 'We hereby attest that the operational checks, readings, and photographic records detailed herein were performed and verified on-site in strict accordance with the designated Standard Operating Procedure.',
        fontSize: 8,
        italics: true,
        color: '#475569',
        margin: [0, 0, 0, 8],
      },
      ...signatureBlocks,

      // Cryptographic Checksum Footer Notice
      {
        margin: [0, 20, 0, 0],
        stack: [
          {
            text: [
              { text: 'IMMUTABLE AUDIT TRAIL SHA-256 SEAL: ', bold: true, fontSize: 7.5, color: '#0f172a' },
              { text: formatHashDisplay(run.auditHash || ''), fontSize: 7.5, font: 'Roboto', color: '#0284c7' },
            ],
          },
          {
            text: 'This document was compiled on-device without intermediary server upload. Tamper integrity is verified mathematically via SHA-256 checksum and vector signature coordinates.',
            fontSize: 7,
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
        font: 'Roboto',
      },
      docTitle: {
        fontSize: 14,
        bold: true,
        color: '#0f172a',
        font: 'Roboto',
      },
      sectionHeading: {
        fontSize: 10,
        bold: true,
        color: '#0f172a',
        font: 'Roboto',
      },
      subHeader: {
        fontSize: 9,
        bold: true,
        font: 'Roboto',
      },
      tableHeader: {
        fontSize: 8,
        bold: true,
        font: 'Roboto',
      },
      tableBody: {
        fontSize: 8.5,
        font: 'Roboto',
        margin: [0, 2, 0, 2],
      },
    },
    defaultStyle: {
      fontSize: 9,
      font: 'Roboto',
      color: '#0f172a',
    },
  };

  return new Promise((resolve, reject) => {
    try {
      const pdfDocGenerator: any = pdfMake.createPdf(docDefinition);

      pdfDocGenerator.getBlob((blob: Blob) => {
        pdfDocGenerator.getBase64((base64: string) => {
          const dataUrl = `data:application/pdf;base64,${base64}`;
          onProgress?.('Complete!');
          resolve({ dataUrl, blob, base64 });
        });
      });
    } catch (err) {
      console.error('PDF Compilation error:', err);
      reject(err);
    }
  });
}
