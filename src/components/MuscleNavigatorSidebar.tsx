import React, { useState } from 'react';
import {
  Layers,
  ChevronDown,
  ChevronUp,
  Eye,
  Scissors,
  Sparkles,
} from 'lucide-react';
import {
  BodyZone,
  ClipAxis,
  LayerVisibilityConfig,
  MuscleGroupId,
} from '../types/atlas';
import { BODY_ZONE_TABS, MUSCLE_GROUPS } from '../data/muscleGroups';
import { ANATOMY_STRUCTURES } from '../data/generatedAnatomyManifest';
import { getExercisesForMuscleGroup } from '../data/kettlebellExercises';

interface MuscleNavigatorSidebarProps {
  selectedGroupId: MuscleGroupId;
  onSelectGroup: (groupId: MuscleGroupId) => void;
  layers: LayerVisibilityConfig;
  onChangeLayers: (next: LayerVisibilityConfig) => void;
}

export const MuscleNavigatorSidebar: React.FC<MuscleNavigatorSidebarProps> = ({
  selectedGroupId,
  onSelectGroup,
  layers,
  onChangeLayers,
}) => {
  const [zone, setZone] = useState<BodyZone>('all');
  const [dissectionOpen, setDissectionOpen] = useState(true);

  const filteredGroups =
    zone === 'all'
      ? MUSCLE_GROUPS
      : MUSCLE_GROUPS.filter((g) => g.zone === zone);

  const isPeelingSuperficial = layers.superficialMusclesOpacity < 0.25;

  const togglePeelSuperficial = () => {
    onChangeLayers({
      ...layers,
      superficialMusclesOpacity: isPeelingSuperficial ? 1 : 0.08,
      deepMusclesOpacity: 1,
    });
  };

  return (
    <aside className="z-20 w-72 lg:w-80 shrink-0 bg-slate-950/88 backdrop-blur-xl border-r border-slate-800/80 flex flex-col h-full overflow-hidden">
      {/* Zone Filter Tabs */}
      <div className="p-3 border-b border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            1. Hedef Kas Grubu Seç
          </span>
          <span className="text-[10px] text-orange-400 font-semibold">
            16 Fonksiyonel Grup
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {BODY_ZONE_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setZone(t.id)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                zone === t.id
                  ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                  : 'bg-slate-900/90 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Muscle Group List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {filteredGroups.map((g) => {
          const isSelected = g.id === selectedGroupId;
          const meshCount = ANATOMY_STRUCTURES.filter(
            (s) => s.groupId === g.id
          ).length;
          const exCount = getExercisesForMuscleGroup(g.id).length;

          return (
            <button
              key={g.id}
              onClick={() => onSelectGroup(g.id)}
              className={`w-full text-left p-2.5 rounded-xl border transition group ${
                isSelected
                  ? 'bg-gradient-to-r from-orange-500/18 to-rose-500/10 border-orange-500/50 shadow-md shadow-orange-500/10'
                  : 'bg-slate-900/55 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: g.accentHex,
                      boxShadow: isSelected ? `0 0 10px ${g.accentHex}` : undefined,
                    }}
                  />
                  <span
                    className={`text-xs font-bold truncate ${
                      isSelected ? 'text-white' : 'text-slate-200 group-hover:text-white'
                    }`}
                  >
                    {g.nameTr}
                  </span>
                </div>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-950/70 text-orange-300 border border-slate-800 shrink-0">
                  {exCount} KB
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400 pl-4">
                <span className="truncate italic">{g.nameLat}</span>
                <span className="shrink-0 ml-2 text-slate-500">{meshCount} yapı</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Dissection & Layer Controls */}
      <div className="border-t border-slate-800/90 bg-slate-950/95">
        <button
          onClick={() => setDissectionOpen((v) => !v)}
          className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-bold text-slate-200 hover:bg-slate-900/60"
        >
          <span className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Katman &amp; Anatomik Diseksiyon
          </span>
          {dissectionOpen ? (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {dissectionOpen && (
          <div className="px-3 pb-3 space-y-2.5 text-[11px]">
            {/* 1-Click Peel Superficial Muscles */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={togglePeelSuperficial}
                className={`px-2 py-1.5 rounded-lg font-semibold border flex items-center justify-center gap-1 transition ${
                  isPeelingSuperficial
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isPeelingSuperficial ? 'Yüzeyel Soyuldu' : 'Yüzeyel Kasları Soy'}
              </button>

              <button
                onClick={() =>
                  onChangeLayers({ ...layers, autoXrayFocus: !layers.autoXrayFocus })
                }
                className={`px-2 py-1.5 rounded-lg font-semibold border flex items-center justify-center gap-1 transition ${
                  layers.autoXrayFocus
                    ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                X-Ray Odak
              </button>
            </div>

            {/* Opacity Sliders */}
            <div className="space-y-1.5">
              <label className="flex items-center justify-between text-slate-300">
                <span>Yüzeyel Kaslar</span>
                <span className="font-mono text-slate-400">
                  {Math.round(layers.superficialMusclesOpacity * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={layers.superficialMusclesOpacity}
                onChange={(e) =>
                  onChangeLayers({
                    ...layers,
                    superficialMusclesOpacity: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-orange-500 h-1 cursor-pointer"
              />

              <label className="flex items-center justify-between text-slate-300">
                <span>Derin Kaslar (Rotator / İliopsoas)</span>
                <span className="font-mono text-slate-400">
                  {Math.round(layers.deepMusclesOpacity * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={layers.deepMusclesOpacity}
                onChange={(e) =>
                  onChangeLayers({
                    ...layers,
                    deepMusclesOpacity: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-cyan-400 h-1 cursor-pointer"
              />

              <label className="flex items-center justify-between text-slate-300">
                <span>242 Kemik İskelet</span>
                <span className="font-mono text-slate-400">
                  {Math.round(layers.skeletonOpacity * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={layers.skeletonOpacity}
                onChange={(e) =>
                  onChangeLayers({
                    ...layers,
                    skeletonOpacity: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-amber-300 h-1 cursor-pointer"
              />
            </div>

            {/* Surgical Clipping Plane */}
            <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1 font-semibold">
                  <Scissors className="w-3.5 h-3.5 text-rose-400" />
                  Cerrahi Kesit Düzlemi
                </span>
                <div className="flex gap-1">
                  {(['none', 'x', 'y', 'z'] as ClipAxis[]).map((ax) => (
                    <button
                      key={ax}
                      onClick={() => onChangeLayers({ ...layers, clipAxis: ax })}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                        layers.clipAxis === ax
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {ax === 'none' ? 'Kapalı' : ax}
                    </button>
                  ))}
                </div>
              </div>
              {layers.clipAxis !== 'none' && (
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.01}
                  value={layers.clipPosition}
                  onChange={(e) =>
                    onChangeLayers({
                      ...layers,
                      clipPosition: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-rose-500 h-1 cursor-pointer"
                />
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
