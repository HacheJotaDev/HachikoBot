// -------------------------------------------------------------
// HachikoBot · ban/unban — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { reactWait, reactDone, resolveTarget } from '../../lib/ae/helpers.js'
import config from '../../config.js'

const botSettings = () => {
    const key = (global as any).__botId || 'main'
    if (!global.db.settings[key]) global.db.settings[key] = { bot: key }
    return global.db.settings[key]
}

export default {
    command: ['ban', 'banear', 'unban', 'desbanear'],
    description: 'Gestiona el acceso al bot mediante bloqueos permanentes',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        let target = resolveTarget(m, ctx)

        if (!target) {
            return m.reply(
                'ⓘ Debes mencionar, citar un mensaje o escribir el número del usuario.\n\n*Ejemplos:*\n» .ban @usuario\n» .ban 573333333333'
            )
        }

        if (target === m.sender) return m.reply('_. _. No te puedes banear a ti mismo.')
        const botJid = sock.user?.id?.split(':')[0] + '@s.whatsapp.net'
        if (target === botJid) return m.reply(':D No me puedo banear a mí mismo.')

        const targetNum = String(target).split('@')[0]
        const ownerNums = (config.owners || []).map((n: string) => String(n).replace(/\D/g, ''))

        if (ownerNums.includes(targetNum.replace(/\D/g, ''))) {
            return m.reply('✗ *Acción denegada:* No puedes banear a un propietario del bot.')
        }

        const settings = botSettings()
        const bannedMap = settings.banned || (settings.banned = {})
        const isBanCmd = ['ban', 'banear'].includes(m.command)

        if (isBanCmd) {
            if (bannedMap[targetNum]) {
                return m.reply(`⚠ El usuario ya se encuentra baneado por un *${(bannedMap[targetNum].by || 'owner').toUpperCase()}*.`)
            }
            bannedMap[targetNum] = { by: 'owner', at: Date.now() }
            await reactDone(sock, m)
            return await sock.sendMessage(
                m.chat,
                { text: `✓ *Usuario Baneado*\n\n- Usuario: @${targetNum}\n- Autoridad: OWNER\n\n_El usuario ya no podrá utilizar el bot._`, mentions: [target] },
                { quoted: m }
            )
        } else {
            if (!bannedMap[targetNum]) {
                return m.reply('✗ El usuario no se encuentra baneado.')
            }
            delete bannedMap[targetNum]
            await reactDone(sock, m)
            return await sock.sendMessage(
                m.chat,
                { text: `✓ *Usuario Desbaneado*\n\n→ Usuario: @${targetNum}\n\n_El usuario vuelve a tener acceso a las funciones del bot._`, mentions: [target] },
                { quoted: m }
            )
        }
    },
}
