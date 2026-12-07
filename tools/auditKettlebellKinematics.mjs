import { build } from 'esbuild';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';

const rootDir = path.resolve(import.meta.dirname, '..');
const scratchOut = path.join(rootDir, 'node_modules', '.cache', 'audit_kb_bundle.mjs');
fs.mkdirSync(path.dirname(scratchOut), { recursive: true });

await build({
  stdin: {
    contents: `
      export * from './src/scene/kettlebellKinematics.ts';
      export { KETTLEBELL_EXERCISES } from './src/data/kettlebellExercises.ts';
    `,
    resolveDir: rootDir,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  external: ['three'],
  outfile: scratchOut,
});

const mod = await import(pathToFileURL(scratchOut).href);
const {
  KETTLEBELL_EXERCISES,
  KB_BELL_RADIUS,
  buildAthleteRig,
  applyExercisePose,
  computeAthleteColliders,
} = mod;

const scene = new THREE.Scene();
const rig = buildAthleteRig(scene);

const v = new THREE.Vector3();
const v2 = new THREE.Vector3();
const wp = (obj) => {
  obj.getWorldPosition(v);
  return { x: v.x, y: v.y, z: v.z };
};

let totalFrames = 0;
const failures = [];
let haloMinSkullDist = Infinity;

for (const ex of KETTLEBELL_EXERCISES) {
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    totalFrames++;
    applyExercisePose(rig, ex, t);
    const colliders = computeAthleteColliders(rig);

    const joints = {
      pelvis: wp(rig.pelvis),
      chest: wp(rig.chest),
      head: wp(rig.head),
      lShoulder: wp(rig.lShoulder),
      rShoulder: wp(rig.rShoulder),
      lElbow: wp(rig.lElbow),
      rElbow: wp(rig.rElbow),
      lHand: wp(rig.lHandMount),
      rHand: wp(rig.rHandMount),
      lHip: wp(rig.lHip),
      rHip: wp(rig.rHip),
      lKnee: wp(rig.lKnee),
      rKnee: wp(rig.rKnee),
      lAnkle: wp(rig.lAnkle),
      rAnkle: wp(rig.rAnkle),
      lSole: wp(rig.lFootSole),
      rSole: wp(rig.rFootSole),
    };

    for (const [name, p] of Object.entries(joints)) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) {
        failures.push(`${ex.id} @t=${t.toFixed(3)}: NaN in ${name}`);
        continue;
      }
      if (name === 'lSole' || name === 'rSole') {
        if (p.y < -0.008) {
          failures.push(`${ex.id} @t=${t.toFixed(3)}: ${name}.y=${p.y.toFixed(4)} sunk below floor`);
        }
      } else if (p.y < -0.004) {
        failures.push(`${ex.id} @t=${t.toFixed(3)}: ${name}.y=${p.y.toFixed(4)} penetrated floor`);
      }
    }

    const supports = [
      joints.lSole.y,
      joints.rSole.y,
      joints.lAnkle.y,
      joints.rAnkle.y,
      joints.lKnee.y,
      joints.rKnee.y,
      joints.pelvis.y,
      (joints.lShoulder.y + joints.rShoulder.y) * 0.5,
      joints.lHand.y,
      joints.rHand.y,
    ];
    const minSupportY = Math.min(...supports);
    if (minSupportY > 0.125) {
      failures.push(`${ex.id} @t=${t.toFixed(3)}: hovering (minSupportY=${minSupportY.toFixed(4)})`);
    }

    const bells = [{ name: 'bell1', pos: rig.kettlebell.getWorldPosition(v).clone() }];
    if (rig.kettlebell2.visible) {
      bells.push({ name: 'bell2', pos: rig.kettlebell2.getWorldPosition(v2).clone() });
    }

    for (const b of bells) {
      if (b.pos.y < 0.098) {
        failures.push(`${ex.id} @t=${t.toFixed(3)}: ${b.name}.y=${b.pos.y.toFixed(4)} clipped floor`);
      }
      for (const col of colliders) {
        const d = b.pos.distanceTo(col.center);
        if (d < col.radius + KB_BELL_RADIUS - 0.004) {
          failures.push(
            `${ex.id} @t=${t.toFixed(3)}: ${b.name} clipped ${col.name} (dist=${d.toFixed(4)} < ${(col.radius + KB_BELL_RADIUS).toFixed(4)})`
          );
        }
        if (ex.id === 'kb_halo' && col.name === 'skull' && b.name === 'bell1') {
          haloMinSkullDist = Math.min(haloMinSkullDist, d);
        }
      }
    }
  }
}

if (!(haloMinSkullDist > 0.21)) {
  failures.push(`kb_halo min skull center-to-center dist=${haloMinSkullDist.toFixed(4)} <= 0.21`);
}

console.log(
  `Audited ${KETTLEBELL_EXERCISES.length} Kettlebell exercises across ${totalFrames} frames. Halo min skull dist=${haloMinSkullDist.toFixed(3)}m`
);
if (failures.length > 0) {
  console.error(`FAILURES (${failures.length}):`);
  for (const f of failures.slice(0, 40)) console.error('  FAIL:', f);
  process.exit(1);
} else {
  console.log(`ALL ${totalFrames} FRAMES PASSED KETTLEBELL GROUNDED IK & COLLISION AUDIT!`);
}
