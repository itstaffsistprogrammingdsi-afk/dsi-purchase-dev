import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('purchasing_capture_visits', (table) => {
      table.uuid('id').primary()
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT')
      table.string('name', 200).notNullable()
      table.string('supplier_name', 200)
      table.text('notes')
      table.integer('version').notNullable().defaultTo(1)
      table.timestamps(true, true)
      table.index(['user_id', 'updated_at'])
    })

    this.schema.createTable('purchasing_capture_items', (table) => {
      table.uuid('id').primary()
      table.uuid('visit_id').notNullable().references('id').inTable('purchasing_capture_visits').onDelete('CASCADE')
      table.uuid('supplier_purchase_id').references('id').inTable('supplier_purchases').onDelete('SET NULL')
      table.uuid('product_id').references('id').inTable('products').onDelete('SET NULL')
      table.uuid('category_id').references('id').inTable('product_categories').onDelete('SET NULL')
      table.string('code', 120)
      table.string('name', 250).notNullable()
      table.text('notes')
      table.decimal('qty', 15, 3).notNullable().defaultTo(1)
      table.decimal('price_per_unit', 18, 2).notNullable().defaultTo(0)
      table.integer('version').notNullable().defaultTo(1)
      table.timestamps(true, true)
      table.index(['visit_id', 'updated_at'])
      table.index(['supplier_purchase_id'])
    })

    this.schema.createTable('purchasing_capture_photos', (table) => {
      table.uuid('id').primary()
      table.uuid('item_id').notNullable().references('id').inTable('purchasing_capture_items').onDelete('CASCADE')
      table.enum('side', ['front', 'back', 'left', 'right', 'top', 'bottom']).notNullable()
      table.string('path', 500).notNullable()
      table.string('sha256', 64).notNullable()
      table.timestamps(true, true)
      table.unique(['item_id', 'side'])
    })

    this.schema.createTable('purchasing_capture_measurements', (table) => {
      table.uuid('id').primary()
      table.uuid('item_id').notNullable().references('id').inTable('purchasing_capture_items').onDelete('CASCADE')
      table.uuid('photo_id').references('id').inTable('purchasing_capture_photos').onDelete('SET NULL')
      table.string('kind', 32).notNullable()
      table.string('label', 100)
      table.jsonb('points')
      table.jsonb('reference')
      table.decimal('measured_mm', 12, 3)
      table.decimal('corrected_mm', 12, 3)
      table.string('quality', 32).notNullable().defaultTo('manual')
      table.integer('version').notNullable().defaultTo(1)
      table.timestamps(true, true)
      table.index(['item_id'])
    })

    this.schema.createTable('purchasing_capture_references', (table) => {
      table.uuid('id').primary()
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.string('name', 120).notNullable()
      table.decimal('width_mm', 12, 3).notNullable()
      table.decimal('height_mm', 12, 3).notNullable()
      table.boolean('verified').notNullable().defaultTo(false)
      table.timestamps(true, true)
      table.index(['user_id'])
    })
  }

  async down() {
    this.schema.dropTable('purchasing_capture_measurements')
    this.schema.dropTable('purchasing_capture_photos')
    this.schema.dropTable('purchasing_capture_references')
    this.schema.dropTable('purchasing_capture_items')
    this.schema.dropTable('purchasing_capture_visits')
  }
}
