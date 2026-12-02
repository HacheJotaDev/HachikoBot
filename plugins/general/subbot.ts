// -------------------------------------------------------------
// HachikoBot · subbot — portado simplificado de Aethero (MIT)
// Sesiones multi-cuenta en el mismo proceso (máx. config.maxSubbots)
// -------------------------------------------------------------
import { subbots, SUBBOT_HELP } from '../../lib/ae/subbot.js'
import config from '../../config.js'
import { reactWait, reactDone, reactError, formatUptime } from '../../lib/ae/helpers.js'

const CREATE = ['create', 'crear', 'new', 'nuevo', 'link', 'vincular']
const LIST = ['list', 'lista']
const STATUS = ['status', 'estado', 'info']
const STOP = ['stop', 'del', 'delete', 'eliminar']

export default {
    command: ['subbot', 'jadibot', 'serbot'],
    description: 'Gestión, vinculación y control de Sub-Bots (mismo proceso)',
    category: 'general',
    run: async (sock: any, m: any, ctx: any) => {
        const args = ctx.args || []
        const sub = args[0]?.toLowerCase() || ''

        // .subbot off / on — desactiva subbots en un grupo (admins)
        if (sub === 'off' || sub === 'on') {
            if (!m.isGroup) return m.reply('ⓘ Este subcomando solo funciona en grupos.')
            if (!ctx.isAdmins && !ctx.isOwner) return m.reply('ⓘ Solo admins pueden hacer esto.')
            if (!global.db.chats[m.chat]) global.db.chats[m.chat] = { id: m.chat }
            global.db.chats[m.chat].subbotDisabled = sub === 'off'
            return m.reply(`✓ Sub-bots ${sub === 'off' ? 'desactivados' : 'activados'} en este grupo.`)
        }

        if (!sub) {
            // Vincular el número propio
            const num = String(m.sender).split('@')[0].split(':')[0].replace(/\D/g, '')
            return createSubbot(sock, m, num)
        }

        if (CREATE.includes(sub)) {
            const num = String(args[1] || '').replace(/\D/g, '')
            if (!num) return m.reply('ⓘ Ingresa el número a vincular: *.subbot create ‹numero›*')
            return createSubbot(sock, m, num)
        }

        if (STATUS.includes(sub)) {
            const list = subbots.list()
            if (!list.length) return m.reply('ⓘ No hay sub-bots activos.')
            const txt = list
                .map(s => `╵ +${s.number} — ${formatUptime(s.uptime)} — ${s.enabled ? 'ON' : 'OFF'}`)
                .join('\n')
            return m.reply(`╭○ *Estado de Sub-Bots (${list.length}/${config.maxSubbots || 3})*\n╵ ${txt}\n╰╶╴──────╶╴─╶╴◯`)
        }

        if (LIST.includes(sub)) {
            if (!ctx.isOwner) return m.reply('ⓘ Solo owners pueden ver la lista completa.')
            const list = subbots.list()
            if (!list.length) return m.reply('ⓘ No hay sub-bots activos.')
            return m.reply(`▢ *Lista de Sub-Bots:*\n${list.map(s => `- +${s.number}`).join('\n')}`)
        }

        if (STOP.includes(sub)) {
            const num = String(args[1] || '').replace(/\D/g, '')
            if (!num) return m.reply('ⓘ Uso: .subbot stop ‹numero›')
            if (!ctx.isOwner) {
                // solo puede eliminar su propia sesión
                const myNum = String(m.sender).split('@')[0].split(':')[0].replace(/\D/g, '')
                if (num !== myNum) return m.reply('ⓘ Solo puedes eliminar tu propia sesión.')
            }
            const ok = await subbots.stop(num)
            await reactDone(sock, m)
            return m.reply(ok ? `✓ Sub-bot +${num} detenido y eliminado.` : `ⓘ No hay un sub-bot activo con ese número.`)
        }

        return m.reply(SUBBOT_HELP)
    },
}

async function createSubbot(sock: any, m: any, num: string) {
    await reactWait(sock, m)
    try {
        const res = await subbots.create(num, (global as any).__hachikoHandler, m.sender)
        if (!res.ok) {
            await reactError(sock, m)
            return m.reply(`ⓘ ${res.msg}`)
        }
        await reactDone(sock, m)
        const formatted = res.code!.match(/.{1,4}/g)?.join(' - ') || res.code
        return m.reply(
            `╭ⓘ *Sub-Bot · Vinculación*\n╵ Número: +${num}\n╰╶╴──────╶╴─╶╴◯\n\n📱 *Código de vinculación:*\n*${formatted}*\n\n> WhatsApp → Dispositivos vinculados → Vincular con el código\n> ⚠ La sesión expira si no se vincula pronto; reinicia el bot para regenerarla.`
        )
    } catch (e: any) {
        await reactError(sock, m)
        return m.reply(`ⓘ Error al crear el sub-bot: ${e.message}`)
    }
}
