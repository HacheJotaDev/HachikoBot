// -------------------------------------------------------------
// HachikoBot · edit/fakemsg — portado de Aethero (Syllkom/Orwyth, MIT)
// Edita el mensaje citado sin dejar rastro de "editado". Solo owner.
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['edit', 'fakemsg', 'editmsg'],
    description: 'Edita el mensaje citado (propio o de otros) sin marca de "editado"',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        if (!m.quoted) return m.reply('ⓘ Cita el mensaje que deseas editar.')

        const newText = argText(ctx)
        if (!newText) return m.reply('ⓘ Escribe el nuevo texto que reemplazará al mensaje.')

        await reactWait(sock, m)
        try {
            const chatId = m.chat
            const stanzaId = m.quoted.id

            const tempId = await sock.relayMessage(
                chatId,
                {
                    extendedTextMessage: {
                        text: '',
                        contextInfo: { isGroupStatus: true },
                    },
                },
                {}
            )

            const tempId2 = await sock.relayMessage(
                chatId,
                {
                    protocolMessage: {
                        key: {
                            jid: chatId,
                            remoteJid: chatId,
                            fromMe: true,
                            id: tempId,
                        },
                        type: 14,
                        editedMessage: {
                            extendedTextMessage: {
                                text: newText,
                                contextInfo: { isGroupStatus: false },
                            },
                        },
                    },
                },
                { messageId: stanzaId }
            )

            await new Promise(resolve => setTimeout(resolve, 100))

            await Promise.allSettled([
                sock.sendMessage(chatId, { delete: { remoteJid: chatId, id: tempId, fromMe: true } }),
                sock.sendMessage(chatId, { delete: { remoteJid: chatId, id: tempId2, fromMe: true } }),
            ])

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[fakemsg]', e)
            await reactError(sock, m)
            await m.reply(`Error: ${e?.message || e}`)
        }
    },
}
