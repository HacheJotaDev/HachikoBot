// -------------------------------------------------------------
// HachikoBot · toimg — portado de Aethero (Syllkom/Orwyth, MIT)
// Sticker → imagen PNG/JPG (extrae frame 1 si es animado)
// -------------------------------------------------------------
import webp from 'node-webpmux'
import { Canvas, loadImage } from '@napi-rs/canvas'
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'
import { getBuffer, resizePhoto } from '../../lib/ae/extend.js'

async function cleanWebpExif(buffer: Buffer) {
    try {
        const img = new webp.Image()
        await img.load(buffer)
        img.exif = null as any
        return await img.save(null)
    } catch {
        return buffer
    }
}

async function getFirstFrameWebp(buffer: Buffer) {
    try {
        const img = new webp.Image()
        await img.load(buffer)
        const frames = await img.demux({ buffers: true })
        if (Array.isArray(frames) && frames.length > 0) return frames[0]
    } catch {}
    return buffer
}

async function webpToImage(buffer: Buffer) {
    const cleanBuff = await cleanWebpExif(buffer)
    const img = await loadImage(cleanBuff)
    const canvas = new Canvas(img.width, img.height)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    return await canvas.toBuffer('image/png')
}

export default {
    command: ['toimg', 'toimage'],
    description: 'Convierte stickers a imagen (PNG/JPG) con Bait Thumbnail',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        if (!m.quoted || m.quoted.type !== 'stickerMessage') {
            return m.reply('ⓘ Responde a un sticker para convertirlo a imagen.')
        }

        await reactWait(sock, m)
        try {
            const stickerBuffer = await sock.downloadMediaMessage(m.quoted)
            if (!stickerBuffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el sticker citado.')
            }

            const ppUrl = await sock.profilePictureUrl(m.sender, 'image').catch(() => 'https://files.catbox.moe/obz4b4.jpg')
            const ppBuffer = await getBuffer(ppUrl)
            const baitThumbnail = (await resizePhoto({ image: ppBuffer, scale: 120 })) as Buffer

            const isAnimated =
                m.quoted.msg?.isAnimated || Boolean(stickerBuffer.includes(Buffer.from('ANIM')))

            let processBuffer = stickerBuffer
            let captionText = ''

            if (isAnimated) {
                processBuffer = await getFirstFrameWebp(stickerBuffer)
                captionText = 'ⓘ Este sticker es animado. Usa *.tovid* si deseas obtener el video completo.'
            }

            const imgBuffer = await webpToImage(processBuffer)
            const imgContent: any = await sock.generateWMContent({ image: imgBuffer })

            imgContent.imageMessage.jpegThumbnail = baitThumbnail
            imgContent.imageMessage.caption = captionText

            await sock.relayMessage(
                m.chat,
                { imageMessage: imgContent.imageMessage },
                { messageId: `HK_BAIT_${Date.now()}` }
            )
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('ToImg Error:', e)
            await reactError(sock, m)
            m.reply(`ⓘ Ocurrió un error al convertir el sticker: ${e.message}`)
        }
    },
}
