import { test } from '@japa/runner'
// @ts-ignore Frontend project emits this module at build time; Japa loads its source directly.
import { excelHeaders, makeWorkbook } from '../../inertia/measure/export.js'

test.group('Purchasing measurement export', () => {
  test('keeps the 61-column template and maps dimension, CBM, and photo names', ({ assert }) => {
    const visit = { id: 'visit-1', name: 'Toko Uji', supplierName: 'Toko Uji' }
    const item = {
      id: 'item-1',
      visitId: 'visit-1',
      name: 'Kotak',
      code: 'K-1',
      qty: 2,
      pricePerUnit: 1000,
    }
    const photos = [{ id: 'photo-1', itemId: 'item-1', side: 'front' }]
    const measurements = [
      { itemId: 'item-1', kind: 'length', measuredMm: 60, quality: 'estimated' },
      { itemId: 'item-1', kind: 'width', measuredMm: 35, quality: 'estimated' },
      { itemId: 'item-1', kind: 'height', measuredMm: 170, quality: 'estimated' },
    ]
    const sheet = makeWorkbook(
      visit as never,
      [item] as never,
      photos as never,
      measurements as never
    ).Sheets.Sheet1
    assert.equal(excelHeaders.length, 61)
    assert.equal(excelHeaders[16], 'PICTURE')
    assert.equal(excelHeaders[40], 'CBM')
    assert.equal(excelHeaders[46], 'UKURAN_KARTON_GUDANG')
    assert.equal(excelHeaders[49], 'DIMENSI BARANG')
    assert.equal(sheet.Q7.v, 'item-1_front.jpg')
    assert.closeTo(sheet.AO7.v, 0.000357, 0.00000001)
    assert.isUndefined(sheet.AU7)
    assert.equal(sheet.AX7.v, '6 x 3,5 x 17')
  })

  test('uses Indonesian labels when only some dimensions are measured', ({ assert }) => {
    const visit = { id: 'visit-1', name: 'Toko Uji', supplierName: 'Toko Uji' }
    const item = { id: 'item-1', visitId: 'visit-1', name: 'Kotak', code: 'K-1', qty: 1 }
    const measurements = [
      { itemId: 'item-1', kind: 'length', measuredMm: 175, quality: 'estimated' },
      { itemId: 'item-1', kind: 'diameter', correctedMm: 90, quality: 'corrected' },
    ]
    const sheet = makeWorkbook(visit as never, [item] as never, [] as never, measurements as never)
      .Sheets.Sheet1
    assert.equal(sheet.AX7.v, 'Panjang: 17,5 cm; Diameter: 9 cm')
  })
})
