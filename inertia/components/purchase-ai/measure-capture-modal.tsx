import type { SupplierPurchase } from '#types/model.type'
import { Modal } from 'antd'
import { useEffect } from 'react'

type Props = {
  open: boolean
  purchase: SupplierPurchase
  onClose: () => void
  onDone: () => void
}

export function MeasureCaptureModal({ open, purchase, onClose, onDone }: Props) {
  useEffect(() => {
    if (!open) return
    const handler = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (event.data?.type !== 'measure:done') return
      onDone()
      onClose()
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [open, onClose, onDone])

  const params = new URLSearchParams({
    purchaseId: purchase.id,
    purchaseNumber: purchase.internalNumber,
    supplierName: purchase.supplier?.name ?? '',
    supplierAddress: purchase.supplier?.address ?? '',
    supplierCity: purchase.supplier?.city ?? '',
    supplierInvoiceNumber: purchase.supplierInvoiceNumber ?? '',
    invoiceDate: purchase.invoiceDate?.slice(0, 10) ?? '',
    currency: purchase.currency ?? '',
    exchangeRate: purchase.exchangeRate == null ? '' : String(purchase.exchangeRate),
    batchNumber: purchase.batch?.batchNumber ?? '',
    region: purchase.batch?.country ?? '',
    embedded: '1',
  })

  return (
    <Modal
      className="measure-capture-modal"
      title="Ukur barang"
      open={open}
      onCancel={onClose}
      footer={null}
      width="min(1180px, 96vw)"
      destroyOnHidden
      styles={{ body: { padding: 0 }, content: { padding: 0, overflow: 'hidden' } }}
    >
      <iframe
        src={`/purchasing/ukur?${params.toString()}`}
        title={`Ukur barang untuk ${purchase.internalNumber}`}
        allow="camera; microphone; fullscreen"
        style={{
          width: '100%',
          height: 'min(78vh, 900px)',
          border: 0,
          borderRadius: 8,
          background: '#f6f3f6',
        }}
      />
    </Modal>
  )
}
