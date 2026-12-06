import { BodyZone, MuscleGroupId, MuscleGroupRecord } from '../types/atlas';

export const BODY_ZONE_TABS: Array<{ id: BodyZone; label: string }> = [
  { id: 'all', label: 'Tümü (16)' },
  { id: 'posterior_chain', label: 'Arka Zincir' },
  { id: 'lower_body', label: 'Alt Gövde' },
  { id: 'upper_push', label: 'Üst İtiş & Omuz' },
  { id: 'back_grip', label: 'Sırt & Kavrama' },
  { id: 'core', label: 'Merkez / Core' },
];

export const MUSCLE_GROUPS: MuscleGroupRecord[] = [
  {
    id: 'glutes',
    nameTr: 'Kalça Kasları (Gluteus & Derin Rotatorlar)',
    nameLat: 'Mm. glutei et rotatores profundi',
    zone: 'posterior_chain',
    zoneLabelTr: 'Arka Zincir',
    accentHex: '#ff4929',
    originTr: 'İlium dış yüzeyi, sakrum ve koksiksin arka yüzü, sakrotüberöz bağ',
    insertionTr: 'Femur gluteal tüberositası, iliotibial bant (ITB) ve trokanter major',
    actionsTr: [
      'Patlayıcı kalça ekstansiyonu (hip hinge kilitleme)',
      'Kalça dış rotasyonu ve tek ayak üzerinde pelvis stabilizasyonu',
      'Alt sırtı (lomber omurgayı) aşırı yükten koruma',
    ],
    kettlebellInsightTr:
      'Kettlebell Swing, Snatch ve Hip Thrust hareketleri kalça kaslarında %85–98 arası zirve EMG aktivasyonu yaratır. Ağırlığın vücut önündeki balistik momenti kalçayı saniyeler içinde güçlü kilitlemeye zorlar.',
    defaultCameraPreset: 'posterior',
  },
  {
    id: 'hamstrings',
    nameTr: 'Arka Uyluk (Hamstring Grubu)',
    nameLat: 'M. biceps femoris, semitendinosus, semimembranosus',
    zone: 'posterior_chain',
    zoneLabelTr: 'Arka Zincir',
    accentHex: '#f97316',
    originTr: 'İskiyum tüberositası (oturma kemiği) ve femur arka çizgisi',
    insertionTr: 'Fibula başı ve tibia üst iç/arka yüzeyi',
    actionsTr: [
      'Kalça ekstansiyonu ve diz fleksiyonu',
      'Swing iniş fazında (hinge) eksantrik frenleme ve elastik enerji depolama',
      'Ön çapraz bağ (ACL) koruyucu diz stabilizasyonu',
    ],
    kettlebellInsightTr:
      'Kettlebell Swing ve Tek Bacak RDL sırasında hamstringler hem gerilir hem de yüksek hızda kasılarak koşu hızı ve diz sağlığı için benzersiz eksantrik güç üretir.',
    defaultCameraPreset: 'posterior',
  },
  {
    id: 'erector_spinae',
    nameTr: 'Bel & Omurga Erektörleri (Sırt Dikleştiriciler)',
    nameLat: 'M. erector spinae, multifidus, quadratus lumborum',
    zone: 'posterior_chain',
    zoneLabelTr: 'Arka Zincir',
    accentHex: '#ef4444',
    originTr: 'Sakrum, iliak krest ve lomber/torasik spinöz çıkıntılar',
    insertionTr: 'Kaburga açıları, üst omurlar ve kafa tabanı (mastoid)',
    actionsTr: [
      'Omurgayı nötr ve dik tutma (anti-fleksiyon)',
      'Yanal eğilmeye karşı direnç (Quadratus Lumborum ile Suitcase Carry)',
      'Bel omurları arası segmental koruma',
    ],
    kettlebellInsightTr:
      'Kettlebell salınımında ağırlık öne fırlarken omurga erektörleri izometrik bir çelik kule gibi çalışarak bel fıtığına karşı doğal koruyucu kuvvet geliştirir.',
    defaultCameraPreset: 'posterior',
  },
  {
    id: 'quadriceps',
    nameTr: 'Ön Uyluk (Kuadriseps & Sartorius)',
    nameLat: 'M. quadriceps femoris et sartorius',
    zone: 'lower_body',
    zoneLabelTr: 'Alt Gövde',
    accentHex: '#fb7185',
    originTr: 'Anterior inferior iliak diken (Rectus Femoris) ve femur şaftı',
    insertionTr: 'Patella ve patellar tendon aracılığıyla tibia tüberositası',
    actionsTr: [
      'Diz ekstansiyonu (çömelmeden kalkış itişi)',
      'Goblet ve Front Rack squat derinliğinde diz kontrolü',
      'Kalça fleksiyonuna yardım (Rectus Femoris)',
    ],
    kettlebellInsightTr:
      'Goblet Squat ve Çift Kettlebell Front Squat, ağırlığı vücut merkezinin önünde tutarak gövdeyi dikleştirir ve kuadriseps (özellikle VMO) liflerini bele yük bindirmeden maksimum derinlikte çalıştırır.',
    defaultCameraPreset: 'lower_front',
  },
  {
    id: 'adductors',
    nameTr: 'İç Uyluk (Addüktör Kompleksi)',
    nameLat: 'Mm. adductores, pectineus, gracilis',
    zone: 'lower_body',
    zoneLabelTr: 'Alt Gövde',
    accentHex: '#f43f5e',
    originTr: 'Pubis kemiği ve iskium alt kolu',
    insertionTr: 'Femur arka linea aspera ve tibia iç üst yüzeyi',
    actionsTr: [
      'Uyluğu içe çekme (addüksiyon) ve derin squat çıkışında kalça ekstansiyonu',
      'Cossack Squat ve tek bacak duruşlarında pelvis merkezleme',
    ],
    kettlebellInsightTr:
      'Adductor Magnus derin squatta ve Swing kilitlemesinde kalçaya güçlü destek verir. Cossack Squat bu bölgeyi hem güçlendirir hem de kalça mobilitesini açar.',
    defaultCameraPreset: 'lower_front',
  },
  {
    id: 'calves_shins',
    nameTr: 'Baldır, Aşil & Ayak Bileği Stabilizatörleri',
    nameLat: 'Mm. triceps surae, tibialis anterior et fibulares',
    zone: 'lower_body',
    zoneLabelTr: 'Alt Gövde',
    accentHex: '#fb923c',
    originTr: 'Femur kondilleri, tibia ve fibula gövdesi',
    insertionTr: 'Aşil tendonu ile kalkaneus (topuk) ve ayak tabanı kemikleri',
    actionsTr: [
      'Ayak bileği plantar fleksiyonu ve dorsifleksiyon kontrolü',
      'Yerden güç aktarımı (ground reaction force) ve dengeleme',
    ],
    kettlebellInsightTr:
      'Çıplak ayakla veya düz tabanla yapılan Swing, Snatch ve Tek Bacak Calf Raise hareketleri ayak arkını ve Aşil tendonunu yay gibi güçlendirir.',
    defaultCameraPreset: 'lower_back',
  },
  {
    id: 'hip_flexors',
    nameTr: 'Kalça Fleksörleri (İliopsoas & TFL)',
    nameLat: 'M. iliopsoas et tensor fasciae latae',
    zone: 'lower_body',
    zoneLabelTr: 'Alt Gövde',
    accentHex: '#ec4899',
    originTr: 'T12–L5 omur gövdeleri, iliak fossa ve ön üst iliak diken (ASIS)',
    insertionTr: 'Femur trokanter minor ve iliotibial bant',
    actionsTr: [
      'Kalçayı hızla bükme (aktif negatif hip hinge)',
      'Lunge ve Turkish Get-Up geçişlerinde derin kalça stabilitesi',
    ],
    kettlebellInsightTr:
      'Kettlebell ağırlığı yüksekten inerken pasif düşmek yerine İliopsoas ile bacakları hızlı çekmek (overspeed eccentric) alt vücut patlayıcılığını artırır.',
    defaultCameraPreset: 'anterior',
  },
  {
    id: 'abs_core',
    nameTr: 'Ön Karın & Derin Kor (Diyafram / TVA)',
    nameLat: 'M. rectus abdominis, transversus abdominis, diaphragma',
    zone: 'core',
    zoneLabelTr: 'Merkez / Core',
    accentHex: '#06b6d4',
    originTr: 'Pubis simfizi, alt kaburgalar ve torakolomber fasya',
    insertionTr: 'Ksifoid çıkıntı, 5–7. kaburga kıkırdakları ve linea alba',
    actionsTr: [
      'Karın içi basınç (IAP / Bracing) oluşturarak omurgayı kilitleme',
      'Swing zirvesinde göğüs kafesini pelvise sabitleme (anti-ekstansiyon)',
    ],
    kettlebellInsightTr:
      'Kettlebell antrenmanında karın sadece mekikle değil; ağır Front Rack taşıma, Military Press ve Swing zirvesindeki sert nefes tıslaması (hardstyle bracing) ile çelikleşir.',
    defaultCameraPreset: 'anterior',
  },
  {
    id: 'obliques',
    nameTr: 'Yan Karın & Anti-Rotasyon (Oblikler)',
    nameLat: 'M. obliquus externus et internus abdominis',
    zone: 'core',
    zoneLabelTr: 'Merkez / Core',
    accentHex: '#14b8a6',
    originTr: 'Alt 8 kaburga dış yüzeyi ve iliak krest',
    insertionTr: 'Linea alba, pubis ve alt kaburgalar',
    actionsTr: [
      'Tek taraflı yüke karşı gövde rotasyonunu ve yan eğilmeyi engelleme',
      'Windmill ve Tek Kol Swing sırasında çapraz kuvvet transferi',
    ],
    kettlebellInsightTr:
      'Kettlebell ağırlık merkezi tek elde tutulduğu için Tek Kol Swing, Suitcase Carry ve Windmill hareketleri obliklerde klasik karın hareketlerinden katbekat yüksek anti-rotasyon aktivasyonu sağlar.',
    defaultCameraPreset: 'lateral_right',
  },
  {
    id: 'lats',
    nameTr: 'Kanat Kasları (Latissimus Dorsi & Teres Major)',
    nameLat: 'M. latissimus dorsi et teres major',
    zone: 'back_grip',
    zoneLabelTr: 'Sırt & Kavrama',
    accentHex: '#38bdf8',
    originTr: 'T7–L5 omurlar, sakrum, iliak krest ve skapula alt açısı',
    insertionTr: 'Humerus intertüberküler oluğu',
    actionsTr: [
      'Omuzları aşağı bastırıp ("koltuk altını sık") omurgayı stabilize etme',
      'Yatay çekiş (Gorilla/Bent-Over Row) ve Pullover kuvveti',
      'Swing ve Press sırasında ağırlığı vücuda yakın tutma',
    ],
    kettlebellInsightTr:
      'Latissimus dorsi, alt ve üst vücudu birbirine bağlayan köprüdür. Kettlebell Gorilla Row ile doğrudan büyür; Press ve Swing sırasında "koltuk altından portakal sıkma" tekniğiyle tüm gücü aktarır.',
    defaultCameraPreset: 'upper_back',
  },
  {
    id: 'upper_back_traps',
    nameTr: 'Üst Sırt, Trapez & Romboidler',
    nameLat: 'M. trapezius, rhomboidei, levator scapulae',
    zone: 'back_grip',
    zoneLabelTr: 'Sırt & Kavrama',
    accentHex: '#6366f1',
    originTr: 'Oksipital kemik, C7–T12 spinöz çıkıntılar ve ligamentum nuchae',
    insertionTr: 'Klavikula dış ucu, akromion ve skapula iç kenarı',
    actionsTr: [
      'Kürek kemiklerini geriye ve aşağı çekme (retraksiyon & depresyon)',
      'Ağır Farmer’s Carry ve Clean/High Pull çekişlerinde omuz kuşağını askıda tutma',
    ],
    kettlebellInsightTr:
      'Ağır Kettlebell taşıma (Farmer’s Walk) ve High Pull, üst-orta trapez ile romboidleri yüksek mekanik gerilim altında tutarak duruş bozukluğunu hızla düzeltir.',
    defaultCameraPreset: 'upper_back',
  },
  {
    id: 'deltoids',
    nameTr: 'Omuz Kasları (Ön, Yan & Arka Deltoid)',
    nameLat: 'M. deltoideus',
    zone: 'upper_push',
    zoneLabelTr: 'Üst İtiş & Omuz',
    accentHex: '#f59e0b',
    originTr: 'Klavikula dış 1/3, akromion ve skapula dikeni (spina scapulae)',
    insertionTr: 'Humerus deltoid tüberositası',
    actionsTr: [
      'Omuz fleksiyonu, abduksiyonu ve baş üstü itiş (Overhead Press)',
      'Turkish Get-Up ve Windmill boyunca kolu baş üstünde dikey kilitleme',
    ],
    kettlebellInsightTr:
      'Kettlebell’in ağırlık merkezi bileğin arkasında kaldığı için Strict Military Press ve Kettlebell Halo omuzun üç başını da doğal, eklem dostu bir rotada çalıştırır.',
    defaultCameraPreset: 'upper_front',
  },
  {
    id: 'rotator_cuff_serratus',
    nameTr: 'Rotator Manşet & Serratus Anterior',
    nameLat: 'Mm. supraspinatus, infraspinatus, teres minor, subscapularis, serratus anterior',
    zone: 'upper_push',
    zoneLabelTr: 'Üst İtiş & Omuz',
    accentHex: '#eab308',
    originTr: 'Skapula ön/arka çukurları ve üst 8–9 kaburga yan yüzeyi',
    insertionTr: 'Humerus büyük/küçük tüberkülleri ve skapula iç kenarı',
    actionsTr: [
      'Humerus başını omuz soketinde merkezleme ve sakatlığı önleme',
      'Baş üstü pozisyonda kürek kemiğini yukarı döndürme (Serratus)',
    ],
    kettlebellInsightTr:
      'Bottoms-Up Kettlebell Press ve Turkish Get-Up, ağırlığın dengesiz doğası gereği derin rotator manşeti mikro titreşimlerle otomatik ateşleyen dünyadaki en iyi omuz rehabilitasyon araçlarıdır.',
    defaultCameraPreset: 'upper_back',
  },
  {
    id: 'chest',
    nameTr: 'Göğüs Kasları (Pektoral Kompleks)',
    nameLat: 'M. pectoralis major et subclavius',
    zone: 'upper_push',
    zoneLabelTr: 'Üst İtiş & Omuz',
    accentHex: '#f43f5e',
    originTr: 'Klavikula iç yarısı, sternum ve ilk 6 kaburga kıkırdağı',
    insertionTr: 'Humerus büyük tüberkül kristası',
    actionsTr: [
      'Yatay kol yaklaştırma (Floor Press / Crush Press)',
      'Göğüs üst lifleriyle baş üstü itiş başlangıcına ve Rack sıkıştırmasına destek',
    ],
    kettlebellInsightTr:
      'Kettlebell Floor Press omuzu aşırı gerilmekten koruyarak göğsü ve tricepsi güvenle güçlendirir; Crush-Grip Goblet Press ise iki el arasındaki içe sıkma kuvvetiyle pektoral lifleri sürekli gerilimde tutar.',
    defaultCameraPreset: 'upper_front',
  },
  {
    id: 'biceps_triceps',
    nameTr: 'Üst Kol (Biceps, Brachialis & Triceps)',
    nameLat: 'M. biceps brachii, brachialis, triceps brachii',
    zone: 'upper_push',
    zoneLabelTr: 'Üst İtiş & Omuz',
    accentHex: '#a855f7',
    originTr: 'Skapula glenoid/korakoid çıkıntıları ve humerus gövdesi',
    insertionTr: 'Radius tüberositası, ulna ve olekranon çıkıntısı',
    actionsTr: [
      'Triceps ile baş üstü tam dirsek kilitleme (Snatch / Press / Floor Press)',
      'Biceps ve Brachialis ile Front Rack pozisyonunda ağırlığı taşıma ve Horn Curl',
    ],
    kettlebellInsightTr:
      'Her Military Press ve Turkish Get-Up sonunda dirseği tam kilitlemek tricepsi yoğun çalıştırır; Horn-Grip Curl ve Clean ise biceps ile derin brachialis kasını kalınlaştırır.',
    defaultCameraPreset: 'lateral_right',
  },
  {
    id: 'forearms_grip',
    nameTr: 'Ön Kol, Kavrama & Boyun Postür Stabilizasyonu',
    nameLat: 'Mm. antebrachii, manus et stabilisatores cervicales',
    zone: 'back_grip',
    zoneLabelTr: 'Sırt & Kavrama',
    accentHex: '#22d3ee',
    originTr: 'Humerus epikondilleri, radius/ulna ve servikal omurlar',
    insertionTr: 'El tarak/parmak kemikleri ve kafa tabanı/klavikula',
    actionsTr: [
      'Kalın döküm demir sapı yüksek merkezkaç kuvvetine karşı kavrama',
      'Bileği nötr ve düz tutma (özellikle Bottoms-Up ve Clean geçişinde)',
      'Boyun ve çene kaslarıyla başı nötr hizada tutma (anti-protraksiyon)',
    ],
    kettlebellInsightTr:
      'Kettlebell’in kalın kulbu her Swing, Snatch ve Farmer’s Carry sırasında ön kol fleksör ve ekstansörlerini demir gibi güçlendirir.',
    specialNoteTr:
      'Not: Baş, mimik ve ön boyun kasları kettlebell hareketlerinde doğrudan güç üreten hedefler değildir; ancak ağır taşıma ve bakış takibi (Turkish Get-Up’ta gözlerin sürekli kettlebell’e kilitlenmesi) sırasında servikal duruş ve derin boyun stabilizasyonu sağlarlar.',
    defaultCameraPreset: 'upper_front',
  },
];

export const MUSCLE_GROUP_MAP = new Map<MuscleGroupId, MuscleGroupRecord>(
  MUSCLE_GROUPS.map((g) => [g.id, g])
);
