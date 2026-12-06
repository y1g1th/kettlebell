import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Dumbbell,
  Eye,
  Flame,
  Layers,
  Play,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  AnatomyStructureRecord,
  CameraPresetId,
  KettlebellExercise,
  LayerVisibilityConfig,
  MobileTabId,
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

export const App: React.FC = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AtlasSceneManager | null>(null);

  const [isDesktop, setIsDesktop] = useState<boolean>(() => window.innerWidth >= 1024);
  const [mobileTab, setMobileTab] = useState<MobileTabId>('atlas');

  const [loadState, setLoadState] = useState<ModelLoadState>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [visualMode, setVisualMode] = useState<VisualMode>('explorer');
  const [selectedGroupId, setSelectedGroupId] = useState<MuscleGroupId>('glutes');
  const [clickedStructure, setClickedStructure] =
    useState<AnatomyStructureRecord | null>(null);
  const [isolatedStructureId, setIsolatedStructureId] = useState<string | null>(null);
  const [selectedBone, setSelectedBone] = useState<AnatomyStructureRecord | null>(null);
  const [hoverPayload, setHoverPayload] = useState<HoverPayload | null>(null);

  const [activeExercise, setActiveExercise] = useState<KettlebellExercise>(
    KETTLEBELL_EXERCISES[0]
  );
  const [coachTab, setCoachTab] = useState<'exercises' | 'coach' | 'anatomy'>('exercises');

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

  // Initialize 3D Real Anatomy Scene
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

  // Pause background 3D anatomy render when hidden on mobile or during full-screen Room Player
  useEffect(() => {
    const atlasHidden = (!isDesktop && mobileTab !== 'atlas') || roomPlayerOpen;
    sceneRef.current?.setPaused(atlasHidden);
  }, [isDesktop, mobileTab, roomPlayerOpen]);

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
        if (!isDesktop) setMobileTab('coach');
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
      if (!isDesktop) setMobileTab('atlas');
    },
    [isDesktop]
  );

  const handleSelectExerciseFromSearch = useCallback(
    (ex: KettlebellExercise) => {
      const primary =
        ex.muscleActivation.find((m) => m.role === 'primary') ?? ex.muscleActivation[0];
      if (primary) setSelectedGroupId(primary.groupId);
      setActiveExercise(ex);
      setVisualMode('heatmap');
      setCoachTab('coach');
      sceneRef.current?.setActiveExercise(ex);
      sceneRef.current?.setVisualMode('heatmap');
      if (primary) {
        sceneRef.current?.setSelectedMuscleGroup(primary.groupId, null, true);
      }
      if (!isDesktop) setMobileTab('coach');
    },
    [isDesktop]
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
  const isPeelingSuperficial = layers.superficialMusclesOpacity < 0.25;

  return (
    <div className="app-dvh w-screen flex flex-col bg-[#050811] text-slate-100 overflow-hidden select-none">
      <TopStudioHeader
        isDesktop={isDesktop}
        loadState={loadState}
        visualMode={visualMode}
        onChangeVisualMode={handleChangeVisualMode}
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

      {/* Main Content Area */}
      <main className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Desktop Left Sidebar */}
        {isDesktop && (
          <MuscleNavigatorSidebar
            selectedGroupId={selectedGroupId}
            onSelectGroup={handleSelectGroup}
            layers={layers}
            onChangeLayers={handleChangeLayers}
          />
        )}

        {/* 3D Real Anatomy Viewport (Desktop Center OR Mobile Tab 1) */}
        <section
          className={`relative flex-1 min-w-0 h-full bg-[#050811] ${
            isDesktop || mobileTab === 'atlas' ? 'block' : 'hidden'
          }`}
        >
          <div ref={viewportRef} className="w-full h-full" />

          {/* Mobile Top Muscle Group Strip + Dissection Quick Pills */}
          {!isDesktop && (
            <div className="absolute top-2 left-2 right-2 z-20 space-y-1.5 pointer-events-none">
              <div className="pointer-events-auto flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {MUSCLE_GROUPS.map((g) => {
                  const active = g.id === selectedGroupId;
                  return (
                    <button
                      key={g.id}
                      onClick={() => handleSelectGroup(g.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border flex items-center gap-1.5 shrink-0 backdrop-blur-md transition ${
                        active
                          ? 'bg-orange-500 text-slate-950 border-orange-400 shadow-lg'
                          : 'bg-slate-950/80 text-slate-200 border-slate-800'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: active ? '#050811' : g.accentHex }}
                      />
                      {g.nameTr.split(' (')[0]}
                    </button>
                  );
                })}
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  onClick={() =>
                    handleChangeLayers({
                      ...layers,
                      superficialMusclesOpacity: isPeelingSuperficial ? 1 : 0.08,
                      deepMusclesOpacity: 1,
                    })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-md flex items-center gap-1 ${
                    isPeelingSuperficial
                      ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50'
                      : 'bg-slate-950/80 text-slate-300 border-slate-800'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  {isPeelingSuperficial ? 'Yüzeyel Soyuldu' : 'Yüzeyel Soy'}
                </button>
                <button
                  onClick={() =>
                    handleChangeLayers({ ...layers, autoXrayFocus: !layers.autoXrayFocus })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-md flex items-center gap-1 ${
                    layers.autoXrayFocus
                      ? 'bg-orange-500/25 text-orange-200 border-orange-400/50'
                      : 'bg-slate-950/80 text-slate-300 border-slate-800'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  X-Ray
                </button>
                <button
                  onClick={() =>
                    handleChangeVisualMode(visualMode === 'heatmap' ? 'explorer' : 'heatmap')
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-md flex items-center gap-1 ${
                    visualMode === 'heatmap'
                      ? 'bg-rose-500/30 text-rose-200 border-rose-400/60'
                      : 'bg-slate-950/80 text-slate-300 border-slate-800'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  EMG
                </button>
              </div>
            </div>
          )}

          {isDesktop && (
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
              onCameraPreset={(p: CameraPresetId) => sceneRef.current?.setCameraPreset(p)}
              onClearHeatmap={() => handleChangeVisualMode('explorer')}
            />
          )}

          {/* Mobile Bottom Selected Muscle Action Card */}
          {!isDesktop && (
            <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 p-3 rounded-2xl bg-slate-950/92 backdrop-blur-xl border border-orange-500/40 shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-orange-400">
                    {selectedGroup.zoneLabelTr} · {getExercisesForMuscleGroup(selectedGroup.id).length} Hareket
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">
                    {clickedStructure ? clickedStructure.turkishName : selectedGroup.nameTr}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => sceneRef.current?.setCameraPreset('anterior')}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-semibold text-slate-300"
                  >
                    Ön
                  </button>
                  <button
                    onClick={() => sceneRef.current?.setCameraPreset('posterior')}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-semibold text-slate-300"
                  >
                    Arka
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setCoachTab('exercises');
                    setMobileTab('coach');
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Dumbbell className="w-3.5 h-3.5 text-orange-400" />
                  Hareketleri Gör
                </button>
                <button
                  onClick={() => handleTrainTargetGroupInRoom(selectedGroup.id)}
                  className="py-2 px-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Odada Çalıştır
                </button>
              </div>
            </div>
          )}

          {loadState === 'loading' && (
            <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-md flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-full border-4 border-orange-500/30 border-t-orange-500 animate-spin" />
              <div className="text-sm font-bold text-white text-center px-4">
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

        {/* Right Panel (Desktop) OR Mobile Tab 2 (Hareket Koçu) */}
        {(isDesktop || mobileTab === 'coach') && (
          <div className={isDesktop ? 'h-full flex' : 'w-full h-full flex flex-col'}>
            {!isDesktop && (
              <div className="px-3 py-2 bg-slate-950 border-b border-slate-800 flex gap-1.5 overflow-x-auto shrink-0">
                {MUSCLE_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => handleSelectGroup(g.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border shrink-0 ${
                      g.id === selectedGroupId
                        ? 'bg-orange-500 text-slate-950 border-orange-400'
                        : 'bg-slate-900 text-slate-300 border-slate-800'
                    }`}
                  >
                    {g.nameTr.split(' (')[0]}
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1 min-h-0 flex">
              <KettlebellCoachPanel
                group={selectedGroup}
                clickedStructure={clickedStructure}
                isolatedStructureId={isolatedStructureId}
                activeExercise={activeExercise}
                workoutItems={workoutItems}
                profile={profile}
                isMobileFullWidth={!isDesktop}
                motionPaused={(!isDesktop && mobileTab !== 'coach') || roomPlayerOpen}
                onSelectExercise={handleSelectExercise}
                onAddToWorkout={handleAddToWorkout}
                onIsolateStructure={handleIsolateStructure}
                onRepPhaseChange={(t) => sceneRef.current?.setRepPhase(t)}
                coachTab={coachTab}
                onChangeCoachTab={setCoachTab}
              />
            </div>
          </div>
        )}

        {/* Mobile Tab 3: Oda Programım */}
        {!isDesktop && mobileTab === 'room_workout' && (
          <div className="w-full h-full overflow-hidden">
            <WorkoutBuilderModal
              open={true}
              embedded={true}
              items={workoutItems}
              onUpdateItems={(next, title) => {
                setWorkoutItems(next);
                if (title) setWorkoutTitle(title);
              }}
              profile={profile}
              onChangeProfile={setProfile}
              progression={progression}
              onPreviewExercise={(ex) => handleSelectExerciseFromSearch(ex)}
              onShowVolumeHeatmap={() => {
                handleChangeVisualMode('workout_volume');
                setMobileTab('atlas');
              }}
              onStartRoomWorkout={() => setRoomPlayerOpen(true)}
            />
          </div>
        )}

        {/* Mobile Tab 4: Gelişim & Heyet */}
        {!isDesktop && mobileTab === 'progress' && (
          <div className="w-full h-full overflow-hidden">
            <ProgressionAndCouncilModal
              open={true}
              embedded={true}
              progression={progression}
              onTrainNeglectedGroup={handleTrainTargetGroupInRoom}
              onResetProgression={() =>
                setProgression({ xp: 0, completedLogs: [], exerciseRepBonus: {} })
              }
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom 4-Tab Thumb Navigation */}
      {!isDesktop && (
        <nav className="safe-pb shrink-0 w-full border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-xl px-1.5 pt-1.5 grid grid-cols-4 gap-1 z-30">
          <button
            onClick={() => setMobileTab('atlas')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 transition ${
              mobileTab === 'atlas'
                ? 'bg-orange-500/20 text-orange-300'
                : 'text-slate-400'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>3B Atlas</span>
          </button>

          <button
            onClick={() => setMobileTab('coach')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 transition ${
              mobileTab === 'coach'
                ? 'bg-orange-500/20 text-orange-300'
                : 'text-slate-400'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            <span>Hareket Koçu</span>
          </button>

          <button
            onClick={() => setMobileTab('room_workout')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 transition ${
              mobileTab === 'room_workout'
                ? 'bg-gradient-to-r from-orange-500/25 to-amber-500/20 text-orange-300'
                : 'text-slate-400'
            }`}
          >
            <Play className="w-4 h-4" />
            <span>Oda Programı</span>
          </button>

          <button
            onClick={() => setMobileTab('progress')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold gap-0.5 transition ${
              mobileTab === 'progress'
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-400'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Gelişim &amp; Heyet</span>
          </button>
        </nav>
      )}

      {/* Desktop Modals */}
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
