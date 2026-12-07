import PurchaseDetail from '#models/purchase_detail'
import SupplierPurchase from '#models/supplier_purchase'
import AiPurchaseItem from '#models/ai_purchase_item'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { SupplierPurchaseWorkflowStatus } from '#models/supplier_purchase'

const transitions: Record<SupplierPurchaseWorkflowStatus, SupplierPurchaseWorkflowStatus[]> = {
  draft: ['reviewed', 'cancelled'],
  reviewed: ['approved', 'cancelled'],
  approved: ['finalized', 'cancelled'],
  finalized: [],
  cancelled: [],
}

export function assertWorkflowTransition(
  from: SupplierPurchaseWorkflowStatus,
  to: SupplierPurchaseWorkflowStatus
) {
  if (!transitions[from].includes(to)) {
    throw new Error(`Transisi purchasing ${from} ke ${to} tidak diizinkan`)
  }
}

export function isCanonicalInboundReady(input: {
  workflowStatus: SupplierPurchaseWorkflowStatus
  targetWarehouseId?: string | null
  targetDivisionId?: string | null
  productId?: string | null
  qty?: number | string | null
  code?: string | null
}) {
  return (
    input.workflowStatus === 'finalized' &&
    Boolean(input.targetWarehouseId) &&
    Boolean(input.targetDivisionId) &&
    Boolean(input.productId) &&
    Number(input.qty ?? 0) > 0 &&
    Boolean(input.code)
  )
}

export default class PurchasingPurchaseContractService {
  static async recordAudit(
    trx: TransactionClientContract,
    purchaseId: string,
    action: string,
    fromStatus: SupplierPurchaseWorkflowStatus | null,
    toStatus: SupplierPurchaseWorkflowStatus | null,
    actorId?: string | null,
    metadata: Record<string, unknown> = {}
  ) {
    await trx.table('purchasing_audit_logs').insert({
      id: crypto.randomUUID(),
      supplier_purchase_id: purchaseId,
      actor_id: actorId ?? null,
      action,
      from_status: fromStatus,
      to_status: toStatus,
      metadata: JSON.stringify(metadata),
      created_at: DateTime.now().toSQL(),
    })
  }

  static async transition(
    purchaseId: string,
    to: SupplierPurchaseWorkflowStatus,
    actorId?: string | null
  ) {
    return db.transaction(async (trx) => {
      const purchase = await SupplierPurchase.query({ client: trx })
        .where('id', purchaseId)
        .forUpdate()
        .firstOrFail()
      const from = purchase.workflowStatus
      assertWorkflowTransition(from, to)
      if (to === 'reviewed' || to === 'approved') {
        if (!purchase.supplierInvoiceNumber) {
          throw new Error('Nomor invoice supplier wajib diisi sebelum review')
        }
        if (purchase.purchaseType === 'import' && !purchase.purchaseBatchId) {
          throw new Error('Pembelian impor wajib memiliki keberangkatan')
        }
      }
      if (to === 'reviewed') {
        const items = await AiPurchaseItem.query({ client: trx }).where(
          'supplierPurchaseId',
          purchase.id
        )
        const captureItems = await trx
          .from('purchasing_capture_items')
          .where('supplier_purchase_id', purchase.id)
        if (captureItems.length) {
          const measuredItems = await trx
            .from('purchasing_capture_measurements')
            .whereIn(
              'item_id',
              captureItems.map((item) => item.id)
            )
            .whereNot('quality', 'needs_review')
            .where((query) => query.whereNotNull('measured_mm').orWhereNotNull('corrected_mm'))
            .distinct('item_id')
          if (measuredItems.length !== captureItems.length)
            throw new Error(
              'Setiap barang dari sesi ukur wajib memiliki minimal satu ukuran yang valid'
            )
        }
        if (
          (!items.length && !captureItems.length) ||
          captureItems.some((item) => !item.product_id && !item.category_id) ||
          items.some((item) => {
            const prediction = (item.editedResult ?? item.aiResult) as {
              name?: string
              categoryId?: string
            }
            return (
              item.status !== 'succeeded' ||
              (!item.selectedProductId && !(prediction?.name && prediction?.categoryId))
            )
          })
        ) {
          throw new Error('Semua item AI harus selesai direview sebelum dikirim untuk review')
        }
      }
      purchase.workflowStatus = to
      if (to === 'reviewed') purchase.reviewedAt = DateTime.now()
      if (to === 'approved') purchase.approvedAt = DateTime.now()
      await purchase.save()
      await this.recordAudit(trx, purchase.id, `workflow_${to}`, from, to, actorId)
      return purchase
    })
  }

  static async assertInboundReadyDetails(detailIds: string[], trx?: TransactionClientContract) {
    const query = trx ? PurchaseDetail.query({ client: trx }) : PurchaseDetail.query()
    const details = await query.whereIn('id', detailIds).preload('supplierPurchase')
    for (const detail of details) {
      // Legacy details remain readable and operational during the dual-run period.
      if (!detail.supplierPurchaseId) continue
      const purchase = detail.supplierPurchase
      if (
        !purchase ||
        !isCanonicalInboundReady({ ...detail, workflowStatus: purchase.workflowStatus })
      ) {
        throw new Error(`Detail pembelian ${detail.id} belum siap diproses warehouse`)
      }
    }
    return details
  }
}
