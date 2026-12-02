// -------------------------------------------------------------
// HachikoBot · tr — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['tr', 'traducir', 'translate'],
    description: 'Traduce texto a otro idioma usando MyMemory API',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const args = ctx.args || []
        if (!args.length && !m.quoted) {
            return m.reply(
                'Uso: .tr ‹idioma› ‹texto›\nEjemplo: .tr en Hola mundo\nTambién puedes citar un mensaje y usar: .tr ‹idioma›'
            )
        }

        let targetLang = 'en'
        let textToTranslate = ''

        if (m.quoted) {
            textToTranslate = m.quoted.msg?.conversation || m.quoted.msg?.text || m.quoted.msg?.caption || m.quoted.msg?.extendedTextMessage?.text || ''
            if (args.length > 0) targetLang = args[0].toLowerCase()
        } else {
            const isLangCode = /^[a-z]{2}$/i.test(args[0])
            if (isLangCode) {
                targetLang = args[0].toLowerCase()
                textToTranslate = args.slice(1).join(' ')
            } else {
                textToTranslate = args.join(' ')
            }
        }

        if (!textToTranslate || !textToTranslate.trim()) {
            return m.reply('[!] No hay texto para traducir.')
        }

        await reactWait(sock, m)
        try {
            const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(textToTranslate)}&langpair=auto|${targetLang}`
            const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
            const data: any = await res.json()

            if (data.responseStatus !== 200) {
                throw new Error(data.responseDetails || 'Error desconocido en la API')
            }

            const translatedText = data.responseData.translatedText
            await m.reply(`*Traducción (${targetLang.toUpperCase()}):*\n${translatedText}`)
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[Translate Error]:', e.message)
            await reactError(sock, m)
            await m.reply(`[!] Error al traducir: ${e.message}`)
        }
    },
}
