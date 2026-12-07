import PurchasePolicy from '#policies/purchase_policy'
import SupplierPurchase from '#models/supplier_purchase'
import { SupplierPurchaseService } from '#services/supplier_purchase_service'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import { isAbsolute } from 'node:path'
import { Exception } from '@adonisjs/core/exceptions'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const sides = new Set(['front', 'back', 'left', 'right', 'top', 'bottom'])
const kinds = new Set(['length', 'width', 'height', 'diameter', 'custom'])

function requiredId(value: unknown) {
  if (typeof value !== 'string' || !uuid.test(value))
    throw new Exception('ID tidak valid', { status: 400 })
  return value
}

function text(value: unknown, limit: number) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : ''
}

function positive(value: unknown, fallback: number) {
  const number = Number(value ?? fallback)
  if (!Number.isFinite(number) || number <= 0)
    throw new Exception('Angka harus lebih besar dari nol', { status: 400 })
  return number
}

function validPoint(point: unknown) {
  if (!point || typeof point !== 'object') return false
  const value = point as { x?: unknown; y?: unknown }
  return (
    typeof value.x === 'number' &&
    typeof value.y === 'number' &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    value.x >= 0 &&
    value.x <= 1 &&
    value.y >= 0 &&
    value.y <= 1
  )
}

function photoPath(name?: string) {
  const root = env.get('UPLOAD_PATH')
  const parts = ['purchasing-capture', name].filter(Boolean) as string[]
  return isAbsolute(root) ? join(root, ...parts) : app.makePath(root, ...parts)
}

