export type Side = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom'
export type MeasureKind = 'length' | 'width' | 'height' | 'diameter' | 'custom'
export type SyncState = 'local' | 'pending' | 'synced' | 'conflict'

export type Visit = {
  id: string
  ownerId: string
  name: string
  supplierName: string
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

export type RecordName =
  | 'visits'
  | 'items'
  | 'photos'
  | 'measurements'
  | 'references'
  | 'categories'
export type LocalRecord =
  | Visit
  | CaptureItem
  | CapturePhoto
  | CaptureMeasurement
  | ReferenceObject
  | CachedCategory

const databaseName = 'dsi-purchasing-measure-v1'

export function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 2)
    request.onupgradeneeded = () => {
      const database = request.result
      for (const name of [
        'visits',
        'items',
        'photos',
        'measurements',
        'references',
        'categories',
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
