import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Type } from 'lucide-react';

interface SignaturePadProps {
  onChange: (pngDataUrl: string | null) => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'draw' | 'type'>('draw');
  const [inkColor, setInkColor] = useState('#0F172A');
  const [typedName, setTypedName] = useState('A. Rahman');
  const [hasDrawn, setHasDrawn] = useState(false);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  const emitCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onChange(canvas.toDataURL('image/png'));
  };

  // Render typed cursive signature onto offscreen/visible canvas
  useEffect(() => {
    if (mode !== 'type') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const trimmed = typedName.trim();
    if (!trimmed) {
      onChange(null);
      return;
    }

    ctx.fillStyle = inkColor;
    ctx.font = 'italic 600 44px "Brush Script MT", "Segoe Script", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(trimmed, canvas.width / 2, canvas.height / 2);
    emitCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, typedName, inkColor]);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPosRef.current = getPointerPos(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || mode !== 'draw') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPosRef.current) return;

    const pos = getPointerPos(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    lastPosRef.current = pos;
    if (!hasDrawn) setHasDrawn(true);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPosRef.current = null;
    emitCanvas();
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
    if (mode === 'type') {
      setTypedName('');
    }
    onChange(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 flex-1">
          <button
            type="button"
            onClick={() => {
              setMode('draw');
              const canvas = canvasRef.current;
              const ctx = canvas?.getContext('2d');
              if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
              setHasDrawn(false);
              onChange(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'draw' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <PenTool className="w-3 h-3" />
            <span>Draw</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('type')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'type' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Type className="w-3 h-3" />
            <span>Type</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
        >
          <Eraser className="w-3 h-3" />
          <span>Clear</span>
        </button>
      </div>

      {mode === 'type' && (
        <input
          type="text"
          value={typedName}
          onChange={(e) => setTypedName(e.target.value)}
          placeholder="Type your signature..."
          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
        />
      )}

      <div className="relative bg-white border border-slate-300 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={380}
          height={130}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-28 touch-none block ${
            mode === 'draw' ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />
        <div className="pointer-events-none absolute inset-x-4 bottom-4 border-b border-dashed border-slate-200" />
        {mode === 'draw' && !hasDrawn && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
            Draw signature here with mouse or finger
          </span>
        )}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-600">Pen Ink</span>
        <div className="flex items-center gap-2">
          {[
            { hex: '#0F172A', label: 'Obsidian Black' },
            { hex: '#1D4ED8', label: 'Royal Blue' },
            { hex: '#C81E3A', label: 'Crimson Red' },
          ].map((c) => (
            <button
              key={c.hex}
              type="button"
              aria-label={c.label}
              onClick={() => setInkColor(c.hex)}
              style={{ backgroundColor: c.hex }}
              className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                inkColor === c.hex ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
