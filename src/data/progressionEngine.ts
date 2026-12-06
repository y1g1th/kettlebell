import {
  CompletedWorkoutLog,
  KettlebellExercise,
  MuscleGroupId,
  ProgressionState,
  RpeFeedback,
  UserAthleteProfile,
  WorkoutItem,
} from '../types/atlas';
import { EXERCISE_MAP, KETTLEBELL_EXERCISES, getExercisesForMuscleGroup } from './kettlebellExercises';
import { MUSCLE_GROUPS } from './muscleGroups';

export interface AthleteRankInfo {
  level: number;
  titleTr: string;
  currentXp: number;
  nextLevelXp: number;
  progressPercent: number;
  badgeColor: string;
}

const RANKS: Array<{ minXp: number; titleTr: string; color: string }> = [
  { minXp: 0, titleTr: 'Demir Adayı', color: '#94a3b8' },
  { minXp: 300, titleTr: 'Demir Tohumu', color: '#38bdf8' },
  { minXp: 800, titleTr: 'Çelik Menteşe', color: '#10b981' },
  { minXp: 1600, titleTr: 'Hardstyle Savaşçı', color: '#f97316' },
  { minXp: 2800, titleTr: 'Demir Atlas', color: '#f43f5e' },
];

export function getAthleteRank(xp: number): AthleteRankInfo {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1];
  if (!next) {
    return {
      level: idx + 1,
      titleTr: current.titleTr,
      currentXp: xp,
      nextLevelXp: current.minXp,
      progressPercent: 100,
      badgeColor: current.color,
    };
  }
  const span = next.minXp - current.minXp;
  const pct = Math.max(0, Math.min(100, Math.round(((xp - current.minXp) / span) * 100)));
  return {
    level: idx + 1,
    titleTr: current.titleTr,
    currentXp: xp,
    nextLevelXp: next.minXp,
    progressPercent: pct,
    badgeColor: current.color,
  };
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateStreakDays(logs: CompletedWorkoutLog[]): number {
  if (logs.length === 0) return 0;
  const dates = new Set(logs.map((l) => l.dateKey));
  let streak = 0;
  const cursor = new Date();
  // If user hasn't trained today yet, check starting from yesterday so active streak isn't lost mid-day
  if (!dates.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dates.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

const LIGHT_SKILL_EXERCISES = new Set([
  'kb_halo',
  'kb_bottoms_up_press',
  'kb_windmill',
  'kb_overhead_triceps',
  'kb_horn_curl',
  'kb_dead_bug_press',
  'kb_cossack_squat',
]);

const HEAVY_POWER_EXERCISES = new Set([
  'kb_two_hand_swing',
  'kb_hip_hinge_deadlift',
  'kb_glute_bridge',
  'kb_farmers_suitcase_carry',
  'kb_goblet_squat',
  'kb_gorilla_row',
]);

export function recommendWeightForExercise(
  ex: KettlebellExercise,
  profile: UserAthleteProfile
): { kg: number; labelTr: string } {
  const sorted = [...profile.ownedWeightsKg].sort((a, b) => a - b);
  if (sorted.length === 0) {
    const fallback = ex.recommendedWeights[profile.level];
    const m = fallback.match(/(\d+)/);
    return { kg: m ? Number(m[1]) : 12, labelTr: fallback };
  }

  const lightest = sorted[0];
  const heaviest = sorted[sorted.length - 1];
  const mid = sorted[Math.floor((sorted.length - 1) / 2)];

  let chosen = mid;
  if (LIGHT_SKILL_EXERCISES.has(ex.id)) {
    chosen = profile.level === 'advanced' ? mid : lightest;
  } else if (HEAVY_POWER_EXERCISES.has(ex.id)) {
    chosen = profile.level === 'beginner' ? mid : heaviest;
  } else {
    chosen = profile.level === 'beginner' ? lightest : profile.level === 'advanced' ? heaviest : mid;
  }

  return { kg: chosen, labelTr: `${chosen} kg Kettlebell` };
}

export function parseBaseReps(repsLabel: string): number {
  const m = repsLabel.match(/(\d+)/);
  return m ? Number(m[1]) : 10;
}

export function applyProgressionToRepsLabel(
  ex: KettlebellExercise,
  profile: UserAthleteProfile,
  progression: ProgressionState
): string {
  const baseStr =
    profile.goal === 'strength'
      ? ex.setsReps.strength
      : profile.goal === 'conditioning'
        ? ex.setsReps.conditioning
        : ex.setsReps.hypertrophy;

  const bonus = progression.exerciseRepBonus[ex.id] ?? 0;
  if (bonus <= 0) return baseStr;
  return `${baseStr} (+${bonus} Progresyon)`;
}

export function computeNeglectedMuscleGroups(
  logs: CompletedWorkoutLog[]
): MuscleGroupId[] {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const counts = new Map<MuscleGroupId, number>();
  for (const g of MUSCLE_GROUPS) counts.set(g.id, 0);

  for (const log of logs) {
    const ts = new Date(log.dateIso).getTime();
    if (Number.isFinite(ts) && ts >= cutoff) {
      for (const gid of log.muscleGroupsHit) {
        counts.set(gid, (counts.get(gid) ?? 0) + 1);
      }
    }
  }

  return [...counts.entries()]
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map((e) => e[0]);
}

export function getMuscleGroupHitCounts(
  logs: CompletedWorkoutLog[]
): Record<MuscleGroupId, number> {
  const counts = {} as Record<MuscleGroupId, number>;
  for (const g of MUSCLE_GROUPS) counts[g.id] = 0;
  for (const log of logs) {
    for (const gid of log.muscleGroupsHit) {
      counts[gid] = (counts[gid] ?? 0) + 1;
    }
  }
  return counts;
}

export interface GeneratedRoomWorkout {
  titleTr: string;
  subtitleTr: string;
  items: WorkoutItem[];
  targetMuscles: MuscleGroupId[];
  estimatedMinutes: number;
}

export function generateSmartRoomWorkout(
  profile: UserAthleteProfile,
  progression: ProgressionState,
  focusGroupId?: MuscleGroupId
): GeneratedRoomWorkout {
  const items: WorkoutItem[] = [];
  const usedIds = new Set<string>();

  if (profile.includeWarmup) {
    items.push({
      exerciseId: 'kb_halo',
      sets: 2,
      repsLabel: '6/yön (Eklem Isınması)',
    });
    usedIds.add('kb_halo');
  }

  const mainCount =
    profile.preferredDurationMin === 15
      ? 3
      : profile.preferredDurationMin === 35
        ? 5
        : 4;

  const picked: KettlebellExercise[] = [];

  if (focusGroupId) {
    const candidates = getExercisesForMuscleGroup(focusGroupId).filter(
      (ex) => !usedIds.has(ex.id)
    );
    for (const ex of candidates.slice(0, mainCount)) {
      picked.push(ex);
      usedIds.add(ex.id);
    }
  } else {
    const neglected = computeNeglectedMuscleGroups(progression.completedLogs);
    // Pick 1 primary exercise from neglected groups first, then fill balanced movement patterns
    for (const gid of neglected) {
      if (picked.length >= mainCount) break;
      const cands = getExercisesForMuscleGroup(gid).filter(
        (ex) => !usedIds.has(ex.id) && (profile.level !== 'beginner' || ex.difficulty !== 'İleri')
      );
      if (cands[0]) {
        picked.push(cands[0]);
        usedIds.add(cands[0].id);
      }
    }

    const goalPools: Record<UserAthleteProfile['goal'], string[]> = {
      strength: ['kb_clean_and_press', 'kb_double_front_squat', 'kb_gorilla_row', 'kb_turkish_getup', 'kb_farmers_suitcase_carry'],
      conditioning: ['kb_two_hand_swing', 'kb_single_arm_swing', 'kb_goblet_squat', 'kb_high_pull', 'kb_clean_and_press'],
      posture_armor: ['kb_gorilla_row', 'kb_windmill', 'kb_bottoms_up_press', 'kb_single_leg_rdl', 'kb_pullover'],
      all_around: ['kb_two_hand_swing', 'kb_goblet_squat', 'kb_military_press', 'kb_gorilla_row', 'kb_farmers_suitcase_carry'],
    };

    for (const id of goalPools[profile.goal]) {
      if (picked.length >= mainCount) break;
      if (usedIds.has(id)) continue;
      const ex = EXERCISE_MAP.get(id);
      if (ex) {
        picked.push(ex);
        usedIds.add(id);
      }
    }
  }

  // Fallback if still fewer than mainCount
  for (const ex of KETTLEBELL_EXERCISES) {
    if (picked.length >= mainCount) break;
    if (!usedIds.has(ex.id)) {
      picked.push(ex);
      usedIds.add(ex.id);
    }
  }

  const baseSets =
    profile.preferredDurationMin === 15 ? 3 : profile.preferredDurationMin === 35 ? 4 : 4;

  for (const ex of picked) {
    items.push({
      exerciseId: ex.id,
      sets: baseSets,
      repsLabel: applyProgressionToRepsLabel(ex, profile, progression),
    });
  }

  const targetSet = new Set<MuscleGroupId>();
  for (const it of items) {
    const ex = EXERCISE_MAP.get(it.exerciseId);
    if (!ex) continue;
    for (const act of ex.muscleActivation) {
      if (act.role === 'primary' || act.role === 'synergist') {
        targetSet.add(act.groupId);
      }
    }
  }

  const focusMeta = focusGroupId
    ? MUSCLE_GROUPS.find((g) => g.id === focusGroupId)
    : null;

  const titleTr = focusMeta
    ? `${focusMeta.nameTr.split(' (')[0]} Oda Odak Antrenmanı`
    : profile.goal === 'strength'
      ? 'Hardstyle Kuvvet Odağı'
      : profile.goal === 'conditioning'
        ? 'Metabolik Balistik Akış'
        : profile.goal === 'posture_armor'
          ? 'Omurga & Omuz Zırhı'
          : 'Koç Viktor: Akıllı Tüm Vücut Akışı';

  const subtitleTr = focusMeta
    ? `${profile.preferredDurationMin} dk · Seçili kas grubuna özel Kettlebell protokolü`
    : `${profile.preferredDurationMin} dk · Son 7 günde eksik kalan kasların öne çıkarıldı`;

  return {
    titleTr,
    subtitleTr,
    items,
    targetMuscles: [...targetSet],
    estimatedMinutes: profile.preferredDurationMin,
  };
}

export function recordCompletedWorkout(
  prev: ProgressionState,
  params: {
    titleTr: string;
    durationMin: number;
    items: WorkoutItem[];
    profile: UserAthleteProfile;
    rpe: RpeFeedback;
  }
): { nextState: ProgressionState; newLog: CompletedWorkoutLog } {
  let totalVolumeKg = 0;
  let totalSets = 0;
  const hitSet = new Set<MuscleGroupId>();
  const nextBonus = { ...prev.exerciseRepBonus };

  for (const it of params.items) {
    const ex = EXERCISE_MAP.get(it.exerciseId);
    if (!ex) continue;
    const { kg } = recommendWeightForExercise(ex, params.profile);
    const reps = parseBaseReps(it.repsLabel) + (prev.exerciseRepBonus[ex.id] ?? 0);
    totalVolumeKg += it.sets * reps * kg;
    totalSets += it.sets;

    for (const act of ex.muscleActivation) {
      if (act.role === 'primary' || act.role === 'synergist') {
        hitSet.add(act.groupId);
      }
    }

    if (params.rpe === 'easy') {
      const current = nextBonus[ex.id] ?? 0;
      nextBonus[ex.id] = Math.min(8, current + 2);
    }
  }

  const progressionNoteTr =
    params.rpe === 'easy'
      ? 'Harika! Koç Viktor bu hareketlere bir sonraki antrenman için +2 tekrar kademeli yükleme ekledi; istersen bir üst Kettlebell kilosuna geçebilirsin.'
      : params.rpe === 'ideal'
        ? 'Tam hedef bölgede çalıştın! Mevcut kilo ve tekrar bandında sinir-kas adaptasyonun güçleniyor.'
        : 'Zorlayıcı ama verimli seans! Bir sonraki antrenmanda aynı kiloyla temiz formu koruyup dinlenmeyi +15 sn uzun tut.';

  const earnedXp = 120 + totalSets * 15;
  const newLog: CompletedWorkoutLog = {
    id: `log_${Date.now()}`,
    dateIso: new Date().toISOString(),
    dateKey: getLocalDateKey(),
    titleTr: params.titleTr,
    durationMin: params.durationMin,
    totalVolumeKg: Math.round(totalVolumeKg),
    totalSets,
    rpe: params.rpe,
    muscleGroupsHit: [...hitSet],
    progressionNoteTr,
  };

  return {
    nextState: {
      xp: prev.xp + earnedXp,
      completedLogs: [newLog, ...prev.completedLogs].slice(0, 60),
      exerciseRepBonus: nextBonus,
    },
    newLog,
  };
}
