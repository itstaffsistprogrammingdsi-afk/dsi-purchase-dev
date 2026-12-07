# DSI Ukur Barang — APK (TWA)

APK ini adalah **Trusted Web Activity** yang membungkus PWA `Ukur Barang` memakai Bubblewrap.

- **APK:** `apk/twa/app-release-signed.apk`
- **Package:** `id.derma.dsipurchase.measure`
- **Launcher:** DSI Ukur
- **Start URL:** `/purchasing/ukur`
- **Host demo:** `https://delivered-bryan-flooring-explained.trycloudflare.com` (Cloudflare Quick Tunnel, sementara)
- **Signing key:** `apk/android-keystore`, alias `dsi`, password development `dsi-purchase-dev`
- **Asset links:** `public/.well-known/assetlinks.json`
- **Fingerprint SHA-256:** `C8:0E:77:2A:FA:33:68:2F:FA:89:ED:16:3A:88:8A:CE:7A:E6:99:33:F4:3B:B4:67:EC:6E:7B:3B:4A:3D:07:9C`

## Build

```bash
cd apk/twa
BUBBLEWRAP_KEYSTORE_PASSWORD=dsi-purchase-dev \
BUBBLEWRAP_KEY_PASSWORD=dsi-purchase-dev \
npx @bubblewrap/cli build
```

Bubblewrap memakai `/home/wafiq/.bubblewrap/config.json` untuk path JDK dan Android SDK.

## Ganti ke host permanen

1. Deploy aplikasi ke domain HTTPS permanen.
2. Perbarui `twa-manifest.json`: `host`, `startUrl`, `webManifestUrl`, `fullScopeUrl`.
3. Jalankan ulang generator project (atau `bubblewrap update`) lalu `bubblewrap build`.
4. Perbarui `public/.well-known/assetlinks.json` dengan fingerprint keystore yang dipakai, dan sajikan di `https://domain/.well-known/assetlinks.json`.
5. Install ulang APK.

## Catatan

- Tunnel Quick Tunnel bersifat sementara dan publik. Hentikan sebelum memakai data nyata.
- Offline: service worker menyimpan shell dan aset; APK tetap terbuka tanpa jaringan dan data tersimpan di IndexedDB.
- Jika host masih online tetapi tunnel mati, Cloudflare mengembalikan HTTP 1033 sehingga Chrome menampilkan halaman error; service worker hanya fallback saat request jaringan gagal total.
- Untuk produksi, gunakan domain HTTPS stabil, bukan quick tunnel.
