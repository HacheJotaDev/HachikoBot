// -------------------------------------------------------------
// HachikoBot · creador — adaptado de Aethero (Syllkom/Orwyth, MIT)
// Tarjeta de contacto del desarrollador
// -------------------------------------------------------------
import config from '../../config.js'
import { react, reactDone } from '../../lib/ae/helpers.js'
import { buildFakeOrder } from '../../lib/ae/extend.js'

export default {
    command: ['creador', 'developer', 'creator'],
    description: 'Muestra la tarjeta de contacto oficial del desarrollador',
    category: 'general',
    run: async (sock: any, m: any, ctx: any) => {
        await react(sock, m, '⌛')

        const ownerNum = String(config.owners?.[0] || '').replace(/\D/g, '')
        const ownerJid = ownerNum + '@s.whatsapp.net'

        const txt = [
            '╭ⓘ *Creador del Bot*',
            `╵ ✧ Número: +${ownerNum}`,
            '╵ ✦ Bot: HachikoBot',
            '╵ ✎ Motor: Aethero Edition (MIT)',
            '╰╶╴──────╶╴─╶╴◯',
            '',
            '_Escríbele para reportes, soporte o sugerencias._',
        ].join('\n')

        const fakeQ = await buildFakeOrder(sock, m.chat, {
            orderTitle: 'HachikoBot · Developer Card',
            message: 'ⓘ Contacto oficial',
            price: 374,
            currency: 'USD',
        })

        await sock.sendMessage(
            m.chat,
            {
                text: txt,
                contextInfo: {
                    mentionedJid: [ownerJid],
                    externalAdReply: {
                        title: 'HachikoBot Developer',
                        body: 'Contacto oficial del creador',
                        mediaType: 1,
                        renderLargerThumbnail: true,
                        thumbnailUrl: 'https://files.catbox.moe/obz4b4.jpg',
                        sourceUrl: 'https://github.com/Syllkom/Aethero',
                    },
                },
            },
            { quoted: fakeQ }
        )
        await reactDone(sock, m)
    },
}
