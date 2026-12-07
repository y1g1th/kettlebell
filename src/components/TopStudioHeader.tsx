import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Dumbbell,
  Eye,
  Flame,
  Layers,
  Loader2,
  Play,
  Search,
  Settings,
  Smartphone,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  AnatomyStructureRecord,
  KettlebellExercise,
  MuscleGroupRecord,
  VisualMode,
} from '../types/atlas';
import { ANATOMY_STRUCTURES } from '../data/generatedAnatomyManifest';
import { MUSCLE_GROUPS } from '../data/muscleGroups';
import { KETTLEBELL_EXERCISES } from '../data/kettlebellExercises';
import { ModelLoadState } from '../scene/AtlasSceneManager';

interface TopStudioHeaderProps {
  loadState: ModelLoadState;
  visualMode: VisualMode;
  onChangeVisualMode: (mode: VisualMode) => void;
  showAdvancedDissection: boolean;
  onToggleAdvancedDissection: () => void;
  workoutCount: number;
  streakDays: number;
  rankTitle: string;
  onOpenWorkoutModal: () => void;
  onStartRoomWorkout: () => void;
  onOpenProgress: () => void;
  onOpenCouncil: () => void;
  onOpenIosInstall: () => void;
  onSelectMuscleGroupFromSearch: (
    group: MuscleGroupRecord,
    structure?: AnatomyStructureRecord
  ) => void;
  onSelectExerciseFromSearch: (exercise: KettlebellExercise) => void;
}

