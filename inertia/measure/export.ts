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

export const extraHeaders = ['VARIAN', 'WARNA', 'KODE_VARIAN'] as const

const kindLabels: Record<string, string> = {
  length: 'Panjang',
  width: 'Lebar',
  height: 'Tinggi',
  diameter: 'Diameter',
  custom: 'Ukuran',
}

function measurementMm(itemId: string, kind: string, measurements: CaptureMeasurement[]) {
  const result = measurements.find(
    (value) => value.itemId === itemId && value.kind === kind && value.quality !== 'needs_review'
  )
  const mm = result?.correctedMm ?? result?.measuredMm
  return mm === null || mm === undefined ? null : Number(mm)
}

function itemMm(item: CaptureItem, kind: string, measurements: CaptureMeasurement[]) {
  const direct = (item as unknown as Record<string, unknown>)[`${kind}Mm`]
  if (direct !== null && direct !== undefined && Number.isFinite(Number(direct)))
    return Number(direct)
  return measurementMm(item.id, kind, measurements)
}

function cm(value: number | null) {
  return value === null ? null : value / 10
}

function formatCm(value: number) {
  return Number(value.toFixed(2)).toString().replace('.', ',')
}

function dimensionText(item: CaptureItem, measurements: CaptureMeasurement[]) {
  const length = cm(itemMm(item, 'length', measurements))
  const width = cm(itemMm(item, 'width', measurements))
  const height = cm(itemMm(item, 'height', measurements))
  const diameter = cm(itemMm(item, 'diameter', measurements))
  if (length !== null && width !== null && height !== null)
    return `${formatCm(length)} x ${formatCm(width)} x ${formatCm(height)}`
  if (length !== null && width !== null) return `${formatCm(length)} x ${formatCm(width)}`
  if (diameter !== null && length === null && width === null && height === null)
    return `Ø ${formatCm(diameter)}`
  return (
    measurements
      .filter((value) => value.itemId === item.id && value.quality !== 'needs_review')
      .map(
        (value) =>
          `${value.label || kindLabels[value.kind] || value.kind}: ${(
            (value.correctedMm ?? value.measuredMm ?? 0) / 10
          ).toLocaleString('id-ID', { maximumFractionDigits: 2 })} cm`
      )
      .join('; ') || null
  )
}

function cbm(item: CaptureItem, measurements: CaptureMeasurement[]) {
  const length = cm(itemMm(item, 'length', measurements))
  const width = cm(itemMm(item, 'width', measurements))
  const height = cm(itemMm(item, 'height', measurements))
  if (length === null || width === null || height === null) return null
  return (length * width * height) / 1_000_000
}

export function makeWorkbook(
  visit: Visit,
  items: CaptureItem[],
  photos: CapturePhoto[],
  measurements: CaptureMeasurement[],
  categories: { id: string; name: string }[] = []
) {
  const headers = [...excelHeaders, ...extraHeaders]
  const rows: (string | number | null)[][] = [
    ['PT. Derma Sembilan Indonesia'],
    ['Pembelian Barang Luar Negeri'],
    [],
    [],
    [],
    headers,
  ]
  items
    .filter((item) => item.visitId === visit.id)
    .forEach((item, index) => {
      const row: (string | number | null)[] = Array(headers.length).fill(null)
      const qty = Number(item.qty ?? 0)
      const price = Number(item.pricePerUnit ?? 0)
      const mouldPrice = item.mouldPrice === null ? 0 : Number(item.mouldPrice ?? 0)
      const mouldQty = item.mouldQty === null ? 0 : Number(item.mouldQty ?? 0)
      const mouldTotal = mouldPrice * mouldQty
      const discount = Number(item.discount ?? 0)
      const shipping = Number(item.shippingCost ?? 0)
      const categoryName = categories.find((category) => category.id === item.categoryId)?.name
      row[0] = index + 1
      row[1] = visit.picName || null
      row[2] = visit.batchNumber || null
      row[3] = item.code || item.variantCode || null
      row[4] = visit.region || null
      row[5] = visit.warehouseName || null
      row[6] = visit.divisionName || null
      row[7] = categoryName || null
      row[8] = item.typeName || null
      row[9] = item.notes || null
      row[10] = visit.supplierInvoiceNumber || null
      row[11] = visit.supplierInvoiceNumber || null
      row[12] = visit.invoiceDate || null
      row[13] = item.tradeName || null
      row[14] = item.name
      row[15] = item.verificationStatus || null
      row[16] =
        photos
          .filter((photo) => photo.itemId === item.id)
          .map((photo) => `${item.id}_${photo.side}.jpg`)
          .join('; ') || null
      row[17] = item.description || item.notes || null
      row[18] = visit.supplierName || null
      row[19] = visit.supplierAddress || null
      row[20] = visit.supplierPhone || null
      row[21] = visit.supplierContact || null
      row[22] = visit.supplierCity || null
      row[23] = item.currency || visit.currency || null
      row[24] = qty
      row[25] = item.unit || null
      row[26] = price
      row[27] = qty * price
      row[28] = item.mouldPrice ?? null
      row[29] = item.mouldQty ?? null
      row[30] = mouldTotal || null
      row[31] = item.discount ?? null
      row[32] = item.shippingCost ?? null
      row[33] = Math.max(0, qty * price + mouldTotal + shipping - discount)
      row[34] = item.forwarder || null
      row[35] = item.designLink || null
      row[40] = cbm(item, measurements)
      row[42] = item.reorderCode || null
      row[49] = dimensionText(item, measurements)
      row[61] = item.variantGroup || null
      row[62] = item.variantLabel || null
      row[63] = item.variantCode || null
      rows.push(row)
    })
  const workbook = XLSX.utils.book_new()
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  sheet['!cols'] = headers.map((heading) => ({
    wch: Math.min(45, Math.max(12, heading.length + 2)),
  }))
  XLSX.utils.book_append_sheet(workbook, sheet, 'Sheet1')
  return workbook
}

export function downloadWorkbook(
  visit: Visit,
  items: CaptureItem[],
  photos: CapturePhoto[],
  measurements: CaptureMeasurement[],
  categories: { id: string; name: string }[] = []
) {
  const workbook = makeWorkbook(visit, items, photos, measurements, categories)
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
