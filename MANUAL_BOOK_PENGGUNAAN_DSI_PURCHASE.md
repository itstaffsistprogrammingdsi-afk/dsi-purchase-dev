# Manual Book DSI Purchase

**Edisi:** Development / Data Dummy  
**Tanggal:** 6 Desember 2026  
**Alamat aplikasi:** `http://localhost:3333`

## 1. Tujuan Manual Book

Manual book ini digunakan untuk mempelajari alur utama sistem pembelian dan gudang dari data master sampai pelacakan stok. Isi manual mengikuti aplikasi yang sedang berjalan di environment development.

## 2. Login Data Dummy

Semua akun development menggunakan password `password`.

| Peran | Username | Kegunaan utama |
|---|---|---|
| Super Admin | `superadmin` | Mengelola seluruh menu dan master data |
| Procurement | `procurement` | Membuat dan memproses pembelian |
| Main Warehouse Staff | `mainstaff` | Inbound, penyimpanan, dan operasional gudang utama |
| Main Warehouse Supervisor | `mainspv` | Persetujuan dan pengawasan gudang utama |
| Branch Warehouse Staff | `branchstaff` | Membuat purchase request dari gudang cabang |
| COGS Staff | `cogs` | Melihat dan mengelola proses kalkulasi biaya |

Gunakan `superadmin` untuk belajar seluruh menu. Gunakan akun sesuai peran ketika ingin mensimulasikan pembagian tugas.

> Data login di atas hanya untuk development. Jangan digunakan pada production.

## 3. Data Dummy yang Sudah Disiapkan

Seeder development telah menyiapkan data berikut:

- 6 akun pengguna
- 30 produk
- 8 kategori produk, 8 tipe produk, dan 6 satuan produk
- 5 divisi dan 6 data lokasi/person terkait operasional
- 8 supplier beserta kontak supplier
- 3 gudang:
  - `WH-MAIN-JKT` — Main Warehouse Jakarta
  - `WH-BR-SBY` — Branch Warehouse Surabaya
  - `WH-BR-BDG` — Branch Warehouse Bandung
- 10 Purchase Request dengan status `draft`, `submitted`, dan `approved`
- 4 transaksi pembelian development dengan batch `DEVFLOW-0001` sampai `DEVFLOW-0004`
- 35 inbound, 35 sesi penyimpanan, 862 stock unit, 2 outbound, dan 52 stock movement

Contoh purchase request yang dapat dipakai untuk latihan: `PR-0001`, `PR-0002`, `PR-0003`, dan `PR-0004`. Contoh pembelian yang sudah memiliki alur transaksi: `DEV-PUR-0001` sampai `DEV-PUR-0004`.

## 4. Peta Alur Sistem

```text
Master Data
    ↓
Purchase Request
    ↓
Pembelian
    ↓
Marking Code dan Tracking Pembelian
    ↓
Inbound
    ↓
Penyimpanan + QC
    ↓
Gudang / Stok / Stock Unit
    ↓
Outbound
    ↓
Stock Movement dan Reporting
```

## 5. Urutan Belajar yang Disarankan

### Tahap A — Mengenal aplikasi

1. Buka `http://localhost:3333`.
2. Login sebagai `superadmin`.
3. Buka menu `Pembelian` dan lihat daftar transaksi.
4. Coba menu `Purchase Request`, `Inbound`, `Penyimpanan`, `Stok`, `Stock Unit`, dan `Stock Movement`.
5. Gunakan data yang sudah ada untuk memahami hubungan antar-menu sebelum membuat data baru.

### Tahap B — Memahami master data

Master data menjadi referensi untuk transaksi. Periksa menu berikut:

- `Master Data > Gudang`
- `Master Data > Lokasi`
- `Master Data > Produk`
- `Master Data > Kategori Produk`
- `Master Data > Tipe Produk`
- `Master Data > Satuan Produk`
- `Master Data > Divisi`
- `Master Data > Supplier`
- `Master Data > Kontak Supplier`

