# Traverse

Aplikasi mobile & web perencana perjalanan (*trip planner*), pemesanan tiket destinasi, dan navigasi rute berbasis lokasi.

## Tech Stack

- **Framework:** React Native + Expo SDK 58 (TypeScript)
- **Database / Storage:** AsyncStorage (Pre-seeded local data)
- **Maps & Location:** `react-native-maps`, `expo-location`
- **Notifications:** `expo-notifications`

## Akun Demo (Wajib Aktif)

| Role | Email / Username | Password |
| :--- | :--- | :--- |
| Admin | `admin@demo.com` | `Demo1234!` |
| Pengguna | `user@demo.com` | `Demo1234!` |

*(Catatan: Aplikasi juga mendukung registrasi akun baru atau masuk langsung menggunakan data lokal yang sudah tersedia.)*

## Fitur Utama

1. Autentikasi & manajemen profil pengguna (Splash, Sign In, Create Account, Forgot Password, Profile Setup)
2. Perencanaan perjalanan (*Travel Plan*) & rekap perjalanan (*Travel Recap*)
3. Pemesanan tiket destinasi, add-on, dan pembayaran QRIS
4. Peta eksplorasi destinasi (*Explore Map*) & promosi
5. Notifikasi in-app & push notification

## Cara Menjalankan Lokal

1. Instalasi dependency:
   ```bash
   npm install
   ```
2. Jalankan server Expo:
   ```bash
   npx expo start
   ```
3. Untuk menjalankan versi web:
   ```bash
   npx expo start --web
   ```

## Video Marketing & Pameran

- Instagram (Publik): https://www.instagram.com/reel/... *(ganti dengan link Reels kamu & pastikan mention/tag `gitkarya.rajatransform.com`)*

## Rilis APK & Web (Khusus Mobile)

- Unduh `app.apk` versi terbaru pada halaman **GitHub Releases** repository ini (atau via [EAS Build](https://expo.dev/artifacts/eas/qi9HTsa7fUGp5z85clWBzXbjFN-T-pbA3klFnh4n0LM.apk)).
- Demo Web: https://traverse-app--m1oaxrq8ct.expo.app
