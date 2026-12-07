import * as XLSX from 'xlsx'
import JSZip from 'jszip'
import type { CaptureItem, CaptureMeasurement, CapturePhoto, Visit } from './store'

export const excelHeaders = [
  'NO',
  'PIC_PEMILIK BARANG',
  'BATCH',
  'KODE_DATA_PEMBAYARAN',
  'REGION',
  'GUDANG',
  'DIVISI',
  'KATEGORI_BARANG',
  'JENIS_BARANG',
  'KETERANGAN',
  'NOTA/PI/INTERAL',
  'NO_PERFORMA INV',
  'DATE',
  'NAMA_DAGANG',
  'NAMA_BARANG',
  'VERIFIKASI_BARANG_DATANG',
  'PICTURE',
  'DESKRIPSI_BARANG',
  'SUPPLIER',
  'ADDRESS',
  'KONTAK_SUPPLIER',
  'NAMA_KONTAK_SUPPLIER',
  'KOTA',
  'MATA_UANG',
  'QTY',
  'SATUAN',
  'HARGA_SATUAN (VALAS)',
  'TOTAL_HARGA (VALAS)',
  'HARGA_MOULD (VALAS) (JIKA ADA)',
  'JUMLAH_MOULD',
  'TOTAL_HARGA_MOULDING (VALAS)',
  'DISC (VALAS)',
  'ONGKIR (VALAS)',
  'TOTAL _HARGA_KESELURUHAN (VALAS)',
  'FORWARDER',
  'LINK_DESIGN',
  'STATUS_PEMBAYARAN',
  'STATUS_BARANG',
  'TGL PENGIRIMAN DARI REGION',
  'TGL SAMPAI DI GUDANG IMPORT',
  'CBM',
  'STATUS_BARANG_PEMBELIAN',
  'KODE_REORDER',
  'TANGGAL_KEDATANGAN_GUDANG',
  'KLOTER_KEDATANGAN_GUDANG',
  'NOMOR_KARTON_GUDANG',
  'UKURAN_KARTON_GUDANG',
  'QTY PER KARTON',
  'JUMLAH KARTON',
  'DIMENSI BARANG',
  'NAMA_BARANG_GUDANG',
  'STATUS_PEMBELIAN',
  'PIC_GUDANG',
  'JUMLAH_GUDANG',
  'REJECT_GUDANG',
  'KETERANGAN_REJECT',
  'TOTAL_AKHIR_GUDANG',
  'SELISIH PEMBELIAN_KEDATANGAN',
  'STATUS_DISTRIBUSI_BARANG',
  'KETERANGAN_GUDANG',
  'TOTAL_AKHIR_GUDANG2',
] as const

const kindLabels: Record<string, string> = {
  length: 'Panjang',
  width: 'Lebar',
  height: 'Tinggi',
  diameter: 'Diameter',
  custom: 'Ukuran',
}

function dimension(itemId: string, kind: string, measurements: CaptureMeasurement[]) {
  const result = measurements.find(
    (value) => value.itemId === itemId && value.kind === kind && value.quality !== 'needs_review'
  )
  const mm = result?.correctedMm ?? result?.measuredMm
  return mm === null || mm === undefined ? null : mm / 10
}

export function makeWorkbook(
  visit: Visit,
  items: CaptureItem[],
  photos: CapturePhoto[],
  measurements: CaptureMeasurement[]
) {
  const rows: (string | number | null)[][] = [
    ['PT. Derma Sembilan Indonesia'],
    ['Pembelian Barang Luar Negeri'],
    [],
    [],
    [],
    [...excelHeaders],
  ]
  items
    .filter((item) => item.visitId === visit.id)
    .forEach((item, index) => {
      const row: (string | number | null)[] = Array(excelHeaders.length).fill(null)
      const length = dimension(item.id, 'length', measurements)
      const width = dimension(item.id, 'width', measurements)
      const height = dimension(item.id, 'height', measurements)
      row[0] = index + 1
      row[3] = item.code || null
      row[9] = item.notes || null
      row[14] = item.name
      row[16] =
        photos
          .filter((photo) => photo.itemId === item.id)
          .map((photo) => `${item.id}_${photo.side}.jpg`)
          .join('; ') || null
      row[17] = item.notes || null
      row[18] = visit.supplierName || null
      row[24] = item.qty
      row[26] = item.pricePerUnit
      row[27] = item.qty * item.pricePerUnit
      row[33] = item.qty * item.pricePerUnit
      row[40] = length && width && height ? (length * width * height) / 1_000_000 : null
      row[49] = [length, width, height].every((value) => value !== null && value !== undefined)
        ? [length, width, height].map((value) => String(value).replace('.', ',')).join(' x ')
        : measurements
            .filter((value) => value.itemId === item.id && value.quality !== 'needs_review')
            .map(
              (value) =>
                `${value.label || kindLabels[value.kind] || value.kind}: ${((value.correctedMm ?? value.measuredMm ?? 0) / 10).toLocaleString('id-ID')} cm`
            )
            .join('; ') || null
      rows.push(row)
    })
  const workbook = XLSX.utils.book_new()
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  sheet['!cols'] = excelHeaders.map((heading) => ({
    wch: Math.min(45, Math.max(12, heading.length + 2)),
  }))
  XLSX.utils.book_append_sheet(workbook, sheet, 'Sheet1')
  return workbook
}

export function downloadWorkbook(
  visit: Visit,
  items: CaptureItem[],
  photos: CapturePhoto[],
  measurements: CaptureMeasurement[]
) {
  const workbook = makeWorkbook(visit, items, photos, measurements)
  const data = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })
  const url = URL.createObjectURL(
    new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `ukur-barang-${visit.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.xlsx`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export async function downloadPhotoArchive(
  visit: Visit,
  items: CaptureItem[],
  photos: CapturePhoto[]
) {
  const validItems = new Set(
    items.filter((item) => item.visitId === visit.id).map((item) => item.id)
  )
  const zip = new JSZip()
  let count = 0
  for (const photo of photos.filter((entry) => validItems.has(entry.itemId))) {
    let blob = photo.blob
    if (!blob && photo.remotePath && navigator.onLine) {
      const response = await fetch(photo.remotePath, { credentials: 'same-origin' })
      if (response.ok) blob = await response.blob()
    }
    if (!blob) continue
    zip.file(`${photo.itemId}_${photo.side}.jpg`, blob)
    count += 1
  }
  if (!count) throw new Error('Tidak ada foto yang tersedia di perangkat untuk diekspor.')
  const archive = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  const url = URL.createObjectURL(archive)
  const link = document.createElement('a')
  link.href = url
  link.download = `foto-ukur-${visit.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.zip`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return count
}
