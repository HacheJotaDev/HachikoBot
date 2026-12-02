// -------------------------------------------------------------
// HachikoBot · play — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import yts from 'yt-search'
import { react, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

const toShort = (url: string) => {
    if (!url) return 'Desconocido'
    const id = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1]
    return id ? `https://youtu.be/${id}` : url
}

export default {
    command: ['play', 'playvid', 'yt'],
    description: 'Busca un video en YouTube y muestra información con botones de descarga',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        const query = argText(ctx)
        if (!query) return m.reply('ⓘ Ingresa el nombre o enlace del video que deseas buscar.\n\n*Ejemplo:*\n.play Cartoon On & On')

        await react(sock, m, '🔍')
        try {
            const search = await yts(query)
            const videos = (search.videos || search.all || []).filter(
                (v: any) => v && v.videoId && (v.type === 'video' || !v.type)
            )
            if (!videos.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se encontraron videos válidos en YouTube para tu búsqueda.')
            }

            const vid = videos[0]
            const title = vid.title || 'Video de YouTube'
            const channel = vid.author?.name || 'Desconocido'
            const duration = vid.timestamp || 'Desconocido'
            const views = vid.views ? Number(vid.views).toLocaleString('es-ES') : 'Desconocido'
            const published = vid.ago || 'Desconocida'
            const rawUrl = vid.url || `https://youtube.com/watch?v=${vid.videoId}`
            const shortUrl = toShort(rawUrl)
            const thumbnail = vid.thumbnail || vid.image || 'https://files.catbox.moe/obz4b4.jpg'
            const desc = vid.description ? vid.description.trim() : 'Sin descripción'

            const bodyText = [
                `*${title}*`,
                `╭🔎 *Canal:* ${channel}`,
                `﹕⏳ *Duración:* ${duration}`,
                `﹕👀 *Vistas:* ${views}`,
                `╰📅 *Publicación:* ${published}`,
                '',
                `${shortUrl}`,
                '',
                `*Descripción:*`,
                `${desc.slice(0, 300)}`,
            ].join('\n')

            await sock.sendMessage(
                m.chat,
                {
                    mediaMenu: {
                        image: thumbnail,
                        title: 'YouTube — Resultado',
                        subtitle: channel,
                        body: bodyText,
                        footer: '© HachikoBot Engine',
                        inline: true,
                        buttons: [
                            { type: 'reply', text: 'Audio', id: `.yta ${shortUrl}` },
                            { type: 'reply', text: 'Video', id: `.ytv ${shortUrl}` },
                        ],
                    },
                },
                { quoted: m }
            )
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Play Command Error:', e)
            await reactError(sock, m)
            await m.reply('ⓘ Error al realizar la búsqueda en YouTube.')
        }
    },
}
