// -------------------------------------------------------------
// HachikoBot · letra — portado de Aethero (Syllkom/Orwyth, MIT)
// Usa el scraper original de Letras.com de Aethero
// -------------------------------------------------------------
import lyricsScraper from '../../lib/ae/scrapers/lyrics.scraper.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['letra', 'lyrics'],
    description: 'Busca y extrae la letra de una canción desde Letras.com',
    category: 'search',
    run: async (sock: any, m: any, ctx: any) => {
        const query = argText(ctx)
        if (!query) {
            return m.reply('ⓘ Ingresa la canción (y artista si quieres ser preciso).\n- Ejemplo: .letra Coldplay Viva la Vida')
        }

        await reactWait(sock, m)
        try {
            const tracks = await lyricsScraper.searchTracks(query)
            if (!tracks.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No encontré la canción en YouTube para extraer su letra.')
            }

            const res: any = await lyricsScraper.getLyricsData(tracks[0])
            if (!res.status) {
                await reactError(sock, m)
                return m.reply(`ⓘ ${res.error || 'Letra no encontrada'}\n🎧 Escúchala aquí: ${res.ytLink}`)
            }

            const text = [
                `╭ⓘ *Letra: ${res.title}*`,
                `╵ 🎤 Artista: ${res.artist}`,
                `╵ ⏱ Duración: ${res.duration}`,
                '╰╶╴──────╶╴─╶╴◯',
                '',
                res.lyrics,
                '',
                `🔗 Letras.com: ${res.link}`,
                `🎧 YouTube: ${res.ytLink}`,
            ].join('\n')

            await sock.sendMessage(
                m.chat,
                { image: { url: res.thumb }, caption: text.slice(0, 4000) },
                { quoted: m }
            )
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Lyrics Plugin Error:', e)
            await reactError(sock, m)
            return m.reply(`ⓘ Error al buscar la letra: ${e.message}`)
        }
    },
}
