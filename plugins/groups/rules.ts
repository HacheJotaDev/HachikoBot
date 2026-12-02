// -------------------------------------------------------------
// HachikoBot · rules — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, chatSettings } from '../../lib/ae/helpers.js'
import { resizePhoto } from '../../lib/ae/extend.js'

export default {
    command: ['rules', 'reglas', 'normas'],
    description: 'Muestra las reglas o descripción del grupo',
    category: 'groups',
    isGroup: true,
    run: async (sock: any, m: any, ctx: any) => {
        await reactWait(sock, m)
        try {
            const settings = chatSettings(m)
            const customRules = settings.rulesText || ''
            const metadata = await sock.groupMetadata(m.chat).catch(() => null)
            const groupDesc = metadata?.desc || ''
            const groupName = metadata?.subject || 'Grupo'

            const rulesContent = customRules || groupDesc
            if (!rulesContent || !String(rulesContent).trim().length) {
                await reactError(sock, m)
                return m.reply('ⓘ Este grupo no tiene reglas ni descripción configuradas.\nPuedes fijarlas con *.rules ‹texto›* (admins).')
            }

            // Si el comando viene con texto y el usuario es admin → fija reglas
            const argText = ctx.text?.trim()
            if (argText && (ctx.isAdmins || ctx.isOwner)) {
                settings.rulesText = argText
                await reactDone(sock, m)
                return m.reply('✓ *Reglas del grupo actualizadas.* Usa .rules para verlas.')
            }

            const groupPicUrl = await sock.profilePictureUrl(m.chat, 'image').catch(() => null) || 'https://files.catbox.moe/obz4b4.jpg'
            let thumbBuffer = Buffer.alloc(0)
            try {
                const { getBuffer } = await import('../../lib/ae/extend.js')
                const rawImg = await getBuffer(groupPicUrl)
                if (rawImg?.length) {
                    thumbBuffer = (await resizePhoto({ image: rawImg, scale: 150 })) as Buffer
                }
            } catch {}

            const rawId = sock.user?.id || ''
            const botNum = rawId.split('@')[0].split(':')[0]
            const botJid = botNum ? `${botNum}@s.whatsapp.net` : '0@s.whatsapp.net'

            const fakeQ = {
                key: {
                    remoteJid: m.chat,
                    fromMe: false,
                    id: 'HK_RULES_' + Date.now().toString(36),
                    participant: botJid,
                },
                message: {
                    orderMessage: {
                        orderId: 'HK_RULES',
                        thumbnail: thumbBuffer,
                        itemCount: 1,
                        status: 1,
                        surface: 1,
                        message: 'Reglas del Grupo',
                        orderTitle: groupName,
                        sellerJid: botJid,
                        totalAmount1000: 0,
                        totalCurrencyCode: 'USD',
                    },
                },
            }

            await sock.sendMessage(m.chat, { text: String(rulesContent).trim() }, { quoted: fakeQ })
            await reactDone(sock, m)
        } catch (e: any) {
            console.error('Rules Plugin Error:', e)
            await reactError(sock, m)
            return m.reply('ⓘ Error al obtener las reglas del grupo: ' + e.message)
        }
    },
}
