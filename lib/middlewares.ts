// -------------------------------------------------------------
// HachikoBot — Middlewares automáticos (antes de comandos)
// Ported from Aethero Framework events/ (Syllkom/Orwyth, MIT)
// Orden (prioridad Aethero): antibot(1) → antilink(2) →
//   soloadmin/blocker(3) → autodl(4) → actividad para ghosts
// -------------------------------------------------------------
import { chatSettings, chatUsers, kv } from './ae/helpers.js'

const LINK_REGEX = /chat\.whatsapp\.com\/[A-Za-z0-9]{20,}/i
const URL_REGEX = /https?:\/\/[^\s]+/i
const processedUrls = new Set<string>()
const groupAlerts = new Map<string, { timestamp: number; senderId: string }>()
const suspects = new Map<string, { strikes: number }>()

const digits = (v: any) => String(v ?? '').replace(/\D/g, '')

const samePhone = (a: string, b: string) => {
    const na = digits(a.split('@')[0])
    const nb = digits(b.split('@')[0])
    if (!na || !nb) return false
    if (na === nb) return true
    // México/Argentina: célula 1 extra (521 vs 52, 549 vs 54)
    const norm = (n: string) => n.replace(/^521(\d{10})$/, '52$1').replace(/^549(\d{10})$/, '54$1')
    if (norm(na) === norm(nb)) return true
    return na.slice(-8) === nb.slice(-8)
}

async function isSenderAdmin(sock: any, chatId: string, senderJid: string, cache?: any): Promise<boolean> {
    let meta = cache?.data
    if (!meta) meta = await sock.groupMetadata(chatId).catch(() => null)
    if (!meta) return false
    return meta.participants?.some((p: any) => {
        const ids = [p.id, p.lid, p.phoneNumber].filter(Boolean).map((v: string) => v.split('@')[0].split(':')[0])
        const me = senderJid.split('@')[0].split(':')[0]
        return (
            ids.includes(me) || ids.some((i: string) => samePhone(i + '@x', me + '@x')) ||
            (p.id === senderJid && (p.admin === 'admin' || p.admin === 'superadmin'))
        ) && (p.admin === 'admin' || p.admin === 'superadmin')
    }) || false
}

async function isBotAdmin(sock: any, chatId: string): Promise<boolean> {
    const meta = await sock.groupMetadata(chatId).catch(() => null)
    if (!meta) return false
    const botRaw = sock.user?.id?.split(':')[0].split('@')[0]
    return meta.participants?.some((p: any) => {
        const ids = [p.id, p.lid, p.phoneNumber].filter(Boolean).map((v: string) => v.split('@')[0].split(':')[0])
        return ids.includes(botRaw) && (p.admin === 'admin' || p.admin === 'superadmin')
    }) || false
}

/**
 * Pipeline de middlewares. Se ejecuta para TODOS los mensajes antes del handler.
 * Retorna { end: true } si el mensaje debe ser ignorado por el handler de comandos.
 */
