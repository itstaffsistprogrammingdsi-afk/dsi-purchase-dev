import type { SupplierPurchase } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Card, Space, Statistic } from 'antd'
import { Check, Send, ShieldCheck } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'

type Props = {
  purchase: SupplierPurchase
  total: number
  onSaved: PurchaseMutationCallback
}

export function FinalizePurchase({ purchase, total, onSaved }: Props) {
  const { message } = useMessage()
  const finalize = useMutation({
    mutationFn: () => axiosIns.post(`/api/purchase-ai/${purchase.id}/finalize`),
    onSuccess: () => {
      message.success('Pembelian berhasil difinalisasi')
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })
  const transition = useMutation({
    mutationFn: (next: 'review' | 'approve') =>
      axiosIns.post(`/api/purchase-ai/${purchase.id}/${next}`),
    onSuccess: () => {
      message.success(
        purchase.workflowStatus === 'draft'
          ? 'Pembelian dikirim untuk review'
          : 'Pembelian disetujui'
      )
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })
  const ready = isPurchaseReady(purchase)
  const action =
    purchase.workflowStatus === 'draft'
      ? 'review'
      : purchase.workflowStatus === 'reviewed'
        ? 'approve'
        : 'finalize'

  return (
    <Card>
      <Space orientation="vertical" style={{ width: '100%' }}>
        <Alert
          type={ready ? 'success' : 'warning'}
          showIcon
          title={
            ready
              ? `Tahap berikutnya: ${action === 'review' ? 'kirim untuk review' : action === 'approve' ? 'approval' : 'finalisasi'}`
              : 'Lengkapi invoice, keberangkatan impor, kategori, dan ukuran barang yang valid.'
          }
        />
        <Statistic title="Total akhir" value={total} prefix={purchase.currency} precision={2} />
        <Button
          block
          size="large"
          type="primary"
          icon={
            action === 'review' ? (
              <Send size={18} />
            ) : action === 'approve' ? (
              <ShieldCheck size={18} />
            ) : (
              <Check size={18} />
            )
          }
          disabled={!ready}
          loading={finalize.isPending || transition.isPending}
          onClick={() => (action === 'finalize' ? finalize.mutate() : transition.mutate(action))}
        >
          {action === 'review'
            ? 'Kirim untuk Review'
            : action === 'approve'
              ? 'Setujui Pembelian'
              : 'Finalisasi Pembelian'}
        </Button>
      </Space>
    </Card>
  )
}

function isPurchaseReady(purchase: SupplierPurchase) {
  const itemsReady = purchase.aiItems?.every((item) => {
    const prediction = item.editedResult ?? item.aiResult
    return (
      item.status === 'succeeded' &&
      (Boolean(item.selectedProductId) || Boolean(prediction?.name && prediction?.categoryId))
    )
  })

  const captureItemsReady = purchase.captureItems?.every(
    (item) =>
      Boolean(item.productId || item.categoryId) &&
      Number(item.qty) > 0 &&
      Number(item.pricePerUnit) >= 0 &&
      Boolean(
        item.measurements?.some(
          (measure) =>
            measure.quality !== 'needs_review' &&
            ((measure.correctedMm !== null && measure.correctedMm !== undefined) ||
              (measure.measuredMm !== null && measure.measuredMm !== undefined))
        )
      )
  )
  return (
    Boolean(purchase.supplierInvoiceNumber) &&
    Boolean((purchase.aiItems?.length ?? 0) + (purchase.captureItems?.length ?? 0)) &&
    itemsReady &&
    captureItemsReady &&
    (purchase.purchaseType !== 'import' || Boolean(purchase.purchaseBatchId))
  )
}
