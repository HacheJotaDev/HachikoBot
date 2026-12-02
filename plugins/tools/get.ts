// -------------------------------------------------------------
// HachikoBot · get — portado de Aethero (Syllkom/Orwyth, MIT)
// Descarga cualquier URL y la reenvía según su tipo
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, argText, isUrl, sniffMime } from '../../lib/ae/helpers.js'

export default {
    command: ['get', 'fetch'],
    description: 'Descarga cualquier contenido de una URL y lo envía según su tipo',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const url = argText(ctx)
        if (!url || !isUrl(url)) {
            return m.reply('ⓘ Ingresa una URL válida (http/https).')
        }

        await reactWait(sock, m)
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(45000), redirect: 'follow' })
            const buffer = Buffer.from(await res.arrayBuffer())
            if (buffer.length > 25 * 1024 * 1024) {
                throw new Error('El archivo excede el límite de 25 MB.')
            }

            const type = sniffMime(buffer)

            if (!type) {
                const text = buffer.toString('utf-8')
                if (text.includes('<html') || text.includes('<!DOCTYPE')) {
                    const clean = text
                        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                        .replace(/<[^>]+>/g, ' ')
                        .replace(/\s+/g, ' ')
                        .trim()
                        .slice(0, 4000)
                    await m.reply(`*Contenido extraído (HTML):*\n\n${clean || 'No se pudo extraer texto limpio.'}`)
                } else {
                    await m.reply(`*Texto plano:*\n\n${text.slice(0, 4000)}`)
                }
            } else if (type.mime.startsWith('image/')) {
                await sock.sendMessage(m.chat, { image: buffer, caption: `Tipo: ${type.ext.toUpperCase()}` }, { quoted: m })
            } else if (type.mime.startsWith('video/')) {
                await sock.sendMessage(m.chat, { video: buffer, mimetype: type.mime, caption: `Tipo: ${type.ext.toUpperCase()}` }, { quoted: m })
            } else if (type.mime.startsWith('audio/')) {
                await sock.sendMessage(m.chat, { audio: buffer, mimetype: type.mime }, { quoted: m })
            } else {
                await sock.sendMessage(m.chat, { document: buffer, mimetype: type.mime, fileName: `file.${type.ext}` }, { quoted: m })
            }

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[Get Error]:', e.message)
            await reactError(sock, m)
            await m.reply(`Error al obtener el contenido: ${e.message}`)
        }
    },
}
