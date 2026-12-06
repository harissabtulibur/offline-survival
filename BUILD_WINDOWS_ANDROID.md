# Panduan Build Aplikasi Windows & Android — OFFLINE SURVIVAL INTERNET

Author: **harissabtulibur**  
Package / App ID: `com.harissabtulibur.offlinesurvival`

---

## 1. Cara Menaikkan Versi & Revisi Build (Update Tanpa Install Ulang)

Semua platform membaca versi dari satu sumber terpusat: `app.version.json`.

Saat ada revisi atau update baru:
```bash
# Naikkan versi patch (mis. 1.0.0 -> 1.0.1) dan naikkan buildNumber/versionCode (1 -> 2)
npm run bump:patch
```
Atau edit `app.version.json` secara manual lalu jalankan:
```bash
npm run version:sync
```

Perintah tersebut otomatis menyinkronkan:
- `package.json` (`version`)
- `src/config/appInfo.ts` (tampilan halaman **Tentang** di aplikasi)
- `android/app/build.gradle` (`versionCode` & `versionName`)
- `electron/package.json` (`version`, `appId`, `nsis.guid`)

---

## 2. Build Aplikasi Android (`.apk`)

Agar saat ada update APK pengguna **tidak perlu install ulang** (tinggal tekan **Perbarui / Update** dan data tersimpan aman):
1. Pastikan `applicationId` tetap `com.harissabtulibur.offlinesurvival` (jangan diubah).
2. Pastikan `versionCode` di `android/app/build.gradle` lebih tinggi dari versi sebelumnya (`npm run bump:patch` otomatis menaikkannya).
3. Gunakan **keystore penandatanganan yang sama** di setiap rilis!

### Membuat Keystore Permanen (Sekali Saja)
```bash
keytool -genkey -v -keystore android/app/release.keystore \
  -alias osi_release_key -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass offlinesurvival2026 -keypass offlinesurvival2026 \
  -dname "CN=harissabtulibur, OU=OfflineSurvival, O=harissabtulibur, L=ID, S=ID, C=ID"
```
*(Simpan file `android/app/release.keystore` dengan aman atau simpan sebagai GitHub Secret `ANDROID_KEYSTORE_BASE64`.)*

### Kompilasi APK
```bash
node scripts/generate-platform-assets.mjs
npm run build:android-assets
cd android && ./gradlew assembleRelease   # atau buka folder android/ di Android Studio
```
Output APK berada di `android/app/build/outputs/apk/release/OFFLINE-SURVIVAL-INTERNET-v<versi>-b<build>-release.apk` lengkap dengan nama aplikasi dan ikon launcher.

---

## 3. Build Aplikasi Windows (`.exe`)

Installer NSIS menggunakan `appId` dan `nsis.guid` tetap (`d9f4a8e2-7c31-4b65-9e18-2f8a3c1d4e90`), sehingga saat installer versi baru dijalankan, Windows langsung memperbarui aplikasi secara in-place tanpa menghapus data IndexedDB.

```bash
node scripts/generate-platform-assets.mjs
npm run build
cd electron && npm install && npm run dist
```
Output `.exe` (Installer + Portable) tersedia di folder `release/windows/`.

---

## 4. Build Otomatis via GitHub Actions

Push ke branch `main` atau jalankan workflow **Build Windows & Android Apps** di tab **Actions** GitHub untuk mengunduh langsung file `.apk` dan `.exe`.
