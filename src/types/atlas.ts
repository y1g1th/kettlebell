export type MuscleGroupId =
  | 'glutes'
  | 'hamstrings'
  | 'quadriceps'
  | 'adductors'
  | 'calves_shins'
  | 'hip_flexors'
  | 'erector_spinae'
  | 'abs_core'
  | 'obliques'
  | 'lats'
  | 'upper_back_traps'
  | 'deltoids'
  | 'rotator_cuff_serratus'
  | 'chest'
  | 'biceps_triceps'
  | 'forearms_grip';

export type BodyZone =
  | 'all'
  | 'posterior_chain'
  | 'lower_body'
  | 'upper_push'
  | 'back_grip'
  | 'core';

export type VisualMode = 'explorer' | 'heatmap' | 'workout_volume';

export type ActivationRole = 'primary' | 'synergist' | 'stabilizer';

export type TissueKind = 'muscle' | 'tendon' | 'bone' | 'cartilage' | 'disc';

export type LayerDepth = 'superficial' | 'deep';

export type ClipAxis = 'none' | 'x' | 'y' | 'z';

export type CameraPresetId =
  | 'anterior'
  | 'posterior'
  | 'lateral_left'
  | 'lateral_right'
  | 'upper_front'
  | 'upper_back'
  | 'lower_front'
  | 'lower_back';

export type MotionArchetype =
  | 'hinge_swing'
  | 'snatch_overhead'
  | 'clean_rack'
  | 'goblet_squat'
  | 'strict_press'
  | 'bent_row'
  | 'turkish_getup'
  | 'windmill'
  | 'floor_press'
  | 'lunge_rdl'
  | 'halo'
  | 'curl_ext_carry';

export interface ModelTransformMeta {
  scale: number;
  position: [number, number, number];
}

export interface AnatomyStructureRecord {
  id: string;
  meshName: string;
  fmaId: string | null;
  englishName: string;
  latinName: string;
  turkishName: string;
  tissue: TissueKind;
  upstreamGroup: string;
  layerDepth: LayerDepth;
  groupId: MuscleGroupId | null;
  side: 'left' | 'right' | 'bilateral' | 'midline';
  worldCenter: [number, number, number];
  worldBounds: {
    min: [number, number, number];
    max: [number, number, number];
  };
  descriptionEn: string;
}

export interface MuscleGroupRecord {
  id: MuscleGroupId;
  nameTr: string;
  nameLat: string;
  zone: Exclude<BodyZone, 'all'>;
  zoneLabelTr: string;
  accentHex: string;
  originTr: string;
  insertionTr: string;
  actionsTr: string[];
  kettlebellInsightTr: string;
  specialNoteTr?: string;
  defaultCameraPreset: CameraPresetId;
}

export interface MuscleActivation {
  groupId: MuscleGroupId;
  role: ActivationRole;
  emgPercent: number;
  biomechanicalNote: string;
}

export interface MotionPhase {
  name: string;
  cue: string;
  breathing: string;
  startT: number;
  endT: number;
}

export interface ExerciseMistake {
  mistake: string;
  fix: string;
}

export interface KettlebellExercise {
  id: string;
  nameTr: string;
  nameEn: string;
  category: 'Balistik' | 'Grind / Alt Gövde' | 'Grind / Üst Gövde' | 'Core & Stabilite';
  difficulty: 'Başlangıç' | 'Orta' | 'İleri';
  equipment: 'Tek Kettlebell' | 'Çift Kettlebell' | 'Tek veya Çift KB';
  recommendedWeights: {
    beginner: string;
    intermediate: string;
    advanced: string;
  };
  setsReps: {
    strength: string;
    hypertrophy: string;
    conditioning: string;
  };
  muscleActivation: MuscleActivation[];
  motionArchetype: MotionArchetype;
  motionVariant?: string;
  phases: [MotionPhase, MotionPhase, MotionPhase, MotionPhase];
  stepByStep: string[];
  commonMistakes: [ExerciseMistake, ExerciseMistake, ExerciseMistake];
  proTip: string;
}

export interface WorkoutItem {
  exerciseId: string;
  sets: number;
  repsLabel: string;
}

export interface LayerVisibilityConfig {
  superficialMusclesOpacity: number;
  deepMusclesOpacity: number;
  tendonsVisible: boolean;
  skeletonOpacity: number;
  autoXrayFocus: boolean;
  bilateralSymmetry: boolean;
  clipAxis: ClipAxis;
  clipPosition: number;
}
