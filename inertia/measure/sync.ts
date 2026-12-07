import axiosIns from '~/helpers/axios'
import {
  all,
  put,
  type CaptureItem,
  type CaptureMeasurement,
  type CapturePhoto,
  type CachedCategory,
  type RecordName,
  type ReferenceObject,
  type Visit,
} from './store'

type ServerRow = Record<string, unknown>

export async function pullFromServer(ownerId: string) {
  const response = await axiosIns.get('/api/measure/bootstrap')
  const payload = response.data
  if (!payload || payload.userId !== ownerId)
    throw new Error('Sesi masuk berakhir. Masuk kembali sebelum sinkronisasi.')
  const [localVisits, localItems, localPhotos, localMeasurements, localReferences] =
    await Promise.all([
      all<Visit>('visits', ownerId),
      all<CaptureItem>('items', ownerId),
      all<CapturePhoto>('photos', ownerId),
      all<CaptureMeasurement>('measurements', ownerId),
      all<ReferenceObject>('references', ownerId),
    ])
  const existingVisits = new Set(localVisits.map((row) => row.id))
  const existingItems = new Set(localItems.map((row) => row.id))
  const existingPhotos = new Set(localPhotos.map((row) => row.id))
  const existingMeasurements = new Set(localMeasurements.map((row) => row.id))
  const existingReferences = new Set(localReferences.map((row) => row.id))
  for (const row of payload.references as ServerRow[]) {
    if (!existingReferences.has(row.id as string))
      await put('references', {
        id: row.id as string,
        ownerId,
        name: String(row.name),
        widthMm: Number(row.width_mm),
        heightMm: Number(row.height_mm),
        verified: Boolean(row.verified),
        version: Number(row.version ?? 1),
        dirty: false,
        syncState: 'synced',
        updatedAt: Date.parse(String(row.updated_at)),
      })
  }
  for (const category of payload.categories as { id: string; name: string }[]) {
    await put('categories', { id: category.id, ownerId, name: category.name } as CachedCategory)
  }
  for (const row of payload.visits as ServerRow[]) {
    if (!existingVisits.has(row.id as string))
      await put('visits', {
        id: row.id as string,
        ownerId,
        name: row.name as string,
        supplierName: String(row.supplier_name ?? ''),
        notes: String(row.notes ?? ''),
        version: Number(row.version),
        dirty: false,
        syncState: 'synced',
        updatedAt: Date.parse(String(row.updated_at)),
      })
  }
  for (const row of payload.items as ServerRow[]) {
    if (!existingItems.has(row.id as string))
      await put('items', {
        id: row.id as string,
        ownerId,
        visitId: row.visit_id as string,
        name: row.name as string,
        code: String(row.code ?? ''),
        notes: String(row.notes ?? ''),
        categoryId: row.category_id as string | null,
        productId: row.product_id as string | null,
        qty: Number(row.qty),
        pricePerUnit: Number(row.price_per_unit),
        purchaseId: row.supplier_purchase_id as string | null,
        version: Number(row.version),
        dirty: false,
        syncState: 'synced',
        updatedAt: Date.parse(String(row.updated_at)),
      })
  }
  for (const row of payload.photos as ServerRow[]) {
    if (!existingPhotos.has(row.id as string))
      await put('photos', {
        id: row.id as string,
        ownerId,
        itemId: row.item_id as string,
        side: row.side as CapturePhoto['side'],
        remotePath: `/api/measure/photos/${row.id}`,
        version: 1,
        dirty: false,
        syncState: 'synced',
        updatedAt: Date.parse(String(row.updated_at)),
      })
  }
  for (const row of payload.measurements as ServerRow[]) {
    if (!existingMeasurements.has(row.id as string))
      await put('measurements', {
        id: row.id as string,
        ownerId,
        itemId: row.item_id as string,
        photoId: row.photo_id as string | null,
        kind: row.kind as CaptureMeasurement['kind'],
        label: String(row.label ?? ''),
        points: row.points as CaptureMeasurement['points'],
        reference: row.reference as CaptureMeasurement['reference'],
        measuredMm:
          row.measured_mm === null || row.measured_mm === undefined
            ? null
            : Number(row.measured_mm),
        correctedMm:
          row.corrected_mm === null || row.corrected_mm === undefined
            ? null
            : Number(row.corrected_mm),
        quality: String(row.quality ?? ''),
        version: Number(row.version),
        dirty: false,
        syncState: 'synced',
        updatedAt: Date.parse(String(row.updated_at)),
      })
  }
  return {
    purchases: payload.purchases as { id: string; internalNumber: string }[],
    categories: payload.categories as { id: string; name: string }[],
  }
}

