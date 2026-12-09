import { Purchase } from '#types/model.type'
import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import {
  Button,
  Col,
  Form,
  Input,
  Pagination,
  Row,
  Space,
  Table,
  TableColumnsType,
  Tag,
  theme,
} from 'antd'
// This app has no Tuyau client/provider, so use Inertia's regular href-based Link.
// eslint-disable-next-line @adonisjs/prefer-adonisjs-inertia-link
import { Link } from '@inertiajs/react'
import { RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo } from 'react'

function getPurchaseEditorUrl(purchase: Purchase) {
  if (purchase.inputSource === 'ai') return `/purchase-ai/${purchase.id}`
  if (purchase.inputSource === 'simple' || purchase.canonicalSupplierPurchaseId) {
    return `/purchase-simple/${purchase.id}`
  }
  return `/purchase/${purchase.id}`
}

export function PurchaseList() {
  const { props } = usePage<PageProps>()
  const { purchases, filter } = props
  const [form] = Form.useForm<PurchaseFilter>()
  const {
    token: { colorBgContainer, borderRadiusSM },
  } = theme.useToken()

  const columns = useMemo(
    (): TableColumnsType<Purchase> => [
      { title: 'Batch', dataIndex: 'batchNumber' },
      { title: 'Supplier', dataIndex: ['supplier', 'name'], render: (value) => value ?? '-' },
      { title: 'Tipe', dataIndex: 'purchaseType' },
      { title: 'Negara', dataIndex: 'country' },
      { title: 'No. Pembelian', dataIndex: 'purchaseNumber' },
      {
        title: 'Sumber Input',
        key: 'inputSource',
        render: (_, purchase) =>
          purchase.inputSource === 'ai' ? (
            <Tag color="purple">Pembelian AI</Tag>
          ) : purchase.inputSource === 'legacy' ? (
            <Tag>Legacy</Tag>
          ) : (
            <Tag color="blue">Pembelian Cepat</Tag>
          ),
      },
    ],
    []
  )

  const handleFilter = useCallback(() => {
    router.get('/purchase', form.getFieldsValue(), {
      preserveState: true,
      replace: true,
    })
  }, [form])

  const handleReset = useCallback(() => {
    form.resetFields()
    router.get('/purchase', {}, { preserveState: true, replace: true })
  }, [form])

  useEffect(() => {
    form.setFieldsValue(filter)
  }, [filter, form])

  return (
    <div
      style={{
        padding: '1rem',
        background: colorBgContainer,
        borderRadius: borderRadiusSM,
      }}
    >
      <Form form={form} layout="vertical" initialValues={filter} onFinish={handleFilter}>
        <Row gutter={[12, 0]} align="bottom">
          <Col xs={24} md={8} xl={6}>
            <Form.Item label="Nomor batch" name="batchNumber">
              <Input allowClear placeholder="Cari nomor batch" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8} xl={6}>
            <Form.Item label="Supplier" name="supplier">
              <Input allowClear placeholder="Cari nama supplier" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8} xl={6}>
            <Form.Item>
              <Space wrap>
                <Button htmlType="submit" type="primary" icon={<Search size={18} />}>
                  Cari
                </Button>
                <Button onClick={handleReset} icon={<RotateCcw size={18} />}>
                  Reset
                </Button>
              </Space>
            </Form.Item>
          </Col>
        </Row>
      </Form>
      <Table
        className="purchase-list-desktop-table"
        rowKey={'id'}
        size="small"
        onRow={(purchase) => ({
          onClick: () => router.get(getPurchaseEditorUrl(purchase)),
          style: { cursor: 'pointer' },
        })}
        columns={columns}
        dataSource={purchases.data ?? []}
        pagination={{
          total: purchases.metadata.total,
          current: purchases.metadata.currentPage,
          pageSize: purchases.metadata.perPage,
          simple: { readOnly: true },
        }}
        onChange={(pagination) => {
          router.get(
            '/purchase',
            {
              page: pagination.current,
              ...form.getFieldsValue(),
            },
            {
              preserveState: true,
              replace: true,
            }
          )
        }}
      />
      <div className="purchase-list-mobile">
        <div className="purchase-list-mobile-cards">
          {(purchases.data ?? []).map((purchase) => (
            <Link
              key={purchase.id}
              href={getPurchaseEditorUrl(purchase)}
              className="purchase-list-mobile-card"
              aria-label={`Buka pembelian ${purchase.purchaseNumber}`}
            >
              <div className="purchase-list-mobile-heading">
                <strong>{purchase.purchaseNumber || 'Nomor belum tersedia'}</strong>
                {purchase.inputSource === 'ai' ? (
                  <Tag color="purple">Pembelian AI</Tag>
                ) : purchase.inputSource === 'legacy' ? (
                  <Tag>Legacy</Tag>
                ) : (
                  <Tag color="blue">Pembelian Cepat</Tag>
                )}
              </div>
              <strong className="purchase-list-mobile-supplier">
                {purchase.supplier?.name || 'Supplier belum tersedia'}
              </strong>
              <div className="purchase-list-mobile-details">
                <span>Batch</span>
                <span>{purchase.batchNumber || '-'}</span>
                <span>Tipe</span>
                <span>{purchase.purchaseType || '-'}</span>
                <span>Negara</span>
                <span>{purchase.country || '-'}</span>
              </div>
            </Link>
          ))}
          {!purchases.data?.length && <p className="purchase-list-empty">Tidak ada pembelian.</p>}
        </div>
        <Pagination
          className="purchase-list-mobile-pagination"
          simple
          showSizeChanger={false}
          total={purchases.metadata.total}
          current={purchases.metadata.currentPage}
          pageSize={purchases.metadata.perPage}
          onChange={(page) => {
            router.get(
              '/purchase',
              { page, ...form.getFieldsValue() },
              { preserveState: true, replace: true }
            )
          }}
        />
      </div>
    </div>
  )
}

type PageProps = {
  purchases: PaginatedResponse<Purchase>
  filter: PurchaseFilter
}

type PurchaseFilter = {
  batchNumber?: string
  supplier?: string
}
