import React, { useState } from 'react';
import {
  Flame,
  Plus,
  Check,
  AlertTriangle,
  Sparkles,
  BookOpen,
  Activity,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import {
  AnatomyStructureRecord,
  KettlebellExercise,
  MuscleGroupRecord,
  UserAthleteProfile,
  WorkoutItem,
} from '../types/atlas';
import { ANATOMY_STRUCTURES } from '../data/generatedAnatomyManifest';
import { getExercisesForMuscleGroup } from '../data/kettlebellExercises';
import { MUSCLE_GROUP_MAP } from '../data/muscleGroups';
import { recommendWeightForExercise } from '../data/progressionEngine';
import { KettlebellMotionStage } from './KettlebellMotionStage';

interface KettlebellCoachPanelProps {
  group: MuscleGroupRecord;
  clickedStructure: AnatomyStructureRecord | null;
  isolatedStructureId: string | null;
  activeExercise: KettlebellExercise;
  workoutItems: WorkoutItem[];
  profile: UserAthleteProfile;
  isMobileFullWidth?: boolean;
  motionPaused?: boolean;
  onSelectExercise: (ex: KettlebellExercise, jumpToCoach?: boolean) => void;
  onAddToWorkout: (ex: KettlebellExercise) => void;
  onIsolateStructure: (structureId: string | null) => void;
  onRepPhaseChange: (t: number) => void;
}

export const KettlebellCoachPanel: React.FC<KettlebellCoachPanelProps> = ({
  group,
  clickedStructure,
  isolatedStructureId,
  activeExercise,
  workoutItems,
  profile,
  isMobileFullWidth = false,
  motionPaused = false,
  onSelectExercise,
  onAddToWorkout,
  onIsolateStructure,
  onRepPhaseChange,
}) => {
  const [motionModalOpen, setMotionModalOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const exercises = getExercisesForMuscleGroup(group.id);
  const groupStructures = ANATOMY_STRUCTURES.filter((s) => s.groupId === group.id);
  const inWorkoutSet = new Set(workoutItems.map((i) => i.exerciseId));
  const personalRec = recommendWeightForExercise(activeExercise, profile);

  return (
    <aside
      className={`z-20 shrink-0 bg-slate-950/92 backdrop-blur-xl border-l border-slate-800/80 flex flex-col h-full overflow-hidden ${
        isMobileFullWidth ? 'w-full border-l-0' : 'w-80 lg:w-[440px]'
      }`}
    >
      {/* Compact Active Exercise & Muscle Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-800/80 bg-slate-900/60 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-orange-400 truncate">
              {group.nameTr.split(' (')[0]} · {activeExercise.category}
            </div>
            <h2 className="text-sm font-extrabold text-white truncate mt-0.5">
              {activeExercise.nameTr}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onAddToWorkout(activeExercise)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border shrink-0 transition ${
              inWorkoutSet.has(activeExercise.id)
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-orange-500 text-slate-950 border-orange-400'
            }`}
          >
            {inWorkoutSet.has(activeExercise.id) ? (
              <>
                <Check className="w-3.5 h-3.5" /> Programda
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" /> Ekle
              </>
            )}
          </button>
        </div>

        {/* Sub-muscle focus badge only when user clicked an exact 3D mesh */}
        {clickedStructure && clickedStructure.groupId === group.id && (
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700/80 flex items-center justify-between gap-2 text-[10px]">
            <span className="text-slate-300 truncate">
              Kas: <strong className="text-orange-300">{clickedStructure.turkishName}</strong>
            </span>
            <button
              type="button"
              onClick={() =>
                onIsolateStructure(isolatedStructureId ? null : clickedStructure.id)
              }
              className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-semibold shrink-0"
            >
              {isolatedStructureId ? 'Tümünü Göster' : 'Odakla'}
            </button>
          </div>
        )}

        {/* Quick Horizontal Exercise Selector Pills for this Muscle Group */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {exercises.map((ex) => {
            const isActive = ex.id === activeExercise.id;
            const act = ex.muscleActivation.find((m) => m.groupId === group.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExercise(ex, false)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border shrink-0 transition ${
                  isActive
                    ? 'bg-orange-500/25 text-orange-200 border-orange-400/60'
                    : 'bg-slate-900/90 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {ex.nameTr.split(' (')[0]}
                {act ? ` · %${act.emgPercent}` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body: Immediate 3D Stage + 1-Card Summary + Collapsible Accordion */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* 1. Always-visible 3D Kettlebell Motion Coach */}
        <KettlebellMotionStage
          exercise={activeExercise}
          onPhaseChange={onRepPhaseChange}
          onExpandModal={() => setMotionModalOpen(true)}
          paused={motionPaused || motionModalOpen}
          compact={isMobileFullWidth}
        />

        {/* 2. Clean 1-Card Weight + Set/Rep Summary */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2">
            <div className="text-[10px] font-bold uppercase text-amber-300">
              Odan İçin Önerilen
            </div>
            <div className="text-sm font-black text-white mt-0.5">{personalRec.labelTr}</div>
          </div>

          <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2">
            <div className="text-[10px] font-bold uppercase text-orange-400">
              Set &amp; Tekrar
            </div>
            <div className="text-xs font-bold text-white mt-0.5 truncate">
              {activeExercise.setsReps.hypertrophy}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              Güç: {activeExercise.setsReps.strength}
            </div>
          </div>
        </div>

        {/* 3. Single Collapsible Accordion: Detaylı Form, Hatalar & Anatomi */}
        <div className="rounded-xl bg-slate-900/75 border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-200 hover:bg-slate-800/60 transition"
            aria-expanded={detailsOpen}
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5 text-orange-400" />
              <span>Detaylı Form, Hatalar &amp; Anatomi</span>
            </span>
            {detailsOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {detailsOpen && (
            <div className="p-3 pt-2 space-y-3 border-t border-slate-800">
              {/* Pro Tip */}
              <div className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500/15 to-sky-500/10 border border-cyan-500/30 text-[11px] text-cyan-100 leading-relaxed">
                <div className="font-bold text-cyan-300 flex items-center gap-1 mb-0.5">
                  <Sparkles className="w-3.5 h-3.5" /> Antrenör İpucu
                </div>
                {activeExercise.proTip}
              </div>

              {/* Step-by-step */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-orange-400" />
                  Adım Adım Doğru Uygulama
                </div>
                <ol className="space-y-1.5">
                  {activeExercise.stepByStep.map((step, i) => (
                    <li key={i} className="flex gap-2 text-[11px] text-slate-300 leading-relaxed">
                      <span className="w-4 h-4 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/40 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Mistakes */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  Sık Yapılan Hatalar
                </div>
                {activeExercise.commonMistakes.map((cm, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-rose-950/25 border border-rose-500/25 text-[11px] space-y-1"
                  >
                    <div className="font-semibold text-rose-200">❌ {cm.mistake}</div>
                    <div className="text-emerald-300">✅ {cm.fix}</div>
                  </div>
                ))}
              </div>

              {/* EMG Breakdown */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-rose-400" />
                  Çalışan Kas Zinciri (EMG)
                </div>
                <div className="space-y-1.5">
                  {activeExercise.muscleActivation.map((m) => (
                    <div key={m.groupId} className="text-[11px] space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-200">
                          {MUSCLE_GROUP_MAP.get(m.groupId)?.nameTr ?? m.groupId}
                        </span>
                        <span className="font-mono text-orange-300">%{m.emgPercent}</span>
                      </div>
                      <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-500"
                          style={{ width: `${m.emgPercent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* BodyParts3D Sub-muscles */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">
                    Gerçek Kas Yapıları ({groupStructures.length})
                  </span>
                  {isolatedStructureId && (
                    <button
                      type="button"
                      onClick={() => onIsolateStructure(null)}
                      className="text-[10px] px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 font-semibold"
                    >
                      Tümünü Göster
                    </button>
                  )}
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
                  {groupStructures.map((s) => {
                    const isIso = isolatedStructureId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onIsolateStructure(isIso ? null : s.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] transition ${
                          isIso
                            ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="font-semibold">{s.turkishName}</div>
                        <div className="text-[10px] text-slate-500 italic">{s.latinName}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen 3D Motion Lab Modal */}
      {motionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-lg flex items-center justify-center p-4">
          <div className="w-full max-w-4xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {activeExercise.nameTr} — Tam Ekran 3B Hareket Laboratuvarı
                </h3>
                <p className="text-xs text-slate-400">
                  Döndür · Yakınlaştır · Faz çubuğuyla her anı incele
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMotionModalOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <KettlebellMotionStage
                exercise={activeExercise}
                onPhaseChange={onRepPhaseChange}
                tall
              />
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
