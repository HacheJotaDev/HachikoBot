// -------------------------------------------------------------
// HachikoBot · wiki — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import wikiScraper from '../../lib/ae/scrapers/wikipedia.scraper.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['wiki', 'wikipedia'],
    description: 'Busca artículos en Wikipedia con extracto y relacionados',
    category: 'search',
    run: async (sock: any, m: any, ctx: any) => {
        const query = argText(ctx)
        if (!query) {
            return m.reply('ⓘ Ingresa el término a buscar en Wikipedia.\n- Ejemplo: .wiki Programación orientada a objetos')
        }

        await reactWait(sock, m)
        try {
            const res: any = await wikiScraper.process(query, 'es')
            if (!res.status) {
                await reactError(sock, m)
                return m.reply(`ⓘ ${res.msg || 'No se encontraron resultados en Wikipedia.'}`)
            }

            const extract = (res.extract || '').slice(0, 1200)
            let text = [
                `╭○ *Wikipedia: ${res.title}*`,
                '╰╶╴──────╶╴─╶╴◯',
                '',
                extract,
                '',
                `🔗 ${res.url}`,
            ].join('\n')

            if (res.related?.length) {
                text += `\n\n📋 *Artículos relacionados:*\n${res.related.slice(0, 5).map((t: string) => `- ${t}`).join('\n')}`
            }

            await m.reply(text)
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Wiki Plugin Error:', e)
            await reactError(sock, m)
            return m.reply(`ⓘ Error al buscar en Wikipedia: ${e.message}`)
        }
    },
}
