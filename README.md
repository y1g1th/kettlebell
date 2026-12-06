# IRON ATLAS 3D — Gerçek Anatomi & Kettlebell Oda Antrenörü (Web + Çevrimdışı Android APK)

**IRON ATLAS 3D**, gerçek BT/anatomi kaynaklı **419 adet 3B yapı (177 kas & tendon + 242 kemik, kıkırdak ve omur diski)** üzerinden hedef kas grubunu seçip o kası **Kettlebell** ile odanızda nasıl doğru, güvenli ve kademeli gelişimle çalıştıracağınızı gösteren hem **Windows Web Stüdyosu** hem de **%100 Çevrimdışı Android APK (`Iron-Atlas-3D.apk`)** uygulamasıdır.

## 1. Android Telefona Kurulum (Çevrimdışı APK)
- Proje kökündeki **[`Iron-Atlas-3D.apk`](./Iron-Atlas-3D.apk)** (~11.75 MB) dosyasını telefonunuza aktarıp (USB / Google Drive / WhatsApp / Dosya Yöneticisi) dokunarak kurun.
- Tüm 3B modeller (`muscles.glb` ve `skeleton.glb`) APK içine gömülüdür; **internet bağlantısı olmadan %100 çevrimdışı** çalışır.
- Android'de `FLAG_KEEP_SCREEN_ON` ve Web Wake-Lock desteğiyle antrenman boyunca ekran kapanmaz.

## 2. Windows Masaüstünde Çalıştırma
- Proje klasöründeki [`BASLAT.bat`](./BASLAT.bat) dosyasına çift tıklamanız yeterlidir (`http://localhost:5185` adresinde açılır) veya terminalden `npm.cmd run dev` çalıştırabilirsiniz.

## 3. 6 Kişilik Uzman Heyeti Tarafından Tasarlanan Oda Antrenörü Özellikleri
- **Kişisel Kettlebell Envanteri & Akıllı Program:** Odanızda bulunan kiloları (`8–32 kg`) seçin; **Koç Viktor** son 7 günde az çalıştığınız kas gruplarını tespit edip size özel `15 / 25 / 35 dk` program üretsin.
- **2 Metre Oda Görünürlüklü Tam Ekran Oynatıcı:** Dev geri sayım (`72px`), sesli demir gong ve geri sayım sinyalleri, nefes toparlanma rehberi ve canlı 3B hareket koçuyla telefonu 1–2 metre uzağa koyup çalışabilirsiniz.
- **RPE Progresyon & Atlet Rütbesi:** Seans bitiminde zorluk derecesini seçin; kolay geçen hareketlere otomatik `+2 tekrar` kademeli yükleme tanımlansın, kaldırılan toplam tonaj (`kg`) ve günlük seri (`🔥`) kaydedilsin.
- **Gerçek 3B BodyParts3D Anatomi & EMG Isı Haritası:** 177 kas ve 242 kemik üzerinde tıklayarak kas grubu seçebilir, *Yüzeyel Kasları Soy* ile derin kasları ortaya çıkarabilir ve her hareketin canlı EMG ısı haritasını izleyebilirsiniz.

## Lisans & Atıf
3B anatomik modeller **BodyParts3D (DBCLS)** (`CC BY-SA 2.1 Japan`) ve **OrganUI** (`muscles-3d` & `skeleton-3d`) açık kaynak projelerinden türetilmiştir. Detaylar için [`public/models/ATTRIBUTION.md`](./public/models/ATTRIBUTION.md) dosyasına bakınız.
