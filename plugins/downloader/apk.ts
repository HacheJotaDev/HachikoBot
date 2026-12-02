// -------------------------------------------------------------
// HachikoBot · apk — portado de Aethero (Syllkom/Orwyth, MIT)
// Usa el scraper original de Aethero (appteka.store)
// -------------------------------------------------------------
import appteka from '../../lib/ae/scrapers/appteka.scraper.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['apk', 'appteka'],
    description: 'Busca y descarga aplicaciones de la tienda Appteka',
    category: 'downloader',
    run: async (sock: any, m: any, ctx: any) => {
        const args = ctx.args || []
        const subCmd = args[0]?.toLowerCase()

        if (subCmd === 'dl' || subCmd === 'download') {
            const target = args[1]
            if (!target) return m.reply('Ingresa el ID o URL de la app a descargar.')

            await reactWait(sock, m)
            try {
                const link = await appteka.download(target)
                if (!link?.url) throw new Error('No se pudo obtener el enlace directo.')

                await sock.sendMessage(
                    m.chat,
                    {
                        document: { url: link.url },
                        mimetype: 'application/vnd.android.package-archive',
                        fileName: link.filename,
                    },
                    { quoted: m }
                )
                await reactDone(sock, m)
            } catch (e: any) {
                await reactError(sock, m)
                m.reply(`Error al descargar: ${e.message}`)
            }
            return
        }

        const query = argText(ctx)
        if (!query) return m.reply('Ingresa el nombre de la aplicación a buscar.\n\n*Uso:*\n.apk ‹nombre›\n.apk dl ‹id/url›')

        await reactWait(sock, m)
        try {
            const results = await appteka.search(query)

            if (results.length === 0) {
                await reactError(sock, m)
                return m.reply(`No se encontraron resultados para "${query}".`)
            }

            const top5 = results.slice(0, 5)
            const mainApp = top5[0]

            try {
                const link = await appteka.download(mainApp.id)
                if (link?.url) {
                    await sock.sendMessage(
                        m.chat,
                        {
                            document: { url: link.url },
                            mimetype: 'application/vnd.android.package-archive',
                            fileName: link.filename,
                        },
                        { quoted: m }
                    )
                }
            } catch (err: any) {
                console.error('Error descargando primer APK:', err.message)
            }

            if (top5.length > 1) {
                const listRows = top5.slice(1).map((app: any) => ({
                    title: app.title,
                    description: `${app.version} | ${app.size}`,
                    id: `.apk dl ${app.id}`,
                }))

                await sock.sendMessage(
                    m.chat,
                    {
                        mediaMenu: {
                            image: mainApp.icon || 'https://files.catbox.moe/obz4b4.jpg',
                            title: 'Appteka Store',
                            body: `Resultados para: *${query}*\n\nEl primer resultado (${mainApp.title}) ya fue enviado.\nSelecciona otra opción de la lista si lo deseas.`,
                            footer: '© HachikoBot Engine',
                            buttons: [
                                {
                                    type: 'list',
                                    text: 'Ver otros resultados',
                                    sections: [{ title: 'Otras aplicaciones', rows: listRows }],
                                },
                            ],
                        },
                    },
                    { quoted: m }
                )
            } else {
                await m.reply(`Se envió el APK de *${mainApp.title}*. No hay más resultados.`)
            }

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Appteka Error:', e)
            await reactError(sock, m)
            m.reply(`Error en la búsqueda: ${e.message}`)
        }
    },
}
