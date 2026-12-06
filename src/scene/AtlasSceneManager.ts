import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  acceleratedRaycast,
  computeBoundsTree,
  disposeBoundsTree,
} from 'three-mesh-bvh';
import {
  ANATOMY_STRUCTURES,
  MODEL_TRANSFORMS,
} from '../data/generatedAnatomyManifest';
import { MUSCLE_GROUP_MAP } from '../data/muscleGroups';
import {
  AnatomyStructureRecord,
  CameraPresetId,
  ClipAxis,
  KettlebellExercise,
  LayerVisibilityConfig,
  MuscleGroupId,
  VisualMode,
  WorkoutItem,
} from '../types/atlas';
import { EXERCISE_MAP } from '../data/kettlebellExercises';
import { ProceduralSurfaceTextures } from './ProceduralSurfaceTextures';
import { setupStudioEnvironment, StudioRigResources } from './StudioEnvironment';

// Enable BVH accelerated raycasting on Three.js prototypes once
const geomProto = THREE.BufferGeometry.prototype as THREE.BufferGeometry & {
  computeBoundsTree?: typeof computeBoundsTree;
  disposeBoundsTree?: typeof disposeBoundsTree;
};
if (!geomProto.computeBoundsTree) {
  geomProto.computeBoundsTree = computeBoundsTree;
  geomProto.disposeBoundsTree = disposeBoundsTree;
  (THREE.Mesh.prototype as THREE.Mesh & { raycast: typeof acceleratedRaycast }).raycast =
    acceleratedRaycast;
}

export type ModelLoadState = 'loading' | 'ready' | 'error';

export interface HoverPayload {
  structure: AnatomyStructureRecord;
  screenX: number;
  screenY: number;
}

export interface SceneCallbacks {
  onLoadStateChange: (state: ModelLoadState, errorMsg?: string) => void;
  onSelectMuscleGroup: (groupId: MuscleGroupId, structure: AnatomyStructureRecord | null) => void;
  onSelectBone: (structure: AnatomyStructureRecord) => void;
  onHoverStructure: (payload: HoverPayload | null) => void;
}

interface MeshEntry {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  record: AnatomyStructureRecord;
  isSkeleton: boolean;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  anterior: { pos: [0.05, 1.05, 2.55], target: [0, 0.9, 0] },
  posterior: { pos: [-0.05, 1.05, -2.55], target: [0, 0.9, 0] },
  lateral_left: { pos: [2.45, 1.02, 0.12], target: [0, 0.9, 0] },
  lateral_right: { pos: [-2.45, 1.02, 0.12], target: [0, 0.9, 0] },
  upper_front: { pos: [0.18, 1.38, 1.38], target: [0, 1.24, 0] },
  upper_back: { pos: [-0.18, 1.38, -1.38], target: [0, 1.24, 0] },
  lower_front: { pos: [0.18, 0.62, 1.55], target: [0, 0.54, 0] },
  lower_back: { pos: [-0.18, 0.62, -1.55], target: [0, 0.54, 0] },
};

const COLOR_MUSCLE_BASE = new THREE.Color('#9f2a30');
const COLOR_TENDON_BASE = new THREE.Color('#e2d7c5');
const COLOR_BONE_BASE = new THREE.Color('#e3d7c3');
const COLOR_CARTILAGE_BASE = new THREE.Color('#9ec5d6');

const COLOR_SELECTED = new THREE.Color('#ff4929');
const COLOR_HOVER = new THREE.Color('#ffb36b');
const COLOR_PRIMARY = new THREE.Color('#ff3b1f');
const COLOR_SYNERGIST = new THREE.Color('#f59e0b');
const COLOR_STABILIZER = new THREE.Color('#06b6d4');
const COLOR_DIM_MUSCLE = new THREE.Color('#1a2234');

