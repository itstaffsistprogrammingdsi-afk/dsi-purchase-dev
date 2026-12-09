export type Side = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom'
export type MeasureKind = 'length' | 'width' | 'height' | 'diameter' | 'custom'
export type SyncState = 'local' | 'pending' | 'synced' | 'conflict'

export type Visit = {
  id: string
  ownerId: string
  name: string
  supplierId: string | null
  supplierName: string
  supplierAddress: string
  supplierContact: string
  supplierPhone: string
  supplierCity: string
  purchaseBatchId: string | null
  purchaseId: string | null
  batchNumber: string
  supplierInvoiceNumber: string
  invoiceDate: string
  currency: string
  exchangeRate: number | null
  picName: string
  region: string
  warehouseId: string | null
  warehouseName: string
  divisionId: string | null
  divisionName: string
  notes: string
  version: number
  dirty: boolean
  syncState: SyncState
  conflictServer?: Record<string, unknown> | null
  updatedAt: number
}

export type CaptureItem = {
  id: string
  ownerId: string
  visitId: string
  name: string
  code: string
  notes: string
  categoryId: string | null
  productId: string | null
  typeId: string | null
  typeName: string
  tradeName: string
  description: string
  unit: string
  variantGroup: string
  variantLabel: string
  variantCode: string
  lengthMm: number | null
  widthMm: number | null
  heightMm: number | null
  diameterMm: number | null
  currency: string
  discount: number | null
  mouldPrice: number | null
  mouldQty: number | null
  shippingCost: number | null
  forwarder: string
  reorderCode: string
  verificationStatus: string
  designLink: string
  qty: number
  pricePerUnit: number
  purchaseId: string | null
  version: number
  dirty: boolean
  syncState: SyncState
  conflictServer?: Record<string, unknown> | null
  updatedAt: number
}

export type CapturePhoto = {
  id: string
  ownerId: string
  itemId: string
  side: Side
  blob?: Blob
  version: number
  dirty: boolean
  syncState: SyncState
  conflictServer?: Record<string, unknown> | null
  remotePath?: string
  updatedAt: number
}

export type CaptureMeasurement = {
  id: string
  ownerId: string
  itemId: string
  photoId: string | null
  kind: MeasureKind
  label: string
  points: {
    corners: { x: number; y: number }[]
    start: { x: number; y: number }
    end: { x: number; y: number }
  } | null
  reference: { name: string; widthMm: number; heightMm: number } | null
  measuredMm: number | null
  correctedMm: number | null
  quality: string
  method: string
  version: number
  dirty: boolean
  syncState: SyncState
  conflictServer?: Record<string, unknown> | null
  updatedAt: number
}

export type ReferenceObject = {
  id: string
  ownerId: string
  name: string
  widthMm: number
  heightMm: number
  verified: boolean
  version: number
  dirty: boolean
  syncState: SyncState
  conflictServer?: Record<string, unknown> | null
  updatedAt: number
}

export type CachedCategory = { id: string; ownerId: string; name: string }

export type MasterKind = 'supplier' | 'batch' | 'warehouse' | 'division' | 'type' | 'unit'
export type CachedMaster = {
  id: string
  refId: string
  ownerId: string
  kind: MasterKind
  name: string
  data: Record<string, unknown>
}

export type RecordName =
  | 'visits'
  | 'items'
  | 'photos'
  | 'measurements'
  | 'references'
  | 'categories'
  | 'masters'
export type LocalRecord =
  | Visit
  | CaptureItem
  | CapturePhoto
  | CaptureMeasurement
  | ReferenceObject
  | CachedCategory
  | CachedMaster

const databaseName = 'dsi-purchasing-measure-v1'

export function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 3)
    request.onupgradeneeded = () => {
      const database = request.result
      for (const name of [
        'visits',
        'items',
        'photos',
        'measurements',
        'references',
        'categories',
        'masters',
      ]) {
        if (!database.objectStoreNames.contains(name))
          database.createObjectStore(name, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function all<T extends LocalRecord>(name: RecordName, ownerId: string): Promise<T[]> {
  const database = await openStore()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(name, 'readonly')
    const request = tx.objectStore(name).getAll()
    request.onsuccess = () =>
      resolve((request.result as T[]).filter((row) => row.ownerId === ownerId))
    request.onerror = () => reject(request.error)
    tx.oncomplete = () => database.close()
  })
}

export async function put(name: RecordName, record: LocalRecord): Promise<void> {
  const database = await openStore()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(name, 'readwrite')
    tx.objectStore(name).put(record)
    tx.oncomplete = () => {
      database.close()
      resolve()
    }
    tx.onerror = () => {
      database.close()
      reject(tx.error)
    }
  })
}

export async function remove(name: RecordName, id: string): Promise<void> {
  const database = await openStore()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(name, 'readwrite')
    tx.objectStore(name).delete(id)
    tx.oncomplete = () => {
      database.close()
      resolve()
    }
    tx.onerror = () => {
      database.close()
      reject(tx.error)
    }
  })
}

export function localPhotoBytes(photos: CapturePhoto[]) {
  return photos.reduce((total, photo) => total + (photo.blob?.size ?? 0), 0)
}

/**
 * Drop the local blob only after the photo is confirmed on the server. The
 * record and remote path stay so the item, export, and photo counter remain
 * intact. This is the safe way to free device storage after a sync.
 */
export async function clearSyncedPhotoBlobs(ownerId: string) {
  const photos = await all<CapturePhoto>('photos', ownerId)
  let count = 0
  let bytes = 0
  for (const photo of photos) {
    if (!photo.blob || photo.syncState !== 'synced' || !photo.remotePath) continue
    bytes += photo.blob.size
    const { blob: _blob, ...rest } = photo
    await put('photos', rest)
    count += 1
  }
  return { count, bytes }
}
