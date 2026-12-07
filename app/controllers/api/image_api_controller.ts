import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import Image from '#models/image'
import { createImageValidator } from '#validators/image'
import env from '#start/env'
import { join } from 'node:path'
import { ImageService } from '#services/image_service'

export default class ImageApiController {
  async index({ request }: HttpContext) {
    const ownerType = request.input('ownerType')
    const ownerId = request.input('ownerId')
    // TODO: no params and should use query string
    return Image.query()
      .where('owner_type', ownerType)
      .where('owner_id', ownerId)
      .orderBy('sort_order')
  }

  async store({ request }: HttpContext) {
    const payload = await createImageValidator.validate(request.all())

    const fileName = `${payload.ownerId}_${crypto.randomUUID()}.${payload.file.extname}`

    const basePath = env.get('UPLOAD_PATH')
    const targetPath = join(basePath, payload.ownerType)
    await payload.file.move(app.makePath(targetPath), {
      name: fileName,
    })

    const image = await Image.create({
      ownerType: payload.ownerType,
      ownerId: payload.ownerId,
      path: `uploads/${payload.ownerType}/${fileName}`,
      role: payload.role ?? 'other',
      sortOrder: payload.sortOrder ?? 0,
      isPrimary: payload.isPrimary ?? false,
    })

    return image
  }

  async destroy({ params }: HttpContext) {
    const image = await Image.findOrFail(params.id)

    await ImageService.delete(image)

    return {
      success: true,
    }
  }
}
