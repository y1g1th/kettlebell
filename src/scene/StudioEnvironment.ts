import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface StudioRigResources {
  pedestalGroup: THREE.Group;
  forceRingMat: THREE.MeshBasicMaterial;
  envTexture: THREE.Texture;
  dispose: () => void;
}

/**
 * Sets up a sleek obsidian athletic-anatomy studio with PMREM RoomEnvironment IBL,
 * 2048x2048 soft shadows, dual Cyan + Molten Ember rim lighting, and a calibrated
 * force-plate pedestal whose top face rests strictly at y = 0.000m.
 */
export function setupStudioEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): StudioRigResources {
  scene.background = new THREE.Color('#050811');
  scene.fog = new THREE.FogExp2('#050811', 0.115);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.62;
  roomEnv.dispose();
  pmrem.dispose();

  // 1. Hemisphere Fill
  const hemiLight = new THREE.HemisphereLight('#cbd5e1', '#0f172a', 0.78);
  hemiLight.position.set(0, 3.2, 0);
  scene.add(hemiLight);

  // 2. Primary Key Light
  const keyLight = new THREE.DirectionalLight('#fff5eb', 2.4);
  keyLight.position.set(1.9, 2.9, 2.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.4;
  keyLight.shadow.camera.far = 8.0;
  keyLight.shadow.camera.left = -1.0;
  keyLight.shadow.camera.right = 1.0;
  keyLight.shadow.camera.top = 2.2;
  keyLight.shadow.camera.bottom = -0.3;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.014;
  scene.add(keyLight);

  // 3. Warm Front-Left Fill
  const fillLight = new THREE.DirectionalLight('#fed7aa', 0.85);
  fillLight.position.set(-2.2, 1.5, 1.7);
  scene.add(fillLight);

  // 4. Dual Rim Lights (Cyan Biomechanical + Molten Ember)
  const cyanRim = new THREE.SpotLight('#38bdf8', 3.4, 8.5, Math.PI * 0.34, 0.65, 1.2);
  cyanRim.position.set(-1.4, 2.4, -2.2);
  cyanRim.target.position.set(0, 1.0, 0);
  scene.add(cyanRim);
  scene.add(cyanRim.target);

  const emberRim = new THREE.SpotLight('#f97316', 2.8, 8.5, Math.PI * 0.34, 0.7, 1.2);
  emberRim.position.set(1.5, 1.9, -2.0);
  emberRim.target.position.set(0, 0.9, 0);
  scene.add(emberRim);
  scene.add(emberRim.target);

  // 5. Calibrated Force-Plate Pedestal (top at y = 0.000m)
  const pedestalGroup = new THREE.Group();
  pedestalGroup.name = 'studio_pedestal';

  const platformGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.052, 64);
  const platformMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0f172a'),
    roughness: 0.25,
    metalness: 0.8,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
  });
  const platformMesh = new THREE.Mesh(platformGeo, platformMat);
  platformMesh.position.set(0, -0.026, 0);
  platformMesh.receiveShadow = true;
  pedestalGroup.add(platformMesh);

  const forceRingGeo = new THREE.RingGeometry(0.505, 0.528, 64);
  const forceRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f97316'),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  });
  const forceRing = new THREE.Mesh(forceRingGeo, forceRingMat);
  forceRing.rotation.x = -Math.PI / 2;
  forceRing.position.set(0, 0.0008, 0);
  pedestalGroup.add(forceRing);

  const floorGeo = new THREE.CircleGeometry(7.0, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#050914'),
    roughness: 0.88,
    metalness: 0.16,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, -0.052, 0);
  floorMesh.receiveShadow = true;
  pedestalGroup.add(floorMesh);

  const gridHelper = new THREE.PolarGridHelper(2.6, 12, 5, 64, '#1e293b', '#0f172a');
  gridHelper.position.set(0, -0.051, 0);
  pedestalGroup.add(gridHelper);

  scene.add(pedestalGroup);

  return {
    pedestalGroup,
    forceRingMat,
    envTexture: envRT.texture,
    dispose: () => {
      envRT.dispose();
      platformGeo.dispose();
      platformMat.dispose();
      forceRingGeo.dispose();
      forceRingMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
    },
  };
}
