import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'C:/Users/yigit/.gemini/antigravity/scratch/kettlebell-anatomy-atlas';
const MUSCLES_REPO = path.join(ROOT, '.cache_upstream/muscles-3d');
const SKELETON_REPO = path.join(ROOT, '.cache_upstream/skeleton-3d');
const OUT_MODELS = path.join(ROOT, 'public/models');
const OUT_MANIFEST = path.join(ROOT, 'src/data/generatedAnatomyManifest.ts');

fs.mkdirSync(OUT_MODELS, { recursive: true });
fs.mkdirSync(path.dirname(OUT_MANIFEST), { recursive: true });

// 1. Copy real CT-derived GLBs
fs.copyFileSync(
  path.join(MUSCLES_REPO, 'public/models/muscles.glb'),
  path.join(OUT_MODELS, 'muscles.glb')
);
fs.copyFileSync(
  path.join(SKELETON_REPO, 'public/models/skeleton.glb'),
  path.join(OUT_MODELS, 'skeleton.glb')
);

// 2. Write Attribution preserving CC BY-SA 2.1 Japan
const attribution = `# 3D Anatomy Model Attribution

This application uses real CT-derived 3D human skeletal and muscular anatomical meshes from **BodyParts3D**, © The Database Center for Life Science (DBCLS), licensed under **CC Attribution-Share Alike 2.1 Japan**.

- **Original Dataset**: [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html), release 3.0 (20110915), polygon reduction 95%.
- **STL Mirror**: [Kevin-Mattheus-Moerman/BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D) (commit \`f0eeb6e\`).
- **Web GLB Curations**:
  - **177 Muscles & Tendons (\`muscles.glb\`)**: [organui/muscles-3d](https://github.com/organui/muscles-3d)
  - **242 Bones, Cartilages & Discs (\`skeleton.glb\`)**: [organui/skeleton-3d](https://github.com/organui/skeleton-3d)
- **Model License**: [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en).
- **Citation**: Mitsuhashi et al., "BodyParts3D: 3D structure database for anatomical concepts", *Nucleic Acids Research* 37 (2009), D782–D785. DOI: 10.1093/nar/gkn613.

Both \`muscles.glb\` and \`skeleton.glb\` are mathematically co-registered in Three.js studio coordinates (1.76 m Y-up standing stature, soles at y = 0.000 m) without sculpting or deforming the underlying BodyParts3D geometry.
`;
fs.writeFileSync(path.join(OUT_MODELS, 'ATTRIBUTION.md'), attribution, 'utf8');

// 3. Parse transforms from manifests
const muscleManifest = JSON.parse(
  fs.readFileSync(path.join(MUSCLES_REPO, 'public/models/manifest.json'), 'utf8')
);
const skeletonManifest = JSON.parse(
  fs.readFileSync(path.join(SKELETON_REPO, 'public/models/manifest.json'), 'utf8')
);

const mTf = muscleManifest.transform;
const sTf = skeletonManifest.transform;

// Unify both BodyParts3D millimeter spaces into 1.762 m Y-up studio meters with minY = 0.000
const TARGET_SCALE_MM_TO_M = 0.00107;
const refX = (mTf.sourceBoundsMm.min[0] + mTf.sourceBoundsMm.max[0]) * 0.5;
const refY = mTf.centerMm[1];
const refZ = Math.min(mTf.sourceBoundsMm.min[2], sTf.sourceBoundsMm.min[2]); // -6.62562 mm (sole)

function buildGroupTransform(tf) {
  const s = TARGET_SCALE_MM_TO_M / tf.scale;
  const px = (tf.centerMm[0] - refX) * TARGET_SCALE_MM_TO_M;
  const py = (tf.centerMm[2] - refZ) * TARGET_SCALE_MM_TO_M;
  const pz = -(tf.centerMm[1] - refY) * TARGET_SCALE_MM_TO_M;
  return {
    scale: Number(s.toFixed(8)),
    position: [Number(px.toFixed(8)), Number(py.toFixed(8)), Number(pz.toFixed(8))],
  };
}

const musclesTransform = buildGroupTransform(mTf);
const skeletonTransform = buildGroupTransform(sTf);

