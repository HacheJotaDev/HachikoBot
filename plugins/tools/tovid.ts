// -------------------------------------------------------------
// HachikoBot · tovid — portado de Aethero (Syllkom/Orwyth, MIT)
// Sticker (animado o estático) → video MP4
// -------------------------------------------------------------
import webp from 'node-webpmux'
import { webpToMp4 } from '../../lib/ae/media.js'
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

export default {
    command: ['tovid', 'tovideo', 'tomp4'],
    description: 'Convierte stickers a video MP4 adaptando el tamaño al contenido real',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        if (!m.quoted || m.quoted.type !== 'stickerMessage') {
            return m.reply('ⓘ Responde a un sticker para convertirlo a video.')
        }

        await reactWait(sock, m)
        try {
            const stickerBuffer = await sock.downloadMediaMessage(m.quoted)
            if (!stickerBuffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el sticker citado.')
            }

            // Valida que sea un webp
            const img = new webp.Image()
            await img.load(stickerBuffer)

            const mp4Buffer = await webpToMp4(stickerBuffer)

            await sock.sendMessage(
                m.chat,
                { video: mp4Buffer, mimetype: 'video/mp4', caption: '✓ Sticker convertido a video' },
                { quoted: m }
            )
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('ToVid Error:', e)
            await reactError(sock, m)
            m.reply(`ⓘ Error al convertir el sticker: ${e.message}`)
        }
    },
}
