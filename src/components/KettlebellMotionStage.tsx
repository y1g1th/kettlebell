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

interface KettlebellMotionStageProps {
  exercise: KettlebellExercise;
  onPhaseChange?: (t: number) => void;
  onExpandModal?: () => void;
  tall?: boolean;
  paused?: boolean;
  compact?: boolean;
}

type DemoCameraAngle = 'studio' | 'side' | 'front';

interface AthleteRig {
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
  kettlebell: THREE.Group;
  kettlebell2: THREE.Group;
  spineLine: THREE.Line;
  segmentMaterials: Array<{ mat: THREE.MeshPhysicalMaterial; groups: MuscleGroupId[] }>;
}

function createKettlebellMesh(): THREE.Group {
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

function buildAthleteRig(scene: THREE.Scene): AthleteRig {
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

  // Pelvis (root hip height ~0.92m)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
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
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), jointMat);
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.035, 0.2, 6, 12),
      makeSegMat(['forearms_grip'])
    );
    forearm.position.y = -0.13;
    forearm.castShadow = true;
    elbow.add(forearm);

    const handMount = new THREE.Group();
    handMount.position.set(0, -0.26, 0);
    elbow.add(handMount);

    const fist = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 10, 10),
      makeSegMat(['forearms_grip'])
    );
    handMount.add(fist);

    return { shoulder, elbow, handMount };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, -0.02, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.34, 8, 14),
      makeSegMat(['quadriceps', 'hamstrings', 'adductors'])
    );
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), jointMat);
    knee.add(kneeCap);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.05, 0.34, 8, 14),
      makeSegMat(['calves_shins'])
    );
    shin.position.y = -0.21;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.42, 0);
    knee.add(ankle);

    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.05, 0.22),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 })
    );
    foot.position.set(0, -0.025, 0.055);
    foot.castShadow = true;
    ankle.add(foot);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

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
    kettlebell,
    kettlebell2,
    spineLine,
    segmentMaterials,
  };
}

function resetRigPose(rig: AthleteRig): void {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.pelvis.position.set(0, 0.92, 0);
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
  rig.kettlebell2.visible = false;
  rig.spineLine.visible = false;
}

/**
 * Evaluates normalized cycle t in [0, 1] for all 12 biomechanical Kettlebell archetypes
 * and returns world-space Kettlebell position for trajectory trail sampling.
 */
