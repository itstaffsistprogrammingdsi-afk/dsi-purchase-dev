import type { AiPurchaseItem, PurchaseDetail } from '#types/model.type'
import { Alert, Button, Card, Image, List, Space } from 'antd'
import { Ruler } from 'lucide-react'
import { PurchaseItemCard } from './purchase-item-card'
import type { PurchaseMutationCallback } from './purchase-ai-types'

type Props = {
  purchaseId: string
  workflowStatus: string
  currency: string
  items: AiPurchaseItem[]
  details: PurchaseDetail[]
  loading: boolean
  onSaved: PurchaseMutationCallback
  onMeasure: () => void
}

export function PurchaseItemsSection(props: Props) {
  const { purchaseId, workflowStatus, currency, items, details, loading, onSaved, onMeasure } =
    props
  const readonly = workflowStatus !== 'draft'

  return (
    <Card
      title="Produk yang dibeli"
      extra={
        !readonly ? (
          <Button icon={<Ruler size={16} />} onClick={onMeasure}>
            Ukur Barang
          </Button>
        ) : null
      }
    >
      <PurchaseItemsContent
        purchaseId={purchaseId}
        currency={currency}
        items={items}
        details={details}
        loading={loading}
        readonly={readonly}
        onSaved={onSaved}
      />
    </Card>
  )
}

function PurchaseItemsContent(props: Omit<Props, 'workflowStatus' | 'onMeasure'> & { readonly: boolean }) {
  const { purchaseId, currency, items, details, loading, readonly, onSaved } = props
  if (!items.length && details.length)
    return <LegacyPurchaseItems details={details} currency={currency} />

  if (!items.length) {
    return (
      <Alert
        type="info"
        showIcon
        title="Belum ada produk"
        description="Gunakan Ukur Barang untuk foto 6 sisi dan pengukuran barang."
      />
    )
  }

  return (
    <List
      loading={loading}
      dataSource={items}
      renderItem={(item, index) => (
        <PurchaseItemCard
          key={item.id}
          item={item}
          index={index}
          purchaseId={purchaseId}
          currency={currency}
          readonly={readonly}
          onSaved={onSaved}
        />
      )}
    />
  )
}

function LegacyPurchaseItems({
  details,
  currency,
}: {
  details: PurchaseDetail[]
  currency: string
}) {
  return (
    <List
      dataSource={details}
      renderItem={(detail) => (
        <List.Item>
          <Space>
            {detail.product?.frontImage ? (
              <Image width={72} src={`/${detail.product.frontImage.path}`} />
            ) : null}
            {detail.product?.sideImage ? (
              <Image width={72} src={`/${detail.product.sideImage.path}`} />
            ) : null}
            <div>
              <strong>{detail.product?.name ?? detail.productId}</strong>
              <br />
              {detail.qty} × {currency} {Number(detail.pricePerUnit).toLocaleString('id-ID')}
            </div>
          </Space>
        </List.Item>
      )}
    />
  )
}
