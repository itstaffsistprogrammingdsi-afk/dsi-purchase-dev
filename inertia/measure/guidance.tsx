import { Camera, CheckCircle2, CloudOff, RefreshCw, Ruler } from 'lucide-react'

export function Guide({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className="guide-backdrop" role="dialog" aria-modal="true" aria-labelledby="guide-title">
      <div className="guide-card">
        <div className="guide-head">
          <div>
            <p className="eyebrow">PANDUAN CEPAT</p>
            <h2 id="guide-title">Ukur barang dalam 5 langkah</h2>
          </div>
          <button className="text-button" onClick={onClose} aria-label="Tutup panduan">
            Tutup
          </button>
        </div>
        <ol className="guide-steps">
          <li>
            <span className="guide-icon">
              <Ruler size={18} />
            </span>
            <div>
              <strong>Buat sesi kunjungan</strong>
              <p>Isi nama toko/supplier. Detail batch, invoice, dan gudang boleh menyusul.</p>
            </div>
          </li>
          <li>
            <span className="guide-icon">
              <Camera size={18} />
            </span>
            <div>
              <strong>Foto 6 sisi</strong>
              <p>
                Letakkan KTP/kartu di dekat barang, sejajar bidang yang difoto. Ambil depan,
                belakang, kiri, kanan, atas, dan bawah. Sisi boleh dilewati.
              </p>
            </div>
          </li>
          <li>
            <span className="guide-icon">
              <Ruler size={18} />
            </span>
            <div>
              <strong>Tandai kartu dan ukuran</strong>
              <p>
                Sentuh 4 sudut kartu searah jarum jam, lalu 2 titik ujung barang. Geser titik bila
                perlu, lalu tekan Hitung.
              </p>
            </div>
          </li>
          <li>
            <span className="guide-icon">
              <CheckCircle2 size={18} />
            </span>
            <div>
              <strong>Simpan & cek hasil</strong>
              <p>
                Periksa angka dan foto. Isi koreksi manual bila perlu. Data langsung tersimpan di
                perangkat.
              </p>
            </div>
          </li>
          <li>
            <span className="guide-icon">
              <CloudOff size={18} />
            </span>
            <div>
              <strong>Tetap jalan tanpa internet</strong>
              <p>
                Semua sesi, foto, dan ukuran tersimpan lokal. Saat kembali online, tekan
                Sinkronkan. Foto yang sudah terkonfirmasi di server akan dibersihkan dari perangkat.
              </p>
            </div>
          </li>
        </ol>
        <div className="guide-note">
          <RefreshCw size={16} />
          <span>
            Buka aplikasi sekali saat online untuk memasang mode offline. Setelah itu aplikasi
            dapat dipakai tanpa sinyal.
          </span>
        </div>
        <button className="primary full" onClick={onClose}>
          Mengerti, mulai ukur
        </button>
      </div>
    </div>
  )
}