// 4. Parse GLB node bounding boxes directly from POSITION accessors
function readGlbBounds(glbPath, groupTransform) {
  const buf = fs.readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const map = new Map();
  for (const node of gltf.nodes) {
    if (node.mesh === undefined) continue;
    const prim = gltf.meshes[node.mesh].primitives[0];
    const acc = gltf.accessors[prim.attributes.POSITION];
    const s = groupTransform.scale;
    const [ox, oy, oz] = groupTransform.position;
    const min = [
      Number((acc.min[0] * s + ox).toFixed(4)),
      Number((acc.min[1] * s + oy).toFixed(4)),
      Number((acc.min[2] * s + oz).toFixed(4)),
    ];
    const max = [
      Number((acc.max[0] * s + ox).toFixed(4)),
      Number((acc.max[1] * s + oy).toFixed(4)),
      Number((acc.max[2] * s + oz).toFixed(4)),
    ];
    const center = [
      Number(((min[0] + max[0]) * 0.5).toFixed(4)),
      Number(((min[1] + max[1]) * 0.5).toFixed(4)),
      Number(((min[2] + max[2]) * 0.5).toFixed(4)),
    ];
    map.set(node.name, {
      fmaId: node.extras?.fma ?? null,
      min,
      max,
      center,
    });
  }
  return map;
}

const muscleBoundsMap = readGlbBounds(path.join(OUT_MODELS, 'muscles.glb'), musclesTransform);
const skeletonBoundsMap = readGlbBounds(path.join(OUT_MODELS, 'skeleton.glb'), skeletonTransform);

// 5. Parse upstream muscle descriptions & groups from muscles-3d/src/anatomy.ts
const musclesTs = fs.readFileSync(path.join(MUSCLES_REPO, 'src/anatomy.ts'), 'utf8').replace(/\r\n/g, '\n');
const muscleMetaList = [];
const mChunks = musclesTs.split(/\n  \{\n    id: '/).slice(1);
for (const chunk of mChunks) {
  const id = chunk.slice(0, chunk.indexOf("'"));
  const fmaMatch = chunk.match(/fma:\s*(?:'([^']+)'|null)/);
  const nameMatch = chunk.match(/name:\s*'([^']+)'/);
  const groupMatch = chunk.match(/group:\s*'([^']+)'/);
  const descMatch = chunk.match(/description:\s*(?:'([^']+)'|\n\s*'([^']+)')/);
  const partsMatch = chunk.match(/parts:\s*\[([\s\S]*?)\]/);
  if (id && nameMatch && groupMatch) {
    muscleMetaList.push({
      id,
      fmaId: fmaMatch && fmaMatch[1] ? fmaMatch[1] : null,
      name: nameMatch[1],
      group: groupMatch[1],
      description: (descMatch?.[1] || descMatch?.[2] || '').replace(/\s+/g, ' ').trim(),
      partsRaw: partsMatch ? partsMatch[1] : '',
    });
  }
}

if (muscleMetaList.length !== 177) {
  throw new Error(`Expected 177 muscle metadata records, parsed ${muscleMetaList.length}`);
}