export async function runMiddlewares(sock: any, m: any, isCommand: boolean): Promise<{ end: boolean }> {
    const control = { end: false }
    try {
        const rawText = (m.text || '').trim()
        const settings = m.isGroup ? chatSettings(m) : {}
        const botKey = sock.user?.id?.split(':')[0].split('@')[0] || 'main'
        const botSettings = global.db.settings[botKey] || (global.db.settings[botKey] = { bot: botKey })
        const bannedMap = botSettings.banned || (botSettings.banned = {})
        const senderKey = String(m.sender).split('@')[0].split(':')[0]

        const isOwner = (global as any).__isOwnerFn?.(m.sender) || false

        // 0) Modo privado (equivalente a /private de Aethero)
        if (botSettings.privateMode && !isOwner) {
            return { end: true }
        }

        // 0.1) Blocker: usuarios baneados no pueden usar el bot
        if (bannedMap[senderKey]) return { end: true }

        if (!m.isGroup) return control // nada más aplica en privado

        // Actividad por usuario (para /ghosts)
        try {
            const users = chatUsers(m)
            const u = users[senderKey] || (users[senderKey] = { messages: 0 })
            u.messages = (u.messages || 0) + 1
            u.lastSeen = Date.now()
        } catch {}

        // 1) AntiBot (heurística de 3 strikes por respuesta instantánea)
        if (settings.antibot && !isOwner && !m.fromMe) {
            if (isCommand) {
                groupAlerts.set(m.chat, { timestamp: Date.now(), senderId: m.sender })
            } else {
                const activeAlert = groupAlerts.get(m.chat)
                if (activeAlert && m.sender !== activeAlert.senderId) {
                    const delay = Date.now() - activeAlert.timestamp
                    groupAlerts.delete(m.chat)
                    if (delay <= 2000) {
                        const suspectKey = `${m.chat}:${m.sender}`
                        const suspect = suspects.get(suspectKey) || { strikes: 0 }

                        const rawType = m.type || ''
                        const humanTypes = [
                            'conversation', 'extendedTextMessage', 'imageMessage', 'videoMessage',
                            'audioMessage', 'stickerMessage', 'documentMessage', 'contactMessage',
                            'contactsArrayMessage', 'locationMessage', 'liveLocationMessage',
                            'reactionMessage',
                        ]
                        const isAutomatedMsg = rawType && !humanTypes.includes(rawType)
                        if (isAutomatedMsg) suspect.strikes = 3
                        else suspect.strikes += 1
                        suspects.set(suspectKey, suspect)

                        if (suspect.strikes >= 3) {
                            control.end = true
                            await sock.sendMessage(m.chat, {
                                text: `▢ *AntiBot Activo*\n● Bot detectado por patrón de respuesta instantánea (3 strikes):\n- Sospechoso: @${senderKey}\n- Latencia: ${delay}ms\n- Acción: Expulsando...`,
                                mentions: [m.sender],
                            }).catch(() => {})
                            try {
                                if (await isBotAdmin(sock, m.chat)) {
                                    await sock.groupParticipantsUpdate(m.chat, [m.sender], 'remove')
                                }
                            } catch {}
                            suspects.delete(suspectKey)
                        }
                    }
                }
            }
        }

        if (control.end) return control

        // 2) AntiLink
        const hasLink = LINK_REGEX.test(rawText)
        if (hasLink && settings.antilink && !isOwner && !m.fromMe) {
            const mode = settings.antilinkMode || 'kick'
            const botAdmin = await isBotAdmin(sock, m.chat)
            if (!botAdmin) {
                await sock.sendMessage(m.chat, { text: 'Enlace detectado. Necesito ser admin para eliminar/sancionar.' }).catch(() => {})
            } else {
                await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
                if (mode === 'delete') {
                    await sock.sendMessage(m.chat, { text: `@${senderKey} enlace eliminado. Prohibido enviar links.`, mentions: [m.sender] }).catch(() => {})
                } else if (mode === 'warn') {
                    const users = chatUsers(m)
                    const u = users[senderKey] || (users[senderKey] = { messages: 0, warns: 0 })
                    u.warns = (u.warns || 0) + 1
                    if (u.warns >= 3) {
                        u.warns = 0
                        await sock.sendMessage(m.chat, { text: `@${senderKey} ha alcanzado 3/3 advertencias. Eliminado.`, mentions: [m.sender] }).catch(() => {})
                        try { await sock.groupParticipantsUpdate(m.chat, [m.sender], 'remove') } catch {}
                    } else {
                        await sock.sendMessage(m.chat, { text: `Advertencia para @${senderKey}.\nEnlaces prohibidos.\nStrike: ${u.warns}/3`, mentions: [m.sender] }).catch(() => {})
                    }
                } else {
                    await sock.sendMessage(m.chat, { text: `Enlace detectado. Eliminando a @${senderKey}.`, mentions: [m.sender] }).catch(() => {})
                    try { await sock.groupParticipantsUpdate(m.chat, [m.sender], 'remove') } catch {}
                }
                control.end = true
                return control
            }
        }

        // 3) SoloAdmin
        if (isCommand && settings.soloadmin && !isOwner && !m.fromMe) {
            const isAdmin = await isSenderAdmin(sock, m.chat, m.sender)
            if (!isAdmin) {
                control.end = true
                return control
            }
        }

        // 4) AutoDL — descarga automática al pegar enlaces
        if (settings.autodl && !isCommand && rawText) {
            const match = rawText.match(URL_REGEX)
            if (match) {
                const cleanUrl = match[0].replace(/[),.;]+$/, '')
                if (!processedUrls.has(cleanUrl)) {
                    processedUrls.add(cleanUrl)
                    setTimeout(() => processedUrls.delete(cleanUrl), 60000)

                    let targetCmd = ''
                    if (/youtu\.be|youtube\.com/i.test(cleanUrl)) targetCmd = 'yta'
                    else if (/tiktok\.com/i.test(cleanUrl)) targetCmd = 'tiktok'
                    else if (/facebook\.com|fb\.watch|fb\.gg/i.test(cleanUrl)) targetCmd = 'fb'
                    else if (/instagram\.com|instagr\.am/i.test(cleanUrl)) targetCmd = 'ig'
                    else if (/open\.spotify\.com/i.test(cleanUrl)) targetCmd = 'spotify'

                    if (targetCmd) {
                        (m as any).__autodl = { command: targetCmd, url: cleanUrl }
                    }
                }
            }
        }
    } catch (e) {
        console.error('[Middleware Error]', e)
    }
    return control
}
