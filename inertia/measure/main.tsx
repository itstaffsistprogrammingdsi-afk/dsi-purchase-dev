import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import imageCompression from 'browser-image-compression'
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  CloudOff,
  Copy,
  Download,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  Sparkles,
  Wifi,
} from 'lucide-react'
import axiosIns from '~/helpers/axios'
import { measureOnPlane, type Point } from './geometry'
import { downloadWorkbook, downloadPhotoArchive } from './export'
import {
  all,
  clearSyncedPhotoBlobs,
  localPhotoBytes,
  put,
  type CachedCategory,
  type CachedMaster,
  type CaptureItem,
  type CaptureMeasurement,
  type CapturePhoto,
  type MeasureKind,
  type ReferenceObject,
  type Side,
  type Visit,
} from './store'
import {
  itemFromServer,
  measurementFromServer,
  pullFromServer,
  syncAll,
  visitFromServer,
} from './sync'
import { Guide } from './guidance'
import { ItemDetails } from './item_fields'
import { StorageMeter } from './storage_meter'
import { VisitFields, emptyVisitHeader, type VisitHeader } from './visit_fields'
import './measure.css'

const root = document.getElementById('measure-root')!
const ownerId = root.dataset.userId!
const query = new URLSearchParams(window.location.search)
const embedded = query.get('embedded') === '1'
const linkedPurchaseId = query.get('purchaseId')
const purchaseNumber = query.get('purchaseNumber') ?? ''
const purchaseSupplierName = query.get('supplierName') ?? ''
const isIpad =
  /iPad/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const purchaseHeader = {
  supplierAddress: query.get('supplierAddress') ?? '',
  supplierCity: query.get('supplierCity') ?? '',
  supplierInvoiceNumber: query.get('supplierInvoiceNumber') ?? '',
  invoiceDate: query.get('invoiceDate') ?? '',
  currency: query.get('currency') ?? '',
  exchangeRate: query.get('exchangeRate') ? Number(query.get('exchangeRate')) : null,
  batchNumber: query.get('batchNumber') ?? '',
  picName: query.get('picName') ?? '',
  region: query.get('region') ?? '',
  warehouseName: query.get('warehouseName') ?? '',
  divisionName: query.get('divisionName') ?? '',
}

if (!import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) =>
      Promise.all(registrations.map((registration) => registration.unregister()))
    )
    .catch(() => undefined)
  caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys.filter((key) => key.startsWith('dsi-measure-shell-')).map((key) => caches.delete(key))
      )
    )
    .catch(() => undefined)
}

const sides: { id: Side; label: string }[] = [
  { id: 'front', label: 'Depan' },
  { id: 'back', label: 'Belakang' },
  { id: 'left', label: 'Kiri' },
  { id: 'right', label: 'Kanan' },
  { id: 'top', label: 'Atas' },
  { id: 'bottom', label: 'Bawah' },
]
const kinds: { id: MeasureKind; label: string }[] = [
  { id: 'length', label: 'Panjang' },
  { id: 'width', label: 'Lebar' },
  { id: 'height', label: 'Tinggi' },
  { id: 'diameter', label: 'Diameter' },
  { id: 'custom', label: 'Lainnya' },
]
const preset = { name: 'KTP / kartu ATM', widthMm: 85.6, heightMm: 54 }

function useObjectUrl(blob?: Blob, remotePath?: string) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (blob) {
      const next = URL.createObjectURL(blob)
      setUrl(next)
      return () => URL.revokeObjectURL(next)
    }
    setUrl(remotePath || '')
  }, [blob, remotePath])
  return url
}

function PhotoPreview({ photo }: { photo: CapturePhoto }) {
  const url = useObjectUrl(photo.blob, photo.remotePath)
  return url ? <img src={url} alt={`Foto sisi ${photo.side}`} loading="lazy" /> : null
}

function PhotoThumbnail({ photo }: { photo: CapturePhoto }) {
  const url = useObjectUrl(photo.blob, photo.remotePath)
  return url ? <img src={url} alt="" loading="lazy" /> : <span>Foto</span>
}

function likelyBlurry(image: HTMLImageElement) {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 80
    canvas.height = 80
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    context.drawImage(image, 0, 0, 80, 80)
    const pixels = context.getImageData(0, 0, 80, 80).data
    const gray = (x: number, y: number) => {
      const index = (y * 80 + x) * 4
      return (pixels[index] + pixels[index + 1] + pixels[index + 2]) / 3
    }
    let sum = 0
    let squares = 0
    let count = 0
    for (let y = 1; y < 79; y += 2)
      for (let x = 1; x < 79; x += 2) {
        const laplace =
          4 * gray(x, y) - gray(x - 1, y) - gray(x + 1, y) - gray(x, y - 1) - gray(x, y + 1)
        sum += laplace
        squares += laplace * laplace
        count++
      }
    return squares / count - (sum / count) ** 2 < 12
  } catch {
    return false
  }
}

function conflictDescription(
  name: 'visits' | 'items' | 'measurements',
  row: Record<string, unknown>
) {
  if (name === 'items')
    return `${row.name ?? 'Barang'} · Kode ${row.code || '—'} · Qty ${row.qty ?? '—'} · Harga ${row.pricePerUnit ?? row.price_per_unit ?? '—'}`
  if (name === 'measurements')
    return `${row.kind ?? 'Ukuran'}: ${row.correctedMm ?? row.corrected_mm ?? row.measuredMm ?? row.measured_mm ?? 'belum diukur'} mm`
  return String(row.name ?? 'Sesi kunjungan')
}

function newId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16)
    const value = character === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