function ensureBoxCylindricalUVs(geo: THREE.BufferGeometry): void {
  if (geo.attributes.uv) return;
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    uvs[i * 2] = Math.atan2(z, x) / (Math.PI * 2) + 0.5;
    uvs[i * 2 + 1] = y * 0.45;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export class AtlasSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private studio: StudioRigResources;
  private textures = new ProceduralSurfaceTextures();

  private anatomyRoot = new THREE.Group();

  private structureByMeshName = new Map<string, AnatomyStructureRecord>();
  private meshEntries: MeshEntry[] = [];
  private muscleMeshes: THREE.Mesh[] = [];
  private skeletonMeshes: THREE.Mesh[] = [];

  // Visual state
  private visualMode: VisualMode = 'explorer';
  private selectedGroupId: MuscleGroupId = 'glutes';
  private isolatedStructureId: string | null = null;
  private hoveredStructureId: string | null = null;
  private activeExercise: KettlebellExercise | null = null;
  private workoutItems: WorkoutItem[] = [];
  private repPhase = 0;

  private layers: LayerVisibilityConfig = {
    superficialMusclesOpacity: 1,
    deepMusclesOpacity: 1,
    tendonsVisible: true,
    skeletonOpacity: 0.92,
    autoXrayFocus: false,
    bilateralSymmetry: true,
    clipAxis: 'none',
    clipPosition: 0.5,
  };

  private activeClipPlane: THREE.Plane | null = null;

  // Camera tween
  private camTweenActive = false;
  private camGoalPos = new THREE.Vector3(0.05, 1.05, 2.55);
  private camGoalTarget = new THREE.Vector3(0, 0.9, 0);

  // Raycaster & pointer
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private clock = new THREE.Clock();
  private animId = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;
  private paused = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    for (const s of ANATOMY_STRUCTURES) {
      const key = s.groupId === null ? `skel:${s.meshName}` : `musc:${s.meshName}`;
      this.structureByMeshName.set(key, s);
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.04, 24);
    this.camera.position.set(0.28, 1.12, 2.55);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.localClippingEnabled = true;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.068;
    this.controls.minDistance = 0.4;
    this.controls.maxDistance = 4.8;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.target.set(0, 0.9, 0);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.camTweenActive = false;
    });

    this.studio = setupStudioEnvironment(this.scene, this.renderer);
    this.scene.add(this.anatomyRoot);

    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointerleave', this.handlePointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    void this.loadRealAnatomyModels();
    this.animate();
  }

  private async loadRealAnatomyModels(): Promise<void> {
    this.callbacks.onLoadStateChange('loading');
    const loader = new GLTFLoader();
    try {
      const base = import.meta.env.BASE_URL || '/';
      const [skelGltf, muscGltf] = await Promise.all([
        loader.loadAsync(`${base}models/skeleton.glb`),
        loader.loadAsync(`${base}models/muscles.glb`),
      ]);
      if (this.disposed) return;

      const skelGroup = skelGltf.scene;
      skelGroup.scale.setScalar(MODEL_TRANSFORMS.skeleton.scale);
      skelGroup.position.set(...MODEL_TRANSFORMS.skeleton.position);

      const muscGroup = muscGltf.scene;
      muscGroup.scale.setScalar(MODEL_TRANSFORMS.muscles.scale);
      muscGroup.position.set(...MODEL_TRANSFORMS.muscles.position);

      const boneBump = this.textures.getBoneTrabecularTexture();
      const muscleBump = this.textures.getMuscleStriationTexture();

      skelGroup.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const meshName = obj.name || obj.parent?.name || '';
        const record = this.structureByMeshName.get(`skel:${meshName}`);
        if (!record) return;

        ensureBoxCylindricalUVs(obj.geometry);
        const geo = obj.geometry as THREE.BufferGeometry & {
          computeBoundsTree?: () => void;
        };
        if (!geo.attributes.normal) geo.computeVertexNormals();
        geo.computeBoundsTree?.();

        const isCartilageOrDisc =
          record.tissue === 'cartilage' || record.tissue === 'disc';

        const mat = new THREE.MeshPhysicalMaterial({
          color: (isCartilageOrDisc ? COLOR_CARTILAGE_BASE : COLOR_BONE_BASE).clone(),
          roughness: isCartilageOrDisc ? 0.34 : 0.54,
          metalness: 0.02,
          clearcoat: isCartilageOrDisc ? 0.38 : 0.14,
          bumpMap: isCartilageOrDisc ? undefined : boneBump,
          bumpScale: 0.0014,
          transparent: true,
          opacity: this.layers.skeletonOpacity,
          depthWrite: this.layers.skeletonOpacity > 0.85,
          side: THREE.DoubleSide,
        });

        obj.material = mat;
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData = { record, isSkeleton: true };

        this.skeletonMeshes.push(obj);
        this.meshEntries.push({ mesh: obj, material: mat, record, isSkeleton: true });
      });

      muscGroup.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const meshName = obj.name || obj.parent?.name || '';
        const record = this.structureByMeshName.get(`musc:${meshName}`);
        if (!record) return;

        ensureBoxCylindricalUVs(obj.geometry);
        const geo = obj.geometry as THREE.BufferGeometry & {
          computeBoundsTree?: () => void;
        };
        if (!geo.attributes.normal) geo.computeVertexNormals();
        geo.computeBoundsTree?.();

        const isTendon = record.tissue === 'tendon';
        const mat = new THREE.MeshPhysicalMaterial({
          color: (isTendon ? COLOR_TENDON_BASE : COLOR_MUSCLE_BASE).clone(),
          roughness: isTendon ? 0.36 : 0.44,
          metalness: 0.02,
          clearcoat: isTendon ? 0.45 : 0.22,
          clearcoatRoughness: 0.35,
          sheen: isTendon ? 0.4 : 0.55,
          sheenRoughness: 0.45,
          sheenColor: new THREE.Color(isTendon ? '#f8fafc' : '#ff9a8b'),
          bumpMap: muscleBump,
          bumpScale: isTendon ? 0.0006 : 0.0022,
          transparent: true,
          opacity: 1,
          depthWrite: true,
          side: THREE.DoubleSide,
        });

        obj.material = mat;
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData = { record, isSkeleton: false };

        this.muscleMeshes.push(obj);
        this.meshEntries.push({ mesh: obj, material: mat, record, isSkeleton: false });
      });

      this.anatomyRoot.add(skelGroup);
      this.anatomyRoot.add(muscGroup);

      this.applyClipping();
      this.syncVisualStates(0);
      this.callbacks.onLoadStateChange('ready');
    } catch (err) {
      if (this.disposed) return;
      const msg = err instanceof Error ? err.message : '3D model yüklenemedi';
      this.callbacks.onLoadStateChange('error', msg);
    }
  }

  public setVisualMode(mode: VisualMode): void {
    this.visualMode = mode;
    this.studio.forceRingMat.color.set(
      mode === 'heatmap' ? '#ff3b1f' : mode === 'workout_volume' ? '#06b6d4' : '#f97316'
    );
    this.syncVisualStates(this.clock.getElapsedTime());
  }

  public setSelectedMuscleGroup(
    groupId: MuscleGroupId,
    isolatedStructureId: string | null = null,
    flyTo = true
  ): void {
    this.selectedGroupId = groupId;
    this.isolatedStructureId = isolatedStructureId;
    if (flyTo) {
      if (isolatedStructureId) {
        const rec = ANATOMY_STRUCTURES.find((s) => s.id === isolatedStructureId);
        if (rec) this.focusOnWorldPoint(rec.worldCenter, rec.worldBounds);
      } else {
        this.focusOnMuscleGroup(groupId);
      }
    }
    this.syncVisualStates(this.clock.getElapsedTime());
  }

  public setActiveExercise(exercise: KettlebellExercise | null): void {
    this.activeExercise = exercise;
    this.syncVisualStates(this.clock.getElapsedTime());
  }

  public setWorkoutItems(items: WorkoutItem[]): void {
    this.workoutItems = items;
    if (this.visualMode === 'workout_volume') {
      this.syncVisualStates(this.clock.getElapsedTime());
    }
  }

  public setRepPhase(t: number): void {
    this.repPhase = t;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.clock.getDelta();
      this.handleResize();
    }
  }

  public setLayers(next: LayerVisibilityConfig): void {
    const clipChanged =
      next.clipAxis !== this.layers.clipAxis ||
      next.clipPosition !== this.layers.clipPosition;
    this.layers = { ...next };
    if (clipChanged) {
      this.updateClipPlane(next.clipAxis, next.clipPosition);
    }
    this.syncVisualStates(this.clock.getElapsedTime());
  }

  public setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled;
    this.controls.autoRotateSpeed = 1.1;
  }

  public setCameraPreset(preset: CameraPresetId): void {
    const cfg = CAMERA_PRESETS[preset];
    this.camGoalPos.set(...cfg.pos);
    this.camGoalTarget.set(...cfg.target);
    this.camTweenActive = true;
  }

  public focusOnMuscleGroup(groupId: MuscleGroupId): void {
    const groupRec = MUSCLE_GROUP_MAP.get(groupId);
    const members = ANATOMY_STRUCTURES.filter((s) => s.groupId === groupId);
    if (members.length === 0) {
      if (groupRec) this.setCameraPreset(groupRec.defaultCameraPreset);
      return;
    }

    const box = new THREE.Box3();
    for (const m of members) {
      box.expandByPoint(new THREE.Vector3(...m.worldBounds.min));
      box.expandByPoint(new THREE.Vector3(...m.worldBounds.max));
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    const preset = groupRec?.defaultCameraPreset ?? 'anterior';
    const presetDir = new THREE.Vector3(...CAMERA_PRESETS[preset].pos)
      .sub(new THREE.Vector3(...CAMERA_PRESETS[preset].target))
      .normalize();

    const radius = Math.max(0.32, size.length() * 0.65);
    const dist = THREE.MathUtils.clamp(radius * 2.25, 0.95, 2.55);

    this.camGoalTarget.copy(center);
    this.camGoalPos.copy(center).addScaledVector(presetDir, dist);
    this.camGoalPos.y = Math.max(0.28, this.camGoalPos.y);
    this.camTweenActive = true;
  }

  private focusOnWorldPoint(
    centerArr: [number, number, number],
    bounds: { min: [number, number, number]; max: [number, number, number] }
  ): void {
    const center = new THREE.Vector3(...centerArr);
    const size = new THREE.Vector3(
      bounds.max[0] - bounds.min[0],
      bounds.max[1] - bounds.min[1],
      bounds.max[2] - bounds.min[2]
    );
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    if (dir.lengthSq() < 0.01) dir.set(0, 0.15, 1).normalize();
    const dist = THREE.MathUtils.clamp(Math.max(0.45, size.length() * 2.4), 0.72, 2.0);
    this.camGoalTarget.copy(center);
    this.camGoalPos.copy(center).addScaledVector(dir, dist);
    this.camGoalPos.y = Math.max(0.25, this.camGoalPos.y);
    this.camTweenActive = true;
  }

  private updateClipPlane(axis: ClipAxis, posNormalized: number): void {
    if (axis === 'none') {
      this.activeClipPlane = null;
    } else if (axis === 'x') {
      const x = THREE.MathUtils.lerp(-0.38, 0.38, posNormalized);
      this.activeClipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), x);
    } else if (axis === 'y') {
      const y = THREE.MathUtils.lerp(0.05, 1.75, posNormalized);
      this.activeClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), y);
    } else {
      const z = THREE.MathUtils.lerp(-0.22, 0.22, posNormalized);
      this.activeClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), z);
    }
    this.applyClipping();
  }

  private applyClipping(): void {
    const planes = this.activeClipPlane ? [this.activeClipPlane] : [];
    for (const entry of this.meshEntries) {
      entry.material.clippingPlanes = planes;
      entry.material.clipShadows = true;
      entry.material.needsUpdate = true;
    }
  }

  private computeWorkoutVolumeScores(): Map<MuscleGroupId, number> {
    const raw = new Map<MuscleGroupId, number>();
    for (const item of this.workoutItems) {
      const ex = EXERCISE_MAP.get(item.exerciseId);
      if (!ex) continue;
      for (const act of ex.muscleActivation) {
        const prev = raw.get(act.groupId) ?? 0;
        raw.set(act.groupId, prev + item.sets * (act.emgPercent / 100));
      }
    }
    let maxVal = 0;
    raw.forEach((v) => {
      if (v > maxVal) maxVal = v;
    });
    const normalized = new Map<MuscleGroupId, number>();
    if (maxVal > 0) {
      raw.forEach((v, k) => normalized.set(k, v / maxVal));
    }
    return normalized;
  }

  private syncVisualStates(elapsedTime: number): void {
    if (this.meshEntries.length === 0) return;

    const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.4);
    const repPulse = this.activeExercise
      ? 0.5 + 0.5 * Math.sin(this.repPhase * Math.PI * 2 - Math.PI / 2)
      : pulse;

    const exActivation = new Map<
      MuscleGroupId,
      { role: 'primary' | 'synergist' | 'stabilizer'; emgPercent: number }
    >();
    if (this.activeExercise) {
      for (const m of this.activeExercise.muscleActivation) {
        exActivation.set(m.groupId, { role: m.role, emgPercent: m.emgPercent });
      }
    }

    const volumeScores =
      this.visualMode === 'workout_volume' ? this.computeWorkoutVolumeScores() : null;

    for (const entry of this.meshEntries) {
      const { mesh, material, record, isSkeleton } = entry;

      if (isSkeleton) {
        const skelOp = this.layers.skeletonOpacity;
        mesh.visible = skelOp > 0.02;
        if (!mesh.visible) continue;

        const isHovered = this.hoveredStructureId === record.id;
        const isCart = record.tissue === 'cartilage' || record.tissue === 'disc';
        material.color.copy(isCart ? COLOR_CARTILAGE_BASE : COLOR_BONE_BASE);
        material.opacity = skelOp;
        material.depthWrite = skelOp > 0.85;
        if (isHovered) {
          material.emissive.set('#38bdf8');
          material.emissiveIntensity = 0.38;
        } else {
          material.emissive.set('#000000');
          material.emissiveIntensity = 0;
        }
        continue;
      }

      // Muscle or tendon
      const isTendon = record.tissue === 'tendon';
      if (isTendon && !this.layers.tendonsVisible) {
        mesh.visible = false;
        continue;
      }

      const layerOp =
        record.layerDepth === 'deep'
          ? this.layers.deepMusclesOpacity
          : this.layers.superficialMusclesOpacity;

      if (layerOp <= 0.02) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;

      const isHovered = this.hoveredStructureId === record.id;

      if (this.visualMode === 'heatmap' && this.activeExercise) {
        const act = record.groupId ? exActivation.get(record.groupId) : undefined;
        if (act) {
          const targetCol =
            act.role === 'primary'
              ? COLOR_PRIMARY
              : act.role === 'synergist'
                ? COLOR_SYNERGIST
                : COLOR_STABILIZER;
          material.color.copy(targetCol);
          material.emissive.copy(targetCol);
          const baseGlow =
            act.role === 'primary' ? 0.52 : act.role === 'synergist' ? 0.34 : 0.22;
          material.emissiveIntensity =
            baseGlow + repPulse * (act.role === 'primary' ? 0.35 : 0.16) + (isHovered ? 0.25 : 0);
          material.opacity = layerOp;
          material.depthWrite = layerOp > 0.85;
        } else {
          material.color.copy(COLOR_DIM_MUSCLE);
          material.emissive.set(isHovered ? '#38bdf8' : '#000000');
          material.emissiveIntensity = isHovered ? 0.35 : 0;
          material.opacity = Math.min(layerOp, 0.16);
          material.depthWrite = false;
        }
      } else if (this.visualMode === 'workout_volume' && volumeScores) {
        const score = record.groupId ? (volumeScores.get(record.groupId) ?? 0) : 0;
        if (score > 0.01) {
          const col = new THREE.Color();
          if (score > 0.68) col.copy(COLOR_PRIMARY);
          else if (score > 0.35) col.copy(COLOR_SYNERGIST);
          else col.copy(COLOR_STABILIZER);
          material.color.copy(col);
          material.emissive.copy(col);
          material.emissiveIntensity = 0.22 + score * 0.48 + (isHovered ? 0.2 : 0);
          material.opacity = layerOp;
          material.depthWrite = layerOp > 0.85;
        } else {
          material.color.copy(COLOR_DIM_MUSCLE);
          material.emissive.set(isHovered ? '#38bdf8' : '#000000');
          material.emissiveIntensity = isHovered ? 0.35 : 0;
          material.opacity = Math.min(layerOp, 0.18);
          material.depthWrite = false;
        }
      } else {
        // Explorer mode
        const isGroupMatch = record.groupId === this.selectedGroupId;
        const isIsolatedMatch = this.isolatedStructureId
          ? record.id === this.isolatedStructureId
          : isGroupMatch;

        if (isIsolatedMatch) {
          material.color.copy(COLOR_SELECTED);
          material.emissive.copy(COLOR_SELECTED);
          material.emissiveIntensity = 0.42 + pulse * 0.24 + (isHovered ? 0.2 : 0);
          material.opacity = Math.max(0.85, layerOp);
          material.depthWrite = true;
        } else if (this.layers.autoXrayFocus) {
          material.color.copy(isTendon ? COLOR_TENDON_BASE : COLOR_MUSCLE_BASE);
          material.emissive.copy(isHovered ? COLOR_HOVER : new THREE.Color('#000000'));
          material.emissiveIntensity = isHovered ? 0.42 : 0;
          material.opacity = Math.min(layerOp, isHovered ? 0.65 : 0.22);
          material.depthWrite = false;
        } else {
          material.color.copy(isTendon ? COLOR_TENDON_BASE : COLOR_MUSCLE_BASE);
          material.emissive.copy(isHovered ? COLOR_HOVER : new THREE.Color('#000000'));
          material.emissiveIntensity = isHovered ? 0.45 : 0;
          material.opacity = layerOp;
          material.depthWrite = layerOp > 0.85;
        }
      }
    }
  }

  private pickStructureAt(clientX: number, clientY: number): AnatomyStructureRecord | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const visibleMuscles = this.muscleMeshes.filter((m) => {
      if (!m.visible) return false;
      const mat = m.material as THREE.MeshPhysicalMaterial;
      return mat.opacity > 0.24;
    });

    const mHits = this.raycaster.intersectObjects(visibleMuscles, false);
    for (const h of mHits) {
      if (this.activeClipPlane && this.activeClipPlane.distanceToPoint(h.point) < 0) continue;
      const rec = h.object.userData?.record as AnatomyStructureRecord | undefined;
      if (rec) return rec;
    }

    // Fallback to all visible muscles (including translucent ones) if no opaque muscle hit
    const allVisMuscles = this.muscleMeshes.filter((m) => m.visible);
    if (visibleMuscles.length !== allVisMuscles.length) {
      const mHits2 = this.raycaster.intersectObjects(allVisMuscles, false);
      for (const h of mHits2) {
        if (this.activeClipPlane && this.activeClipPlane.distanceToPoint(h.point) < 0) continue;
        const rec = h.object.userData?.record as AnatomyStructureRecord | undefined;
        if (rec) return rec;
      }
    }

    // Fallback to skeleton bones
    const visibleBones = this.skeletonMeshes.filter((m) => m.visible);
    const sHits = this.raycaster.intersectObjects(visibleBones, false);
    for (const h of sHits) {
      if (this.activeClipPlane && this.activeClipPlane.distanceToPoint(h.point) < 0) continue;
      const rec = h.object.userData?.record as AnatomyStructureRecord | undefined;
      if (rec) return rec;
    }

    return null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      if (this.hoveredStructureId !== null) {
        this.hoveredStructureId = null;
        this.callbacks.onHoverStructure(null);
      }
      return;
    }
    const rec = this.pickStructureAt(e.clientX, e.clientY);
    const nextHoverId = rec ? rec.id : null;
    if (nextHoverId !== this.hoveredStructureId) {
      this.hoveredStructureId = nextHoverId;
      this.renderer.domElement.style.cursor = rec ? 'pointer' : 'grab';
    }
    if (rec) {
      this.callbacks.onHoverStructure({
        structure: rec,
        screenX: e.clientX,
        screenY: e.clientY,
      });
    } else {
      this.callbacks.onHoverStructure(null);
    }
  };

  private handlePointerLeave = (): void => {
    this.hoveredStructureId = null;
    this.callbacks.onHoverStructure(null);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    const maxTapMove = e.pointerType === 'touch' ? 14 : 6;
    if (dist > maxTapMove) return; // Dragging camera, not a click

    const rec = this.pickStructureAt(e.clientX, e.clientY);
    if (!rec) return;

    if (rec.groupId) {
      this.isolatedStructureId = null;
      this.selectedGroupId = rec.groupId;
      this.callbacks.onSelectMuscleGroup(rec.groupId, rec);
      this.syncVisualStates(this.clock.getElapsedTime());
    } else {
      this.callbacks.onSelectBone(rec);
    }
  };

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.animId = requestAnimationFrame(this.animate);
    if (this.paused) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.camTweenActive) {
      const alpha = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.camGoalPos, alpha);
      this.controls.target.lerp(this.camGoalTarget, alpha);
      if (
        this.camera.position.distanceTo(this.camGoalPos) < 0.008 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.008
      ) {
        this.camTweenActive = false;
      }
    }

    this.controls.update();
    this.syncVisualStates(elapsed);
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);

    for (const e of this.meshEntries) {
      const g = e.mesh.geometry as THREE.BufferGeometry & {
        disposeBoundsTree?: () => void;
      };
      g.disposeBoundsTree?.();
      g.dispose();
      e.material.dispose();
    }
    this.textures.disposeAll();
    this.studio.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
