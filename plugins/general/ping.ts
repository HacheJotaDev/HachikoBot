// -------------------------------------------------------------
// HachikoBot · ping — portado de Aethero (Syllkom/Orwyth, MIT)
// Monitor de pulso dibujado en Canvas
// -------------------------------------------------------------
import { performance } from 'perf_hooks'
import { renderPingCard } from '../../lib/ae/canvas.js'
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

export default {
    command: ['ping', 'speed', 'latencia'],
    description: 'Mide la latencia del bot y genera una tarjeta visual de pulso',
    category: 'general',
    run: async (sock: any, m: any, ctx: any) => {
        const t0 = performance.now()
        await reactWait(sock, m)
        const latency = Math.round(performance.now() - t0)

        try {
            const buffer = await renderPingCard(latency)
            await sock.sendMessage(m.chat, { image: buffer, caption: '' }, { quoted: m })
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[Ping Error]', e)
            await reactError(sock, m)
            await m.reply(`ⓘ Ping: ${latency} ms (no se pudo generar la tarjeta: ${e.message})`)
        }
    },
}
