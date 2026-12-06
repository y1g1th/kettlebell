import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AnatomyStructureRecord,
  CameraPresetId,
  KettlebellExercise,
  LayerVisibilityConfig,
  MuscleGroupId,
  MuscleGroupRecord,
  VisualMode,
  WorkoutItem,
} from './types/atlas';
import { MUSCLE_GROUP_MAP, MUSCLE_GROUPS } from './data/muscleGroups';
import {
  KETTLEBELL_EXERCISES,
  getExercisesForMuscleGroup,
} from './data/kettlebellExercises';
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

const WORKOUT_STORAGE_KEY = 'iron_atlas_workout_v1';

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
    { exerciseId: 'kb_two_hand_swing', sets: 5, repsLabel: '15 tekrar' },
    { exerciseId: 'kb_goblet_squat', sets: 4, repsLabel: '10 tekrar' },
    { exerciseId: 'kb_gorilla_row', sets: 4, repsLabel: '10/kol' },
  ];
}

export const App: React.FC = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AtlasSceneManager | null>(null);

  const [loadState, setLoadState] = useState<ModelLoadState>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [visualMode, setVisualMode] = useState<VisualMode>('explorer');
  const [selectedGroupId, setSelectedGroupId] = useState<MuscleGroupId>('glutes');
  const [clickedStructure, setClickedStructure] =
    useState<AnatomyStructureRecord | null>(null);
  const [isolatedStructureId, setIsolatedStructureId] = useState<string | null>(
    null
  );
  const [selectedBone, setSelectedBone] =
    useState<AnatomyStructureRecord | null>(null);
  const [hoverPayload, setHoverPayload] = useState<HoverPayload | null>(null);

  const [activeExercise, setActiveExercise] = useState<KettlebellExercise>(
    KETTLEBELL_EXERCISES[0]
  );
  const [coachTab, setCoachTab] = useState<'exercises' | 'coach' | 'anatomy'>(
    'exercises'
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
  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(WORKOUT_STORAGE_KEY, JSON.stringify(workoutItems));
    } catch {
      // ignore
    }
    sceneRef.current?.setWorkoutItems(workoutItems);
  }, [workoutItems]);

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
    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleSelectGroup = useCallback((groupId: MuscleGroupId) => {
    setSelectedGroupId(groupId);
    setClickedStructure(null);
    setIsolatedStructureId(null);
    setSelectedBone(null);
    setVisualMode('explorer');
    const list = getExercisesForMuscleGroup(groupId);
    if (list.length > 0) setActiveExercise(list[0]);
    sceneRef.current?.setVisualMode('explorer');
    sceneRef.current?.setSelectedMuscleGroup(groupId, null, true);
  }, []);

  const handleSelectExercise = useCallback(
    (ex: KettlebellExercise, jumpToCoach = false) => {
      setActiveExercise(ex);
      setVisualMode('heatmap');
      sceneRef.current?.setActiveExercise(ex);
      sceneRef.current?.setVisualMode('heatmap');
      if (jumpToCoach) {
        setCoachTab('coach');
      }
    },
    []
  );

  const handleChangeVisualMode = useCallback(
    (mode: VisualMode) => {
      setVisualMode(mode);
      if (mode === 'heatmap') {
        sceneRef.current?.setActiveExercise(activeExercise);
      }
      sceneRef.current?.setVisualMode(mode);
    },
    [activeExercise]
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
    },
    []
  );

  const handleSelectExerciseFromSearch = useCallback((ex: KettlebellExercise) => {
    const primary = ex.muscleActivation.find((m) => m.role === 'primary') ?? ex.muscleActivation[0];
    if (primary) setSelectedGroupId(primary.groupId);
    setActiveExercise(ex);
    setVisualMode('heatmap');
    setCoachTab('coach');
    sceneRef.current?.setActiveExercise(ex);
    sceneRef.current?.setVisualMode('heatmap');
    if (primary) {
      sceneRef.current?.setSelectedMuscleGroup(primary.groupId, null, true);
    }
  }, []);

  const selectedGroup =
    MUSCLE_GROUP_MAP.get(selectedGroupId) ?? MUSCLE_GROUPS[0];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#050811] text-slate-100 overflow-hidden select-none">
      <TopStudioHeader
        loadState={loadState}
        visualMode={visualMode}
        onChangeVisualMode={handleChangeVisualMode}
        workoutCount={workoutItems.length}
        onOpenWorkoutModal={() => setWorkoutModalOpen(true)}
        onSelectMuscleGroupFromSearch={handleSelectFromSearch}
        onSelectExerciseFromSearch={handleSelectExerciseFromSearch}
      />

      <main className="flex-1 flex min-h-0 overflow-hidden">
        <MuscleNavigatorSidebar
          selectedGroupId={selectedGroupId}
          onSelectGroup={handleSelectGroup}
          layers={layers}
          onChangeLayers={handleChangeLayers}
        />

        {/* Center 3D Real Anatomy Viewport */}
        <section className="relative flex-1 min-w-0 bg-[#050811]">
          <div ref={viewportRef} className="w-full h-full" />

          <ViewportHUD
            hover={hoverPayload}
            selectedBone={selectedBone}
            visualMode={visualMode}
            activeExercise={activeExercise}
            autoRotate={autoRotate}
            onToggleAutoRotate={() => {
              const next = !autoRotate;
              setAutoRotate(next);
              sceneRef.current?.setAutoRotate(next);
            }}
            onCameraPreset={(p: CameraPresetId) =>
              sceneRef.current?.setCameraPreset(p)
            }
            onClearHeatmap={() => handleChangeVisualMode('explorer')}
          />

          {loadState === 'loading' && (
            <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-md flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-full border-4 border-orange-500/30 border-t-orange-500 animate-spin" />
              <div className="text-sm font-bold text-white">
                Gerçek BodyParts3D Anatomi Modelleri Hazırlanıyor...
              </div>
              <div className="text-xs text-slate-400">
                177 Kas &amp; Tendon + 242 Kemik Eșleştiriliyor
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

        <KettlebellCoachPanel
          group={selectedGroup}
          clickedStructure={clickedStructure}
          isolatedStructureId={isolatedStructureId}
          activeExercise={activeExercise}
          workoutItems={workoutItems}
          onSelectExercise={handleSelectExercise}
          onAddToWorkout={handleAddToWorkout}
          onIsolateStructure={handleIsolateStructure}
          onRepPhaseChange={(t) => sceneRef.current?.setRepPhase(t)}
          coachTab={coachTab}
          onChangeCoachTab={setCoachTab}
        />
      </main>

      <WorkoutBuilderModal
        open={workoutModalOpen}
        onClose={() => setWorkoutModalOpen(false)}
        items={workoutItems}
        onUpdateItems={setWorkoutItems}
        onPreviewExercise={(ex) => handleSelectExerciseFromSearch(ex)}
        onShowVolumeHeatmap={() => handleChangeVisualMode('workout_volume')}
      />
    </div>
  );
};

export default App;