// 6. Map ALL 177 muscle/tendon IDs -> 16 Functional Kettlebell Muscle Groups
const MUSCLE_GROUP_OVERRIDES = {
  // Glutes
  'gluteus-maximus': 'glutes',
  'gluteus-medius': 'glutes',
  'gluteus-minimus': 'glutes',
  'piriformis': 'glutes',
  'gemellus-superior': 'glutes',
  'gemellus-inferior': 'glutes',
  'obturator-internus': 'glutes',
  'obturator-externus': 'glutes',
  'quadratus-femoris': 'glutes',

  // Hamstrings
  'biceps-femoris': 'hamstrings',
  'semitendinosus': 'hamstrings',
  'semimembranosus': 'hamstrings',

  // Quadriceps
  'rectus-femoris': 'quadriceps',
  'vastus-lateralis': 'quadriceps',
  'vastus-medialis': 'quadriceps',
  'vastus-intermedius': 'quadriceps',
  'sartorius': 'quadriceps',

  // Adductors
  'pectineus': 'adductors',
  'adductor-longus': 'adductors',
  'adductor-brevis': 'adductors',
  'adductor-magnus': 'adductors',
  'adductor-minimus': 'adductors',
  'gracilis': 'adductors',

  // Hip Flexors
  'iliacus': 'hip_flexors',
  'psoas-major': 'hip_flexors',
  'tensor-fasciae-latae': 'hip_flexors',

  // Calves & Shins & Foot
  'gastrocnemius': 'calves_shins',
  'soleus': 'calves_shins',
  'plantaris': 'calves_shins',
  'calcaneal-tendon': 'calves_shins',
  'popliteus': 'calves_shins',
  'tibialis-anterior': 'calves_shins',
  'tibialis-posterior': 'calves_shins',
  'extensor-hallucis-longus': 'calves_shins',
  'extensor-digitorum-longus': 'calves_shins',
  'fibularis-tertius': 'calves_shins',
  'fibularis-longus': 'calves_shins',
  'fibularis-brevis': 'calves_shins',
  'flexor-digitorum-longus': 'calves_shins',
  'flexor-hallucis-longus': 'calves_shins',

  // Erector Spinae & Deep Spine
  'iliocostalis': 'erector_spinae',
  'longissimus': 'erector_spinae',
  'spinalis': 'erector_spinae',
  'semispinalis': 'erector_spinae',
  'multifidus': 'erector_spinae',
  'rotatores': 'erector_spinae',
  'interspinales': 'erector_spinae',
  'intertransversarii': 'erector_spinae',
  'levatores-costarum': 'erector_spinae',
  'quadratus-lumborum': 'erector_spinae',
  'serratus-posterior-superior': 'erector_spinae',
  'serratus-posterior-inferior': 'erector_spinae',

  // Abs & Deep Core & Diaphragm & Pelvic Floor
  'rectus-abdominis': 'abs_core',
  'pyramidalis': 'abs_core',
  'linea-alba': 'abs_core',
  'transversus-abdominis': 'abs_core',
  'diaphragm': 'abs_core',
  'pubococcygeus': 'abs_core',
  'puborectalis': 'abs_core',
  'iliococcygeus': 'abs_core',
  'coccygeus': 'abs_core',
  'external-anal-sphincter': 'abs_core',
  'external-intercostals': 'abs_core',
  'internal-intercostals': 'abs_core',
  'innermost-intercostals': 'abs_core',
  'transversus-thoracis': 'abs_core',

  // Obliques
  'external-oblique': 'obliques',
  'internal-oblique': 'obliques',

  // Lats
  'latissimus-dorsi': 'lats',
  'teres-major': 'lats',

  // Upper Back & Traps & Posterior Neck
  'trapezius': 'upper_back_traps',
  'levator-scapulae': 'upper_back_traps',
  'rhomboid-major': 'upper_back_traps',
  'rhomboid-minor': 'upper_back_traps',
  'splenius-capitis': 'upper_back_traps',
  'splenius-cervicis': 'upper_back_traps',
  'rectus-capitis-posterior-major': 'upper_back_traps',
  'rectus-capitis-posterior-minor': 'upper_back_traps',
  'obliquus-capitis-superior': 'upper_back_traps',
  'obliquus-capitis-inferior': 'upper_back_traps',

  // Deltoids
  'deltoid': 'deltoids',

  // Rotator Cuff & Serratus
  'supraspinatus': 'rotator_cuff_serratus',
  'infraspinatus': 'rotator_cuff_serratus',
  'teres-minor': 'rotator_cuff_serratus',
  'subscapularis': 'rotator_cuff_serratus',
  'serratus-anterior': 'rotator_cuff_serratus',
  'pectoralis-minor': 'rotator_cuff_serratus',

  // Chest
  'pectoralis-major': 'chest',
  'subclavius': 'chest',

  // Biceps & Triceps
  'biceps-brachii': 'biceps_triceps',
  'brachialis': 'biceps_triceps',
  'coracobrachialis': 'biceps_triceps',
  'triceps-brachii': 'biceps_triceps',
  'anconeus': 'biceps_triceps',
};

function resolveMuscleGroup(m) {
  if (MUSCLE_GROUP_OVERRIDES[m.id]) return MUSCLE_GROUP_OVERRIDES[m.id];
  if (m.group === 'Foot') return 'calves_shins';
  if (['Forearm', 'Hand', 'Neck', 'Chewing', 'Face and scalp'].includes(m.group)) {
    return 'forearms_grip';
  }
  throw new Error(`Unmapped muscle structure: ${m.id} (${m.group})`);
}

