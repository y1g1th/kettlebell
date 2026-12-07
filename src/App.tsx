import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Dumbbell,
  ListChecks,
  Play,
} from 'lucide-react';
import {
  AnatomyStructureRecord,
  CameraPresetId,
  KettlebellExercise,
  LayerVisibilityConfig,
  MuscleGroupId,
  MuscleGroupRecord,
  ProgressionState,
  RpeFeedback,
  UserAthleteProfile,
  VisualMode,
  WorkoutItem,
} from './types/atlas';
import { MUSCLE_GROUP_MAP, MUSCLE_GROUPS } from './data/muscleGroups';
import {
  KETTLEBELL_EXERCISES,
  getExercisesForMuscleGroup,
} from './data/kettlebellExercises';
import {
  calculateStreakDays,
  generateSmartRoomWorkout,
  getAthleteRank,
  recordCompletedWorkout,
} from './data/progressionEngine';
import {
  AtlasSceneManager,
  HoverPayload,
  ModelLoadState,
} from './scene/AtlasSceneManager';
import { TopStudioHeader } from './components/TopStudioHeader';
import { MuscleNavigatorSidebar } from './components/MuscleNavigatorSidebar';
import { ViewportHUD } from './components/ViewportHUD';
import { KettlebellCoachPanel } from './components/KettlebellCoachPanel';
import { WorkoutBuilderModal } from './components/WorkoutBuilderModal';
import { RoomWorkoutPlayerModal } from './components/RoomWorkoutPlayerModal';
import { ProgressionAndCouncilModal } from './components/ProgressionAndCouncilModal';
import { IosInstallModal } from './components/IosInstallModal';
import { initIosAudioUnlock } from './utils/iosPlatform';

const WORKOUT_STORAGE_KEY = 'iron_atlas_workout_v1';
const PROFILE_STORAGE_KEY = 'iron_atlas_profile_v1';
const PROGRESSION_STORAGE_KEY = 'iron_atlas_progression_v1';

function loadSavedWorkout(): WorkoutItem[] {
  try {
    const raw = localStorage.getItem(WORKOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [
    { exerciseId: 'kb_halo', sets: 2, repsLabel: '6/yön (Isınma)' },
    { exerciseId: 'kb_two_hand_swing', sets: 4, repsLabel: '15 tekrar' },
    { exerciseId: 'kb_goblet_squat', sets: 4, repsLabel: '10 tekrar' },
    { exerciseId: 'kb_gorilla_row', sets: 4, repsLabel: '10/kol' },
  ];
}

function loadSavedProfile(): UserAthleteProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && Array.isArray(p.ownedWeightsKg)) return p;
    }
  } catch {
    // ignore
  }
  return {
    ownedWeightsKg: [12, 16],
    level: 'intermediate',
    goal: 'all_around',
    preferredDurationMin: 25,
    includeWarmup: true,
  };
}

function loadSavedProgression(): ProgressionState {
  try {
    const raw = localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p.xp === 'number' && Array.isArray(p.completedLogs)) return p;
    }
  } catch {
    // ignore
  }
  return {
    xp: 0,
    completedLogs: [],
    exerciseRepBonus: {},
  };
}

type MobilePane = 'program' | 'exercise';
type MobileStageView = 'motion' | 'anatomy';

