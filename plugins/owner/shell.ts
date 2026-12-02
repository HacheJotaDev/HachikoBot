// -------------------------------------------------------------
// HachikoBot · shell (> / => / $) — portado de Aethero (Syllkom/Orwyth, MIT)
// Ejecuta código JavaScript asíncrono o comandos Shell. Solo owner.
// -------------------------------------------------------------
import util from 'util'
import { exec as execCb } from 'child_process'
import { reactWait, reactDone, reactError, truncate, argText } from '../../lib/ae/helpers.js'

const execPromise = util.promisify(execCb) as any

export default {
    command: ['>', '=>', '$'],
    description: 'Ejecuta código JavaScript (>/=>) o comandos Shell ($) — SOLO OWNER',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        // El handler elimina el prefijo; el comando completo está en m.command
        // y el resto en ctx.text. Reconstruimos el cuerpo real:
        const body = (m.command + ' ' + argText(ctx)).trim()
        if (!body) return

        try {
            if (body.startsWith('=>') || body.startsWith('>')) {
                await reactWait(sock, m)

                const isAutoReturn = body.startsWith('=>')
                let codeRaw = body.slice(isAutoReturn ? 2 : 1).trim()

                if (!codeRaw && m.quoted) {
                    codeRaw =
                        m.quoted.msg?.conversation ||
                        m.quoted.msg?.text ||
                        m.quoted.msg?.caption ||
                        ''
                }

                if (!codeRaw) {
                    await reactError(sock, m)
                    return m.reply('ⓘ No se proporcionó ningún código para ejecutar.')
                }

                const code = isAutoReturn ? `return (${codeRaw})` : codeRaw
                const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
                const print = (...args: any[]) => m.reply(util.format(...args))

                const execCode = new AsyncFunction('m', 'sock', 'ctx', 'global', 'print', 'db', code)
                let result = await execCode(m, sock, ctx, global, print, global.db)

                if (typeof result !== 'undefined') {
                    if (typeof result !== 'string') result = util.inspect(result, { depth: 2 })
                    await m.reply(truncate(result))
                }

                await reactDone(sock, m)
            } else if (body.startsWith('$')) {
                await reactWait(sock, m)

                let shellCommand = body.slice(1).trim()
                if (!shellCommand && m.quoted) {
                    shellCommand = m.quoted.msg?.conversation || m.quoted.msg?.text || ''
                }

                if (!shellCommand) {
                    await reactError(sock, m)
                    return m.reply('ⓘ No se proporcionó ningún comando shell.')
                }

                const { stdout, stderr } = await execPromise(shellCommand)
                const response = (stdout || stderr || 'No output').trim()
                await m.reply(truncate(response) || 'No output')
                await reactDone(sock, m)
            }
        } catch (err: any) {
            await reactError(sock, m)
            await m.reply(`ⓘ *Excepción atrapada:*\n\n${truncate(String(err))}`)
        }
    },
}
