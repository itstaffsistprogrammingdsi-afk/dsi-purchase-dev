import type { AxiosError } from 'axios'

export function getApiError(error: unknown) {
  return (error as AxiosError<{ message?: string }>).response?.data?.message ?? 'Operasi gagal'
}

export function calculatePurchaseTotal(items: Array<{ qty: number; pricePerUnit: number }>) {
  return items.reduce((total, item) => total + Number(item.qty) * Number(item.pricePerUnit), 0)
}
