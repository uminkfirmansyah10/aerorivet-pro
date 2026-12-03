# CN235 AeroInspector (CameraFix & ISO-E Edition)

Aplikasi inspeksi struktur pesawat **CN235** berbasis Capacitor Android dengan perbaikan penuh pada izin kamera Android WebView, sinkronisasi *stream* lintas tab, pengukuran *edge distance* isotropik, HUD Proyeksi Eropa (ISO-E), dan kalkulator fastener CN235.

## Fitur Utama
1. **Perbaikan Izin Kamera Android (`android-native/`)**:
   - `AndroidManifest.xml` dengan deklarasi izin `CAMERA` & fitur opsional kamera.
   - `MainActivity.java` dengan `BridgeWebChromeClient.onPermissionRequest()` yang otomatis memberikan persetujuan `RESOURCE_VIDEO_CAPTURE` ke `navigator.mediaDevices.getUserMedia()` setelah izin OS Android diberikan.
2. **Sinkronisasi Stream Lintas Tab (`www/js/camera-manager.js`)**:
   - Singleton `CameraStreamHub` mengelola satu `MediaStream` aktif yang berpindah mulus antara tab **Edge Distance** dan **Proyeksi ISO-E** tanpa layar hitam atau konflik kunci perangkat keras (`NotReadableError`).
3. **Deteksi Edge Distance Isotropik & Kalibrasi Zoom (`www/js/edge-detector.js`)**:
   - Pemetaan koordinat layar ke piksel sensor kamera secara isotropik ($scale_X = scale_Y$) sehingga rasio $e/D$ tetap akurat di semua rasio aspek layar maupun saat menggunakan slider zoom.
   - Mendukung kalibrasi 2-titik menggunakan penggaris/referensi nyata (mm).
4. **HUD Proyeksi Eropa / ISO-E (`www/js/isoe-hud.js`)**:
   - Overlay pandangan proyeksi sudut pertama (Tampak Atas di bawah, Tampak Kiri di kanan, Tampak Kanan di kiri, Tampak Bawah di atas), busur derajat 360°, serta filter kontras untuk inspeksi *blueprint* di hanggar.
5. **Kalkulator Rivet CN235 (`www/js/rivet-calculator.js`)**:
   - Kalkulator panjang rivet ideal (termasuk *half-step dash* `-2.5`, `-3.5`, `-4.5`) dan kalkulator jarak/pitch berdasarkan jumlah rivet (*piece count*).

## Cara Build APK Otomatis via GitHub Actions
1. Ekstrak seluruh isi `CN235-AeroInspector-CameraFix.zip` ke folder repositori GitHub Anda.
2. Lakukan `git add .`, `git commit -m "Deploy CN235 AeroInspector CameraFix"`, dan `git push origin main`.
3. Buka tab **Actions** pada repositori GitHub Anda, pilih workflow **Build CN235 AeroInspector Android APK**, lalu unduh artefak **`CN235-AeroInspector-APK`** (`app-debug.apk`).
