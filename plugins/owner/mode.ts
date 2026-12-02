// -------------------------------------------------------------
// HachikoBot · public/private — portado de Aethero (Syllkom/Orwyth, MIT)
// El modo privado lo aplica el middleware global (lib/middlewares.ts)
// -------------------------------------------------------------
import { reactDone } from '../../lib/ae/helpers.js'

const botSettings = () => {
    const key = (global as any).__botId || 'main'
    if (!global.db.settings[key]) global.db.settings[key] = { bot: key }
    return global.db.settings[key]
}

export default {
    command: ['publico', 'public', 'privado', 'private'],
    description: 'Alterna entre modo público y privado del bot',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        const settings = botSettings()
        const isPrivateCmd = ['privado', 'private'].includes(m.command)

        if (isPrivateCmd) {
            if (settings.privateMode) return m.reply('[!] Este bot ya se encuentra en modo privado.')
            settings.privateMode = true
            await reactDone(sock, m)
            return m.reply('Modo Privado Activado\n\n[!] Ahora solo los propietarios pueden utilizar los comandos de este bot.')
        } else {
            if (!settings.privateMode) return m.reply('[!] Este bot ya se encuentra en modo público.')
            settings.privateMode = false
            await reactDone(sock, m)
            return m.reply('Modo Público Activado\n\n[!] Todos los usuarios pueden utilizar los comandos de este bot.')
        }
    },
}
