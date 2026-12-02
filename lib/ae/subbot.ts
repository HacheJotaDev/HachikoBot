// -------------------------------------------------------------
// HachikoBot — Sub-Bots simplificados (misma clase que Aethero /subbot)
// Sesiones multi-cuenta en el MISMO proceso (sin aislamiento IPC).
// Máximo configurable en config.maxSubbots (default 3).
// -------------------------------------------------------------
import * as baileys from '@whiskeysockets/baileys'
import pino from 'pino'
import fs from 'fs'
import path from 'path'
import { smsg } from '../simple.js'
import config from '../../config.js'

const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } = baileys as any

const AUTH_ROOT = 'auth_subbots'
const MAX_SUBBOTS = config.maxSubbots || 3

interface SubbotSession {
    number: string
    sock: any
    startedAt: number
    handlerRef: any
    enabled: boolean
    ownerJid: string
}

class SubbotManager {
    sessions: Map<string, SubbotSession> = new Map()

    registry() {
        if (!global.db.settings['subbots']) global.db.settings['subbots'] = {}
        return global.db.settings['subbots']
    }

    count() {
        return this.sessions.size
    }

    get(number: string) {
        return this.sessions.get(number)
    }

    list() {
        return [...this.sessions.values()].map(s => ({
            number: s.number,
            uptime: Math.floor((Date.now() - s.startedAt) / 1000),
            enabled: s.enabled,
        }))
    }

    async create(number: string, handlerRef: any, requesterJid: string): Promise<{ ok: boolean; code?: string; msg?: string }> {
        const num = String(number).replace(/\D/g, '')
        if (num.length < 8 || num.length > 15) return { ok: false, msg: 'Número inválido.' }
        if (this.sessions.size >= MAX_SUBBOTS) {
            return { ok: false, msg: `Se alcanzó el límite de ${MAX_SUBBOTS} sub-bots activos.` }
        }
        if (this.sessions.has(num)) {
            return { ok: false, msg: `El sub-bot +${num} ya existe. Usa .subbot stop primero.` }
        }

        const authDir = path.join(AUTH_ROOT, num)
        fs.mkdirSync(authDir, { recursive: true })

        const { state, saveCreds } = await useMultiFileAuthState(authDir)
        const { version } = await fetchLatestBaileysVersion()

        const sock = makeWASocket({
            version,
            logger: pino({ level: 'silent' }) as any,
            printQRInTerminal: false,
            browser: ['HachikoBot', 'Chrome', '1.0.0'],
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }) as any),
            },
            markOnlineOnConnect: false,
        })

        const session: SubbotSession = {
            number: num,
            sock,
            startedAt: Date.now(),
            handlerRef,
            enabled: true,
            ownerJid: requesterJid,
        }
        this.sessions.set(num, session)

        sock.ev.on('creds.update', saveCreds)

        sock.ev.on('messages.upsert', async (chatUpdate: any) => {
            try {
                const kay = chatUpdate.messages[0]
                if (!kay.message || kay.key?.remoteJid === 'status@broadcast') return
                const m = await smsg(sock, kay)
                await handlerRef(sock, m)
            } catch (err) {
                console.error('[SubBot handler error]', err)
            }
        })

        sock.ev.on('connection.update', (up: any) => {
            const { connection, lastDisconnect } = up
            if (connection === 'close') {
                const statusCode = lastDisconnect?.error?.output?.statusCode
                const loggedOut = statusCode === baileys.DisconnectReason?.loggedOut || statusCode === 401
                console.log(`[SubBot +${num}] desconectado (${statusCode})`)
                if (loggedOut) {
                    this.stop(num).catch(() => {})
                    try { fs.rmSync(authDir, { recursive: true, force: true }) } catch {}
                } else {
                    // reintentos simples
                    setTimeout(() => {
                        if (this.sessions.has(num)) this.restart(num, handlerRef, requesterJid).catch(() => {})
                    }, 5000)
                }
            }
            if (connection === 'open') {
                console.log(`[SubBot +${num}] conectado`)
                const reg = this.registry()
                reg[num] = { number: num, owner: requesterJid, startedAt: Date.now() }
            }
        })

        const code = await sock.requestPairingCode(num)
        return { ok: true, code }
    }

    async restart(number: string, handlerRef: any, requesterJid: string) {
        await this.stop(number).catch(() => {})
        return this.create(number, handlerRef, requesterJid)
    }

    async stop(number: string): Promise<boolean> {
        const s = this.sessions.get(number)
        if (!s) return false
        try { s.sock.ev.removeAllListeners('messages.upsert') } catch {}
        try { s.sock.end() } catch {}
        this.sessions.delete(number)
        const reg = this.registry()
        delete reg[number]
        return true
    }

    async stopAll() {
        for (const [num] of this.sessions) await this.stop(num)
    }
}

export const subbots = new SubbotManager()

export const SUBBOT_HELP = [
    '╭○ *Sub-Bots*',
    '╵ Convierte tu número en un bot.',
    '╰╶╴──────╶╴─╶╴◯',
    '',
    '*.subbot*  ›  vincula tu número',
    '*.subbot create ‹numero›*  ›  vincula otro número',
    '*.subbot status*  ›  estado de tu sesión',
    '*.subbot stop*  ›  elimina tu sesión',
    '*.subbot off / on*  ›  desactiva o activa sub-bots en el grupo (admins)',
    '*.subbot list*  ›  lista de sub-bots (owners)',
].join('\n')
