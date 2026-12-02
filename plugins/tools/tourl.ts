// -------------------------------------------------------------
// HachikoBot · tourl — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import tourl from '../../lib/ae/scrapers/tourl.scraper.js'
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'
import { getBuffer } from '../../lib/ae/extend.js'

export default {
    command: ['tourl', 'tolink', 'upload'],
    description: 'Sube archivos a la nube y genera un enlace directo con botón para copiar',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const target = m.quoted || (m.isMedia ? m : null)

        if (!target) {
            return m.reply('ⓘ Responde a una *imagen*, *video*, *audio*, *sticker* o *documento* para subirlo a la nube.')
        }

        await reactWait(sock, m)
        try {
            const buffer = await sock.downloadMediaMessage(target)
            if (!buffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el archivo multimedia.')
            }

            const mime = target.mime || target.msg?.mimetype || ''
            let ext = 'bin'
            let isImage = false

            if (mime.startsWith('image/')) {
                ext = mime.includes('webp') ? 'webp' : 'jpg'
                isImage = true
            } else if (mime.startsWith('video/')) ext = 'mp4'
            else if (mime.startsWith('audio/')) ext = 'mp3'
            else if (target.msg?.fileName) ext = String(target.msg.fileName).split('.').pop() || 'bin'

            const fileName = `hachiko_${Date.now()}.${ext}`

            const res: any = await tourl.upload(buffer, fileName)
            if (!res.status || !res.url) {
                await reactError(sock, m)
                return m.reply(`ⓘ ${res.msg || 'Fallo al subir el archivo a la nube.'}`)
            }

            let directUrl = res.url
            if (!directUrl.match(/\.[a-zA-Z0-9]+$/)) directUrl += `.${ext}`

            let quoteThumb = null
            if (isImage) {
                quoteThumb = buffer
            } else {
                const ppUrl = await sock.profilePictureUrl(m.sender, 'image').catch(() => 'https://files.catbox.moe/obz4b4.jpg')
                quoteThumb = await getBuffer(ppUrl)
            }

            const fakeQ = await sock.fakeOrder(m.chat, {
                image: quoteThumb,
                orderTitle: fileName.length > 25 ? fileName.substring(0, 22) + '...' : fileName,
                itemCount: 1,
                message: `ⓘ Cloud: ${String(res.host).toUpperCase()}`,
                price: 0,
                currency: 'USD',
            })

            const sizeMb = (buffer.length / (1024 * 1024)).toFixed(2)
            const sizeStr = parseFloat(sizeMb) > 0 ? `${sizeMb} MB` : `${(buffer.length / 1024).toFixed(2)} KB`

            const bodyText = [
                `╭○ *Subida a la Nube (Tourl)*`,
                `╵ ☁︎ Servidor: ${res.host}`,
                `╵ ✦ Archivo: \`${fileName}\``,
                `╵ Ⰶ Tamaño: ${sizeStr}`,
                `╵ ⧉ Enlace directo:`,
                `╵ ${directUrl}`,
                '╰╶╴──────╶╴─╶╴◯',
            ].join('\n')

            await sock.sendMessage(
                m.chat,
                {
                    mediaMenu: {
                        title: 'Enlace Generado con Éxito',
                        subtitle: `Alojado en ${res.host}`,
                        body: bodyText,
                        footer: '© HachikoBot Cloud Engine',
                        inline: true,
                        buttons: [
                            { type: 'copy', text: 'Copiar', payload: directUrl },
                            { type: 'url', text: 'Abrir', url: directUrl },
                        ],
                    },
                },
                { quoted: fakeQ }
            )

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Tourl Plugin Error:', e)
            await reactError(sock, m)
            return m.reply(`ⓘ Error al procesar el archivo: ${e.message}`)
        }
    },
}
