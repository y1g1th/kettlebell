# IRON ATLAS 3D — Gerçek Anatomi & Kettlebell Oda Antrenörü (iPhone + Android APK + Windows)

**IRON ATLAS 3D**, gerçek BT/anatomi kaynaklı **419 adet 3B yapı (177 kas & tendon + 242 kemik, kıkırdak ve omur diski)** üzerinden hedef kas grubunu seçip o kası **Kettlebell** ile odanızda nasıl doğru, güvenli ve kademeli gelişimle çalıştıracağınızı gösteren **iPhone (iOS)**, **Android APK** ve **Windows** uyumlu etkileşimli antrenör stüdyosudur.

---

## 1. iPhone’a Kurulum (20 Saniyede Tam Ekran Uygulama)

1. Bilgisayarınız ile iPhone’unuzu aynı Wi-Fi ağına bağlayın.
2. Proje klasöründeki **[`IPHONE_KURULUM.bat`](./IPHONE_KURULUM.bat)** dosyasına çift tıklayın (bilgisayarda QR kodu penceresi açılır).
3. iPhone’unuzun **Kamera** uygulamasıyla ekrandaki QR kodu okutup bağlantıyı Safari’de açın.
4. Safari alt çubuğundan **Paylaş (`↑`) → "Ana Ekrana Ekle"** seçeneğine dokunun.
   - Uygulama iPhone ana ekranınıza özel Kettlebell ikonuyla eklenir, tarayıcı çubukları olmadan **tam ekran** açılır, Dynamic Island / güvenli alanlara uyum sağlar, sesi kilit açar, antrenman boyunca ekranı açık tutar ve **Service Worker (`sw.js`)** ile 3B anatomi modellerini çevrimdışı önbelleğe alır.

### Native Xcode Projesi (`ios/`) & Otomatik `.ipa` (macOS / Sideloadly / GitHub Actions)
- Proje içinde **Capacitor 6 Native iOS projesi** ([`ios/App/App.xcodeproj`](./ios/App/App.xcodeproj)) hazırdır; `AppDelegate.swift` içinde `isIdleTimerDisabled = true` ile iPhone ekranı antrenman sırasında kapanmaz ve `AppIcon.appiconset` opak Apple ikonlarıyla doldurulmuştur.
- Projeyi GitHub’a gönderdiğinizde [`.github/workflows/ios-build-and-pwa.yml`](./.github/workflows/ios-build-and-pwa.yml) otomatik olarak **GitHub Pages (HTTPS iPhone PWA)** ve **`Iron-Atlas-3D-iOS.ipa`** artefaktını üretir.

---

## 2. Android Telefona Kurulum (Çevrimdışı APK)
- Proje kökündeki **[`Iron-Atlas-3D.apk`](./Iron-Atlas-3D.apk)** (~11.75 MB) dosyasını telefonunuza aktarıp dokunarak kurun.
- Tüm 3B modeller (`muscles.glb` ve `skeleton.glb`) APK içine gömülüdür; **%100 çevrimdışı** çalışır.

---

## 3. Windows Masaüstünde Çalıştırma
- [`BASLAT.bat`](./BASLAT.bat) dosyasına çift tıklamanız yeterlidir (`http://localhost:5185` adresinde açılır).

---

## Lisans & Atıf
3B anatomik modeller **BodyParts3D (DBCLS)** (`CC BY-SA 2.1 Japan`) ve **OrganUI** (`muscles-3d` & `skeleton-3d`) açık kaynak projelerinden türetilmiştir. Detaylar için [`public/models/ATTRIBUTION.md`](./public/models/ATTRIBUTION.md) dosyasına bakınız.
