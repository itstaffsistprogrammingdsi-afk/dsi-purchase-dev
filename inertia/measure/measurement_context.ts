import type { Visit } from './store'

export function findLinkedVisit(rows: Visit[], purchaseId: string): Visit | undefined {
  return rows.find((row) => row.purchaseId === purchaseId)
}
