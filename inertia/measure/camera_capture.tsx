import { Camera, RotateCcw, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { adoptCameraStream, cameraConstraints, stopCameraTracks } from './camera_capture_utils'

type Props = {
  onCapture: (file: File) => void
  onMessage: (message: string) => void
  disabled?: boolean
}

export function CameraCapture({ onCapture, onMessage, disabled = false }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [open, setOpen] = useState(false)
  const [starting, setStarting] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const mountedRef = useRef(true)

  const closeCamera = useCallback(() => {
    stopCameraTracks(streamRef.current)
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setOpen(false)
    setStarting(false)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      closeCamera()
    }
  }, [closeCamera])

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setUnsupported(true)
      onMessage('Kamera live tidak tersedia. Gunakan kamera perangkat di bawah.')
      return
    }

    setStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia(cameraConstraints())
      const activeStream = adoptCameraStream(stream, mountedRef.current)
      if (!activeStream) return
      streamRef.current = activeStream
      if (videoRef.current) {
        videoRef.current.srcObject = activeStream
        await videoRef.current.play()
      }
      setUnsupported(false)
      setOpen(true)
    } catch {
      stopCameraTracks(streamRef.current)
      streamRef.current = null
      setUnsupported(true)
      onMessage('Akses kamera tidak tersedia. Gunakan kamera perangkat di bawah.')
    } finally {
      setStarting(false)
    }
  }

  function capture() {
    const video = videoRef.current
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      onMessage('Kamera belum siap. Coba lagi.')
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    canvas.toBlob((blob) => {
      if (!blob) {
        onMessage('Foto tidak dapat dibuat dari kamera.')
        return
      }
      onCapture(new File([blob], `kamera-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      closeCamera()
    }, 'image/jpeg', 0.92)
  }

  return (
    <div className="camera-capture">
      {open && (
        <div className="camera-live" role="dialog" aria-label="Kamera live">
          <video ref={videoRef} playsInline muted />
          <div className="camera-live-actions">
            <button type="button" className="primary" onClick={capture}>
              <Camera size={16} /> Ambil foto
            </button>
            <button type="button" className="secondary" onClick={closeCamera}>
              <X size={16} /> Tutup kamera
            </button>
          </div>
        </div>
      )}
      {!open && (
        <button type="button" className="primary" onClick={startCamera} disabled={disabled || starting}>
          <Camera size={16} /> {starting ? 'Membuka kamera...' : 'Buka Kamera'}
        </button>
      )}
      {unsupported && (
        <span className="camera-fallback-hint">
          <RotateCcw size={14} /> Gunakan tombol kamera perangkat atau pilih dari galeri.
        </span>
      )}
    </div>
  )
}
