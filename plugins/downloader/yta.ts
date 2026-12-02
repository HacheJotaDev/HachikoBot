// -------------------------------------------------------------
// HachikoBot · yta (YouTube → MP3) — portado de Aethero (MIT)
// -------------------------------------------------------------
import yts from 'yt-search'
import { react, reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['yta', 'ytmp3', 'myaudio', 'audio'],
    description: 'Descarga audios MP3 de YouTube en alta calidad desde un enlace o búsqueda',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        let input = argText(ctx)
        if (!input) return m.reply('ⓘ Ingresa un enlace o nombre del video de YouTube.\n\n*Ejemplo:*\n.yta Cartoon On & On')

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

            const apiUrl = `https://api.azbry.com/api/download/ytmp3?url=${encodeURIComponent(input)}`
            const res = await fetch(apiUrl, { signal: AbortSignal.timeout(25000) })
            const body = await res.json()

            if (!body?.status || !body.result?.download) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo obtener el audio de este enlace.')
            }

            const { download: audioUrl, title } = body.result
            const audioRes = await fetch(audioUrl, { signal: AbortSignal.timeout(60000) })
            const buffer = Buffer.from(await audioRes.arrayBuffer())

            await sock.sendMessage(
                m.chat,
                { audio: buffer, mimetype: 'audio/mpeg', fileName: `${title}.mp3`, ptt: false },
                { quoted: m }
            )
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('YTA Downloader Error:', e.message)
            await reactError(sock, m)
            await m.reply(`ⓘ Error al descargar el audio: ${e.message}`)
        }
    },
}
