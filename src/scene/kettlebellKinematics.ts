import * as THREE from 'three';
import { KettlebellExercise, MuscleGroupId } from '../types/atlas';

export const KB_THIGH_L1 = 0.42;
export const KB_SHIN_L2 = 0.42;
export const KB_UPPER_ARM_A1 = 0.28;
export const KB_FOREARM_A2 = 0.26;
export const KB_ANKLE_GROUND_Y = 0.05;
export const KB_BELL_RADIUS = 0.108;

export interface BodySphereCollider {
  name: string;
  center: THREE.Vector3;
  radius: number;
}

export interface AthleteRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  lShoulder: THREE.Group;
  rShoulder: THREE.Group;
  lElbow: THREE.Group;
  rElbow: THREE.Group;
  lHandMount: THREE.Group;
  rHandMount: THREE.Group;
  lHip: THREE.Group;
  rHip: THREE.Group;
  lKnee: THREE.Group;
  rKnee: THREE.Group;
  lAnkle: THREE.Group;
  rAnkle: THREE.Group;
  lFootSole: THREE.Object3D;
  rFootSole: THREE.Object3D;
  kettlebell: THREE.Group;
  kettlebell2: THREE.Group;
  spineLine: THREE.Line;
  segmentMaterials: Array<{ mat: THREE.MeshPhysicalMaterial; groups: MuscleGroupId[] }>;
}

export function createKettlebellMesh(): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: '#1f2937',
    metalness: 0.85,
    roughness: 0.34,
    clearcoat: 0.35,
  });
  const collarMat = new THREE.MeshBasicMaterial({ color: '#f97316' });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 18), ironMat);
  body.scale.set(1, 0.96, 1);
  body.castShadow = true;
  g.add(body);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.02, 20), ironMat);
  base.position.y = -0.092;
  g.add(base);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.005, 8, 24), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.088;
  g.add(collar);

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.065, 0),
    new THREE.Vector3(-0.082, 0.145, 0),
    new THREE.Vector3(0, 0.172, 0),
    new THREE.Vector3(0.082, 0.145, 0),
    new THREE.Vector3(0.068, 0.065, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 20, 0.017, 10, false), ironMat);
  handle.castShadow = true;
  g.add(handle);

  return g;
}

export function buildAthleteRig(scene: THREE.Scene): AthleteRig {
  const segmentMaterials: Array<{ mat: THREE.MeshPhysicalMaterial; groups: MuscleGroupId[] }> = [];
  const makeSegMat = (groups: MuscleGroupId[]) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#475569',
      roughness: 0.42,
      metalness: 0.15,
      clearcoat: 0.2,
    });
    segmentMaterials.push({ mat, groups });
    return mat;
  };

  const jointMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4, metalness: 0.4 });
  const root = new THREE.Group();

  // Pelvis (standing root hip height 0.91m so sole rests flush on y=0 floor)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.91, 0);
  root.add(pelvis);

  const pelvisMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.105, 0.11, 8, 16),
    makeSegMat(['glutes', 'hip_flexors', 'adductors'])
  );
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvisMesh.scale.set(1, 0.85, 0.78);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Torso (Lumbar + Abs)
  const torso = new THREE.Group();
  torso.position.set(0, 0.05, 0);
  pelvis.add(torso);

  const absMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.115, 0.25, 16),
    makeSegMat(['abs_core', 'obliques', 'erector_spinae'])
  );
  absMesh.position.y = 0.125;
  absMesh.scale.set(1, 1, 0.68);
  absMesh.castShadow = true;
  torso.add(absMesh);

  // Chest / Upper Torso
  const chest = new THREE.Group();
  chest.position.set(0, 0.24, 0);
  torso.add(chest);

  const chestMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.135, 0.26, 16),
    makeSegMat(['chest', 'lats', 'upper_back_traps', 'rotator_cuff_serratus'])
  );
  chestMesh.position.y = 0.13;
  chestMesh.scale.set(1.08, 1, 0.66);
  chestMesh.castShadow = true;
  chest.add(chestMesh);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.29, 0);
  chest.add(head);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.09, 12), jointMat);
  neckMesh.position.y = 0.04;
  head.add(neckMesh);
  const skullMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.098, 18, 14),
    new THREE.MeshPhysicalMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.15 })
  );
  skullMesh.scale.set(0.88, 1.08, 0.96);
  skullMesh.position.y = 0.155;
  skullMesh.castShadow = true;
  head.add(skullMesh);

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.2, 0.23, 0);
    chest.add(shoulder);

    const deltBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 14, 12),
      makeSegMat(['deltoids', 'rotator_cuff_serratus'])
    );
    shoulder.add(deltBall);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.044, 0.22, 6, 12),
      makeSegMat(['biceps_triceps', 'deltoids'])
    );
    upperArm.position.y = -KB_UPPER_ARM_A1 * 0.5;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -KB_UPPER_ARM_A1, 0);
    shoulder.add(elbow);
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), jointMat);
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.035, 0.2, 6, 12),
      makeSegMat(['forearms_grip'])
    );
    forearm.position.y = -KB_FOREARM_A2 * 0.5;
    forearm.castShadow = true;
    elbow.add(forearm);

    const handMount = new THREE.Group();
    handMount.position.set(0, -KB_FOREARM_A2, 0);
    elbow.add(handMount);

    const fist = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 10, 10),
      makeSegMat(['forearms_grip'])
    );
    handMount.add(fist);

    return { shoulder, elbow, handMount };
  };

  // NOTE: in right-handed Three.js Y-up Z-forward facing viewer (+Z), +X is model's LEFT, -X is RIGHT.
  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, -0.02, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.34, 8, 14),
      makeSegMat(['quadriceps', 'hamstrings', 'adductors'])
    );
    thigh.position.y = -KB_THIGH_L1 * 0.5;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -KB_THIGH_L1, 0);
    hip.add(knee);
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), jointMat);
    knee.add(kneeCap);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.05, 0.34, 8, 14),
      makeSegMat(['calves_shins'])
    );
    shin.position.y = -KB_SHIN_L2 * 0.5;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -KB_SHIN_L2, 0);
    knee.add(ankle);

    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.05, 0.22),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 })
    );
    foot.position.set(0, -0.025, 0.055);
    foot.castShadow = true;
    ankle.add(foot);

    const soleAnchor = new THREE.Object3D();
    soleAnchor.position.set(0, -0.05, 0.055);
    ankle.add(soleAnchor);

    return { hip, knee, ankle, soleAnchor };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  const kettlebell = createKettlebellMesh();
  const kettlebell2 = createKettlebellMesh();
  kettlebell2.visible = false;
  root.add(kettlebell);
  root.add(kettlebell2);

  // Neutral spine laser vector
  const spineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, -0.14),
    new THREE.Vector3(0, 0.55, -0.14),
  ]);
  const spineMat = new THREE.LineBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.75,
  });
  const spineLine = new THREE.Line(spineGeo, spineMat);
  pelvis.add(spineLine);

  scene.add(root);

  return {
    root,
    pelvis,
    torso,
    chest,
    head,
    lShoulder: leftArm.shoulder,
    rShoulder: rightArm.shoulder,
    lElbow: leftArm.elbow,
    rElbow: rightArm.elbow,
    lHandMount: leftArm.handMount,
    rHandMount: rightArm.handMount,
    lHip: leftLeg.hip,
    rHip: rightLeg.hip,
    lKnee: leftLeg.knee,
    rKnee: rightLeg.knee,
    lAnkle: leftLeg.ankle,
    rAnkle: rightLeg.ankle,
    lFootSole: leftLeg.soleAnchor,
    rFootSole: rightLeg.soleAnchor,
    kettlebell,
    kettlebell2,
    spineLine,
    segmentMaterials,
  };
}

