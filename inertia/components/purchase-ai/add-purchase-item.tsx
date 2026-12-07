import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Col, Form, Modal, Row, Space, Upload } from 'antd'
import type { UploadFile, UploadProps } from 'antd'
import imageCompression from 'browser-image-compression'
import { Camera, Plus } from 'lucide-react'
import { useState } from 'react'
import { MoneyInput } from '~/components/input/money-input'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'

type AddItemForm = {
  frontImage: UploadFile[]
  sideImage: UploadFile[]
  qty: number
  pricePerUnit: number
}

type Props = {
  purchaseId: string
  onSaved: PurchaseMutationCallback
}

const uploadProps: UploadProps = {
  beforeUpload: () => false,
  maxCount: 1,
  accept: 'image/*',
  listType: 'picture-card',
}

export function AddPurchaseItem({ purchaseId, onSaved }: Props) {
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<AddItemForm>()
  const { message } = useMessage()
  const upload = useMutation({
    mutationFn: async (values: AddItemForm) => {
      const front = values.frontImage?.[0]?.originFileObj
      const side = values.sideImage?.[0]?.originFileObj
      if (!front || !side) throw new Error('Foto front dan side wajib diisi')

      const [compressedFront, compressedSide] = await Promise.all([
        imageCompression(front, { maxSizeMB: 2, maxWidthOrHeight: 2200 }),
        imageCompression(side, { maxSizeMB: 2, maxWidthOrHeight: 2200 }),
      ])
      const data = new FormData()
      data.append('frontImage', compressedFront)
      data.append('sideImage', compressedSide)
      data.append('qty', String(values.qty))
      data.append('pricePerUnit', String(values.pricePerUnit))
      return axiosIns.post(`/api/purchase-ai/${purchaseId}/items`, data)
    },
    onSuccess: () => {
      message.success('Foto diunggah dan masuk antrean AI')
      form.resetFields()
      setOpen(false)
      onSaved()
    },
    onError: (error) =>
      message.error(
        error instanceof Error && !('response' in error) ? error.message : getApiError(error)
      ),
  })

  return (
    <>
      <Button type="primary" icon={<Plus size={16} />} onClick={() => setOpen(true)}>
        Tambah Produk
      </Button>
      <Modal
        title="Foto produk"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={upload.isPending}
        okText="Upload & Analisis"
      >
        <Alert
          type="warning"
          showIcon
          title="Letakkan penggaris Joyko 30 cm sejajar dengan produk pada kedua foto."
          style={{ marginBottom: 16 }}
        />
        <Form
          form={form}
          layout="vertical"
          initialValues={{ qty: 1, pricePerUnit: 0 }}
          onFinish={(values) => upload.mutate(values)}
        >
          <Row gutter={16}>
            <Col span={12}>
              <PhotoField name="frontImage" label="Front view" />
            </Col>
            <Col span={12}>
              <PhotoField name="sideImage" label="Side view" />
            </Col>
            <Col span={12}>
              <Form.Item label="Qty" name="qty" rules={[{ required: true }]}>
                <MoneyInput min={1} precision={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Harga satuan" name="pricePerUnit" rules={[{ required: true }]}>
                <MoneyInput min={0} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

function PhotoField({ name, label }: { name: 'frontImage' | 'sideImage'; label: string }) {
  return (
    <Form.Item
      label={label}
      name={name}
      valuePropName="fileList"
      getValueFromEvent={(event) => event?.fileList}
      rules={[{ required: true }]}
    >
      <Upload {...uploadProps}>
        <Space orientation="vertical">
          <Camera size={20} />
          Ambil foto
        </Space>
      </Upload>
    </Form.Item>
  )
}
