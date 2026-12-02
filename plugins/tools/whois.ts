// -------------------------------------------------------------
// HachikoBot · whois — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, resolveTarget, chatUsers } from '../../lib/ae/helpers.js'
import config from '../../config.js'

export default {
    command: ['whois', 'stalk'],
    description: 'Muestra la información técnica, roles, estadísticas y foto de un usuario',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        let targetId = resolveTarget(m, ctx) || m.sender

        await reactWait(sock, m)

        const senderKey = String(targetId).split('@')[0].split(':')[0]
        const dbUser = global.db.users[senderKey] || {}

        const name = m.pushName || dbUser.user || 'Desconocido'

        let desc = 'Sin descripción'
        try {
            if (typeof sock?.fetchStatus === 'function') {
                const statusRes = await sock.fetchStatus(targetId)
                const st = statusRes?.status?.status || statusRes?.status
                if (st) desc = String(st)
            }
        } catch {}

        const ownerNums = (config.owners || []).map((n: string) => String(n).replace(/\D/g, ''))
        const devNums = (config.devs || []).map((n: string) => String(n).replace(/\D/g, ''))
        const num = senderKey.replace(/\D/g, '')

        const isOwner = ownerNums.includes(num)
        const isDev = devNums.includes(num)
        const isBanned = Boolean(global.db.settings?.[sock.user?.id?.split(':')[0]]?.banned?.[senderKey])

        let text = [
            '```╭○ Perfil / User',
            `╵ Nombre: ${name}`,
            `╵ Número: ${senderKey}`,
            `╵ JID: ${targetId}`,
            `╵ Estado: ${desc}`,
            '╰╶╴──────╶╴─╶╴◯',
            '',
            '╭○ Roles y Seguridad',
            `╵ Propietario: ${isOwner ? '✓' : '✗'}`,
            `╵ Creador:     ${isDev ? '✓' : '✗'}`,
            `╵ Baneado:     ${isBanned ? '✓' : '✗'}`,
            '╰╶╴──────╶╴─╶╴◯```',
        ].join('\n')

        if (m.isGroup) {
            try {
                const groupUser = chatUsers(m)[senderKey]
                if (groupUser) {
                    text += `\n\n▢ Estadísticas en Grupo\n- Mensajes: ${groupUser.messages || 0}\n- Última actividad: ${groupUser.lastSeen ? new Date(groupUser.lastSeen).toLocaleString('es-MX') : 'N/A'}`
                }
            } catch {}
        }

        try {
            let pp = 'https://files.catbox.moe/obz4b4.jpg'
            try {
                if (typeof sock?.profilePictureUrl === 'function') {
                    pp = (await sock.profilePictureUrl(targetId, 'image')) || pp
                }
            } catch {}

            await sock.sendMessage(m.chat, { image: { url: pp }, caption: text, mentions: [targetId] }, { quoted: m })
            await reactDone(sock, m)
        } catch (err: any) {
            console.error('[Whois Error]:', err)
            await reactError(sock, m)
            await m.reply('[!] Ocurrió un error al procesar la información del usuario.')
        }
    },
}
