# IRON ATLAS 3D — Gerçek Anatomi & Kettlebell Oda Antrenörü (iPhone + Android APK + Windows)

**IRON ATLAS 3D**, gerçek BT/anatomi kaynaklı **419 adet 3B yapı (177 kas & tendon + 242 kemik, kıkırdak ve omur diski)** üzerinden hedef kas grubunu seçip o kası **Kettlebell** ile odanızda nasıl doğru, güvenli ve kademeli gelişimle çalıştıracağınızı gösteren **iPhone (iOS)**, **Android APK** ve **Windows** uyumlu etkileşimli antrenör stüdyosudur.

---

## 1. Kalıcı WhatsApp / İnternet Linki ile iPhone’a Gönderme (GitHub Pages)

- **Kalıcı HTTPS Linki:** **`https://y1g1th.github.io/kettlebell-anatomy-atlas/`**
- Bu linki WhatsApp’tan paylaştığınızda herkes doğrudan iPhone’unda açabilir; Safari’de **Paylaş (`↑`) → "Ana Ekrana Ekle"** ile tam ekran uygulama ikonu olarak kaydedip **çevrimdışı** kullanabilir.
- **Yayına Alma (2 Adım):**
  1. **GitHub Desktop**’ta **Publish repository** butonuna basın (*"Keep this code private"* kutusunun **işaretsiz** olduğundan emin olun).
  2. GitHub depo sayfasında **Settings → Pages → Build and deployment → Source** altından **GitHub Actions** seçin (~30–45 sn içinde [`.github/workflows/deploy-iphone-pwa.yml`](./.github/workflows/deploy-iphone-pwa.yml) yayını açar).

---

## 2. Aynı Wi-Fi Üzerinden Hızlı iPhone Kurulumu
1. Bilgisayarınız ile iPhone’unuzu aynı Wi-Fi ağına bağlayın.
2. **[`IPHONE_KURULUM.bat`](./IPHONE_KURULUM.bat)** dosyasına çift tıklayın; ekrandaki QR kodu iPhone kamerasıyla okutup Safari’de **Paylaş → Ana Ekrana Ekle** yapın.

---

## 3. Android Telefona Kurulum (Çevrimdışı APK) & Windows
- **Android APK:** [`Iron-Atlas-3D.apk`](./Iron-Atlas-3D.apk) (~11.75 MB, imzalı ve %100 çevrimdışı).
- **Windows:** [`BASLAT.bat`](./BASLAT.bat) dosyasına çift tıklayın (`http://localhost:5185`).
- **Native iOS Xcode Projesi:** [`ios/App/App.xcodeproj`](./ios/App/App.xcodeproj) ve macOS `.ipa` hattı [`.github/workflows/build-ios-ipa.yml`](./.github/workflows/build-ios-ipa.yml).

---

## Lisans & Atıf
3B anatomik modeller **BodyParts3D (DBCLS)** (`CC BY-SA 2.1 Japan`) ve **OrganUI** (`muscles-3d` & `skeleton-3d`) açık kaynak projelerinden türetilmiştir. Detaylar için [`public/models/ATTRIBUTION.md`](./public/models/ATTRIBUTION.md) dosyasına bakınız.
