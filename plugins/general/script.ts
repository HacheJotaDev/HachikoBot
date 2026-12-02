// -------------------------------------------------------------
// HachikoBot · script — adaptado de Aethero (Syllkom/Orwyth, MIT)
// Información oficial y arquitectura del framework
// -------------------------------------------------------------
import { react, reactDone } from '../../lib/ae/helpers.js'

export default {
    command: ['script', 'sc', 'aethero'],
    description: 'Información oficial y arquitectura del framework del bot',
    category: 'general',
    run: async (sock: any, m: any, ctx: any) => {
        await react(sock, m, '⌛')

        const up = process.uptime()
        const h = Math.floor(up / 3600)
        const min = Math.floor((up % 3600) / 60)
        const ram = ((process.memoryUsage().heapUsed / 1024 / 1024) as number).toFixed(2)
        const node = process.version

        const txt = [
            '╭ⓘ *HachikoBot — Framework*',
            '╵ ✧ Runtime: Node.js ' + node,
            `╵ ✦ Uptime: ${h}h ${min}m`,
            `╵ ✎ RAM: ${ram} MB`,
            `╵ 𖦹 Base: Baileys (WhatsApp Web) + TypeScript`,
            '╰╶╴──────╶╴─╶╴◯',
            '',
            '*Arquitectura:*',
            '• `index.ts` — Proceso principal y conexión',
            '• `handler.ts` — Pipeline de mensajes y permisos',
            '• `lib/middlewares.ts` — Suite automática (antilink, antibot, soloadmin, blocker, autodl)',
            '• `lib/ae/` — Motor portado de Aethero (fakeOrder, canvas, scrapers, subbots)',
            '• `plugins/` — Comandos modulares por categoría',
            '',
            '*Sistema de comandos:*',
            'Los plugins exportan `command`, `category`, permisos y `run()`.',
            'El comando original de este motor es *Aethero Framework* de @Syllkom (MIT).',
            '',
            '_Powered by HachikoBot Engine_',
        ].join('\n')

        await sock.sendMessage(
            m.chat,
            {
                text: txt,
                contextInfo: {
                    externalAdReply: {
                        title: 'HachikoBot Engine',
                        body: 'Framework modular para WhatsApp',
                        mediaType: 1,
                        renderLargerThumbnail: true,
                        thumbnailUrl: 'https://files.catbox.moe/obz4b4.jpg',
                        sourceUrl: 'https://github.com/Syllkom/Aethero',
                    },
                },
            },
            { quoted: m }
        )
        await reactDone(sock, m)
    },
}