Saat membuat data baru, gunakan nama yang jelas dan tambahkan penanda `DUMMY` agar mudah dibedakan dari data lain.

### Tahap C — Purchase Request

Purchase Request dipakai untuk mengajukan kebutuhan barang dari gudang cabang.

1. Login sebagai `branchstaff`.
2. Buka `Purchase Request`.
3. Klik `Baru` atau tombol pembuatan request.
4. Pilih gudang request, divisi request, dan isi catatan bila diperlukan.
5. Tambahkan produk dan `Qty Request`.
6. Klik `Simpan Draft` jika masih akan diperiksa.
7. Klik `Submit` jika request sudah siap diproses.
8. Untuk latihan status, buka request yang sudah tersedia seperti `PR-0003` atau `PR-0004`.

Supervisor dapat memeriksa request yang masuk dan melakukan approval sesuai hak aksesnya.

### Tahap D — Pembelian

Pembelian dibuat oleh procurement berdasarkan kebutuhan yang telah disetujui.

1. Login sebagai `procurement`.
2. Buka menu `Pembelian`.
3. Buat header pembelian dengan nomor batch, negara, kurs, dan target CBM.
4. Simpan header.
5. Tambahkan detail pembelian: produk, supplier, kuantitas, satuan, harga, gudang tujuan, dan divisi tujuan.
6. Jika berasal dari Purchase Request, hubungkan detail pembelian dengan item request yang sesuai.
7. Simpan detail dan periksa totalnya.

Untuk belajar tanpa membuat transaksi baru, gunakan batch `DEVFLOW-0001` sampai `DEVFLOW-0004`.

### Tahap E — Marking Code dan tracking

1. Buka `Marking Code`.
2. Cari detail pembelian berdasarkan produk atau batch.
3. Pilih detail yang akan dibuatkan kode.
4. Isi kota, shipment, dan kemasan karton.
5. Periksa preview kode.
6. Simpan dan lihat riwayat marking code.
7. Buka `Tracking Pembelian` untuk memantau status pergerakan pembelian.

Pastikan detail yang dipilih berasal dari supplier yang sama dan sudah memiliki nomor batch.

### Tahap F — Inbound

Inbound digunakan ketika barang sampai di gudang penerima.

1. Login sebagai `mainstaff`.
2. Buka `Inbound`.
3. Klik `Tambah Inbound`.
4. Pilih gudang penerima dan tanggal terima.
5. Scan atau masukkan marking code bila tersedia.
6. Periksa item, expected quantity, dan received quantity.
7. Sesuaikan jumlah jika ada selisih kedatangan.
8. Simpan inbound.
9. Buka detail inbound untuk melihat item dan QR unit bila tersedia.

Data inbound yang sudah dibuat dapat digunakan sebagai contoh sebelum mencoba membuat inbound baru.

### Tahap G — Penyimpanan dan QC

1. Buka `Penyimpanan`.
2. Scan QR lokasi atau masukkan kode lokasi.
3. Pilih kondisi barang, misalnya `Good` atau `Bad`.
4. Klik `Mulai Session`.
5. Scan QR unit barang satu per satu.
6. Untuk kondisi `Bad`, isi catatan kerusakan jika diminta.
7. Periksa daftar unit yang berhasil dipindai.
8. Klik `Submit Penyimpanan`.

Urutan pentingnya adalah **lokasi → kondisi → mulai session → unit barang**. Jangan memindai unit sebelum lokasi aktif.

### Tahap H — Stok dan outbound

Gunakan menu berikut setelah proses penyimpanan:

- `Gudang`: melihat isi gudang dan lokasi penyimpanan.
- `Stok`: melihat ringkasan stok produk.
- `Stock Unit`: menelusuri status satu unit barang.
- `Outbound`: membuat pengiriman unit ke gudang cabang.
- `Stock Movement`: melihat histori perpindahan unit.

