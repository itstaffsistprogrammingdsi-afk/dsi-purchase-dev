import { test } from '@japa/runner'
// @ts-ignore Frontend project emits this module at build time; Japa loads its source directly.
import { measureOnPlane } from '../../inertia/measure/geometry.js'

test.group('Purchasing measurement geometry', () => {
  test('measures a segment on a scaled card plane', ({ assert }) => {
    const corners = [
      { x: 100, y: 100 },
      { x: 300, y: 100 },
      { x: 300, y: 220 },
      { x: 100, y: 220 },
    ] as const
    assert.closeTo(
      measureOnPlane([...corners], { x: 100, y: 100 }, { x: 300, y: 100 }, 85.6, 54),
      85.6,
      0.001
    )
  })

  test('rejects degenerate calibration and identical points', ({ assert }) => {
    const collapsed = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ] as const
    assert.throws(() => measureOnPlane([...collapsed], { x: 0, y: 0 }, { x: 1, y: 0 }, 85.6, 54))
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ] as const
    assert.throws(() => measureOnPlane([...square], { x: 0, y: 0 }, { x: 0, y: 0 }, 85.6, 54))
  })

  test('recovers a known distance from a perspective photo', ({ assert }) => {
    const project = (x: number, y: number) => {
      const scale = 1 + 0.002 * x + 0.001 * y
      return { x: (2 * x + 0.3 * y + 100) / scale, y: (0.2 * x + 2 * y + 50) / scale }
    }
    const corners = [project(0, 0), project(85.6, 0), project(85.6, 54), project(0, 54)] as const
    assert.closeTo(
      measureOnPlane([...corners], project(10, 20), project(60, 20), 85.6, 54),
      50,
      0.001
    )
    const crossed = [corners[0], corners[2], corners[1], corners[3]] as const
    assert.throws(() => measureOnPlane([...crossed], project(10, 20), project(60, 20), 85.6, 54))
  })
})