export default class PurchasingCaptureController {
  async page({ view, auth, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const user = await auth.getUserOrFail()
    return view.render('measure', { userId: user.id })
  }

  async bootstrap({ auth, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const user = await auth.getUserOrFail()
    const userId = user.id
    const [visits, items, photos, measurements, references, purchases, categories] =
      await Promise.all([
        db.from('purchasing_capture_visits').where('user_id', userId).orderBy('updated_at', 'desc'),
        db
          .from('purchasing_capture_items')
          .join('purchasing_capture_visits as v', 'v.id', 'purchasing_capture_items.visit_id')
          .where('v.user_id', userId)
          .select('purchasing_capture_items.*'),
        db
          .from('purchasing_capture_photos')
          .join('purchasing_capture_items as i', 'i.id', 'purchasing_capture_photos.item_id')
          .join('purchasing_capture_visits as v', 'v.id', 'i.visit_id')
          .where('v.user_id', userId)
          .select('purchasing_capture_photos.*'),
        db
          .from('purchasing_capture_measurements')
          .join('purchasing_capture_items as i', 'i.id', 'purchasing_capture_measurements.item_id')
          .join('purchasing_capture_visits as v', 'v.id', 'i.visit_id')
          .where('v.user_id', userId)
          .select('purchasing_capture_measurements.*'),
        db.from('purchasing_capture_references').where('user_id', userId),
        SupplierPurchase.query().where('workflowStatus', 'draft').select('id', 'internalNumber'),
        db.from('product_categories').select('id', 'name').orderBy('name', 'asc'),
      ])
    return { userId, visits, items, photos, measurements, references, purchases, categories }
  }

  async visit({ params, request, auth, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const id = requiredId(params.id)
    const name = text(request.input('name'), 200)
    if (!name) return response.badRequest({ message: 'Nama kunjungan wajib diisi' })
    const user = await auth.getUserOrFail()
    const userId = user.id
    const current = await db.from('purchasing_capture_visits').where('id', id).first()
    if (current && current.user_id !== userId) return response.notFound()
    const supplierName = text(request.input('supplierName'), 200)
    const notes = text(request.input('notes'), 5000)
    if (current && current.version !== Number(request.input('version'))) {
      if (
        current.name === name &&
        (current.supplier_name ?? '') === supplierName &&
        (current.notes ?? '') === notes
      )
        return current
      return response.conflict({ message: 'Sesi berubah di perangkat lain', current })
    }
    if (current) {
      const changed = await db
        .from('purchasing_capture_visits')
        .where('id', id)
        .where('version', current.version)
        .update({
          name,
          supplier_name: supplierName,
          notes,
          version: current.version + 1,
          updated_at: new Date(),
        })
      if (!changed)
        return response.conflict({
          message: 'Sesi berubah di perangkat lain',
          current: await db.from('purchasing_capture_visits').where('id', id).first(),
        })
    } else {
      await db.table('purchasing_capture_visits').insert({
        id,
        user_id: userId,
        name,
        supplier_name: supplierName,
        notes,
        version: 1,
      })
    }
    return db.from('purchasing_capture_visits').where('id', id).first()
  }

  async item({ params, request, auth, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const user = await auth.getUserOrFail()
    const id = requiredId(params.id)
    const visitId = requiredId(request.input('visitId'))
    const visit = await db
      .from('purchasing_capture_visits')
      .where('id', visitId)
      .where('user_id', user.id)
      .first()
    if (!visit) return response.notFound()
    const name = text(request.input('name'), 250)
    if (!name) return response.badRequest({ message: 'Nama barang wajib diisi' })
    const current = await db.from('purchasing_capture_items').where('id', id).first()
    if (current && current.visit_id !== visitId) return response.notFound()
    if (current?.supplier_purchase_id) {
      const purchase = await SupplierPurchase.findOrFail(current.supplier_purchase_id)
      if (purchase.workflowStatus !== 'draft')
        return response.conflict({ message: 'Pembelian sudah masuk review' })
    }
    const categoryId = request.input('categoryId') || null
    const productId = request.input('productId') || null
    if (categoryId && !(await db.from('product_categories').where('id', categoryId).first()))
      return response.badRequest({ message: 'Kategori tidak ditemukan' })
    if (productId && !(await db.from('products').where('id', productId).first()))
      return response.badRequest({ message: 'Produk tidak ditemukan' })
    const payload = {
      name,
      code: text(request.input('code'), 120),
      notes: text(request.input('notes'), 5000),
      category_id: categoryId,
      product_id: productId,
      qty: positive(request.input('qty'), 1),
      price_per_unit: Number(request.input('pricePerUnit') ?? 0),
    }
    if (!Number.isFinite(payload.price_per_unit) || payload.price_per_unit < 0)
      return response.badRequest({ message: 'Harga tidak valid' })
    if (current && current.version !== Number(request.input('version'))) {
      const identical = Object.entries(payload).every(([key, value]) =>
        Number.isFinite(value) || typeof value === 'number'
          ? Number(current[key]) === Number(value)
          : (current[key] ?? null) === (value ?? null)
      )
      if (identical) return current
      return response.conflict({ message: 'Barang berubah di perangkat lain', current })
    }
    if (current) {
      const changed = await db
        .from('purchasing_capture_items')
        .where('id', id)
        .where('version', current.version)
        .update({ ...payload, version: current.version + 1, updated_at: new Date() })
      if (!changed)
        return response.conflict({
          message: 'Barang berubah di perangkat lain',
          current: await db.from('purchasing_capture_items').where('id', id).first(),
        })
    } else {
      await db
        .table('purchasing_capture_items')
        .insert({ id, visit_id: visitId, ...payload, version: 1 })
    }
    if (current?.supplier_purchase_id)
      await SupplierPurchaseService.refreshDraftTotal(current.supplier_purchase_id)
    return db.from('purchasing_capture_items').where('id', id).first()
  }

  async measurement({ params, request, auth, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const user = await auth.getUserOrFail()
    const id = requiredId(params.id)
    const itemId = requiredId(request.input('itemId'))
    const item = await this.ownedItem(itemId, user.id)
    if (!item) return response.notFound()
    if (item.supplier_purchase_id) {
      const purchase = await SupplierPurchase.findOrFail(item.supplier_purchase_id)
      if (purchase.workflowStatus !== 'draft')
        return response.conflict({ message: 'Pembelian sudah masuk review' })
    }
    const kind = request.input('kind')
    if (!kinds.has(kind)) return response.badRequest({ message: 'Jenis ukuran tidak valid' })
    const photoId = request.input('photoId') || null
    if (
      photoId &&
      !(await db
        .from('purchasing_capture_photos')
        .where('id', photoId)
        .where('item_id', itemId)
        .first())
    )
      return response.badRequest({ message: 'Foto tidak ditemukan' })
    const measured = request.input('measuredMm')
    const corrected = request.input('correctedMm')
    if (measured !== null && measured !== undefined && positive(measured, 0) <= 0)
      return response.badRequest({ message: 'Ukuran tidak valid' })
    if (corrected !== null && corrected !== undefined && positive(corrected, 0) <= 0)
      return response.badRequest({ message: 'Koreksi tidak valid' })
    const points = request.input('points')
    const reference = request.input('reference')
    if (measured !== null && measured !== undefined) {
      const validGeometry =
        points &&
        Array.isArray(points.corners) &&
        points.corners.length === 4 &&
        points.corners.every(validPoint) &&
        validPoint(points.start) &&
        validPoint(points.end)
      const validReference =
        reference &&
        typeof reference.name === 'string' &&
        Number(reference.widthMm) > 0 &&
        Number(reference.heightMm) > 0 &&
        Number(reference.widthMm) <= 1000 &&
        Number(reference.heightMm) <= 1000
      if (!validGeometry || !validReference || Number(measured) > 100000)
        return response.badRequest({ message: 'Titik ukur atau acuan tidak valid' })
    }
    const current = await db.from('purchasing_capture_measurements').where('id', id).first()
    if (current && current.item_id !== itemId) return response.notFound()
    const payload = {
      item_id: itemId,
      photo_id: photoId,
      kind,
      label: text(request.input('label'), 100),
      points: JSON.stringify(points ?? null),
      reference: JSON.stringify(reference ?? null),
      measured_mm: measured ?? null,
      corrected_mm: corrected ?? null,
      quality: text(request.input('quality'), 32) || 'manual',
    }
    if (current && current.version !== Number(request.input('version'))) {
      const identical =
        current.photo_id === payload.photo_id &&
        current.kind === payload.kind &&
        (current.label ?? '') === payload.label &&
        JSON.stringify(current.points) === payload.points &&
        JSON.stringify(current.reference) === payload.reference &&
        Number(current.measured_mm ?? 0) === Number(payload.measured_mm ?? 0) &&
        Number(current.corrected_mm ?? 0) === Number(payload.corrected_mm ?? 0) &&
        current.quality === payload.quality
      if (identical) return current
      return response.conflict({ message: 'Ukuran berubah di perangkat lain', current })
    }
    if (current) {
      const changed = await db
        .from('purchasing_capture_measurements')
        .where('id', id)
        .where('version', current.version)
        .update({ ...payload, version: current.version + 1, updated_at: new Date() })
      if (!changed)
        return response.conflict({
          message: 'Ukuran berubah di perangkat lain',
          current: await db.from('purchasing_capture_measurements').where('id', id).first(),
        })
    } else await db.table('purchasing_capture_measurements').insert({ id, ...payload, version: 1 })
    return db.from('purchasing_capture_measurements').where('id', id).first()
  }

  async reference({ params, request, auth, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const id = requiredId(params.id)
    const user = await auth.getUserOrFail()
    const userId = user.id
    const name = text(request.input('name'), 120)
    const widthMm = positive(request.input('widthMm'), 0)
    const heightMm = positive(request.input('heightMm'), 0)
    if (!name || widthMm > 1000 || heightMm > 1000 || request.input('verified') !== true) {
      return response.badRequest({
        message: 'Nama dan ukuran acuan terverifikasi wajib diisi (maksimal 1000 mm)',
      })
    }
    const current = await db.from('purchasing_capture_references').where('id', id).first()
    if (current) {
      if (current.user_id !== userId) return response.notFound()
      if (
        current.name === name &&
        Number(current.width_mm) === widthMm &&
        Number(current.height_mm) === heightMm
      )
        return { ...current, version: 1 }
      return response.conflict({
        message: 'Acuan sudah ada dengan ukuran berbeda',
        current: { ...current, version: 1 },
      })
    }
    await db
      .table('purchasing_capture_references')
      .insert({ id, user_id: userId, name, width_mm: widthMm, height_mm: heightMm, verified: true })
    const saved = await db.from('purchasing_capture_references').where('id', id).first()
    return { ...saved, version: 1 }
  }

  async photo({ params, request, auth, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const user = await auth.getUserOrFail()
    const itemId = requiredId(params.id)
    const side = params.side
    if (!sides.has(side)) return response.badRequest({ message: 'Sisi foto tidak valid' })
    const item = await this.ownedItem(itemId, user.id)
    if (!item) return response.notFound()
    if (item.supplier_purchase_id) {
      const purchase = await SupplierPurchase.findOrFail(item.supplier_purchase_id)
      if (purchase.workflowStatus !== 'draft')
        return response.conflict({ message: 'Pembelian sudah masuk review' })
    }
    const file = request.file('file', { size: '4mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] })
    if (!file?.isValid)
      return response.badRequest({ message: 'Foto JPG, PNG, atau WebP maksimal 4 MB wajib diisi' })
    const id = requiredId(request.input('id'))
    const folder = photoPath()
    await fs.mkdir(folder, { recursive: true })
    const name = `${id}-${crypto.randomUUID()}.${file.extname}`
    await file.move(folder, { name })
    const absolute = photoPath(name)
    const sha256 = createHash('sha256')
      .update(await fs.readFile(absolute))
      .digest('hex')
    const current = await db
      .from('purchasing_capture_photos')
      .where('item_id', itemId)
      .where('side', side)
      .first()
    const path = `uploads/purchasing-capture/${name}`
    if (current) {
      if (current.id !== id) {
        await fs.unlink(absolute).catch(() => undefined)
        return response.conflict({ message: 'Sisi foto sudah menggunakan ID lain', current })
      }
      if (current.sha256 === sha256) {
        await fs.unlink(absolute).catch(() => undefined)
        return current
      }
      const oldPath = photoPath(current.path.split('/').pop())
      await db
        .from('purchasing_capture_photos')
        .where('id', current.id)
        .update({ path, sha256, updated_at: new Date() })
      await fs.unlink(oldPath).catch(() => undefined)
    } else
      await db
        .table('purchasing_capture_photos')
        .insert({ id, item_id: itemId, side, path, sha256 })
    return db.from('purchasing_capture_photos').where('item_id', itemId).where('side', side).first()
  }

  async showPhoto({ params, auth, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('view')
    const user = await auth.getUserOrFail()
    const photo = await db
      .from('purchasing_capture_photos as p')
      .join('purchasing_capture_items as i', 'i.id', 'p.item_id')
      .join('purchasing_capture_visits as v', 'v.id', 'i.visit_id')
      .where('p.id', requiredId(params.id))
      .where('v.user_id', user.id)
      .select('p.path')
      .first()
    if (!photo) return response.notFound()
    return response.download(photoPath(photo.path.split('/').pop()))
  }

  async link({ params, request, auth, response, bouncer }: HttpContext) {
    await bouncer.with(PurchasePolicy).authorize('create')
    const user = await auth.getUserOrFail()
    const item = await this.ownedItem(requiredId(params.id), user.id)
    if (!item) return response.notFound()
    const purchase = await SupplierPurchase.findOrFail(requiredId(request.input('purchaseId')))
    if (purchase.workflowStatus !== 'draft')
      return response.conflict({ message: 'Hanya draft pembelian yang dapat menerima barang' })
    if (!item.product_id && !item.category_id)
      return response.badRequest({
        message: 'Pilih kategori atau produk master sebelum menautkan barang',
      })
    if (item.supplier_purchase_id && item.supplier_purchase_id !== purchase.id)
      return response.conflict({ message: 'Barang sudah tertaut ke pembelian lain' })
    await db
      .from('purchasing_capture_items')
      .where('id', item.id)
      .update({ supplier_purchase_id: purchase.id, updated_at: new Date() })
    await SupplierPurchaseService.refreshDraftTotal(purchase.id)
    return { itemId: item.id, purchaseId: purchase.id }
  }

  private async ownedItem(id: string, userId: string) {
    return db
      .from('purchasing_capture_items as i')
      .join('purchasing_capture_visits as v', 'v.id', 'i.visit_id')
      .where('i.id', id)
      .where('v.user_id', userId)
      .select('i.*')
      .first()
  }
}
