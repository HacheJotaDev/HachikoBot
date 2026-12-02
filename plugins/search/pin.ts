// -------------------------------------------------------------
// HachikoBot · pin — portado de Aethero (Syllkom/Orwyth, MIT)
// Usa el scraper original de Pinterest de Aethero
// -------------------------------------------------------------
import pinterest from '../../lib/ae/scrapers/pinterest.scraper.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['pinterest', 'pin', 'pindl', 'pinsearch'],
    description: 'Busca imágenes en Pinterest o descarga fotos/videos por enlace',
    category: 'search',
    run: async (sock: any, m: any, ctx: any) => {
        const input = argText(ctx)
        if (!input) {
            return m.reply('ⓘ Ingresa un término de búsqueda o un enlace de Pinterest.\n\n*Uso:*\n.pin ‹búsqueda›\n.pindl ‹url›')
        }

        await reactWait(sock, m)
        try {
            // Descarga directa por URL
            if (/pinterest\.|pin\.it/i.test(input)) {
                const res: any = await pinterest.download(input)
                if (!res.status) {
                    await reactError(sock, m)
                    return m.reply(`ⓘ ${res.msg || 'No se pudo descargar el pin.'}`)
                }
                await sock.sendMessage(
                    m.chat,
                    res.type === 'video' ? { video: { url: res.url }, caption: `*${res.title}*\n└ Calidad: ${res.quality}` } : { image: { url: res.url }, caption: `*${res.title}*\n└ Calidad: ${res.quality}` },
                    { quoted: m }
                )
                await reactDone(sock, m)
                return
            }

            // Búsqueda
            const typeArg = ctx.args.find((a: string) => ['image', 'foto', 'video', 'vid'].includes(a.toLowerCase()))
            const query = typeArg ? ctx.args.filter((a: string) => a !== typeArg).join(' ') : input

            const res: any = await pinterest.search(query, { type: typeArg || 'all', limit: 8 })
            if (!res.status || !res.results?.length) {
                await reactError(sock, m)
                return m.reply(`ⓘ No se encontraron resultados para "${query}".`)
            }

            let last: any = null
            for (const item of res.results.slice(0, 5)) {
                const caption = [
                    `*${(item.title || 'Pinterest').slice(0, 80)}*`,
                    `├ Tipo: ${item.type === 'video' ? 'Video' : 'Imagen'}`,
                    `╰ Autor: ${item.author}`,
                ].join('\n')
                last = await sock.sendMessage(
                    m.chat,
                    item.type === 'video'
                        ? { video: { url: item.url }, caption }
                        : { image: { url: item.url }, caption },
                    { quoted: last || m }
                )
            }
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Pinterest Plugin Error:', e)
            await reactError(sock, m)
            return m.reply(`ⓘ Error en Pinterest: ${e.message}`)
        }
    },
}
