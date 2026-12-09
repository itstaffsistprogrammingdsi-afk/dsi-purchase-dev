import { test } from '@japa/runner'
// @ts-ignore Frontend project emits this module at build time; Japa loads its source directly.
import { findLinkedVisit } from '../../inertia/measure/measurement_context.js'

test.group('Purchasing measurement context', () => {
  test('matches a measurement session by purchase ID, not display name', ({ assert }) => {
    const rows = [
      { id: 'old', name: 'Ukur PO-1', purchaseId: 'purchase-old' },
      { id: 'current', name: 'Ukur PO-1', purchaseId: 'purchase-current' },
    ]

    assert.equal(findLinkedVisit(rows, 'purchase-current')?.id, 'current')
    assert.isUndefined(findLinkedVisit(rows, 'purchase-missing'))
  })
})
