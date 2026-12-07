import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Play,
  Pause,
  Gauge,
  Maximize2,
  RotateCcw,
} from 'lucide-react';
import { KettlebellExercise, MuscleGroupId } from '../types/atlas';
import {
  AthleteRig,
  applyExercisePose,
  buildAthleteRig,
} from '../scene/kettlebellKinematics';

interface KettlebellMotionStageProps {
  exercise: KettlebellExercise;
  onPhaseChange?: (t: number) => void;
  onExpandModal?: () => void;
  tall?: boolean;
  paused?: boolean;
  compact?: boolean;
}

type DemoCameraAngle = 'studio' | 'side' | 'front';

export const KettlebellMotionStage: React.FC<KettlebellMotionStageProps> = ({
  exercise,
  onPhaseChange,
  onExpandModal,
  tall = false,
  paused = false,
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [phaseT, setPhaseT] = useState(0);
  const [camAngle, setCamAngle] = useState<DemoCameraAngle>('studio');

  const playingRef = useRef(playing);
  const slowMoRef = useRef(slowMo);
  const pausedPropRef = useRef(paused);
  const phaseRef = useRef(phaseT);
  const exerciseRef = useRef(exercise);
  const camAngleRef = useRef(camAngle);
  const rigRef = useRef<AthleteRig | null>(null);
  const trailLineRef = useRef<THREE.Line | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  playingRef.current = playing;
  slowMoRef.current = slowMo;
  pausedPropRef.current = paused;
  exerciseRef.current = exercise;
  camAngleRef.current = camAngle;

  const setCameraPresetImmediate = (angle: DemoCameraAngle) => {
    setCamAngle(angle);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    ctrl.target.set(0, 0.85, 0);
    if (angle === 'side') cam.position.set(2.55, 1.0, 0.05);
    else if (angle === 'front') cam.position.set(0.05, 1.05, 2.55);
    else cam.position.set(2.05, 1.22, 2.05);
    ctrl.update();
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070d1b');

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 20);
    camera.position.set(2.05, 1.22, 2.05);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.domElement.style.touchAction = 'none';
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0.85, 0);
    controls.minDistance = 1.0;
    controls.maxDistance = 4.2;
    controls.update();
    controlsRef.current = controls;

    // Studio lights & floor grid
    scene.add(new THREE.HemisphereLight('#bae6fd', '#0f172a', 0.95));
    const key = new THREE.DirectionalLight('#fff5eb', 2.2);
    key.position.set(2.2, 3.4, 2.4);
    key.castShadow = true;
    scene.add(key);
    const rim = new THREE.SpotLight('#f97316', 3.0, 8, Math.PI * 0.4, 0.5);
    rim.position.set(-1.8, 2.4, -1.8);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.4, 48),
      new THREE.MeshStandardMaterial({ color: '#0b1224', roughness: 0.75 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(2.4, 10, '#f97316', '#1e293b');
    grid.position.y = 0.002;
    scene.add(grid);

    const rig = buildAthleteRig(scene);
    rigRef.current = rig;

    const trailMat = new THREE.LineBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0.85,
    });
    const trailLine = new THREE.Line(new THREE.BufferGeometry(), trailMat);
    scene.add(trailLine);
    trailLineRef.current = trailLine;

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, el.clientWidth);
      const nh = Math.max(1, el.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    let last = performance.now();
    let raf = 0;
    let uiTick = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (pausedPropRef.current) return;

      if (playingRef.current) {
        const speed = slowMoRef.current ? 0.14 : 0.34;
        phaseRef.current = (phaseRef.current + dt * speed) % 1;
        uiTick += dt;
        if (uiTick > 0.04) {
          uiTick = 0;
          setPhaseT(phaseRef.current);
          onPhaseChange?.(phaseRef.current);
        }
      }

      if (rigRef.current) {
        applyExercisePose(rigRef.current, exerciseRef.current, phaseRef.current);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Re-color athlete muscle segments & pre-sample glowing trajectory trail when exercise changes
  useEffect(() => {
    const rig = rigRef.current;
    const trailLine = trailLineRef.current;
    if (!rig || !trailLine) return;

    const roleMap = new Map<MuscleGroupId, 'primary' | 'synergist' | 'stabilizer'>();
    for (const act of exercise.muscleActivation) {
      roleMap.set(act.groupId, act.role);
    }

    for (const seg of rig.segmentMaterials) {
      let best: 'primary' | 'synergist' | 'stabilizer' | null = null;
      for (const g of seg.groups) {
        const r = roleMap.get(g);
        if (r === 'primary') {
          best = 'primary';
          break;
        }
        if (r === 'synergist') best = 'synergist';
        else if (r === 'stabilizer' && !best) best = 'stabilizer';
      }
      if (best === 'primary') {
        seg.mat.color.set('#ff3b1f');
        seg.mat.emissive.set('#9a1b0c');
        seg.mat.emissiveIntensity = 0.55;
      } else if (best === 'synergist') {
        seg.mat.color.set('#f59e0b');
        seg.mat.emissive.set('#78350f');
        seg.mat.emissiveIntensity = 0.35;
      } else if (best === 'stabilizer') {
        seg.mat.color.set('#06b6d4');
        seg.mat.emissive.set('#164e63');
        seg.mat.emissiveIntensity = 0.3;
      } else {
        seg.mat.color.set('#475569');
        seg.mat.emissive.set('#000000');
        seg.mat.emissiveIntensity = 0;
      }
    }

    // Sample 64 points along the movement cycle for the glowing trajectory arc
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      pts.push(applyExercisePose(rig, exercise, i / 64));
    }
    trailLine.geometry.dispose();
    trailLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    applyExercisePose(rig, exercise, phaseRef.current);
  }, [exercise]);

  const activePhase =
    exercise.phases.find((p) => phaseT >= p.startT && phaseT <= p.endT) ??
    exercise.phases[0];

  const handleScrub = (val: number) => {
    phaseRef.current = val;
    setPhaseT(val);
    onPhaseChange?.(val);
  };

  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-950/90 overflow-hidden shadow-xl">
      {/* Stage Canvas */}
      <div
        className={`relative w-full ${
          tall ? 'h-[380px] sm:h-[430px]' : compact ? 'h-[235px]' : 'h-[280px] sm:h-[310px]'
        }`}
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md border border-orange-500/30 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
            <span className="text-[11px] font-semibold text-orange-200">
              3B Biyomekanik Gösterim
            </span>
          </div>

          <div className="flex items-center gap-1 pointer-events-auto">
            {(['side', 'studio', 'front'] as DemoCameraAngle[]).map((ang) => (
              <button
                key={ang}
                onClick={() => setCameraPresetImmediate(ang)}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${
                  camAngle === ang
                    ? 'bg-orange-500 text-slate-950'
                    : 'bg-slate-900/85 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
                }`}
              >
                {ang === 'side' ? 'Yan 90°' : ang === 'studio' ? '45°' : 'Ön'}
              </button>
            ))}
            {onExpandModal && (
              <button
                onClick={onExpandModal}
                title="Tam Ekran Hareket Laboratuvarı"
                className="p-1.5 rounded-md bg-slate-900/85 text-slate-200 hover:bg-slate-800 border border-slate-700/70"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Live Phase & Breathing Cue */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 px-3 py-2 rounded-lg bg-slate-950/85 backdrop-blur-md border border-slate-800/90 pointer-events-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-orange-400 truncate">
              {activePhase.name}
            </span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shrink-0">
              {activePhase.breathing}
            </span>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
            {activePhase.cue}
          </p>
        </div>
      </div>

      {/* Playback Controls & Phase Scrubber */}
      <div className="p-2.5 border-t border-slate-800/80 bg-slate-900/70 space-y-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-bold transition"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Duraklat' : 'Oynat'}
          </button>

          <button
            onClick={() => setSlowMo((s) => !s)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border transition ${
              slowMo
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            {slowMo ? '0.4x Ağır Çekim' : '1.0x Normal'}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={phaseT}
            onChange={(e) => {
              setPlaying(false);
              handleScrub(parseFloat(e.target.value));
            }}
            aria-label="Hareket fazı"
            className="flex-1 accent-orange-500 h-1.5 cursor-pointer"
          />

          <button
            onClick={() => handleScrub(0)}
            title="Başa Sar"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4 Quick Phase Jump Buttons */}
        <div className="grid grid-cols-4 gap-1">
          {exercise.phases.map((p, idx) => {
            const isActive = phaseT >= p.startT && phaseT <= p.endT;
            return (
              <button
                key={p.name}
                onClick={() => {
                  setPlaying(false);
                  handleScrub((p.startT + p.endT) * 0.5);
                }}
                className={`px-1.5 py-1 rounded text-[10px] font-semibold truncate border transition ${
                  isActive
                    ? 'bg-orange-500/20 text-orange-300 border-orange-500/50'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                Faz {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
