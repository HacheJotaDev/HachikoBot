// -------------------------------------------------------------
// HachikoBot · hidetag (tag/notificar) — portado de Aethero (MIT)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

const sentTagIds = new Set<string>()

export default {
    command: ['notificar', 'hidetag', 'tag'],
    description: 'Notifica a todos los miembros del grupo en texto o multimedia (mención oculta)',
    category: 'groups',
    isGroup: true,
    isAdmin: true,
    run: async (sock: any, m: any, ctx: any) => {
        if (m.id && sentTagIds.has(m.id)) return

        const metadata = await sock.groupMetadata(m.chat).catch(() => null)
        const rawParticipants = metadata?.participants || []

        const participants = [
            ...new Set(rawParticipants.map((p: any) => p.id || p.jid).filter(Boolean)),
        ]
        if (!participants.length) return m.reply('[!] No se encontraron participantes en este grupo.')

        const textArg = argText(ctx)
        const quotedText = m.quoted
            ? m.quoted.msg?.conversation || m.quoted.msg?.caption || m.quoted.msg?.text || m.quoted.msg?.extendedTextMessage?.text || ''
            : ''
        const messageText = textArg || String(quotedText).trim()

        const isDirectMedia = Boolean(m.isMedia)
        const isQuotedMedia = Boolean(m.quoted?.isMedia)
        const mediaSource = isDirectMedia ? m : isQuotedMedia ? m.quoted : null

        if (!mediaSource && !messageText) {
            return m.reply('[!] Ingresa un texto o cita un archivo multimedia para notificar.')
        }

        await reactWait(sock, m)

        try {
            let sentMsg = null
            if (mediaSource) {
                const buffer = await sock.downloadMediaMessage(mediaSource)
                if (!buffer?.length) {
                    await reactError(sock, m)
                    return m.reply('[!] No se pudo procesar el archivo multimedia.')
                }

                const mediaType = mediaSource.type || ''
                const mimeType = mediaSource.mime || mediaSource.msg?.mimetype || ''

                if (mediaType === 'imageMessage') {
                    sentMsg = await sock.sendMessage(m.chat, { image: buffer, caption: messageText, mentions: participants }, { quoted: m })
                } else if (mediaType === 'videoMessage') {
                    sentMsg = await sock.sendMessage(m.chat, { video: buffer, caption: messageText, mimetype: mimeType || 'video/mp4', mentions: participants }, { quoted: m })
                } else if (mediaType === 'audioMessage' || mediaType === 'ptvMessage') {
                    const isPtt = Boolean(mediaType === 'ptvMessage' || mediaSource.msg?.ptt)
                    sentMsg = await sock.sendMessage(m.chat, { audio: buffer, mimetype: mimeType || 'audio/mp4', ptt: isPtt, mentions: participants }, { quoted: m })
                    if (messageText) {
                        await sock.sendMessage(m.chat, { text: messageText, mentions: participants })
                    }
                } else if (mediaType === 'stickerMessage') {
                    sentMsg = await sock.sendMessage(m.chat, { sticker: buffer }, { quoted: m })
                    if (messageText) {
                        await sock.sendMessage(m.chat, { text: messageText, mentions: participants })
                    }
                } else if (mediaType === 'documentMessage') {
                    sentMsg = await sock.sendMessage(
                        m.chat,
                        {
                            document: buffer,
                            caption: messageText,
                            fileName: mediaSource.msg?.fileName || mediaSource.msg?.title || 'documento',
                            mimetype: mimeType || 'application/octet-stream',
                            mentions: participants,
                        },
                        { quoted: m }
                    )
                }
            } else {
                sentMsg = await sock.sendMessage(m.chat, { text: messageText, mentions: participants }, { quoted: m })
            }

            if (sentMsg?.key?.id) {
                sentTagIds.add(sentMsg.key.id)
                setTimeout(() => sentTagIds.delete(sentMsg.key.id), 60000)
            }

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('[Hidetag Error]', e)
            await reactError(sock, m)
        }
    },
}
