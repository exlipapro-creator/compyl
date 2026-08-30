import React, { useState, useRef } from 'react';
import { Camera, Upload, Trash2, CheckCircle2, Loader2, Image as ImageIcon } from 'lucide-react';
import { compressImage, CompressResult } from '../../lib/image/compress';

interface PhotoCaptureProps {
  onPhotoCaptured: (photo: {
    dataUrl: string;
    sizeKB: number;
    width: number;
    height: number;
    originalName: string;
  }) => void;
  currentPhotoUrl?: string;
  onRemovePhoto?: () => void;
  label?: string;
  locale?: 'en' | 'sw';
}

export const PhotoCapture: React.FC<PhotoCaptureProps> = ({
  onPhotoCaptured,
  currentPhotoUrl,
  onRemovePhoto,
  label,
  locale = 'en',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [lastResult, setLastResult] = useState<CompressResult | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressing(true);
      const result = await compressImage(file, (msg) => setProgressMsg(msg));
      setLastResult(result);
      onPhotoCaptured({
        dataUrl: result.dataUrl,
        sizeKB: result.sizeKB,
        width: result.width,
        height: result.height,
        originalName: file.name,
      });
    } catch (err) {
      console.error('Compression error:', err);
      alert(locale === 'sw' ? 'Hitilafu ya kupunguza ukubwa wa picha' : 'Failed to compress photo');
    } finally {
      setCompressing(false);
      setProgressMsg('');
      if (e.target) e.target.value = '';
    }
  };

  return (
    <div className="w-full space-y-2">
      {label && <label className="block text-xs font-semibold text-slate-300">{label}</label>}

      {currentPhotoUrl ? (
        <div className="relative rounded-lg border border-emerald-500/30 bg-slate-900/90 p-2 overflow-hidden">
          <div className="flex items-center gap-3">
            <img
              src={currentPhotoUrl}
              alt="Evidence preview"
              className="w-20 h-20 object-cover rounded-md border border-slate-700 bg-black"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {locale === 'sw' ? 'Picha ya Ushahidi Imepakiwa' : 'Photo Evidence Attached'}
              </div>
              <div className="text-[11px] text-slate-400">
                {lastResult
                  ? `${lastResult.width}×${lastResult.height}px • ${lastResult.sizeKB} KB (Reduced ${lastResult.compressionRatio}%)`
                  : '<250 KB Compressed JPEG'}
              </div>
              <div className="text-[10px] text-emerald-500/80 font-mono">
                COMPYL CANV-COMPRESS TARGET MET
              </div>
            </div>
            {onRemovePhoto && (
              <button
                type="button"
                onClick={onRemovePhoto}
                className="p-2 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                title="Remove photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border-2 border-dashed border-slate-700 bg-slate-950/40 p-4 transition-all hover:border-slate-600">
          {compressing ? (
            <div className="flex flex-col items-center justify-center py-4 space-y-2">
              <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
              <div className="text-xs font-medium text-emerald-300">{progressMsg}</div>
              <div className="text-[10px] text-slate-400">
                {locale === 'sw'
                  ? 'Inalenga chini ya 250KB kwa viwango vya simu'
                  : 'Targeting <250KB off-thread canvas rendering'}
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              {/* Native Camera Trigger */}
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="w-full sm:w-auto min-h-[48px] px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-medium text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Camera className="w-4 h-4" />
                {locale === 'sw' ? 'Piga Picha ya Ushahidi' : 'Take Camera Photo'}
              </button>

              {/* Gallery / File Picker */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto min-h-[48px] px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:scale-98 text-slate-200 font-medium text-xs flex items-center justify-center gap-2 border border-slate-700 transition-all"
              >
                <Upload className="w-4 h-4" />
                {locale === 'sw' ? 'Chagua Kutoka Faili' : 'Select from Files'}
              </button>

              {/* Hidden file inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
