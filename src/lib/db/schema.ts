import Dexie, { type EntityTable } from 'dexie';
import { Run, PhotoEvidence, Signature, Template, UserSettings } from '../../types';
import { DEFAULT_TEMPLATES } from '../data/defaultTemplates';

export interface DbSettings {
  key: string;
  value: string;
}

export class CompylDatabase extends Dexie {
  runs!: EntityTable<Run, 'id'>;
  photos!: EntityTable<PhotoEvidence, 'id'>;
  signatures!: EntityTable<Signature, 'id'>;
  templates!: EntityTable<Template, 'id'>;
  settings!: EntityTable<DbSettings, 'key'>;

  constructor() {
    super('compyl_vault');
    this.version(1).stores({
      runs: 'id, field, status, templateId, createdAt, completedAt',
      photos: 'id, runId, stepId, takenAt',
      signatures: 'id, runId, signerRole, signedAt',
      templates: 'id, field, name, category, isDefault',
      settings: 'key',
    });
  }
}

export const db = new CompylDatabase();

// Default settings helper
export const DEFAULT_USER_SETTINGS: UserSettings = {
  selectedField: 'industrial',
  locale: 'en',
  hasCompletedOnboarding: false,
  businessName: 'Apex Industrial Services Ltd',
  businessPhone: '+255 754 892 103',
  businessEmail: 'compliance@apex-tz.com',
  businessAddress: 'Plot 44, Nyerere Road Industrial Area, Dar es Salaam, Tanzania',
  companyName: 'Apex Industrial Services Ltd',
  companyTin: '104-982-331',
  defaultInspectorName: 'Eng. Juma Rashid',
  isPro: false,
  storagePersisted: false,
};

export async function seedDefaultTemplates(): Promise<void> {
  const count = await db.templates.count();
  if (count === 0) {
    await db.templates.bulkAdd(DEFAULT_TEMPLATES);
  }
}

export async function getSettings(): Promise<UserSettings> {
  const entries = await db.settings.toArray();
  if (entries.length === 0) {
    await saveSettings(DEFAULT_USER_SETTINGS);
    return { ...DEFAULT_USER_SETTINGS };
  }

  const result: Record<string, unknown> = { ...DEFAULT_USER_SETTINGS };
  for (const item of entries) {
    try {
      result[item.key] = JSON.parse(item.value);
    } catch {
      result[item.key] = item.value;
    }
  }
  return result as unknown as UserSettings;
}

export async function saveSettings(updates: Partial<UserSettings>): Promise<void> {
  const entries: DbSettings[] = Object.entries(updates).map(([key, value]) => ({
    key,
    value: JSON.stringify(value),
  }));
  await db.settings.bulkPut(entries);
}

