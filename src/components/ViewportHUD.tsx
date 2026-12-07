import React from 'react';
import { RotateCw, Flame, MousePointerClick } from 'lucide-react';
import {
  AnatomyStructureRecord,
  CameraPresetId,
  KettlebellExercise,
  VisualMode,
} from '../types/atlas';
import { HoverPayload } from '../scene/AtlasSceneManager';
import { MUSCLE_GROUP_MAP } from '../data/muscleGroups';

interface ViewportHUDProps {
  hover: HoverPayload | null;
  selectedBone: AnatomyStructureRecord | null;
  visualMode: VisualMode;
  activeExercise: KettlebellExercise | null;
  autoRotate: boolean;
  showAdvancedDissection: boolean;
  onToggleAutoRotate: () => void;
  onCameraPreset: (preset: CameraPresetId) => void;
  onClearHeatmap: () => void;
}

const ADVANCED_PRESETS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'anterior', label: 'Ön' },
  { id: 'posterior', label: 'Arka' },
  { id: 'lateral_left', label: 'Sol' },
  { id: 'lateral_right', label: 'Sağ' },
  { id: 'upper_front', label: 'Üst' },
  { id: 'lower_front', label: 'Alt' },
];

export const ViewportHUD: React.FC<ViewportHUDProps> = ({
  hover,
  selectedBone,
  visualMode,
  activeExercise,
  autoRotate,
  showAdvancedDissection,
  onToggleAutoRotate,
  onCameraPreset,
  onClearHeatmap,
}) => {
  const hoverGroup = hover?.structure.groupId
    ? MUSCLE_GROUP_MAP.get(hover.structure.groupId)
    : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Top-Left Compact Mode Badge */}
      <div className="absolute top-3 left-3 flex flex-col gap-2 max-w-xs">
        {visualMode === 'heatmap' && activeExercise ? (
          <div className="pointer-events-auto p-2.5 rounded-xl bg-slate-950/88 backdrop-blur-md border border-orange-500/40 shadow-xl space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-orange-300">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                Çalışan Kaslar (EMG)
              </span>
              <button
                type="button"
                onClick={onClearHeatmap}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Seçime Dön
              </button>
            </div>
            <div className="text-[11px] font-semibold text-white truncate">
              {activeExercise.nameTr}
            </div>
            <div className="flex flex-wrap gap-2 text-[10px]">
              <span className="flex items-center gap-1 text-rose-300">
                <span className="w-2 h-2 rounded-full bg-[#ff3b1f]" />
                Birincil
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                Yardımcı
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <span className="w-2 h-2 rounded-full bg-[#06b6d4]" />
                Destek
              </span>
            </div>
          </div>
        ) : visualMode === 'workout_volume' ? (
          <div className="pointer-events-auto p-2.5 rounded-xl bg-slate-950/88 backdrop-blur-md border border-cyan-500/40 shadow-xl space-y-1">
            <div className="text-[11px] font-bold text-cyan-300">
              Program Hacim Haritası
            </div>
            <div className="flex gap-2 text-[10px]">
              <span className="text-rose-300">● Yüksek</span>
              <span className="text-amber-300">● Orta</span>
              <span className="text-cyan-300">● Destek</span>
            </div>
          </div>
        ) : (
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-slate-800/80 text-[11px] text-slate-300 flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-orange-400 shrink-0" />
            <span>3B kasa dokun → Kettlebell formunu gör</span>
          </div>
        )}

        {selectedBone && (
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-amber-400/30 text-[11px]">
            <div className="font-semibold text-white">{selectedBone.turkishName}</div>
            <div className="text-[10px] text-slate-400">{selectedBone.latinName}</div>
          </div>
        )}
      </div>

      {/* Floating Hover Tooltip */}
      {hover && (
        <div
          className="fixed z-50 px-3 py-2 rounded-xl bg-slate-950/95 backdrop-blur-xl border border-orange-500/40 shadow-2xl pointer-events-none max-w-xs"
          style={{
            left: Math.min(window.innerWidth - 260, hover.screenX + 14),
            top: Math.max(60, hover.screenY - 12),
          }}
        >
          <div className="text-xs font-bold text-white">
            {hover.structure.turkishName}
          </div>
          <div className="text-[10px] text-slate-400 italic">
            {hover.structure.latinName}
          </div>
          {hoverGroup && (
            <div className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold text-orange-300">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: hoverGroup.accentHex }}
              />
              {hoverGroup.nameTr}
            </div>
          )}
        </div>
      )}

      {/* Calm Camera Controls: Ön/Arka in Focus Mode, full 6-angle dock when Dissection enabled */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-1.5rem)] overflow-x-auto flex items-center gap-1 p-1 rounded-xl bg-slate-950/88 backdrop-blur-xl border border-slate-800/90 shadow-2xl">
        {(showAdvancedDissection
          ? ADVANCED_PRESETS
          : [
              { id: 'anterior' as CameraPresetId, label: 'Ön' },
              { id: 'posterior' as CameraPresetId, label: 'Arka' },
            ]
        ).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onCameraPreset(p.id)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition whitespace-nowrap"
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onToggleAutoRotate}
          title="Otomatik Döndür"
          className={`p-1.5 rounded-lg transition ${
            autoRotate
              ? 'bg-orange-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