async function sendRecord(
  name: RecordName,
  row: Visit | CaptureItem | CapturePhoto | CaptureMeasurement | ReferenceObject
) {
  if (name === 'visits') {
    return axiosIns.put(`/api/measure/visits/${row.id}`, row, { timeout: 20000 })
  }
  if (name === 'items') {
    return axiosIns.put(`/api/measure/items/${row.id}`, row, { timeout: 20000 })
  }
  if (name === 'measurements') {
    return axiosIns.put(`/api/measure/measurements/${row.id}`, row, { timeout: 20000 })
  }
  if (name === 'references')
    return axiosIns.put(`/api/measure/references/${row.id}`, row, { timeout: 20000 })
  const photo = row as CapturePhoto
  if (!photo.blob)
    throw new Error('Foto lokal tidak ditemukan. Ambil ulang foto sebelum sinkronisasi.')
  const form = new FormData()
  form.append('id', photo.id)
  form.append('file', photo.blob, `${photo.side}.jpg`)
  return axiosIns.put(`/api/measure/items/${photo.itemId}/photos/${photo.side}`, form, {
    timeout: 30000,
  })
}

async function sendWithRetry(
  name: RecordName,
  row: Visit | CaptureItem | CapturePhoto | CaptureMeasurement | ReferenceObject
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await sendRecord(name, row)
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status
      if (attempt === 2 || (status && status < 500)) throw error
      await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt + Math.random() * 250))
    }
  }
  throw new Error('Sinkronisasi gagal setelah tiga percobaan')
}

export async function syncAll(ownerId: string, onProgress?: () => void) {
  if (!navigator.onLine) throw new Error('Perangkat sedang offline. Data tetap tersimpan di sini.')
  for (const name of ['visits', 'items', 'photos', 'measurements', 'references'] as const) {
    const rows = await all<
      Visit | CaptureItem | CapturePhoto | CaptureMeasurement | ReferenceObject
    >(name, ownerId)
    for (const row of rows.filter((entry) => entry.dirty && entry.syncState !== 'conflict')) {
      try {
        const response = await sendWithRetry(name, row)
        const latestRows = await all<
          Visit | CaptureItem | CapturePhoto | CaptureMeasurement | ReferenceObject
        >(name, ownerId)
        const current = latestRows.find((entry) => entry.id === row.id)
        if (current && current.updatedAt === row.updatedAt) {
          await put(name, {
            ...current,
            version: Number(response.data.version ?? current.version),
            dirty: false,
            syncState: 'synced',
            ...(name === 'photos' ? { remotePath: `/api/measure/photos/${row.id}` } : {}),
          })
        }
        onProgress?.()
      } catch (error) {
        const status = (
          error as { response?: { status?: number; data?: { current?: Record<string, unknown> } } }
        ).response
        if (status?.status === 409) {
          await put(name, {
            ...row,
            syncState: 'conflict',
            conflictServer: status.data?.current ?? null,
          })
          onProgress?.()
          continue
        }
        if (
          status?.status === 401 ||
          status?.status === 403 ||
          (error as Error).message?.includes('Sesi')
        ) {
          throw new Error(
            'Sesi masuk berakhir. Masuk kembali, lalu tekan Sinkronkan. Data lokal tetap aman.'
          )
        }
        throw error
      }
    }
  }
}
