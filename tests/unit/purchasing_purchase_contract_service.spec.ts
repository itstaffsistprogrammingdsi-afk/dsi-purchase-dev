import { test } from '@japa/runner'
import {
  assertWorkflowTransition,
  isCanonicalInboundReady,
} from '#services/purchasing_purchase_contract_service'

test.group('Purchasing workflow contract', () => {
  test('allows the controlled draft to inbound lifecycle', ({ assert }) => {
    assert.doesNotThrow(() => assertWorkflowTransition('draft', 'reviewed'))
    assert.doesNotThrow(() => assertWorkflowTransition('reviewed', 'approved'))
    assert.doesNotThrow(() => assertWorkflowTransition('approved', 'finalized'))
  })

  test('rejects skipping approval or reopening finalized purchases', ({ assert }) => {
    assert.throws(() => assertWorkflowTransition('draft', 'finalized'), 'tidak diizinkan')
    assert.throws(() => assertWorkflowTransition('finalized', 'draft'), 'tidak diizinkan')
  })

  test('requires finalized destination contract before warehouse inbound', ({ assert }) => {
    const ready = {
      workflowStatus: 'finalized' as const,
      targetWarehouseId: 'warehouse-1',
      targetDivisionId: 'division-1',
      productId: 'product-1',
      qty: 2,
      code: 'P/CODE/1',
    }
    assert.isTrue(isCanonicalInboundReady(ready))
    assert.isFalse(isCanonicalInboundReady({ ...ready, workflowStatus: 'draft' }))
    assert.isFalse(isCanonicalInboundReady({ ...ready, code: null }))
  })
})
