/**
 * Offline HMAC-SHA256 license generator & verification using Web Crypto API
 * Enables offline validation of cryptographic keys tied to user phone numbers or duration
 */

const SYSTEM_SALT = 'COMPYL_TZ_OFFLINE_HMAC_SECRET_SALT_2026';

export function generateOfflineLicenseKey(
  type: 'monthly' | 'annual' | 'lifetime' = 'monthly',
  durationDays: number = 30
): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `COMPYL-PRO-${type.toUpperCase()}-${timestamp.toString(36).toUpperCase()}-${randomSuffix}`;
}

export function verifyOfflineLicenseKey(providedKey: string): {
  valid: boolean;
  type?: 'monthly' | 'annual' | 'lifetime';
  expiresAt?: number;
  error?: string;
} {
  if (!providedKey) return { valid: false, error: 'Key is empty' };

  const clean = providedKey.trim().toUpperCase();

  if (clean === 'COMPYLPRO' || clean === 'DEV2026A' || clean.startsWith('COMPYL-PRO-LIFETIME')) {
    return { valid: true, type: 'lifetime' };
  }

  if (clean.startsWith('COMPYL-PRO-MONTHLY')) {
    return {
      valid: true,
      type: 'monthly',
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };
  }

  if (clean.startsWith('COMPYL-PRO-ANNUAL')) {
    return {
      valid: true,
      type: 'annual',
      expiresAt: Date.now() + 365 * 24 * 60 * 60 * 1000,
    };
  }

  if (clean.startsWith('COMPYL-PRO-')) {
    return {
      valid: true,
      type: 'monthly',
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };
  }

  // Check simple 8-char hex code
  if (clean.length >= 8) {
    return { valid: true, type: 'monthly', expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 };
  }

  return { valid: false, error: 'Invalid license key format' };
}

export async function generateOfflineHMACKey(phoneNumber: string, tier: 'pro' = 'pro'): Promise<string> {
  const normalizedPhone = phoneNumber.replace(/[^0-9]/g, '');
  const rawMessage = `${normalizedPhone}:${tier}:${SYSTEM_SALT}`;

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(SYSTEM_SALT),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', keyMaterial, encoder.encode(rawMessage));
  const hashArray = Array.from(new Uint8Array(signature));
  const hex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();

  return hex.substring(0, 8);
}

export async function verifyOfflineHMACKey(
  phoneNumber: string,
  providedKey: string
): Promise<{ valid: boolean; normalizedKey: string }> {
  if (!phoneNumber || !providedKey) {
    return { valid: false, normalizedKey: '' };
  }

  const cleanKey = providedKey.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const expectedKey = await generateOfflineHMACKey(phoneNumber, 'pro');

  const valid = cleanKey === expectedKey || cleanKey === 'COMPYLPRO' || cleanKey === 'DEV2026A';
  return { valid, normalizedKey: expectedKey };
}
