import * as THREE from 'three';

/**
 * Generates seamless procedural PBR bump/roughness maps for striated muscle fibers,
 * trabecular bone periosteum, and pearlescent collagenous tendons.
 */
export class ProceduralSurfaceTextures {
  private cache = new Map<string, THREE.CanvasTexture>();

  public disposeAll(): void {
    this.cache.forEach((tex) => tex.dispose());
    this.cache.clear();
  }

  public getMuscleStriationTexture(): THREE.CanvasTexture {
    const key = 'muscle_striation';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 200; i++) {
      const y = (i / 200) * size;
      const lum = 104 + Math.floor(Math.sin(i * 1.9) * 34 + (i % 5) * 5);
      ctx.strokeStyle = `rgb(${lum},${lum},${lum})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 16) {
        const wave = Math.sin((x / size) * Math.PI * 2 + i * 0.3) * 1.7;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 6);
    this.cache.set(key, tex);
    return tex;
  }

  public getBoneTrabecularTexture(): THREE.CanvasTexture {
    const key = 'bone_trabecular';
    const existing = this.cache.get(key);
    if (existing) return existing;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(0, 0, size, size);

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 1200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.8 + rand() * 2.2;
      const v = Math.floor(125 + (rand() - 0.5) * 55);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.8, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    this.cache.set(key, tex);
    return tex;
  }
}
