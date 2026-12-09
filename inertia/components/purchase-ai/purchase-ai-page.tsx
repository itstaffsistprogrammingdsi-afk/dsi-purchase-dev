import type { PurchaseBatch, SupplierPurchase } from '#types/model.type'
import { router, usePage } from '@inertiajs/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Space } from 'antd'
import { ArrowLeft, Ruler } from 'lucide-react'
import { useCallback, useState } from 'react'
import { PageTitle } from '~/components/common/page_title'
import axiosIns from '~/helpers/axios'
import { CreatePurchaseForm } from './create-purchase-form'
import { FinalizePurchase } from './finalize-purchase'
import { PurchaseHeader } from './purchase-header'
import { PurchaseItemsSection } from './purchase-items-section'
import { PurchasePayments } from './purchase-payments'
import { PurchaseSummary } from './purchase-summary'
import { PurchaseDestinations } from './purchase-destinations'
import { calculatePurchaseTotal } from './purchase-ai-utils'
import { PurchaseAdditionalInfo } from './purchase-additional-info'
import { MeasureCaptureModal } from './measure-capture-modal'

type PageProps = {
  purchase?: SupplierPurchase | null
  batches: PurchaseBatch[]
}

function BackToPurchasesButton({ block = false }: { block?: boolean }) {
  return (
    <Button
      block={block}
      icon={<ArrowLeft size={17} />}
      onClick={() => router.visit('/purchase-ai/list')}
    >
      Kembali ke Daftar Pembelian
    </Button>
  )
}

export function PurchaseAiPage() {
  const { props } = usePage<PageProps>()
  const purchaseId = props.purchase?.id
  const [measureOpen, setMeasureOpen] = useState(false)
  const queryClient = useQueryClient()
  const { data: purchase = props.purchase ?? null, isFetching } = useQuery({
    queryKey: ['purchase-ai', purchaseId],
    queryFn: async () =>
      (await axiosIns.get<SupplierPurchase>(`/api/purchase-ai/${purchaseId}`)).data,
    enabled: Boolean(purchaseId),
    initialData: props.purchase ?? undefined,
    refetchInterval: ({ state }) => {
      const current = state.data
      const hasActiveAnalysis = current?.aiItems?.some((item) =>
        ['pending', 'processing'].includes(item.status)
      )
      return current?.status === 'draft' && hasActiveAnalysis ? 2000 : false
    },
  })

  const refresh = useCallback(() => {
    if (purchaseId) queryClient.invalidateQueries({ queryKey: ['purchase-ai', purchaseId] })
  }, [purchaseId, queryClient])

  if (!purchase) return <CreatePurchaseForm batches={props.batches} />

  const items = purchase.aiItems ?? []
  const details = purchase.details ?? []
  const itemTotal = calculatePurchaseTotal(items)
  const captureTotal = (purchase.captureItems ?? []).reduce(
    (total, item) => total + Number(item.qty) * Number(item.pricePerUnit),
    0
  )
  const displayedTotal = itemTotal + captureTotal

  return (
    <Space
      className="purchase-ai-page"
      orientation="vertical"
      size="large"
      style={{ width: '100%' }}
    >
      <PageTitle
        title="Pembelian"
        subtitle="Catat barang dari sesi ukur atau analisis AI, lalu review, bayar, dan finalisasi."
        extra={
          <Space wrap>
            <Button
              icon={<Ruler size={17} />}
              onClick={() => setMeasureOpen(true)}
              disabled={purchase.workflowStatus !== 'draft'}
            >
              Ukur barang
            </Button>
            <BackToPurchasesButton />
          </Space>
        }
      />
      <PurchaseHeader purchase={purchase} batches={props.batches} onSaved={refresh} />
      <PurchaseItemsSection
        purchaseId={purchase.id}
        workflowStatus={purchase.workflowStatus}
        currency={purchase.currency}
        items={items}
        details={details}
        loading={isFetching}
        onSaved={refresh}
        onMeasure={() => setMeasureOpen(true)}
      />
      {(purchase.captureItems?.length ?? 0) > 0 && (
        <section
          style={{ padding: 20, border: '1px solid #e5dbe5', borderRadius: 10, background: '#fff' }}
        >
          <h3 style={{ marginTop: 0 }}>Barang dari sesi ukur</h3>
          {purchase.captureItems?.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 16,
                padding: '9px 0',
                borderTop: '1px solid #eee',
              }}
            >
              <span>
                {item.name} · {item.qty} unit
                <small style={{ display: 'block', color: '#756b77', marginTop: 4 }}>
                  {(item.measurements ?? [])
                    .filter(
                      (measure) =>
                        measure.quality !== 'needs_review' &&
                        ((measure.correctedMm !== null && measure.correctedMm !== undefined) ||
                          (measure.measuredMm !== null && measure.measuredMm !== undefined))
                    )
                    .map(
                      (measure) =>
                        `${measure.kind}: ${(Number(measure.correctedMm ?? measure.measuredMm) / 10).toLocaleString('id-ID')} cm`
                    )
                    .join(' · ') || 'Ukuran belum lengkap'}
                </small>
              </span>
              <strong>
                {purchase.currency}{' '}
                {(Number(item.qty) * Number(item.pricePerUnit)).toLocaleString('id-ID')}
              </strong>
            </div>
          ))}
        </section>
      )}
      <PurchasePayments purchase={purchase} total={displayedTotal} onSaved={refresh} />
      {purchase.workflowStatus === 'finalized' ? (
        <Alert
          type="success"
          showIcon
          title={`Pembelian telah difinalisasi: ${purchase.internalNumber}`}
        />
      ) : null}
      <PurchaseAdditionalInfo key={purchase.id} purchase={purchase} onSaved={refresh} />
      <PurchaseSummary
        items={items}
        captureCount={purchase.captureItems?.length ?? 0}
        currency={purchase.currency}
        total={displayedTotal}
      />
      {purchase.workflowStatus !== 'finalized' ? (
        <FinalizePurchase purchase={purchase} total={displayedTotal} onSaved={refresh} />
      ) : (
        <PurchaseDestinations purchaseId={purchase.id} details={details} onSaved={refresh} />
      )}
      <BackToPurchasesButton block />
      <MeasureCaptureModal
        open={measureOpen}
        purchase={purchase}
        onClose={() => setMeasureOpen(false)}
        onDone={refresh}
      />
    </Space>
  )
}