// Scratch math objects
const _ikJ1 = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPolePerp = new THREE.Vector3();
const _ikFallback = new THREE.Vector3();
const _ikB1 = new THREE.Vector3();
const _ikPoleDir = new THREE.Vector3();
const _ikX = new THREE.Vector3();
const _ikY = new THREE.Vector3();
const _ikZ = new THREE.Vector3();
const _ikM = new THREE.Matrix4();
const _ikQWorld = new THREE.Quaternion();
const _ikQParent = new THREE.Quaternion();

const _ankX = new THREE.Vector3();
const _ankY = new THREE.Vector3();
const _ankZ = new THREE.Vector3();
const _ankM = new THREE.Matrix4();
const _ankQWorld = new THREE.Quaternion();
const _ankQParent = new THREE.Quaternion();

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function solveTwoBoneIK(
  parentGroup: THREE.Object3D,
  joint1: THREE.Group,
  joint2: THREE.Group,
  L1: number,
  L2: number,
  targetWorld: THREE.Vector3,
  poleWorld: THREE.Vector3
): void {
  parentGroup.updateMatrixWorld(true);
  joint1.getWorldPosition(_ikJ1);

  _ikDir.subVectors(targetWorld, _ikJ1);
  const rawDist = _ikDir.length();
  const minDist = Math.abs(L1 - L2) + 0.015;
  const maxDist = (L1 + L2) * 0.9992;
  const d = clamp(rawDist, minDist, maxDist);

  if (rawDist < 1e-5) _ikDir.set(0, -1, 0);
  else _ikDir.multiplyScalar(1 / rawDist);

  const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const alpha = Math.acos(cosA);
  const cosB = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
  const bend = Math.PI - Math.acos(cosB);

  _ikPolePerp.subVectors(poleWorld, _ikJ1);
  _ikPolePerp.addScaledVector(_ikDir, -_ikPolePerp.dot(_ikDir));
  if (_ikPolePerp.lengthSq() < 1e-6) {
    _ikFallback.set(0, 0, 1);
    if (Math.abs(_ikDir.dot(_ikFallback)) > 0.9) _ikFallback.set(1, 0, 0);
    _ikPolePerp.crossVectors(_ikFallback, _ikDir);
  }
  _ikPolePerp.normalize();

  const sinA = Math.sin(alpha);
  _ikB1.copy(_ikDir).multiplyScalar(cosA).addScaledVector(_ikPolePerp, sinA).normalize();
  _ikPoleDir.copy(_ikDir).multiplyScalar(-sinA).addScaledVector(_ikPolePerp, cosA).normalize();

  _ikY.copy(_ikB1).negate();
  _ikZ.copy(_ikPoleDir);
  _ikX.crossVectors(_ikY, _ikZ).normalize();
  _ikZ.crossVectors(_ikX, _ikY).normalize();

  _ikM.makeBasis(_ikX, _ikY, _ikZ);
  _ikQWorld.setFromRotationMatrix(_ikM);
  parentGroup.getWorldQuaternion(_ikQParent);

  joint1.quaternion.copy(_ikQParent).invert().multiply(_ikQWorld);
  joint2.rotation.set(bend, 0, 0);
  joint1.updateMatrixWorld(true);
}

export function orientAnkleWorld(
  kneeGroup: THREE.Group,
  ankleGroup: THREE.Group,
  footUpWorld: THREE.Vector3,
  toeForwardWorld: THREE.Vector3
): void {
  kneeGroup.updateMatrixWorld(true);
  _ankY.copy(footUpWorld).normalize();
  _ankZ.copy(toeForwardWorld).addScaledVector(_ankY, -toeForwardWorld.dot(_ankY));
  if (_ankZ.lengthSq() < 1e-6) _ankZ.set(0, 0, 1);
  _ankZ.normalize();
  _ankX.crossVectors(_ankY, _ankZ).normalize();
  _ankZ.crossVectors(_ankX, _ankY).normalize();

  _ankM.makeBasis(_ankX, _ankY, _ankZ);
  _ankQWorld.setFromRotationMatrix(_ankM);
  kneeGroup.getWorldQuaternion(_ankQParent);
  ankleGroup.quaternion.copy(_ankQParent).invert().multiply(_ankQWorld);
}

const _colTmpA = new THREE.Vector3();
const _colTmpB = new THREE.Vector3();
const _colPush = new THREE.Vector3();

/**
 * Computes 16 world-space sphere colliders covering skull, neck, ribcage, chest, abdomen,
 * pelvis, thighs, knees and shins for hard collision detection against kettlebell(s).
 */
export function computeAthleteColliders(
  rig: AthleteRig,
  out: BodySphereCollider[] = []
): BodySphereCollider[] {
  rig.root.updateMatrixWorld(true);
  let idx = 0;
  const pushWorld = (name: string, parent: THREE.Object3D, lx: number, ly: number, lz: number, radius: number) => {
    let e = out[idx];
    if (!e) {
      e = { name, center: new THREE.Vector3(), radius };
      out.push(e);
    } else {
      e.name = name;
      e.radius = radius;
    }
    e.center.set(lx, ly, lz);
    parent.localToWorld(e.center);
    idx++;
  };

  pushWorld('skull', rig.head, 0, 0.155, 0, 0.104);
  pushWorld('neck', rig.head, 0, 0.04, 0, 0.056);
  pushWorld('upperChest', rig.chest, 0, 0.20, 0, 0.135);
  pushWorld('lowerChest', rig.chest, 0, 0.09, 0, 0.125);
  pushWorld('lRib', rig.chest, 0.085, 0.17, 0, 0.090);
  pushWorld('rRib', rig.chest, -0.085, 0.17, 0, 0.090);
  pushWorld('abdomen', rig.torso, 0, 0.125, 0, 0.118);
  pushWorld('pelvis', rig.pelvis, 0, 0, 0, 0.126);

  const pushSegment = (name: string, a: THREE.Object3D, b: THREE.Object3D, f: number, radius: number) => {
    a.getWorldPosition(_colTmpA);
    b.getWorldPosition(_colTmpB);
    let e = out[idx];
    if (!e) {
      e = { name, center: new THREE.Vector3(), radius };
      out.push(e);
    } else {
      e.name = name;
      e.radius = radius;
    }
    e.center.lerpVectors(_colTmpA, _colTmpB, f);
    idx++;
  };

  pushSegment('lThighMid', rig.lHip, rig.lKnee, 0.48, 0.074);
  pushSegment('lThighDistal', rig.lHip, rig.lKnee, 0.78, 0.066);
  pushSegment('rThighMid', rig.rHip, rig.rKnee, 0.48, 0.074);
  pushSegment('rThighDistal', rig.rHip, rig.rKnee, 0.78, 0.066);
  pushWorld('lKnee', rig.lKnee, 0, 0, 0, 0.052);
  pushWorld('rKnee', rig.rKnee, 0, 0, 0, 0.052);
  pushSegment('lShin', rig.lKnee, rig.lAnkle, 0.50, 0.052);
  pushSegment('rShin', rig.rKnee, rig.rAnkle, 0.50, 0.052);

  out.length = idx;
  return out;
}