Untuk latihan outbound:

1. Buka `Outbound` sebagai user gudang.
2. Pilih gudang tujuan.
3. Scan atau pilih unit yang statusnya sudah tersimpan.
4. Periksa daftar unit.
5. Submit pengiriman.
6. Verifikasi perubahan status di `Stock Unit` dan histori di `Stock Movement`.

## 6. Pembelian AI

Pembelian AI dipakai untuk mencatat satu transaksi supplier atau toko yang dapat berisi banyak produk, membaca foto produk dengan AI, mencatat DP/pembayaran, menyimpan bukti, dan memfinalisasi pembelian. Menu ini berbeda dari pembelian biasa karena input produknya dimulai dari foto tampak depan dan samping.

### Menu dan fungsi Pembelian AI

- `Pembelian` / `Daftar pembelian`: melihat semua pembelian AI, supplier/toko, invoice, keberangkatan, total, status pembayaran, dan status transaksi.
- `Pembelian AI Baru`: membuat draft transaksi baru.
- `Header pembelian`: mengubah supplier, tipe impor/lokal, keberangkatan, invoice, tanggal invoice, jatuh tempo, dan mata uang selama status masih draft.
- `Produk yang dibeli`: menambah foto produk, qty, dan harga satuan; setiap item masuk antrean analisis AI.
- `Review hasil AI`: memeriksa atau mengoreksi nama, kategori, tipe, satuan, ukuran, warna, bentuk, deskripsi, qty, dan harga; produk juga bisa dipasangkan dengan produk master yang mirip.
- `Pembayaran / DP`: mencatat pembayaran cash, transfer, credit, atau alipay beserta mata uang, kurs, tanggal, dan catatan.
- `Informasi Tambahan`: menyimpan note dan lampiran bukti seperti gambar, PDF, Office, CSV, atau TXT. Maksimal 10 lampiran, masing-masing 10 MB.
- `Tujuan & kode barang`: setelah finalisasi, menghubungkan produk ke Purchase Request approved atau mengisi gudang dan divisi tujuan agar kode barang siap untuk inbound.
- `Finalisasi Pembelian`: mengunci transaksi setelah invoice, item, review AI, dan keberangkatan impor lengkap.

### Alur lengkap Pembelian AI

1. Buka `Pembelian` lalu klik `Pembelian AI Baru`.
2. Pilih `Supplier terdaftar`, atau isi `Nama toko baru` jika supplier belum ada.
3. Pilih tipe `Impor` atau `Lokal`. Untuk impor, `Keberangkatan` wajib dipilih.
4. Pilih mata uang. Isi nomor invoice supplier, tanggal invoice, dan jatuh tempo jika tersedia.
5. Klik `Buat Draft Pembelian AI`.
6. Pada detail draft, klik `Tambah Produk`.
7. Ambil dua foto: `Front view` dan `Side view`. Letakkan penggaris Joyko 30 cm sejajar dengan produk pada kedua foto agar AI dapat memperkirakan dimensi.
8. Isi qty dan harga satuan, lalu klik `Upload & Analisis`.
9. Tunggu status analisis. Buka `Review hasil AI` setelah item selesai dianalisis.
10. Pilih produk master yang sesuai jika tersedia. Jika tidak ada, koreksi hasil AI dan lengkapi nama, kategori, tipe, satuan, ukuran, warna, bentuk, dan deskripsi.
11. Simpan hasil review. Ulangi sampai semua produk berstatus berhasil dan memiliki produk master atau hasil edit yang lengkap.
12. Pada `Pembayaran / DP`, klik `Catat DP/Pembayaran`, isi tanggal, metode, mata uang, jumlah, kurs, dan catatan.
13. Pada `Informasi Tambahan`, tulis note dan unggah bukti bila diperlukan.
14. Periksa `Grand total`, `Sudah dibayar`, `Sisa yang harus dibayar`, jumlah produk, dan progres analisis.
15. Klik `Finalisasi Pembelian` setelah sistem menampilkan pembelian siap difinalisasi.
16. Setelah finalisasi, buka `Tujuan & kode barang`. Hubungkan item ke PR approved atau pilih gudang dan divisi tujuan.
17. Lanjutkan ke proses marking code, inbound, dan penyimpanan.