const DEEP_MUSCLE_IDS = new Set([
  'gluteus-medius', 'gluteus-minimus', 'piriformis', 'gemellus-superior', 'gemellus-inferior',
  'obturator-internus', 'obturator-externus', 'quadratus-femoris',
  'vastus-intermedius', 'adductor-brevis', 'adductor-magnus', 'adductor-minimus', 'pectineus',
  'iliacus', 'psoas-major', 'soleus', 'plantaris', 'popliteus', 'tibialis-posterior',
  'flexor-digitorum-longus', 'flexor-hallucis-longus',
  'iliocostalis', 'longissimus', 'spinalis', 'semispinalis', 'multifidus', 'rotatores',
  'interspinales', 'intertransversarii', 'levatores-costarum', 'quadratus-lumborum',
  'serratus-posterior-superior', 'serratus-posterior-inferior',
  'transversus-abdominis', 'internal-oblique', 'diaphragm',
  'pubococcygeus', 'puborectalis', 'iliococcygeus', 'coccygeus', 'external-anal-sphincter',
  'internal-intercostals', 'innermost-intercostals', 'transversus-thoracis',
  'rhomboid-major', 'rhomboid-minor', 'levator-scapulae',
  'splenius-capitis', 'splenius-cervicis', 'rectus-capitis-posterior-major', 'rectus-capitis-posterior-minor',
  'obliquus-capitis-superior', 'obliquus-capitis-inferior',
  'supraspinatus', 'infraspinatus', 'teres-minor', 'subscapularis', 'pectoralis-minor', 'subclavius',
  'brachialis', 'coracobrachialis', 'supinator', 'pronator-quadratus',
  'flexor-digitorum-profundus', 'flexor-pollicis-longus',
  'medial-pterygoid', 'lateral-pterygoid',
  'scalenus-anterior', 'scalenus-medius', 'scalenus-posterior',
  'longus-colli', 'longus-capitis', 'rectus-capitis-anterior', 'rectus-capitis-lateralis',
  'mylohyoid', 'geniohyoid', 'sternothyroid', 'thyrohyoid',
]);

const TENDON_IDS = new Set([
  'calcaneal-tendon',
  'epicranial-aponeurosis',
  'linea-alba',
]);

