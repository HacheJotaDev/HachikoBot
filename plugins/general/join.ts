// -------------------------------------------------------------
// HachikoBot · join — portado de Aethero (Syllkom/Orwyth, MIT)
// El owner aprueba o rechaza respondiendo "si"/"no" al mensaje
// -------------------------------------------------------------
import { react, reactDone, reactError, argText } from '../../lib/ae/helpers.js'
import config from '../../config.js'

// Pendientes de aprobación: ownerId → { code, requester, expireAt }
const pendingJoins = new Map<string, { code: string; requester: string; expireAt: number }>()

export default {
    command: ['invite', 'join'],
    description: 'Solicita al dueño que el bot entre a un grupo mediante enlace',
    category: 'general',
    run: async (sock: any, m: any, ctx: any) => {
        let inviteCode: string | null = null
        const linkRegex = /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/i
        const match = argText(ctx).match(linkRegex)

        if (match) {
            inviteCode = match[1]
        } else if (m.isGroup && ctx.isBotAdmin) {
            try {
                inviteCode = await sock.groupInviteCode(m.chat)
            } catch {
                return m.reply('No soy admin para generar el link. Pásame un enlace válido.')
            }
        } else {
            return m.reply('Por favor, escribe el comando seguido del enlace del grupo.')
        }

        await react(sock, m, '⌛')

        try {
            const meta: any = await sock.groupGetInviteInfo(inviteCode)

            const ownerNum = String(config.owners?.[0] || '').replace(/\D/g, '')
            if (!ownerNum) return m.reply('No hay un Owner configurado para recibir la solicitud.')
            const ownerId = ownerNum + '@s.whatsapp.net'

            const txt = [
                '╭ⓘ *Solicitud De Ingreso*',
                `╵ Solicitante: _@${String(m.sender).split('@')[0]}_`,
                `╵ Grupo: _${meta.subject}_`,
                `╵ ID: _${meta.id}_`,
                `╵ Creación: _${meta.creation ? new Date(meta.creation * 1000).toLocaleDateString() : 'N/A'}_`,
                '╰╶╴──────╶╴─╶╴◯',
                '',
                `_*Link:* https://chat.whatsapp.com/${inviteCode}_`,
                '_Responde a este mensaje con "si" para autorizar o "no" para rechazar._',
            ].join('\n')

            const msg = await sock.sendMessage(ownerId, {
                text: txt,
                mentions: [m.sender],
                contextInfo: {
                    externalAdReply: {
                        title: 'Nueva Solicitud de Grupo',
                        body: meta.subject,
                        mediaType: 1,
                        thumbnailUrl: await sock.profilePictureUrl(meta.id, 'image').catch(() => null),
                        renderLargerThumbnail: true,
                    },
                },
            })

            // Registrar pendiente con expiración de 15 minutos
            pendingJoins.set(msg.key.id, { code: inviteCode!, requester: m.sender, expireAt: Date.now() + 15 * 60 * 1000 })

            await m.reply('ⓘ Solicitud enviada al Owner. Espera su aprobación.')
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[Join Error]', e)
            await reactError(sock, m)
            m.reply('El enlace no es válido o ha expirado.')
        }
    },
}

/** Resolución de solicitudes: llamada desde el handler cuando el owner responde "si"/"no" */
export async function resolveJoin(sock: any, m: any, response: string): Promise<boolean> {
    const pending = pendingJoins.get(m.quoted.id)
    if (!pending) return false
    if (Date.now() > pending.expireAt) {
        pendingJoins.delete(m.quoted.id)
        return false
    }

    const res = response.toLowerCase().trim()
    if (['si', 'sí', 'ok', 'aceptar', 'join', 'yes', '1'].includes(res)) {
        try {
            await sock.groupAcceptInvite(pending.code)
            await sock.sendMessage(m.chat, { text: '✓ Solicitud aceptada. Uniéndome al grupo...' })
            await sock.sendMessage(pending.requester, { text: '✓ Tu solicitud fue aceptada por el Owner.' })
        } catch (e: any) {
            await sock.sendMessage(m.chat, { text: `✗ Error al unirse: ${e.message}` })
        }
    } else {
        await sock.sendMessage(m.chat, { text: 'ⓘ Solicitud rechazada o cancelada.' })
        await sock.sendMessage(pending.requester, { text: '✗ Tu solicitud fue rechazada.' })
    }
    pendingJoins.delete(m.quoted.id)
    return true
}
