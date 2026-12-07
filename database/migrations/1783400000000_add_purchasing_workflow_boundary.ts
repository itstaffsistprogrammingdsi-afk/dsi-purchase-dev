import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('supplier_purchases', (table) => {
      table
        .enum('workflow_status', ['draft', 'reviewed', 'approved', 'finalized', 'cancelled'])
        .notNullable()
        .defaultTo('draft')
      table.timestamp('reviewed_at', { useTz: true }).nullable()
      table.timestamp('approved_at', { useTz: true }).nullable()
      table.index(['workflow_status'])
    })

    this.schema.createTable('purchasing_audit_logs', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table
        .uuid('supplier_purchase_id')
        .notNullable()
        .references('id')
        .inTable('supplier_purchases')
        .onDelete('CASCADE')
      table.uuid('actor_id').references('id').inTable('users').onDelete('SET NULL')
      table.string('action', 64).notNullable()
      table.string('from_status', 32).nullable()
      table.string('to_status', 32).nullable()
      table.jsonb('metadata').nullable()
      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.index(['supplier_purchase_id', 'created_at'])
    })

    this.defer(async (db) => {
      await db.rawQuery(`
        UPDATE supplier_purchases
        SET workflow_status = CASE
          WHEN status = 'cancelled' THEN 'cancelled'
          WHEN status = 'finalized' OR input_method = 'legacy' THEN 'finalized'
          ELSE 'draft'
        END,
        finalized_at = COALESCE(finalized_at, CASE WHEN status = 'finalized' THEN updated_at ELSE NULL END)
      `)
    })
  }

  async down() {
    this.schema.dropTable('purchasing_audit_logs')
    this.schema.alterTable('supplier_purchases', (table) => {
      table.dropColumn('workflow_status')
      table.dropColumn('reviewed_at')
      table.dropColumn('approved_at')
    })
  }
}
