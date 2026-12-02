// -------------------------------------------------------------
// HachikoBot · promote/demote — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { reactDone, reactError, resolveTarget } from '../../lib/ae/helpers.js'

export default {
    command: ['promote', 'demote', 'daradmin', 'quitaradmin'],
    description: 'Gestiona administradores del grupo (dar/quitar admin)',
    category: 'groups',
    isGroup: true,
    isAdmin: true,
    isBotAdmin: true,
    run: async (sock: any, m: any, ctx: any) => {
        const target = resolveTarget(m, ctx)
        if (!target) {
            const accion = ['promote', 'daradmin'].includes(m.command) ? 'promover' : 'degradar'
            return m.reply(`ⓘ Menciona o responde al mensaje del usuario que deseas ${accion}.`)
        }

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net'
        if (target === botJid || target === sock.user.id) {
            return m.reply('ⓘ No puedo cambiar mis propios permisos con este comando.')
        }

        const isPromote = ['promote', 'daradmin'].includes(m.command)

        try {
            if (isPromote) {
                await sock.groupParticipantsUpdate(m.chat, [target], 'promote')
                await sock.sendMessage(m.chat, { text: `✓ @${target.split('@')[0]} ahora es administrador.`, mentions: [target] }, { quoted: m })
            } else {
                await sock.groupParticipantsUpdate(m.chat, [target], 'demote')
                await sock.sendMessage(m.chat, { text: `✓ @${target.split('@')[0]} dejó de ser administrador.`, mentions: [target] }, { quoted: m })
            }
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Promote/Demote Error:', e)
            await reactError(sock, m)
            m.reply('ⓘ Ocurrió un error al intentar modificar los permisos del usuario.')
        }
    },
}
