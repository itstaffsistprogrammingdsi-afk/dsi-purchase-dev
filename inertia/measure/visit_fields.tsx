import type { CachedMaster, Visit } from './store'

export type VisitHeader = Pick<
  Visit,
  | 'supplierId'
  | 'supplierName'
  | 'supplierAddress'
  | 'supplierContact'
  | 'supplierPhone'
  | 'supplierCity'
  | 'purchaseBatchId'
  | 'batchNumber'
  | 'supplierInvoiceNumber'
  | 'invoiceDate'
  | 'currency'
  | 'exchangeRate'
  | 'picName'
  | 'region'
  | 'warehouseId'
  | 'warehouseName'
  | 'divisionId'
  | 'divisionName'
>

export const emptyVisitHeader: VisitHeader = {
  supplierId: null,
  supplierName: '',
  supplierAddress: '',
  supplierContact: '',
  supplierPhone: '',
  supplierCity: '',
  purchaseBatchId: null,
  batchNumber: '',
  supplierInvoiceNumber: '',
  invoiceDate: '',
  currency: '',
  exchangeRate: null,
  picName: '',
  region: '',
  warehouseId: null,
  warehouseName: '',
  divisionId: null,
  divisionName: '',
}

const currencies = ['CNY', 'RMB', 'USD', 'IDR', 'EUR', 'SGD']

export function VisitFields({
  value,
  onChange,
  masters,
  compact = false,
}: {
  value: VisitHeader
  onChange: (patch: Partial<VisitHeader>) => void
  masters: CachedMaster[]
  compact?: boolean
}) {
  const suppliers = masters.filter((master) => master.kind === 'supplier')
  const batches = masters.filter((master) => master.kind === 'batch')
  const warehouses = masters.filter((master) => master.kind === 'warehouse')
  const divisions = masters.filter((master) => master.kind === 'division')

  function pickSupplier(id: string) {
    const supplier = suppliers.find((entry) => entry.refId === id)
    if (!supplier) return onChange({ supplierId: null })
    onChange({
      supplierId: supplier.refId,
      supplierName: supplier.name,
      supplierAddress: String(supplier.data.address ?? ''),
      supplierCity: String(supplier.data.city ?? ''),
      currency: value.currency || String(supplier.data.currency ?? ''),
    })
  }

  function pickBatch(id: string) {
    const batch = batches.find((entry) => entry.refId === id)
    if (!batch) return onChange({ purchaseBatchId: null })
    onChange({
      purchaseBatchId: batch.refId,
      batchNumber: batch.name,
      exchangeRate:
        batch.data.exchangeRate === null || batch.data.exchangeRate === undefined
          ? value.exchangeRate
          : Number(batch.data.exchangeRate),
    })
  }

  function pickWarehouse(id: string) {
    const warehouse = warehouses.find((entry) => entry.refId === id)
    onChange({ warehouseId: warehouse?.refId ?? null, warehouseName: warehouse?.name ?? '' })
  }

  function pickDivision(id: string) {
    const division = divisions.find((entry) => entry.refId === id)
    onChange({ divisionId: division?.refId ?? null, divisionName: division?.name ?? '' })
  }

  const essential = (
    <>
      <label>
        Supplier
        <select value={value.supplierId ?? ''} onChange={(event) => pickSupplier(event.target.value)}>
          <option value="">Pilih supplier</option>
          {suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.refId}>
              {supplier.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Batch / keberangkatan
        <select value={value.purchaseBatchId ?? ''} onChange={(event) => pickBatch(event.target.value)}>
          <option value="">Pilih batch</option>
          {batches.map((batch) => (
            <option key={batch.id} value={batch.refId}>
              {batch.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        No. invoice supplier
        <input
          value={value.supplierInvoiceNumber}
          onChange={(event) => onChange({ supplierInvoiceNumber: event.target.value })}
          placeholder="Nomor nota / PI"
        />
      </label>
      <label>
        Tanggal invoice
        <input
          type="date"
          value={value.invoiceDate}
          onChange={(event) => onChange({ invoiceDate: event.target.value })}
        />
      </label>
      <label>
        Mata uang
        <input
          list="measure-currencies"
          value={value.currency}
          onChange={(event) => onChange({ currency: event.target.value.toUpperCase() })}
          placeholder="CNY"
        />
        <datalist id="measure-currencies">
          {currencies.map((currency) => (
            <option key={currency} value={currency} />
          ))}
        </datalist>
      </label>
    </>
  )

  const advanced = (
    <>
      <label>
        Kurs
        <input
          type="number"
          min="0"
          step="0.0001"
          value={value.exchangeRate ?? ''}
          onChange={(event) =>
            onChange({
              exchangeRate: event.target.value === '' ? null : Number(event.target.value),
            })
          }
          placeholder="Opsional"
        />
      </label>
      <label>
        PIC pemilik barang
        <input
          value={value.picName}
          onChange={(event) => onChange({ picName: event.target.value })}
          placeholder="Nama PIC"
        />
      </label>
      <label>
        Region
        <input
          value={value.region}
          onChange={(event) => onChange({ region: event.target.value })}
          placeholder="Contoh: China"
        />
      </label>
      <label>
        Gudang
        <select value={value.warehouseId ?? ''} onChange={(event) => pickWarehouse(event.target.value)}>
          <option value="">Pilih gudang</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.refId}>
              {warehouse.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Divisi
        <select value={value.divisionId ?? ''} onChange={(event) => pickDivision(event.target.value)}>
          <option value="">Pilih divisi</option>
          {divisions.map((division) => (
            <option key={division.id} value={division.refId}>
              {division.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Alamat supplier
        <input
          value={value.supplierAddress}
          onChange={(event) => onChange({ supplierAddress: event.target.value })}
          placeholder="Alamat"
        />
      </label>
      <label>
        Kota supplier
        <input
          value={value.supplierCity}
          onChange={(event) => onChange({ supplierCity: event.target.value })}
          placeholder="Kota"
        />
      </label>
      <label>
        Nama kontak supplier
        <input
          value={value.supplierContact}
          onChange={(event) => onChange({ supplierContact: event.target.value })}
          placeholder="Nama kontak"
        />
      </label>
      <label>
        Kontak supplier
        <input
          value={value.supplierPhone}
          onChange={(event) => onChange({ supplierPhone: event.target.value })}
          placeholder="Telepon / WeChat"
        />
      </label>
    </>
  )

  return (
    <div className="field-grid">
      {essential}
      {compact ? (
        <>
          <p className="field-hint field-wide">
            Cukup pilih supplier/batch. Detail lain opsional dan bisa diisi nanti di halaman
            pembelian.
          </p>
          <details className="nested-details field-wide">
            <summary>Detail lainnya (opsional)</summary>
            <div className="field-grid">{advanced}</div>
          </details>
        </>
      ) : (
        advanced
      )}
    </div>
  )
}
