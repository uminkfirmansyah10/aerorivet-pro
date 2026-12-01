# AeroRivet Pro v2.0 — Panduan Build APK & Fitur Baru

## Fitur Baru di v2.0
1. **Tab LAYOUT (Mode Ukuran Panjang Barang Opsional):**
   - Centang/nonaktifkan **Mode Ukuran Panjang Barang (Opsional)**.
   - Masukkan **Panjang Total Barang (L)** dan **Edge Distance**, pilih pembagian otomatis (`~4.0D Ideal`, `~3.0D Rapat`, atau `Jumlah Titik Manual`).
   - Aplikasi otomatis menghitung **jumlah titik rivet**, **jarak pitch presisi**, menggambar penunjukan dimensi langsung di atas pelat (`0.0 Tepi Kiri`, `E`, `P`, dan `Panjang Barang`), serta menyediakan **Tabel Koordinat Marking dari Tepi Kiri (0.0)** siap salin.
2. **Tab SCAN CAM (Camera Rivet Pitch & Edge Scanner):**
   - Scan langsung menggunakan kamera HP (atau ambil foto dari galeri) secara 100% offline.
   - **Kalibrasi 2 Titik:** Tarik garis di atas 1 kepala rivet (`-3`, `-4`, `-5`, `-6`) atau garis penggaris referensi.
   - **Pengukuran Langsung & Rantai Multi-Rivet:** Ketuk/tarik antar pusat rivet untuk menampilkan ukuran jarak aktual (`mm` & `inch`) langsung di atas gambar kamera dan menyimpannya sebagai foto bukti inspeksi.

## Cara Update di Repository GitHub Anda
1. Extract file ZIP ini.
2. Upload & timpa file **`www/index.html`**, **`www/sw.js`**, **`www/manifest.json`**, **`www/icon.svg`**, dan **`package.json`** di repository GitHub Anda (`uminkfirmansyah10/aerorivet-pro`).
3. Pastikan file **`.github/workflows/build-apk.yml`** juga diperbarui (sudah otomatis menyuntikkan izin `android.permission.CAMERA` ke dalam `AndroidManifest.xml` saat compile APK).
4. Buka tab **Actions** -> **Build AeroRivet Pro APK** -> **Run workflow** -> download **`AeroRivetPro-v2-APK`**.
