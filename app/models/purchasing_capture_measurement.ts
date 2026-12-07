import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import PurchasingCaptureItem from './purchasing_capture_item.js'

export default class PurchasingCaptureMeasurement extends BaseModel {
  static table = 'purchasing_capture_measurements'

  @column({ isPrimary: true }) declare id: string
  @column() declare itemId: string
  @column() declare photoId: string | null
  @column() declare kind: string
  @column() declare label: string | null
  @column() declare measuredMm: number | null
  @column() declare correctedMm: number | null
  @column() declare quality: string

  @belongsTo(() => PurchasingCaptureItem, { foreignKey: 'itemId' })
  declare item: BelongsTo<typeof PurchasingCaptureItem>
}