const TURKISH_MUSCLE_NAMES = {
  'gluteus-maximus': 'Büyük Kalça Kası (Gluteus Maksimus)',
  'gluteus-medius': 'Orta Kalça Kası (Gluteus Medius)',
  'gluteus-minimus': 'Küçük Kalça Kası (Gluteus Minimus)',
  'piriformis': 'Armutsu Kalça Dış Rotatoru (Piriformis)',
  'gemellus-superior': 'Üst İkiz Kalça Kası',
  'gemellus-inferior': 'Alt İkiz Kalça Kası',
  'obturator-internus': 'İç Obturator Kalça Kası',
  'obturator-externus': 'Dış Obturator Kalça Kası',
  'quadratus-femoris': 'Dörtgen Kalça Kası',
  'biceps-femoris': 'İki Başlı Arka Uyluk (Biceps Femoris)',
  'semitendinosus': 'Yarı Tendonlu Arka Bacak',
  'semimembranosus': 'Yarı Zarsı Arka Bacak',
  'rectus-femoris': 'Düz Uyluk Kası (Rectus Femoris)',
  'vastus-lateralis': 'Dış Geniş Uyluk Kası (Vastus Lateralis)',
  'vastus-medialis': 'İç Damla Uyluk Kası (VMO / Vastus Medialis)',
  'vastus-intermedius': 'Derin Orta Uyluk Kası',
  'sartorius': 'Terzi Kası (Sartorius)',
  'pectineus': 'Tarak Kası (Pektineus)',
  'adductor-longus': 'Uzun İç Uyluk Yaklaştırıcısı',
  'adductor-brevis': 'Kısa İç Uyluk Yaklaştırıcısı',
  'adductor-magnus': 'Büyük İç Uyluk Kası (Adductor Magnus)',
  'adductor-minimus': 'Küçük İç Uyluk Kası',
  'gracilis': 'İnce İç Uyluk Kası (Gracilis)',
  'iliacus': 'İlyak Kalça Fleksörü',
  'psoas-major': 'Büyük Psoas Kası (Bel-Kalça Bağlantısı)',
  'tensor-fasciae-latae': 'Yan Kalça Gergi Kası (TFL)',
  'gastrocnemius': 'İkiz Baldır Kası (Gastroknemius)',
  'soleus': 'Derin Baldır Kası (Soleus)',
  'plantaris': 'Plantar Baldır Kası',
  'calcaneal-tendon': 'Aşil Tendonu',
  'popliteus': 'Diz Arkası Kilitleme Kası (Popliteus)',
  'tibialis-anterior': 'Ön Kaval Kası (Tibialis Anterior)',
  'tibialis-posterior': 'Derin Arka Kaval Kası',
  'fibularis-longus': 'Uzun Dış Bacak Kası (Peroneus Longus)',
  'fibularis-brevis': 'Kısa Dış Bacak Kası',
  'fibularis-tertius': 'Üçüncü Fibular Kas',
  'iliocostalis': 'Dış Omurga Dikleştiricisi (İliokostalis)',
  'longissimus': 'Uzun Omurga Dikleştiricisi (Longissimus)',
  'spinalis': 'İç Omurga Dikleştiricisi (Spinalis)',
  'semispinalis': 'Yarı Dikensi Sırt-Boyun Kası',
  'multifidus': 'Derin Segmental Omurga Stabilizatörü (Multifidus)',
  'rotatores': 'Derin Omurga Döndürücüleri',
  'quadratus-lumborum': 'Bel Yan Denge Kası (Quadratus Lumborum)',
  'rectus-abdominis': 'Düz Karın Kası (Six-Pack / Rectus Abdominis)',
  'external-oblique': 'Dış Yan Karın Kası (External Oblique)',
  'internal-oblique': 'İç Yan Karın Kası (Internal Oblique)',
  'transversus-abdominis': 'Derin Korse Karın Kası (TVA)',
  'linea-alba': 'Karın Orta Çizgi Aponevrozu (Linea Alba)',
  'diaphragm': 'Diyafram (Solunum & Karın İçi Basınç Kası)',
  'latissimus-dorsi': 'Geniş Sırt / Kanat Kası (Latissimus Dorsi)',
  'teres-major': 'Büyük Yuvarlak Kol-Sırt Kası (Teres Major)',
  'trapezius': 'Trapez Kası (Üst, Orta, Alt Lifler)',
  'levator-scapulae': 'Kürek Kemiği Kaldırıcı Kas',
  'rhomboid-major': 'Büyük Eşkenar Sırt Kası (Rhomboid Major)',
  'rhomboid-minor': 'Küçük Eşkenar Sırt Kası',
  'deltoid': 'Üç Başlı Omuz Kası (Ön, Yan, Arka Deltoid)',
  'supraspinatus': 'Üst Diken Rotator Manşet Kası',
  'infraspinatus': 'Alt Diken Rotator Manşet Kası',
  'teres-minor': 'Küçük Yuvarlak Rotator Manşet Kası',
  'subscapularis': 'Kürek Altı Rotator Manşet Kası',
  'serratus-anterior': 'Ön Dişli Kürek Stabilizatörü (Serratus Anterior)',
  'pectoralis-minor': 'Küçük Göğüs Kası',
  'pectoralis-major': 'Büyük Göğüs Kası (Pectoralis Major)',
  'subclavius': 'Köprücük Altı Kası',
  'biceps-brachii': 'İki Başlı Ön Kol Kası (Biceps Brachii)',
  'brachialis': 'Derin Dirsek Bükücü (Brachialis)',
  'coracobrachialis': 'Korakobrakiyal Kol Kası',
  'triceps-brachii': 'Üç Başlı Arka Kol Kası (Triceps Brachii)',
  'anconeus': 'Dirsek Stabilizatör Kası (Anconeus)',
  'brachioradialis': 'Ön Kol Kavrama ve Çekiç Kası (Brachioradialis)',
  'sternocleidomastoid': 'Boyun Yan Stabilizatörü (SCM)',
  'masseter': 'Çiğneme & Diş Sıkma Kası (Masseter)',
  'temporalis': 'Şakak Kası',
};

