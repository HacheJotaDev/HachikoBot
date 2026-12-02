// -------------------------------------------------------------
// HachikoBot · yts — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import yts from 'yt-search'
import { react, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

const toShort = (url: string) => {
    if (!url) return 'Desconocido'
    const id = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1]
    return id ? `https://youtu.be/${id}` : url
}

export default {
    command: ['yts', 'ytsearch', 'buscaryt'],
    description: 'Busca múltiples resultados en YouTube y los envía agrupados en álbum',
    category: 'search',
    run: async (sock: any, m: any, ctx: any) => {
        const query = argText(ctx)
        if (!query) return m.reply('ⓘ Ingresa el término de búsqueda para YouTube.\n\n*Ejemplo:*\n.yts electro music 2026')

        await react(sock, m, '🔍')
        try {
            const search = await yts(query)
            const videos = (search.videos || search.all || []).filter(
                (v: any) => v && v.videoId && (v.type === 'video' || !v.type)
            )

            if (!videos.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se encontraron resultados en YouTube.')
            }

            const topVideos = videos.slice(0, 4)
            let last: any = null

            for (const vid of topVideos) {
                const title = vid.title || 'Video de YouTube'
                const channel = vid.author?.name || 'Desconocido'
                const duration = vid.timestamp || 'Desconocido'
                const views = vid.views ? Number(vid.views).toLocaleString('es-ES') : 'Desconocido'
                const published = vid.ago || 'Desconocida'
                const rawUrl = vid.url || `https://youtube.com/watch?v=${vid.videoId}`
                const shortUrl = toShort(rawUrl)

                let thumbnail = vid.thumbnail || vid.image || ''
                if (!thumbnail || thumbnail.includes('custom_')) {
                    thumbnail = `https://i.ytimg.com/vi/${vid.videoId}/hqdefault.jpg`
                }

                const captionText = [
                    `*${title}*`,
                    `╭🔎 *Canal:* ${channel}`,
                    `﹕⏳ *Duración:* ${duration}`,
                    `﹕👀 *Vistas:* ${views}`,
                    `╰📅 *Publicación:* ${published}`,
                    '',
                    `${shortUrl}`,
                ].join('\n')

                last = await sock.sendMessage(m.chat, { image: { url: thumbnail }, caption: captionText }, { quoted: last || m })
            }

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('YTS Command Error:', e)
            await reactError(sock, m)
            await m.reply('ⓘ Error al realizar la búsqueda en YouTube.')
        }
    },
}
