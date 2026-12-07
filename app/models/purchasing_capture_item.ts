import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import SupplierPurchase from './supplier_purchase.js'
import PurchasingCaptureMeasurement from './purchasing_capture_measurement.js'

export default class PurchasingCaptureItem extends BaseModel {
  static table = 'purchasing_capture_items'

  @column({ isPrimary: true }) declare id: string
  @column() declare visitId: string
  @column() declare supplierPurchaseId: string | null
  @column() declare productId: string | null
  @column() declare categoryId: string | null
  @column() declare name: string
  @column() declare code: string | null
  @column() declare notes: string | null
  @column() declare qty: number
  @column() declare pricePerUnit: number
  @column() declare version: number

  @belongsTo(() => SupplierPurchase) declare supplierPurchase: BelongsTo<typeof SupplierPurchase>
  @hasMany(() => PurchasingCaptureMeasurement, { foreignKey: 'itemId' })
  declare measurements: HasMany<typeof PurchasingCaptureMeasurement>
}
