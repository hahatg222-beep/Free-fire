import { useRef, useState } from 'react';
import { RotateCcw, Save, X } from 'lucide-react';
import {
  HUD_CONTROL_LABELS,
  clampButtonTransform,
  createDefaultHudLayout,
  type HudControlKey,
  type HudLayoutConfig,
} from '../game/layout';
import type { GraphicsQuality } from '../game/types';

const GFX_OPTIONS: Array<{ id: GraphicsQuality; label: string; hint: string }> = [
  { id: 'low', label: 'Mượt', hint: 'Giảm lag · không bóng' },
  { id: 'medium', label: 'Chuẩn', hint: 'Cân bằng đẹp & mượt' },
  { id: 'high', label: 'Cao', hint: 'Bóng nét · đầy đủ chi tiết' },
];

const CONTROL_KEYS: HudControlKey[] = ['skill', 'medkit', 'gloo', 'crouch', 'jump', 'fire', 'reload'];

const CONTROL_BADGE_COLORS: Record<HudControlKey, string> = {
  skill: '#0ea5e9',
  medkit: '#22c55e',
  gloo: '#38bdf8',
  crouch: '#a855f7',
  jump: '#94a3b8',
  fire: '#ef4444',
  reload: '#f59e0b',
};

const SHORT_CONTROL_LABELS: Record<HudControlKey, string> = {
  skill: 'Kỹ năng',
  medkit: 'Máu',
  gloo: 'Keo',
  crouch: 'Ngồi',
  jump: 'Nhảy',
  fire: 'Bắn',
  reload: 'Nạp',
};

interface SettingsModalProps {
  layout: HudLayoutConfig;
  onSave: (next: HudLayoutConfig) => void;
  onClose: () => void;
}

