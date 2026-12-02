// -------------------------------------------------------------
// HachikoBot · bing — portado de Aethero (Syllkom/Orwyth, MIT)
// Usa el scraper original de Aethero + logo Bing dibujado en Canvas
// -------------------------------------------------------------
import bing from '../../lib/ae/scrapers/bing.scraper.js'
import { getBingLogoBuffer } from '../../lib/ae/canvas.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['bing', 'bsearch', 'buscar'],
    description: 'Buscador web de Bing con resultados, enlaces y sugerencias',
    category: 'search',
    run: async (sock: any, m: any, ctx: any) => {
        const query = argText(ctx)
        if (!query) {
            return m.reply('ⓘ Ingresa el término o pregunta que deseas buscar.\n- Ejemplo: .bing Novedades de Node.js')
        }

        await reactWait(sock, m)
        try {
            const res: any = await bing.search(query, { count: 8 })
            if (!res.status || !res.results?.length) {
                await reactError(sock, m)
                return m.reply(`ⓘ No se encontraron resultados para "${query}".`)
            }

            const top = res.results[0]
            const otherResults = res.results.slice(1, 6)

            const bodyLines = [
                `╭○ *Búsqueda Web: ${query}*`,
                `╵ ✧ Motor: Microsoft Bing`,
                `╵ ✦ Resultados: ${res.results.length}`,
                '╰╶╴──────╶╴─╶╴◯',
                '',
                `📌 *Resultado Principal:*`,
                `• *${top.title}*`,
                `  🔗 ${top.url}`,
                `  💬 _${top.snippet || 'Sin descripción'}_`,
            ]

            if (otherResults.length > 0) {
                bodyLines.push('', '📋 *Otros hallazgos:*')
                otherResults.forEach((r: any, i: number) => {
                    bodyLines.push(`${i + 2}. *${r.title}*\n   🔗 ${r.url}`)
                })
            }

            const buttons: any[] = [{ type: 'url', text: 'Abrir 1er Resultado', url: top.url }]
            const listSections: any[] = []

            if (otherResults.length > 0) {
                listSections.push({
                    title: 'Otros Resultados',
                    rows: otherResults.map((r: any) => {
                        const cleanT = String(r.title).trim()
                        return {
                            title: cleanT.length > 24 ? cleanT.substring(0, 21) + '...' : cleanT,
                            description: (r.snippet || r.url || '').substring(0, 70),
                            id: `.bing ${cleanT}`,
                        }
                    }),
                })
            }

            if (res.related?.length > 0) {
                listSections.push({
                    title: 'Búsquedas Relacionadas',
                    rows: res.related.slice(0, 6).map((rel: string) => {
                        const cleanRel = rel.trim()
                        return {
                            title: cleanRel.length > 24 ? cleanRel.substring(0, 21) + '...' : cleanRel,
                            description: `Buscar "${cleanRel}" en Bing`,
                            id: `.bing ${cleanRel}`,
                        }
                    }),
                })
            }

            if (listSections.length > 0) {
                buttons.unshift({ type: 'list', text: 'Más Resultados / Sugerencias', sections: listSections })
            }

            const bingLogo = await getBingLogoBuffer()
            const fakeQ = await sock.fakeOrder(m.chat, {
                image: bingLogo,
                orderTitle: `Bing: ${query}`.substring(0, 25),
                itemCount: res.results.length,
                message: 'ⓘ Bing Search: Resultados Web',
                price: 0,
                currency: 'USD',
            })

            await sock.sendMessage(
                m.chat,
                {
                    mediaMenu: {
                        title: `Búsqueda: ${query}`,
                        subtitle: 'Microsoft Bing',
                        body: bodyLines.join('\n'),
                        footer: '© 2026 Microsoft Bing Search · HachikoBot',
                        buttons,
                    },
                },
                { quoted: fakeQ }
            )

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Bing Plugin Error:', e)
            await reactError(sock, m)
            return m.reply(`ⓘ Ocurrió un error en la búsqueda: ${e.message}`)
        }
    },
}
