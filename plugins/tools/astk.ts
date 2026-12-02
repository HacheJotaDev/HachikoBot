// -------------------------------------------------------------
// HachikoBot · astk (sticker con audio) — adaptado de Aethero
// Versión simplificada: guarda/reproduce audios rápidos (soundboard)
// -------------------------------------------------------------
import { kvUser, reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['audiosticker', 'astk'],
    description: 'Guarda audios rapidos y los reproduce citando cualquier mensaje',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const args = ctx.args || []
        const sub = args[0]?.toLowerCase()
        const store = kvUser('audiostickers', m.sender)

        // .astk save ‹nombre› citando un audio
        if (sub === 'save') {
            const name = args.slice(1).join('_').trim()
            if (!name) return m.reply('ⓘ Ponle un nombre: *.astk save ‹nombre›* citando un audio.')
            if (!m.quoted?.isMedia) return m.reply('ⓘ Cita un audio o nota de voz para guardarlo.')

            await reactWait(sock, m)
            const buffer = await sock.downloadMediaMessage(m.quoted).catch(() => null)
            if (!buffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el audio.')
            }
            store[name] = { buffer: buffer.toString('base64'), mime: m.quoted.mime || 'audio/mp4' }
            await reactDone(sock, m)
            return m.reply(`✓ Audio *${name}* guardado. Reprodúcelo con *.astk ${name}*`)
        }

        // .astk list
        if (sub === 'list') {
            const names = Object.keys(store)
            if (!names.length) return m.reply('ⓘ No tienes audios guardados. Guarda uno con *.astk save ‹nombre›* citando un audio.')
            return m.reply(`🎧 *Tus audios (${names.length}):*\n${names.map(n => `- ${n}`).join('\n')}`)
        }

        // .astk del ‹nombre›
        if (sub === 'del' || sub === 'delete') {
            const name = args.slice(1).join('_').trim()
            if (!store[name]) return m.reply('ⓘ Ese audio no existe en tu lista.')
            delete store[name]
            return m.reply(`✓ Audio *${name}* eliminado.`)
        }

        // .astk ‹nombre› (o citado: reproduce el último guardado)
        const name = args[0]?.toLowerCase()
        if (!name) {
            return m.reply('ⓘ Uso:\n- *.astk save ‹nombre›* citando audio\n- *.astk ‹nombre›* para reproducir\n- *.astk list* para ver la lista')
        }

        const entry = store[name]
        if (!entry) return m.reply(`ⓘ No tienes un audio llamado *${name}*. Usa *.astk list*.`)

        await reactWait(sock, m)
        const buffer = Buffer.from(entry.buffer, 'base64')
        await sock.sendMessage(m.chat, { audio: buffer, mimetype: entry.mime || 'audio/mp4', ptt: true }, { quoted: m })
        await reactDone(sock, m)
    },
}
