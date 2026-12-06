import React, { useState } from 'react';
import {
  X,
  Play,
  Trash2,
  Sparkles,
  Flame,
  Plus,
  Dumbbell,
  Zap,
  Check,
} from 'lucide-react';
import {
  AthleteLevel,
  BodyZone,
  KettlebellExercise,
  ProgressionState,
  TrainingGoal,
  UserAthleteProfile,
  WorkoutItem,
} from '../types/atlas';
import { EXERCISE_MAP, KETTLEBELL_EXERCISES } from '../data/kettlebellExercises';
import { MUSCLE_GROUP_MAP } from '../data/muscleGroups';
import {
  generateSmartRoomWorkout,
  recommendWeightForExercise,
} from '../data/progressionEngine';

interface WorkoutBuilderModalProps {
  open: boolean;
  embedded?: boolean;
  onClose?: () => void;
  items: WorkoutItem[];
  onUpdateItems: (next: WorkoutItem[], titleTr?: string) => void;
  profile: UserAthleteProfile;
  onChangeProfile: (next: UserAthleteProfile) => void;
  progression: ProgressionState;
  onPreviewExercise: (ex: KettlebellExercise) => void;
  onShowVolumeHeatmap: () => void;
  onStartRoomWorkout: () => void;
}

const AVAILABLE_WEIGHTS = [8, 12, 16, 20, 24, 28, 32];

const TEMPLATES: Array<{
  id: string;
  name: string;
  desc: string;
  items: WorkoutItem[];
}> = [
  {
    id: 'simple_sinister',
    name: 'Pavel Simple & Sinister',
    desc: '100 Tek El Swing + 10 Turkish Get-Up — Klasik kuvvet ve dayanıklılık',
    items: [
      { exerciseId: 'kb_halo', sets: 2, repsLabel: '8/yön (ısınma)' },
      { exerciseId: 'kb_single_arm_swing', sets: 8, repsLabel: '10/kol' },
      { exerciseId: 'kb_turkish_getup', sets: 4, repsLabel: '1 sağ + 1 sol' },
    ],
  },
  {
    id: 'posterior_fire',
    name: 'Arka Zincir Ateşi (15 Dk)',
    desc: 'Kalça, hamstring ve sırt duruşunu güçlendiren yüksek etkili akış',
    items: [
      { exerciseId: 'kb_two_hand_swing', sets: 4, repsLabel: '15 tekrar' },
      { exerciseId: 'kb_single_leg_rdl', sets: 3, repsLabel: '8/bacak' },
      { exerciseId: 'kb_gorilla_row', sets: 4, repsLabel: '10/kol' },
      { exerciseId: 'kb_glute_bridge', sets: 3, repsLabel: '15 tekrar' },
    ],
  },
  {
    id: 'armor_full',
    name: 'Tam Vücut Demir Zırh',
    desc: 'İtiş, çekiş, squat ve ağır taşıma ile dengeli tüm vücut hipertrofisi',
    items: [
      { exerciseId: 'kb_clean_and_press', sets: 4, repsLabel: '5/kol' },
      { exerciseId: 'kb_double_front_squat', sets: 4, repsLabel: '8 tekrar' },
      { exerciseId: 'kb_single_arm_row', sets: 4, repsLabel: '10/kol' },
      { exerciseId: 'kb_floor_press', sets: 3, repsLabel: '10 tekrar' },
      { exerciseId: 'kb_farmers_suitcase_carry', sets: 3, repsLabel: '35m yürüyüş' },
    ],
  },
  {
    id: 'core_shoulder',
    name: 'Core & Omuz Zırhı',
    desc: 'Anti-rotasyon, rotator manşet ve derin karın stabilite programı',
    items: [
      { exerciseId: 'kb_halo', sets: 3, repsLabel: '8/yön' },
      { exerciseId: 'kb_windmill', sets: 3, repsLabel: '5/taraf' },
      { exerciseId: 'kb_bottoms_up_press', sets: 3, repsLabel: '5/kol' },
      { exerciseId: 'kb_dead_bug_press', sets: 3, repsLabel: '10 tekrar' },
    ],
  },
];

