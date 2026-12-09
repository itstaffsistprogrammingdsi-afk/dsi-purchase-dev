export function cameraConstraints(): MediaStreamConstraints {
  return {
    video: { facingMode: { ideal: 'environment' } },
    audio: false,
  }
}

export function stopCameraTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}
