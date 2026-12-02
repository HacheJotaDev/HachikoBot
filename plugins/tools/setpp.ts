// -------------------------------------------------------------
// HachikoBot · setpp — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

async function setProfilePicture(sock: any, jid: string, buffer: Buffer) {
    const candidates = ['updateProfilePicture', 'setProfilePicture', 'setProfilePhoto']
    for (const name of candidates) {
        if (typeof sock[name] === 'function') {
            return await sock[name](jid, buffer)
        }
    }
    throw new Error('El socket no soporta cambio de foto de perfil.')
}

export default {
    command: ['setpp', 'setpf', 'setfoto'],
    description: 'Actualiza la foto de perfil del bot o de un grupo',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const target = (m.type === 'imageMessage' && m.isMedia ? m : null) || (m.quoted?.type === 'imageMessage' ? m.quoted : null)

        if (!target) return m.reply('ⓘ Envía o responde a una imagen.')

        const arg = argText(ctx).toLowerCase()
        const isBotTarget = arg === 'bot' || arg === 'b' || (!arg && !m.isGroup)
        const isGroupTarget = arg === 'grupo' || arg === 'g' || arg === 'group' || (!arg && m.isGroup)

        if (isBotTarget) {
            if (!ctx.isOwner) return m.reply('ⓘ Solo el owner puede cambiar la foto del bot.')
            await reactWait(sock, m)
            try {
                const buffer = await sock.downloadMediaMessage(target)
                if (!buffer?.length) throw new Error('No se pudo descargar la imagen.')

                await setProfilePicture(sock, sock.user.id.split(':')[0] + '@s.whatsapp.net', buffer)
                await reactDone(sock, m)
            } catch (e: any) {
                console.error('[setpp bot]', e.message)
                await reactError(sock, m)
                await m.reply(`ⓘ No se pudo cambiar la foto del bot.\n_${e.message}_`)
            }
        } else if (isGroupTarget) {
            if (!m.isGroup) return m.reply('ⓘ Este subcomando solo funciona en grupos.')
            if (!ctx.isAdmins && !ctx.isOwner) return m.reply('ⓘ Necesitas ser administrador del grupo.')
            await reactWait(sock, m)
            try {
                const buffer = await sock.downloadMediaMessage(target)
                if (!buffer?.length) throw new Error('No se pudo descargar la imagen.')

                await setProfilePicture(sock, m.chat, buffer)
                await reactDone(sock, m)
            } catch (e: any) {
                console.error('[setpp group]', e.message)
                await reactError(sock, m)
                await m.reply(`ⓘ No se pudo cambiar la foto del grupo.\n_${e.message}_`)
            }
        } else {
            return m.reply('╭○ *Uso del comando*\n╵ .setpp bot ‹imagen›\n╵ .setpp grupo ‹imagen›\n╰╶╴──────╶╴─╶╴◯')
        }
    },
}
