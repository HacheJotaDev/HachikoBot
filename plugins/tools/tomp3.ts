// -------------------------------------------------------------
// HachikoBot · tomp3 — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { bufferToMp3 } from '../../lib/ae/media.js'
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

export default {
    command: ['tomp3', 'toaudio'],
    description: 'Extrae el audio de un video citado y lo convierte a MP3',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        if (!m.quoted || !m.quoted.isMedia) {
            return m.reply('ⓘ Cita un video o audio para extraer el MP3.')
        }

        await reactWait(sock, m)
        try {
            const buffer = await sock.downloadMediaMessage(m.quoted)
            if (!buffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el archivo citado.')
            }

            const mp3Buffer = await bufferToMp3(buffer)

            await sock.sendMessage(m.chat, { audio: mp3Buffer, mimetype: 'audio/mpeg', ptt: false }, { quoted: m })
            await reactDone(sock, m)
        } catch (e: any) {
            await reactError(sock, m)
            m.reply(`Error al extraer audio: ${e.message}`)
        }
    },
}
