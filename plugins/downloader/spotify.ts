// -------------------------------------------------------------
// HachikoBot · spotify — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { spotify } from 'btch-downloader'
import { reactWait, reactDone, reactError, argText, isUrl } from '../../lib/ae/helpers.js'
import { getBuffer, resizePhoto } from '../../lib/ae/extend.js'

const formatDuration = (s: number) => {
    const mm = Math.floor(s / 60)
    const sec = s % 60
    return `${mm}:${sec < 10 ? '0' : ''}${sec}`
}

export default {
    command: ['spotify', 'sp', 'spotifedl'],
    description: 'Descarga música de Spotify en formato MP3 con su carátula',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        const url = argText(ctx)
        if (!url || !/spotify\.com|spotify\.link/i.test(url)) {
            return m.reply('Por favor, proporciona una URL válida de Spotify\nEjemplo: .spotify https://open.spotify.com/track/...')
        }

        await reactWait(sock, m)
        try {
            const data: any = await spotify(url)

            if (!data.status || !data.result?.formats?.length) {
                await reactError(sock, m)
                return m.reply('No se encontraron formatos de audio para esta pista. Asegúrate de que el enlace sea válido.')
            }

            const track = data.result
            const format = track.formats[0]

            const [audioBuffer, thumbBuffer] = await Promise.all([getBuffer(format.url), getBuffer(track.thumbnail)])

            if (audioBuffer.length === 0) {
                await reactError(sock, m)
                return m.reply('No se pudo descargar el audio. El enlace podría haber expirado.')
            }

            const duration = formatDuration(track.duration || 0)
            const title = track.title || 'Spotify Track'
            const safeTitle = title.replace(/[\/\\:*?"<>|]/g, '')
            const fileName = `${safeTitle}.mp3`

            const resizedThumb = (await resizePhoto({ image: thumbBuffer, scale: 300 })) as Buffer

            await sock.sendMessage(
                m.chat,
                {
                    document: audioBuffer,
                    mimetype: 'audio/mpeg',
                    fileName,
                    jpegThumbnail: resizedThumb,
                    caption: `*${title}*\n├ Duración: ${duration}\n├ Calidad: ${format.quality || 'Alta'}\n╰ Tamaño: ${format.filesize || 'N/A'}`,
                },
                { quoted: m }
            )
            await reactDone(sock, m)
        } catch (error: any) {
            console.error('[Spotify Error]:', error)
            await reactError(sock, m)
            await m.reply('Ocurrió un error al procesar la solicitud de Spotify.')
        }
    },
}