function toTurkishMuscleName(m) {
  if (TURKISH_MUSCLE_NAMES[m.id]) return TURKISH_MUSCLE_NAMES[m.id];
  return `${m.name} Kası`;
}

// 7. Parse skeleton-3d structures using manifest + node map
const skelTs = fs.readFileSync(path.join(SKELETON_REPO, 'src/anatomy.ts'), 'utf8');
const skelMap = new Map();
for (const entry of skeletonManifest.structures) {
  skelMap.set(entry.id, entry);
}

function resolveBoneTurkishAndTissue(id, sourceName) {
  const lower = id.toLowerCase();
  let tissue = 'bone';
  if (lower.includes('cartilage') || lower.includes('costal')) tissue = 'cartilage';
  if (lower.includes('disc') || lower.includes('intervertebral')) tissue = 'disc';

  let side = 'midline';
  if (lower.startsWith('right-') || lower.includes('-right')) side = 'right';
  else if (lower.startsWith('left-') || lower.includes('-left')) side = 'left';

  let tr = sourceName.charAt(0).toUpperCase() + sourceName.slice(1);
  if (lower.includes('femur')) tr = side === 'right' ? 'Sağ Uyluk Kemiği (Femur)' : 'Sol Uyluk Kemiği (Femur)';
  else if (lower.includes('tibia')) tr = side === 'right' ? 'Sağ Kaval Kemiği (Tibia)' : 'Sol Kaval Kemiği (Tibia)';
  else if (lower.includes('fibula')) tr = side === 'right' ? 'Sağ Kamış Kemiği (Fibula)' : 'Sol Kamış Kemiği (Fibula)';
  else if (lower.includes('humerus')) tr = side === 'right' ? 'Sağ Pazu Kemiği (Humerus)' : 'Sol Pazu Kemiği (Humerus)';
  else if (lower.includes('radius')) tr = side === 'right' ? 'Sağ Ön Kol Dış Kemiği (Radius)' : 'Sol Ön Kol Dış Kemiği (Radius)';
  else if (lower.includes('ulna')) tr = side === 'right' ? 'Sağ Ön Kol İç Kemiği (Ulna)' : 'Sol Ön Kol İç Kemiği (Ulna)';
  else if (lower.includes('clavicle')) tr = side === 'right' ? 'Sağ Köprücük Kemiği (Klavikula)' : 'Sol Köprücük Kemiği (Klavikula)';
  else if (lower.includes('scapula')) tr = side === 'right' ? 'Sağ Kürek Kemiği (Skapula)' : 'Sol Kürek Kemiği (Skapula)';
  else if (lower.includes('hip-bone') || lower.includes('pelvis')) tr = side === 'right' ? 'Sağ Kalça Kemiği (Pelvis)' : 'Sol Kalça Kemiği (Pelvis)';
  else if (lower.includes('sacrum')) tr = 'Kuyruk Sokumu Kemiği (Sakrum)';
  else if (lower.includes('sternum') || lower.includes('manubrium') || lower.includes('xiphoid')) tr = 'Göğüs Kemiği (Sternum)';
  else if (lower.includes('patella')) tr = side === 'right' ? 'Sağ Diz Kapağı (Patella)' : 'Sol Diz Kapağı (Patella)';
  else if (lower.includes('calcaneus')) tr = side === 'right' ? 'Sağ Topuk Kemiği (Kalkaneus)' : 'Sol Topuk Kemiği (Kalkaneus)';
  else if (lower.includes('rib')) tr = `Kaburga Kemiği (${sourceName})`;
  else if (lower.includes('vertebra')) tr = `Omur (${sourceName})`;
  else if (lower.includes('disc')) tr = `Omurlar Arası Disk (${sourceName})`;
  else if (lower.includes('frontal') || lower.includes('parietal') || lower.includes('mandible')) tr = `Kafatası / Çene (${sourceName})`;

  return { tissue, side, turkishName: tr };
}

const structures = [];