export const TopStudioHeader: React.FC<TopStudioHeaderProps> = ({
  loadState,
  visualMode,
  onChangeVisualMode,
  showAdvancedDissection,
  onToggleAdvancedDissection,
  workoutCount,
  streakDays,
  rankTitle,
  onOpenWorkoutModal,
  onStartRoomWorkout,
  onOpenProgress,
  onOpenCouncil,
  onOpenIosInstall,
  onSelectMuscleGroupFromSearch,
  onSelectExerciseFromSearch,
}) => {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!advancedOpen) return;
    const onOutside = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setAdvancedOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAdvancedOpen(false);
    };
    window.addEventListener('pointerdown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [advancedOpen]);

  const q = query.trim().toLowerCase();
  const groupMatches = q
    ? MUSCLE_GROUPS.filter(
        (g) =>
          g.nameTr.toLowerCase().includes(q) ||
          g.nameLat.toLowerCase().includes(q) ||
          g.zoneLabelTr.toLowerCase().includes(q)
      ).slice(0, 4)
    : [];

  const structureMatches = q
    ? ANATOMY_STRUCTURES.filter(
        (s) =>
          s.groupId !== null &&
          (s.turkishName.toLowerCase().includes(q) ||
            s.englishName.toLowerCase().includes(q) ||
            s.latinName.toLowerCase().includes(q))
      ).slice(0, 4)
    : [];

  const exerciseMatches = q
    ? KETTLEBELL_EXERCISES.filter(
        (ex) =>
          ex.nameTr.toLowerCase().includes(q) ||
          ex.nameEn.toLowerCase().includes(q) ||
          ex.category.toLowerCase().includes(q)
      ).slice(0, 5)
    : [];

  const hasResults =
    groupMatches.length > 0 ||
    structureMatches.length > 0 ||
    exerciseMatches.length > 0;

  return (
    <header className="relative z-30 safe-pt px-3 lg:px-4 py-2.5 bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shrink-0">
      <div className="flex items-center justify-between gap-2">
        {/* Element 1: Brand & Concise Subtitle */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-gradient-to-br from-orange-500/30 via-rose-500/20 to-cyan-500/25 border border-orange-500/40 flex items-center justify-center shadow-inner shrink-0">
            <Dumbbell className="w-4 h-4 lg:w-5 lg:h-5 text-orange-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm lg:text-base font-extrabold tracking-tight text-white truncate">
                IRON ATLAS <span className="text-orange-400">3D</span>
              </h1>
              {loadState === 'loading' && (
                <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
              Kettlebell Oda Antrenörü · {workoutCount} Hareket
            </p>
          </div>
        </div>

        {/* Element 2 & 3: Primary CTA + Single Advanced Overflow Menu */}
        <div ref={wrapRef} className="flex items-center gap-2 shrink-0 relative">
          <button
            type="button"
            onClick={onStartRoomWorkout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-orange-500/25 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Odada Başlat</span>
          </button>

          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition ${
              advancedOpen
                ? 'bg-orange-500/20 border-orange-400/50 text-white'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 text-slate-200'
            }`}
            title="Arama, 3B Görünüm, Program Düzenleyici, Gelişim ve Heyet"
            aria-expanded={advancedOpen}
          >
            <Settings className="w-3.5 h-3.5 text-orange-400" />
            <span className="hidden sm:inline">Gelişmiş</span>
          </button>

          {/* Advanced Popover Menu */}
          {advancedOpen && (
            <div className="absolute right-0 top-full mt-2 w-[320px] sm:w-[360px] max-w-[calc(100vw-1.5rem)] max-h-[80vh] overflow-y-auto rounded-2xl bg-slate-950/98 backdrop-blur-2xl border border-slate-700/90 shadow-2xl p-3.5 space-y-3.5 z-50">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-white">Gelişmiş Araçlar &amp; Ayarlar</span>
                <button
                  type="button"
                  onClick={() => setAdvancedOpen(false)}
                  className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Inline Search */}
              <div className="space-y-1.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Kas, Latince terim veya Kettlebell ara..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {q && (
                  <div className="rounded-xl bg-slate-900/95 border border-slate-800 max-h-48 overflow-y-auto p-1.5 space-y-1">
                    {!hasResults && (
                      <div className="p-2 text-[11px] text-slate-400 text-center">
                        Sonuç bulunamadı.
                      </div>
                    )}
                    {groupMatches.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          onSelectMuscleGroupFromSearch(g);
                          setAdvancedOpen(false);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-bold text-orange-300"
                      >
                        {g.nameTr}
                      </button>
                    ))}
                    {structureMatches.map((s) => {
                      const grp = MUSCLE_GROUPS.find((g) => g.id === s.groupId);
                      if (!grp) return null;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            onSelectMuscleGroupFromSearch(grp, s);
                            setAdvancedOpen(false);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800 text-[11px] text-cyan-200"
                        >
                          {s.turkishName} <span className="text-slate-500">({s.latinName})</span>
                        </button>
                      );
                    })}
                    {exerciseMatches.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          onSelectExerciseFromSearch(ex);
                          setAdvancedOpen(false);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-semibold text-white"
                      >
                        🏋️ {ex.nameTr}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3D Anatomy View Modes */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  3B Anatomi Görünüm Modu
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => onChangeVisualMode('explorer')}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                      visualMode === 'explorer'
                        ? 'bg-orange-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Seçim
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeVisualMode('heatmap')}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                      visualMode === 'heatmap'
                        ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    EMG
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeVisualMode('workout_volume')}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                      visualMode === 'workout_volume'
                        ? 'bg-cyan-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    Hacim
                  </button>
                </div>
              </div>

              {/* Dissection & Clipping Toggle */}
              <button
                type="button"
                onClick={onToggleAdvancedDissection}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                  showAdvancedDissection
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  Anatomik Diseksiyon &amp; Kesit Araçları
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950">
                  {showAdvancedDissection ? 'Açık' : 'Kapalı'}
                </span>
              </button>

              {/* Modals & Tools Grid */}
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setAdvancedOpen(false);
                    onOpenWorkoutModal();
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-100"
                >
                  <Dumbbell className="w-3.5 h-3.5 text-orange-400" />
                  <span>Program &amp; KB</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdvancedOpen(false);
                    onOpenProgress();
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-100"
                  title={rankTitle}
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🔥 {streakDays} Seri</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdvancedOpen(false);
                    onOpenCouncil();
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-cyan-300"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Uzman Heyeti</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdvancedOpen(false);
                    onOpenIosInstall();
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-500/35 text-xs font-bold text-sky-300"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>iPhone &amp; QR</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