export function SettingsModal({ layout, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<HudLayoutConfig>(() => ({
    sensitivity: layout.sensitivity,
    graphicsQuality: layout.graphicsQuality,
    buttons: { ...layout.buttons },
  }));
  const [selectedKey, setSelectedKey] = useState<HudControlKey>('fire');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingKeyRef = useRef<HudControlKey | null>(null);

  const selectedTransform = draft.buttons[selectedKey];

  const updateButtonFromPointer = (clientX: number, clientY: number, key: HudControlKey) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const rawYPct = ((clientY - rect.top) / Math.max(1, rect.height)) * 100;
    const yPct = (rawYPct - 34) / 1.45 + 50;
    setDraft((prev) => ({
      ...prev,
      buttons: {
        ...prev.buttons,
        [key]: clampButtonTransform({
          ...prev.buttons[key],
          xPct,
          yPct,
        }),
      },
    }));
  };

  const handleScaleChange = (value: number) => {
    setDraft((prev) => ({
      ...prev,
      buttons: {
        ...prev.buttons,
        [selectedKey]: clampButtonTransform({
          ...prev.buttons[selectedKey],
          scale: value,
        }),
      },
    }));
  };

  const handleOpacityChange = (value: number) => {
    setDraft((prev) => ({
      ...prev,
      buttons: {
        ...prev.buttons,
        [selectedKey]: clampButtonTransform({
          ...prev.buttons[selectedKey],
          opacity: value,
        }),
      },
    }));
  };

  const handleReset = () => {
    setDraft(createDefaultHudLayout());
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between p-2.5 sm:p-4 select-none"
      style={{ backgroundColor: 'rgba(6, 11, 18, 0.94)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt và tùy chỉnh nút tự do"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-white leading-tight">
            Cài đặt &amp; Tùy chỉnh nút tự do
          </h2>
          <p className="hidden sm:block text-[11px] text-white/70">
            Kéo thả trực tiếp các nút bên dưới để chỉnh vị trí, kích thước và độ mờ
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="flex cursor-pointer items-center gap-1 rounded-md border border-white/25 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/15 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Mặc định</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center gap-1 rounded-md border border-white/25 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-white/85 hover:text-white whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            <span>Đóng</span>
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            data-testid="save-layout-btn"
            className="flex cursor-pointer items-center gap-1 rounded-md bg-[#f59e0b] px-3 py-1.5 text-[11px] font-bold text-[#0d141b] hover:bg-[#fbbf24] whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Lưu bố cục</span>
          </button>
        </div>
      </div>

      {/* Graphics Quality Selector Bar */}
      <div
        className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/15 px-3 py-1.5"
        style={{ backgroundColor: '#111b27' }}
      >
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Chất lượng đồ hoạ
          </span>
          <span className="hidden lg:inline text-[11px] text-white/60">
            Áp dụng tức thì để giảm lag khi chơi
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {GFX_OPTIONS.map((opt) => {
            const active = draft.graphicsQuality === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`gfx-${opt.id}`}
                onClick={() =>
                  setDraft((prev) => ({ ...prev, graphicsQuality: opt.id }))
                }
                className={`flex cursor-pointer flex-col items-center rounded-md border px-2.5 py-1 transition-colors ${
                  active
                    ? 'border-[#fde047] bg-[#f59e0b] text-[#0d141b]'
                    : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <span className="text-[11px] font-bold leading-tight whitespace-nowrap">
                  {opt.label}
                </span>
                <span
                  className={`hidden md:block text-[9px] leading-tight whitespace-nowrap ${
                    active ? 'text-[#0d141b]/80 font-semibold' : 'text-white/55'
                  }`}
                >
                  {opt.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Drag-and-Drop HUD Canvas */}
      <div
        ref={stageRef}
        className="relative my-2 flex-1 min-h-[140px] overflow-hidden rounded-lg border-2 border-dashed border-white/25 touch-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          backgroundColor: '#0e1722',
        }}
        onPointerMove={(e) => {
          if (draggingKeyRef.current) {
            updateButtonFromPointer(e.clientX, e.clientY, draggingKeyRef.current);
          }
        }}
        onPointerUp={() => {
          draggingKeyRef.current = null;
        }}
        onPointerCancel={() => {
          draggingKeyRef.current = null;
        }}
      >
        {/* Reference ghost markers for Minimap & Crosshair */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full border border-white/20 text-[9px] sm:text-[10px] font-bold text-white/40">
          Bản đồ
        </div>
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-bold text-white/25">
          + Tâm ngắm
        </div>

        {/* Draggable Buttons (scaled nicely to stay crisp & readable on short landscape screens) */}
        {CONTROL_KEYS.map((key) => {
          const btn = draft.buttons[key];
          const isSelected = key === selectedKey;
          const baseSize = key === 'fire' ? 32 : 28;
          return (
            <button
              key={key}
              type="button"
              data-testid={`layout-btn-${key}`}
              onPointerDown={(e) => {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore expired/synthetic pointer IDs
                }
                draggingKeyRef.current = key;
                setSelectedKey(key);
                updateButtonFromPointer(e.clientX, e.clientY, key);
              }}
              style={{
                left: `${btn.xPct}%`,
                top: `${Math.max(10, Math.min(89, (btn.yPct - 50) * 1.45 + 34))}%`,
                width: `${baseSize}px`,
                height: `${baseSize}px`,
                transform: `translate(-50%, -50%) scale(${Math.min(1.12, btn.scale)})`,
                opacity: btn.opacity,
                backgroundColor: isSelected ? CONTROL_BADGE_COLORS[key] : 'rgba(17, 24, 39, 0.85)',
                borderColor: isSelected ? '#fde047' : CONTROL_BADGE_COLORS[key],
              }}
              className="absolute flex cursor-grab active:cursor-grabbing flex-col items-center justify-center rounded-full border-2 text-center shadow-lg"
            >
              <span className="text-[7px] sm:text-[8px] font-bold leading-none text-white whitespace-nowrap">
                {SHORT_CONTROL_LABELS[key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Controls Inspector Bar */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-white/15 px-3 py-1.5"
        style={{ backgroundColor: '#111b27' }}
      >
        {/* Active button indicator */}
        <div className="flex flex-col justify-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-white/55">
            Đang chỉnh nút
          </div>
          <div className="font-display text-base font-bold text-[#fde047]">
            {HUD_CONTROL_LABELS[selectedKey]}
          </div>
          <div className="font-num text-[11px] text-white/70">
            X: {Math.round(selectedTransform.xPct)}% · Y: {Math.round(selectedTransform.yPct)}%
          </div>
        </div>

        {/* Scale slider */}
        <label className="flex flex-col justify-center gap-1.5 text-xs font-semibold text-white">
          <div className="flex justify-between">
            <span>Kích thước</span>
            <span className="font-num text-amber-300">{Math.round(selectedTransform.scale * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.7}
            max={1.4}
            step={0.05}
            value={selectedTransform.scale}
            onChange={(e) => handleScaleChange(Number(e.target.value))}
            className="accent-[#f59e0b]"
          />
        </label>

        {/* Opacity slider */}
        <label className="flex flex-col justify-center gap-1.5 text-xs font-semibold text-white">
          <div className="flex justify-between">
            <span>Độ mờ</span>
            <span className="font-num text-sky-300">{Math.round(selectedTransform.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={1.0}
            step={0.05}
            value={selectedTransform.opacity}
            onChange={(e) => handleOpacityChange(Number(e.target.value))}
            className="accent-[#38bdf8]"
          />
        </label>

        {/* Global Sensitivity slider */}
        <label className="flex flex-col justify-center gap-1.5 text-xs font-semibold text-white">
          <div className="flex justify-between">
            <span>Độ nhạy ngắm / vuốt</span>
            <span className="font-num text-emerald-300">{draft.sensitivity.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={3.0}
            step={0.05}
            value={draft.sensitivity}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, sensitivity: Number(e.target.value) }))
            }
            className="accent-[#22c55e]"
          />
        </label>
      </div>
    </div>
  );
}
