// -------------------------------------------------------------
// HachikoBot · sreact (stickers de reacción) — portado de Aethero
// -------------------------------------------------------------
import { kvUser, reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['sreact', 'sreaccion'],
    description: 'Sistema de stickers de reacción personalizados',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const args = ctx.args || []
        const sub = args[0]?.toLowerCase()
        const store = kvUser('stickreact', m.sender)
        const stickersDb = store.items || (store.items = {})
        const settings = store.settings || (store.settings = { autoReact: false })

        // sreact save <nombre> citando sticker
        if (sub === 'save') {
            const name = args.slice(1).join('_').trim()
            if (!name) return m.reply('ⓘ Uso: *.sreact save ‹nombre/emoji›* citando un sticker.')
            if (!m.quoted || m.quoted.type !== 'stickerMessage') {
                return m.reply('ⓘ Cita un sticker para guardarlo como reacción.')
            }

            await reactWait(sock, m)
            const buffer = await sock.downloadMediaMessage(m.quoted).catch(() => null)
            if (!buffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el sticker.')
            }
            stickersDb[name] = { buffer: buffer.toString('base64') }
            await reactDone(sock, m)
            return m.reply(`✓ Sticker de reacción *${name}* guardado.`)
        }

        // sreact on / off (auto-reacción cuando alguien escribe el nombre/emoji)
        if (sub === 'on' || sub === 'off') {
            settings.autoReact = sub === 'on'
            return m.reply(`✓ Auto-reacción de stickers ${settings.autoReact ? 'activada' : 'desactivada'}.`)
        }

        // sreact list
        if (sub === 'list') {
            const names = Object.keys(stickersDb)
            if (!names.length) return m.reply('ⓘ No tienes stickers guardados. Guarda uno con *.sreact save ‹nombre›* citando un sticker.')
            return m.reply(`✦ *Stickers de reacción (${names.length}):*\n${names.map(n => `- ${n}`).join('\n')}\n\nAuto-reacción: ${settings.autoReact ? 'ON' : 'OFF'}`)
        }

        // sreact del <nombre>
        if (sub === 'del' || sub === 'delete') {
            const name = args.slice(1).join('_').trim()
            if (!stickersDb[name]) return m.reply('ⓘ Ese sticker no existe en tu lista.')
            delete stickersDb[name]
            return m.reply(`✓ Sticker *${name}* eliminado.`)
        }

        // sreact <nombre/emoji> citando mensaje → responde con el sticker
        if (args.length) {
            const name = args.join('_').toLowerCase()
            const entry = stickersDb[name]
            if (!entry) return m.reply(`ⓘ No tienes un sticker llamado *${name}*. Usa *.sreact list*.`)

            await reactWait(sock, m)
            const buffer = Buffer.from(entry.buffer, 'base64')
            await sock.sendMessage(m.chat, { sticker: buffer }, { quoted: m })
            await reactDone(sock, m)
            return
        }

        return m.reply(
            'ⓘ *Uso de sreact:*\n' +
                '- `.sreact save ‹nombre›` citando sticker\n' +
                '- `.sreact on / off` — auto reacción\n' +
                '- `.sreact list`\n' +
                '- `.sreact del ‹nombre›`\n' +
                '- `.sreact ‹nombre›` citando un mensaje'
        )
    },
}
