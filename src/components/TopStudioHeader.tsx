import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Flame,
  Eye,
  BarChart3,
  Dumbbell,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Play,
  Smartphone,
  Users,
  TrendingUp,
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
  isDesktop: boolean;
  loadState: ModelLoadState;
  visualMode: VisualMode;
  onChangeVisualMode: (mode: VisualMode) => void;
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
  isDesktop,
  loadState,
  visualMode,
  onChangeVisualMode,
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
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, []);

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
      ).slice(0, 5)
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
    <header className="relative z-30 safe-pt px-3 lg:px-4 py-2 bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shrink-0">
      <div className="flex items-center justify-between gap-2 lg:gap-3">
        {/* Brand + Real Model Badge */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-gradient-to-br from-orange-500/30 via-rose-500/20 to-cyan-500/25 border border-orange-500/40 flex items-center justify-center shadow-inner">
            <Dumbbell className="w-4 h-4 lg:w-5 lg:h-5 text-orange-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm lg:text-base font-extrabold tracking-tight text-white">
                IRON ATLAS <span className="text-orange-400">3D</span>
              </h1>
              {isDesktop && (
                <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900 text-slate-300 border border-slate-700/80">
                  {loadState === 'ready' && (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      419 Gerçek 3B Yapı: 177 Kas + 242 Kemik
                    </>
                  )}
                  {loadState === 'loading' && (
                    <>
                      <Loader2 className="w-3 h-3 text-cyan-400 animate-spin" />
                      Yükleniyor...
                    </>
                  )}
                  {loadState === 'error' && (
                    <>
                      <AlertCircle className="w-3 h-3 text-rose-400" />
                      Hata
                    </>
                  )}
                </span>
              )}
            </div>
            {!isDesktop && (
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <span className="text-orange-300 font-bold">🔥 {streakDays} Seri</span>
                <span>·</span>
                <span className="text-cyan-300 font-semibold">{rankTitle}</span>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Instant Search */}
        {isDesktop && (
          <div ref={wrapRef} className="relative flex-1 max-w-sm">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                placeholder="Kas, Latince terim veya Kettlebell hareketi ara..."
                className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500/70 transition"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {open && q && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-slate-950/95 backdrop-blur-xl border border-slate-700/90 shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto">
                {!hasResults && (
                  <div className="p-4 text-xs text-slate-400 text-center">
                    &ldquo;{query}&rdquo; için sonuç bulunamadı.
                  </div>
                )}

                {groupMatches.length > 0 && (
                  <div className="p-2 border-b border-slate-800/80">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-400">
                      Kas Grupları
                    </div>
                    {groupMatches.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => {
                          onSelectMuscleGroupFromSearch(g);
                          setOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-100">{g.nameTr}</div>
                          <div className="text-[10px] text-slate-400 italic">{g.nameLat}</div>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {g.zoneLabelTr}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {structureMatches.length > 0 && (
                  <div className="p-2 border-b border-slate-800/80">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                      Tekil Anatomik Kaslar
                    </div>
                    {structureMatches.map((s) => {
                      const grp = MUSCLE_GROUPS.find((g) => g.id === s.groupId);
                      if (!grp) return null;
                      return (
                        <button
                          key={s.id}
                          onClick={() => {
                            onSelectMuscleGroupFromSearch(grp, s);
                            setOpen(false);
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-semibold text-slate-100">{s.turkishName}</div>
                            <div className="text-[10px] text-slate-400">
                              {s.latinName} · {s.fmaId}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {exerciseMatches.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      Kettlebell Hareketleri
                    </div>
                    {exerciseMatches.map((ex) => (
                      <button
                        key={ex.id}
                        onClick={() => {
                          onSelectExerciseFromSearch(ex);
                          setOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-100">{ex.nameTr}</div>
                          <div className="text-[10px] text-slate-400">
                            {ex.category} · {ex.equipment}
                          </div>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300">
                          EMG Göster
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
          {isDesktop ? (
            <>
              <div className="hidden md:flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-800">
                <button
                  onClick={() => onChangeVisualMode('explorer')}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                    visualMode === 'explorer'
                      ? 'bg-orange-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Seçim
                </button>
                <button
                  onClick={() => onChangeVisualMode('heatmap')}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                    visualMode === 'heatmap'
                      ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  EMG
                </button>
                <button
                  onClick={() => onChangeVisualMode('workout_volume')}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                    visualMode === 'workout_volume'
                      ? 'bg-cyan-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Hacim
                </button>
              </div>

              <button
                onClick={onOpenProgress}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 flex items-center gap-1.5"
              >
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>🔥 {streakDays}</span>
              </button>

              <button
                onClick={onOpenCouncil}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-cyan-300 flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Heyet</span>
              </button>

              <button
                onClick={onOpenIosInstall}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-xs font-bold text-sky-300 flex items-center gap-1.5"
                title="iPhone Kurulum & QR Kodu"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>iPhone</span>
              </button>

              <button
                onClick={onOpenWorkoutModal}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs"
              >
                <Dumbbell className="w-3.5 h-3.5 text-orange-400" />
                <span>Program</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-950 text-[10px] text-orange-300">
                  {workoutCount}
                </span>
              </button>

              <button
                onClick={onStartRoomWorkout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-orange-500/20"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Odada Başlat</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onOpenIosInstall}
                className="p-2 rounded-xl bg-slate-900 border border-sky-500/40 text-sky-300"
                aria-label="iPhone Kurulum"
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMobileSearchOpen((s) => !s)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
                aria-label="Ara"
              >
                {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              </button>
              <button
                onClick={onStartRoomWorkout}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-black text-xs shadow-lg shadow-orange-500/20"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Oda Başlat</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {!isDesktop && mobileSearchOpen && (
        <div ref={wrapRef} className="mt-2 relative">
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Kas veya Kettlebell hareketi ara..."
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
          />
          {open && q && (
            <div className="mt-1 rounded-xl bg-slate-950 border border-slate-700 shadow-2xl max-h-64 overflow-y-auto p-2 space-y-1">
              {!hasResults && (
                <div className="p-2 text-xs text-slate-400 text-center">Sonuç yok.</div>
              )}
              {groupMatches.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    onSelectMuscleGroupFromSearch(g);
                    setOpen(false);
                    setMobileSearchOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-xs font-bold text-orange-300"
                >
                  {g.nameTr}
                </button>
              ))}
              {exerciseMatches.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => {
                    onSelectExerciseFromSearch(ex);
                    setOpen(false);
                    setMobileSearchOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-xs font-semibold text-white"
                >
                  🏋️ {ex.nameTr}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
