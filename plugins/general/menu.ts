// -------------------------------------------------------------
// HachikoBot · menu — adaptado de Aethero (Syllkom/Orwyth, MIT)
// Menú principal con tarjeta Canvas + categorías
// -------------------------------------------------------------
import moment from 'moment-timezone'
import { renderMenuCard } from '../../lib/ae/canvas.js'
import { react, reactDone, argText } from '../../lib/ae/helpers.js'

// Mapa de alias de comandos (debe coincidir con la carpeta plugins/)
const COMMANDS: Record<string, { cmd: string; desc: string }[]> = {
    general: [
        { cmd: 'menu', desc: 'Menú principal del bot' },
        { cmd: 'ping', desc: 'Latencia del bot (tarjeta visual)' },
        { cmd: 'info', desc: 'Información del bot' },
        { cmd: 'script', desc: 'Info y arquitectura del framework' },
        { cmd: 'creador', desc: 'Contacto del desarrollador' },
        { cmd: 'join', desc: 'Solicita que el bot entre a un grupo' },
        { cmd: 'settings', desc: 'Panel de configuración' },
        { cmd: 'subbot', desc: 'Gestión de sub-bots' },
    ],
    downloader: [
        { cmd: 'play', desc: 'YouTube: info + descarga' },
        { cmd: 'yta', desc: 'YouTube → audio MP3' },
        { cmd: 'ytv', desc: 'YouTube → video MP4' },
        { cmd: 'tiktok', desc: 'TikTok por URL o búsqueda' },
        { cmd: 'ig', desc: 'Instagram fotos/reels/carruseles' },
        { cmd: 'fb', desc: 'Facebook HD/SD' },
        { cmd: 'spotify', desc: 'Spotify MP3 con carátula' },
        { cmd: 'apk', desc: 'APKs de Appteka' },
    ],
    search: [
        { cmd: 'anime', desc: 'Ficha de anime (AniList)' },
        { cmd: 'bing', desc: 'Búsqueda web con sugerencias' },
        { cmd: 'yts', desc: 'Búsqueda múltiple YouTube' },
        { cmd: 'wiki', desc: 'Wikipedia con relacionados' },
        { cmd: 'letra', desc: 'Letra de canciones' },
        { cmd: 'pin', desc: 'Pinterest búsqueda/descarga' },
        { cmd: 'npm', desc: 'Paquetes NPM con tarball' },
    ],
    tools: [
        { cmd: 's', desc: 'Crear sticker' },
        { cmd: 'wm', desc: 'Sticker con pack/autor' },
        { cmd: 'setsticker', desc: 'Configura pack/autor por defecto' },
        { cmd: 'addtspk / tspk', desc: 'Tu pack de stickers' },
        { cmd: 'toimg', desc: 'Sticker → imagen' },
        { cmd: 'tovid', desc: 'Sticker → video' },
        { cmd: 'tomp3', desc: 'Video → MP3' },
        { cmd: 'tourl', desc: 'Media → enlace directo' },
        { cmd: 'get', desc: 'Descarga cualquier URL' },
        { cmd: 'tr', desc: 'Traduce texto' },
        { cmd: 'whatmusic', desc: 'Reconoce canciones (Shazam)' },
        { cmd: 'astk', desc: 'Stickers con audio (soundboard)' },
        { cmd: 'sreact', desc: 'Stickers de reacción' },
        { cmd: 'vv', desc: 'Revela view once (owner)' },
        { cmd: 'whois', desc: 'Perfil técnico de un usuario' },
        { cmd: 'setpp', desc: 'Cambia foto bot/grupo' },
    ],
    groups: [
        { cmd: 'kick', desc: 'Expulsa a un usuario' },
        { cmd: 'promote/demote', desc: 'Gestiona admins' },
        { cmd: 'todos', desc: 'Menciona a todos' },
        { cmd: 'tag', desc: 'Notificación oculta' },
        { cmd: 'abrir/cerrar', desc: 'Abre/cierra el grupo' },
        { cmd: 'rules', desc: 'Reglas del grupo' },
        { cmd: 'ghosts', desc: 'Detecta y purga inactivos' },
    ],
    owner: [
        { cmd: 'ban/unban', desc: 'Bloquea acceso al bot' },
        { cmd: 'owner/deowner', desc: 'Añade/quita dueños' },
        { cmd: 'public/private', desc: 'Modo del bot' },
        { cmd: 'bconfig', desc: 'Autoread/notify/anticall' },
        { cmd: '> / => / $', desc: 'JS y Shell desde el chat' },
        { cmd: 'dmsg', desc: 'Borra mensajes ajenos' },
        { cmd: 'edit', desc: 'Edita mensajes sin rastro' },
        { cmd: 'dump', desc: 'Destripa paquetes' },
        { cmd: 'rich', desc: 'Tareas live' },
        { cmd: 'antiprivado', desc: 'Bloquea DMs nuevos' },
    ],
}

