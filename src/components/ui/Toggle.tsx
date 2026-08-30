import React from 'react';
import { Check, X } from 'lucide-react';

interface PassFailToggleProps {
  value?: boolean | null;
  onChange: (val: boolean) => void;
  locale?: 'en' | 'sw';
}

export const PassFailToggle: React.FC<PassFailToggleProps> = ({
  value,
  onChange,
  locale = 'en',
}) => {
  const isPass = value === true;
  const isFail = value === false;

  return (
    <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
      <button
        type="button"
        onClick={() => onChange(true)}
        className={`min-h-[48px] px-4 py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 border transition-all active:scale-95 ${
          isPass
            ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-950/50'
            : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:border-emerald-500/50 hover:bg-slate-800'
        }`}
      >
        <Check className={`w-4 h-4 ${isPass ? 'text-white' : 'text-emerald-400'}`} />
        <span>{locale === 'sw' ? 'IMEFAULU' : 'PASS'}</span>
      </button>

      <button
        type="button"
        onClick={() => onChange(false)}
        className={`min-h-[48px] px-4 py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 border transition-all active:scale-95 ${
          isFail
            ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-950/50'
            : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:border-rose-500/50 hover:bg-slate-800'
        }`}
      >
        <X className={`w-4 h-4 ${isFail ? 'text-white' : 'text-rose-400'}`} />
        <span>{locale === 'sw' ? 'IMEFELI' : 'FAIL'}</span>
      </button>
    </div>
  );
};
