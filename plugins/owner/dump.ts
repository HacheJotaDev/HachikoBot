// -------------------------------------------------------------
// HachikoBot · dump — portado de Aethero (Syllkom/Orwyth, MIT)
// Destripa el paquete crudo del mensaje citado (protocolo WhatsApp)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

export default {
    command: ['dump', 'json', 'crm', 'packet', 'destripar'],
    description: 'Destripa el paquete crudo de un mensaje (vista previa o archivo JSON)',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        if (!m.quoted) return m.reply('ⓘ Cita el mensaje que deseas destripar.')

        await reactWait(sock, m)
        try {
            const arg = (ctx.args?.[0] || '').toLowerCase()
            const raw = m.quoted.fakeObj || {
                key: {
                    remoteJid: m.chat,
                    id: m.quoted.id,
                    fromMe: m.quoted.fromMe,
                    participant: m.quoted.sender,
                },
                message: m.quoted.message || m.quoted.msg,
            }

            const serialized = JSON.stringify(raw, (k, v) => (typeof v === 'bigint' ? String(v) : v), 2)
            const compact = serialized.replace(/\s+/g, ' ').slice(0, 3500)

            if (arg === '-snip') {
                await reactDone(sock, m)
                return m.reply(`╭○ *Paquete Destripado (snippet)*\n╰╶╴──────╶╴─╶╴◯\n\n\`\`\`${compact}\`\`\``)
            }

            const buffer = Buffer.from(serialized, 'utf-8')
            await sock.sendMessage(
                m.chat,
                {
                    document: buffer,
                    mimetype: 'application/json',
                    fileName: `dump_${raw.key?.id || Date.now()}.json`,
                    caption: `✓ Paquete destripiado (${(serialized.length / 1024).toFixed(2)} KB)`,
                },
                { quoted: m }
            )
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[Dump Error]', e)
            await reactError(sock, m)
            await m.reply(`Error al destripar: ${e.message}`)
        }
    },
}
