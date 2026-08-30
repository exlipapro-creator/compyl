import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Crown,
  Sparkles,
  CheckCircle2,
  Phone,
  ShieldCheck,
  Zap,
  ArrowRight,
  Loader2,
  X,
  Lock,
} from 'lucide-react';
import { UserSettings } from '../../types';
import { getTranslation } from '../../lib/i18n';
import { initiateAzamPayUSSD } from '../../lib/payment/azampay';
import { generateOfflineLicenseKey } from '../../lib/crypto/license';

interface ProUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpgradeSuccess: (licenseKey: string, expiresAt?: number) => void;
}

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpgradeSuccess,
}) => {
  const locale = settings.locale || 'en';
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly');
  const [phoneNumber, setPhoneNumber] = useState('0754123456');
  const [provider, setProvider] = useState<'M-Pesa' | 'Tigo Pesa' | 'Airtel Money' | 'Halopesa'>('M-Pesa');
  const [isProcessing, setIsProcessing] = useState(false);
  const [ussdStatus, setUssdStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleInitiatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setUssdStatus('Sending USSD Push to your mobile device...');

    const amount = selectedPlan === 'monthly' ? 2000 : 20000;
    const durationDays = selectedPlan === 'monthly' ? 30 : 365;

    try {
      const response = await initiateAzamPayUSSD({
        phoneNumber,
        amount,
        currency: 'TZS',
        provider,
      });

      setUssdStatus(response.message);

      // Simulate USSD approval & generate offline license key
      setTimeout(() => {
        const generatedKey = generateOfflineLicenseKey(selectedPlan === 'monthly' ? 'monthly' : 'annual', durationDays);
        const expiresAt = Date.now() + durationDays * 24 * 60 * 60 * 1000;

        onUpgradeSuccess(generatedKey, expiresAt);
        confetti({ particleCount: 100, spread: 80 });
        setIsProcessing(false);
        setUssdStatus(null);
        onClose();
      }, 2500);
    } catch (err) {
      console.error(err);
      setIsProcessing(false);
      setUssdStatus('Payment request failed. Please check network.');
    }
  };

  const handleInstantDemoUnlock = () => {
    const key = generateOfflineLicenseKey('lifetime');
    onUpgradeSuccess(key);
    confetti({ particleCount: 100, spread: 80 });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl p-6 sm:p-7 space-y-6 shadow-2xl relative overflow-hidden">
        {/* Decorative Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
            <Crown className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white font-display">
            {t('upgradeToPro')}
          </h2>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            {t('proFeatureList')}
          </p>
        </div>

        {/* Pro Feature Checklist */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span><strong>White-Label Binders:</strong> Remove all COMPYL watermarks</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span><strong>Custom Business Branding:</strong> Embed your company logo & TIN</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span><strong>Unlimited Audits:</strong> Compile unrestricted PDF binders</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span><strong>Offline HMAC Key:</strong> 100% functional without internet connectivity</span>
          </div>
        </div>

        {/* Pricing Selection */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSelectedPlan('monthly')}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              selectedPlan === 'monthly'
                ? 'border-amber-500 bg-amber-500/10 text-white'
                : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Monthly Pro
            </div>
            <div className="text-lg font-extrabold text-white font-display mt-0.5">
              TSh 2,000
            </div>
            <div className="text-[10px] text-slate-400 font-mono">~$0.80 / Month</div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('annual')}
            className={`p-3.5 rounded-xl border text-left transition-all relative ${
              selectedPlan === 'annual'
                ? 'border-amber-500 bg-amber-500/10 text-white'
                : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700'
            }`}
          >
            <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500 text-black uppercase font-mono">
              Save 17%
            </span>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Annual Pro
            </div>
            <div className="text-lg font-extrabold text-white font-display mt-0.5">
              TSh 20,000
            </div>
            <div className="text-[10px] text-slate-400 font-mono">~$8.00 / Year</div>
          </button>
        </div>

        {/* Payment Form (AzamPay USSD) */}
        <form onSubmit={handleInitiatePayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
              <span>{t('mobileNetworkLabel')}</span>
              <span className="text-[10px] text-slate-400 font-mono">AzamPay Push</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['M-Pesa', 'Tigo Pesa', 'Airtel Money', 'Halopesa'] as const).map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setProvider(net)}
                  className={`py-2 px-1 text-[11px] font-bold rounded-lg border text-center transition-all ${
                    provider === net
                      ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  {net}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {t('phonePlaceholder')}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="0754 123 456"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {ussdStatus && (
            <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{ussdStatus}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isProcessing}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95 transition-all font-display disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Waiting for USSD PIN Approval...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 fill-black" />
                <span>{t('payBtn')} ({selectedPlan === 'monthly' ? 'TSh 2,000' : 'TSh 20,000'})</span>
              </>
            )}
          </button>
        </form>

        {/* 1-Click Sandbox / Demo Unlock Option */}
        <div className="pt-2 text-center border-t border-slate-800/80">
          <button
            type="button"
            onClick={handleInstantDemoUnlock}
            className="text-[11px] text-slate-400 hover:text-emerald-400 transition-colors font-mono underline"
          >
            Instant Offline Demo Unlock (Developer Sandbox)
          </button>
        </div>
      </div>
    </div>
  );
};
