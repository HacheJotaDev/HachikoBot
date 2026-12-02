// -------------------------------------------------------------
// HachikoBot · kick — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { react, reactDone, reactError, resolveTarget } from '../../lib/ae/helpers.js'

export default {
    command: ['kick', 'expulsar', 'sacar', 'remove'],
    description: 'Expulsa a un miembro del grupo mediante mención o respuesta',
    category: 'groups',
    isGroup: true,
    isAdmin: true,
    isBotAdmin: true,
    run: async (sock: any, m: any, ctx: any) => {
        const target = resolveTarget(m, ctx)
        if (!target) return m.reply('ⓘ Menciona o cita al usuario que deseas expulsar.')

        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net'
        if (target === botJid || target === sock.user.id) return m.reply('ⓘ No me puedo expulsar a mí mismo.')
        if (target === m.sender) return m.reply('ⓘ No te puedes expulsar a ti mismo.')

        const targetName = target.split('@')[0]
        const meta = await sock.groupMetadata(m.chat).catch(() => null)
        const admins = (meta?.participants || [])
            .filter((p: any) => p.admin === 'admin' || p.admin === 'superadmin')
            .map((p: any) => p.id)
            .flat()

        if (admins.includes(target)) {
            return m.reply('✗ No puedes expulsar a otro administrador del grupo.')
        }

        await react(sock, m, '🚫')
        try {
            await sock.groupParticipantsUpdate(m.chat, [target], 'remove')
            await sock.sendMessage(m.chat, { text: `✓ Usuario @${targetName} expulsado del grupo.`, mentions: [target] }, { quoted: m })
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Kick Error:', e)
            await reactError(sock, m)
            await m.reply('ⓘ Error al intentar expulsar al usuario.')
        }
    },
}
