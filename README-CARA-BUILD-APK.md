# Panduan Install & Build APK — AeroRivet Pro

Paket ini berisi source code lengkap **AeroRivet Pro** (100% Offline, tanpa koneksi internet) yang sudah dikonfigurasi untuk dijadikan aplikasi Android (`.apk`).

---

## Opsi 1: Tercepat Tanpa Install Software (Build APK Otomatis via GitHub Cloud — 3 Menit)
Jika di laptop tidak terpasang Android Studio atau Gradle, gunakan **GitHub Actions** (Gratis):
1. Buat repository baru di GitHub (misal: `aerorivet-pro`).
2. Extract file ZIP ini, lalu upload semua isi foldernya (termasuk folder `.github/workflows/build-apk.yml`, `www/`, `package.json`, dan `capacitor.config.json`) ke repository tersebut.
3. Buka tab **Actions** di GitHub -> klik **Build AeroRivet Pro APK** -> **Run workflow**.
4. Tunggu ~2 menit hingga centang hijau, lalu download file **`AeroRivetPro-APK`** (`app-debug.apk`) dan langsung install di HP Android!

---

## Opsi 2: Build APK Offline di Laptop Windows (Website 2 APK Builder / Android Studio)
### A. Menggunakan Website 2 APK Builder (Paling Praktis di Windows)
1. Buka aplikasi **Website 2 APK Builder** di Windows.
2. Pilih **Local HTML Website**, arahkan *Directory of Local Website* ke folder **`www/`** di dalam ZIP ini.
3. Isi App Title: `AeroRivet Pro`, Package Name: `com.aerorivet.pro`, Orientation: `Portrait`.
4. Klik **Generate APK** -> file `.apk` langsung jadi dan siap dipindah ke HP.

### B. Menggunakan Capacitor CLI + Android Studio
Jalankan perintah berikut di terminal di dalam folder hasil extract:
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```
Di Android Studio, pilih menu **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

---

## Opsi 3: Langsung Jadi Aplikasi di HP Tanpa Compile APK (PWA Offline)
1. Salin folder `www/` ke HP atau buka `www/index.html` lewat server lokal / hosting statis.
2. Buka di **Google Chrome Android**, ketuk ikon titik tiga (⋮) di pojok kanan atas -> pilih **Tambahkan ke Layar Utama (Add to Home Screen / Install App)**.
3. Ikon **AeroRivet Pro** akan muncul di layar utama HP dan berjalan layar penuh (fullscreen) 100% offline.