export const WorkoutBuilderModal: React.FC<WorkoutBuilderModalProps> = ({
  open,
  embedded = false,
  onClose,
  items,
  onUpdateItems,
  profile,
  onChangeProfile,
  progression,
  onPreviewExercise,
  onShowVolumeHeatmap,
  onStartRoomWorkout,
}) => {
  const [configOpen, setConfigOpen] = useState(true);

  if (!open && !embedded) return null;

  const toggleWeight = (kg: number) => {
    const exists = profile.ownedWeightsKg.includes(kg);
    const next = exists
      ? profile.ownedWeightsKg.filter((w) => w !== kg)
      : [...profile.ownedWeightsKg, kg].sort((a, b) => a - b);
    onChangeProfile({ ...profile, ownedWeightsKg: next });
  };

  const handleGenerateSmart = () => {
    const gen = generateSmartRoomWorkout(profile, progression);
    onUpdateItems(gen.items, gen.titleTr);
  };

  // Compute Zone Coverage
  const zoneScores: Record<Exclude<BodyZone, 'all'>, number> = {
    posterior_chain: 0,
    lower_body: 0,
    upper_push: 0,
    back_grip: 0,
    core: 0,
  };

  for (const item of items) {
    const ex = EXERCISE_MAP.get(item.exerciseId);
    if (!ex) continue;
    for (const act of ex.muscleActivation) {
      const grp = MUSCLE_GROUP_MAP.get(act.groupId);
      if (!grp) continue;
      zoneScores[grp.zone] += item.sets * (act.emgPercent / 100);
    }
  }

  const maxZoneScore = Math.max(1, ...Object.values(zoneScores));
  const zoneLabels: Array<{ id: Exclude<BodyZone, 'all'>; label: string; suggestId: string }> = [
    { id: 'posterior_chain', label: 'Arka Zincir', suggestId: 'kb_two_hand_swing' },
    { id: 'lower_body', label: 'Alt Gövde', suggestId: 'kb_goblet_squat' },
    { id: 'upper_push', label: 'Üst İtiş', suggestId: 'kb_military_press' },
    { id: 'back_grip', label: 'Sırt', suggestId: 'kb_gorilla_row' },
    { id: 'core', label: 'Core', suggestId: 'kb_windmill' },
  ];

  const weakestZone = zoneLabels.reduce((min, cur) =>
    zoneScores[cur.id] < zoneScores[min.id] ? cur : min
  );

  const innerContent = (
    <div className="flex flex-col h-full overflow-hidden bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/85 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2 truncate">
            <Flame className="w-5 h-5 text-orange-400 shrink-0" />
            Oda Antrenmanım &amp; Kişisel Kettlebell Ayarları
          </h2>
          <p className="text-[11px] text-slate-400 truncate">
            Elindeki kiloları seç, akıllı program üret ve odada tam ekran başlat
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              onShowVolumeHeatmap();
              if (!embedded && onClose) onClose();
            }}
            className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition"
          >
            3B Hacim Haritası
          </button>
          {!embedded && onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Big Start Room Workout Hero CTA */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-500/20 via-rose-500/15 to-amber-500/20 border border-orange-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold text-orange-300 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-orange-400" />
              ODADA ANTRENMANA HAZIR MISIN?
            </div>
            <div className="text-[11px] text-slate-200 mt-0.5">
              {items.length} hareket · Dev sayaç, sesli gong, 3B form koçu ve ekran uyanık tutma aktif.
            </div>
          </div>
          <button
            onClick={() => {
              if (!embedded && onClose) onClose();
              onStartRoomWorkout();
            }}
            className="px-4 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            ODADA CANLI BAŞLAT
          </button>
        </div>

        {/* Personal Kettlebell Inventory & Smart Generator */}
        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setConfigOpen((o) => !o)}
              className="text-xs font-extrabold text-white flex items-center gap-1.5"
            >
              <Dumbbell className="w-4 h-4 text-cyan-400" />
              Odamdaki Kettlebell Kilolarım &amp; Profilim
            </button>
            <span className="text-[10px] text-cyan-300 font-semibold">
              {profile.ownedWeightsKg.length > 0
                ? profile.ownedWeightsKg.map((w) => `${w}kg`).join(', ')
                : 'Otomatik'}
            </span>
          </div>

          {configOpen && (
            <div className="space-y-3 pt-1">
              {/* Weight Chips */}
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_WEIGHTS.map((kg) => {
                  const active = profile.ownedWeightsKg.includes(kg);
                  return (
                    <button
                      key={kg}
                      onClick={() => toggleWeight(kg)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1 transition ${
                        active
                          ? 'bg-orange-500 text-slate-950 border-orange-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {kg} kg
                    </button>
                  );
                })}
              </div>

              {/* Level, Goal, Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="space-y-1">
                  <div className="text-slate-400 font-semibold">Seviye</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'beginner', label: 'Başlangıç' },
                        { id: 'intermediate', label: 'Orta' },
                        { id: 'advanced', label: 'İleri' },
                      ] as Array<{ id: AthleteLevel; label: string }>
                    ).map((lv) => (
                      <button
                        key={lv.id}
                        onClick={() => onChangeProfile({ ...profile, level: lv.id })}
                        className={`py-1 rounded-lg font-semibold border ${
                          profile.level === lv.id
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                            : 'bg-slate-950 text-slate-400 border-slate-800'
                        }`}
                      >
                        {lv.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-slate-400 font-semibold">Süre</div>
                  <div className="grid grid-cols-3 gap-1">
                    {([15, 25, 35] as const).map((min) => (
                      <button
                        key={min}
                        onClick={() =>
                          onChangeProfile({ ...profile, preferredDurationMin: min })
                        }
                        className={`py-1 rounded-lg font-semibold border ${
                          profile.preferredDurationMin === min
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                            : 'bg-slate-950 text-slate-400 border-slate-800'
                        }`}
                      >
                        {min} Dk
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-slate-400 font-semibold">Hedef</div>
                  <select
                    value={profile.goal}
                    onChange={(e) =>
                      onChangeProfile({
                        ...profile,
                        goal: e.target.value as TrainingGoal,
                      })
                    }
                    className="w-full py-1 px-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-semibold"
                  >
                    <option value="all_around">Tam Vücut Denge</option>
                    <option value="strength">Kuvvet &amp; Kas</option>
                    <option value="conditioning">Kondisyon &amp; Yağ Yakımı</option>
                    <option value="posture_armor">Postür &amp; Omurga Zırhı</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.includeWarmup}
                    onChange={(e) =>
                      onChangeProfile({ ...profile, includeWarmup: e.target.checked })
                    }
                    className="accent-orange-500 rounded"
                  />
                  Başlangıca 3 Dk Omuz/Eklem Isınması (Halo) Ekle
                </label>

                <button
                  onClick={handleGenerateSmart}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-400 hover:from-cyan-400 hover:to-sky-300 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <Sparkles className="w-4 h-4" />
                  Koç Viktor: Akıllı Gelişim Programı Üret
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Classic 1-Click Templates */}
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Klasik Kettlebell Şablonları
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => onUpdateItems(tpl.items, tpl.name)}
                className="text-left p-2.5 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-slate-800 hover:border-orange-500/40 transition"
              >
                <div className="text-xs font-bold text-orange-300">{tpl.name}</div>
                <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                  {tpl.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Workout List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Aktif Oda Listem ({items.length} Hareket)
            </span>
            {items.length > 0 && (
              <button
                onClick={() => onUpdateItems([])}
                className="text-[11px] text-rose-400 hover:text-rose-300"
              >
                Listeyi Temizle
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
              Listen boş. Yukarıdaki &ldquo;Akıllı Gelişim Programı Üret&rdquo; butonuna bas veya hareket kartlarından ekle.
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item, idx) => {
                const ex = EXERCISE_MAP.get(item.exerciseId);
                if (!ex) return null;
                const rec = recommendWeightForExercise(ex, profile);
                return (
                  <div
                    key={item.exerciseId}
                    className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <button
                        onClick={() => {
                          onPreviewExercise(ex);
                          if (!embedded && onClose) onClose();
                        }}
                        className="text-xs font-bold text-white hover:text-orange-400 text-left truncate block"
                      >
                        {idx + 1}. {ex.nameTr}
                      </button>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] mt-1">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">
                          {rec.labelTr}
                        </span>
                        <span className="text-slate-400">{item.repsLabel}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center rounded-lg bg-slate-950 border border-slate-800 text-xs">
                        <button
                          onClick={() =>
                            onUpdateItems(
                              items.map((it) =>
                                it.exerciseId === item.exerciseId
                                  ? { ...it, sets: Math.max(1, it.sets - 1) }
                                  : it
                              )
                            )
                          }
                          className="px-2 py-1 text-slate-300 hover:text-white"
                        >
                          -
                        </button>
                        <span className="px-1.5 font-bold text-orange-300">
                          {item.sets} Set
                        </span>
                        <button
                          onClick={() =>
                            onUpdateItems(
                              items.map((it) =>
                                it.exerciseId === item.exerciseId
                                  ? { ...it, sets: it.sets + 1 }
                                  : it
                              )
                            )
                          }
                          className="px-2 py-1 text-slate-300 hover:text-white"
                        >
                          +
                        </button>
                      </div>
                      <button
                        onClick={() =>
                          onUpdateItems(
                            items.filter((it) => it.exerciseId !== item.exerciseId)
                          )
                        }
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Muscle Coverage Bar Chart */}
        <div className="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white">
              Program Kas Kapsama Dengesi
            </span>
            {items.length > 0 && zoneScores[weakestZone.id] < maxZoneScore * 0.45 && (
              <button
                onClick={() => {
                  const already = items.some((i) => i.exerciseId === weakestZone.suggestId);
                  if (!already) {
                    const sug = KETTLEBELL_EXERCISES.find(
                      (e) => e.id === weakestZone.suggestId
                    );
                    if (sug) {
                      onUpdateItems([
                        ...items,
                        { exerciseId: sug.id, sets: 3, repsLabel: sug.setsReps.hypertrophy },
                      ]);
                    }
                  }
                }}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold hover:bg-cyan-500/25"
              >
                <Plus className="w-3 h-3" />
                Eksik ({weakestZone.label}) Ekle
              </button>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2">
            {zoneLabels.map((z) => {
              const pct =
                items.length === 0
                  ? 0
                  : Math.min(100, Math.round((zoneScores[z.id] / maxZoneScore) * 100));
              return (
                <div key={z.id} className="space-y-1">
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-orange-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-300 font-semibold truncate">
                    {z.label}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">%{pct}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) return innerContent;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {innerContent}
      </div>
    </div>
  );
};
