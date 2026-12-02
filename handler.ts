// -------------------------------------------------------------
// HachikoBot — Handler principal
// Integrado con la suite de middlewares estilo Aethero (MIT)
// -------------------------------------------------------------
import { readdirSync, statSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import config from './config.js'
import chalk from 'chalk'
import { runMiddlewares } from './lib/middlewares.js'
import { resolveLidToRealJid } from './lib/utils.js'
import { resolveJoin } from './plugins/general/join.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

const pluginCache: Map<string, any> = new Map()
const commandIndex: Map<string, any> = new Map()
let cacheLoaded = false

const ownerSet = new Set(config.owners.map((n: string) => n + '@s.whatsapp.net'))
const devSet = new Set(config.devs.map((n: string) => n + '@s.whatsapp.net'))

const getFiles = (dir: string): string[] => {
    let results: string[] = []
    try {
        const list = readdirSync(dir)
        list.forEach(file => {
            const filePath = join(dir, file)
            try {
                if (statSync(filePath).isDirectory()) {
                    results = results.concat(getFiles(filePath))
                } else if (file.endsWith('.ts') || file.endsWith('.js')) {
                    results.push(filePath)
                }
            } catch {}
        })
    } catch {}
    return results
}

async function loadPlugins() {
    const pluginFolder = join(__dirname, 'plugins')
    const pluginFiles = getFiles(pluginFolder)
    pluginCache.clear()
    commandIndex.clear()
    for (const fullPath of pluginFiles) {
        try {
            const plugin = await import(`file://${fullPath}?t=${Date.now()}`)
            if (plugin.default?.command) {
                pluginCache.set(fullPath, plugin.default)
                for (const alias of plugin.default.command) {
                    commandIndex.set(alias, plugin.default)
                }
            }
        } catch (e) {
            console.error(chalk.red(`[ ❌ ]  Error cargando plugin: ${fullPath.split('/').pop()}`), e)
        }
    }
    cacheLoaded = true
    console.log(chalk.green(`${pluginCache.size} plugins cargados en caché.`))
}

export const pluginsReady = loadPlugins()
export { pluginCache, commandIndex, loadPlugins }

const jidCache: Map<string, string> = new Map()

async function resolveJid(sender: string, sock: any, chat: string): Promise<string> {
    if (jidCache.has(sender)) return jidCache.get(sender)!
    const resolved = await resolveLidToRealJid(sender, sock, chat)
    jidCache.set(sender, resolved)
    setTimeout(() => jidCache.delete(sender), 30 * 60 * 1000)
    return resolved
}

/** Check if any form of the sender's ID matches the owner list */
function checkOwner(senderJid: string, rawSender: string): boolean {
    if (ownerSet.has(senderJid)) return true
    if (rawSender && ownerSet.has(rawSender)) return true
    const phone = (senderJid.split('@')[0] || '').split(':')[0]
    const runtimeOwners = (global as any).__runtimeOwners as Set<string> | undefined
    for (const owner of ownerSet) {
        const ownerPhone = owner.split('@')[0]
        if (phone === ownerPhone) return true
    }
    if (runtimeOwners?.has(phone.replace(/\D/g, ''))) return true
    return false
}

export default async function handler(sock: any, m: any) {
    try {
        if (!m.message) return

        const senderJid = await resolveJid(m.sender, sock, m.chat).catch(() => m.sender)
        m.sender = senderJid
        const senderId = senderJid.split('@')[0]
        const botId = sock?.user?.id.split(':')[0] + '@s.whatsapp.net'
        ;(global as any).__botId = botId
        ;(global as any).__isOwnerFn = (jid: string) => checkOwner(jid, jid)
        const isOwner = checkOwner(senderJid, m.sender)

        // ── Suite de middlewares estilo Aethero ─────────────────────
        // antibot → antilink → soloadmin → blocker → autodl → actividad
        const prefixCandidate = config.prefix.find((p: string) => m.text?.startsWith(p))
        const isCommandMsg = Boolean(prefixCandidate)

        const mw = await runMiddlewares(sock, m, isCommandMsg)
        if (mw.end) return

        // Antiprivado: bloquea chats privados nuevos
        const antiPriv = global.db.settings['kv:antiprivate']
        if (!m.isGroup && antiPriv?.enabled && !isOwner) {
            if (!global.db.chats[m.chat]?.authorized) return
        }

        // ── AutoDL: el middleware detectó un enlace descargable ────
        if ((m as any).__autodl) {
            const auto = (m as any).__autodl
            const autoCmd = commandIndex.get(auto.command) || commandIndex.get('tiktok') || commandIndex.get('play')
            if (autoCmd) {
                await sock.sendMessage(m.chat, { react: { text: '⌛', key: m.key } }).catch(() => {})
                try {
                    await autoCmd.run(sock, m, {
                        args: [auto.url],
                        prefix: '.',
                        commandName: auto.command,
                        isAdmins: false,
                        isBotAdmin: false,
                        isOwner: false,
                        senderJid,
                        text: auto.url,
                        command: auto.command,
                    })
                } catch (e) {
                    console.error('[AutoDL Error]:', e)
                }
            }
            return
        }

        // ── Resolución de solicitudes join (owner responde si/no) ──
        if (m.quoted && isOwner && !m.isGroup) {
            const bodyText = (m.text || '').trim().toLowerCase()
            if (['si', 'sí', 'no', 'ok', 'aceptar'].includes(bodyText)) {
                const handled = await resolveJoin(sock, m, bodyText).catch(() => false)
                if (handled) return
            }
        }

        if (!prefixCandidate) return

        const prefix = prefixCandidate
        const args = m.text.slice(prefix.length).trim().split(/ +/)
        const commandName = args.shift()?.toLowerCase() || ''
        const text = args.join(' ')

        if (!cacheLoaded) return
        const cmd = commandIndex.get(commandName)
        if (!cmd) return

        const senderJid2 = senderJid

        // ── Permission checks ──────────────────────────────────────────────
        if (!m.isGroup && !isOwner) {
            const privEnabled = global.db.settings['priv_enabled']?.value !== 'false'
            if (!privEnabled) return
        }

        if (m.isGroup && !isOwner) {
            const chatPerm = global.db.chats[m.chat]
            // authorized es abierto por defecto (false explícito lo cierra)
            if (chatPerm && chatPerm.authorized === false) return
        }
        // ── End permission checks ──────────────────────────────────────────

        if (!global.db.users[senderId]) {
            global.db.users[senderId] = { user: m.sender, coins: 0 }
        }
        if (!global.db.chats[m.chat]) {
            global.db.chats[m.chat] = { id: m.chat, detect: true, welcome: true, antilink: true, authorized: true }
        }
        if (!global.db.settings[botId]) {
            global.db.settings[botId] = { bot: botId }
        }

        let groupMetadata = null
        let isAdmins = false
        let isBotAdmin = false

        if (m.isGroup && (cmd.isAdmin || cmd.isBotAdmin || cmd.isGroup !== undefined)) {
            const cached = (global as any).groupMetaCache?.get(m.chat)
            if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
                groupMetadata = cached.data
            } else {
                groupMetadata = await sock.groupMetadata(m.chat).catch(() => null)
                if (groupMetadata) {
                    if (!(global as any).groupMetaCache) (global as any).groupMetaCache = new Map()
                    ;(global as any).groupMetaCache.set(m.chat, { data: groupMetadata, ts: Date.now() })
                }
            }

            const botRaw = sock.user.id.split(':')[0].split('@')[0]
            const senderRaw = senderJid.split('@')[0]

            isBotAdmin =
                groupMetadata?.participants?.some((p: any) => {
                    const pid = p.id?.split('@')[0]?.split(':')[0]
                    const plid = p.lid?.split('@')[0]?.split(':')[0]
                    const pphone = p.phoneNumber?.split('@')[0]
                    return (
                        (pid === botRaw || plid === botRaw || pphone === botRaw) &&
                        (p.admin === 'admin' || p.admin === 'superadmin')
                    )
                }) || false

            isAdmins =
                groupMetadata?.participants?.some((p: any) => {
                    const pid = p.id?.split('@')[0]?.split(':')[0]
                    const plid = p.lid?.split('@')[0]?.split(':')[0]
                    const pphone = p.phoneNumber?.split('@')[0]
                    return (
                        (pid === senderRaw || plid === senderRaw || pphone === senderRaw) &&
                        (p.admin === 'admin' || p.admin === 'superadmin')
                    )
                }) || false
        }

        const time = new Date().toLocaleTimeString('es-MX', {
            timeZone: 'America/Mexico_City',
            hour12: false,
        })
        const border = chalk.hex('#7C3AED')
        const label = chalk.hex('#C4B5FD').bold
        const value = chalk.hex('#EDE9FE')
        const BAR = border('│')
        console.log(border('╭───────────────────────────────────────╮'))
        console.log(`${BAR} ${label('CMD :')} ${value(commandName)}`)
        console.log(`${BAR} ${label('USER:')} ${value(m.pushName || 'User')}`)
        console.log(`${BAR} ${label('TIME:')} ${value(time)}`)
        console.log(border('╰───────────────────────────────────────╯'))

        if (cmd.isOwner && !isOwner) return m.reply('Dueño solamente.')
        if (cmd.isDev && !devSet.has(senderJid2)) return m.reply('Creador solamente.')
        if (cmd.isGroup && !m.isGroup) return m.reply('Grupos solamente.')
        if (cmd.isAdmin && !isAdmins) return m.reply('Admins solamente.')
        if (cmd.isBotAdmin && !isBotAdmin) return m.reply('Hazme admin primero.')

        try {
            return await cmd.run(sock, m, {
                args,
                prefix,
                commandName,
                isAdmins,
                isBotAdmin,
                isOwner,
                senderJid: senderJid2,
                text,
                command: commandName,
            })
        } catch (e: any) {
            console.error(chalk.red(`Error en plugin '${commandName}':`), e)
            await m.reply(`_Ocurrió un error al ejecutar el comando. Intenta de nuevo._`)
        }
    } catch (e) {
        console.error(chalk.red.bold('Error en el Handler:'), e)
    }
}
