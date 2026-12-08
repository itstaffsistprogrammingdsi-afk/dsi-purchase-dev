# DSI Ukur Barang — APK (TWA)

APK ini adalah **Trusted Web Activity** yang membungkus PWA `Ukur Barang` memakai Bubblewrap.

- **APK:** `apk/release/DSI-Ukur-3.apk`
- **Package:** `id.derma.dsipurchase.measure`
- **Launcher:** DSI Ukur
- **Host:** `https://dsi-purchase.103-42-244-197.sslip.io`
- **Start URL:** `/purchasing/ukur`
- **Versi:** 3 (versionCode 3)
- **Signing key:** `apk/android-keystore`, alias `dsi`, password development `dsi-purchase-dev`
- **Asset links:** `public/.well-known/assetlinks.json`
- **Fingerprint SHA-256:** `C8:0E:77:2A:FA:33:68:2F:FA:89:ED:16:3A:88:8A:CE:7A:E6:99:33:F4:3B:B4:67:EC:6E:7B:3B:4A:3D:07:9C`

## Build

```bash
cd apk/twa
npx @bubblewrap/cli update
BUBBLEWRAP_KEYSTORE_PASSWORD=dsi-purchase-dev \
BUBBLEWRAP_KEY_PASSWORD=dsi-purchase-dev \
npx @bubblewrap/cli build
cp app-release-signed.apk ../release/DSI-Ukur-3.apk
```

Bubblewrap memakai `/home/wafiq/.bubblewrap/config.json` untuk path JDK dan Android SDK.

## Offline

- Buka aplikasi sekali saat online untuk login, memasang service worker, dan mengunduh master data.
- Setelah itu aplikasi dapat dipakai tanpa internet. Sesi, foto, dan ukuran disimpan di IndexedDB.
- Foto yang sudah terkonfirmasi tersinkron otomatis dibersihkan dari perangkat.
- Saat kembali online, tekan **Sinkronkan**. Data lokal tetap aman jika sinkronisasi gagal.

## iPad / desktop

- **iPad:** buka `https://dsi-purchase.103-42-244-197.sslip.io/purchasing/ukur` di Safari, login, lalu **Share → Add to Home Screen**. PWA bekerja offline setelah dibuka sekali.
- **Desktop:** buka URL yang sama di Chrome/Edge/Firefox.
- APK hanya untuk Android. iPad tidak bisa memasang APK.

## Catatan

- TWA membutuhkan Chrome di perangkat Android. Jika Chrome tidak ada/terlalu lama, gunakan browser biasa atau PWA.
- Service worker hanya aktif di build produksi (`npm run build`), bukan `npm run dev`.
- Jangan arahkan APK produksi ke tunnel sementara; host harus HTTPS permanen.
