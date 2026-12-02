// -------------------------------------------------------------
// HachikoBot · antiprivado — portado de Aethero security/ (MIT)
// -------------------------------------------------------------
import { reactDone } from '../../lib/ae/helpers.js'

const kvStore = () => {
    if (!global.db.settings['kv:antiprivate']) global.db.settings['kv:antiprivate'] = {}
    return global.db.settings['kv:antiprivate']
}

export default {
    command: ['antiprivado', 'antiprivate', 'antidm'],
    description: 'Bloquea nuevos chats privados a nivel de cuenta sin afectar chats previos',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        const store = kvStore()
        const sub = (ctx.args?.[0] || '').toLowerCase()

        if (sub === 'on') {
            store.enabled = true
            await reactDone(sock, m)
            return m.reply('✓ *Antiprivado activado.* Los nuevos chats privados serán bloqueados automáticamente.')
        }
        if (sub === 'off') {
            store.enabled = false
            await reactDone(sock, m)
            return m.reply('✓ *Antiprivado desactivado.* Todos los chats privados vuelven a ser permitidos.')
        }
        if (sub === 'status') {
            return m.reply(`▢ Estado del Antiprivado: *${store.enabled ? 'ACTIVO' : 'INACTIVO'}*`)
        }

        return m.reply('ⓘ Uso: .antiprivado on / off / status')
    },
}
