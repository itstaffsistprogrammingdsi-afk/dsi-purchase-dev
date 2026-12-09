import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('purchasing_capture_photos', (table) => {
      table.dropUnique(['item_id', 'side'])
      table.index(['item_id', 'side'])
    })
  }

  async down() {
    this.schema.alterTable('purchasing_capture_photos', (table) => {
      table.dropIndex(['item_id', 'side'])
      table.unique(['item_id', 'side'])
    })
  }
}
