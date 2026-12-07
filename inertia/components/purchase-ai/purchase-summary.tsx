import type { AiPurchaseItem } from '#types/model.type'
import { Card, Col, Row, Statistic } from 'antd'

type Props = {
  items: AiPurchaseItem[]
  captureCount: number
  currency: string
  total: number
}

export function PurchaseSummary({ items, captureCount, currency, total }: Props) {
  const completed = items.filter((item) => item.status === 'succeeded').length

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Jumlah produk" value={items.length + captureCount} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Hasil AI siap" value={completed} suffix={`/ ${items.length}`} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Grand total" value={total} prefix={currency} precision={2} />
        </Card>
      </Col>
    </Row>
  )
}
