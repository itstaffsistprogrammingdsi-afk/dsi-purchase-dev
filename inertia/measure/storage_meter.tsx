import { Trash2 } from 'lucide-react'

function formatBytes(bytes: number) {
  if (!bytes) return '0 MB'
  const mb = bytes / 1048576
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`
}

export function StorageMeter({
  photoCount,
  photoBytes,
  usage,
  percent,
  cleanupCount,
  cleanupBytes,
  onCleanup,
  cleanupDisabled,
  busy,
}: {
  photoCount: number
  photoBytes: number
  usage: string
  percent: number
  cleanupCount: number
  cleanupBytes: number
  onCleanup: () => void
  cleanupDisabled: boolean
  busy: boolean
}) {
  return (
    <div className="storage-meter">
      <div className="storage-meter-head">
        <div>
          <strong>Penyimpanan perangkat</strong>
          <small>
            {photoCount} foto lokal · {formatBytes(photoBytes)} · {usage || 'menghitung…'}
          </small>
        </div>
        <button className="text-button" onClick={onCleanup} disabled={cleanupDisabled || busy}>
          <Trash2 size={14} /> Bersihkan foto tersinkron
        </button>
      </div>
      <div className="storage-bar" aria-hidden="true">
        <span style={{ width: `${Math.min(100, Math.max(2, percent))}%` }} />
      </div>
      <small className="storage-note">
        {cleanupCount > 0
          ? `${cleanupCount} foto (${formatBytes(cleanupBytes)}) siap dibersihkan setelah sinkron.`
          : 'Foto lokal otomatis dibersihkan setelah berhasil tersinkron ke server.'}
      </small>
    </div>
  )
}