function formatBytes(bytes: number) {
  if (!bytes) return '0 MB'
  const mb = bytes / 1048576
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`
}

const itemDefaults = newItem('', '', {})

function newVisitDefaults(): Visit {
  return {
    id: '',
    ownerId: '',
    ...emptyVisitHeader,
    name: '',
    notes: '',
    version: 0,
    dirty: false,
    syncState: 'local',
    updatedAt: 0,
  }
}

function newItem(ownerId: string, visitId: string, partial: Partial<CaptureItem>): CaptureItem {
  return {
    id: newId(),
    ownerId,
    visitId,
    name: '',
    code: '',
    notes: '',
    categoryId: null,
    productId: null,
    typeId: null,
    typeName: '',
    tradeName: '',
    description: '',
    unit: '',
    variantGroup: '',
    variantLabel: '',
    variantCode: '',
    lengthMm: null,
    widthMm: null,
    heightMm: null,
    diameterMm: null,
    currency: '',
    discount: null,
    mouldPrice: null,
    mouldQty: null,
    shippingCost: null,
    forwarder: '',
    reorderCode: '',
    verificationStatus: '',
    designLink: '',
    qty: 1,
    pricePerUnit: 0,
    purchaseId: null,
    version: 0,
    dirty: true,
    syncState: 'pending',
    updatedAt: Date.now(),
    ...partial,
  }
}

function App() {
  const [visits, setVisits] = useState<Visit[]>([])
  const [items, setItems] = useState<CaptureItem[]>([])
  const [photos, setPhotos] = useState<CapturePhoto[]>([])
  const [measurements, setMeasurements] = useState<CaptureMeasurement[]>([])
  const [visitId, setVisitId] = useState<string | null>(null)
  const [itemId, setItemId] = useState<string | null>(null)
  const [side, setSide] = useState<Side>('front')
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null)
  const [online, setOnline] = useState(navigator.onLine)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'incomplete' | 'complete'>('all')
  const [visibleItemCount, setVisibleItemCount] = useState(50)
  const listSentinelRef = useRef<HTMLDivElement>(null)
  const [newVisit, setNewVisit] = useState(false)
  const [visitName, setVisitName] = useState('')
  const [newItemName, setNewItemName] = useState('')
  const [purchases, setPurchases] = useState<{ id: string; internalNumber: string }[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [masters, setMasters] = useState<CachedMaster[]>([])
  const [references, setReferences] = useState<ReferenceObject[]>([])
  const [usage, setUsage] = useState('')
  const [photoUsage, setPhotoUsage] = useState({ count: 0, bytes: 0 })
  const [storagePercent, setStoragePercent] = useState(0)
  const [visitHeader, setVisitHeader] = useState<VisitHeader>(emptyVisitHeader)
  const [visitDraft, setVisitDraft] = useState<Visit | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const autoAttemptedKey = useRef('')
  const itemSaveQueue = useRef<Promise<void>>(Promise.resolve())
  const synchronizeRef = useRef<() => Promise<void>>(async () => undefined)

  async function reload() {
    const [v, i, p, m, c, r, masterRows] = await Promise.all([
      all<Visit>('visits', ownerId),
      all<CaptureItem>('items', ownerId),
      all<CapturePhoto>('photos', ownerId),
      all<CaptureMeasurement>('measurements', ownerId),
      all<CachedCategory>('categories', ownerId),
      all<ReferenceObject>('references', ownerId),
      all<CachedMaster>('masters', ownerId),
    ])
    setVisits(
      v
        .map((row) => ({ ...newVisitDefaults(), ...row }))
        .sort((a, b) => b.updatedAt - a.updatedAt)
    )
    setItems(
      i
        .map((row) => ({ ...itemDefaults, ...row }))
        .sort((a, b) => b.updatedAt - a.updatedAt)
    )
    setPhotos(p)
    setMeasurements(m)
    setCategories(c)
    setReferences(r)
    setMasters(masterRows)
    const localBytes = localPhotoBytes(p)
    setPhotoUsage({ count: p.filter((photo) => photo.blob).length, bytes: localBytes })
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate()
      const used = estimate.usage ?? 0
      const quota = estimate.quota ?? 0
      setUsage(
        `${(used / 1048576).toFixed(1)} MB${quota ? ` / ${(quota / 1048576).toFixed(0)} MB` : ''}`
      )
      setStoragePercent(quota ? (used / quota) * 100 : 0)
      if (quota && used / quota > 0.8)
        setMessage('Ruang penyimpanan hampir penuh. Ekspor data dan foto sebelum melanjutkan.')
    }
  }

  useEffect(() => {
    reload().catch(() =>
      setMessage('Penyimpanan lokal tidak tersedia. Periksa mode privat atau pengaturan browser.')
    )
    if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker
        .register('/measure-sw.js')
        .then(async () => {
          const registration = await navigator.serviceWorker.ready
          const urls = new Set(
            performance.getEntriesByType('resource').map((entry) => entry.name)
          )
          urls.add('/measure.webmanifest')
          urls.add('/android-chrome-192x192.png')
          urls.add('/android-chrome-512x512.png')
          try {
            const manifest = await fetch('/assets/manifest.json').then((response) =>
              response.ok ? response.json() : null
            )
            for (const entry of Object.values(manifest ?? {}) as {
              file?: string
              css?: string[]
              assets?: string[]
            }[]) {
              if (entry.file) urls.add(`/assets/${entry.file}`)
              for (const css of entry.css ?? []) urls.add(`/assets/${css}`)
              for (const asset of entry.assets ?? []) urls.add(`/assets/${asset}`)
            }
          } catch {
            // Manifest is optional; the runtime cache still covers loaded assets.
          }
          window.setTimeout(() => {
            registration.active?.postMessage({ type: 'CACHE_ASSETS', urls: [...urls] })
          }, 800)
        })
        .catch(() =>
          setMessage('Aplikasi offline belum tersimpan. Buka kembali saat online untuk memasang.')
        )
    }
    navigator.storage?.persist?.().catch(() => undefined)
    if (navigator.onLine)
      pullFromServer(ownerId)
        .then(({ purchases: draft, categories: master }) => {
          setPurchases(draft)
          setCategories(master)
          reload()
        })
        .catch((error) => {
          const status = (error as { response?: { status?: number } }).response?.status
          if (status === 401 || status === 403)
            setMessage(
              'Sesi masuk berakhir. Data lokal tetap ada; masuk kembali sebelum sinkronisasi.'
            )
        })
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  useEffect(() => {
    if (!online) return
    const timer = window.setTimeout(() => {
      synchronizeRef.current().catch(() => undefined)
    }, 1200)
    return () => clearTimeout(timer)
  }, [online])

  async function synchronize() {
    if (busy || !navigator.onLine) return
    setBusy(true)
    try {
      const cleaned = await syncAll(ownerId, reload)
      const { purchases: draft, categories: master } = await pullFromServer(ownerId)
      setPurchases(draft)
      setCategories(master)
      await reload()
      setMessage(
        cleaned.count
          ? `Data tersinkron. ${cleaned.count} foto lokal (${formatBytes(cleaned.bytes)}) dibersihkan dari perangkat.`
          : 'Data tersinkron.'
      )
    } catch (error) {
      const detail = (error as { response?: { data?: { message?: string } } }).response?.data
        ?.message
      setMessage(
        detail ||
          (error as Error).message ||
          'Sinkronisasi gagal. Data lokal tetap aman; coba lagi saat koneksi stabil.'
      )
    } finally {
      setBusy(false)
    }
  }
  synchronizeRef.current = synchronize

  useEffect(() => {
    if (!linkedPurchaseId) return
    let cancelled = false
    const prepare = async () => {
      const rows = await all<Visit>('visits', ownerId)
      const visitName = purchaseNumber ? `Ukur ${purchaseNumber}` : 'Ukur pembelian'
      const existing = rows.find((row) => row.name === visitName)
      if (existing) {
        if (!cancelled) setVisitId(existing.id)
        return
      }
      const visit: Visit = {
        ...newVisitDefaults(),
        id: newId(),
        ownerId,
        name: visitName,
        supplierName: purchaseSupplierName,
        supplierAddress: purchaseHeader.supplierAddress,
        supplierCity: purchaseHeader.supplierCity,
        supplierInvoiceNumber: purchaseHeader.supplierInvoiceNumber,
        invoiceDate: purchaseHeader.invoiceDate,
        currency: purchaseHeader.currency,
        exchangeRate: purchaseHeader.exchangeRate,
        batchNumber: purchaseHeader.batchNumber,
        picName: purchaseHeader.picName,
        region: purchaseHeader.region,
        warehouseName: purchaseHeader.warehouseName,
        divisionName: purchaseHeader.divisionName,
        notes: purchaseNumber ? `Pembelian ${purchaseNumber}` : '',
        dirty: true,
        syncState: 'pending',
        updatedAt: Date.now(),
      }
      await put('visits', visit)
      if (!cancelled) {
        await reload()
        setVisitId(visit.id)
      }
    }
    prepare().catch(() =>
      setMessage('Gagal menyiapkan sesi ukur untuk pembelian ini. Coba tutup dan buka lagi.')
    )
    return () => {
      cancelled = true
    }
  }, [linkedPurchaseId, purchaseNumber, purchaseSupplierName])

  async function finishEmbedded() {
    try {
      if (online && pending) await synchronize()
    } catch {
      // Data lokal tetap aman; parent akan refresh saat sinkronisasi berikutnya.
    }
    if (window.parent !== window)
      window.parent.postMessage({ type: 'measure:done' }, window.location.origin)
  }

  async function cleanupPhotos() {
    if (busy) return
    setBusy(true)
    try {
      const cleaned = await clearSyncedPhotoBlobs(ownerId)
      await reload()
      setMessage(
        cleaned.count
          ? `${cleaned.count} foto tersinkron (${formatBytes(cleaned.bytes)}) dibersihkan dari perangkat.`
          : 'Belum ada foto tersinkron yang perlu dibersihkan.'
      )
    } catch {
      setMessage('Gagal membersihkan foto. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  async function createVisit() {
    if (!visitName.trim()) return setMessage('Isi nama sesi kunjungan.')
    const now = Date.now()
    const visit: Visit = {
      id: newId(),
      ownerId,
      ...visitHeader,
      name: visitName.trim(),
      supplierName: visitHeader.supplierName,
      notes: '',
      version: 0,
      dirty: true,
      syncState: 'pending',
      updatedAt: now,
    }
    await put('visits', visit)
    await reload()
    setVisitId(visit.id)
    setNewVisit(false)
    setVisitName('')
    setVisitHeader(emptyVisitHeader)
  }

  async function createItem() {
    if (!visitId || !newItemName.trim()) return setMessage('Isi nama barang.')
    const item = newItem(ownerId, visitId, {
      name: newItemName.trim(),
      purchaseId: linkedPurchaseId,
    })
    await put('items', item)
    await reload()
    setItemId(item.id)
    setSelectedPhotoId(null)
    setNewItemName('')
  }

  async function saveVisit(partial: Partial<Visit>) {
    if (!visit) return
    const next: Visit = {
      ...visit,
      ...partial,
      dirty: true,
      syncState: 'pending',
      updatedAt: Date.now(),
    }
    await put('visits', next)
    await reload()
  }

  async function duplicateItem(source: CaptureItem) {
    const copy: CaptureItem = {
      ...source,
      id: newId(),
      purchaseId: source.purchaseId ?? linkedPurchaseId,
      version: 0,
      dirty: true,
      syncState: 'pending',
      conflictServer: undefined,
      updatedAt: Date.now(),
    }
    await put('items', copy)
    await reload()
    setItemId(copy.id)
    setSelectedPhotoId(null)
    setMessage('Barang diduplikat. Ubah nama/warna, lalu foto ulang.')
  }

  function saveItem(partial: Partial<CaptureItem>) {
    const id = itemId
    if (!id) return Promise.resolve()
    const task = itemSaveQueue.current
      .then(async () => {
        const rows = await all<CaptureItem>('items', ownerId)
        const current = rows.find((item) => item.id === id)
        if (!current) return
        const next: CaptureItem = {
          ...current,
          ...partial,
          dirty: true,
          syncState: 'pending',
          updatedAt: Date.now(),
        }
        await put('items', next)
        await reload()
      })
      .catch(() => undefined)
    itemSaveQueue.current = task
    return task
  }

  async function savePhoto(file: File, chosenSide: Side) {
    if (!itemId) return
    try {
      const options = {
        maxSizeMB: 1.2,
        maxWidthOrHeight: 1800,
        useWebWorker: true,
        fileType: 'image/jpeg',
      } as const
      const compressed = await imageCompression(file, options).catch(() =>
        imageCompression(file, { ...options, useWebWorker: false })
      )
      const next: CapturePhoto = {
        id: newId(),
        ownerId,
        itemId,
        side: chosenSide,
        blob: compressed,
        version: 0,
        dirty: true,
        syncState: 'pending',
        updatedAt: Date.now(),
      }
      await put('photos', next)
      await reload()
      setSide(chosenSide)
      setSelectedPhotoId(next.id)
      setMessage('Foto tambahan tersimpan di perangkat. Ukuran foto sebelumnya tetap tersimpan.')
    } catch {
      setMessage('Foto tidak dapat disimpan. Periksa ruang penyimpanan atau pilih foto lain.')
    }
  }

  async function link(item: CaptureItem, purchaseId: string) {
    if (!online) return setMessage('Tautkan ke draft pembelian setelah perangkat online.')
    if (item.dirty) return setMessage('Sinkronkan barang terlebih dahulu sebelum menautkan.')
    try {
      await axiosIns.post(`/api/measure/items/${item.id}/link`, { purchaseId })
      await put('items', { ...item, purchaseId, updatedAt: Date.now() })
      await reload()
      setMessage('Barang tertaut ke draft pembelian.')
    } catch (error) {
      setMessage(
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Gagal menautkan barang. Pilih kategori atau produk master di draft pembelian.'
      )
    }
  }

  async function resolveConflict(
    name: 'visits' | 'items' | 'measurements',
    id: string,
    useLocal: boolean
  ) {
    if (!online) return setMessage('Resolusi konflik memerlukan koneksi.')
    try {
      const result = await axiosIns.get('/api/measure/bootstrap')
      const server = result.data[name].find((entry: { id: string }) => entry.id === id)
      if (!server) return setMessage('Versi server tidak ditemukan.')
      if (useLocal) {
        const local =
          name === 'visits'
            ? visits.find((row) => row.id === id)
            : name === 'items'
              ? items.find((row) => row.id === id)
              : measurements.find((row) => row.id === id)
        if (local)
          await put(name, {
            ...local,
            version: server.version,
            syncState: 'pending',
            dirty: true,
            updatedAt: Date.now(),
          })
        await reload()
        await synchronize()
      } else {
        if (name === 'visits')
          await put('visits', visitFromServer(ownerId, server as Record<string, unknown>))
        if (name === 'items')
          await put('items', itemFromServer(ownerId, server as Record<string, unknown>))
        if (name === 'measurements')
          await put(
            'measurements',
            measurementFromServer(ownerId, server as Record<string, unknown>)
          )
        await reload()
      }
    } catch {
      setMessage('Gagal memuat versi server. Coba lagi saat koneksi stabil.')
    }
  }

  const visit = visits.find((row) => row.id === visitId)
  const item = items.find((row) => row.id === itemId)
  const unitNames = useMemo(
    () =>
      Array.from(
        new Map(
          masters
            .filter((master) => master.kind === 'unit')
            .map((unit) => [unit.name.trim().toLowerCase(), unit.name.trim()])
        ).values()
      ).filter(Boolean),
    [masters]
  )
  const currentVisitItems = useMemo(
    () => items.filter((row) => row.visitId === visitId),
    [items, visitId]
  )
  const itemNumberById = useMemo(
    () => new Map(currentVisitItems.map((row, index) => [row.id, index + 1])),
    [currentVisitItems]
  )
  const photoCountByItem = useMemo(() => {
    const counts = new Map<string, number>()
    for (const photo of photos) counts.set(photo.itemId, (counts.get(photo.itemId) ?? 0) + 1)
    return counts
  }, [photos])
  const measurementCountByItem = useMemo(() => {
    const counts = new Map<string, number>()
    for (const measurement of measurements)
      counts.set(measurement.itemId, (counts.get(measurement.itemId) ?? 0) + 1)
    return counts
  }, [measurements])
  const measuredItemIds = useMemo(
    () => new Set(measurements.map((measurement) => measurement.itemId)),
    [measurements]
  )
  const visitItems = useMemo(
    () =>
      currentVisitItems.filter(
        (row) =>
          row.name.toLowerCase().includes(search.toLowerCase()) &&
          (filter === 'all' ||
            (filter === 'complete'
              ? measuredItemIds.has(row.id)
              : !measuredItemIds.has(row.id)))
      ),
    [currentVisitItems, search, filter, measuredItemIds]
  )
  const visibleVisitItems = visitItems.slice(0, visibleItemCount)
  const cleanupCandidates = photos.filter(
    (row) => row.blob && row.syncState === 'synced' && row.remotePath
  )
  const cleanupBytes = cleanupCandidates.reduce(
    (total, row) => total + (row.blob?.size ?? 0),
    0
  )
  const itemPhotos = photos.filter((row) => row.itemId === itemId)
  const sidePhotos = itemPhotos
    .filter((row) => row.side === side)
    .sort((a, b) => a.updatedAt - b.updatedAt)
  const selectedPhoto =
    itemPhotos.find((row) => row.id === selectedPhotoId && row.side === side) ??
    sidePhotos[sidePhotos.length - 1]
  const itemMeasurements = measurements.filter((row) => row.itemId === itemId)
  const pending = [...visits, ...items, ...photos, ...measurements, ...references].filter(
    (row) => row.dirty
  ).length
  const conflicts = [
    ...visits
      .filter((row) => row.syncState === 'conflict')
      .map((row) => ({ name: 'visits' as const, row })),
    ...items
      .filter((row) => row.syncState === 'conflict')
      .map((row) => ({ name: 'items' as const, row })),
    ...measurements
      .filter((row) => row.syncState === 'conflict')
      .map((row) => ({ name: 'measurements' as const, row })),
  ]

  useEffect(() => {
    if (
      !listSentinelRef.current ||
      visibleItemCount >= visitItems.length ||
      typeof IntersectionObserver === 'undefined'
    )
      return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting)
          setVisibleItemCount((count) => Math.min(count + 50, visitItems.length))
      },
      { rootMargin: '240px' }
    )
    observer.observe(listSentinelRef.current)
    return () => observer.disconnect()
  }, [visibleItemCount, visitItems.length])

  useEffect(() => {
    setVisibleItemCount(50)
  }, [visitId])

  useEffect(() => {
    if (!online) {
      autoAttemptedKey.current = ''
      return
    }
    if (!pending || busy) return
    const key = [...visits, ...items, ...photos, ...measurements, ...references]
      .filter((row) => row.dirty && row.syncState !== 'conflict')
      .map((row) => `${row.id}:${row.updatedAt}`)
      .join('|')
    if (!key || key === autoAttemptedKey.current) return
    autoAttemptedKey.current = key
    const timer = window.setTimeout(() => {
      synchronizeRef.current().catch(() => undefined)
    }, 3500)
    return () => clearTimeout(timer)
  }, [online, pending, busy, visits, items, photos, measurements, references])

  function applyMeasurement(kind: MeasureKind, mm: number) {
    const field = (
      {
        length: 'lengthMm',
        width: 'widthMm',
        height: 'heightMm',
        diameter: 'diameterMm',
      } as const
    )[kind as 'length' | 'width' | 'height' | 'diameter']
    if (field) saveItem({ [field]: mm } as Partial<CaptureItem>)
  }

  useEffect(() => {
    setVisitDraft(visit ?? null)
  }, [visit?.id, visit?.updatedAt])

  useEffect(() => {
    if (!localStorage.getItem('dsi-measure-guide-seen')) setGuideOpen(true)
  }, [])

  function closeGuide() {
    localStorage.setItem('dsi-measure-guide-seen', '1')
    setGuideOpen(false)
  }

  return (
    <div className={`measure-app${embedded ? ' embedded' : ''}`}>
      {embedded && (
        <div className="embedded-bar">
          <div>
            <strong>Ukur untuk {purchaseNumber || 'pembelian ini'}</strong>
            <small>Barang otomatis tertaut ke pembelian ini.</small>
          </div>
          <div className="embedded-actions">
            <span className={`connection ${online ? 'on' : ''}`}>
              {online ? <Wifi size={15} /> : <CloudOff size={15} />}
              {online ? 'Online' : 'Offline'}
            </span>
            <button className="primary" onClick={finishEmbedded}>
              <Check size={16} /> Selesai
            </button>
          </div>
        </div>
      )}
      <header className="measure-header">
        <a className="brand" href="/purchase-ai/list">
          <span className="brand-mark">
            <Ruler size={18} />
          </span>
          <span>
            DSI <b>Purchase</b>
          </span>
        </a>
        <div className="header-actions">
          <button className="text-button" onClick={() => setGuideOpen(true)}>
            <BookOpen size={15} /> Panduan
          </button>
          <span className={`connection ${online ? 'on' : ''}`}>
            {online ? <Wifi size={15} /> : <CloudOff size={15} />}
            {online ? 'Online' : 'Offline'}
          </span>
        </div>
      </header>
      <main className="measure-shell">
        <div className="measure-title">
          <div>
            <p className="eyebrow">PURCHASING / PENDATAAN LAPANGAN</p>
            <h1>Ukur barang</h1>
            <p className="subtitle">
              Foto, ukur, dan catat barang saat kunjungan toko. Data tersimpan di perangkat.
            </p>
          </div>
          <div className="top-actions">
            {isIpad && (
              <button
                className="secondary"
                onClick={() => window.open('/ukur-ar', '_blank', 'noopener')}
              >
                <Sparkles size={16} /> Ukur AR (beta)
              </button>
            )}
            <button className="secondary" onClick={synchronize} disabled={!online || busy}>
              <RefreshCw size={16} className={busy ? 'spin' : ''} />{' '}
              {busy ? 'Menyinkronkan' : `Sinkronkan${pending ? ` (${pending})` : ''}`}
            </button>
          </div>
        </div>
        <StorageMeter
          photoCount={photoUsage.count}
          photoBytes={photoUsage.bytes}
          usage={usage}
          percent={storagePercent}
          cleanupCount={cleanupCandidates.length}
          cleanupBytes={cleanupBytes}
          onCleanup={cleanupPhotos}
          cleanupDisabled={!cleanupCandidates.length}
          busy={busy}
        />
        {message && (
          <div className="notice" role="status">
            <span>{message}</span>
            <button aria-label="Tutup pesan" onClick={() => setMessage('')}>
              ×
            </button>
          </div>
        )}
        {conflicts.map(({ name, row }) => (
          <div className="conflict conflict-banner" key={row.id}>
            <strong>
              Konflik {name === 'visits' ? 'sesi' : name === 'items' ? 'barang' : 'ukuran'}
            </strong>
            <div className="conflict-versions">
              <span>
                <small>Di perangkat</small>
                {conflictDescription(name, row as unknown as Record<string, unknown>)}
              </span>
              <span>
                <small>Di server</small>
                {row.conflictServer
                  ? conflictDescription(name, row.conflictServer)
                  : 'Status berubah; periksa pembelian terkait'}
              </span>
            </div>
            {row.conflictServer && (
              <div className="export-actions">
                <button onClick={() => resolveConflict(name, row.id, true)}>
                  Gunakan versi perangkat
                </button>
                <button onClick={() => resolveConflict(name, row.id, false)}>
                  Gunakan versi server
                </button>
              </div>
            )}
          </div>
        ))}
        {!visit && (
          <section className="workspace">
            <div className="section-head">
              <div>
                <p className="eyebrow">LANGKAH 1</p>
                <h2>Sesi kunjungan</h2>
                <p>Kelompokkan barang berdasarkan toko atau kunjungan.</p>
              </div>
              <button className="primary" onClick={() => setNewVisit(true)}>
                <Plus size={16} /> Sesi baru
              </button>
            </div>
            {newVisit && (
              <div className="create-card">
                <label>
                  Nama sesi
                  <input
                    autoFocus
                    value={visitName}
                    onChange={(event) => setVisitName(event.target.value)}
                    placeholder="Contoh: Toko A – 6 Desember"
                  />
                </label>
                <div className="details-block">
                  <VisitFields
                    compact
                    value={visitHeader}
                    masters={masters}
                    onChange={(patch) => setVisitHeader((current) => ({ ...current, ...patch }))}
                  />
                </div>
                <div className="form-actions">
                  <button className="secondary" onClick={() => setNewVisit(false)}>
                    Batal
                  </button>
                  <button className="primary" onClick={createVisit}>
                    Mulai sesi
                  </button>
                </div>
              </div>
            )}
            <div className="visit-grid">
              {visits.map((row) => (
                <button className="visit-card" key={row.id} onClick={() => setVisitId(row.id)}>
                  <span className="visit-icon">
                    <Ruler size={22} />
                  </span>
                  <span>
                    <strong>{row.name}</strong>
                    <small>
                      {row.supplierName || 'Supplier belum diisi'} ·{' '}
                      {items.filter((itemRow) => itemRow.visitId === row.id).length} barang
                    </small>
                    <em>{row.syncState === 'synced' ? 'Tersinkron' : 'Tersimpan di perangkat'}</em>
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
            {!visits.length && !newVisit && (
              <div className="empty">
                Belum ada sesi. Buat sesi untuk mulai memotret dan mengukur barang.
              </div>
            )}
          </section>
        )}
        {visit && !item && (
          <section className="workspace">
            <div className="section-head">
              <div>
                <button className="back" onClick={() => setVisitId(null)}>
                  <ArrowLeft size={16} /> Semua sesi
                </button>
                <p className="eyebrow">SESI KUNJUNGAN</p>
                <h2>{visit.name}</h2>
                <p>
                  {visit.supplierName || 'Supplier belum diisi'} ·{' '}
                  {items.filter((row) => row.visitId === visit.id).length} barang
                </p>
              </div>
              <div className="export-actions">
                <button
                  className="secondary"
                  onClick={() => downloadWorkbook(visit, items, photos, measurements, categories)}
                >
                  <Download size={16} /> Ekspor Excel
                </button>
                <button
                  className="secondary"
                  onClick={() =>
                    downloadPhotoArchive(visit, items, photos)
                      .then((count) => setMessage(`${count} foto diekspor sebagai ZIP.`))
                      .catch((error) => setMessage((error as Error).message))
                  }
                >
                  Ekspor foto ZIP
                </button>
              </div>
            </div>
            {embedded ? (
              <div className="purchase-link-summary">
                <strong>Terhubung ke pembelian {purchaseNumber || 'ini'}</strong>
                <small>
                  Header pembelian diisi dari halaman Pembelian AI. Di sini cukup foto dan ukur
                  barang; detail lain tidak perlu diisi ulang.
                </small>
              </div>
            ) : (
              <details className="details-block visit-details">
                <summary>Detail pembelian (opsional, bisa diisi nanti)</summary>
                {visitDraft && (
                  <>
                    <VisitFields
                      compact
                      value={visitDraft}
                      masters={masters}
                      onChange={(patch) => setVisitDraft({ ...visitDraft, ...patch })}
                    />
                    <div className="form-actions">
                      <button className="primary" onClick={() => saveVisit(visitDraft)}>
                        Simpan detail
                      </button>
                    </div>
                  </>
                )}
              </details>
            )}
            <div className="create-card item-create">
              <label>
                Barang baru
                <input
                  value={newItemName}
                  onChange={(event) => setNewItemName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') createItem()
                  }}
                  placeholder="Nama barang yang akan dibeli"
                />
              </label>
              <button className="primary" onClick={createItem}>
                <Plus size={16} /> Tambah barang
              </button>
            </div>
            <p className="list-hint">
              Untuk barang yang sama dengan warna/model berbeda, buka barang lalu tekan
              <strong> Duplikat</strong>. Semua detail disalin, tinggal ubah warna dan foto.
            </p>
            <div className="list-controls">
              <label className="search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setVisibleItemCount(50)
                  }}
                  placeholder="Cari barang"
                />
              </label>
              <select
                aria-label="Filter kelengkapan"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value as typeof filter)
                  setVisibleItemCount(50)
                }}
              >
                <option value="all">Semua barang</option>
                <option value="incomplete">Belum diukur</option>
                <option value="complete">Sudah diukur</option>
              </select>
            </div>
            <div className="item-list">
              {visibleVisitItems.map((row) => (
                <div className="item-row-wrap" key={row.id}>
                  <button
                    className="item-row"
                    onClick={() => {
                      setItemId(row.id)
                      setSelectedPhotoId(null)
                    }}
                  >
                    <span className="item-number">
                      {itemNumberById.get(row.id)}
                    </span>
                    <span className="item-copy">
                      <strong>{row.name}</strong>
                      <small>
                        {row.variantLabel ? `Varian ${row.variantLabel} · ` : ''}
                        {photoCountByItem.get(row.id) ?? 0} foto ·{' '}
                        {measurementCountByItem.get(row.id) ?? 0} ukuran
                      </small>
                    </span>
                    <span className={`badge ${row.syncState}`}>
                      {row.syncState === 'synced'
                        ? 'Tersinkron'
                        : row.syncState === 'conflict'
                          ? 'Konflik'
                          : 'Di perangkat'}
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  <button
                    className="item-duplicate"
                    title="Duplikat barang"
                    aria-label={`Duplikat ${row.name}`}
                    onClick={() => duplicateItem(row)}
                  >
                    <Copy size={16} />
                  </button>
                </div>
              ))}
              {visibleVisitItems.length < visitItems.length && (
                <button
                  ref={listSentinelRef}
                  type="button"
                  className="secondary load-more-items"
                  onClick={() =>
                    setVisibleItemCount((count) => Math.min(count + 50, visitItems.length))
                  }
                >
                  Tampilkan {Math.min(50, visitItems.length - visibleVisitItems.length)} barang lagi
                </button>
              )}
            </div>
            {!visitItems.length && <div className="empty">Tidak ada barang untuk filter ini.</div>}
          </section>
        )}
        {item && (
          <section className="workspace item-workspace">
            <div className="section-head">
              <div>
                <button className="back" onClick={() => setItemId(null)}>
                  <ArrowLeft size={16} /> {visit?.name}
                </button>
                <p className="eyebrow">BARANG / {itemPhotos.length} FOTO</p>
                <h2>{item.name}</h2>
                <p>
                  Foto sisi yang diperlukan, lalu ukur pada bidang yang sama dengan kartu acuan.
                </p>
              </div>
              <div className="item-head-actions">
                <button className="secondary" onClick={() => duplicateItem(item)}>
                  <Copy size={16} /> Duplikat
                </button>
                <span className={`badge ${item.syncState}`}>
                  {item.syncState === 'synced'
                    ? 'Tersinkron'
                    : item.syncState === 'conflict'
                      ? 'Konflik'
                      : 'Tersimpan di perangkat'}
                </span>
              </div>
            </div>
            <div className="item-layout">
              <div className="capture-panel">
                <h3>1. Foto barang</h3>
                <p>Letakkan kartu acuan di dekat sisi barang, sejajar pada bidang yang sama.</p>
                <div className="side-tabs">
                  {sides.map((entry) => (
                    <button
                      key={entry.id}
                      className={entry.id === side ? 'selected' : ''}
                      onClick={() => {
                        setSide(entry.id)
                        const latestPhoto = itemPhotos
                          .filter((photo) => photo.side === entry.id)
                          .sort((a, b) => b.updatedAt - a.updatedAt)[0]
                        setSelectedPhotoId(latestPhoto?.id ?? null)
                      }}
                    >
                      {entry.label}
                      {itemPhotos.filter((photo) => photo.side === entry.id).length > 0 && (
                        <span className="photo-count">
                          {itemPhotos.filter((photo) => photo.side === entry.id).length}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {!!itemPhotos.length && (
                  <div className="photo-strip" aria-label="Foto barang tersimpan">
                    {itemPhotos
                      .slice()
                      .sort((a, b) => b.updatedAt - a.updatedAt)
                      .map((photo, index) => (
                        <button
                          key={photo.id}
                          type="button"
                          className={photo.id === selectedPhoto?.id ? 'selected' : ''}
                          aria-label={`Lihat foto ${sides.find((entry) => entry.id === photo.side)?.label || photo.side}, ${index + 1}`}
                          onClick={() => {
                            setSide(photo.side)
                            setSelectedPhotoId(photo.id)
                          }}
                        >
                          <PhotoThumbnail photo={photo} />
                        </button>
                      ))}
                  </div>
                )}
                <div className="photo-area">
                  {selectedPhoto ? (
                    <PhotoPreview photo={selectedPhoto} />
                  ) : (
                    <div className="photo-empty">
                      <Camera size={36} />
                      <strong>
                        Belum ada foto sisi{' '}
                        {sides.find((entry) => entry.id === side)?.label.toLowerCase()}
                      </strong>
                      <span>Sisi ini boleh dilewati.</span>
                    </div>
                  )}
                </div>
                <div className="photo-actions">
                  <label className="primary upload">
                    <Camera size={16} /> Ambil foto
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) savePhoto(file, side)
                        event.target.value = ''
                      }}
                    />
                  </label>
                  <label className="secondary upload">
                    Pilih dari galeri
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) savePhoto(file, side)
                        event.target.value = ''
                      }}
                    />
                  </label>
                </div>
                {selectedPhoto && (
                  <MeasurementEditor
                    key={selectedPhoto.id + selectedPhoto.updatedAt}
                    photo={selectedPhoto}
                    item={item}
                    measurements={itemMeasurements}
                    references={references}
                    onSaved={reload}
                    onMessage={setMessage}
                    onMeasured={applyMeasurement}
                  />
                )}
              </div>
              <aside className="details-panel">
                <h3>2. Periksa barang</h3>
                <label>
                  Nama barang
                  <input
                    defaultValue={item.name}
                    key={`name-${item.id}`}
                    onBlur={(event) => {
                      if (event.target.value.trim() && event.target.value !== item.name)
                        saveItem({ name: event.target.value.trim() })
                    }}
                  />
                </label>
                <label>
                  Kode / referensi
                  <input
                    defaultValue={item.code}
                    key={`code-${item.id}`}
                    onBlur={(event) => saveItem({ code: event.target.value.trim() })}
                  />
                </label>
                <label>
                  Kategori produk
                  <select
                    value={item.categoryId || ''}
                    onChange={(event) => saveItem({ categoryId: event.target.value || null })}
                  >
                    <option value="">Pilih saat online sebelum menautkan</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  <small>
                    Daftar kategori dimuat saat online. Setelah tersimpan, pilihan tetap ada saat
                    offline.
                  </small>
                </label>
                <div className="three-cols">
                  <label>
                    Jumlah
                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      defaultValue={item.qty}
                      key={`qty-${item.id}`}
                      onBlur={(event) => saveItem({ qty: Number(event.target.value) || 1 })}
                    />
                  </label>
                  <label>
                    Satuan
                    <select
                      value={item.unit}
                      onChange={(event) => saveItem({ unit: event.target.value })}
                    >
                      <option value="">-</option>
                      {unitNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      {item.unit && !unitNames.includes(item.unit) && (
                        <option value={item.unit}>{item.unit}</option>
                      )}
                    </select>
                  </label>
                  <label>
                    Harga per unit
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue={item.pricePerUnit}
                      key={`price-${item.id}`}
                      onBlur={(event) =>
                        saveItem({ pricePerUnit: Math.max(0, Number(event.target.value) || 0) })
                      }
                    />
                  </label>
                </div>
                <label>
                  Catatan
                  <textarea
                    defaultValue={item.notes}
                    key={`notes-${item.id}`}
                    rows={3}
                    onBlur={(event) => saveItem({ notes: event.target.value })}
                  />
                </label>
                <details className="details-block">
                  <summary>Detail spreadsheet (opsional)</summary>
                  <ItemDetails key={item.id} item={item} masters={masters} onSave={saveItem} />
                </details>
                <div className="measure-list">
                  <h4>Hasil ukur</h4>
                  {itemMeasurements.map((measure) => (
                    <div className="measure-row" key={measure.id}>
                      <span>
                        {measure.label || kinds.find((kind) => kind.id === measure.kind)?.label}
                      </span>
                      <strong>
                        {measure.quality === 'needs_review'
                          ? 'Ukur ulang'
                          : `${((measure.correctedMm ?? measure.measuredMm ?? 0) / 10).toLocaleString('id-ID', { maximumFractionDigits: 2 })} cm`}
                      </strong>
                    </div>
                  ))}
                  {!itemMeasurements.length && (
                    <p>Belum ada ukuran. Tandai foto untuk menghitung.</p>
                  )}
                </div>
                {purchases.length > 0 && (
                  <label>
                    Tautkan ke draft pembelian
                    <select
                      value={item.purchaseId || ''}
                      onChange={(event) => {
                        if (event.target.value) link(item, event.target.value)
                      }}
                    >
                      <option value="">Belum ditautkan</option>
                      {purchases.map((purchase) => (
                        <option key={purchase.id} value={purchase.id}>
                          {purchase.internalNumber}
                        </option>
                      ))}
                    </select>
                    <small>
                      Sinkronkan lebih dulu. Pilih kategori/produk master sebelum menautkan.
                    </small>
                  </label>
                )}
              </aside>
            </div>
            <div className="sticky-save">
              <span>
                <Check size={16} />{' '}
                {item.dirty ? 'Tersimpan di perangkat · menunggu sinkronisasi' : 'Tersinkron'}
              </span>
              <button className="primary" onClick={() => setItemId(null)}>
                Simpan & lanjut <ChevronRight size={16} />
              </button>
            </div>
          </section>
        )}
      </main>
      <Guide open={guideOpen} onClose={closeGuide} />
    </div>
  )
}

function MeasurementEditor({
  photo,
  item,
  measurements,
  references,
  onSaved,
  onMessage,
  onMeasured,
}: {
  photo: CapturePhoto
  item: CaptureItem
  measurements: CaptureMeasurement[]
  references: ReferenceObject[]
  onSaved: () => Promise<void>
  onMessage: (message: string) => void
  onMeasured: (kind: MeasureKind, mm: number) => void
}) {
  const url = useObjectUrl(photo.blob, photo.remotePath)
  const imageRef = useRef<HTMLImageElement>(null)
  const [points, setPoints] = useState<Point[]>([])
  const [dragging, setDragging] = useState<number | null>(null)
  const [kind, setKind] = useState<MeasureKind>('length')
  const [label, setLabel] = useState('')
  const [reference, setReference] = useState(preset)
  const [referenceId, setReferenceId] = useState('card')
  const [custom, setCustom] = useState(false)
  const [verified, setVerified] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [correction, setCorrection] = useState('')
  const [zoom, setZoom] = useState(false)
  const [qualityWarning, setQualityWarning] = useState('')
  const labels = [
    'Kiri atas kartu',
    'Kanan atas kartu',
    'Kanan bawah kartu',
    'Kiri bawah kartu',
    'Titik awal ukuran',
    'Titik akhir ukuran',
  ]
  function coordinate(event: React.PointerEvent<HTMLElement>): Point {
    const rect = imageRef.current!.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    }
  }
  function updatePoint(event: React.PointerEvent<HTMLElement>) {
    if (!imageRef.current) return
    const next = coordinate(event)
    if (dragging !== null)
      setPoints((old) => old.map((point, index) => (index === dragging ? next : point)))
    else if (points.length < 6) setPoints((old) => [...old, next])
    setResult(null)
  }
  function calculate() {
    if (points.length !== 6) return onMessage('Tandai empat sudut kartu lalu dua titik ukuran.')
    if (custom && !verified) return onMessage('Verifikasi ukuran objek acuan sebelum menghitung.')
    const polygon = points.slice(0, 4)
    const area = Math.abs(
      polygon.reduce((sum, point, index) => {
        const next = polygon[(index + 1) % 4]
        return sum + point.x * next.y - next.x * point.y
      }, 0) / 2
    )
    if (area < 0.008)
      return onMessage('Kartu terlalu kecil di foto. Ambil ulang dari jarak lebih dekat.')
    try {
      const mm = measureOnPlane(
        points.slice(0, 4) as [Point, Point, Point, Point],
        points[4],
        points[5],
        reference.widthMm,
        reference.heightMm
      )
      setResult(mm)
      const edge = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
      const ratio = (a: number, b: number) => Math.max(a, b) / Math.max(0.00001, Math.min(a, b))
      const tilted =
        ratio(edge(points[0], points[1]), edge(points[2], points[3])) > 2.2 ||
        ratio(edge(points[1], points[2]), edge(points[3], points[0])) > 2.2
      const warnings = [
        area < 0.02 && 'Kartu tampak kecil',
        tilted && 'Kartu terlalu miring',
        imageRef.current && likelyBlurry(imageRef.current) && 'Foto mungkin buram',
      ].filter(Boolean)
      const warning = warnings.length
        ? `${warnings.join('; ')}. Periksa hasil atau ambil ulang foto.`
        : 'Perkiraan; pastikan kartu dan titik ukur berada pada bidang yang sama.'
      setQualityWarning(warning)
      onMessage(warning)
    } catch (error) {
      onMessage((error as Error).message)
    }
  }
  async function saveReference() {
    if (
      !custom ||
      !verified ||
      !reference.name.trim() ||
      !(reference.widthMm > 0) ||
      !(reference.heightMm > 0)
    )
      return onMessage('Isi nama, ukuran, dan verifikasi objek acuan.')
    const row: ReferenceObject = {
      id: newId(),
      ownerId,
      name: reference.name.trim(),
      widthMm: reference.widthMm,
      heightMm: reference.heightMm,
      verified: true,
      version: 0,
      dirty: true,
      syncState: 'pending',
      updatedAt: Date.now(),
    }
    await put('references', row)
    await onSaved()
    setReferenceId(row.id)
    setCustom(false)
    onMessage('Objek acuan tersimpan di perangkat dan dapat dipakai lagi.')
  }
  async function save() {
    if (result === null) return onMessage('Hitung ukuran sebelum menyimpan.')
    const corrected = correction.trim() ? Number(correction.replace(',', '.')) * 10 : null
    if (corrected !== null && (!Number.isFinite(corrected) || corrected <= 0))
      return onMessage('Nilai koreksi harus lebih dari nol.')
    const now = Date.now()
    const measure: CaptureMeasurement = {
      id: newId(),
      ownerId,
      itemId: item.id,
      photoId: photo.id,
      kind,
      label: label.trim(),
      points: { corners: points.slice(0, 4), start: points[4], end: points[5] },
      reference,
      measuredMm: result,
      correctedMm: corrected,
      quality: corrected !== null ? 'corrected' : 'estimated',
      method: 'reference',
      version: 0,
      dirty: true,
      syncState: 'pending',
      updatedAt: now,
    }
    await put('measurements', measure)
    onMeasured(kind, corrected ?? result)
    await onSaved()
    setPoints([])
    setResult(null)
    setCorrection('')
    setLabel('')
    onMessage('Ukuran tersimpan di perangkat. Anda dapat menandai ukuran lain pada foto yang sama.')
  }
  return (
    <div className="measurement-editor">
      <h3>Ukur pada foto</h3>
      <p>
        Sentuh empat sudut kartu searah jarum jam, mulai kiri atas. Lalu sentuh dua titik ujung
        ukuran. Geser titik untuk memperbaiki posisi.
      </p>
      <div className="measure-photo-wrap">
        <div
          className={`measure-photo ${zoom ? 'zoomed' : ''}`}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).dataset.point) return
            updatePoint(event)
          }}
          onPointerMove={(event) => {
            if (dragging !== null) updatePoint(event)
          }}
          onPointerUp={() => setDragging(null)}
        >
          <img
            ref={imageRef}
            src={url || undefined}
            alt={`Foto sisi ${photo.side} untuk pengukuran`}
            draggable={false}
          />
          {points.map((point, index) => (
            <button
              key={index}
              data-point="true"
              className={`point point-${index}`}
              style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
              aria-label={`${labels[index]} — geser titik`}
              onPointerDown={(event) => {
                event.stopPropagation()
                setDragging(index)
                event.currentTarget.setPointerCapture(event.pointerId)
              }}
              onPointerMove={(event) => {
                if (dragging === index) updatePoint(event)
              }}
              onPointerUp={(event) => {
                event.currentTarget.releasePointerCapture(event.pointerId)
                setDragging(null)
              }}
            >
              {index + 1}
            </button>
          ))}
          {dragging !== null && points[dragging] && (
            <div
              className="point-loupe"
              aria-hidden="true"
              style={{
                backgroundImage: `url(${url})`,
                backgroundPosition: `${points[dragging].x * 100}% ${points[dragging].y * 100}%`,
              }}
            />
          )}
        </div>
      </div>
      <div className="point-controls">
        <span>
          {points.length < 6 ? `Berikutnya: ${labels[points.length]}` : 'Enam titik siap dihitung'}
        </span>
        <button
          className="text-button"
          onClick={() => setPoints((old) => old.slice(0, -1))}
          disabled={!points.length}
        >
          Urungkan titik
        </button>
        <button className="text-button" onClick={() => setZoom(!zoom)}>
          {zoom ? 'Perkecil' : 'Perbesar'}
        </button>
      </div>
      <div className="reference-box">
        <label>
          Objek acuan
          <select
            value={referenceId}
            onChange={(event) => {
              const id = event.target.value
              setReferenceId(id)
              setCustom(id === 'custom')
              if (id === 'card') {
                setReference(preset)
                setVerified(true)
              } else if (id === 'custom') {
                setReference({ name: '', widthMm: 0, heightMm: 0 })
                setVerified(false)
              } else {
                const saved = references.find((row) => row.id === id)
                if (saved) {
                  setReference({
                    name: saved.name,
                    widthMm: saved.widthMm,
                    heightMm: saved.heightMm,
                  })
                  setVerified(true)
                }
              }
            }}
          >
            <option value="card">KTP / kartu ATM (85,6 × 54 mm)</option>
            <option value="custom">Ukuran acuan lain</option>
            {references.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name} ({row.widthMm} × {row.heightMm} mm)
              </option>
            ))}
          </select>
        </label>
        {custom && (
          <div className="custom-reference">
            <label>
              Nama objek acuan
              <input
                value={reference.name}
                onChange={(event) => setReference({ ...reference, name: event.target.value })}
                placeholder="Contoh: kartu toko"
              />
            </label>
            <div className="two-cols">
              <label>
                Lebar (mm)
                <input
                  type="number"
                  min="1"
                  value={reference.widthMm}
                  onChange={(event) =>
                    setReference({
                      ...reference,
                      widthMm: Number(event.target.value),
                    })
                  }
                />
              </label>
              <label>
                Tinggi (mm)
                <input
                  type="number"
                  min="1"
                  value={reference.heightMm}
                  onChange={(event) =>
                    setReference({
                      ...reference,
                      heightMm: Number(event.target.value),
                    })
                  }
                />
              </label>
            </div>
            <label className="verify-reference">
              <input
                type="checkbox"
                checked={verified}
                onChange={(event) => setVerified(event.target.checked)}
              />{' '}
              Saya sudah memverifikasi ukuran acuan ini.
            </label>
            <button className="secondary" onClick={saveReference}>
              Simpan acuan untuk dipakai lagi
            </button>
          </div>
        )}
      </div>
      <div className="two-cols">
        <label>
          Jenis ukuran
          <select value={kind} onChange={(event) => setKind(event.target.value as MeasureKind)}>
            {kinds.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nama tambahan
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Opsional"
          />
        </label>
      </div>
      <button className="secondary full" onClick={calculate} disabled={points.length !== 6}>
        Hitung ukuran
      </button>
      {result !== null && (
        <div className="result">
          <span>Perkiraan</span>
          <strong>{(result / 10).toLocaleString('id-ID', { maximumFractionDigits: 2 })} cm</strong>
          <small>
            {qualityWarning} Sasaran ±10% hanya untuk foto yang benar; bukan ukuran presisi.
          </small>
          <label>
            Koreksi manual (cm, opsional)
            <input
              type="text"
              inputMode="decimal"
              value={correction}
              onChange={(event) => setCorrection(event.target.value)}
              placeholder="Contoh: 17,5"
            />
          </label>
          <button className="primary full" onClick={save}>
            Simpan ukuran
          </button>
        </div>
      )}
      {measurements.filter((measure) => measure.photoId === photo.id).length > 0 && (
        <p className="tiny-note">
          {measurements.filter((measure) => measure.photoId === photo.id).length} ukuran tersimpan
          pada foto ini.
        </p>
      )}
    </div>
  )
}

createRoot(root).render(<App />)
