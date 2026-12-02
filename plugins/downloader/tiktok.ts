// -------------------------------------------------------------
// HachikoBot · tiktok — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

const TIKWM_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    Origin: 'https://www.tikwm.com',
    Referer: 'https://www.tikwm.com/',
}

export default {
    command: ['tiktok', 'tt', 'ttdl', 'vt'],
    description: 'Descarga videos de TikTok o busca videos por palabra clave',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        const input = argText(ctx)
        if (!input) return m.reply('ⓘ Ingresa una URL o un término de búsqueda.\n\n*Uso:*\n.tiktok ‹url›\n.tiktok ‹búsqueda›')

        const isUrl = /tiktok\.com/i.test(input)
        await reactWait(sock, m)

        try {
            const getJson = async (url: string, params: any) => {
                const u = new URL(url)
                Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, String(v)))
                const res = await fetch(u.toString(), { headers: TIKWM_HEADERS, signal: AbortSignal.timeout(15000) })
                return await res.json()
            }

            if (isUrl) {
                const isHd = ctx.args.some((a: string) => ['hd', '-hd', '--hd'].includes(a.toLowerCase()))
                const url = ctx.args.find((a: string) => /tiktok\.com/i.test(a)) || input

                const response = await getJson('https://www.tikwm.com/api/', { url, hd: isHd ? 1 : 0 })

                if (response.code !== 0 || !response.data) {
                    await reactError(sock, m)
                    return m.reply('ⓘ No se pudo procesar el contenido de este enlace.')
                }

                const data = response.data
                const images = Array.isArray(data.images) ? data.images : []

                if (images.length > 1) {
                    for (const img of images) {
                        await sock.sendMessage(m.chat, { image: { url: img } }, { quoted: m })
                    }
                } else if (images.length === 1) {
                    await sock.sendMessage(m.chat, { image: { url: images[0] } }, { quoted: m })
                } else {
                    const videoUrl = isHd ? data.hdplay || data.play : data.play || data.hdplay
                    if (videoUrl) {
                        await sock.sendMessage(m.chat, { video: { url: videoUrl } }, { quoted: m })
                    }
                }

                if (data.music) {
                    await sock.sendMessage(m.chat, { audio: { url: data.music }, mimetype: 'audio/mp4', ptt: false }, { quoted: m })
                }
            } else {
                const response = await getJson('https://tikwm.com/api/feed/search', { keywords: input, count: 10 })

                if (response.code !== 0 || !response.data?.videos?.length) {
                    await reactError(sock, m)
                    return m.reply(`ⓘ No se encontraron resultados para: "${input}"`)
                }

                const videos = response.data.videos.slice(0, 5)
                let last: any = null
                for (const v of videos) {
                    last = await sock.sendMessage(
                        m.chat,
                        {
                            image: { url: v.cover },
                            caption: `*${v.title || 'TikTok'}*\n⏱ ${v.duration}s · 👁 ${(v.play_count || 0).toLocaleString('es-ES')}\n🔗 https://www.tiktok.com/@${v.author?.unique_id || 'user'}/video/${v.video_id}`,
                        },
                        { quoted: last || m }
                    )
                }
            }

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('TikTok Plugin Error:', e)
            await reactError(sock, m)
            if (e.message?.includes('403')) {
                return m.reply('ⓘ El servidor de TikTok bloqueó la petición (Cloudflare 403). Intenta de nuevo en unos minutos.')
            }
            return m.reply(`ⓘ Error al procesar la solicitud: ${e.message}`)
        }
    },
}
