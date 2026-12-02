// -------------------------------------------------------------
// HachikoBot · instagram — portado de Aethero (Syllkom/Orwyth, MIT)
// Usa el scraper original de Aethero (snapvideo.app)
// -------------------------------------------------------------
import igScraper from '../../lib/ae/scrapers/instagram.scraper.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['instagram', 'ig', 'igdl', 'reel'],
    description: 'Descarga fotos, reels y carruseles de Instagram',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        const url = ctx.args.find((a: string) => /instagram\.com/i.test(a)) || argText(ctx)

        if (!url || !/instagram\.com/i.test(url)) {
            return m.reply('ⓘ Ingresa un enlace válido de Instagram.\n\n*Uso:*\n.ig ‹url›')
        }

        await reactWait(sock, m)
        try {
            const res: any = await igScraper.download(url)
            if (!res.status || !res.result?.length) {
                await reactError(sock, m)
                return m.reply(`ⓘ ${res.msg || 'No se pudo descargar el contenido de este enlace.'}`)
            }

            const items = res.result
            if (items.length > 1) {
                let last: any = null
                for (const item of items) {
                    last = await sock.sendMessage(
                        m.chat,
                        item.isVideo ? { video: { url: item.url } } : { image: { url: item.url } },
                        { quoted: last || m }
                    )
                }
            } else {
                const item = items[0]
                await sock.sendMessage(
                    m.chat,
                    item.isVideo ? { video: { url: item.url } } : { image: { url: item.url } },
                    { quoted: m }
                )
            }

            await reactDone(sock, m)
        } catch (err: any) {
            console.error('[Instagram Downloader Error]:', err)
            await reactError(sock, m)
            return m.reply('ⓘ Error al procesar el enlace.')
        }
    },
}
