import { CouncilPersona } from '../types/atlas';

export const COUNCIL_PERSONAS: CouncilPersona[] = [
  {
    id: 'viktor_kovac',
    name: 'Viktor "Demir" Kovaç (SFG II & CSCS)',
    title: 'Baş Kettlebell Kuvvet & Kademeli Yükleme Koçu',
    specialty: 'Hardstyle Balistikler, Kişisel Ağırlık Eşleştirme & RPE Progresyonu',
    avatarCode: 'VK',
    accentColor: '#f97316',
    keyDecisions: [
      'Kullanıcının odasında gerçekten bulunan kettlebell kilolarını (8–32 kg) seçebilmesi ve her harekette o ağırlık envanterinden en akıllı güllenin önerilmesi sağlandı.',
      'Antrenman sonunda tek dokunuşlu RPE geri bildirimi ("Kolaydı / Tam Kararında / Zorladı") eklendi; "Kolaydı" seçildiğinde ilgili hareketlere otomatik +2 tekrar kademeli yükleme (progressive overload) tanımlandı.',
      'Hedef ve süreye göre (15 / 25 / 35 dk) son 7 günde az çalışılan kas gruplarını otomatik öne çıkaran Akıllı Oda Programı üreticisi kuruldu.'
    ],
    roomTipTr: 'Odada her sete başlamadan önce koltuk altlarını sık ve karnını 360° şişir; ağır güllende son 2 tekrar form bozuluyorsa o gün kiloyu koru.',
    architecturalImpact: 'progressionEngine.ts içerisindeki ağırlık öneri algoritmasını, RPE progresyon mantığını ve akıllı oda programı üreticisini yönetti.'
  },
  {
    id: 'selim_karahan',
    name: 'Prof. Dr. Selim Karahan (MD, PhD)',
    title: 'Klinik Spor Anatomisti & Omurga/Omuz Güvenliği Uzmanı',
    specialty: 'BodyParts3D Topografik Anatomi, Eklem Koruması & Dinamik Isınma',
    avatarCode: 'SK',
    accentColor: '#38bdf8',
    keyDecisions: [
      '419 gerçek BT kaynaklı BodyParts3D yapısı (177 kas/tendon + 242 kemik/disk/kıkırdak) 1.76 m stüdyo koordinatında birebir hizalandı.',
      'Oda antrenmanlarının başına isteğe bağlı 3 dakikalık eklem hazırlık akışı (Kettlebell Halo + Goblet Pry Squat) zorunlu güvenlik opsiyonu olarak eklendi.',
      'Her hareket için Başlangıç (Origo), Tutunma (İnsersiyo), EMG yüzdesi ve sakatlık önleme uyarıları doğrulandı.'
    ],
    roomTipTr: 'Ağır Swing veya Press öncesi mutlaka 2×6 Kettlebell Halo ile omuz kapsülünü ve torasik omurgayı yağla.',
    architecturalImpact: 'generatedAnatomyManifest.ts, muscleGroups.ts ve kettlebellExercises.ts içerisindeki anatomik doğruluk ve ısınma protokolünü onayladı.'
  },
  {
    id: 'zeynep_aydin',
    name: 'Zeynep Aydın',
    title: 'Mobil Ergonomi & "2 Metre Oda Görünürlüğü" UX Direktörü',
    specialty: 'Terli El Dostu Arayüz, Tek El Başparmak Navigasyonu & Oda Oynatıcısı',
    avatarCode: 'ZA',
    accentColor: '#10b981',
    keyDecisions: [
      'Telefonu odada sehpa veya yere koyup 2 metreden çalışabilmen için 72px yüksek kontrastlı sayaçlar ve dev tam genişlikli "SETİ BİTİRDİM" butonuyla Tam Ekran Oda Oynatıcısı tasarlandı.',
      'Android ve dar ekranlarda masaüstü yan panelleri gizleyip tek elle rahatça gezilen 4 sekmeli alt navigasyon (3B Atlas | Hareket Koçu | Oda Programı | Gelişim & Heyet) kuruldu.',
      'Dinlenme ekranına burundan nefes toparlanma rehberi ve sıradaki set/kilo önizlemesi yerleştirildi.'
    ],
    roomTipTr: 'Telefonu göz hizana veya yere 1–2 metre uzağa yasla; büyük turuncu sayaç ve sesli gong sayesinde ekrana eğilmeden antrenmanı tamamla.',
    architecturalImpact: 'RoomWorkoutPlayerModal.tsx ve App.tsx mobil/masaüstü duyarlı stüdyo arayüzünü tasarladı.'
  },
  {
    id: 'kaan_demir',
    name: 'Kaan Demir',
    title: 'Baş 3B WebGL & Mobil GPU Performans Mimarı',
    specialty: 'Touch Raycasting, BVH Hızlandırma & Pil Dostu Render Döngüsü',
    avatarCode: 'KD',
    accentColor: '#a855f7',
    keyDecisions: [
      'Dokunmatik ekranlarda parmak kayması ile kas tıklamasını ayırmak için 14px dokunmatik tap toleransı ve stuck-hover engellemesi eklendi.',
      'Mobilde aktif olmayan sekmelerdeki Three.js sahnelerini otomatik duraklatan (setPaused) akıllı GPU tasarruf mimarisiyle telefon ısınması ve pil tüketimi minimuma indirildi.',
      'İki 3B sahne (419 yapılı Gerçek BodyParts3D Atlası + 12 arketipli 3B Kettlebell Kinematik Koçu) 60 FPS akıcılıkta senkronize edildi.'
    ],
    roomTipTr: '3B Hareket Koçu’nda "Yan 90°" açısını açarak Kettlebell Swing sırasında belinin tamamen düz kaldığını kontrol et.',
    architecturalImpact: 'AtlasSceneManager.ts dokunmatik optimizasyonunu ve KettlebellMotionStage.tsx GPU duraklatma köprüsünü kurdu.'
  },
  {
    id: 'ceren_yildiz',
    name: 'Uzm. Psk. Ceren Yıldız',
    title: 'Spor Psikoloğu & Alışkanlık Mimarı',
    specialty: 'Rütbe İlerlemesi, Günlük Seri (Streak) & Eksik Kas Radarı',
    avatarCode: 'CY',
    accentColor: '#ec4899',
    keyDecisions: [
      'Her tamamlanan oda antrenmanından sonra kaldırılan toplam demir tonajını (kg) ve kazanılan XP’yi hesaplayarak 5 kademeli Atlet Rütbe sistemi (Aday → Demir Tohumu → Çelik Menteşe → Hardstyle Savaşçı → Demir Atlas) oluşturuldu.',
      'Son 7 günde ihmal edilen kas gruplarını otomatik tespit eden Eksik Kas Radarı ve tek tıkla "Bu Kasla 15 Dk Program Kur" teşviki eklendi.',
      'Web Audio API ile telefon hoparlöründen net duyulan Kettlebell demir gongu ve nefes/dinlenme sinyalleri tasarlandı.'
    ],
    roomTipTr: 'Mükemmel 1 saatlik planı bekleme; yorgun olduğun günlerde bile 15 dakikalık akıllı programı açıp günlük serini (🔥) koru.',
    architecturalImpact: 'ProgressionAndCouncilModal.tsx rütbe/tonaj sistemini ve sesli antrenman geri bildirim akışını tasarladı.'
  },
  {
    id: 'murat_yilmaz',
    name: 'Murat Yılmaz',
    title: 'Android & Capacitor Çapraz Platform Mimarı',
    specialty: '%100 Çevrimdışı İmzalı APK, Wake-Lock & Native Android Entegrasyonu',
    avatarCode: 'MY',
    accentColor: '#eab308',
    keyDecisions: [
      '419 gerçek 3B anatomi varlığı (muscles.glb + skeleton.glb) Capacitor 6 ile Android APK içine gömülerek internet olmayan odada/salonda %100 çevrimdışı çalışması garanti altına alındı.',
      'MainActivity.java içerisine FLAG_KEEP_SCREEN_ON ve Web tarafına navigator.wakeLock eklenerek set ortasında telefon ekranının asla kararmaması sağlandı.',
      'Karanlık obsidyen-turuncu özel uygulama ikonları (mdpi–xxxhdpi) ve imzalı release APK (Iron-Atlas-3D.apk) üretildi.'
    ],
    roomTipTr: 'Android telefonunda uçak modunda bile tüm 3B kas atlası ve oda antrenman sayacı sıfır gecikmeyle çalışır.',
    architecturalImpact: 'capacitor.config.ts, android/ native yapılandırması, generateAndroidIcons.mjs ve imzalı Release APK hattını kurdu.'
  }
];

export const COUNCIL_CONSENSUS_SUMMARY =
  '6 kişilik Uzman Heyeti oybirliğiyle; IRON ATLAS 3D’nin yalnızca pasif bir anatomi görüntüleyicisi değil, odanda elindeki gerçek Kettlebell kilolarıyla (8–32 kg) seni adım adım geliştiren, son 7 gündeki eksik kaslarını tamamlayan, RPE geri bildirimiyle tekrar ve kilo artıran, 2 metreden okunabilen sesli ve ekran uyanık tutan Tam Ekran Oda Antrenmanı Oynatıcısına sahip, %100 çevrimdışı imzalı Android APK (Iron-Atlas-3D.apk) olarak inşa edilmesine karar vermiştir.';
