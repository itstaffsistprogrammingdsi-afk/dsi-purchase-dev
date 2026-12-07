import type { AiPurchaseItem } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Card, Col, Image, List, Progress, Row, Space, Tag } from 'antd'
import { Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'
import { ReviewPurchaseItem } from './review-purchase-item'

type Props = {
  item: AiPurchaseItem
  index: number
  purchaseId: string
  currency: string
  readonly: boolean
  onSaved: PurchaseMutationCallback
}

const statusMeta = {
  pending: { color: 'gold', label: 'Menunggu AI', percent: 15 },
  processing: { color: 'processing', label: 'Sedang dianalisis', percent: 60 },
  succeeded: { color: 'success', label: 'Siap direview', percent: 100 },
  failed: { color: 'error', label: 'Analisis gagal', percent: 100 },
} as const

export function PurchaseItemCard({ item, index, purchaseId, currency, readonly, onSaved }: Props) {
  const meta = statusMeta[item.status]
  const { message } = useMessage()
  const [reviewing, setReviewing] = useState(false)
  const retry = useMutation({
    mutationFn: () => axiosIns.post(`/api/purchase-ai/${purchaseId}/items/${item.id}/retry`),
    onSuccess: onSaved,
    onError: (error) => message.error(getApiError(error)),
  })
  const remove = useMutation({
    mutationFn: () => axiosIns.delete(`/api/purchase-ai/${purchaseId}/items/${item.id}`),
    onSuccess: onSaved,
    onError: (error) => message.error(getApiError(error)),
  })
  const prediction = item.editedResult ?? item.aiResult

  return (
    <List.Item style={{ display: 'block' }}>
      <Card
        size="small"
        title={`Produk ${index + 1}${prediction?.name ? ` · ${prediction.name}` : ''}`}
        extra={<Tag color={meta.color}>{meta.label}</Tag>}
      >
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={8}>
            <Space>
              <Image width={110} src={`/${item.frontImage?.path}`} />
              <Image width={110} src={`/${item.sideImage?.path}`} />
            </Space>
          </Col>
          <Col xs={24} sm={10}>
            <Progress
              percent={meta.percent}
              status={item.status === 'failed' ? 'exception' : undefined}
            />
            <div>
              Qty {item.qty} × {currency} {Number(item.pricePerUnit).toLocaleString('id-ID')}
            </div>
            <strong>
              Subtotal: {currency}{' '}
              {(Number(item.qty) * Number(item.pricePerUnit)).toLocaleString('id-ID')}
            </strong>
            {item.errorMessage ? (
              <Alert type="error" title={item.errorMessage} style={{ marginTop: 8 }} />
            ) : null}
          </Col>
          <Col xs={24} sm={6}>
            <ItemActions
              item={item}
              readonly={readonly}
              retrying={retry.isPending}
              removing={remove.isPending}
              onReview={() => setReviewing(true)}
              onRetry={() => retry.mutate()}
              onRemove={() => remove.mutate()}
            />
          </Col>
        </Row>
      </Card>
      <ReviewPurchaseItem
        item={item}
        purchaseId={purchaseId}
        open={reviewing}
        onClose={() => setReviewing(false)}
        onSaved={onSaved}
      />
    </List.Item>
  )
}

type ItemActionsProps = {
  item: AiPurchaseItem
  readonly: boolean
  retrying: boolean
  removing: boolean
  onReview: () => void
  onRetry: () => void
  onRemove: () => void
}

function ItemActions(props: ItemActionsProps) {
  const { item, readonly, retrying, removing, onReview, onRetry, onRemove } = props
  return (
    <Space wrap>
      {item.status === 'succeeded' ? (
        <Button icon={<Pencil size={16} />} onClick={onReview}>
          Review
        </Button>
      ) : null}
      {item.status === 'failed' ? (
        <Button icon={<RefreshCw size={16} />} loading={retrying} onClick={onRetry}>
          Coba lagi
        </Button>
      ) : null}
      {!readonly ? (
        <Button
          aria-label="Hapus produk"
          danger
          icon={<Trash2 size={16} />}
          loading={removing}
          onClick={onRemove}
        />
      ) : null}
    </Space>
  )
}
