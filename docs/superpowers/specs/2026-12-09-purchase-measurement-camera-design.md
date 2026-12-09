# Desain Integrasi Pengukuran pada Pembelian

## Intent

Menempatkan fungsi ukur barang di dalam detail transaksi Pembelian, bukan di
daftar pembelian atau sebagai alur terpisah. Sesi ukur harus tetap dapat
dipakai offline, kamera harus lebih dapat diandalkan, dan tampilan sesi tidak
terasa seperti popup sempit.

## Goals

- Menghapus akses utama `Ukur Barang` dari daftar pembelian.
- Menyediakan tombol `Ukur Barang` di detail Pembelian.
- Mengubah istilah pengguna `Pembelian AI Baru` menjadi `Pembelian`.
- Mendukung kamera live bila browser mengizinkan akses kamera.
- Menyediakan fallback input kamera perangkat untuk browser/perangkat yang
  tidak mendukung live camera.
- Menampilkan sesi ukur offline dalam layout full-screen/responsive yang nyaman,
  dengan status online/offline dan sinkronisasi tetap terlihat.

## Non-goals

- Tidak mengubah algoritma pengukuran, format ekspor, atau struktur data ukur
  yang sudah ada.
- Tidak menghapus dukungan sinkronisasi offline dan IndexedDB.
- Tidak mengubah alur review AI, pembayaran, atau finalisasi pembelian selain
  label dan titik masuk pengukuran.

## Pendekatan

1. **Perubahan minimal**: memindahkan tombol dan memperbaiki input kamera.
   Risiko UX masih tinggi karena sesi tetap terasa seperti popup.
2. **Alur terintegrasi** (dipilih): detail Pembelian menjadi titik masuk sesi
   ukur; sesi dibuka sebagai drawer/full-screen responsive; kamera live dan
   fallback native dipakai bersama. Ini paling sesuai dengan kebutuhan
   transaksi dan perangkat lapangan.
3. **Aplikasi ukur terpisah**: mempertahankan route ukur sebagai aplikasi
   mandiri. Ditolak karena hubungan dengan pembelian tetap tidak jelas.

## Rancangan perilaku

### Navigasi dan penamaan

- Daftar Pembelian tidak lagi menampilkan tombol `Ukur Barang`.
- Detail Pembelian menampilkan tombol `Ukur Barang`.
- Tombol tersebut membuka sesi ukur dengan konteks ID/nomor pembelian.
- Label `Pembelian AI Baru`, judul halaman terkait, dan CTA pembuatan
  diseragamkan menjadi `Pembelian` jika konteksnya adalah pembuatan transaksi.
- Istilah teknis AI tetap boleh muncul pada status proses analisis, bukan pada
  nama menu utama.

### Kamera

- Sediakan tombol `Buka Kamera` yang meminta izin melalui
  `navigator.mediaDevices.getUserMedia`.
- Tampilkan preview live, tombol ambil foto, ulangi, dan gunakan foto.
- Hentikan semua track kamera ketika foto diambil, sesi ditutup, atau
  komponen dilepas.
- Jika API kamera tidak tersedia, izin ditolak, atau terjadi error, tampilkan
  fallback `<input type="file" accept="image/*" capture="environment">`.
- Foto tetap masuk ke penyimpanan lokal yang sudah digunakan sesi offline.

### Layout sesi offline

- Gunakan dialog/drawer full-screen pada perangkat kecil dan panel lebar pada
  desktop.
- Header tetap menampilkan pembelian yang sedang diukur, status offline/online,
  jumlah item, dan aksi tutup.
- Panel utama memprioritaskan foto/kamera dan editor pengukuran; daftar item
  tetap dapat dipilih tanpa popup bertumpuk.
- Pesan sinkronisasi dibuat sebagai status ringkas yang menetap, bukan alert
  yang menutupi area kerja.
- Aksi tutup tidak menghapus data lokal; pengguna dapat melanjutkan dari detail
  pembelian.

## Batasan teknis

- Pertahankan route, IndexedDB store, service worker, dan API sinkronisasi
  pengukuran yang ada kecuali diperlukan untuk meneruskan konteks pembelian.
- Gunakan komponen React/Ant Design dan styling pengukuran yang sudah ada.
- Hindari meminta izin kamera sebelum pengguna menekan `Buka Kamera`.
- Pastikan akses keyboard, fokus dialog, dan tombol fallback tetap tersedia.

## Verifikasi

- Daftar Pembelian tidak memiliki tombol ukur.
- Detail Pembelian dapat membuka sesi ukur untuk transaksi yang benar.
- Desktop dengan izin kamera dapat mengambil foto dari live preview.
- Perangkat/browser tanpa live camera tetap dapat mengambil foto melalui input
  kamera.
- Foto dan ukuran dapat dibuat saat offline, reload, lalu tetap tersedia.
- Sesi tampil nyaman pada viewport ponsel dan desktop.
- Label menu dan tombol tidak lagi menampilkan `Pembelian AI Baru` sebagai nama
  utama.
