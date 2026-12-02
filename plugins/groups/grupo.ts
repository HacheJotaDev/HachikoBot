// -------------------------------------------------------------
// HachikoBot · grupo (abrir/cerrar) — portado de Aethero (MIT)
// -------------------------------------------------------------
import { react, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['grupo', 'group', 'abrir', 'cerrar'],
    description: 'Abre o cierra la escritura del grupo y ajusta la configuración',
    category: 'groups',
    isGroup: true,
    isAdmin: true,
    isBotAdmin: true,
    run: async (sock: any, m: any, ctx: any) => {
        const cmd = m.command.toLowerCase()
        const sub = (ctx.args?.[0] || '').toLowerCase()

        await react(sock, m, '⚙️')
        try {
            if (cmd === 'abrir' || sub === 'open' || sub === 'abrir') {
                await sock.groupSettingUpdate(m.chat, 'not_announcement')
                await m.reply('✓ *Grupo Abierto*\nⓘ Todos los participantes pueden enviar mensajes.')
            } else if (cmd === 'cerrar' || sub === 'close' || sub === 'cerrar') {
                await sock.groupSettingUpdate(m.chat, 'announcement')
                await m.reply('🔒 *Grupo Cerrado*\nⓘ Solo los administradores pueden enviar mensajes.')
            } else if (sub === 'lock' || sub === 'bloquear') {
                await sock.groupSettingUpdate(m.chat, 'locked')
                await m.reply('🔒 *Información Restringida*\nⓘ Solo los administradores pueden editar la info del grupo.')
            } else if (sub === 'unlock' || sub === 'desbloquear') {
                await sock.groupSettingUpdate(m.chat, 'unlocked')
                await m.reply('🔓 *Información Libre*\nⓘ Todos los participantes pueden editar la info del grupo.')
            } else {
                return m.reply(
                    '▢ *Ajustes de Grupo*\n\n' +
                        '- _.abrir_ — Abre el grupo para todos\n' +
                        '- _.cerrar_ — Cierra el grupo (Solo admins)\n' +
                        '- _.grupo lock_ — Restringe la edición de la info\n' +
                        '- _.grupo unlock_ — Permite editar la info a todos'
                )
            }
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Group Settings Error:', e)
            await reactError(sock, m)
            await m.reply('ⓘ No se pudo cambiar la configuración del grupo.')
        }
    },
}
