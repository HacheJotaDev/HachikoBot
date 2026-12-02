// -------------------------------------------------------------
// HachikoBot — Utilidades compartidas para plugins estilo Aethero
// -------------------------------------------------------------
import { exec } from 'child_process'
import util from 'util'

export const BOT_NAME = 'HachikoBot'
export const BOT_FOOTER = '© HachikoBot Engine'

/** Reacciona a un mensaje con un emoji */
export async function react(sock: any, m: any, emoji: string) {
    try {
        await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } })
    } catch {}
}

/** Espera ✔ / ✖ */
export const reactWait = (sock: any, m: any) => react(sock, m, '⌛')
export const reactDone = (sock: any, m: any) => react(sock, m, '✔️')
export const reactError = (sock: any, m: any) => react(sock, m, '✖️')

/** El texto tras el comando (equivalente a m.text de Aethero) */
export const argText = (ctx: any) => (ctx?.text || '').trim()

/** Resuelve el objetivo: mención, citado o número en texto */
export function resolveTarget(m: any, ctx: any): string | null {
    const mentioned = (m.mentionedJid || []).filter((j: string) => j && !j.endsWith('@broadcast'))
    if (mentioned.length) return mentioned[0]
    if (m.quoted?.sender) return m.quoted.sender
    const raw = argText(ctx) || (ctx?.args || []).join(' ')
    const num = String(raw).split(/\s+/)[0]?.replace(/\D/g, '')
    if (num && num.length >= 8) return `${num}@s.whatsapp.net`
    return null
}

/** KV store genérico persistente (equivale a global.db.open de Aethero) */
export function kv(name: string): any {
    const key = 'kv:' + name
    if (!global.db.settings[key]) global.db.settings[key] = {}
    return global.db.settings[key]
}

/** KV por usuario dentro de un store */
export function kvUser(name: string, senderId: string): any {
    const store = kv(name)
    const clean = String(senderId).split('@')[0].split(':')[0]
    if (!store[clean]) store[clean] = {}
    return store[clean]
}

/** Settings del chat (por grupo o privado) */
export function chatSettings(m: any): any {
    if (!global.db.chats[m.chat]) {
        global.db.chats[m.chat] = { id: m.chat, detect: true, welcome: true, antilink: true }
    }
    if (!global.db.chats[m.chat].settings) global.db.chats[m.chat].settings = {}
    return global.db.chats[m.chat].settings
}

export function chatUsers(m: any): any {
    const chat = global.db.chats[m.chat] || (global.db.chats[m.chat] = { id: m.chat })
    if (!chat.users) chat.users = {}
    return chat.users
}

/** Ejecuta shell y devuelve salida truncada */
export const MAX_OUTPUT = 4000
export function truncate(str: any): string {
    if (typeof str !== 'string') str = String(str)
    if (str.length <= MAX_OUTPUT) return str
    return str.slice(0, MAX_OUTPUT) + `\n… (truncado: ${str.length - MAX_OUTPUT} chars)`
}

export function execPromise(cmd: string, opts: any = {}): Promise<{ stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
        exec(cmd, { timeout: 60000, maxBuffer: 10 * 1024 * 1024, windowsHide: true, ...opts }, (err, stdout, stderr) => {
            if (err) return reject(err)
            resolve({ stdout: stdout?.toString() || '', stderr: stderr?.toString() || '' })
        })
    })
}

/** Sniffer básico de tipo por magic bytes (evita dependencia file-type) */
export function sniffMime(buffer: Buffer): { mime: string; ext: string } | null {
    if (!buffer || buffer.length < 12) return null
    const ascii = buffer.toString('ascii', 0, 12)
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' }
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return { mime: 'image/png', ext: 'png' }
    if (ascii.slice(0, 4) === 'RIFF' && ascii.slice(8, 12) === 'WEBP') return { mime: 'image/webp', ext: 'webp' }
    if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) return { mime: 'image/gif', ext: 'gif' }
    if (ascii.slice(4, 8) === 'ftyp') {
        const brand = ascii.slice(8, 12)
        if (brand.startsWith('M4A')) return { mime: 'audio/mp4', ext: 'm4a' }
        return { mime: 'video/mp4', ext: 'mp4' }
    }
    if (ascii.slice(0, 4) === 'OggS') return { mime: 'audio/ogg', ext: 'ogg' }
    if (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) return { mime: 'audio/mpeg', ext: 'mp3' }
    if (buffer[0] === 0x1f && buffer[1] === 0x8b) return { mime: 'application/gzip', ext: 'gz' }
    if (buffer[0] === 0x50 && buffer[1] === 0x4b && (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07)) {
        // zip family: docx/xlsx/apk/jar
        return { mime: 'application/zip', ext: 'zip' }
    }
    if (ascii.slice(0, 5) === '%PDF-') return { mime: 'application/pdf', ext: 'pdf' }
    if (ascii.includes('<html') || ascii.includes('<!DOCTYPE') || ascii.includes('<!doctype')) return { mime: 'text/html', ext: 'html' }
    return null
}

export const isUrl = (v: string) => /^https?:\/\//i.test(v || '')

export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

export const formatUptime = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const min = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    return [h && `${h}h`, min && `${min}m`, (!h && !min) && `${s}s`].filter(Boolean).join(' ')
}

export { util }