/**
 * Resolves any kettlebell-vs-body or kettlebell-vs-floor penetration cleanly in world space.
 */
export function resolveKettlebellCollision(
  bellPos: THREE.Vector3,
  bellRadius: number,
  colliders: BodySphereCollider[],
  preferredDir: THREE.Vector3
): void {
  const minFloorCenterY = 0.102;
  if (bellPos.y < minFloorCenterY) bellPos.y = minFloorCenterY;

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      const minD = col.radius + bellRadius;
      _colPush.subVectors(bellPos, col.center);
      const dSq = _colPush.lengthSq();
      if (dSq < minD * minD) {
        if (dSq < 1e-8) {
          _colPush.copy(preferredDir);
          if (_colPush.lengthSq() < 1e-6) _colPush.set(0, 0.3, 1);
        }
        _colPush.normalize();
        bellPos.copy(col.center).addScaledVector(_colPush, minD);
      }
    }
    if (bellPos.y < minFloorCenterY) bellPos.y = minFloorCenterY;
  }
}

function resetRigPose(rig: AthleteRig): void {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.pelvis.position.set(0, 0.91, 0);
  rig.pelvis.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.chest.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.lShoulder.rotation.set(0, 0, 0);
  rig.rShoulder.rotation.set(0, 0, 0);
  rig.lElbow.rotation.set(0, 0, 0);
  rig.rElbow.rotation.set(0, 0, 0);
  rig.lHip.rotation.set(0, 0, 0);
  rig.rHip.rotation.set(0, 0, 0);
  rig.lKnee.rotation.set(0, 0, 0);
  rig.rKnee.rotation.set(0, 0, 0);
  rig.lAnkle.rotation.set(0, 0, 0);
  rig.rAnkle.rotation.set(0, 0, 0);
  rig.kettlebell.rotation.set(0, 0, 0);
  rig.kettlebell2.rotation.set(0, 0, 0);
  rig.kettlebell2.visible = false;
  rig.spineLine.visible = false;
}

// Persistent scratch target vectors for clean IK solving
const _tLAnkle = new THREE.Vector3();
const _tRAnkle = new THREE.Vector3();
const _pLKnee = new THREE.Vector3();
const _pRKnee = new THREE.Vector3();
const _tLHand = new THREE.Vector3();
const _tRHand = new THREE.Vector3();
const _pLElbow = new THREE.Vector3();
const _pRElbow = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vFwd = new THREE.Vector3(0, 0, 1);
const _vShL = new THREE.Vector3();
const _vShR = new THREE.Vector3();
const _vBellPos = new THREE.Vector3();
const _vBellPos2 = new THREE.Vector3();
const _vPrefDir = new THREE.Vector3();
const _collidersScratch: BodySphereCollider[] = [];

function solveLegs(
  rig: AthleteRig,
  lUp: THREE.Vector3 = _vUp,
  lFwd: THREE.Vector3 = _vFwd,
  rUp: THREE.Vector3 = _vUp,
  rFwd: THREE.Vector3 = _vFwd
): void {
  solveTwoBoneIK(rig.pelvis, rig.lHip, rig.lKnee, KB_THIGH_L1, KB_SHIN_L2, _tLAnkle, _pLKnee);
  solveTwoBoneIK(rig.pelvis, rig.rHip, rig.rKnee, KB_THIGH_L1, KB_SHIN_L2, _tRAnkle, _pRKnee);
  orientAnkleWorld(rig.lKnee, rig.lAnkle, lUp, lFwd);
  orientAnkleWorld(rig.rKnee, rig.rAnkle, rUp, rFwd);
}

function solveArms(rig: AthleteRig): void {
  solveTwoBoneIK(rig.chest, rig.lShoulder, rig.lElbow, KB_UPPER_ARM_A1, KB_FOREARM_A2, _tLHand, _pLElbow);
  solveTwoBoneIK(rig.chest, rig.rShoulder, rig.rElbow, KB_UPPER_ARM_A1, KB_FOREARM_A2, _tRHand, _pRElbow);
}

function getHandleWorldPoint(bell: THREE.Group, lx: number, ly: number, lz: number, out: THREE.Vector3): THREE.Vector3 {
  bell.updateMatrixWorld(true);
  out.set(lx, ly, lz);
  return bell.localToWorld(out);
}

/**
 * Evaluates normalized cycle t in [0, 1] for all 12 biomechanical Kettlebell archetypes
 * with analytical grounded 2-bone IK + 16 body sphere collision resolution.
 */