const CATEGORY_ICONS: Record<string, string> = {
    general: '📋',
    downloader: '⬇️',
    search: '🔎',
    tools: '🛠️',
    groups: '👥',
    owner: '🔒',
}

export default {
    command: ['menu', 'help'],
    description: 'Muestra el menú principal interactivo del bot',
    category: 'general',
    run: async (sock: any, m: any, ctx: any) => {
        await react(sock, m, '⌛')

        const wanted = argText(ctx).toLowerCase()
        const timeZone = 'America/Mexico_City'
        const fecha = moment().tz(timeZone).format('DD/MM/YYYY')
        const hora = moment().tz(timeZone).format('HH:mm:ss')
        const userTag = m.pushName || 'Invitado'

        const cards = (global as any).comandos || new Map()

        if (wanted && COMMANDS[wanted]) {
            // Menú de categoría específica
            let txt = `╭ⓘ *MENÚ · ${wanted.toUpperCase()}*\n`
            txt += `╵ Usuario: ${userTag}\n`
            txt += `╵ Fecha: ${fecha} · ${hora}\n`
            txt += '╰╶╴──────╶╴─╶╴◯\n\n'
            for (const c of COMMANDS[wanted]) {
                txt += `▸ *${c.cmd}*\n  › ${c.desc}\n`
            }
            txt += `\n> _Powered by HachikoBot Engine_`
            await sock.sendMessage(m.chat, { text: txt }, { quoted: m })
            return await reactDone(sock, m)
        }

        // Menú principal con tarjeta
        const totalCommands = Object.values(COMMANDS).reduce((acc, arr) => acc + arr.length, 0)
        const buffer = await renderMenuCard('HachikoBot', `${totalCommands} comandos · Aethero Edition`)

        let txt = `╭ⓘ *HACHIKOBOT — MENÚ PRINCIPAL*\n`
        txt += `╵ Hola *${userTag}* 👋\n`
        txt += `╵ Fecha: ${fecha} · Hora: ${hora}\n`
        txt += `╵ Comandos: *${totalCommands}* en 6 categorías\n`
        txt += '╰╶╴──────╶╴─╶╴◯\n\n'

        for (const [cat, cmds] of Object.entries(COMMANDS)) {
            txt += `${CATEGORY_ICONS[cat] || '•'} *${cat.toUpperCase()}* (${cmds.length})\n`
            txt += `› ${cmds.slice(0, 4).map(c => c.cmd).join(' · ')}${cmds.length > 4 ? ' …' : ''}\n\n`
        }

        txt += `ⓘ Usa *.menu <categoria>* para ver cada categoría completa.\n`
        txt += `_Ejemplo: .menu downloader_\n\n`
        txt += `> _Powered by HachikoBot Engine — commands ported from Aethero (MIT)_`

        await sock.sendMessage(m.chat, { image: buffer, caption: txt.slice(0, 4000) }, { quoted: m })
        await reactDone(sock, m)
    },
}
