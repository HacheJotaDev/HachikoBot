// -------------------------------------------------------------
// HachikoBot · facebook — portado de Aethero (Syllkom/Orwyth, MIT)
// Usa el scraper original de Aethero (fdown.vn)
// -------------------------------------------------------------
import fdown from '../../lib/ae/scrapers/fdown.scraper.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['fb', 'facebook', 'fbdl'],
    description: 'Descarga videos de Facebook en calidad HD y SD',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        const url = (ctx.args[0] || argText(ctx) || '').trim()
        if (!url || !/facebook\.com|fb\.watch|fb\.gg/i.test(url)) {
            return m.reply('[!] Ingresa un enlace válido de Facebook.')
        }

        await reactWait(sock, m)
        try {
            const result: any = await fdown.download(url)

            const bestQuality =
                result.downloads.find((d: any) => !d.isRender && /720p|hd/i.test(d.resolution)) ||
                result.downloads.find((d: any) => !d.isRender) ||
                result.downloads[0]

            if (!bestQuality?.url) {
                await reactError(sock, m)
                return m.reply('[!] No se encontró un enlace de transmisión directa.')
            }

            await sock.sendMessage(m.chat, { video: { url: bestQuality.url } }, { quoted: m })
            await reactDone(sock, m)
        } catch (err: any) {
            console.error('[FB Plugin Error]:', err)
            await reactError(sock, m)
            return m.reply(`[!] Error al descargar el video: ${err.message}`)
        }
    },
}
