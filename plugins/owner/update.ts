// -------------------------------------------------------------
// HachikoBot · update — actualiza el bot desde GitHub (solo owner)
// .update / .actualizar  →  git fetch + reset, deps y reinicio
// -------------------------------------------------------------
import { spawn } from 'child_process'
import { reactWait, reactDone, reactError, execPromise, truncate } from '../../lib/ae/helpers.js'
import { loadPlugins } from '../../handler.js'

const GIT = { cwd: process.cwd(), timeout: 120000 }

export default {
    command: ['update', 'actualizar'],
    description: 'Actualiza el bot con la última versión de GitHub y reinicia',
    category: 'owner',
    isOwner: true,

    run: async (sock: any, m: any) => {
        await reactWait(sock, m)
        await m.reply('⇣ *Buscando actualizaciones* en GitHub…')

        try {
            const branch = (await execPromise('git rev-parse --abbrev-ref HEAD', GIT)).stdout.trim() || 'main'
            await execPromise(`git fetch origin ${branch}`, GIT)

            const behind = parseInt(
                (await execPromise(`git rev-list --count HEAD..origin/${branch}`, GIT)).stdout.trim() || '0', 10
            )

            if (!behind) {
                const sha = (await execPromise('git rev-parse --short HEAD', GIT)).stdout.trim()
                await reactDone(sock, m)
                return await m.reply(`✓ *Ya estás en la última versión*\n\n- Rama: \`${branch}\`\n- Commit: \`${sha}\``)
            }

            const preview = (await execPromise(`git log --oneline --max-count=10 HEAD..origin/${branch}`, GIT)).stdout.trim()
            const oldSha = (await execPromise('git rev-parse HEAD', GIT)).stdout.trim()
            const localAhead = parseInt(
                (await execPromise(`git rev-list --count origin/${branch}..HEAD`, GIT)).stdout.trim() || '0', 10
            )

            await m.reply(
                `↑ *${behind} commit(s) nuevos* en \`${branch}\`:\n\n${truncate(preview)}` +
                (localAhead > 0 ? `\n\n⚠ Tu copia tenía *${localAhead} commit(s) local(es)* que serán reemplazados por la versión remota.` : '') +
                `\n\n_Aplicando cambios… (los archivos locales sin commitear se descartan)_`
            )

            await execPromise(`git reset --hard origin/${branch}`, GIT)

            // Si cambiaron las dependencias, reinstala antes de recargar
            let report = ''
            const depsChanged = (
                await execPromise(`git diff --name-only ${oldSha} HEAD -- package.json package-lock.json`, GIT)
            ).stdout.trim()

            if (depsChanged) {
                await m.reply('… *package.json cambió.* Instalando dependencias (puede tardar varios minutos)…')
                try {
                    await execPromise('npm install --legacy-peer-deps', {
                        cwd: process.cwd(),
                        timeout: 600000,
                        env: { ...process.env, npm_config_nodedir: process.env.npm_config_nodedir || process.env.PREFIX || '' },
                    })
                    report += '✓ Dependencias actualizadas\n'
                } catch (e: any) {
                    await reactError(sock, m)
                    return await m.reply(
                        '✗ *npm install falló:*\n' + truncate(String(e?.stderr || e?.message)).slice(-800) +
                        '\n\n_Revisa la consola e instala manualmente._'
                    )
                }
            }

            // Recarga en caliente de plugins (sirve para cambios en plugins/)
            try {
                await loadPlugins()
                report += '✓ Plugins recargados\n'
            } catch {
                report += '✗ Recarga de plugins falló (ver consola)\n'
            }

            // Reinicio del proceso según el entorno de ejecución
            const isPm2 = process.env.pm_id !== undefined
            const isWatch = process.env.npm_lifecycle_event === 'dev'

            if (isWatch) {
                await reactDone(sock, m)
                return await m.reply(`✓ *Actualización completada*\n\n${report}\n_Modo \`dev\`: tsx watch recarga el proceso solo._`)
            }

            if (isPm2) {
                await m.reply(`✓ *Actualización completada*\n\n${report}\n↻ _Saliendo; pm2 lo reinicia automáticamente._`)
                setTimeout(() => process.exit(0), 2500)
                return
            }

            const child = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['start'], {
                cwd: process.cwd(),
                detached: true,
                stdio: 'inherit',
                env: process.env,
            })
            child.unref()

            await reactDone(sock, m)
            await m.reply(`✓ *Actualización completada*\n\n${report}\n↻ _Reiniciando el bot en un proceso nuevo…_`)
            setTimeout(() => process.exit(0), 2500)
        } catch (e: any) {
            await reactError(sock, m)
            await m.reply('✗ *Error durante la actualización:*\n' + truncate(String(e?.stderr || e?.message)).slice(-800))
        }
    },
}
