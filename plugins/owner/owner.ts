// -------------------------------------------------------------
// HachikoBot · owner/deowner — portado de Aethero (Syllkom/Orwyth, MIT)
// Añade/quita owners en runtime (solo el primer owner de config.ts)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, resolveTarget } from '../../lib/ae/helpers.js'
import config from '../../config.js'

export default {
    command: ['owner', 'deowner', 'setowner', 'unsetowner'],
    description: 'Otorga o revoca permisos de owner del bot en runtime',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        // Solo el owner principal (primero de config.owners) puede gestionar owners
        const senderNum = String(m.sender).split('@')[0].split(':')[0].replace(/\D/g, '')
        const rootNum = String(config.owners?.[0] || '').replace(/\D/g, '')
        if (senderNum !== rootNum) {
            return m.reply('[!] Solo el propietario principal puede gestionar owners.')
        }

        const target = resolveTarget(m, ctx)
        if (!target) {
            return m.reply('[!] Menciona o cita al usuario al que deseas otorgar o quitar owner.')
        }
        if (String(target).split('@')[0] === senderNum) {
            return m.reply('[!] No puedes modificar tu propio rango de creador.')
        }

        const isOwnerCommand = ['owner', 'setowner'].includes(m.command)
        const targetNum = String(target).split('@')[0].split(':')[0].replace(/\D/g, '')

        await reactWait(sock, m)
        try {
            const runtimeOwners = (global as any).__runtimeOwners || ((global as any).__runtimeOwners = new Set())

            if (isOwnerCommand) {
                runtimeOwners.add(targetNum)
                await reactDone(sock, m)
                return await sock.sendMessage(
                    m.chat,
                    { text: `✦ @${targetNum} ha sido ascendido a *Owner*. Ya puede usar comandos de dueño.`, mentions: [target] },
                    { quoted: m }
                )
            } else {
                runtimeOwners.delete(targetNum)
                await reactDone(sock, m)
                return await sock.sendMessage(
                    m.chat,
                    { text: `✦ Permisos de *Owner* revocados para @${targetNum}.`, mentions: [target] },
                    { quoted: m }
                )
            }
        } catch (error: any) {
            console.error('[Owner Error]:', error)
            await reactError(sock, m)
            await m.reply(`[!] Error al actualizar permisos: ${error.message}`)
        }
    },
}
