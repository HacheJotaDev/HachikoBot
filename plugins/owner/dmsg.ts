// -------------------------------------------------------------
// HachikoBot · dmsg/delother — portado de Aethero (Syllkom/Orwyth, MIT)
// Elimina mensajes de otros usuarios en grupos (Bypass Protocol)
// Solo owner. Maniobra de protocolo no oficial.
// -------------------------------------------------------------
import { reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

export default {
    command: ['dmsg', 'delother', 'revokemsg'],
    description: 'Elimina mensajes de otros usuarios en grupos sin ser admin (Bypass Protocol)',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        if (!m.isGroup) return m.reply('ⓘ Este comando solo funciona en grupos.')
        if (!m.quoted) return m.reply('ⓘ Cita el mensaje que deseas eliminar.')

        await reactWait(sock, m)
        try {
            const chatId = m.chat

            const targetsToDelete: string[] = [m.quoted.id]

            if (m.key?.id && m.key.id !== m.quoted.id) {
                targetsToDelete.push(m.key.id)
            }

            const tempsToCleanup: string[] = []

            for (const targetId of targetsToDelete) {
                const tempId = await sock.relayMessage(
                    chatId,
                    {
                        groupStatusMessageV2: {
                            message: {
                                extendedTextMessage: {
                                    text: '',
                                    contextInfo: { isGroupStatus: true },
                                },
                            },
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
                                    text: '\0',
                                    contextInfo: { isGroupStatus: false },
                                },
                            },
                        },
                    },
                    { messageId: targetId }
                )

                tempsToCleanup.push(tempId, tempId2)
                await new Promise(resolve => setTimeout(resolve, 150))
            }

            await Promise.allSettled(
                tempsToCleanup.map(id =>
                    sock.sendMessage(chatId, {
                        delete: { remoteJid: chatId, id, fromMe: true },
                    })
                )
            )

            await reactDone(sock, m)
        } catch (e: any) {
            await reactError(sock, m)
            await m.reply(`Error: ${e?.message || e}`)
        }
    },
}
