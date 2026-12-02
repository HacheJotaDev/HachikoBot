// -------------------------------------------------------------
// HachikoBot · ghosts (inactivos) — portado de Aethero (Syllkom/Orwyth, MIT)
// -------------------------------------------------------------
import { chatUsers, resolveTarget, sleep, reactWait, reactDone, reactError } from '../../lib/ae/helpers.js'

const TYPE_NAMES: Record<string, string> = {
    conversation: 'Texto',
    extendedTextMessage: 'Texto',
    imageMessage: 'Imagen',
    videoMessage: 'Video',
    stickerMessage: 'Sticker',
    audioMessage: 'Audio/Nota',
    documentMessage: 'Documento',
}

export default {
    command: ['ghosts', 'fantasmas', 'inactivos'],
    description: 'Analiza la actividad del grupo, identifica usuarios inactivos y los elimina',
    category: 'groups',
    isGroup: true,
    isAdmin: true,
    run: async (sock: any, m: any, ctx: any) => {
        const usersDB = chatUsers(m)
        const subCmd = (ctx.args?.[0] || '').toLowerCase()

        if (subCmd === 'info' || subCmd === 'stats') {
            const target = resolveTarget(m, ctx) || m.sender
            const userData = usersDB[String(target).split('@')[0]] || { messages: 0 }

            const pp = await sock.profilePictureUrl(target, 'image').catch(() => 'https://files.catbox.moe/obz4b4.jpg')
            const txt =
                `ⓘ *Análisis De Actividad*\n` +
                `- Usuario: @${String(target).split('@')[0]}\n\n` +
                `- *Total Mensajes:* ${userData.messages || 0}\n\n` +
                `- Última actividad: ${userData.lastSeen ? new Date(userData.lastSeen).toLocaleString('es-MX') : 'Sin registros'}`

            return sock.sendMessage(m.chat, { image: { url: pp }, caption: txt, mentions: [target] }, { quoted: m })
        }

        const metadata = await sock.groupMetadata(m.chat)
        const participants = metadata.participants.map((p: any) => p.id)
        const admins = metadata.participants.filter((p: any) => p.admin).map((p: any) => p.id)
        const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net'

        const ghosts: string[] = []
        const actives: { id: string; count: number }[] = []

        participants.forEach((id: string) => {
            const data = usersDB[String(id).split('@')[0]]
            const msgCount = data?.messages || 0
            if (msgCount === 0 && id !== botJid) {
                ghosts.push(id)
            } else if (msgCount > 0) {
                actives.push({ id, count: msgCount })
            }
        })

        if (subCmd !== 'kick') {
            actives.sort((a, b) => b.count - a.count)

            const top3 = actives
                .slice(0, 3)
                .map((u, i) => `${i + 1}. @${u.id.split('@')[0]} (${u.count})`)
                .join('\n')

            const ghostPreview = ghosts.slice(0, 10).map(id => `  *𔓎* @${id.split('@')[0]}`).join('\n')
            const moreGhosts = ghosts.length > 10 ? `\n... y ${ghosts.length - 10} más.` : ''

            const txt =
                `𝄜 *Radiografía Del Grupo*\n\n` +
                `- Total Miembros: ${participants.length}\n` +
                `- Inactivos (0 msgs): ${ghosts.length}\n` +
                `- Activos: ${actives.length}\n\n` +
                `ⓘ *Top Activos:*\n${top3 || 'Nadie ha hablado aún.'}\n\n` +
                `▢ *Lista de Fantasmas:*\n${ghostPreview || '¡Nadie! Felicidades.'}${moreGhosts}\n\n` +
                `> Usa *.ghosts info @user* para detalles.\n` +
                `> Usa *.ghosts kick* para eliminar inactivos.`

            return sock.sendMessage(
                m.chat,
                { text: txt, mentions: [...actives.slice(0, 3).map(u => u.id), ...ghosts.slice(0, 10)] },
                { quoted: m }
            )
        }

        // ghosts kick
        if (!ctx.isAdmins && !ctx.isOwner) return m.reply('ⓘ Solo admins pueden iniciar la purga.')
        if (!(await sock.groupMetadata(m.chat)).participants.some((p: any) => p.id === botJid && p.admin)) {
            return m.reply('ⓘ Necesito ser Admin para eliminar gente.')
        }

        const targets = ghosts.filter(id => !admins.includes(id))
        if (targets.length === 0) {
            return m.reply('No hay fantasmas eliminables (los inactivos son admins o ya se fueron).')
        }

        await m.reply(
            `ⓘ *Purga Iniciada*\nObjetivos: ${targets.length} usuarios.\n\n_Conservando administradores inactivos por seguridad..._`
        )

        let ok = 0
        let fail = 0
        for (const id of targets) {
            try {
                await sock.groupParticipantsUpdate(m.chat, [id], 'remove')
                ok++
            } catch {
                fail++
            }
            await sleep(1500)
        }

        await reactDone(sock, m)
        await m.reply(`✓ *Limpieza Finalizada*\n\n↓ Eliminados: ${ok}\n↺ Protegidos/Error: ${fail}`)
    },
}
