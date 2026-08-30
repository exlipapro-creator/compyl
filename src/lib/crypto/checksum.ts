import { Run } from '../../types';

/**
 * Computes cryptographic SHA-256 checksum over the audit payload
 * Used for tamper-evident document validation & QR codes
 */
export async function computeAuditHash(run: Run): Promise<string> {
  const payloadToHash = {
    id: run.id,
    field: run.field,
    templateId: run.templateId,
    title: run.title,
    client: run.clientOrOrgName,
    facility: run.facilityOrLocation,
    inspector: run.inspectorName,
    createdAt: run.createdAt,
    completedAt: run.completedAt || Date.now(),
    steps: run.steps.map((s) => ({
      id: s.id,
      label: s.label,
      type: s.type,
      value: s.value,
      status: s.status,
      note: s.note,
    })),
    signatures: run.signatures.map((sig) => ({
      role: sig.signerRole,
      name: sig.signerName,
      signedAt: sig.signedAt,
      strokeCount: sig.strokeCount,
    })),
  };

  const jsonString = JSON.stringify(payloadToHash);
  const encoder = new TextEncoder();
  const data = encoder.encode(jsonString);

  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  return hashHex;
}

/**
 * Formats a SHA-256 hash into human-readable 4-character chunked format
 */
export function formatHashDisplay(hash: string): string {
  if (!hash) return '';
  return hash.match(/.{1,4}/g)?.join(' ') || hash;
}
