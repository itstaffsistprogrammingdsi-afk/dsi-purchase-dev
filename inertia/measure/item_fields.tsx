import type { CachedMaster, CaptureItem } from './store'

function numberOrNull(value: string) {
  if (value.trim() === '') return null
  const number = Number(value.replace(',', '.'))
  return Number.isFinite(number) ? number : null
}

function cmToMm(value: string) {
  const cm = numberOrNull(value)
  return cm === null ? null : Math.round(cm * 10 * 100) / 100
}

function mmToCm(value: number | null) {
  return value === null || value === undefined ? '' : String(value / 10)
}

export function ItemDetails({
  item,
  masters,
  onSave,
}: {
  item: CaptureItem
  masters: CachedMaster[]
  onSave: (patch: Partial<CaptureItem>) => void
}) {
  const types = masters.filter((master) => master.kind === 'type')


  function pickType(id: string) {
    const type = types.find((entry) => entry.refId === id)
    onSave({ typeId: type?.refId ?? null, typeName: type?.name ?? '' })
  }

  return (
    <div className="field-grid">
      <label>
        Nama dagang
        <input
          key={`trade-${item.id}`}
          defaultValue={item.tradeName}
          onBlur={(event) => {
            if (event.target.value !== item.tradeName) onSave({ tradeName: event.target.value })
          }}
          placeholder="Nama dagang / supplier"
        />
      </label>
      <label>
        Tipe produk
        <select value={item.typeId ?? ''} onChange={(event) => pickType(event.target.value)}>
          <option value="">Pilih tipe</option>
          {types.map((type) => (
            <option key={type.id} value={type.refId}>
              {type.name}
            </option>
          ))}
          {item.typeId && !types.some((type) => type.refId === item.typeId) && (
            <option value={item.typeId}>{item.typeName || 'Tipe tersimpan'}</option>
          )}
        </select>
      </label>
      <label className="field-wide">
        Deskripsi barang
        <textarea
          key={`description-${item.id}`}
          defaultValue={item.description}
          rows={2}
          onBlur={(event) => {
            if (event.target.value !== item.description)
              onSave({ description: event.target.value })
          }}
          placeholder="Bahan, warna, ukuran, atau catatan supplier"
        />
      </label>
      <label>
        Grup varian
        <input
          key={`variant-group-${item.id}`}
          defaultValue={item.variantGroup}
          onBlur={(event) => {
            if (event.target.value !== item.variantGroup)
              onSave({ variantGroup: event.target.value })
          }}
          placeholder="Contoh: Spidol"
        />
      </label>
      <label>
        Warna / varian
        <input
          key={`variant-label-${item.id}`}
          defaultValue={item.variantLabel}
          onBlur={(event) => {
            if (event.target.value !== item.variantLabel)
              onSave({ variantLabel: event.target.value })
          }}
          placeholder="Contoh: Merah"
        />
      </label>
      <label>
        Kode varian / SKU
        <input
          key={`variant-code-${item.id}`}
          defaultValue={item.variantCode}
          onBlur={(event) => {
            if (event.target.value !== item.variantCode)
              onSave({ variantCode: event.target.value })
          }}
          placeholder="Contoh: SPD-MRH"
        />
      </label>
      <div className="field-wide dimension-grid">
        <span className="field-label">Dimensi barang (cm)</span>
        <label>
          Panjang
          <input
            key={`length-${item.id}`}
            type="text"
            inputMode="decimal"
            defaultValue={mmToCm(item.lengthMm)}
            onBlur={(event) => {
              const next = cmToMm(event.target.value)
              if (next !== item.lengthMm) onSave({ lengthMm: next })
            }}
            placeholder="0"
          />
        </label>
        <label>
          Lebar
          <input
            key={`width-${item.id}`}
            type="text"
            inputMode="decimal"
            defaultValue={mmToCm(item.widthMm)}
            onBlur={(event) => {
              const next = cmToMm(event.target.value)
              if (next !== item.widthMm) onSave({ widthMm: next })
            }}
            placeholder="0"
          />
        </label>
        <label>
          Tinggi
          <input
            key={`height-${item.id}`}
            type="text"
            inputMode="decimal"
            defaultValue={mmToCm(item.heightMm)}
            onBlur={(event) => {
              const next = cmToMm(event.target.value)
              if (next !== item.heightMm) onSave({ heightMm: next })
            }}
            placeholder="0"
          />
        </label>
        <label>
          Diameter
          <input
            key={`diameter-${item.id}`}
            type="text"
            inputMode="decimal"
            defaultValue={mmToCm(item.diameterMm)}
            onBlur={(event) => {
              const next = cmToMm(event.target.value)
              if (next !== item.diameterMm) onSave({ diameterMm: next })
            }}
            placeholder="0"
          />
        </label>
      </div>
      <label>
        Mata uang
        <input
          key={`currency-${item.id}`}
          defaultValue={item.currency}
          onBlur={(event) => {
            if (event.target.value !== item.currency)
              onSave({ currency: event.target.value.toUpperCase() })
          }}
          placeholder="CNY"
        />
      </label>
      <label>
        Diskon
        <input
          key={`discount-${item.id}`}
          type="number"
          min="0"
          step="0.01"
          defaultValue={item.discount ?? ''}
          onBlur={(event) => onSave({ discount: numberOrNull(event.target.value) })}
        />
      </label>
      <label>
        Harga mould
        <input
          key={`mould-price-${item.id}`}
          type="number"
          min="0"
          step="0.01"
          defaultValue={item.mouldPrice ?? ''}
          onBlur={(event) => onSave({ mouldPrice: numberOrNull(event.target.value) })}
        />
      </label>
      <label>
        Jumlah mould
        <input
          key={`mould-qty-${item.id}`}
          type="number"
          min="0"
          step="1"
          defaultValue={item.mouldQty ?? ''}
          onBlur={(event) => {
            const value = numberOrNull(event.target.value)
            onSave({ mouldQty: value === null ? null : Math.max(0, Math.round(value)) })
          }}
        />
      </label>
      <label>
        Ongkir
        <input
          key={`shipping-${item.id}`}
          type="number"
          min="0"
          step="0.01"
          defaultValue={item.shippingCost ?? ''}
          onBlur={(event) => onSave({ shippingCost: numberOrNull(event.target.value) })}
        />
      </label>
      <label>
        Forwarder
        <input
          key={`forwarder-${item.id}`}
          defaultValue={item.forwarder}
          onBlur={(event) => {
            if (event.target.value !== item.forwarder) onSave({ forwarder: event.target.value })
          }}
          placeholder="Nama forwarder"
        />
      </label>
      <label>
        Kode reorder
        <input
          key={`reorder-${item.id}`}
          defaultValue={item.reorderCode}
          onBlur={(event) => {
            if (event.target.value !== item.reorderCode)
              onSave({ reorderCode: event.target.value })
          }}
        />
      </label>
      <label>
        Verifikasi barang datang
        <select
          value={item.verificationStatus}
          onChange={(event) => onSave({ verificationStatus: event.target.value })}
        >
          <option value="">Belum dicek</option>
          <option value="Sesuai">Sesuai</option>
          <option value="Tidak sesuai">Tidak sesuai</option>
          <option value="Sebagian">Sebagian</option>
        </select>
      </label>
      <label className="field-wide">
        Link desain
        <input
          key={`design-${item.id}`}
          defaultValue={item.designLink}
          onBlur={(event) => {
            if (event.target.value !== item.designLink) onSave({ designLink: event.target.value })
          }}
          placeholder="https://..."
        />
      </label>
    </div>
  )
}