### Aturan penting

- Nomor invoice supplier boleh kosong saat draft, tetapi wajib sebelum finalisasi.
- Pembelian impor wajib memiliki keberangkatan.
- Foto front dan side wajib diunggah untuk setiap produk.
- Produk yang belum direview atau masih gagal dianalisis akan mencegah finalisasi.
- Pembelian yang sudah final tidak dapat mengubah header, item, atau pembayaran seperti draft.
- Pembayaran tidak boleh melebihi total pembelian setelah dikonversi ke mata uang invoice.

## 7. Reporting dan Kalkulasi HPP

Menu `Reporting` digunakan untuk membaca hasil operasional:

- `Warehouse Stock Value`: nilai stok per gudang.
- `Branch Monthly Spending`: pengeluaran bulanan cabang berdasarkan outbound.
- `Expiring Goods`: barang yang kedaluwarsa atau mendekati kedaluwarsa.

Menu kalkulasi digunakan untuk menyiapkan dan melihat hasil biaya:

1. Siapkan `Template Kalkulasi`.
2. Siapkan `Item Kalkulasi` dan `Operand Kalkulasi`.
3. Buka hasil kalkulasi.
4. Pilih detail hasil untuk melihat rincian perhitungannya.

## 8. Checklist Latihan

- [ ] Login dengan `superadmin` dan mengenali semua menu.
- [ ] Membuka dan membandingkan PR berstatus draft, submitted, dan approved.
- [ ] Membuka batch `DEVFLOW-0001`.
- [ ] Melihat hubungan pembelian, inbound, dan stock unit.
- [ ] Membuat satu master data dengan penanda `DUMMY`.
- [ ] Membuat Purchase Request baru lalu menyimpannya sebagai draft.
- [ ] Melihat lokasi gudang dan memahami fungsi QR lokasi.
- [ ] Membaca histori satu unit di `Stock Movement`.
- [ ] Membaca tiga laporan pada menu `Reporting`.

## 9. Troubleshooting Singkat

### Tidak bisa login

- Pastikan username benar.
- Gunakan password development `password`.
- Pastikan aplikasi berjalan di port `3333`.

### Pilihan produk, supplier, atau gudang kosong

- Periksa master data terkait.
- Reload halaman setelah data master dibuat.
- Pastikan user memiliki hak akses menu tersebut.

### QR tidak terbaca

- Pastikan kode diketik persis jika scanner tidak tersedia.
- Pastikan QR lokasi diproses sebelum QR unit pada Penyimpanan.
- Pastikan unit belum dipakai pada outbound atau sesi lain.

### Data transaksi tidak muncul

- Hapus filter pencarian.
- Klik `Reset` bila tersedia.
- Periksa halaman berikutnya pada tabel.

## 10. Menjalankan Ulang Data Dummy

Seeder development dapat dijalankan dari root project:

```bash
node ace db:seed --files database/seeders/development_seeder.ts
```

Seeder ini mempertahankan data yang sudah ada pada sebagian besar master data dan tidak membuat ulang alur transaksi development jika batch `DEVFLOW-*` sudah ditemukan. Gunakan hanya pada database development.

## 11. Catatan untuk Pengguna

Gunakan data dummy untuk belajar urutan proses dan memahami hubungan antar-menu. Untuk data perusahaan yang sebenarnya, pastikan user, supplier, produk, gudang, harga, kuantitas, dan dokumen transaksi telah diverifikasi sebelum disimpan.
