// -------------------------------------------------------------
// HachikoBot · npm — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { getNpmLogoBuffer } from '../../lib/ae/canvas.js'
import { reactWait, reactDone, reactError, argText } from '../../lib/ae/helpers.js'

export default {
    command: ['npmdl', 'npm'],
    description: 'Busca y descarga el paquete (.tgz) desde NPM con tarjeta fakeOrder',
    category: 'search',
    run: async (sock: any, m: any, ctx: any) => {
        const pkgName = argText(ctx)
        if (!pkgName) return m.reply('ⓘ Ingresa el nombre de un paquete NPM.\n- Ejemplo: .npm axios\n- Ejemplo: .npm @whiskeysockets/baileys')

        await reactWait(sock, m)
        try {
            const registryPkg = encodeURIComponent(pkgName).replace(/^%40/, '@')
            const url = `https://registry.npmjs.org/${registryPkg}`

            const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
            const info: any = await res.json()

            const version = info['dist-tags']?.latest
            if (!version) {
                await reactError(sock, m)
                return m.reply(`ⓘ No se encontró la versión estable del paquete "${pkgName}".`)
            }

            const meta = info.versions?.[version]
            const tarballUrl = meta?.dist?.tarball
            if (!tarballUrl) {
                await reactError(sock, m)
                return m.reply('ⓘ No se encontró el enlace tarball de descarga para este paquete.')
            }

            const tarballRes = await fetch(tarballUrl, { signal: AbortSignal.timeout(30000) })
            const buffer = Buffer.from(await tarballRes.arrayBuffer())

            const caption = [
                '╭○ *Descarga de NPM*',
                `╵ ✧ Paquete: ${pkgName}`,
                `╵ ✦ Versión: ${version}`,
                `╵ ✎ Licencia: ${meta.license || 'N/A'}`,
                `╵ Ⰶ Tamaño: ${(buffer.length / 1024).toFixed(2)} KB`,
                '╰╶╴──────╶╴─╶╴◯',
            ].join('\n')

            const safeFileName = `${pkgName.replace(/[\/@]/g, '_')}-${version}.tgz`
            const npmLogo = await getNpmLogoBuffer()

            const fakeQ = await sock.fakeOrder(m.chat, {
                image: npmLogo,
                orderTitle: pkgName.length > 25 ? pkgName.substring(0, 22) + '...' : pkgName,
                itemCount: 1,
                message: `ⓘ NPM registry: v${version}`,
                price: 0,
                currency: 'USD',
            })

            await sock.sendMessage(
                m.chat,
                { document: buffer, mimetype: 'application/gzip', fileName: safeFileName, caption },
                { quoted: fakeQ }
            )

            await reactDone(sock, m)
        } catch (e: any) {
            console.error('NPM DL Error:', e.message)
            await reactError(sock, m)
            if (e.response?.statusCode === 404) {
                return m.reply(`ⓘ El paquete "${pkgName}" no existe en el registro de NPM.`)
            }
            return m.reply(`ⓘ Error al procesar el paquete: ${e.message}`)
        }
    },
}
