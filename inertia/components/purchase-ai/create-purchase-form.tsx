import type { PurchaseBatch, SupplierPurchase } from '#types/model.type'
import { router } from '@inertiajs/react'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Card, Col, Form, Input, Row, Select, Space } from 'antd'
import dayjs from 'dayjs'
import { ShoppingCart } from 'lucide-react'
import { PageTitle } from '~/components/common/page_title'
import { SupplierSelect } from '~/components/selects/supplier-select'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { DraftPurchaseForm } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'
import { CurrencySelect } from '../selects/currency-select'

type Props = { batches: PurchaseBatch[] }

export function CreatePurchaseForm({ batches }: Props) {
  const [form] = Form.useForm<DraftPurchaseForm>()
  const purchaseType = Form.useWatch('purchaseType', form)
  const { message } = useMessage()
  const create = useMutation({
    mutationFn: (values: DraftPurchaseForm) =>
      axiosIns.post<SupplierPurchase>('/api/purchase-ai', values),
    onSuccess: ({ data }) => {
      message.success('Draft pembelian dibuat')
      router.visit(`/purchase-ai/${data.id}`)
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const batchOptions = batches
    .filter((batch) => !purchaseType || batch.purchaseType === purchaseType)
    .map((batch) => ({ value: batch.id, label: batch.batchNumber }))

  return (
    <Space
      className="purchase-ai-page purchase-ai-create-page"
      orientation="vertical"
      size="large"
      style={{ width: '100%' }}
    >
      <PageTitle
        title="Pembelian"
        subtitle="Mulai dengan supplier/toko dan informasi invoice. Barang bisa ditambahkan dari sesi ukur atau AI."
      />
      <Card className="purchase-ai-create-card">
        <Alert
          style={{ marginBottom: 16 }}
          type="info"
          showIcon
          title="Nomor invoice supplier boleh dilengkapi selama draft, tetapi wajib sebelum finalisasi."
        />
        <Form
          className="purchase-ai-create-form"
          form={form}
          layout="vertical"
          initialValues={{
            purchaseType: 'import',
            currency: 'CNY',
            invoiceDate: dayjs().format('YYYY-MM-DD'),
          }}
          onValuesChange={(changedValues) => {
            if (changedValues.purchaseType) form.setFieldValue('purchaseBatchId', undefined)
          }}
          onFinish={(values) => create.mutate(values)}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item label="Supplier terdaftar" name="supplierId">
                <SupplierSelect allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Atau nama toko baru" name="supplierName">
                <Input placeholder="Cukup isi nama toko" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Tipe" name="purchaseType" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'import', label: 'Impor' },
                    { value: 'local', label: 'Lokal' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                label="Keberangkatan"
                name="purchaseBatchId"
                rules={[
                  { required: purchaseType === 'import', message: 'Wajib untuk pembelian impor' },
                ]}
              >
                <Select allowClear options={batchOptions} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Mata uang" name="currency" rules={[{ required: true }]}>
                <CurrencySelect />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Nomor invoice supplier" name="supplierInvoiceNumber">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Tanggal invoice" name="invoiceDate">
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Jatuh tempo" name="dueDate">
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>
          <div className="purchase-ai-submit-bar">
            <Button
              htmlType="submit"
              type="primary"
              icon={<ShoppingCart size={18} />}
              loading={create.isPending}
            >
              Buat Draft Pembelian
            </Button>
          </div>
        </Form>
      </Card>
    </Space>
  )
}
