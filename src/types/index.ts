export type OperationalField = 'industrial' | 'managed-it' | 'academic' | 'real-estate';

export type StepType = 'pass-fail' | 'numeric' | 'text' | 'photo';

export interface Step {
  id: string;
  label: string;
  labelSw?: string;
  type: StepType;
  required?: boolean;
  unit?: string;
  expectedMin?: number;
  expectedMax?: number;
  value?: string | number | boolean | null;
  photoId?: string;
  photoDataUrl?: string;
  note?: string;
  status?: 'pass' | 'fail' | 'pending';
}

export interface PhotoEvidence {
  id: string;
  runId: string;
  stepId?: string;
  dataUrl: string;
  originalName: string;
  compressedSizeKB: number;
  width: number;
  height: number;
  takenAt: number;
  caption?: string;
}

export interface Signature {
  id: string;
  runId: string;
  signerRole: 'primary' | 'secondary';
  roleTitle: string;
  roleTitleSw?: string;
  signerName: string;
  signerTitle?: string;
  dataUrl: string;
  strokeCount: number;
  signedAt: number;
  locationNote?: string;
}

export interface Run {
  id: string;
  field: OperationalField;
  templateId: string;
  templateName: string;
  title: string;
  clientOrOrgName: string;
  facilityOrLocation: string;
  inspectorName: string;
  status: 'active' | 'signed' | 'compiled';
  steps: Step[];
  photos: PhotoEvidence[];
  signatures: Signature[];
  auditHash?: string;
  pdfBase64?: string;
  createdAt: number;
  completedAt?: number;
  notes?: string;
}

export interface Template {
  id: string;
  field: OperationalField;
  name: string;
  nameSw: string;
  description: string;
  descriptionSw: string;
  version: string;
  primaryRoleTitle: string;
  primaryRoleTitleSw: string;
  secondaryRoleTitle: string;
  secondaryRoleTitleSw: string;
  steps: Omit<Step, 'value' | 'photoId' | 'photoDataUrl' | 'note' | 'status'>[];
  isDefault?: boolean;
  category: string;
  createdAt: number;
}

export interface UserSettings {
  selectedField: OperationalField;
  locale: 'en' | 'sw';
  hasCompletedOnboarding?: boolean;
  businessName?: string;
  businessPhone?: string;
  businessEmail?: string;
  businessLogoUrl?: string;
  businessAddress?: string;
  companyName?: string;
  companyTin?: string;
  companyLogoUrl?: string;
  defaultInspectorName?: string;
  isPro: boolean;
  licenseKey?: string;
  licensePhone?: string;
  licenseExpiresAt?: number;
  storagePersisted: boolean;
}

export type ViewScreen =
  | 'onboarding'
  | 'dashboard'
  | 'templates'
  | 'template-builder'
  | 'run-workspace'
  | 'signoff'
  | 'pdf-preview'
  | 'settings'
  | 'upgrade'
  | 'admin-vault';
