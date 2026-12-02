// -------------------------------------------------------------
// HachikoBot · tagall (todos) — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { react, reactDone, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['todos', 'invocar', 'tagall'],
    description: 'Menciona a todos los miembros del grupo con un mensaje personalizado',
    category: 'groups',
    isGroup: true,
    isAdmin: true,
    run: async (sock: any, m: any, ctx: any) => {
        const customText = argText(ctx) || 'Atención a todos los miembros.'
        const metadata = await sock.groupMetadata(m.chat).catch(() => null)
        const participants = metadata?.participants || []

        if (participants.length === 0) return m.reply('ⓘ No se encontraron participantes en este grupo.')

        await react(sock, m, '📢')

        let txt = `╭▢ *INVOCACIÓN GENERAL*\n`
        txt += `╵ Mensaje: *${customText}*\n`
        txt += `╵ Miembros: *${participants.length}*\n`
        txt += `╰╶╴──────╶╴─╶╴◯\n\n`

        const mentions: string[] = []
        participants.forEach((p: any) => {
            const jid = p.id || p.jid
            mentions.push(jid)
            txt += `▸ @${jid.split('@')[0]}\n`
        })

        await sock.sendMessage(m.chat, { text: txt, mentions }, { quoted: m })
        await reactDone(sock, m)
    },
}
