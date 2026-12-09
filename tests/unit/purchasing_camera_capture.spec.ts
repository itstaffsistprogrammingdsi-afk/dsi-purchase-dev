import { test } from '@japa/runner'
// @ts-ignore Frontend project emits this module at build time; Japa loads its source directly.
import { cameraConstraints, stopCameraTracks } from '../../inertia/measure/camera_capture_utils.js'

test.group('Purchasing camera capture', () => {
  test('requests the rear-facing camera without audio', ({ assert }) => {
    assert.deepEqual(cameraConstraints(), {
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
  })

  test('stops every active track and accepts an absent stream', ({ assert }) => {
    let stopped = 0
    const stream = {
      getTracks: () => [
        { stop: () => stopped++ },
        { stop: () => stopped++ },
      ],
    } as unknown as MediaStream

    stopCameraTracks(stream)
    stopCameraTracks(null)

    assert.equal(stopped, 2)
  })
})