for (const m of muscleMetaList) {
  const b = muscleBoundsMap.get(m.id);
  if (!b) throw new Error(`Missing mesh in muscles.glb for ${m.id}`);
  const groupId = resolveMuscleGroup(m);
  const tissue = TENDON_IDS.has(m.id) ? 'tendon' : 'muscle';
  const layerDepth = DEEP_MUSCLE_IDS.has(m.id) ? 'deep' : 'superficial';
  const side = m.partsRaw.includes('right') && m.partsRaw.includes('left') ? 'bilateral' : 'midline';
  structures.push({
    id: m.id,
    meshName: m.id,
    fmaId: m.fmaId || b.fmaId,
    englishName: m.name,
    latinName: `Musculus ${m.name.toLowerCase()}`,
    turkishName: toTurkishMuscleName(m),
    tissue,
    upstreamGroup: m.group,
    layerDepth,
    groupId,
    side,
    worldCenter: b.center,
    worldBounds: { min: b.min, max: b.max },
    descriptionEn: m.description,
  });
}

for (const [id, b] of skeletonBoundsMap.entries()) {
  const meta = skelMap.get(id);
  const sourceName = meta?.sourceName || id.replace(/-/g, ' ');
  const { tissue, side, turkishName } = resolveBoneTurkishAndTissue(id, sourceName);
  structures.push({
    id: `skel_${id}`,
    meshName: id,
    fmaId: meta?.fma || b.fmaId,
    englishName: sourceName,
    latinName: sourceName,
    turkishName,
    tissue,
    upstreamGroup: 'Skeleton',
    layerDepth: 'deep',
    groupId: null,
    side,
    worldCenter: b.center,
    worldBounds: { min: b.min, max: b.max },
    descriptionEn: 'BodyParts3D osteological bone/cartilage mesh.',
  });
}

// 8. Compute global bounds check
let minY = Infinity;
let maxY = -Infinity;
for (const s of structures) {
  if (s.worldBounds.min[1] < minY) minY = s.worldBounds.min[1];
  if (s.worldBounds.max[1] > maxY) maxY = s.worldBounds.max[1];
}

// Verify landmark alignment between muscles & bones
const glute = structures.find((s) => s.meshName === 'gluteus-maximus');
const pelvis = structures.find((s) => s.meshName === 'right-hip-bone' || s.meshName === 'left-hip-bone');
const achilles = structures.find((s) => s.meshName === 'calcaneal-tendon');
const calcaneus = structures.find((s) => s.meshName === 'right-calcaneus' || s.meshName === 'left-calcaneus');

const outputTs = `// AUTO-GENERATED BY tools/prepareAnatomyAssets.mjs — DO NOT EDIT MANUALLY
import { AnatomyStructureRecord, ModelTransformMeta } from '../types/atlas';

export const MODEL_TRANSFORMS: {
  muscles: ModelTransformMeta;
  skeleton: ModelTransformMeta;
  statureMeters: number;
} = ${JSON.stringify(
  {
    muscles: musclesTransform,
    skeleton: skeletonTransform,
    statureMeters: Number((maxY - minY).toFixed(4)),
  },
  null,
  2
)};

export const ANATOMY_STRUCTURES: AnatomyStructureRecord[] = ${JSON.stringify(structures, null, 2)};
`;

fs.writeFileSync(OUT_MANIFEST, outputTs, 'utf8');

const muscleCount = structures.filter((s) => s.groupId !== null).length;
const boneCount = structures.filter((s) => s.groupId === null).length;
console.log(`✅ Co-registered ${muscleCount} muscles/tendons + ${boneCount} bones/cartilages/discs = ${structures.length} real 3D structures`);
console.log(`📏 Studio stature: minY=${minY.toFixed(4)}m, maxY=${maxY.toFixed(4)}m (height=${(maxY - minY).toFixed(4)}m)`);
if (glute && pelvis) {
  console.log(`🦴 Pelvis Y=${pelvis.worldCenter[1]}m ↔ Gluteus Maximus Y=${glute.worldCenter[1]}m`);
}
if (achilles && calcaneus) {
  console.log(`🦶 Calcaneus Y=${calcaneus.worldCenter[1]}m ↔ Achilles Tendon minY=${achilles.worldBounds.min[1]}m`);
}
