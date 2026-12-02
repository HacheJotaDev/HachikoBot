// -------------------------------------------------------------
// HachikoBot · whatmusic — portado de Aethero (Syllkom/Orwyth, MIT)
// Reconocimiento de música con ACRCloud (requiere credenciales .env)
// -------------------------------------------------------------
import acrcloudScraper from '../../lib/ae/scrapers/acrcloud.scraper.js'
import { getShazamLogoBuffer } from '../../lib/ae/canvas.js'
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

export default {
    command: ['shazam', 'whatmusic', 'quemusica', 'reconocer'],
    description: 'Reconoce canciones a partir de un audio o video citado con ACRCloud',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const isMediaQuoted =
            m.quoted?.isMedia || ['audioMessage', 'videoMessage', 'documentMessage', 'ptvMessage'].includes(m.quoted?.type)
        if (!m.quoted || !isMediaQuoted) {
            return m.reply('ⓘ Responde a una nota de voz, audio o video corto para identificar la música.')
        }

        await reactWait(sock, m)
        try {
            const mediaBuffer = await sock.downloadMediaMessage(m.quoted)
            if (!mediaBuffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el audio para el análisis.')
            }

            const res: any = await acrcloudScraper.identify(mediaBuffer)
            if (!res.status || !res.result) {
                await reactError(sock, m)
                return m.reply(`ⓘ ${res.msg || 'No se pudo identificar ninguna canción en el audio.'}`)
            }

            const data = res.result

            const bodyText = [
                `╭○ *Reconocimiento*`,
                `╵ 𝄞 Canción: ${data.title}`,
                `╵ ✦ Artista: ${data.artist}`,
                `╵ ✎ Álbum: ${data.album || 'Single'}`,
                `╵ 𖦹 Género: ${data.genres || 'Desconocido'}`,
                `╵ 𝄜 Lanzamiento: ${data.date || 'Desconocido'}`,
                `╵ ▶︎ Coincidencia: ${data.score}%`,
                '╰╶╴──────╶╴─╶╴◯',
            ].join('\n')

            const ytTarget = data.ytLink || `${data.title} ${data.artist}`
            const buttons = [
                { type: 'reply', text: 'Audio', id: `.yta ${ytTarget}` },
                { type: 'reply', text: 'Video', id: `.ytv ${ytTarget}` },
            ]

            const shazamLogo = await getShazamLogoBuffer()
            const fakeQ = await sock.fakeOrder(m.chat, {
                image: shazamLogo,
                orderTitle: `${data.title} - ${data.artist}`.substring(0, 25),
                itemCount: 1,
                message: 'ⓘ Shazam: Music Recognized',
                price: 0,
                currency: 'USD',
            })

            await sock.sendMessage(
                m.chat,
                {
                    mediaMenu: {
                        image: data.thumbnail,
                        title: data.title,
                        subtitle: data.artist,
                        body: bodyText,
                        footer: '© 2026 Shazam & HachikoBot Engine',
                        inline: true,
                        buttons,
                    },
                },
                { quoted: fakeQ }
            )

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('WhatMusic Error:', e)
            await reactError(sock, m)
            m.reply(`ⓘ Error al procesar el audio: ${e.message}`)
        }
    },
}
