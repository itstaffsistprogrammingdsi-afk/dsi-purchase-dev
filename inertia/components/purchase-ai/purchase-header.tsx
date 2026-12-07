import type { PurchaseBatch, SupplierPurchase } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Button, Card, Col, Descriptions, Form, Input, Modal, Row, Select, Tag } from 'antd'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { SupplierSelect } from '~/components/selects/supplier-select'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { DraftPurchaseForm, PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'
import { CurrencySelect } from '../selects/currency-select'

type Props = {
  purchase: SupplierPurchase
  batches: PurchaseBatch[]
  onSaved: PurchaseMutationCallback
}

export function PurchaseHeader({ purchase, batches, onSaved }: Props) {
  const [editing, setEditing] = useState(false)
  const [form] = Form.useForm<DraftPurchaseForm>()
  const purchaseType = Form.useWatch('purchaseType', form)
  const { message } = useMessage()
  const update = useMutation({
    mutationFn: (values: DraftPurchaseForm) =>
      axiosIns.put(`/api/purchase-ai/${purchase.id}`, values),
    onSuccess: () => {
      message.success('Header pembelian disimpan')
      setEditing(false)
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const openEdit = () => {
    form.setFieldsValue({
      supplierId: purchase.supplierId,
      purchaseType: purchase.purchaseType,
      purchaseBatchId: purchase.purchaseBatchId ?? undefined,
      supplierInvoiceNumber: purchase.supplierInvoiceNumber ?? undefined,
      invoiceDate: purchase.invoiceDate?.slice(0, 10),
      currency: purchase.currency,
      exchangeRate: purchase.exchangeRate ?? undefined,
      dueDate: purchase.dueDate?.slice(0, 10),
    })
    setEditing(true)
  }

  const batchOptions = batches
    .filter((batch) => !purchaseType || batch.purchaseType === purchaseType)
    .map((batch) => ({ value: batch.id, label: batch.batchNumber }))

  return (
    <Card
      title={purchase.internalNumber}
      extra={
        purchase.workflowStatus === 'draft' ? (
          <Button icon={<Pencil size={16} />} onClick={openEdit}>
            Ubah header
          </Button>
        ) : null
      }
    >
      <Descriptions column={{ xs: 1, md: 3 }}>
        <Descriptions.Item label="Supplier">{purchase.supplier?.name}</Descriptions.Item>
        <Descriptions.Item label="Invoice supplier">
          {purchase.supplierInvoiceNumber || <Tag color="warning">Belum diisi</Tag>}
        </Descriptions.Item>
        <Descriptions.Item label="Keberangkatan">
          {purchase.batch?.batchNumber ?? 'Tanpa keberangkatan'}
        </Descriptions.Item>
        <Descriptions.Item label="Tipe">{purchase.purchaseType}</Descriptions.Item>
        <Descriptions.Item label="Mata uang">{purchase.currency}</Descriptions.Item>
        <Descriptions.Item label="Status">
          <Tag color={purchase.workflowStatus === 'draft' ? 'gold' : 'green'}>
            {purchase.workflowStatus}
          </Tag>
        </Descriptions.Item>
      </Descriptions>
      <Modal
        title="Ubah header pembelian"
        open={editing}
        onCancel={() => setEditing(false)}
        onOk={() => form.submit()}
        confirmLoading={update.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          onValuesChange={(changedValues) => {
            if (changedValues.purchaseType) form.setFieldValue('purchaseBatchId', undefined)
          }}
          onFinish={(values) => update.mutate(values)}
        >
          <Form.Item label="Supplier" name="supplierId" rules={[{ required: true }]}>
            <SupplierSelect />
          </Form.Item>
          <Form.Item label="Tipe" name="purchaseType" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'import', label: 'Impor' },
                { value: 'local', label: 'Lokal' },
              ]}
            />
          </Form.Item>
          <Form.Item
            label="Keberangkatan"
            name="purchaseBatchId"
            rules={[
              { required: purchaseType === 'import', message: 'Wajib untuk pembelian impor' },
            ]}
          >
            <Select allowClear options={batchOptions} />
          </Form.Item>
          <Form.Item label="Nomor invoice supplier" name="supplierInvoiceNumber">
            <Input />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Tanggal invoice" name="invoiceDate">
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Jatuh tempo" name="dueDate">
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Mata uang" name="currency" rules={[{ required: true }]}>
            <CurrencySelect />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}