// Seed initial templates and settings if empty
export async function initializeDatabase(): Promise<void> {
  try {
    await seedDefaultTemplates();

    const settingsCount = await db.settings.count();
    if (settingsCount === 0) {
      await saveSettings(DEFAULT_USER_SETTINGS);
    }

    // Seed 1 completed sample run for demo showcase if runs table is empty
    const runsCount = await db.runs.count();
    if (runsCount === 0) {
      const sampleRun: Run = {
        id: 'run-demo-osha-001',
        field: 'industrial',
        templateId: 'tpl-industrial-osha-01',
        templateName: 'OSHA Workplace Safety & Machinery Inspection',
        title: 'Q3 Plant Heavy Lift & Compressor Baseline Compliance Run',
        clientOrOrgName: 'Kilimanjaro Cement Works Ltd',
        facilityOrLocation: 'Bay 4, Workshop Yard, Dar es Salaam',
        inspectorName: 'Eng. Juma Rashid',
        status: 'signed',
        createdAt: Date.now() - 3600000 * 24,
        completedAt: Date.now() - 3600000 * 22,
        notes: 'All lift hydraulic seals inspected and certified for 90-day OSHA operational permit.',
        steps: [
          {
            id: 'step-ind-1',
            label: 'Technician Personal Protective Equipment (PPE) Compliance Check',
            type: 'pass-fail',
            value: true,
            status: 'pass',
            note: 'All 8 technicians wearing steel-toe boots, helmets, and ear protection.',
          },
          {
            id: 'step-ind-2',
            label: 'Hydraulic Lift Arm Locks & Cylinder Seal Pressure Test',
            type: 'pass-fail',
            value: true,
            status: 'pass',
            note: 'Dual lock pins engaged at 1.8m elevation without drift.',
          },
          {
            id: 'step-ind-3',
            label: 'Main Air Compressor Operating Pressure Reading',
            type: 'numeric',
            unit: 'PSI',
            expectedMin: 90,
            expectedMax: 145,
            value: 128.5,
            status: 'pass',
            note: 'Cut-off valve activated cleanly at 135 PSI.',
          },
          {
            id: 'step-ind-4',
            label: 'Emergency Stop Switches & Circuit Breaker Trip Verification',
            type: 'pass-fail',
            value: true,
            status: 'pass',
          },
          {
            id: 'step-ind-5',
            label: 'Chemical & Oil Spill Kit Readiness & Disposal Bins',
            type: 'pass-fail',
            value: true,
            status: 'pass',
          },
          {
            id: 'step-ind-6',
            label: 'Compressor & Workshop Floor Visual Photo Evidence',
            type: 'photo',
            value: 'photo-attached',
            status: 'pass',
            note: 'Floor dry, spill barriers intact, warning signs posted.',
          },
          {
            id: 'step-ind-7',
            label: 'Inspector Maintenance Notes & Corrective Directives',
            type: 'text',
            value: 'Recommended scheduled oil change for compressor unit B in 45 days.',
            status: 'pass',
          },
        ],
        photos: [
          {
            id: 'photo-sample-1',
            runId: 'run-demo-osha-001',
            stepId: 'step-ind-6',
            dataUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%231a2e1d"/><rect x="20" y="20" width="560" height="360" fill="none" stroke="%234ade80" stroke-width="3" stroke-dasharray="6,6"/><text x="300" y="190" fill="%234ade80" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">WORKSHOP HYDRAULIC LIFT INSPECTED</text><text x="300" y="230" fill="%23a7f3d0" font-family="sans-serif" font-size="14" text-anchor="middle">OSHA VERIFICATION EVIDENCE • GPS: -6.8235, 39.2695</text></svg>',
            originalName: 'osha_lift_bay4.jpg',
            compressedSizeKB: 42,
            width: 600,
            height: 400,
            takenAt: Date.now() - 3600000 * 23,
            caption: 'Hydraulic lift secondary safety locks in locked position during load test.',
          },
        ],
        signatures: [
          {
            id: 'sig-sample-1',
            runId: 'run-demo-osha-001',
            signerRole: 'primary',
            roleTitle: 'Workshop Supervisor',
            roleTitleSw: 'Msimamizi wa Karakana',
            signerName: 'Eng. Juma Rashid',
            signerTitle: 'Senior Plant Supervisor',
            strokeCount: 42,
            signedAt: Date.now() - 3600000 * 22,
            locationNote: 'Dar es Salaam Workshop Station 1',
            dataUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120" viewBox="0 0 300 120"><path d="M 30 70 Q 80 20 130 60 T 210 50 T 270 80 M 60 85 L 240 85" stroke="%2310b981" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
          },
          {
            id: 'sig-sample-2',
            runId: 'run-demo-osha-001',
            signerRole: 'secondary',
            roleTitle: 'HSE Safety Inspector',
            roleTitleSw: 'Mkaguzi wa Usalama (HSE)',
            signerName: 'Baraka M. Mushi',
            signerTitle: 'Certified OSHA Auditor #TZ-9921',
            strokeCount: 38,
            signedAt: Date.now() - 3600000 * 22 + 60000,
            locationNote: 'Dar es Salaam Workshop Station 1',
            dataUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120" viewBox="0 0 300 120"><path d="M 40 80 Q 90 30 140 70 T 220 40 T 280 75 M 100 40 L 100 90" stroke="%23059669" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
          },
        ],
        auditHash: '8f92a4e10b2c45d3e712a89f9213456789abcdef0123456789abcdef01234567',
      };
      await db.runs.add(sampleRun);
    }
  } catch (err) {
    console.error('Failed to initialize database:', err);
  }
}
