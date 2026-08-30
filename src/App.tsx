/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ViewScreen, UserSettings, Template, Run } from './types';
import { db, seedDefaultTemplates, getSettings, saveSettings } from './lib/db/schema';
import { Header } from './components/layout/Header';
import { OnboardingView } from './components/views/OnboardingView';
import { DashboardView } from './components/views/DashboardView';
import { TemplatesView } from './components/views/TemplatesView';
import { TemplateBuilderView } from './components/views/TemplateBuilderView';
import { RunWorkspaceView } from './components/views/RunWorkspaceView';
import { DualSignoffView } from './components/views/DualSignoffView';
import { PDFPreviewView } from './components/views/PDFPreviewView';
import { SettingsView } from './components/views/SettingsView';
import { AdminVaultView } from './components/views/AdminVaultView';
import { ProUpgradeModal } from './components/views/ProUpgradeModal';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewScreen>('dashboard');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState<boolean>(false);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  // Initialize DB and settings on startup
  useEffect(() => {
    async function init() {
      try {
        await seedDefaultTemplates();
        const loadedSettings = await getSettings();

        // Check if persistent storage is already granted
        if ('storage' in navigator && 'persisted' in navigator.storage) {
          const isPersisted = await navigator.storage.persisted();
          loadedSettings.storagePersisted = isPersisted;
        }

        setSettings(loadedSettings);

        // If user hasn't completed onboarding, show onboarding
        if (!loadedSettings.hasCompletedOnboarding) {
          setCurrentView('onboarding');
        }
      } catch (err) {
        console.error('App initialization error:', err);
      } finally {
        setIsInitializing(false);
      }
    }
    init();
  }, []);

  const handleUpdateSettings = async (updates: Partial<UserSettings>) => {
    if (!settings) return;
    const updated = { ...settings, ...updates };
    setSettings(updated);
    await saveSettings(updates);
  };

  const handleStartNewRunFromTemplate = async (template: Template) => {
    if (!settings) return;

    const newRun: Run = {
      id: `run-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      field: template.field,
      templateId: template.id,
      templateName: settings.locale === 'sw' ? template.nameSw || template.name : template.name,
      title: `${settings.locale === 'sw' ? template.nameSw || template.name : template.name} #${new Date().toLocaleDateString()}`,
      clientOrOrgName: settings.companyName || '',
      facilityOrLocation: 'Facility Site A',
      inspectorName: settings.defaultInspectorName || 'Lead Inspector',
      createdAt: Date.now(),
      status: 'active',
      steps: template.steps.map((s) => ({
        id: s.id,
        label: s.label,
        labelSw: s.labelSw,
        type: s.type,
        required: s.required,
        unit: s.unit,
        expectedMin: s.expectedMin,
        expectedMax: s.expectedMax,
        status: 'pending',
      })),
      photos: [],
      signatures: [],
    };

    await db.runs.add(newRun);
    setActiveRunId(newRun.id);
    setCurrentView('run-workspace');
  };

  const handleResumeRun = (runId: string) => {
    setActiveRunId(runId);
    setCurrentView('run-workspace');
  };

  const handleOpenSignoff = (runId: string) => {
    setActiveRunId(runId);
    setCurrentView('signoff');
  };

  const handlePreviewPDF = (runId: string) => {
    setActiveRunId(runId);
    setCurrentView('pdf-preview');
  };

  const handleUpgradeSuccess = (licenseKey: string, expiresAt?: number) => {
    handleUpdateSettings({
      isPro: true,
      licenseKey,
      licenseExpiresAt: expiresAt,
    });
  };

  if (isInitializing || !settings) {
    return (
      <div className="min-h-screen bg-[#090f0a] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center font-bold text-black font-display text-lg animate-pulse">
          C
        </div>
        <div className="text-xs text-slate-400 font-mono">Initializing COMPYL Engine...</div>
      </div>
    );
  }

  // Render Onboarding if requested or not finished
  if (currentView === 'onboarding') {
    return (
      <OnboardingView
        settings={settings}
        onSelectField={(field) => handleUpdateSettings({ selectedField: field })}
        onCompleteOnboarding={() => {
          handleUpdateSettings({ hasCompletedOnboarding: true });
          setCurrentView('dashboard');
        }}
        onToggleLocale={() =>
          handleUpdateSettings({ locale: settings.locale === 'en' ? 'sw' : 'en' })
        }
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#090f0a] text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-black">
      {/* Top Header */}
      <Header
        currentView={currentView}
        onNavigate={(view) => {
          if (view === 'template-builder') setEditingTemplate(null);
          setCurrentView(view);
        }}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
      />

      {/* Main Viewport */}
      <main className="flex-1">
        {currentView === 'dashboard' && (
          <DashboardView
            settings={settings}
            onStartNewRun={handleStartNewRunFromTemplate}
            onResumeRun={handleResumeRun}
            onOpenSignoff={handleOpenSignoff}
            onPreviewPDF={handlePreviewPDF}
            onOpenTemplates={() => setCurrentView('templates')}
            onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
          />
        )}

        {currentView === 'templates' && (
          <TemplatesView
            settings={settings}
            onStartRunFromTemplate={handleStartNewRunFromTemplate}
            onCreateNewTemplate={() => {
              setEditingTemplate(null);
              setCurrentView('template-builder');
            }}
            onEditTemplate={(tpl) => {
              setEditingTemplate(tpl);
              setCurrentView('template-builder');
            }}
          />
        )}

        {currentView === 'template-builder' && (
          <TemplateBuilderView
            settings={settings}
            editingTemplate={editingTemplate}
            onBack={() => setCurrentView('templates')}
            onSaved={() => setCurrentView('templates')}
          />
        )}

        {currentView === 'run-workspace' && activeRunId && (
          <RunWorkspaceView
            runId={activeRunId}
            settings={settings}
            onBack={() => setCurrentView('dashboard')}
            onProceedToSignoff={(id) => {
              setActiveRunId(id);
              setCurrentView('signoff');
            }}
            onPreviewPDF={(id) => {
              setActiveRunId(id);
              setCurrentView('pdf-preview');
            }}
          />
        )}

        {currentView === 'signoff' && activeRunId && (
          <DualSignoffView
            runId={activeRunId}
            settings={settings}
            onBack={() => setCurrentView('run-workspace')}
            onSignoffComplete={(id) => {
              setActiveRunId(id);
              setCurrentView('pdf-preview');
            }}
          />
        )}

        {currentView === 'pdf-preview' && activeRunId && (
          <PDFPreviewView
            runId={activeRunId}
            settings={settings}
            onBack={() => setCurrentView('dashboard')}
            onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
          />
        )}

        {currentView === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
          />
        )}

        {currentView === 'admin-vault' && (
          <AdminVaultView
            settings={settings}
            onStartRunFromTemplate={handleStartNewRunFromTemplate}
            onPreviewPDF={handlePreviewPDF}
          />
        )}
      </main>

      {/* Pro Upgrade & AzamPay Checkout Modal */}
      <ProUpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        settings={settings}
        onUpgradeSuccess={handleUpgradeSuccess}
      />
    </div>
  );
}
