// -------------------------------------------------------------
// HachikoBot · settings — portado de Aethero (Syllkom/Orwyth, MIT)
// Panel de configuración del bot y del grupo
// -------------------------------------------------------------
import { react, reactDone, chatSettings } from '../../lib/ae/helpers.js'

const commandLocks = new Set<string>()

const state = (v: any) => (v ? '✓' : '✗')

export default {
    command: ['set', 'setting', 'settings', 'config'],
    description: 'Gestión y configuración de funciones del bot y del grupo',
    category: 'general',
    run: async (sock: any, m: any, ctx: any) => {
        if (commandLocks.has(m.chat)) return
        commandLocks.add(m.chat)

        try {
            await react(sock, m, '⌛')
            const config = chatSettings(m)
            const sub = (ctx.args?.[0] || '').toLowerCase()
            const isShowMenu = ['setting', 'settings', 'config'].includes(m.command) || !sub

            if (isShowMenu) {
                const alMode = config.antilink ? `(${config.antilinkMode || 'kick'})` : ''
                const rulesMode = config.rulesText ? '(Personalizadas)' : '(WhatsApp)'
                const txt = [
                    '```╭○ Estado Actual:',
                    `╵ Antilink:   ${state(config.antilink)} ${alMode}`,
                    `╵ Antibot:    ${state(config.antibot)}`,
                    `╵ Welcome:    ${state(config.welcome)}`,
                    `╵ AutoDL:     ${state(config.autodl)}`,
                    `╵ Reglas:     ${rulesMode}`,
                    `╵ SoloAdmin:  ${state(config.soloadmin)}`,
                    '╰╶╴──────╶╴─╶╴◯```',
                    '',
                    'ⓘ Acciones Rápidas:',
                    '- .set ‹funcion› on/off  (Ej: .set soloadmin on)',
                    '- .set antilink on ‹warn/delete/kick›',
                    '- .set rules ‹texto› / .set rules reset',
                    '',
                    '▢ Funciones: antilink · antibot · welcome · autodl · soloadmin · rules',
                ].join('\n')

                await reactDone(sock, m)
                return await m.reply(txt)
            }

            // Permisos: admins (grupos) u owner
            if (m.isGroup && !ctx.isAdmins && !ctx.isOwner) {
                return m.reply('[!] Solo los administradores o el Owner pueden modificar esto.')
            }

            const validTypes = ['welcome', 'rules', 'reglas', 'antilink', 'autodl', 'antibot', 'soloadmin']

            if (validTypes.includes(sub)) {
                const type = sub
                const mode = (ctx.args?.[1] || '').toLowerCase()

                if (['rules', 'reglas'].includes(type) && mode !== 'on' && mode !== 'off') {
                    if (!m.isGroup) return m.reply('[!] Solo para grupos.')
                    const text = ctx.args.slice(1).join(' ').trim()
                    if (!text) {
                        const current = config.rulesText || '_(Usa la descripción de WhatsApp por defecto)_'
                        return m.reply(`[!] Contenido actual:\n\n${current}\n\n- Para cambiar: .set rules ‹texto›\n- Para borrar: .set rules reset`)
                    }
                    if (text.toLowerCase() === 'reset') delete config.rulesText
                    else config.rulesText = text
                    await reactDone(sock, m)
                    return m.reply('✓ Reglas configuradas correctamente.')
                }

                if (!['on', 'off'].includes(mode)) {
                    return m.reply(`[!] Uso correcto: .set ${type} on / .set ${type} off`)
                }

                const isEnable = mode === 'on'
                config[type] = isEnable

                let extraTxt = ''
                if (type === 'antilink' && isEnable) {
                    const alMode = (ctx.args?.[2] || '').toLowerCase()
                    if (['warn', 'delete', 'kick'].includes(alMode)) config.antilinkMode = alMode
                    else config.antilinkMode = config.antilinkMode || 'kick'
                    extraTxt = ` (Modo: ${config.antilinkMode.toUpperCase()})`
                }

                await reactDone(sock, m)
                return m.reply(`✓ Función ${type.toUpperCase()} ${isEnable ? 'Activada' : 'Desactivada'}${extraTxt}.`)
            }

            return m.reply(`ⓘ Función desconocida: *${sub}*\nUsa *.settings* para ver las disponibles.`)
        } finally {
            setTimeout(() => commandLocks.delete(m.chat), 2000)
        }
    },
}
