export function cameraConstraints(): MediaStreamConstraints {
  return {
    video: { facingMode: { ideal: 'environment' } },
    audio: false,
  }
}

export function stopCameraTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

export function adoptCameraStream(stream: MediaStream, active: boolean): MediaStream | null {
  if (!active) {
    stopCameraTracks(stream)
    return null
  }
  return stream
}
