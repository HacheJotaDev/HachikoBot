// -------------------------------------------------------------
// HachikoBot · sticker (suite) — portado de Aethero (Syllkom/Orwyth, MIT)
// s / wm / take / setsticker / addtspk / deltspk / tspk / packsticker
// -------------------------------------------------------------
import crypto from 'crypto'
import { imageWebp, videoWebp, stickerWebp, isAnimatedWebP } from '../../lib/ae/media.js'
import { kvUser, reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

const DEFAULTS = { packname: 'HachikoBot', author: 'HachikoBot' }

/** Extrae el mensaje "real" de un raw citado (desenvuelve ephemeral/viewOnce) */
function unwrapMessage(raw: any) {
    return (
        raw?.message?.ephemeralMessage?.message ||
        raw?.message?.viewOnceMessage?.message ||
        raw?.message?.viewOnceMessageV2?.message ||
        raw?.message?.documentWithCaptionMessage?.message ||
        raw?.message ||
        {}
    )
}

/** Obtiene el mensaje objetivo: el citado o el actual */
function targetOf(m: any) {
    if (m.quoted?.fakeObj) return m.quoted.fakeObj
    if (m.quoted) return m.quoted
    return m
}

export default {
    command: ['sticker', 's', 'wm', 'take', 'setsticker', 'addtspk', 'deltspk', 'tspk', 'packsticker'],
    description: 'Convierte a sticker con metadatos propios o administra tu pack de stickers',
    category: 'tools',
    run: async (sock: any, m: any, ctx: any) => {
        const userConf = kvUser('sticker_config', m.sender)
        const packname = userConf.packname ?? DEFAULTS.packname
        const author = userConf.author ?? DEFAULTS.author

        // ── setsticker: configuración de metadatos ───────────────────
        if (m.command === 'setsticker') {
            const text = argText(ctx)
            if (text.toLowerCase() === 'reset') {
                const clean = { packname: DEFAULTS.packname, author: DEFAULTS.author }
                Object.assign(userConf, clean)
                return m.reply(`✓ *Configuración restaurada*\n- Pack: ${DEFAULTS.packname}\n- Autor: ${DEFAULTS.author}`)
            }
            if (!text.includes('|')) {
                return m.reply(
                    `╭○ *Configuración de Stickers*\n` +
                        `╵ ✧ Pack: ${userConf.packname !== undefined ? `"${userConf.packname}"` : `${DEFAULTS.packname} (Por defecto)`}\n` +
                        `╵ ✦ Autor: ${userConf.author !== undefined ? `"${userConf.author}"` : `${DEFAULTS.author} (Por defecto)`}\n` +
                        `╰╶╴──────╶╴─╶╴◯\n\n` +
                        `ⓘ Para cambiar usa: *.setsticker Pack | Autor*\n` +
                        `ⓘ Para reiniciar: *.setsticker reset*`
                )
            }
            const [p, a] = text.split('|').map((s: string) => s.trim())
            Object.assign(userConf, { packname: p ?? '', author: a ?? '' })
            return m.reply(`✓ *Metadatos actualizados*\n- Pack: ${p ?? ''}\n- Autor: ${a ?? ''}`)
        }

        // ── pack de stickers ─────────────────────────────────────────
        const packStore = kvUser('stickerPacks', m.sender)
        const packList = packStore.stickers || (packStore.stickers = [])

        if (m.command === 'tspk' || m.command === 'packsticker') {
            if (!packList.length) {
                return m.reply('ⓘ El pack está vacío. Agrega stickers respondiendo a uno con *.addtspk*')
            }
            await reactWait(sock, m)
            try {
                let last: any = null
                for (const entry of packList.slice(0, 30)) {
                    last = await sock.sendMessage(
                        m.chat,
                        { sticker: Buffer.from(entry.buffer, 'base64') },
                        { quoted: last || m }
                    )
                }
                return await reactDone(sock, m)
            } catch (e: any) {
                await reactError(sock, m)
                return m.reply(`ⓘ Error al generar pack: ${e.message}`)
            }
        }

        if (m.command === 'addtspk' || m.command === 'deltspk') {
            const target = targetOf(m)
            const targetMsg = unwrapMessage(target)
            if (!targetMsg.stickerMessage) {
                return m.reply(`ⓘ Responde a un sticker para ${m.command === 'addtspk' ? 'agregarlo a' : 'eliminarlo de'} tu pack.`)
            }

            await reactWait(sock, m)
            const buffer = await sock.downloadMediaMessage(target).catch(() => null)
            if (!buffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el sticker.')
            }

            const shaHex = crypto.createHash('sha256').update(buffer).digest('hex')
            const idx = packList.findIndex((v: any) => v.sha256 === shaHex)

            if (m.command === 'addtspk') {
                if (idx !== -1) {
                    await reactError(sock, m)
                    return m.reply('ⓘ Este sticker ya está en tu pack.')
                }
                packList.push({
                    sha256: shaHex,
                    buffer: buffer.toString('base64'),
                    isAnimated: isAnimatedWebP(buffer),
                })
                await reactDone(sock, m)
                const label = isAnimatedWebP(buffer) ? 'animado' : 'estático'
                return m.reply(`✓ Sticker ${label} agregado. Total: ${packList.length} en tu pack.`)
            }

            if (idx === -1) {
                await reactError(sock, m)
                return m.reply('ⓘ El sticker no existe en tu pack.')
            }
            packList.splice(idx, 1)
            await reactDone(sock, m)
            return m.reply(`✓ Sticker eliminado. Quedan ${packList.length} en tu pack.`)
        }

        // ── s / wm / take: crear sticker ─────────────────────────────
        let finalPack = packname
        let finalAuthor = author
        const text = argText(ctx)
        if (['wm', 'take'].includes(m.command) && text) {
            if (text.includes('|')) {
                const [p, a] = text.split('|').map((s: string) => s.trim())
                finalPack = p ?? ''
                finalAuthor = a ?? ''
            } else {
                finalPack = text.trim()
                finalAuthor = ''
            }
        }

        await reactWait(sock, m)
        try {
            const target = targetOf(m)
            const targetMsg = unwrapMessage(target)

            const isImage = !!targetMsg.imageMessage
            const isVideo = !!targetMsg.videoMessage
            const isSticker = !!targetMsg.stickerMessage

            if (!isImage && !isVideo && !isSticker) {
                await reactError(sock, m)
                return m.reply('ⓘ Responde o envía una *imagen*, *video corto* o *sticker*.')
            }

            const mediaBuffer = await sock.downloadMediaMessage(target)
            if (!mediaBuffer?.length) {
                await reactError(sock, m)
                return m.reply('ⓘ No se pudo descargar el archivo multimedia.')
            }

            const options = { packname: finalPack, author: finalAuthor, categories: [] }
            let finalSticker: Buffer | null = null

            if (isImage) {
                finalSticker = await imageWebp(mediaBuffer, options)
            } else if (isVideo) {
                const duration = targetMsg.videoMessage?.seconds || 0
                if (duration > 10) {
                    await reactError(sock, m)
                    return m.reply('⚠ El video no debe durar más de 10 segundos.')
                }
                finalSticker = await videoWebp(mediaBuffer, options)
            } else if (isSticker) {
                finalSticker = await stickerWebp(mediaBuffer, options)
            }

            if (!finalSticker) {
                await reactError(sock, m)
                return m.reply('ⓘ Error al procesar el sticker.')
            }

            await sock.sendMessage(m.chat, { sticker: finalSticker }, { quoted: m })
            await reactDone(sock, m)
        } catch (e: any) {
            await reactError(sock, m)
            m.reply(`ⓘ Error al crear sticker: ${e.message}`)
        }
    },
}
