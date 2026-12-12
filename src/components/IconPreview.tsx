import { useEffect, useRef } from 'react';
import { IconStyleConfig } from '../types/project';
import { renderLauncherIconCanvas } from '../utils/iconGenerator';

interface IconPreviewProps {
  icon: IconStyleConfig;
  appName: string;
  onChange: (next: IconStyleConfig) => void;
}

const COLOR_PRESETS = [
  { label: 'Zamrud', bg: '#0F766E', accent: '#FDE68A' },
  { label: 'Biru Langit', bg: '#1D4ED8', accent: '#BFDBFE' },
  { label: 'Senja', bg: '#B45309', accent: '#FEF3C7' },
  { label: 'Nila', bg: '#4338CA', accent: '#E0E7FF' },
  { label: 'Merah Marun', bg: '#9F1239', accent: '#FFE4E6' },
];

const MOTIF_OPTIONS: Array<{ id: IconStyleConfig['motif']; label: string }> = [
  { id: 'crescent', label: 'Bulan Sabit' },
  { id: 'book', label: 'Buku Jurnal' },
  { id: 'shield', label: 'Lencana' },
];

export function IconPreview({ icon, appName, onChange }: IconPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const target = canvasRef.current;
    if (!target) return;
    const rendered = renderLauncherIconCanvas(icon, 160, false);
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(rendered, 0, 0);
    }
  }, [icon]);

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center gap-4">
        <div className="shrink-0 flex flex-col items-center gap-1.5">
          <canvas
            ref={canvasRef}
            width={160}
            height={160}
            aria-label={`Pratinjau ikon ${appName}`}
            className="w-16 h-16 rounded-2xl shadow-sm"
          />
          <span className="text-[11px] text-slate-500 max-w-[76px] truncate">
            {appName || 'Aplikasi'}
          </span>
        </div>

        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <label
              htmlFor="icon-initials"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Inisial Ikon (1–3 Huruf)
            </label>
            <input
              id="icon-initials"
              type="text"
              maxLength={3}
              value={icon.initials}
              onChange={(e) =>
                onChange({ ...icon, initials: e.target.value.toUpperCase() })
              }
              placeholder="RH"
              className="w-28 min-h-[44px] px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Simbol Ikon
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MOTIF_OPTIONS.map((opt) => {
                const active = icon.motif === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...icon, motif: opt.id })}
                    className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium text-slate-700 mb-1.5">
          Warna Latar Peluncur (PNG mipmap otomatis dibuat)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {COLOR_PRESETS.map((preset) => {
            const active = icon.bgColor.toLowerCase() === preset.bg.toLowerCase();
            return (
              <button
                key={preset.bg}
                type="button"
                onClick={() =>
                  onChange({
                    ...icon,
                    bgColor: preset.bg,
                    accentColor: preset.accent,
                  })
                }
                aria-label={`Pilih warna ${preset.label}`}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-teal-700 bg-teal-50/70 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-md shrink-0 border border-black/10"
                  style={{ backgroundColor: preset.bg }}
                  aria-hidden="true"
                />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
