// -------------------------------------------------------------
// HachikoBot · ytv (YouTube → MP4) — portado de Aethero (MIT)
// -------------------------------------------------------------
import yts from 'yt-search'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['ytv', 'ytmp4', 'myvideo', 'video'],
    description: 'Descarga videos MP4 de YouTube en alta calidad desde un enlace o búsqueda',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        let input = argText(ctx)
        if (!input) return m.reply('ⓘ Ingresa un enlace o nombre del video de YouTube.\n\n*Ejemplo:*\n.ytv Cartoon On & On')

        await reactWait(sock, m)
        try {
            if (!/youtu(\.be|be\.com)/i.test(input)) {
                const search = await yts(input)
                const videos = (search.videos || []).filter((v: any) => v && v.videoId && !v.type?.includes('channel'))
                if (!videos.length) {
                    await reactError(sock, m)
                    return m.reply('ⓘ No se encontraron resultados en YouTube.')
                }
                input = videos[0].url || `https://www.youtube.com/watch?v=${videos[0].videoId}`
            }

            const apiUrl = `https://api.azbry.com/api/download/ytmp4?url=${encodeURIComponent(input)}`
            const res = await fetch(apiUrl, { signal: AbortSignal.timeout(30000) })
            const body = await res.json()

            if (!body?.status || !body.result?.download) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo obtener el video de este enlace.')
            }

            const { download: videoUrl, title, quality } = body.result
            const videoRes = await fetch(videoUrl, { signal: AbortSignal.timeout(120000) })
            const buffer = Buffer.from(await videoRes.arrayBuffer())

            await sock.sendMessage(
                m.chat,
                { video: buffer, mimetype: 'video/mp4', fileName: `${title}.mp4`, caption: `✓ *${title}*\n- Calidad: [${quality || 'HD'}]` },
                { quoted: m }
            )
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('YTV Downloader Error:', e.message)
            await reactError(sock, m)
            await m.reply(`ⓘ Error al descargar el video: ${e.message}`)
        }
    },
}