function applyExercisePose(
  rig: AthleteRig,
  ex: KettlebellExercise,
  t: number
): THREE.Vector3 {
  resetRigPose(rig);

  // Smooth ping-pong bell wave: 0 -> 1 -> 0 across t in [0,1]
  const wave = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
  const arch = ex.motionArchetype;
  const variant = ex.motionVariant || '';

  const worldHandR = new THREE.Vector3();
  const worldHandL = new THREE.Vector3();

  if (arch === 'hinge_swing') {
    rig.spineLine.visible = true;
    // Hinge peaks at t=0.05 / 0.95 (wave~0), plank lockout at t=0.55 (wave=1)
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
      const hinge = (1 - lift) * 0.92;
      const knee = (1 - lift) * 0.42;
      rig.pelvis.position.y = 0.92 - (1 - lift) * 0.14;
      rig.pelvis.position.z = -(1 - lift) * 0.14;
      rig.pelvis.rotation.x = hinge;
      rig.lHip.rotation.x = -hinge - knee * 0.35;
      rig.rHip.rotation.x = -hinge - knee * 0.35;
      rig.lKnee.rotation.x = knee;
      rig.rKnee.rotation.x = knee;
      rig.lShoulder.rotation.x = -hinge * 0.92;
      rig.rShoulder.rotation.x = -hinge * 0.92;
      rig.lShoulder.rotation.z = -0.14;
      rig.rShoulder.rotation.z = 0.14;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
      rig.kettlebell.position.y -= 0.08;
      rig.kettlebell.rotation.set(0, 0, 0);
      return rig.kettlebell.position.clone();
    }

    const hingeAngle = (1 - lockout) * 0.95;
    const kneeBend = (1 - lockout) * 0.3;
    rig.pelvis.position.y = 0.92 - (1 - lockout) * 0.12;
    rig.pelvis.position.z = -(1 - lockout) * 0.16;
    rig.pelvis.rotation.x = hingeAngle;
    rig.lHip.rotation.x = -hingeAngle - kneeBend * 0.3;
    rig.rHip.rotation.x = -hingeAngle - kneeBend * 0.3;
    rig.lKnee.rotation.x = kneeBend;
    rig.rKnee.rotation.x = kneeBend;
    rig.head.rotation.x = -hingeAngle * 0.35;

    const armPitch = THREE.MathUtils.lerp(0.32, -1.55, lockout);
    if (variant === 'single_arm') {
      rig.rShoulder.rotation.x = armPitch - hingeAngle * 0.65;
      rig.rShoulder.rotation.z = 0.08;
      rig.lShoulder.rotation.x = armPitch * 0.45;
      rig.lShoulder.rotation.z = -0.22;
      rig.root.updateMatrixWorld(true);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.05, 0.04));
      rig.kettlebell.rotation.set(armPitch * 0.5, 0, 0);
    } else {
      rig.lShoulder.rotation.x = armPitch - hingeAngle * 0.65;
      rig.rShoulder.rotation.x = armPitch - hingeAngle * 0.65;
      rig.lShoulder.rotation.z = -0.14;
      rig.rShoulder.rotation.z = 0.14;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
      rig.kettlebell.position.y -= 0.04;
      rig.kettlebell.rotation.set(armPitch * 0.6, 0, 0);
    }
    return rig.kettlebell.position.clone();
  }

  if (arch === 'snatch_overhead') {
    rig.spineLine.visible = true;
    const isHighPull = variant === 'high_pull';
    const up =
      t < 0.24
        ? 0
        : t < 0.5
          ? THREE.MathUtils.smoothstep(t, 0.24, 0.5)
          : t < 0.72
            ? 1
            : 1 - THREE.MathUtils.smoothstep(t, 0.72, 1.0);
    const hinge = (1 - up) * 0.88;
    const knee = (1 - up) * 0.28;
    rig.pelvis.position.y = 0.92 - (1 - up) * 0.1;
    rig.pelvis.position.z = -(1 - up) * 0.12;
    rig.pelvis.rotation.x = hinge;
    rig.lHip.rotation.x = -hinge - knee * 0.3;
    rig.rHip.rotation.x = -hinge - knee * 0.3;
    rig.lKnee.rotation.x = knee;
    rig.rKnee.rotation.x = knee;

    if (isHighPull) {
      rig.rShoulder.rotation.x = THREE.MathUtils.lerp(0.25, -1.25, up);
      rig.rShoulder.rotation.z = THREE.MathUtils.lerp(0.05, 0.32, up);
      rig.rElbow.rotation.x = THREE.MathUtils.lerp(-0.1, -1.55, up);
      rig.lShoulder.rotation.z = -0.25;
      rig.root.updateMatrixWorld(true);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.04, 0.05));
      rig.kettlebell.rotation.set(up * 0.4, 0, 0);
    } else {
      // Snatch punch-through to full overhead ear-aligned lockout
      rig.rShoulder.rotation.x = THREE.MathUtils.lerp(0.25, -3.02, up);
      rig.rElbow.rotation.x = -Math.sin(up * Math.PI) * 0.95;
      rig.lShoulder.rotation.z = -0.26;
      rig.root.updateMatrixWorld(true);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.05, -0.03 * up));
      rig.kettlebell.rotation.set(0, 0, 0);
    }
    return rig.kettlebell.position.clone();
  }

  if (arch === 'clean_rack') {
    const isCleanPress = variant === 'clean_and_press';
    if (isCleanPress) {
      // 0..0.3 clean, 0.3..0.45 rack hold, 0.45..0.75 press, 0.75..1 return
      const cleanT = t < 0.3 ? THREE.MathUtils.smoothstep(t, 0, 0.3) : t > 0.78 ? 1 - THREE.MathUtils.smoothstep(t, 0.78, 1) : 1;
      const pressT = t < 0.44 ? 0 : t < 0.72 ? THREE.MathUtils.smoothstep(t, 0.44, 0.72) : 1 - THREE.MathUtils.smoothstep(t, 0.72, 0.85);
      const hinge = (1 - cleanT) * 0.78;
      rig.pelvis.position.y = 0.92 - (1 - cleanT) * 0.08;
      rig.pelvis.rotation.x = hinge;
      rig.lHip.rotation.x = -hinge;
      rig.rHip.rotation.x = -hinge;
      rig.rShoulder.rotation.x = THREE.MathUtils.lerp(0.2, -0.55, cleanT) - pressT * 2.45;
      rig.rElbow.rotation.x = THREE.MathUtils.lerp(-0.1, -2.05, cleanT) + pressT * 1.95;
      rig.rShoulder.rotation.z = 0.14;
      rig.lShoulder.rotation.z = -0.22;
      rig.root.updateMatrixWorld(true);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0.03, -0.04, 0.02));
      return rig.kettlebell.position.clone();
    }
    const up = wave;
    const hinge = (1 - up) * 0.8;
    rig.pelvis.position.y = 0.92 - (1 - up) * 0.09;
    rig.pelvis.rotation.x = hinge;
    rig.lHip.rotation.x = -hinge;
    rig.rHip.rotation.x = -hinge;
    rig.rShoulder.rotation.x = THREE.MathUtils.lerp(0.2, -0.45, up);
    rig.rElbow.rotation.x = THREE.MathUtils.lerp(-0.1, -2.15, up);
    rig.rShoulder.rotation.z = 0.12;
    rig.lShoulder.rotation.z = -0.2;
    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0.03, -0.05, 0.02));
    return rig.kettlebell.position.clone();
  }

  if (arch === 'goblet_squat') {
    const depth = wave;
    const isDouble = variant === 'double_rack';
    rig.pelvis.position.y = 0.92 - depth * 0.42;
    rig.pelvis.position.z = -depth * 0.08;
    rig.pelvis.rotation.x = depth * 0.24;
    rig.lHip.rotation.x = -depth * 1.38;
    rig.rHip.rotation.x = -depth * 1.38;
    rig.lHip.rotation.z = -depth * 0.16;
    rig.rHip.rotation.z = depth * 0.16;
    rig.lKnee.rotation.x = depth * 2.05;
    rig.rKnee.rotation.x = depth * 2.05;
    rig.lAnkle.rotation.x = -depth * 0.55;
    rig.rAnkle.rotation.x = -depth * 0.55;

    rig.lShoulder.rotation.x = -0.55;
    rig.rShoulder.rotation.x = -0.55;
    rig.lElbow.rotation.x = -2.05;
    rig.rElbow.rotation.x = -2.05;
    if (isDouble) {
      rig.lShoulder.rotation.z = -0.08;
      rig.rShoulder.rotation.z = 0.08;
      rig.kettlebell2.visible = true;
      rig.root.updateMatrixWorld(true);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0.03, -0.04, 0.03));
      rig.kettlebell2.position.copy(worldHandL).add(new THREE.Vector3(-0.03, -0.04, 0.03));
      return rig.kettlebell.position.clone();
    } else {
      rig.lShoulder.rotation.z = 0.15;
      rig.rShoulder.rotation.z = -0.15;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
      rig.kettlebell.position.y -= 0.06;
      return rig.kettlebell.position.clone();
    }
  }

  if (arch === 'strict_press') {
    const isPush = variant === 'push_press';
    const isBottomsUp = variant === 'bottoms_up';
    const dip = isPush && t > 0.15 && t < 0.36 ? Math.sin(((t - 0.15) / 0.21) * Math.PI) * 0.12 : 0;
    const press =
      t < 0.22
        ? 0
        : t < 0.56
          ? THREE.MathUtils.smoothstep(t, 0.22, 0.56)
          : t < 0.72
            ? 1
            : 1 - THREE.MathUtils.smoothstep(t, 0.72, 1.0);

    rig.pelvis.position.y = 0.92 - dip;
    rig.lHip.rotation.x = -dip * 2.2;
    rig.rHip.rotation.x = -dip * 2.2;
    rig.lKnee.rotation.x = dip * 4.4;
    rig.rKnee.rotation.x = dip * 4.4;

    rig.rShoulder.rotation.x = THREE.MathUtils.lerp(-0.5, -3.04, press);
    rig.rShoulder.rotation.z = THREE.MathUtils.lerp(0.14, 0.04, press);
    rig.rElbow.rotation.x = THREE.MathUtils.lerp(-2.05, -0.04, press);
    rig.lShoulder.rotation.z = -0.22;

    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0.02, isBottomsUp ? 0.09 : -0.05, 0.02));
    rig.kettlebell.rotation.set(0, 0, isBottomsUp ? Math.PI : 0);
    return rig.kettlebell.position.clone();
  }

  if (arch === 'bent_row') {
    rig.spineLine.visible = true;
    const pull = wave;
    const isRenegade = variant === 'renegade';
    if (isRenegade) {
      rig.root.position.y = 0.25;
      rig.pelvis.position.set(0, 0.25, -0.35);
      rig.pelvis.rotation.x = 1.48;
      rig.lShoulder.rotation.x = -1.48;
      rig.rShoulder.rotation.x = THREE.MathUtils.lerp(-1.48, -0.35, pull);
      rig.rElbow.rotation.x = THREE.MathUtils.lerp(-0.05, -1.65, pull);
      rig.kettlebell2.visible = true;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.05, 0));
      rig.kettlebell2.position.copy(worldHandL).add(new THREE.Vector3(0, -0.05, 0));
      return rig.kettlebell.position.clone();
    }

    const hinge = 0.92;
    rig.pelvis.position.y = 0.84;
    rig.pelvis.position.z = -0.14;
    rig.pelvis.rotation.x = hinge;
    rig.lHip.rotation.x = -hinge - 0.15;
    rig.rHip.rotation.x = -hinge - 0.15;
    rig.lKnee.rotation.x = 0.28;
    rig.rKnee.rotation.x = 0.28;

    rig.lShoulder.rotation.x = -hinge * 0.95;
    rig.lShoulder.rotation.z = -0.18;
    rig.rShoulder.rotation.x = THREE.MathUtils.lerp(-hinge * 0.95, 0.12, pull);
    rig.rElbow.rotation.x = THREE.MathUtils.lerp(-0.05, -1.68, pull);
    rig.rShoulder.rotation.z = 0.1;

    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.08, 0));
    if (variant === 'gorilla') {
      rig.kettlebell2.visible = true;
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.kettlebell2.position.copy(worldHandL).add(new THREE.Vector3(0, -0.08, 0));
    }
    return rig.kettlebell.position.clone();
  }

  if (arch === 'turkish_getup') {
    // 0 -> 0.55 supine-to-kneeling-to-standing; 0.55 -> 1 reverse
    const p = wave;
    const supineToStand = p;
    rig.pelvis.position.y = THREE.MathUtils.lerp(0.14, 0.92, supineToStand);
    rig.pelvis.position.z = THREE.MathUtils.lerp(-0.35, 0, supineToStand);
    rig.pelvis.rotation.x = THREE.MathUtils.lerp(-1.42, 0, supineToStand);
    rig.pelvis.rotation.z = Math.sin(p * Math.PI) * 0.22;
    rig.lHip.rotation.x = THREE.MathUtils.lerp(-0.4, 0, supineToStand);
    rig.rHip.rotation.x = THREE.MathUtils.lerp(-0.85, 0, supineToStand);
    rig.lKnee.rotation.x = Math.sin(p * Math.PI) * 1.45;
    rig.rKnee.rotation.x = THREE.MathUtils.lerp(1.4, 0, supineToStand);

    // Keep loaded right arm vertical toward the ceiling throughout the entire TGU!
    const torsoPitch = rig.pelvis.rotation.x;
    rig.rShoulder.rotation.x = -Math.PI - torsoPitch;
    rig.rShoulder.rotation.z = -rig.pelvis.rotation.z;
    rig.lShoulder.rotation.x = THREE.MathUtils.lerp(-0.3, 0.1, supineToStand);
    rig.lShoulder.rotation.z = -0.45;

    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.05, 0));
    return rig.kettlebell.position.clone();
  }

  if (arch === 'windmill') {
    const lean = wave;
    rig.pelvis.rotation.x = lean * 0.45;
    rig.pelvis.rotation.z = lean * 0.65;
    rig.pelvis.position.x = -lean * 0.12;
    rig.pelvis.position.y = 0.92 - lean * 0.08;
    rig.lHip.rotation.z = -lean * 0.55;
    rig.rHip.rotation.z = -lean * 0.45;
    rig.lHip.rotation.x = -lean * 0.45;
    rig.rHip.rotation.x = -lean * 0.45;

    // Right arm locked vertical overhead while torso bends laterally left
    rig.rShoulder.rotation.x = -Math.PI - rig.pelvis.rotation.x * 0.95;
    rig.rShoulder.rotation.z = -rig.pelvis.rotation.z * 0.95;
    rig.lShoulder.rotation.x = lean * 0.3;
    rig.lShoulder.rotation.z = -0.15;

    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.05, 0));
    return rig.kettlebell.position.clone();
  }

  if (arch === 'floor_press') {
    if (variant === 'crush_standing') {
      const push = wave;
      rig.lShoulder.rotation.x = -1.45;
      rig.rShoulder.rotation.x = -1.45;
      rig.lShoulder.rotation.z = 0.25;
      rig.rShoulder.rotation.z = -0.25;
      rig.lElbow.rotation.x = THREE.MathUtils.lerp(-1.55, -0.15, push);
      rig.rElbow.rotation.x = THREE.MathUtils.lerp(-1.55, -0.15, push);
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
      return rig.kettlebell.position.clone();
    }

    // Supine poses (Floor Press, Pullover, Glute Bridge, Dead Bug)
    rig.pelvis.position.set(0, 0.14, -0.15);
    rig.pelvis.rotation.x = -Math.PI / 2;
    rig.lHip.rotation.x = -0.95;
    rig.rHip.rotation.x = -0.95;
    rig.lKnee.rotation.x = 1.75;
    rig.rKnee.rotation.x = 1.75;

    if (variant === 'glute_bridge') {
      const lift = wave;
      rig.pelvis.position.y = 0.14 + lift * 0.22;
      rig.pelvis.rotation.x = -Math.PI / 2 + lift * 0.42;
      rig.lHip.rotation.x = -0.95 - lift * 0.55;
      rig.rHip.rotation.x = -0.95 - lift * 0.55;
      rig.lShoulder.rotation.x = -0.35;
      rig.rShoulder.rotation.x = -0.35;
      rig.root.updateMatrixWorld(true);
      rig.kettlebell.position.set(0, rig.pelvis.position.y + 0.14, -0.1);
      return rig.kettlebell.position.clone();
    }

    if (variant === 'pullover') {
      const arc = wave;
      const shoulderAng = THREE.MathUtils.lerp(-1.5, -2.85, arc);
      rig.lShoulder.rotation.x = shoulderAng;
      rig.rShoulder.rotation.x = shoulderAng;
      rig.lElbow.rotation.x = -0.22;
      rig.rElbow.rotation.x = -0.22;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
      return rig.kettlebell.position.clone();
    }

    if (variant === 'dead_bug') {
      const ext = wave;
      rig.lHip.rotation.x = THREE.MathUtils.lerp(-1.45, -0.25, ext);
      rig.lKnee.rotation.x = THREE.MathUtils.lerp(1.45, 0.1, ext);
      rig.rHip.rotation.x = -1.45;
      rig.rKnee.rotation.x = 1.45;
      rig.lShoulder.rotation.x = -1.55;
      rig.rShoulder.rotation.x = -1.55;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
      return rig.kettlebell.position.clone();
    }

    // Floor Press
    const press = wave;
    rig.rShoulder.rotation.x = THREE.MathUtils.lerp(-0.45, -1.55, press);
    rig.rElbow.rotation.x = THREE.MathUtils.lerp(-1.6, -0.06, press);
    rig.lShoulder.rotation.z = -0.45;
    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, 0.05, 0));
    return rig.kettlebell.position.clone();
  }

  if (arch === 'lunge_rdl') {
    const dep = wave;
    if (variant === 'single_leg_rdl') {
      rig.spineLine.visible = true;
      rig.pelvis.rotation.x = dep * 1.25;
      rig.pelvis.position.y = 0.92 - dep * 0.06;
      rig.rHip.rotation.x = -dep * 1.25;
      rig.rKnee.rotation.x = dep * 0.15;
      rig.lHip.rotation.x = 0.05;
      rig.lShoulder.rotation.x = -dep * 1.1;
      rig.rShoulder.rotation.x = -0.15;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.kettlebell.position.copy(worldHandL).add(new THREE.Vector3(0, -0.08, 0));
      return rig.kettlebell.position.clone();
    }

    if (variant === 'cossack') {
      rig.pelvis.position.set(dep * 0.24, 0.92 - dep * 0.38, 0);
      rig.pelvis.rotation.x = dep * 0.25;
      rig.rHip.rotation.x = -dep * 1.25;
      rig.rKnee.rotation.x = dep * 1.95;
      rig.lHip.rotation.z = -0.58 - dep * 0.35;
      rig.lShoulder.rotation.x = -0.65;
      rig.rShoulder.rotation.x = -0.65;
      rig.lElbow.rotation.x = -1.95;
      rig.rElbow.rotation.x = -1.95;
      rig.root.updateMatrixWorld(true);
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.rHandMount.getWorldPosition(worldHandR);
      rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
      rig.kettlebell.position.y -= 0.05;
      return rig.kettlebell.position.clone();
    }

    // Tactical / Overhead Lunge
    rig.pelvis.position.y = 0.92 - dep * 0.32;
    rig.rHip.rotation.x = -dep * 1.35;
    rig.rKnee.rotation.x = dep * 1.55;
    rig.lHip.rotation.x = dep * 0.55;
    rig.lKnee.rotation.x = dep * 1.45;
    rig.rShoulder.rotation.x = -2.95;
    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.05, 0));
    return rig.kettlebell.position.clone();
  }

  if (arch === 'halo') {
    const theta = t * Math.PI * 2;
    const rx = Math.sin(theta) * 0.17;
    const rz = Math.cos(theta) * 0.18;
    const ry = 1.54 - (1 - Math.cos(theta)) * 0.06;
    rig.lShoulder.rotation.x = -1.75 + Math.cos(theta) * 0.35;
    rig.rShoulder.rotation.x = -1.75 + Math.cos(theta) * 0.35;
    rig.lElbow.rotation.x = -1.6;
    rig.rElbow.rotation.x = -1.6;
    rig.root.updateMatrixWorld(true);
    rig.kettlebell.position.set(rx, ry, rz);
    rig.kettlebell.rotation.set(Math.PI, theta, 0);
    return rig.kettlebell.position.clone();
  }

  // curl_ext_carry
  if (variant === 'triceps_ext') {
    const flex = wave;
    rig.lShoulder.rotation.x = -2.85;
    rig.rShoulder.rotation.x = -2.85;
    rig.lElbow.rotation.x = THREE.MathUtils.lerp(-0.15, -2.05, flex);
    rig.rElbow.rotation.x = THREE.MathUtils.lerp(-0.15, -2.05, flex);
    rig.root.updateMatrixWorld(true);
    rig.lHandMount.getWorldPosition(worldHandL);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
    return rig.kettlebell.position.clone();
  }

  if (variant === 'calf_raise') {
    const raise = wave;
    rig.pelvis.position.y = 0.92 + raise * 0.09;
    rig.lAnkle.rotation.x = raise * 0.48;
    rig.rAnkle.rotation.x = raise * 0.48;
    rig.rShoulder.rotation.z = 0.14;
    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0, -0.07, 0));
    return rig.kettlebell.position.clone();
  }

  if (variant === 'carry' || variant === 'rack_march') {
    const stride = Math.sin(t * Math.PI * 2);
    if (variant === 'rack_march') {
      const kneeUp = Math.max(0, stride);
      const kneeUpL = Math.max(0, -stride);
      rig.lHip.rotation.x = -kneeUpL * 1.45;
      rig.lKnee.rotation.x = kneeUpL * 1.55;
      rig.rHip.rotation.x = -kneeUp * 1.45;
      rig.rKnee.rotation.x = kneeUp * 1.55;
      rig.rShoulder.rotation.x = -0.5;
      rig.rElbow.rotation.x = -2.05;
    } else {
      rig.lHip.rotation.x = stride * 0.35;
      rig.rHip.rotation.x = -stride * 0.35;
      rig.lKnee.rotation.x = Math.max(0, -stride) * 0.35;
      rig.rKnee.rotation.x = Math.max(0, stride) * 0.35;
      rig.rShoulder.rotation.z = 0.14;
      rig.lShoulder.rotation.z = -0.14;
      rig.kettlebell2.visible = true;
    }
    rig.root.updateMatrixWorld(true);
    rig.rHandMount.getWorldPosition(worldHandR);
    rig.kettlebell.position.copy(worldHandR).add(new THREE.Vector3(0.02, -0.06, 0));
    if (rig.kettlebell2.visible) {
      rig.lHandMount.getWorldPosition(worldHandL);
      rig.kettlebell2.position.copy(worldHandL).add(new THREE.Vector3(-0.02, -0.06, 0));
    }
    return rig.kettlebell.position.clone();
  }

  // Default Horn Curl
  const curl = wave;
  rig.lShoulder.rotation.z = 0.12;
  rig.rShoulder.rotation.z = -0.12;
  rig.lElbow.rotation.x = THREE.MathUtils.lerp(-0.15, -2.05, curl);
  rig.rElbow.rotation.x = THREE.MathUtils.lerp(-0.15, -2.05, curl);
  rig.root.updateMatrixWorld(true);
  rig.lHandMount.getWorldPosition(worldHandL);
  rig.rHandMount.getWorldPosition(worldHandR);
  rig.kettlebell.position.lerpVectors(worldHandL, worldHandR, 0.5);
  rig.kettlebell.position.y -= 0.06;
  return rig.kettlebell.position.clone();
}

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
    ctrl.target.set(0, 0.8, 0);
    if (angle === 'side') cam.position.set(2.55, 1.0, 0.05);
    else if (angle === 'front') cam.position.set(0.05, 1.02, 2.55);
    else cam.position.set(2.05, 1.18, 2.05);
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
    camera.position.set(2.05, 1.18, 2.05);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.domElement.style.touchAction = 'none';
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0.8, 0);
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
          tall ? 'h-[380px] sm:h-[430px]' : compact ? 'h-[225px]' : 'h-[260px]'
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
