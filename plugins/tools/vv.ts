// -------------------------------------------------------------
// HachikoBot · vv (view once) — portado de Aethero (Syllkom/Orwyth, MIT)
// Solo owner
// -------------------------------------------------------------
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

export default {
    command: ['vv', 'viewonce'],
    description: 'Revela mensajes "ver una vez" citados',
    category: 'tools',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        if (!m.quoted) return m.reply('ⓘ Cita el mensaje de una sola vista (view once).')

        await reactWait(sock, m)
        try {
            let buffer: Buffer | null = null
            let mime = ''
            let mediaType = ''

            const quoted = m.quoted
            // Soporta viewOnce directo y viewOnce dentro de wrappers (ephemeral, etc.)
            const rawTypes = [quoted.type, m.type]
            mediaType = rawTypes.find((t: string) => /imageMessage|videoMessage|audioMessage|documentMessage|ptvMessage/.test(t)) || quoted.type || ''
            mime = quoted.mime || quoted.msg?.mimetype || ''

            buffer = await sock.downloadMediaMessage(quoted).catch(() => null)

            if (!buffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo revelar el contenido (no es un media de una sola vista o expiró).')
            }

            const caption = `ⓘ *ViewOnce Revelado*\n@${String(m.sender).split('@')[0]} lo solicitó.`

            if (mediaType === 'imageMessage' || mime.startsWith('image/')) {
                await sock.sendMessage(m.chat, { image: buffer, caption, mentions: [m.sender] }, { quoted: m })
            } else if (mediaType === 'videoMessage' || mime.startsWith('video/')) {
                await sock.sendMessage(m.chat, { video: buffer, caption, mentions: [m.sender] }, { quoted: m })
            } else if (mediaType === 'audioMessage' || mediaType === 'ptvMessage' || mime.startsWith('audio/')) {
                await sock.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4', ptt: true }, { quoted: m })
            } else {
                await sock.sendMessage(m.chat, { document: buffer, mimetype: mime, fileName: 'viewonce_revealed.bin', caption }, { quoted: m })
            }

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[VV Error]:', e)
            await reactError(sock, m)
            await m.reply(`ⓘ Error al revelar: ${e.message}`)
        }
    },
}