export function applyExercisePose(
  rig: AthleteRig,
  ex: KettlebellExercise,
  t: number
): THREE.Vector3 {
  resetRigPose(rig);

  const wave = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
  const arch = ex.motionArchetype;
  const variant = ex.motionVariant || '';

  if (arch === 'hinge_swing') {
    rig.spineLine.visible = true;
    const lockout =
      t < 0.22
        ? 0
        : t < 0.5
          ? THREE.MathUtils.smoothstep(t, 0.22, 0.5)
          : t < 0.72
            ? 1
            : 1 - THREE.MathUtils.smoothstep(t, 0.72, 1.0);

    if (variant === 'deadlift') {
      const lift = wave;
      const hinge = (1 - lift) * 0.96;
      rig.pelvis.position.set(0, 0.90 - (1 - lift) * 0.22, -(1 - lift) * 0.16);
      rig.pelvis.rotation.set(hinge, 0, 0);
      rig.head.rotation.set(-hinge * 0.4, 0, 0);

      // Sumo / wide deadlift stance so heavy kettlebell sits cleanly inside shins
      _tLAnkle.set(0.28, KB_ANKLE_GROUND_Y, 0.02);
      _tRAnkle.set(-0.28, KB_ANKLE_GROUND_Y, 0.02);
      _pLKnee.set(0.40, 0.44, 0.85);
      _pRKnee.set(-0.40, 0.44, 0.85);
      solveLegs(rig);

      const cols = computeAthleteColliders(rig, _collidersScratch);
      _vBellPos.set(0, 0.12 + lift * 0.52, 0.24 + (1 - lift) * 0.05);
      _vPrefDir.set(0, 0.2, 1);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, _vPrefDir);
      rig.kettlebell.position.copy(_vBellPos);
      rig.kettlebell.rotation.set(0, 0, 0);

      getHandleWorldPoint(rig.kettlebell, 0.05, 0.16, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, -0.05, 0.16, 0, _tRHand);
      _pLElbow.set(0.24, _vBellPos.y + 0.35, -0.2);
      _pRElbow.set(-0.24, _vBellPos.y + 0.35, -0.2);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    // Two-hand & single-arm hardstyle swing: wide athletic stance so bell clears inner thighs
    const hingeAngle = (1 - lockout) * 0.96;
    rig.pelvis.position.set(0, 0.90 - (1 - lockout) * 0.14, -(1 - lockout) * 0.16);
    rig.pelvis.rotation.set(hingeAngle, 0, 0);
    rig.head.rotation.set(-hingeAngle * 0.35, 0, 0);

    _tLAnkle.set(0.25, KB_ANKLE_GROUND_Y, 0.02);
    _tRAnkle.set(-0.25, KB_ANKLE_GROUND_Y, 0.02);
    _pLKnee.set(0.32, 0.45, 0.85);
    _pRKnee.set(-0.32, 0.45, 0.85);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.rShoulder.getWorldPosition(_vShR);

    // Swing pendulum arc from inner-thigh pocket up to chest lockout
    const arcAng = THREE.MathUtils.lerp(-0.42, 1.38, lockout);
    const armLen = 0.56;
    const originY = _vShR.y - 0.02;
    const originZ = _vShR.z;
    _vBellPos.set(
      variant === 'single_arm' ? -0.04 : 0,
      originY - Math.cos(arcAng) * armLen,
      originZ + Math.sin(arcAng) * armLen + 0.08
    );
    _vPrefDir.set(0, 0.1, 1);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, _vPrefDir);
    rig.kettlebell.position.copy(_vBellPos);
    rig.kettlebell.rotation.set(-arcAng * 0.65, 0, 0);

    if (variant === 'single_arm') {
      getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
      _tLHand.set(0.28, _vShR.y - 0.32 + lockout * 0.25, _vShR.z - 0.12);
      _pRElbow.set(-0.2, _vBellPos.y, _vBellPos.z - 0.2);
      _pLElbow.set(0.32, _vShR.y - 0.2, -0.35);
    } else {
      getHandleWorldPoint(rig.kettlebell, 0.045, 0.16, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, -0.045, 0.16, 0, _tRHand);
      _pLElbow.set(0.22, _vBellPos.y, _vBellPos.z - 0.25);
      _pRElbow.set(-0.22, _vBellPos.y, _vBellPos.z - 0.25);
    }
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'snatch_overhead') {
    rig.spineLine.visible = true;
    const isHighPull = variant === 'high_pull';
    const up =
      t < 0.22
        ? 0
        : t < 0.5
          ? THREE.MathUtils.smoothstep(t, 0.22, 0.5)
          : t < 0.72
            ? 1
            : 1 - THREE.MathUtils.smoothstep(t, 0.72, 1.0);
    const hinge = (1 - up) * 0.88;
    rig.pelvis.position.set(0, 0.90 - (1 - up) * 0.12, -(1 - up) * 0.14);
    rig.pelvis.rotation.set(hinge, 0, 0);
    rig.head.rotation.set(-hinge * 0.35, 0, 0);

    _tLAnkle.set(0.24, KB_ANKLE_GROUND_Y, 0.02);
    _tRAnkle.set(-0.24, KB_ANKLE_GROUND_Y, 0.02);
    _pLKnee.set(0.30, 0.45, 0.85);
    _pRKnee.set(-0.30, 0.45, 0.85);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.rShoulder.getWorldPosition(_vShR);
    rig.lShoulder.getWorldPosition(_vShL);

    if (isHighPull) {
      const bz = 0.24 + Math.sin(up * Math.PI * 0.8) * 0.22;
      _vBellPos.set(-0.14 - up * 0.08, THREE.MathUtils.lerp(0.55, 1.32, up), bz);
      _vPrefDir.set(-0.4, 0.1, 1);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, _vPrefDir);
      rig.kettlebell.position.copy(_vBellPos);
      rig.kettlebell.rotation.set(-0.35 * up, 0, 0);

      getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
      _pRElbow.set(-0.44, _vBellPos.y + 0.15, _vBellPos.z - 0.1);
    } else {
      // Smooth 4-point snatch curve hugging midline cleanly then punching overhead outside skull
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, 0.56, 0.18),
        new THREE.Vector3(-0.18, 1.05, 0.32),
        new THREE.Vector3(-0.24, 1.52, 0.24),
        new THREE.Vector3(-0.24, 1.88, 0.02),
      ]);
      _vBellPos.copy(curve.getPoint(up));
      _vPrefDir.set(-0.6, 0.2, 0.7);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, _vPrefDir);
      rig.kettlebell.position.copy(_vBellPos);
      rig.kettlebell.rotation.set(0, 0, THREE.MathUtils.lerp(0.3, -0.15, up));

      getHandleWorldPoint(rig.kettlebell, 0, 0.155, 0, _tRHand);
      _pRElbow.set(-0.38, _vBellPos.y - 0.05, _vBellPos.z + 0.15);
    }

    _tLHand.set(0.32, _vShL.y - 0.34, _vShL.z - 0.05);
    _pLElbow.set(0.34, _vShL.y - 0.15, -0.35);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'clean_rack') {
    const isCleanPress = variant === 'clean_and_press';
    const cleanT = isCleanPress
      ? t < 0.3
        ? THREE.MathUtils.smoothstep(t, 0, 0.3)
        : t > 0.78
          ? 1 - THREE.MathUtils.smoothstep(t, 0.78, 1)
          : 1
      : wave;
    const pressT = isCleanPress
      ? t < 0.44
        ? 0
        : t < 0.72
          ? THREE.MathUtils.smoothstep(t, 0.44, 0.72)
          : 1 - THREE.MathUtils.smoothstep(t, 0.72, 0.85)
      : 0;

    const hinge = (1 - cleanT) * 0.78;
    rig.pelvis.position.set(0, 0.90 - (1 - cleanT) * 0.1, -(1 - cleanT) * 0.12);
    rig.pelvis.rotation.set(hinge, 0, 0);
    rig.head.rotation.set(-hinge * 0.3, 0, 0);

    _tLAnkle.set(0.22, KB_ANKLE_GROUND_Y, 0.02);
    _tRAnkle.set(-0.22, KB_ANKLE_GROUND_Y, 0.02);
    _pLKnee.set(0.26, 0.45, 0.85);
    _pRKnee.set(-0.26, 0.45, 0.85);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.lShoulder.getWorldPosition(_vShL);

    const rackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.56, 0.18),
      new THREE.Vector3(-0.20, 0.98, 0.31),
      new THREE.Vector3(-0.24, 1.30, 0.22),
    ]);
    _vBellPos.copy(rackCurve.getPoint(cleanT));
    if (pressT > 0) {
      _vBellPos.x = THREE.MathUtils.lerp(-0.24, -0.23, pressT);
      _vBellPos.y = THREE.MathUtils.lerp(1.30, 1.86, pressT);
      _vBellPos.z = THREE.MathUtils.lerp(0.22, 0.04, pressT);
    }
    _vPrefDir.set(-0.5, 0.15, 0.85);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, _vPrefDir);
    rig.kettlebell.position.copy(_vBellPos);
    rig.kettlebell.rotation.set(0, 0, cleanT * 0.15);

    getHandleWorldPoint(rig.kettlebell, 0, 0.15, 0, _tRHand);
    _pRElbow.set(-0.34, _vBellPos.y - 0.18, _vBellPos.z + 0.18);
    _tLHand.set(0.32, _vShL.y - 0.32, _vShL.z - 0.02);
    _pLElbow.set(0.34, _vShL.y - 0.15, -0.35);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'goblet_squat') {
    const depth = wave;
    const isDouble = variant === 'double_rack';
    rig.pelvis.position.set(0, 0.90 - depth * 0.42, -depth * 0.12);
    rig.pelvis.rotation.set(depth * 0.25, 0, 0);
    rig.head.rotation.set(-depth * 0.2, 0, 0);

    _tLAnkle.set(0.21, KB_ANKLE_GROUND_Y, 0.02);
    _tRAnkle.set(-0.21, KB_ANKLE_GROUND_Y, 0.02);
    _pLKnee.set(0.38, 0.42, 0.85);
    _pRKnee.set(-0.38, 0.42, 0.85);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.lShoulder.getWorldPosition(_vShL);

    if (isDouble) {
      rig.kettlebell2.visible = true;
      _vBellPos2.set(0.24, _vShL.y - 0.05, _vShL.z + 0.22);
      _vBellPos.set(-0.24, _vShL.y - 0.05, _vShL.z + 0.22);
      resolveKettlebellCollision(_vBellPos2, KB_BELL_RADIUS, cols, new THREE.Vector3(0.6, 0, 0.8));
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.6, 0, 0.8));
      rig.kettlebell2.position.copy(_vBellPos2);
      rig.kettlebell.position.copy(_vBellPos);

      getHandleWorldPoint(rig.kettlebell2, 0, 0.15, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, 0, 0.15, 0, _tRHand);
      _pLElbow.set(0.32, _vBellPos2.y - 0.2, _vBellPos2.z + 0.15);
      _pRElbow.set(-0.32, _vBellPos.y - 0.2, _vBellPos.z + 0.15);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    _vBellPos.set(0, _vShL.y - 0.09, _vShL.z + 0.26);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 0, 1));
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell, 0.068, 0.11, 0, _tLHand);
    getHandleWorldPoint(rig.kettlebell, -0.068, 0.11, 0, _tRHand);
    _pLElbow.set(0.28, _vBellPos.y - 0.2, _vBellPos.z - 0.1);
    _pRElbow.set(-0.28, _vBellPos.y - 0.2, _vBellPos.z - 0.1);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'strict_press') {
    const isPush = variant === 'push_press';
    const isBottomsUp = variant === 'bottoms_up';
    const dip = isPush && t > 0.15 && t < 0.36 ? Math.sin(((t - 0.15) / 0.21) * Math.PI) * 0.13 : 0;
    const press =
      t < 0.22
        ? 0
        : t < 0.56
          ? THREE.MathUtils.smoothstep(t, 0.22, 0.56)
          : t < 0.72
            ? 1
            : 1 - THREE.MathUtils.smoothstep(t, 0.72, 1.0);

    rig.pelvis.position.set(0, 0.90 - dip, -dip * 0.25);
    _tLAnkle.set(0.16, KB_ANKLE_GROUND_Y, 0.01);
    _tRAnkle.set(-0.16, KB_ANKLE_GROUND_Y, 0.01);
    _pLKnee.set(0.20, 0.44, 0.9);
    _pRKnee.set(-0.20, 0.44, 0.9);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.lShoulder.getWorldPosition(_vShL);

    _vBellPos.set(
      THREE.MathUtils.lerp(-0.24, -0.22, press),
      THREE.MathUtils.lerp(_vShL.y - 0.02 + (isBottomsUp ? 0.14 : 0), _vShL.y + 0.50 + (isBottomsUp ? 0.06 : 0), press),
      THREE.MathUtils.lerp(_vShL.z + 0.22, _vShL.z + 0.04, press)
    );
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.6, 0.2, 0.75));
    rig.kettlebell.position.copy(_vBellPos);
    rig.kettlebell.rotation.set(0, 0, isBottomsUp ? Math.PI : 0);

    getHandleWorldPoint(rig.kettlebell, 0, isBottomsUp ? 0.16 : 0.15, 0, _tRHand);
    _pRElbow.set(-0.34, _vBellPos.y - 0.2, _vBellPos.z + 0.16);
    _tLHand.set(0.30, _vShL.y - 0.34, _vShL.z);
    _pLElbow.set(0.32, _vShL.y - 0.16, -0.35);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'bent_row') {
    rig.spineLine.visible = true;
    const pull = wave;
    const isRenegade = variant === 'renegade';

    if (isRenegade) {
      // True grounded plank on kettlebell handles + toes
      rig.pelvis.position.set(0, 0.42, -0.34);
      rig.pelvis.rotation.set(1.40, 0, 0);
      rig.head.rotation.set(-0.9, 0, 0);

      _tLAnkle.set(0.18, 0.11, -0.78);
      _tRAnkle.set(-0.18, 0.11, -0.78);
      _pLKnee.set(0.18, 0.30, -0.5);
      _pRKnee.set(-0.18, 0.30, -0.5);
      solveLegs(rig, new THREE.Vector3(0, 0.15, -0.98), new THREE.Vector3(0, 0.98, 0.15), new THREE.Vector3(0, 0.15, -0.98), new THREE.Vector3(0, 0.98, 0.15));

      const cols = computeAthleteColliders(rig, _collidersScratch);
      rig.kettlebell2.visible = true;
      _vBellPos2.set(0.20, 0.105, 0.24);
      _vBellPos.set(-0.20, THREE.MathUtils.lerp(0.105, 0.36, pull), 0.24 - pull * 0.1);
      resolveKettlebellCollision(_vBellPos2, KB_BELL_RADIUS, cols, new THREE.Vector3(0.5, -1, 0));
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.7, -0.4, 0));
      rig.kettlebell2.position.copy(_vBellPos2);
      rig.kettlebell.position.copy(_vBellPos);

      getHandleWorldPoint(rig.kettlebell2, 0, 0.16, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
      _pLElbow.set(0.24, 0.45, 0.05);
      _pRElbow.set(-0.34, 0.65, 0.02);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    const isGorilla = variant === 'gorilla';
    const hinge = 0.94;
    rig.pelvis.position.set(0, 0.80, -0.16);
    rig.pelvis.rotation.set(hinge, 0, 0);
    rig.head.rotation.set(-hinge * 0.5, 0, 0);

    _tLAnkle.set(isGorilla ? 0.28 : 0.20, KB_ANKLE_GROUND_Y, 0.02);
    _tRAnkle.set(isGorilla ? -0.28 : -0.20, KB_ANKLE_GROUND_Y, 0.02);
    _pLKnee.set(isGorilla ? 0.36 : 0.24, 0.42, 0.85);
    _pRKnee.set(isGorilla ? -0.36 : -0.24, 0.42, 0.85);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.lShoulder.getWorldPosition(_vShL);

    if (isGorilla) {
      rig.kettlebell2.visible = true;
      _vBellPos2.set(0.14, 0.11, 0.24);
      _vBellPos.set(-0.18 - pull * 0.06, THREE.MathUtils.lerp(0.11, 0.50, pull), 0.24 - pull * 0.1);
      resolveKettlebellCollision(_vBellPos2, KB_BELL_RADIUS, cols, new THREE.Vector3(0.3, -0.5, 0.7));
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.6, -0.2, 0.6));
      rig.kettlebell2.position.copy(_vBellPos2);
      rig.kettlebell.position.copy(_vBellPos);

      getHandleWorldPoint(rig.kettlebell2, 0, 0.16, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
      _pLElbow.set(0.24, _vShL.y + 0.1, _vShL.z - 0.5);
      _pRElbow.set(-0.34, _vShL.y + 0.3, _vShL.z - 0.6);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    // Single-arm bent row
    _vBellPos.set(-0.22 - pull * 0.04, THREE.MathUtils.lerp(0.34, 0.72, pull), 0.28 - pull * 0.12);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.7, -0.2, 0.6));
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
    _pRElbow.set(-0.35, _vShL.y + 0.35, _vShL.z - 0.55);
    _tLHand.set(0.22, 0.52, 0.16);
    _pLElbow.set(0.30, 0.72, -0.1);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'turkish_getup') {
    const up = wave;
    rig.pelvis.position.set(0, THREE.MathUtils.lerp(0.115, 0.90, up), THREE.MathUtils.lerp(-0.24, 0, up));
    rig.pelvis.rotation.set(THREE.MathUtils.lerp(-Math.PI / 2 + 0.08, 0, up), 0, Math.sin(up * Math.PI) * 0.18);
    rig.head.rotation.set(THREE.MathUtils.lerp(0.2, 0, up), 0, 0);

    _tLAnkle.set(0.16, KB_ANKLE_GROUND_Y, THREE.MathUtils.lerp(0.55, 0.02, up));
    _tRAnkle.set(-0.14, KB_ANKLE_GROUND_Y, THREE.MathUtils.lerp(0.28, -0.02, up));
    _pLKnee.set(0.18, 0.25 + up * 0.25, 0.85);
    _pRKnee.set(-0.18, 0.45, 0.55);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.rShoulder.getWorldPosition(_vShR);
    rig.lShoulder.getWorldPosition(_vShL);

    // Loaded right arm stays vertically stacked overhead toward ceiling throughout
    _vBellPos.set(_vShR.x - 0.04, _vShR.y + 0.52, _vShR.z + 0.02);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.3, 1, 0.2));
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell, 0, 0.14, 0, _tRHand);
    _pRElbow.set(_vShR.x - 0.18, _vShR.y + 0.26, _vShR.z - 0.1);

    _tLHand.set(0.32, Math.max(0.06, _vShL.y - 0.28), _vShL.z - 0.06);
    _pLElbow.set(0.40, _vShL.y - 0.1, _vShL.z - 0.25);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'windmill') {
    const lean = wave;
    rig.pelvis.position.set(lean * 0.1, 0.90 - lean * 0.06, 0);
    rig.pelvis.rotation.set(lean * 0.45, 0, -lean * 0.58);
    rig.head.rotation.set(-lean * 0.3, 0, lean * 0.45);

    _tLAnkle.set(0.22, KB_ANKLE_GROUND_Y, 0.02);
    _tRAnkle.set(-0.22, KB_ANKLE_GROUND_Y, 0.02);
    _pLKnee.set(0.24, 0.45, 0.85);
    _pRKnee.set(-0.24, 0.45, 0.85);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.rShoulder.getWorldPosition(_vShR);
    rig.lShoulder.getWorldPosition(_vShL);

    _vBellPos.set(_vShR.x, _vShR.y + 0.52, _vShR.z + 0.03);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.3, 1, 0.2));
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell, 0, 0.14, 0, _tRHand);
    _pRElbow.set(_vShR.x - 0.12, _vShR.y + 0.26, _vShR.z - 0.1);

    _tLHand.set(_vShL.x + 0.06, _vShL.y - 0.48, _vShL.z + 0.12);
    _pLElbow.set(_vShL.x + 0.14, _vShL.y - 0.22, _vShL.z - 0.12);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'floor_press') {
    if (variant === 'crush_standing') {
      const push = wave;
      rig.pelvis.position.set(0, 0.90, 0);
      _tLAnkle.set(0.16, KB_ANKLE_GROUND_Y, 0.01);
      _tRAnkle.set(-0.16, KB_ANKLE_GROUND_Y, 0.01);
      _pLKnee.set(0.20, 0.44, 0.9);
      _pRKnee.set(-0.20, 0.44, 0.9);
      solveLegs(rig);

      const cols = computeAthleteColliders(rig, _collidersScratch);
      rig.chest.updateMatrixWorld(true);
      rig.lShoulder.getWorldPosition(_vShL);

      _vBellPos.set(0, _vShL.y - 0.06, _vShL.z + 0.28 + push * 0.22);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 0, 1));
      rig.kettlebell.position.copy(_vBellPos);
      rig.kettlebell.rotation.set(Math.PI / 2, 0, 0);
      getHandleWorldPoint(rig.kettlebell, 0.085, 0, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, -0.085, 0, 0, _tRHand);
      _pLElbow.set(0.30, _vBellPos.y - 0.12, _vBellPos.z - 0.22);
      _pRElbow.set(-0.30, _vBellPos.y - 0.12, _vBellPos.z - 0.22);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    // Supine poses anchored with shoulders resting on mat at S_Y = 0.115, S_Z = -0.34
    const S_Y = 0.115;
    const S_Z = -0.34;
    const L_SPINE = 0.34;

    if (variant === 'glute_bridge') {
      const lift = wave;
      const theta = lift * 0.46;
      const hipY = S_Y + L_SPINE * Math.sin(theta);
      const hipZ = S_Z + L_SPINE * Math.cos(theta);

      rig.pelvis.position.set(0, hipY, hipZ);
      rig.pelvis.rotation.set(-Math.PI / 2 - theta, 0, 0);
      rig.head.rotation.set(theta * 0.65, 0, 0);

      _tLAnkle.set(0.16, KB_ANKLE_GROUND_Y, 0.42);
      _tRAnkle.set(-0.16, KB_ANKLE_GROUND_Y, 0.42);
      _pLKnee.set(0.20, 0.9, 0.1);
      _pRKnee.set(-0.20, 0.9, 0.1);
      solveLegs(rig);

      const cols = computeAthleteColliders(rig, _collidersScratch);
      _vBellPos.set(0, hipY + Math.cos(theta) * 0.255, hipZ - Math.sin(theta) * 0.255 - 0.05);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 1, 0));
      rig.kettlebell.position.copy(_vBellPos);
      getHandleWorldPoint(rig.kettlebell, 0.068, 0.12, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, -0.068, 0.12, 0, _tRHand);
      _pLElbow.set(0.28, 0.12, -0.15);
      _pRElbow.set(-0.28, 0.12, -0.15);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    rig.pelvis.position.set(0, S_Y, -0.02);
    rig.pelvis.rotation.set(-Math.PI / 2, 0, 0);
    rig.head.rotation.set(0.15, 0, 0);

    if (variant === 'dead_bug') {
      const ext = wave;
      _tLAnkle.set(0.13, 0.56 - ext * 0.34, 0.26 + ext * 0.44);
      _tRAnkle.set(-0.13, 0.56, 0.26);
      _pLKnee.set(0.13, 0.65 - ext * 0.28, -0.02 + ext * 0.35);
      _pRKnee.set(-0.13, 0.65, -0.02);
      solveLegs(rig, _vUp, new THREE.Vector3(0, 0.6, 0.8), _vUp, new THREE.Vector3(0, 0.6, 0.8));

      const cols = computeAthleteColliders(rig, _collidersScratch);
      rig.chest.updateMatrixWorld(true);
      rig.lShoulder.getWorldPosition(_vShL);

      _vBellPos.set(0, _vShL.y + 0.46, _vShL.z - ext * 0.08);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 1, 0));
      rig.kettlebell.position.copy(_vBellPos);
      getHandleWorldPoint(rig.kettlebell, 0.065, 0.12, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, -0.065, 0.12, 0, _tRHand);
      _pLElbow.set(0.25, _vShL.y + 0.24, _vShL.z + 0.1);
      _pRElbow.set(-0.25, _vShL.y + 0.24, _vShL.z + 0.1);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    _tLAnkle.set(0.15, KB_ANKLE_GROUND_Y, 0.45);
    _tRAnkle.set(-0.15, KB_ANKLE_GROUND_Y, 0.45);
    _pLKnee.set(0.18, 0.88, 0.12);
    _pRKnee.set(-0.18, 0.88, 0.12);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.rShoulder.getWorldPosition(_vShR);
    rig.lShoulder.getWorldPosition(_vShL);

    if (variant === 'pullover') {
      const arc = wave;
      // Overhead arc cleanly clearing supine skull (y >= 0.34, r >= 0.24 from skull)
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, _vShL.y + 0.46, _vShL.z + 0.06),
        new THREE.Vector3(0, _vShL.y + 0.48, _vShL.z - 0.26),
        new THREE.Vector3(0, 0.36, _vShL.z - 0.56),
      ]);
      _vBellPos.copy(curve.getPoint(arc));
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 0.9, -0.45));
      rig.kettlebell.position.copy(_vBellPos);
      rig.kettlebell.rotation.set(-arc * 0.9, 0, 0);
      getHandleWorldPoint(rig.kettlebell, 0.065, 0.12, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, -0.065, 0.12, 0, _tRHand);
      _pLElbow.set(0.24, _vBellPos.y - 0.05, _vBellPos.z + 0.2);
      _pRElbow.set(-0.24, _vBellPos.y - 0.05, _vBellPos.z + 0.2);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    // Supine 1-arm Floor Press
    const press = wave;
    _vBellPos.set(-0.24, _vShR.y + 0.15 + press * 0.31, _vShR.z - 0.02);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.6, 0.8, 0));
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell, 0, 0.14, 0, _tRHand);
    _pRElbow.set(-0.36, 0.08 + press * 0.22, _vShR.z + 0.04);
    _tLHand.set(0.32, 0.08, -0.1);
    _pLElbow.set(0.34, 0.12, -0.22);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'lunge_rdl') {
    const dep = wave;
    if (variant === 'single_leg_rdl') {
      rig.spineLine.visible = true;
      const hinge = dep * 1.15;
      rig.pelvis.position.set(0, 0.90 - dep * 0.08, -dep * 0.06);
      rig.pelvis.rotation.set(hinge, 0, 0);
      rig.head.rotation.set(-hinge * 0.45, 0, 0);

      // Left leg firmly planted; Right leg counterbalances behind
      _tLAnkle.set(0.12, KB_ANKLE_GROUND_Y, 0.02);
      _pLKnee.set(0.12, 0.45, 0.85);
      _tRAnkle.set(-0.14, KB_ANKLE_GROUND_Y + dep * 0.62, -0.02 - dep * 0.72);
      _pRKnee.set(-0.14, 0.42 + dep * 0.32, 0.55 - dep * 0.55);
      solveLegs(
        rig,
        _vUp,
        _vFwd,
        new THREE.Vector3(0, 1 - dep * 0.75, dep * 0.75),
        new THREE.Vector3(0, -dep * 0.75, 1 - dep * 0.75)
      );

      const cols = computeAthleteColliders(rig, _collidersScratch);
      rig.chest.updateMatrixWorld(true);
      rig.lShoulder.getWorldPosition(_vShL);

      _vBellPos.set(-0.18, THREE.MathUtils.lerp(0.64, 0.34, dep), 0.26 + dep * 0.08);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.3, -0.2, 1));
      rig.kettlebell.position.copy(_vBellPos);
      getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
      _pRElbow.set(-0.24, _vShL.y - 0.18, _vShL.z - 0.1);
      _tLHand.set(0.28, _vShL.y - 0.28, _vShL.z - 0.04);
      _pLElbow.set(0.32, _vShL.y - 0.14, _vShL.z - 0.2);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    if (variant === 'cossack') {
      rig.pelvis.position.set(-dep * 0.20, 0.88 - dep * 0.34, -dep * 0.06);
      rig.pelvis.rotation.set(dep * 0.24, 0, 0);
      rig.head.rotation.set(-dep * 0.2, 0, 0);

      _tRAnkle.set(-0.34, KB_ANKLE_GROUND_Y, 0.02);
      _tLAnkle.set(0.42, KB_ANKLE_GROUND_Y, 0.02);
      _pRKnee.set(-0.42, 0.44, 0.85);
      _pLKnee.set(0.24, 0.46, 0.85);
      solveLegs(rig);

      const cols = computeAthleteColliders(rig, _collidersScratch);
      rig.chest.updateMatrixWorld(true);
      rig.lShoulder.getWorldPosition(_vShL);

      _vBellPos.set(-dep * 0.18, _vShL.y - 0.08, _vShL.z + 0.26);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 0, 1));
      rig.kettlebell.position.copy(_vBellPos);
      getHandleWorldPoint(rig.kettlebell, 0.065, 0.11, 0, _tLHand);
      getHandleWorldPoint(rig.kettlebell, -0.065, 0.11, 0, _tRHand);
      _pLElbow.set(_vBellPos.x + 0.26, _vBellPos.y - 0.2, _vBellPos.z - 0.08);
      _pRElbow.set(_vBellPos.x - 0.26, _vBellPos.y - 0.2, _vBellPos.z - 0.08);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    // Tactical Overhead Reverse Lunge
    rig.pelvis.position.set(0, 0.89 - dep * 0.30, -dep * 0.1);
    rig.pelvis.rotation.set(dep * 0.14, 0, 0);
    rig.head.rotation.set(-dep * 0.12, 0, 0);

    _tLAnkle.set(0.14, KB_ANKLE_GROUND_Y, dep * 0.16);
    _tRAnkle.set(-0.14, KB_ANKLE_GROUND_Y + dep * 0.03, -dep * 0.50);
    _pLKnee.set(0.15, 0.45, 0.9);
    _pRKnee.set(-0.15, 0.22, 0.45);
    solveLegs(rig, _vUp, _vFwd, new THREE.Vector3(0, 1 - dep * 0.2, dep * 0.45), new THREE.Vector3(0, -dep * 0.45, 1 - dep * 0.2));

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.chest.updateMatrixWorld(true);
    rig.rShoulder.getWorldPosition(_vShR);
    rig.lShoulder.getWorldPosition(_vShL);

    _vBellPos.set(_vShR.x - 0.04, _vShR.y + 0.48, _vShR.z + 0.02);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.3, 1, 0.2));
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell, 0, 0.15, 0, _tRHand);
    _pRElbow.set(_vShR.x - 0.16, _vShR.y + 0.24, _vShR.z - 0.1);
    _tLHand.set(_vShL.x + 0.14, _vShL.y - 0.32, _vShL.z + 0.04);
    _pLElbow.set(_vShL.x + 0.18, _vShL.y - 0.14, _vShL.z - 0.25);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'halo') {
    rig.pelvis.position.set(0, 0.90, 0);
    _tLAnkle.set(0.16, KB_ANKLE_GROUND_Y, 0.01);
    _tRAnkle.set(-0.16, KB_ANKLE_GROUND_Y, 0.01);
    _pLKnee.set(0.18, 0.45, 0.9);
    _pRKnee.set(-0.18, 0.45, 0.9);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    const theta = t * Math.PI * 2;
    const rx = Math.sin(theta) * 0.285;
    const rz = Math.cos(theta) * 0.295;
    const ry = 1.645 + (1 - Math.cos(theta)) * 0.02;

    _vBellPos.set(rx, ry, rz);
    _vPrefDir.set(Math.sin(theta), 0.15, Math.cos(theta));
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, _vPrefDir);
    rig.kettlebell.position.copy(_vBellPos);
    rig.kettlebell.rotation.set(Math.PI, -theta, 0);

    // Inverted halo grip: left & right hands grip the horizontal handle sides
    getHandleWorldPoint(rig.kettlebell, 0.075, 0.12, 0, _tLHand);
    getHandleWorldPoint(rig.kettlebell, -0.075, 0.12, 0, _tRHand);
    _pLElbow.set(_vBellPos.x + 0.32, _vBellPos.y - 0.1, _vBellPos.z - 0.05);
    _pRElbow.set(_vBellPos.x - 0.32, _vBellPos.y - 0.1, _vBellPos.z - 0.05);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  // curl_ext_carry family
  rig.pelvis.position.set(0, 0.90, 0);
  if (variant === 'triceps_ext') {
    const flex = wave;
    _tLAnkle.set(0.15, KB_ANKLE_GROUND_Y, 0.01);
    _tRAnkle.set(-0.15, KB_ANKLE_GROUND_Y, 0.01);
    _pLKnee.set(0.18, 0.44, 0.9);
    _pRKnee.set(-0.18, 0.44, 0.9);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    _vBellPos.set(0, THREE.MathUtils.lerp(1.94, 1.56, flex), -0.25 - flex * 0.02);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 0.4, -1));
    rig.kettlebell.position.copy(_vBellPos);
    rig.kettlebell.rotation.set(-0.35 * flex, 0, 0);

    getHandleWorldPoint(rig.kettlebell, 0.068, 0.11, 0, _tLHand);
    getHandleWorldPoint(rig.kettlebell, -0.068, 0.11, 0, _tRHand);
    _pLElbow.set(0.18, 1.72, 0.25);
    _pRElbow.set(-0.18, 1.72, 0.25);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (variant === 'calf_raise') {
    const raise = wave;
    rig.pelvis.position.set(0, 0.90 + raise * 0.07, 0);
    _tLAnkle.set(0.14, KB_ANKLE_GROUND_Y + raise * 0.07, 0.01);
    _tRAnkle.set(-0.14, KB_ANKLE_GROUND_Y + raise * 0.07, 0.01);
    _pLKnee.set(0.16, 0.45, 0.9);
    _pRKnee.set(-0.16, 0.45, 0.9);
    solveLegs(
      rig,
      new THREE.Vector3(0, 0.9, 0.43 * raise),
      new THREE.Vector3(0, -0.43 * raise, 0.9),
      new THREE.Vector3(0, 0.9, 0.43 * raise),
      new THREE.Vector3(0, -0.43 * raise, 0.9)
    );

    const cols = computeAthleteColliders(rig, _collidersScratch);
    _vBellPos.set(-0.30, 0.58 + raise * 0.07, 0.06);
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-1, 0, 0.2));
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
    _pRElbow.set(-0.34, 1.0, -0.2);
    _tLHand.set(0.30, 0.85 + raise * 0.07, 0.05);
    _pLElbow.set(0.32, 1.08, -0.2);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  if (variant === 'carry' || variant === 'rack_march') {
    const stride = Math.sin(t * Math.PI * 2);
    if (variant === 'rack_march') {
      const kneeR = Math.max(0, stride);
      const kneeL = Math.max(0, -stride);
      _tLAnkle.set(0.14, KB_ANKLE_GROUND_Y + kneeL * 0.36, kneeL * 0.24);
      _tRAnkle.set(-0.14, KB_ANKLE_GROUND_Y + kneeR * 0.36, kneeR * 0.24);
      _pLKnee.set(0.15, 0.45 + kneeL * 0.36, 0.9);
      _pRKnee.set(-0.15, 0.45 + kneeR * 0.36, 0.9);
      solveLegs(rig);

      const cols = computeAthleteColliders(rig, _collidersScratch);
      rig.chest.updateMatrixWorld(true);
      rig.rShoulder.getWorldPosition(_vShR);
      rig.lShoulder.getWorldPosition(_vShL);

      _vBellPos.set(-0.24, _vShR.y - 0.03, _vShR.z + 0.22);
      resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-0.6, 0, 0.8));
      rig.kettlebell.position.copy(_vBellPos);
      getHandleWorldPoint(rig.kettlebell, 0, 0.15, 0, _tRHand);
      _pRElbow.set(-0.34, _vBellPos.y - 0.2, _vBellPos.z + 0.14);
      _tLHand.set(0.30, _vShL.y - 0.36, -0.05 + kneeR * 0.14);
      _pLElbow.set(0.32, _vShL.y - 0.16, -0.3);
      solveArms(rig);
      return rig.kettlebell.position.clone();
    }

    // Farmer's Carry: grounded marching step + twin bells clear of thighs
    const liftL = Math.max(0, stride) * 0.06;
    const liftR = Math.max(0, -stride) * 0.06;
    _tLAnkle.set(0.14, KB_ANKLE_GROUND_Y + liftL, stride * 0.20);
    _tRAnkle.set(-0.14, KB_ANKLE_GROUND_Y + liftR, -stride * 0.20);
    _pLKnee.set(0.15, 0.45, 0.9);
    _pRKnee.set(-0.15, 0.45, 0.9);
    solveLegs(rig);

    const cols = computeAthleteColliders(rig, _collidersScratch);
    rig.kettlebell2.visible = true;
    _vBellPos2.set(0.30, 0.58, 0.04);
    _vBellPos.set(-0.30, 0.58, 0.04);
    resolveKettlebellCollision(_vBellPos2, KB_BELL_RADIUS, cols, new THREE.Vector3(1, 0, 0));
    resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(-1, 0, 0));
    rig.kettlebell2.position.copy(_vBellPos2);
    rig.kettlebell.position.copy(_vBellPos);
    getHandleWorldPoint(rig.kettlebell2, 0, 0.16, 0, _tLHand);
    getHandleWorldPoint(rig.kettlebell, 0, 0.16, 0, _tRHand);
    _pLElbow.set(0.34, 1.0, -0.25);
    _pRElbow.set(-0.34, 1.0, -0.25);
    solveArms(rig);
    return rig.kettlebell.position.clone();
  }

  // Default: Horn Curl (two hands gripping horn up in front of chest)
  const curl = wave;
  _tLAnkle.set(0.15, KB_ANKLE_GROUND_Y, 0.01);
  _tRAnkle.set(-0.15, KB_ANKLE_GROUND_Y, 0.01);
  _pLKnee.set(0.18, 0.44, 0.9);
  _pRKnee.set(-0.18, 0.44, 0.9);
  solveLegs(rig);

  const cols = computeAthleteColliders(rig, _collidersScratch);
  const angle = curl * 1.95;
  const radiusCurl = 0.28;
  _vBellPos.set(0, 0.92 - Math.cos(angle) * radiusCurl, 0.24 + Math.sin(angle) * radiusCurl);
  resolveKettlebellCollision(_vBellPos, KB_BELL_RADIUS, cols, new THREE.Vector3(0, 0.1, 1));
  rig.kettlebell.position.copy(_vBellPos);
  rig.kettlebell.rotation.set(-angle * 0.45, 0, 0);

  getHandleWorldPoint(rig.kettlebell, 0.068, 0.11, 0, _tLHand);
  getHandleWorldPoint(rig.kettlebell, -0.068, 0.11, 0, _tRHand);
  _pLElbow.set(0.24, 0.92, -0.22);
  _pRElbow.set(-0.24, 0.92, -0.22);
  solveArms(rig);
  return rig.kettlebell.position.clone();
}