export const App: React.FC = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AtlasSceneManager | null>(null);

  const [isDesktop, setIsDesktop] = useState<boolean>(() => window.innerWidth >= 1024);
  const [mobilePane, setMobilePane] = useState<MobilePane>('program');
  const [mobileStageView, setMobileStageView] = useState<MobileStageView>('motion');
  const [showAdvancedDissection, setShowAdvancedDissection] = useState(false);

  const [loadState, setLoadState] = useState<ModelLoadState>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [visualMode, setVisualMode] = useState<VisualMode>('heatmap');
  const [selectedGroupId, setSelectedGroupId] = useState<MuscleGroupId>('glutes');
  const [clickedStructure, setClickedStructure] =
    useState<AnatomyStructureRecord | null>(null);
  const [isolatedStructureId, setIsolatedStructureId] = useState<string | null>(null);
  const [selectedBone, setSelectedBone] = useState<AnatomyStructureRecord | null>(null);
  const [hoverPayload, setHoverPayload] = useState<HoverPayload | null>(null);

  const [activeExercise, setActiveExercise] = useState<KettlebellExercise>(
    KETTLEBELL_EXERCISES[0]
  );

  const [autoRotate, setAutoRotate] = useState(false);
  const [layers, setLayers] = useState<LayerVisibilityConfig>({
    superficialMusclesOpacity: 1,
    deepMusclesOpacity: 1,
    tendonsVisible: true,
    skeletonOpacity: 0.92,
    autoXrayFocus: false,
    bilateralSymmetry: true,
    clipAxis: 'none',
    clipPosition: 0.5,
  });

  const [workoutItems, setWorkoutItems] = useState<WorkoutItem[]>(loadSavedWorkout);
  const [workoutTitle, setWorkoutTitle] = useState<string>('Koç Viktor: Akıllı Tüm Vücut Akışı');
  const [profile, setProfile] = useState<UserAthleteProfile>(loadSavedProfile);
  const [progression, setProgression] = useState<ProgressionState>(loadSavedProgression);

  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [roomPlayerOpen, setRoomPlayerOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [progressSubTab, setProgressSubTab] = useState<'progress' | 'council'>('progress');
  const [iosModalOpen, setIosModalOpen] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('iphone') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    initIosAudioUnlock();
  }, []);

  // Track responsive breakpoint
  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Persist user state
  useEffect(() => {
    try {
      localStorage.setItem(WORKOUT_STORAGE_KEY, JSON.stringify(workoutItems));
    } catch {
      // ignore
    }
    sceneRef.current?.setWorkoutItems(workoutItems);
  }, [workoutItems]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(progression));
    } catch {
      // ignore
    }
  }, [progression]);

  // Initialize 3D Real Anatomy Scene (kept mounted cleanly so GLB models never reload)
  useEffect(() => {
    if (!viewportRef.current) return;
    const manager = new AtlasSceneManager(viewportRef.current, {
      onLoadStateChange: (state, err) => {
        setLoadState(state);
        if (err) setLoadError(err);
      },
      onSelectMuscleGroup: (groupId, structure) => {
        setSelectedGroupId(groupId);
        setClickedStructure(structure);
        setIsolatedStructureId(null);
        setSelectedBone(null);
        const list = getExercisesForMuscleGroup(groupId);
        if (list.length > 0) setActiveExercise(list[0]);
        setVisualMode('explorer');
        manager.setVisualMode('explorer');
        manager.setSelectedMuscleGroup(groupId, null, true);
      },
      onSelectBone: (structure) => {
        setSelectedBone(structure);
      },
      onHoverStructure: (payload) => {
        setHoverPayload(payload);
      },
    });
    sceneRef.current = manager;
    manager.setWorkoutItems(workoutItems);
    manager.setActiveExercise(activeExercise);
    manager.setVisualMode('heatmap');
    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, []);

  const atlasVisible = !roomPlayerOpen && (isDesktop || (mobilePane === 'exercise' && mobileStageView === 'anatomy'));
  const motionVisible = !roomPlayerOpen && (isDesktop || (mobilePane === 'exercise' && mobileStageView === 'motion'));

  // Pause background 3D anatomy render when hidden on mobile or during full-screen Room Player
  useEffect(() => {
    sceneRef.current?.setPaused(!atlasVisible);
    if (atlasVisible) {
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
  }, [atlasVisible]);

  const handleSelectGroup = useCallback(
    (groupId: MuscleGroupId) => {
      setSelectedGroupId(groupId);
      setClickedStructure(null);
      setIsolatedStructureId(null);
      setSelectedBone(null);
      setVisualMode('explorer');
      const list = getExercisesForMuscleGroup(groupId);
      if (list.length > 0) setActiveExercise(list[0]);
      sceneRef.current?.setVisualMode('explorer');
      sceneRef.current?.setSelectedMuscleGroup(groupId, null, true);
      if (!isDesktop) {
        setMobilePane('exercise');
      }
    },
    [isDesktop]
  );

  const handleSelectExercise = useCallback(
    (ex: KettlebellExercise, jumpToCoach = false) => {
      const primary =
        ex.muscleActivation.find((m) => m.role === 'primary') ?? ex.muscleActivation[0];
      if (primary) setSelectedGroupId(primary.groupId);
      setActiveExercise(ex);
      setVisualMode('heatmap');
      sceneRef.current?.setActiveExercise(ex);
      sceneRef.current?.setVisualMode('heatmap');
      if (jumpToCoach && !isDesktop) {
        setMobilePane('exercise');
        setMobileStageView('motion');
      }
    },
    [isDesktop]
  );

  const handleChangeVisualMode = useCallback(
    (mode: VisualMode) => {
      setVisualMode(mode);
      if (mode === 'heatmap') {
        sceneRef.current?.setActiveExercise(activeExercise);
      }
      sceneRef.current?.setVisualMode(mode);
      if (!isDesktop) {
        setMobilePane('exercise');
        setMobileStageView('anatomy');
      }
    },
    [activeExercise, isDesktop]
  );

  const handleChangeLayers = useCallback((next: LayerVisibilityConfig) => {
    setLayers(next);
    sceneRef.current?.setLayers(next);
  }, []);

  const handleIsolateStructure = useCallback(
    (structureId: string | null) => {
      setIsolatedStructureId(structureId);
      setVisualMode('explorer');
      sceneRef.current?.setVisualMode('explorer');
      sceneRef.current?.setSelectedMuscleGroup(selectedGroupId, structureId, true);
    },
    [selectedGroupId]
  );

  const handleAddToWorkout = useCallback((ex: KettlebellExercise) => {
    setWorkoutItems((prev) => {
      if (prev.some((i) => i.exerciseId === ex.id)) {
        return prev.filter((i) => i.exerciseId !== ex.id);
      }
      return [
        ...prev,
        { exerciseId: ex.id, sets: 4, repsLabel: ex.setsReps.hypertrophy },
      ];
    });
  }, []);

  const handleSelectFromSearch = useCallback(
    (group: MuscleGroupRecord, structure?: AnatomyStructureRecord) => {
      setSelectedGroupId(group.id);
      setClickedStructure(structure ?? null);
      setIsolatedStructureId(structure ? structure.id : null);
      setVisualMode('explorer');
      const list = getExercisesForMuscleGroup(group.id);
      if (list.length > 0) setActiveExercise(list[0]);
      sceneRef.current?.setVisualMode('explorer');
      sceneRef.current?.setSelectedMuscleGroup(
        group.id,
        structure ? structure.id : null,
        true
      );
      if (!isDesktop) {
        setMobilePane('exercise');
        setMobileStageView('anatomy');
      }
    },
    [isDesktop]
  );

  const handleSelectExerciseFromSearch = useCallback(
    (ex: KettlebellExercise) => {
      handleSelectExercise(ex, true);
    },
    [handleSelectExercise]
  );

  const handleTrainTargetGroupInRoom = useCallback(
    (groupId: MuscleGroupId) => {
      const gen = generateSmartRoomWorkout(profile, progression, groupId);
      setWorkoutItems(gen.items);
      setWorkoutTitle(gen.titleTr);
      setRoomPlayerOpen(true);
    },
    [profile, progression]
  );

  const handleCompleteRoomWorkout = useCallback(
    (rpe: RpeFeedback, durationMin: number) => {
      const { nextState, newLog } = recordCompletedWorkout(progression, {
        titleTr: workoutTitle,
        durationMin,
        items: workoutItems,
        profile,
        rpe,
      });
      setProgression(nextState);
      return newLog;
    },
    [progression, workoutTitle, workoutItems, profile]
  );

  const selectedGroup = MUSCLE_GROUP_MAP.get(selectedGroupId) ?? MUSCLE_GROUPS[0];
  const streakDays = calculateStreakDays(progression.completedLogs);
  const rank = getAthleteRank(progression.xp);

  return (
    <div className="app-dvh w-screen flex flex-col bg-[#050811] text-slate-100 overflow-hidden select-none">
      <TopStudioHeader
        loadState={loadState}
        visualMode={visualMode}
        onChangeVisualMode={handleChangeVisualMode}
        showAdvancedDissection={showAdvancedDissection}
        onToggleAdvancedDissection={() => setShowAdvancedDissection((v) => !v)}
        workoutCount={workoutItems.length}
        streakDays={streakDays}
        rankTitle={rank.titleTr}
        onOpenWorkoutModal={() => setWorkoutModalOpen(true)}
        onStartRoomWorkout={() => setRoomPlayerOpen(true)}
        onOpenProgress={() => {
          setProgressSubTab('progress');
          setProgressModalOpen(true);
        }}
        onOpenCouncil={() => {
          setProgressSubTab('council');
          setProgressModalOpen(true);
        }}
        onOpenIosInstall={() => setIosModalOpen(true)}
        onSelectMuscleGroupFromSearch={handleSelectFromSearch}
        onSelectExerciseFromSearch={handleSelectExerciseFromSearch}
      />

      {/* Main Content Area: Calm Focus Mode */}
      <main className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Navigator (Programım | Kas Seç) */}
        {(isDesktop || mobilePane === 'program') && (
          <MuscleNavigatorSidebar
            selectedGroupId={selectedGroupId}
            onSelectGroup={handleSelectGroup}
            layers={layers}
            onChangeLayers={handleChangeLayers}
            workoutItems={workoutItems}
            activeExerciseId={activeExercise.id}
            onSelectExercise={handleSelectExercise}
            onOpenWorkoutModal={() => setWorkoutModalOpen(true)}
            onStartRoomWorkout={() => setRoomPlayerOpen(true)}
            showAdvancedDissection={showAdvancedDissection}
            fullWidthMobile={!isDesktop}
          />
        )}

        {/* Right / Main Area: Desktop Anatomy + Coach OR Mobile 3B View Switch */}
        <div
          className={`flex-1 min-w-0 h-full flex flex-col overflow-hidden relative ${
            isDesktop || mobilePane === 'exercise' ? 'flex' : 'hidden'
          }`}
        >
          {/* Mobile Inline Switch: 3B Hareket | 3B Kas Haritası */}
          {!isDesktop && (
            <div className="shrink-0 px-3 py-2 bg-slate-950/95 border-b border-slate-800/80 flex items-center gap-1.5 z-20">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 flex-1">
                <button
                  type="button"
                  onClick={() => setMobileStageView('motion')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition ${
                    mobileStageView === 'motion'
                      ? 'bg-orange-500 text-slate-950 shadow'
                      : 'text-slate-300'
                  }`}
                >
                  🏋️ 3B Hareket
                </button>
                <button
                  type="button"
                  onClick={() => setMobileStageView('anatomy')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition ${
                    mobileStageView === 'anatomy'
                      ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow'
                      : 'text-slate-300'
                  }`}
                >
                  🧬 3B Kas Haritası
                </button>
              </div>
            </div>
          )}

          {/* Split Center Atlas + Right Coach (Desktop) / Stacked Layer (Mobile) */}
          <div className="relative flex-1 min-h-0 flex overflow-hidden">
            {/* 3D Anatomy Atlas Viewport (always mounted cleanly) */}
            <section
              className={
                isDesktop
                  ? 'relative flex-1 h-full min-w-0 bg-[#050811]'
                  : `absolute inset-0 bg-[#050811] transition-opacity duration-150 ${
                      mobileStageView === 'anatomy'
                        ? 'opacity-100 z-10'
                        : 'opacity-0 pointer-events-none -z-10'
                    }`
              }
            >
              <div ref={viewportRef} className="w-full h-full" />

              <ViewportHUD
                hover={hoverPayload}
                selectedBone={selectedBone}
                visualMode={visualMode}
                activeExercise={activeExercise}
                autoRotate={autoRotate}
                showAdvancedDissection={showAdvancedDissection}
                onToggleAutoRotate={() => {
                  const next = !autoRotate;
                  setAutoRotate(next);
                  sceneRef.current?.setAutoRotate(next);
                }}
                onCameraPreset={(p: CameraPresetId) => sceneRef.current?.setCameraPreset(p)}
                onClearHeatmap={() => handleChangeVisualMode('explorer')}
              />

              {loadState === 'loading' && (
                <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-md flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-full border-4 border-orange-500/30 border-t-orange-500 animate-spin" />
                  <div className="text-sm font-bold text-white text-center px-4">
                    3B Anatomi Modelleri Hazırlanıyor...
                  </div>
                </div>
              )}

              {loadState === 'error' && (
                <div className="absolute inset-0 z-30 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
                  <div className="text-rose-400 font-bold text-base">
                    3B Anatomi Modelleri Yüklenemedi
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{loadError}</div>
                </div>
              )}
            </section>

            {/* Immediate 3D Kettlebell Motion Coach */}
            {(isDesktop || mobileStageView === 'motion') && (
              <div className={isDesktop ? 'h-full flex z-20' : 'w-full h-full flex z-20'}>
                <KettlebellCoachPanel
                  group={selectedGroup}
                  clickedStructure={clickedStructure}
                  isolatedStructureId={isolatedStructureId}
                  activeExercise={activeExercise}
                  workoutItems={workoutItems}
                  profile={profile}
                  isMobileFullWidth={!isDesktop}
                  motionPaused={!motionVisible}
                  onSelectExercise={handleSelectExercise}
                  onAddToWorkout={handleAddToWorkout}
                  onIsolateStructure={handleIsolateStructure}
                  onRepPhaseChange={(t) => sceneRef.current?.setRepPhase(t)}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Calm Mobile Bottom Navigation: Program & Kas | 3B Hareket | Başlat */}
      {!isDesktop && (
        <nav className="safe-pb shrink-0 w-full border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-xl px-2 pt-1.5 pb-1 grid grid-cols-3 gap-1.5 z-30">
          <button
            type="button"
            onClick={() => setMobilePane('program')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold gap-0.5 transition ${
              mobilePane === 'program'
                ? 'bg-orange-500/20 text-orange-300 border border-orange-500/35'
                : 'text-slate-400'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>Program &amp; Kas</span>
          </button>

          <button
            type="button"
            onClick={() => setMobilePane('exercise')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold gap-0.5 transition ${
              mobilePane === 'exercise'
                ? 'bg-orange-500/20 text-orange-300 border border-orange-500/35'
                : 'text-slate-400'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            <span>3B Hareket</span>
          </button>

          <button
            type="button"
            onClick={() => setRoomPlayerOpen(true)}
            className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-black gap-0.5 bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-lg shadow-orange-500/20"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Başlat</span>
          </button>
        </nav>
      )}

      {/* Modals (Accessible from Gelişmiş or Start CTA) */}
      <WorkoutBuilderModal
        open={workoutModalOpen}
        onClose={() => setWorkoutModalOpen(false)}
        items={workoutItems}
        onUpdateItems={(next, title) => {
          setWorkoutItems(next);
          if (title) setWorkoutTitle(title);
        }}
        profile={profile}
        onChangeProfile={setProfile}
        progression={progression}
        onPreviewExercise={(ex) => handleSelectExerciseFromSearch(ex)}
        onShowVolumeHeatmap={() => handleChangeVisualMode('workout_volume')}
        onStartRoomWorkout={() => setRoomPlayerOpen(true)}
      />

      <ProgressionAndCouncilModal
        open={progressModalOpen}
        initialSubTab={progressSubTab}
        progression={progression}
        onClose={() => setProgressModalOpen(false)}
        onTrainNeglectedGroup={handleTrainTargetGroupInRoom}
        onResetProgression={() =>
          setProgression({ xp: 0, completedLogs: [], exerciseRepBonus: {} })
        }
      />

      <RoomWorkoutPlayerModal
        open={roomPlayerOpen}
        titleTr={workoutTitle}
        items={workoutItems}
        profile={profile}
        progression={progression}
        onClose={() => setRoomPlayerOpen(false)}
        onCompleteWorkout={handleCompleteRoomWorkout}
      />

      <IosInstallModal
        open={iosModalOpen}
        onClose={() => setIosModalOpen(false)}
      />
    </div>
  );
};

export default App;
