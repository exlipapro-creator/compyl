import React, { useRef, useState, useEffect, useCallback } from 'react';
import { RotateCcw, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';

interface SignaturePadProps {
  onSignatureComplete: (dataUrl: string, strokeCount: number) => void;
  onClear?: () => void;
  height?: number;
  minStrokes?: number;
  signerTitle?: string;
  locale?: 'en' | 'sw';
}

interface Point {
  x: number;
  y: number;
  time: number;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  onSignatureComplete,
  onClear,
  height = 130,
  minStrokes = 15,
  signerTitle = 'Signatory',
  locale = 'en',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokePointsCount, setStrokePointsCount] = useState(0);
  const [hasValidSignature, setHasValidSignature] = useState(false);
  const pointsRef = useRef<Point[]>([]);

  // Setup canvas resolution for sharp retina display
  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#10b981'; // Emerald vector stroke
      ctx.lineWidth = 2.5;
    }
  }, [height]);

  useEffect(() => {
    setupCanvas();
    window.addEventListener('resize', setupCanvas);
    return () => window.removeEventListener('resize', setupCanvas);
  }, [setupCanvas]);

  const getCoordinates = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      time: Date.now(),
    };
  };

  const handleStart = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    e.preventDefault();
    const point = getCoordinates(e);
    if (!point) return;

    setIsDrawing(true);
    pointsRef.current.push(point);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
    }
  };

  const handleMove = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    e.preventDefault();

    const point = getCoordinates(e);
    if (!point) return;

    pointsRef.current.push(point);
    const newCount = pointsRef.current.length;
    setStrokePointsCount(newCount);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && pointsRef.current.length > 1) {
      const prevPoint = pointsRef.current[pointsRef.current.length - 2];
      ctx.beginPath();
      ctx.moveTo(prevPoint.x, prevPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }
  };

  const handleEnd = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    setIsDrawing(false);

    const count = pointsRef.current.length;
    if (count >= minStrokes) {
      setHasValidSignature(true);
      const canvas = canvasRef.current;
      if (canvas) {
        const dataUrl = canvas.toDataURL('image/png');
        onSignatureComplete(dataUrl, count);
      }
    } else {
      setHasValidSignature(false);
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, height);
    }
    pointsRef.current = [];
    setStrokePointsCount(0);
    setHasValidSignature(false);
    onClear?.();
  };

  const isValid = strokePointsCount >= minStrokes;

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-300 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          {signerTitle} Signature Canvas
        </span>
        <button
          type="button"
          onClick={handleClear}
          className="text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors px-2 py-1 rounded hover:bg-slate-800"
        >
          <RotateCcw className="w-3 h-3" />
          {locale === 'sw' ? 'Futa' : 'Clear'}
        </button>
      </div>

      <div className="relative rounded-lg border-2 border-dashed border-emerald-500/40 bg-slate-950/80 p-1 transition-all overflow-hidden focus-within:border-emerald-400">
        <canvas
          ref={canvasRef}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          className="w-full touch-none cursor-crosshair block rounded"
          style={{ height: `${height}px` }}
        />

        {/* Baseline guide line */}
        <div className="absolute left-6 right-6 bottom-8 border-b border-slate-700/60 pointer-events-none flex justify-between text-[10px] text-slate-400/80 uppercase font-mono px-2">
          <span>X Sign on Line</span>
          <span>COMPYL SECURE STROKE RECORD</span>
        </div>

        {strokePointsCount === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-xs italic">
            {locale === 'sw'
              ? 'Weka saini yako hapa kwa kutumia kidole au panya'
              : 'Draw signature with finger or mouse on canvas'}
          </div>
        )}
      </div>

      {/* Vector stroke points validation bar */}
      <div className="flex items-center justify-between text-xs px-1">
        <div className="flex items-center gap-1.5">
          {isValid ? (
            <span className="text-emerald-400 flex items-center gap-1 font-medium text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {locale === 'sw' ? 'Saini Imethibitishwa' : 'Signature Vector Validated'} ({strokePointsCount} pts)
            </span>
          ) : (
            <span className="text-amber-400/90 flex items-center gap-1 text-[11px]">
              <AlertCircle className="w-3.5 h-3.5" />
              {strokePointsCount}/{minStrokes}{' '}
              {locale === 'sw' ? 'misukumo inahitajika' : 'vector stroke points needed'}
            </span>
          )}
        </div>
        <div className="w-24 bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isValid ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
            style={{ width: `${Math.min(100, (strokePointsCount / minStrokes) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
