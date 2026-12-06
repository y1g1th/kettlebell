import React, { useState } from 'react';
import {
  Flame,
  PlayCircle,
  Plus,
  Check,
  AlertTriangle,
  Sparkles,
  BookOpen,
  Activity,
  Dumbbell,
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
  coachTab: 'exercises' | 'coach' | 'anatomy';
  onChangeCoachTab: (tab: 'exercises' | 'coach' | 'anatomy') => void;
}

const ROLE_LABELS = {
  primary: {
    label: 'Birincil Hedef',
    cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    bar: 'from-orange-500 to-rose-500',
  },
  synergist: {
    label: 'Sinerjist',
    cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    bar: 'from-amber-400 to-orange-500',
  },
  stabilizer: {
    label: 'Stabilizatör',
    cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    bar: 'from-cyan-400 to-sky-500',
  },
};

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
  coachTab,
  onChangeCoachTab,
}) => {
  const [motionModalOpen, setMotionModalOpen] = useState(false);

  const exercises = getExercisesForMuscleGroup(group.id);
  const groupStructures = ANATOMY_STRUCTURES.filter((s) => s.groupId === group.id);
  const inWorkoutSet = new Set(workoutItems.map((i) => i.exerciseId));
  const personalRec = recommendWeightForExercise(activeExercise, profile);

  return (
    <aside
      className={`z-20 shrink-0 bg-slate-950/90 backdrop-blur-xl border-l border-slate-800/80 flex flex-col h-full overflow-hidden ${
        isMobileFullWidth ? 'w-full border-l-0' : 'w-80 lg:w-[430px]'
      }`}
    >
      {/* Muscle Group Identity Header */}
      <div className="p-4 border-b border-slate-800/80 bg-gradient-to-b from-slate-900/95 to-slate-950/50 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border"
            style={{
              backgroundColor: `${group.accentHex}22`,
              borderColor: `${group.accentHex}55`,
              color: '#fed7aa',
            }}
          >
            {group.zoneLabelTr}
          </span>
          <span className="text-[10px] text-slate-400">
            {groupStructures.length} Gerçek BodyParts3D Yapısı
          </span>
        </div>

        <div>
          <h2 className="text-base font-extrabold text-white leading-tight">
            {group.nameTr}
          </h2>
          <p className="text-[11px] text-slate-400 italic mt-0.5">{group.nameLat}</p>
        </div>

        {/* Sub-muscle badge if user clicked a specific 3D muscle */}
        {clickedStructure && clickedStructure.groupId === group.id && (
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 flex items-center justify-between gap-2 text-[11px]">
            <div className="min-w-0">
              <span className="text-slate-400">Tıklanan Kas: </span>
              <span className="font-bold text-orange-300 truncate">
                {clickedStructure.turkishName}
              </span>
            </div>
            {isolatedStructureId ? (
              <button
                onClick={() => onIsolateStructure(null)}
                className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 text-[10px] font-semibold shrink-0"
              >
                Tüm Grubu Göster
              </button>
            ) : (
              <button
                onClick={() => onIsolateStructure(clickedStructure.id)}
                className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 text-[10px] font-semibold shrink-0 hover:bg-slate-700"
              >
                Sadece Bunu Odakla
              </button>
            )}
          </div>
        )}

        {/* Quick Kettlebell Biomechanics Insight */}
        <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/25 text-[11px] text-orange-100 leading-relaxed">
          <span className="font-bold text-orange-400">Kettlebell Avantajı: </span>
          {group.kettlebellInsightTr}
        </div>

        {group.specialNoteTr && (
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-[10px] text-cyan-200 leading-relaxed">
            {group.specialNoteTr}
          </div>
        )}
      </div>

      {/* 3 Panel Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-800/80 bg-slate-950/90 text-xs font-bold">
        <button
          onClick={() => onChangeCoachTab('exercises')}
          className={`py-2.5 px-2 border-b-2 transition flex items-center justify-center gap-1.5 ${
            coachTab === 'exercises'
              ? 'border-orange-500 text-orange-400 bg-orange-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Dumbbell className="w-3.5 h-3.5" />
          Hareketler ({exercises.length})
        </button>
        <button
          onClick={() => onChangeCoachTab('coach')}
          className={`py-2.5 px-2 border-b-2 transition flex items-center justify-center gap-1.5 ${
            coachTab === 'coach'
              ? 'border-orange-500 text-orange-400 bg-orange-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <PlayCircle className="w-3.5 h-3.5" />
          3B Hareket Koçu
        </button>
        <button
          onClick={() => onChangeCoachTab('anatomy')}
          className={`py-2.5 px-2 border-b-2 transition flex items-center justify-center gap-1.5 ${
            coachTab === 'anatomy'
              ? 'border-cyan-400 text-cyan-300 bg-cyan-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Anatomi ({groupStructures.length})
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* TAB 1: KETTLEBELL EXERCISES FOR THIS MUSCLE */}
        {coachTab === 'exercises' && (
          <>
            {exercises.map((ex) => {
              const act = ex.muscleActivation.find((m) => m.groupId === group.id)!;
              const roleStyle = ROLE_LABELS[act.role];
              const isSelected = activeExercise.id === ex.id;
              const isAdded = inWorkoutSet.has(ex.id);

              return (
                <div
                  key={ex.id}
                  onClick={() => onSelectExercise(ex, false)}
                  className={`p-3 rounded-xl border cursor-pointer transition space-y-2.5 ${
                    isSelected
                      ? 'bg-gradient-to-br from-orange-500/15 to-slate-900 border-orange-500/60 shadow-lg shadow-orange-500/10'
                      : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white leading-snug">
                        {ex.nameTr}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                        <span className={`px-1.5 py-0.5 rounded border font-semibold ${roleStyle.cls}`}>
                          {roleStyle.label}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {ex.category}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                          {ex.difficulty}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-black text-orange-400">
                        %{act.emgPercent}
                      </div>
                      <div className="text-[9px] text-slate-400 uppercase">EMG</div>
                    </div>
                  </div>

                  {/* EMG Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${roleStyle.bar}`}
                      style={{ width: `${act.emgPercent}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {act.biomechanicalNote}
                  </p>

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectExercise(ex, true);
                      }}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 transition"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      3B Nasıl Yapılır Gör
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToWorkout(ex);
                      }}
                      className={`py-1.5 px-2.5 rounded-lg font-bold text-[11px] flex items-center gap-1 border transition ${
                        isAdded
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      }`}
                    >
                      {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {isAdded ? 'Eklendi' : 'Programa Ekle'}
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* TAB 2: 3D BIOMECHANICAL MOTION COACH */}
        {coachTab === 'coach' && (
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                  {activeExercise.category} · {activeExercise.equipment}
                </div>
                <h3 className="text-sm font-extrabold text-white mt-0.5">
                  {activeExercise.nameTr}
                </h3>
              </div>
              <button
                onClick={() => onAddToWorkout(activeExercise)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border shrink-0 ${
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

            {/* Embedded 3D Motion Demonstrator */}
            <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs">
              <span className="text-amber-200 font-semibold">Odan İçin Önerilen Ağırlık:</span>
              <span className="font-black text-amber-300">{personalRec.labelTr}</span>
            </div>
            <KettlebellMotionStage
              exercise={activeExercise}
              onPhaseChange={onRepPhaseChange}
              onExpandModal={() => setMotionModalOpen(true)}
              paused={motionPaused || motionModalOpen}
              compact={isMobileFullWidth}
            />

            {/* Weights & Set/Rep Prescriptions */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase text-cyan-400">
                  Önerilen Kettlebell
                </div>
                <div className="text-[11px] text-slate-300 flex justify-between">
                  <span>Başlangıç:</span>
                  <span className="font-bold text-white">
                    {activeExercise.recommendedWeights.beginner}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 flex justify-between">
                  <span>Orta:</span>
                  <span className="font-bold text-white">
                    {activeExercise.recommendedWeights.intermediate}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 flex justify-between">
                  <span>İleri:</span>
                  <span className="font-bold text-orange-300">
                    {activeExercise.recommendedWeights.advanced}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase text-orange-400">
                  Set &amp; Tekrar Hedefi
                </div>
                <div className="text-[11px] text-slate-300 flex justify-between gap-1">
                  <span>Güç:</span>
                  <span className="font-bold text-white text-right">
                    {activeExercise.setsReps.strength}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 flex justify-between gap-1">
                  <span>Kas:</span>
                  <span className="font-bold text-white text-right">
                    {activeExercise.setsReps.hypertrophy}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 flex justify-between gap-1">
                  <span>Kondisyon:</span>
                  <span className="font-bold text-cyan-300 text-right truncate">
                    {activeExercise.setsReps.conditioning}
                  </span>
                </div>
              </div>
            </div>

            {/* Step-by-Step Form Checklist */}
            <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-orange-400" />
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

            {/* Active Muscles Breakdown */}
            <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-400" />
                Bu Harekette Çalışan Kas Zinciri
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
                    <div className="text-[10px] text-slate-400">{m.biomechanicalNote}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Common Mistakes */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Sık Yapılan Hatalar &amp; Sakatlık Önleme
              </div>
              {activeExercise.commonMistakes.map((cm, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-rose-950/25 border border-rose-500/25 text-[11px] space-y-1"
                >
                  <div className="font-semibold text-rose-200">❌ {cm.mistake}</div>
                  <div className="text-emerald-300">✅ Çözüm: {cm.fix}</div>
                </div>
              ))}
            </div>

            {/* Pro Tip */}
            <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-500/15 to-sky-500/10 border border-cyan-500/30 text-[11px] text-cyan-100 leading-relaxed">
              <div className="font-bold text-cyan-300 flex items-center gap-1 mb-0.5">
                <Sparkles className="w-3.5 h-3.5" /> Antrenör İpucu
              </div>
              {activeExercise.proTip}
            </div>
          </div>
        )}

        {/* TAB 3: REAL ANATOMICAL SUB-MUSCLES & ATTACHMENTS */}
        {coachTab === 'anatomy' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-[11px]">
              <div>
                <span className="font-bold text-cyan-300">Başlangıç (Origo): </span>
                <span className="text-slate-300">{group.originTr}</span>
              </div>
              <div>
                <span className="font-bold text-orange-300">Tutunma (İnsersiyo): </span>
                <span className="text-slate-300">{group.insertionTr}</span>
              </div>
              <div>
                <div className="font-bold text-slate-200 mb-1">Eklem Fonksiyonları:</div>
                <ul className="list-disc list-inside space-y-0.5 text-slate-300">
                  {group.actionsTr.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">
                3B Modeldeki Gerçek Kas Lifleri ({groupStructures.length})
              </span>
              {isolatedStructureId && (
                <button
                  onClick={() => onIsolateStructure(null)}
                  className="text-[10px] px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 font-semibold"
                >
                  Tümünü Göster
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {groupStructures.map((s) => {
                const isIso = isolatedStructureId === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => onIsolateStructure(isIso ? null : s.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition ${
                      isIso
                        ? 'bg-cyan-500/15 border-cyan-400/60'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {s.turkishName}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          s.layerDepth === 'deep'
                            ? 'bg-cyan-500/15 text-cyan-300'
                            : 'bg-orange-500/15 text-orange-300'
                        }`}
                      >
                        {s.tissue === 'tendon'
                          ? 'Tendon'
                          : s.layerDepth === 'deep'
                            ? 'Derin'
                            : 'Yüzeyel'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 italic mt-0.5">
                      {s.latinName} · {s.fmaId}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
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
                  Fareyle döndür · Yakınlaştır · Faz çubuğuyla her anı kare kare incele
                </p>
              </div>
              <button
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
