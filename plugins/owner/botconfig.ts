// -------------------------------------------------------------
// HachikoBot · botconfig — portado de Aethero (Syllkom/Orwyth, MIT)
// Configura auto-lectura, anti-llamadas y whitelist de anticall
// -------------------------------------------------------------
import { reactDone } from '../../lib/ae/helpers.js'

const kvStore = () => {
    if (!global.db.settings['kv:botconfig']) global.db.settings['kv:botconfig'] = {}
    return global.db.settings['kv:botconfig']
}

export default {
    command: ['botconfig', 'bconfig'],
    description: 'Configura auto-lectura, notificaciones, anti-llamadas y whitelist',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        const store = kvStore()
        const args = ctx.args || []
        const sub = (args[0] || '').toLowerCase()

        if (!sub) {
            return m.reply(
                '╭ⓘ *Bot Configuration*\n' +
                    `╵ Autoread:  ${store.autoread ? 'ON' : 'OFF'}\n` +
                    `╵ Notify:    ${store.notify ? 'ON' : 'OFF'}\n` +
                    `╵ Anticall:  ${store.anticall ? 'ON' : 'OFF'}\n` +
                    `╵ Whitelist: ${(store.anticallWhitelist || []).length} números\n` +
                    '╰╶╴──────╶╴─╶╴◯\n\n' +
                    '▢ Subcomandos:\n' +
                    '- .bconfig autoread on/off\n' +
                    '- .bconfig notify on/off\n' +
                    '- .bconfig anticall on/off\n' +
                    '- .bconfig anticall add/del/list ‹número›'
            )
        }

        if (sub === 'autoread') {
            store.autoread = args[1] === 'on'
            await reactDone(sock, m)
            return m.reply(`✓ Auto-lectura ${store.autoread ? 'activada' : 'desactivada'}. (Reinicia para aplicar)`)
        }

        if (sub === 'notify') {
            store.notify = args[1] === 'on'
            await reactDone(sock, m)
            return m.reply(`✓ Notificaciones de arranque ${store.notify ? 'activadas' : 'desactivadas'}.`)
        }

        if (sub === 'anticall') {
            const action = (args[1] || '').toLowerCase()
            const wl = store.anticallWhitelist || (store.anticallWhitelist = [])

            if (!action || action === 'on' || action === 'off') {
                store.anticall = action === 'on'
                await reactDone(sock, m)
                return m.reply(`✓ Anti-llamadas ${store.anticall ? 'activado' : 'desactivado'}. (Reinicia para aplicar)`)
            }
            if (action === 'add') {
                const num = String(args[2] || '').replace(/\D/g, '')
                if (!num) return m.reply('ⓘ Ingresa un número: .bconfig anticall add ‹número›')
                if (!wl.includes(num)) wl.push(num)
                return m.reply(`✓ +${num} agregado a la whitelist de anti-llamadas.`)
            }
            if (action === 'del') {
                const num = String(args[2] || '').replace(/\D/g, '')
                const idx = wl.indexOf(num)
                if (idx === -1) return m.reply('ⓘ Ese número no está en la whitelist.')
                wl.splice(idx, 1)
                return m.reply(`✓ +${num} eliminado de la whitelist.`)
            }
            if (action === 'list') {
                return m.reply(`▢ Whitelist de anti-llamadas:\n${wl.map(n => `- +${n}`).join('\n') || 'Vacía'}`)
            }
        }

        return m.reply('ⓘ Subcomando no reconocido. Usa .bconfig sin argumentos para ver la ayuda.')
    },
}
